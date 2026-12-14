"use client";

import { useEffect, useRef } from "react";
import { PEG_INFO } from "../lib/config";
import { PlinkoPhysics } from "../lib/physics";
import { PlinkoRenderer } from "../lib/renderer";
import { seededRng } from "../lib/rng";
import { playSound } from "../hooks/useSound";
import { useGame } from "../store/gameStore";
import { usePlinkoSettings } from "../store/settingsStore";

interface Props {
  /** Freezes the physics and the clock, e.g. while a dialog is open. */
  paused: boolean;
  /** Called when the player releases a ball. */
  onDrop: () => void;
}

/**
 * The canvas. It owns the physics world and the renderer, and runs the frame loop.
 * The game rules live in the store: this component only reports what happened.
 */
export function PlinkoBoard({ paused, onDrop }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const dropRef = useRef(onDrop);
  useEffect(() => {
    pausedRef.current = paused;
    dropRef.current = onDrop;
  });

  useEffect(() => {
    const el = canvas.current;
    const box = wrap.current;
    if (!el || !box) return;
    const { layout, seed } = useGame.getState();
    const renderer = new PlinkoRenderer(el, layout);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    renderer.reduceMotion = motion.matches;
    renderer.aimBall = useGame.getState().ball;
    const rng = seededRng(seed ^ 0x9e3779b9);

    const physics = new PlinkoPhysics(layout, rng, {
      onLand: ({ id, x }) => {
        renderer.endTrail(id);
        const game = useGame.getState();
        const before = game.combo;
        const result = game.land(id, x, Math.random());
        if (!result) return;
        renderer.landing(x, result, game.ball);
        playSound("land", result.multiplier);
        if (result.multiplier >= 5) playSound("celebrate");
        if (result.combo > 1 && result.combo !== before) playSound("combo", result.combo);
        if (result.nearMiss) playSound("nearMiss");
      },
      onPegHit: ({ pegId, kind, x, y, speed, first }) => {
        renderer.flashPeg(pegId);
        if (kind === "normal") return playSound("peg", speed);
        playSound("peg", speed);
        if (!first) return;
        playSound(kind);
        renderer.burst(x, y, PEG_INFO[kind].color);
        if (kind === "bonus") {
          useGame.getState().bonusPeg();
          renderer.text(x, y - 8, "+50", PEG_INFO.bonus.color, 13, 0.9);
        }
      },
      onWallHit: (_id, speed) => {
        if (speed > 120) playSound("wall");
      },
    });

    // Fit the board inside its box, keeping the proportions.
    const fit = () => {
      const width = Math.max(120, Math.min(box.clientWidth, (box.clientHeight * layout.width) / layout.height));
      el.style.width = `${width}px`;
      el.style.height = `${(width * layout.height) / layout.width}px`;
      renderer.resize(width, window.devicePixelRatio || 1);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    // The multipliers are drawn in the display font, so redraw once it has loaded.
    void document.fonts?.load("800 14px " + getComputedStyle(el).getPropertyValue("--font-oxanium")).then(() => renderer.repaint());

    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(100, now - last);
      last = now;
      const game = useGame.getState();
      renderer.shakeEnabled = usePlinkoSettings.getState().shake;
      if (!pausedRef.current) {
        for (const drop of game.takeDrops()) physics.drop(drop.id, drop.x, drop.ball);
        physics.update(dt);
        game.tick(dt);
      }
      const state = useGame.getState();
      renderer.draw(
        pausedRef.current ? 0 : dt,
        physics.views(),
        {
          x: state.selectedDropPosition,
          ready: state.status === "playing" && (state.ballsRemaining === null || state.ballsRemaining > 0),
          visible: state.status === "playing",
        },
      );
    };
    frame = requestAnimationFrame(loop);

    const onMotion = () => (renderer.reduceMotion = motion.matches);
    motion.addEventListener("change", onMotion);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener("change", onMotion);
      physics.destroy();
    };
  }, []);

  /** Pointer x on the board, in the board's own units. */
  const aimAt = (clientX: number) => {
    const el = canvas.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const { layout, setAim } = useGame.getState();
    setAim(((clientX - rect.left) / rect.width) * layout.width);
  };

  return (
    <div ref={wrap} className="pl-board-box">
      <canvas
        ref={canvas}
        className="pl-canvas"
        role="img"
        aria-label="Plinko board. Move the pointer or use the arrow keys to choose where to drop, then drop a ball."
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") e.currentTarget.setPointerCapture(e.pointerId);
          aimAt(e.clientX);
        }}
        onPointerMove={(e) => aimAt(e.clientX)}
        onPointerUp={(e) => {
          aimAt(e.clientX);
          if (!pausedRef.current) dropRef.current();
        }}
      />
    </div>
  );
}
