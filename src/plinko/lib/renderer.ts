import { BALLS, PEG_INFO, formatMultiplier, slotColor } from "./config";
import type { BallView } from "./physics";
import type { BallTypeId, BoardLayout, LandingResult, Peg } from "../types/plinko";

const BOARD_BG = "#191e2e";
const BOARD_EDGE = "#2c3350";
const PEG_COLOR = "#aab6ff";
const TRAIL_LENGTH = 16;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  life: number;
  max: number;
}

export interface Aim {
  x: number;
  /** The player can drop right now. */
  ready: boolean;
  visible: boolean;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Draws the board. The still parts (panel, slots, pegs) are painted once into an
 * off-screen canvas; each frame copies that and adds what moves.
 */
export class PlinkoRenderer {
  private ctx: CanvasRenderingContext2D;
  private still: HTMLCanvasElement;
  private dpr = 1;
  private scale = 1;
  private flashes = new Map<number, number>();
  private glows: number[];
  private trails = new Map<number, { x: number; y: number }[]>();
  private particles: Particle[] = [];
  private texts: FloatText[] = [];
  private shake = 0;
  private time = 0;
  private sprites = new Map<string, HTMLCanvasElement>();
  private font = "ui-sans-serif, system-ui, sans-serif";
  reduceMotion = false;
  shakeEnabled = true;

  constructor(
    private canvas: HTMLCanvasElement,
    private layout: BoardLayout,
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.still = document.createElement("canvas");
    this.glows = new Array(layout.slotCount).fill(0);
    const family = getComputedStyle(canvas).getPropertyValue("--font-oxanium").trim();
    if (family) this.font = `${family}, ${this.font}`;
  }

  /** Sets the size on screen, in CSS pixels. */
  resize(cssWidth: number, dpr: number) {
    this.dpr = Math.min(2, dpr);
    this.scale = cssWidth / this.layout.width;
    const w = Math.round(cssWidth * this.dpr);
    const h = Math.round(this.layout.height * this.scale * this.dpr);
    this.canvas.width = this.still.width = w;
    this.canvas.height = this.still.height = h;
    this.sprites.clear();
    this.paintStill();
  }

  /** Call once fonts have loaded, so the multipliers use the right one. */
  repaint() {
    this.paintStill();
  }

  flashPeg(id: number) {
    this.flashes.set(id, 1);
  }

  /** Where a ball landed: glows the slot, throws sparks and shows the points. */
  landing(x: number, result: LandingResult, ball: BallTypeId) {
    const { layout } = this;
    const cx = (result.slot + 0.5) * layout.slotWidth;
    const color = slotColor(result.multiplier);
    this.glows[result.slot] = 1;
    const high = result.multiplier >= 5;
    const count = this.reduceMotion ? 0 : high ? 34 : 8;
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * (high ? 2.6 : 1.6);
      const speed = (high ? 70 : 40) + Math.random() * (high ? 150 : 70);
      this.particles.push({
        x: cx,
        y: layout.landY - 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        max: 0.5 + Math.random() * 0.5,
        color: high && i % 3 === 0 ? "#ffffff" : color,
        size: 1.5 + Math.random() * 2,
      });
    }
    const y = layout.slotTop - 14;
    this.text(cx, y, `+${result.points.toLocaleString("en-US")}`, high ? color : "#f5f5fa", high ? 17 : 14, 1.1);
    if (result.perfect) this.text(cx, y - 24, "PERFECT", "#ffd166", 12, 1.3);
    else if (result.nearMiss) this.text(cx, y - 22, "NEAR MISS", "#ff5da2", 11, 1.2);
    else if (result.lucky) this.text(cx, y - 22, "LUCKY +300", BALLS[ball].colors[1], 11, 1.3);
    if (result.combo > 1 && high) this.text(cx, y - (result.perfect ? 44 : 24), `COMBO x${result.combo}`, "#39d9ff", 12, 1.3);
    if (high && this.shakeEnabled && !this.reduceMotion) this.shake = Math.max(this.shake, result.multiplier >= 10 ? 4 : 2.5);
  }

  /** Floating text such as the +50 from a bonus peg. */
  text(x: number, y: number, text: string, color: string, size: number, seconds: number) {
    this.texts.push({ x, y, text, color, size, life: 0, max: seconds });
  }

  /** A short burst of sparks, e.g. from a special peg. */
  burst(x: number, y: number, color: string, count = 8) {
    if (this.reduceMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * 70;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        max: 0.3 + Math.random() * 0.3,
        color,
        size: 1.2 + Math.random() * 1.5,
      });
    }
  }

  /** Forget a ball's trail when it lands. */
  endTrail(id: number) {
    this.trails.delete(id);
  }

  /** True while something is still animating after the physics has stopped. */
  get busy() {
    return this.particles.length > 0 || this.texts.length > 0 || this.flashes.size > 0 || this.shake > 0.05;
  }

  draw(dtMs: number, balls: BallView[], aim: Aim, magnetsPulse = true) {
    const dt = dtMs / 1000;
    this.time += dt;
    const { ctx, canvas } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(this.still, 0, 0);

    const k = this.dpr * this.scale;
    let sx = 0;
    let sy = 0;
    if (this.shake > 0.05) {
      sx = (Math.random() - 0.5) * this.shake * 2 * this.dpr;
      sy = (Math.random() - 0.5) * this.shake * 2 * this.dpr;
      this.shake *= Math.pow(0.001, dt);
    } else this.shake = 0;
    ctx.setTransform(k, 0, 0, k, sx, sy);

    this.drawSlotGlows(dt);
    this.drawFlashes(dt, magnetsPulse);
    if (aim.visible) this.drawAim(aim);
    this.drawBalls(balls);
    this.drawParticles(dt);
    this.drawTexts(dt);
  }

  // ---------- still layer ----------

  private paintStill() {
    const ctx = this.still.getContext("2d")!;
    const { layout } = this;
    const k = this.dpr * this.scale;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, layout.width, layout.height);

    // Panel
    const bg = ctx.createLinearGradient(0, 0, 0, layout.height);
    bg.addColorStop(0, "#1c2236");
    bg.addColorStop(1, "#141827");
    ctx.fillStyle = bg;
    roundRect(ctx, 0, 0, layout.width, layout.height, 18);
    ctx.fill();
    const glow = ctx.createRadialGradient(layout.width / 2, 150, 10, layout.width / 2, 150, 260);
    glow.addColorStop(0, "rgba(124,92,252,0.14)");
    glow.addColorStop(1, "rgba(124,92,252,0)");
    ctx.fillStyle = glow;
    roundRect(ctx, 0, 0, layout.width, layout.height, 18);
    ctx.fill();

    this.paintSlots(ctx);
    for (const peg of layout.pegs) this.paintPeg(ctx, peg);

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = BOARD_EDGE;
    roundRect(ctx, 0.75, 0.75, layout.width - 1.5, layout.height - 1.5, 18);
    ctx.stroke();
  }

  private paintSlots(ctx: CanvasRenderingContext2D) {
    const { layout } = this;
    const depth = layout.height - layout.slotTop;
    for (let i = 0; i < layout.slotCount; i++) {
      const m = layout.multipliers[i];
      const color = slotColor(m);
      const x = i * layout.slotWidth;
      const g = ctx.createLinearGradient(0, layout.slotTop, 0, layout.height);
      g.addColorStop(0, hexAlpha(color, 0.06));
      g.addColorStop(1, hexAlpha(color, m >= 5 ? 0.5 : 0.32));
      ctx.fillStyle = g;
      ctx.fillRect(x + 1.5, layout.slotTop, layout.slotWidth - 3, depth);

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(x + 4, layout.height - 5, layout.slotWidth - 8, 2.5);
      ctx.globalAlpha = 1;

      ctx.font = `800 ${m >= 10 ? 15 : 14}px ${this.font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = m >= 2 ? "#ffffff" : "#c9d1ee";
      ctx.fillText(formatMultiplier(m), x + layout.slotWidth / 2, layout.height - 20);
    }
    // Dividers, drawn where the physics puts them.
    ctx.fillStyle = "#3a4468";
    for (let i = 1; i < layout.slotCount; i++) {
      const x = i * layout.slotWidth;
      roundRect(ctx, x - 1.5, layout.slotTop, 3, depth, 1.5);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, layout.slotTop, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private paintPeg(ctx: CanvasRenderingContext2D, peg: Peg) {
    const color = peg.kind === "normal" ? PEG_COLOR : PEG_INFO[peg.kind].color;
    const halo = ctx.createRadialGradient(peg.x, peg.y, peg.r * 0.5, peg.x, peg.y, peg.r * 3.2);
    halo.addColorStop(0, hexAlpha(color, peg.kind === "normal" ? 0.28 : 0.45));
    halo.addColorStop(1, hexAlpha(color, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(peg.x, peg.y, peg.r * 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = peg.kind === "normal" ? "#dfe5ff" : color;
    ctx.beginPath();
    ctx.arc(peg.x, peg.y, peg.r, 0, Math.PI * 2);
    ctx.fill();
    if (peg.kind === "normal") return;

    // The mark that tells special pegs apart, also by shape for color-blind players.
    ctx.strokeStyle = "#10131f";
    ctx.fillStyle = "#10131f";
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const { x, y } = peg;
    ctx.beginPath();
    if (peg.kind === "boost") {
      ctx.moveTo(x - 2.5, y + 0.5);
      ctx.lineTo(x, y - 2);
      ctx.lineTo(x + 2.5, y + 0.5);
      ctx.moveTo(x - 2.5, y + 3);
      ctx.lineTo(x, y + 0.5);
      ctx.lineTo(x + 2.5, y + 3);
      ctx.stroke();
    } else if (peg.kind === "bounce") {
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (peg.kind === "magnet") {
      ctx.arc(x, y, 2.7, Math.PI, 0);
      ctx.moveTo(x - 2.7, y);
      ctx.lineTo(x - 2.7, y + 2.5);
      ctx.moveTo(x + 2.7, y);
      ctx.lineTo(x + 2.7, y + 2.5);
      ctx.stroke();
    } else if (peg.kind === "bonus") {
      ctx.moveTo(x - 3, y);
      ctx.lineTo(x + 3, y);
      ctx.moveTo(x, y - 3);
      ctx.lineTo(x, y + 3);
      ctx.stroke();
    } else {
      ctx.moveTo(x + 0.8, y - 3.3);
      ctx.lineTo(x - 2, y + 0.4);
      ctx.lineTo(x + 2, y - 0.4);
      ctx.lineTo(x - 0.8, y + 3.3);
      ctx.stroke();
    }
  }

  // ---------- moving layer ----------

  private drawSlotGlows(dt: number) {
    const { ctx, layout } = this;
    for (let i = 0; i < this.glows.length; i++) {
      const glow = this.glows[i];
      if (glow <= 0) continue;
      this.glows[i] = Math.max(0, glow - dt * 1.8);
      const color = slotColor(layout.multipliers[i]);
      ctx.globalAlpha = glow * 0.75;
      const g = ctx.createLinearGradient(0, layout.slotTop - 14, 0, layout.height);
      g.addColorStop(0, hexAlpha(color, 0));
      g.addColorStop(1, hexAlpha(color, 0.9));
      ctx.fillStyle = g;
      ctx.fillRect(i * layout.slotWidth + 1.5, layout.slotTop - 14, layout.slotWidth - 3, layout.height - layout.slotTop + 14);
    }
    ctx.globalAlpha = 1;
  }

  private drawFlashes(dt: number, pulse: boolean) {
    const { ctx, layout } = this;
    for (const [id, amount] of this.flashes) {
      const peg = layout.pegs[id];
      const color = peg.kind === "normal" ? "#ffffff" : PEG_INFO[peg.kind].color;
      ctx.globalAlpha = amount;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(peg.x, peg.y, peg.r + 4 * amount, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = amount * 0.35;
      ctx.beginPath();
      ctx.arc(peg.x, peg.y, peg.r * 3.4 * (1.3 - amount * 0.4), 0, Math.PI * 2);
      ctx.fill();
      const next = amount - dt * 4.5;
      if (next <= 0) this.flashes.delete(id);
      else this.flashes.set(id, next);
    }
    ctx.globalAlpha = 1;
    if (!pulse || this.reduceMotion) return;
    // Magnet pegs breathe a faint ring, to show how far they reach.
    for (const peg of layout.pegs) {
      if (peg.kind !== "magnet") continue;
      const phase = (this.time * 0.7 + peg.id * 0.37) % 1;
      ctx.globalAlpha = (1 - phase) * 0.35;
      ctx.strokeStyle = PEG_INFO.magnet.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(peg.x, peg.y, 8 + phase * 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private drawAim({ x, ready }: Aim) {
    const { ctx, layout } = this;
    // The stretch the player may drop from.
    ctx.lineCap = "round";
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(170,182,255,0.28)";
    ctx.beginPath();
    ctx.moveTo(layout.dropMin, layout.dropY - 14);
    ctx.lineTo(layout.dropMax, layout.dropY - 14);
    ctx.stroke();
    for (const edge of [layout.dropMin, layout.dropMax]) {
      ctx.beginPath();
      ctx.moveTo(edge, layout.dropY - 18);
      ctx.lineTo(edge, layout.dropY - 10);
      ctx.stroke();
    }
    // Guide line
    ctx.setLineDash([2, 6]);
    ctx.strokeStyle = ready ? "rgba(57,217,255,0.5)" : "rgba(170,182,255,0.2)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, layout.dropY + layout.ballRadius + 2);
    ctx.lineTo(x, layout.slotTop - 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.globalAlpha = ready ? 0.9 + Math.sin(this.time * 6) * 0.1 : 0.35;
    const sprite = this.sprite(this.aimBall);
    const s = sprite.width / this.dpr / this.scale;
    ctx.drawImage(sprite, x - s / 2, layout.dropY - s / 2, s, s);
    ctx.globalAlpha = 1;
  }

  /** The ball type that the aim indicator previews. */
  aimBall: BallTypeId = "classic";

  private drawBalls(balls: BallView[]) {
    const { ctx } = this;
    const live = new Set<number>();
    for (const b of balls) {
      live.add(b.id);
      let trail = this.trails.get(b.id);
      if (!trail) this.trails.set(b.id, (trail = []));
      trail.push({ x: b.x, y: b.y });
      if (trail.length > TRAIL_LENGTH) trail.shift();
    }
    for (const id of this.trails.keys()) if (!live.has(id)) this.trails.delete(id);

    for (const b of balls) {
      const info = BALLS[b.type];
      const trail = this.trails.get(b.id)!;
      const color = b.type === "neon" ? `hsl(${(this.time * 120) % 360} 90% 65%)` : info.colors[1];
      for (let i = 1; i < trail.length; i++) {
        const t = i / trail.length;
        ctx.globalAlpha = t * 0.35;
        ctx.strokeStyle = color;
        ctx.lineWidth = this.layout.ballRadius * 1.6 * t;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const sprite = this.sprite(b.type);
      const s = sprite.width / this.dpr / this.scale;
      if (b.type === "neon") {
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(b.x, b.y, this.layout.ballRadius * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(sprite, b.x - s / 2, b.y - s / 2, s, s);
    }
  }

  private drawParticles(dt: number) {
    const { ctx } = this;
    this.particles = this.particles.filter((p) => (p.life += dt) < p.max);
    for (const p of this.particles) {
      p.vy += 260 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = 1 - p.life / p.max;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawTexts(dt: number) {
    const { ctx } = this;
    this.texts = this.texts.filter((t) => (t.life += dt) < t.max);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const t of this.texts) {
      const p = t.life / t.max;
      const pop = p < 0.12 ? 0.7 + (p / 0.12) * 0.4 : 1.1 - Math.min(0.1, (p - 0.12) * 0.4);
      ctx.globalAlpha = p > 0.65 ? 1 - (p - 0.65) / 0.35 : 1;
      ctx.font = `800 ${t.size * pop}px ${this.font}`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(16,19,31,0.85)";
      ctx.lineJoin = "round";
      const y = t.y - p * 22;
      // Keep the text on the board when a ball lands in an edge slot.
      const half = ctx.measureText(t.text).width / 2 + 5;
      const x = Math.min(this.layout.width - half, Math.max(half, t.x));
      ctx.strokeText(t.text, x, y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, x, y);
    }
    ctx.globalAlpha = 1;
  }

  /** A ball drawn once at the current scale, then copied. */
  private sprite(type: BallTypeId): HTMLCanvasElement {
    const cached = this.sprites.get(type);
    if (cached) return cached;
    const r = this.layout.ballRadius;
    const size = r * 2 + 8;
    const canvas = document.createElement("canvas");
    const px = Math.ceil(size * this.scale * this.dpr);
    canvas.width = canvas.height = px;
    const ctx = canvas.getContext("2d")!;
    const k = px / size;
    ctx.scale(k, k);
    const info = BALLS[type];
    const c = size / 2;
    const halo = ctx.createRadialGradient(c, c, r * 0.6, c, c, c);
    halo.addColorStop(0, hexAlpha(info.colors[1], 0.5));
    halo.addColorStop(1, hexAlpha(info.colors[1], 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(c - r * 0.35, c - r * 0.4, r * 0.1, c, c, r);
    body.addColorStop(0, info.colors[0]);
    body.addColorStop(1, info.colors[1]);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fill();
    this.sprites.set(type, canvas);
    return canvas;
  }
}

/** "#rrggbb" with an alpha. */
function hexAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
