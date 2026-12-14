import Matter from "matter-js";
import { BALLS } from "./config";
import type { Rng } from "./rng";
import type { BallTypeId, BoardLayout, PegKind } from "../types/plinko";

const { Bodies, Body, Composite, Engine, Events } = Matter;

/** Physics runs in fixed steps, so a slow frame never changes how a ball falls. */
export const STEP_MS = 1000 / 120;
const MAX_STEPS_PER_FRAME = 10;

/**
 * Tuned by running thousands of headless drops (see tests/physics.test.ts).
 * `lateral` is extra sideways drag: without it a ball keeps its momentum and skips
 * across several pegs, and the slots end up equally likely.
 */
export const TUNING = { gravity: 1, pegRestitution: 0.55, airFriction: 0.011, ballScale: 1, lateral: 0.972 };
/** A ball slower than this (px/s) is "still". */
const STILL_SPEED = 14;
const STILL_MS = 650;
/** A ball that has not landed after this long is placed in the slot beneath it. */
const MAX_AGE_MS = 22_000;
const MAGNET_RANGE = 52;
const MAGNET_PULL = 0.0007;
const BOOST_FACTOR = 1.35;
const MAX_SPEED = 14;
/** Matter reports velocity in pixels per 1/60 s. */
const PX_PER_SECOND = 60;

const CATEGORY_WALL = 0x0001;
const CATEGORY_BALL = 0x0002;

export interface LandEvent {
  id: number;
  x: number;
  y: number;
  /** True when the ball was placed by the safety net instead of reaching the line. */
  forced: boolean;
}

export interface PegHitEvent {
  ballId: number;
  pegId: number;
  kind: PegKind;
  x: number;
  y: number;
  /** Impact speed in px/s. */
  speed: number;
  /** The first time this ball touched this peg. */
  first: boolean;
}

export interface PhysicsHandlers {
  onLand: (event: LandEvent) => void;
  onPegHit?: (event: PegHitEvent) => void;
  onWallHit?: (ballId: number, speed: number) => void;
}

interface BallState {
  id: number;
  type: BallTypeId;
  body: Matter.Body;
  ageMs: number;
  stillMs: number;
  hitPegs: Set<number>;
}

export interface BallView {
  id: number;
  type: BallTypeId;
  x: number;
  y: number;
  angle: number;
}

/**
 * The Matter.js world for one board. It knows nothing about scoring or drawing:
 * it reports landings and peg hits through the handlers.
 */
export class PlinkoPhysics {
  private engine: Matter.Engine;
  private balls = new Map<number, BallState>();
  private accumulator = 0;
  private done = new Set<number>();
  private magnets: { x: number; y: number }[];
  private onCollision: (event: Matter.IEventCollision<Matter.Engine>) => void;

  constructor(
    private layout: BoardLayout,
    private rng: Rng,
    private handlers: PhysicsHandlers,
  ) {
    this.engine = Engine.create({
      gravity: { x: 0, y: TUNING.gravity },
      positionIterations: 6,
      velocityIterations: 5,
      enableSleeping: false,
    });
    const world = this.engine.world;
    const { width, height, slotCount, slotWidth, slotTop } = layout;

    const wall = (x: number, y: number, w: number, h: number) =>
      Bodies.rectangle(x, y, w, h, {
        isStatic: true,
        friction: 0,
        restitution: 0.3,
        label: "wall",
        collisionFilter: { category: CATEGORY_WALL },
      });
    const thick = 40;
    const bodies: Matter.Body[] = [
      wall(-thick / 2, height / 2, thick, height * 2),
      wall(width + thick / 2, height / 2, thick, height * 2),
      wall(width / 2, height + thick / 2, width, thick),
    ];

    for (const peg of layout.pegs) {
      bodies.push(
        Bodies.circle(peg.x, peg.y, peg.r, {
          isStatic: true,
          friction: 0,
          restitution: peg.kind === "bounce" ? 0.95 : TUNING.pegRestitution,
          label: "peg",
          plugin: { pegId: peg.id },
          collisionFilter: { category: CATEGORY_WALL },
        }),
      );
    }

    // Dividers: a thin wall with a round cap, so a ball never rests on a flat edge.
    for (let i = 1; i < slotCount; i++) {
      const x = i * slotWidth;
      const h = height - slotTop;
      bodies.push(
        Bodies.rectangle(x, slotTop + h / 2, 3, h, {
          isStatic: true,
          friction: 0,
          restitution: 0.3,
          label: "divider",
          collisionFilter: { category: CATEGORY_WALL },
        }),
        Bodies.circle(x, slotTop, 2.5, {
          isStatic: true,
          friction: 0,
          restitution: 0.3,
          label: "divider",
          collisionFilter: { category: CATEGORY_WALL },
        }),
      );
    }
    Composite.add(world, bodies);

    this.magnets = layout.pegs.filter((p) => p.kind === "magnet").map((p) => ({ x: p.x, y: p.y }));

    this.onCollision = (event) => {
      for (const pair of event.pairs) {
        const ballBody = pair.bodyA.label === "ball" ? pair.bodyA : pair.bodyB.label === "ball" ? pair.bodyB : null;
        if (!ballBody) continue;
        const other = ballBody === pair.bodyA ? pair.bodyB : pair.bodyA;
        const ball = this.balls.get(ballBody.plugin.ballId as number);
        if (!ball) continue;
        const speed = Math.hypot(ballBody.velocity.x, ballBody.velocity.y) * PX_PER_SECOND;
        if (other.label === "peg") this.hitPeg(ball, other.plugin.pegId as number, speed);
        else this.handlers.onWallHit?.(ball.id, speed);
      }
    };
    Events.on(this.engine, "collisionStart", this.onCollision);
  }

  get ballCount() {
    return this.balls.size;
  }

  /** Releases a ball. Each one gets a tiny random offset and spin, so no two drops match. */
  drop(id: number, x: number, type: BallTypeId) {
    const info = BALLS[type];
    const r = this.layout.ballRadius;
    const clamped = Math.min(this.layout.width - r - 1, Math.max(r + 1, x));
    const body = Bodies.circle(clamped + (this.rng() - 0.5) * 2.4, this.layout.dropY, r, {
      restitution: info.restitution * TUNING.ballScale,
      friction: 0,
      frictionStatic: 0,
      frictionAir: TUNING.airFriction,
      density: info.density,
      label: "ball",
      plugin: { ballId: id },
      // Balls pass through each other: they never jam, and a crowd of them stays readable.
      collisionFilter: { category: CATEGORY_BALL, mask: CATEGORY_WALL },
    });
    Body.setVelocity(body, { x: (this.rng() - 0.5) * 0.5, y: 0 });
    Body.setAngularVelocity(body, (this.rng() - 0.5) * 0.2);
    Composite.add(this.engine.world, body);
    this.balls.set(id, { id, type, body, ageMs: 0, stillMs: 0, hitPegs: new Set() });
  }

  /** Advances by `dtMs` of real time. */
  update(dtMs: number) {
    this.accumulator = Math.min(this.accumulator + dtMs, STEP_MS * MAX_STEPS_PER_FRAME);
    while (this.accumulator >= STEP_MS) {
      this.accumulator -= STEP_MS;
      this.step();
    }
  }

  views(): BallView[] {
    return [...this.balls.values()].map((b) => ({
      id: b.id,
      type: b.type,
      x: b.body.position.x,
      y: b.body.position.y,
      angle: b.body.angle,
    }));
  }

  destroy() {
    Events.off(this.engine, "collisionStart", this.onCollision);
    Composite.clear(this.engine.world, false);
    Engine.clear(this.engine);
    this.balls.clear();
  }

  private step() {
    for (const ball of this.balls.values()) this.prepare(ball);
    Engine.update(this.engine, STEP_MS);

    for (const ball of [...this.balls.values()]) {
      const { body } = ball;
      ball.ageMs += STEP_MS;
      const speed = Math.hypot(body.velocity.x, body.velocity.y) * PX_PER_SECOND;
      ball.stillMs = speed < STILL_SPEED ? ball.stillMs + STEP_MS : 0;

      if (ball.stillMs > STILL_MS) {
        // Resting on a peg: nudge it off to one side.
        ball.stillMs = 0;
        Body.setVelocity(body, { x: (this.rng() < 0.5 ? -1 : 1) * (0.7 + this.rng() * 0.6), y: -0.2 });
      }

      const outside = body.position.x < 0 || body.position.x > this.layout.width || body.position.y > this.layout.height;
      if (body.position.y >= this.layout.landY || outside || ball.ageMs > MAX_AGE_MS) {
        this.land(ball, body.position.y < this.layout.landY || outside || ball.ageMs > MAX_AGE_MS);
      }
    }
  }

  /** Per-ball forces that Matter doesn't do for us. */
  private prepare(ball: BallState) {
    const { body } = ball;
    const info = BALLS[ball.type];
    const damping = info.lateralDamping * TUNING.lateral;
    if (damping !== 1) Body.setVelocity(body, { x: body.velocity.x * damping, y: body.velocity.y });

    for (const magnet of this.magnets) {
      const dx = magnet.x - body.position.x;
      const dy = magnet.y - body.position.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < MAGNET_RANGE) {
        // Stronger the closer it gets, but never enough to hold a ball.
        const pull = MAGNET_PULL * (1 - d / MAGNET_RANGE) * body.mass;
        Body.applyForce(body, body.position, { x: (dx / d) * pull, y: (dy / d) * pull });
      }
    }

    const v = Math.hypot(body.velocity.x, body.velocity.y);
    if (v > MAX_SPEED) Body.setVelocity(body, { x: (body.velocity.x / v) * MAX_SPEED, y: (body.velocity.y / v) * MAX_SPEED });
  }

  private hitPeg(ball: BallState, pegId: number, speed: number) {
    const peg = this.layout.pegs[pegId];
    const first = !ball.hitPegs.has(pegId);
    ball.hitPegs.add(pegId);
    const { body } = ball;

    // Special pegs act once per ball, so a ball can't be juggled by one peg forever.
    if (first) {
      if (peg.kind === "boost") {
        Body.setVelocity(body, { x: body.velocity.x * BOOST_FACTOR, y: body.velocity.y * BOOST_FACTOR + 0.6 });
      } else if (peg.kind === "bounce") {
        const dx = body.position.x - peg.x;
        const dy = body.position.y - peg.y;
        const d = Math.hypot(dx, dy) || 1;
        Body.setVelocity(body, { x: body.velocity.x + (dx / d) * 2.4, y: body.velocity.y + (dy / d) * 1.2 });
      } else if (peg.kind === "chaos") {
        const angle = this.rng() * Math.PI * 2;
        const power = 1.5 + this.rng() * 2;
        Body.setVelocity(body, {
          x: body.velocity.x + Math.cos(angle) * power,
          y: Math.max(body.velocity.y * 0.5, body.velocity.y + Math.sin(angle) * power * 0.5),
        });
      }
    }
    this.handlers.onPegHit?.({ ballId: ball.id, pegId, kind: peg.kind, x: peg.x, y: peg.y, speed, first });
  }

  private land(ball: BallState, forced: boolean) {
    if (this.done.has(ball.id)) return;
    this.done.add(ball.id);
    const { x, y } = ball.body.position;
    Composite.remove(this.engine.world, ball.body);
    this.balls.delete(ball.id);
    const clampedX = Math.min(this.layout.width - 1, Math.max(1, x));
    this.handlers.onLand({ id: ball.id, x: clampedX, y: Math.min(y, this.layout.landY), forced });
  }
}
