"use client";

import { motion } from "framer-motion";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FLIGHT_MS } from "../hooks/useGame";
import { BOARD_SIZE } from "../lib/gameLogic";
import { useShallow } from "zustand/react/shallow";
import { attackerOf, underFire, useSeaGame } from "../store/gameStore";
import type { Shot, Side } from "../types/game";

/** How far below the grid the launcher sits. */
const LAUNCHER_DEPTH_PX = 30;

/** The middle of a square, as a fraction of the grid. */
const centerOf = (index: number) => ({
  x: ((index % BOARD_SIZE) + 0.5) / BOARD_SIZE,
  y: (Math.floor(index / BOARD_SIZE) + 0.5) / BOARD_SIZE,
});

type Point = { x: number; y: number };

/** Keyframes for a lobbed shot: position, and the angle that keeps the nose forward. */
function arc(from: Point, to: Point, lift: number, steps = 16) {
  const peak = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - lift };
  const x: number[] = [];
  const y: number[] = [];
  const rotate: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) ** 1.25; // gathers speed as it falls
    const u = 1 - t;
    x.push(u * u * from.x + 2 * u * t * peak.x + t * t * to.x);
    y.push(u * u * from.y + 2 * u * t * peak.y + t * t * to.y);
    const dx = u * (peak.x - from.x) + t * (to.x - peak.x);
    const dy = u * (peak.y - from.y) + t * (to.y - peak.y);
    let angle = (Math.atan2(dx, -dy) * 180) / Math.PI; // 0 is straight up
    const previous = rotate.at(-1);
    // Turn the short way round.
    if (previous !== undefined) angle += Math.round((previous - angle) / 360) * 360;
    rotate.push(angle);
  }
  return { x, y, rotate };
}

function Missile({ target, size, side }: { target: number; size: number; side: Side }) {
  const center = centerOf(target);
  // Yours rise from the launcher below; the AI's drop in from above.
  const from = { x: size / 2, y: side === "enemy" ? size + LAUNCHER_DEPTH_PX : -LAUNCHER_DEPTH_PX };
  const path = arc(from, { x: center.x * size, y: center.y * size }, size * 0.28);
  const flight = { duration: FLIGHT_MS / 1000, ease: "linear" as const };

  return (
    <>
      {[1, 2, 3, 4].map((n) => (
        <motion.span
          key={n}
          className="trail"
          style={{ opacity: 0.7 - n * 0.14 }}
          initial={{ x: from.x, y: from.y, scale: 1 - n * 0.15 }}
          animate={{ x: path.x, y: path.y }}
          transition={{ ...flight, delay: n * 0.028 }}
        />
      ))}
      <motion.span
        className="missile"
        initial={{ x: from.x, y: from.y, rotate: path.rotate[0] }}
        animate={{ x: path.x, y: path.y, rotate: path.rotate }}
        transition={flight}
      >
        <svg viewBox="0 0 20 40">
          <path d="M10 1c4 4 5.500 9 5.500 14v13h-11V15C4.500 10 6 5 10 1z" fill="var(--ink)" />
          <path d="M5 19 0 31h5zM15 19l5 12h-5zM4.500 24h11v4h-11z" fill="var(--hit-2)" />
          <path d="M6 29h8l-4 11z" fill="var(--hit)" />
        </svg>
      </motion.span>
    </>
  );
}

/** Particle directions, in squares. */
const burst = (count: number, reach: number, lift: number) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const distance = reach * (i % 2 ? 1 : 0.7);
    return { "--dx": Math.cos(angle) * distance, "--dy": Math.sin(angle) * distance - lift };
  });

const DROPS = burst(10, 0.95, 0.35);
const SPARKS = burst(10, 1.15, 0);
const BIG_SPARKS = burst(14, 1.7, 0.1);

function Spot({ at, children }: { at: number; children: ReactNode }) {
  const { x, y } = centerOf(at);
  return (
    <div className="fx-spot" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
      {children}
    </div>
  );
}

function Splash({ at }: { at: number }) {
  return (
    <Spot at={at}>
      {[0, 140, 280].map((delay) => (
        <span key={delay} className="fx-ripple" style={{ animationDelay: `${delay}ms` }} />
      ))}
      {DROPS.map((direction, i) => (
        <span key={i} className="fx-drop" style={direction as CSSProperties} />
      ))}
    </Spot>
  );
}

function Explosion({ at, big = false, delayMs = 0 }: { at: number; big?: boolean; delayMs?: number }) {
  const delay = { animationDelay: `${delayMs}ms` };
  return (
    <Spot at={at}>
      <span className="fx-flash" data-big={big || undefined} style={delay} />
      <span className="fx-ring" style={delay} />
      {(big ? BIG_SPARKS : SPARKS).map((direction, i) => (
        <span key={i} className="fx-spark" style={{ ...direction, ...delay } as CSSProperties} />
      ))}
    </Spot>
  );
}

function Impact({ shot, side }: { shot: Shot; side: Side }) {
  const wreck = useSeaGame((s) => s[side].fleet.find((ship) => ship.id === shot.sunk));
  if (shot.result === "miss") return <Splash at={shot.index} />;
  if (!wreck) return <Explosion at={shot.index} />;
  // A destroyed ship goes up square by square.
  return wreck.cells.map((cell, i) => <Explosion key={cell} at={cell} big delayMs={i * 90} />);
}

/** The missile heading for a board, and the splash or explosion where the last one landed. */
export function AttackFeedback({ side }: { side: Side }) {
  const target = useSeaGame((s) => (underFire(s.turn) === side ? s.target : null));
  const shots = useSeaGame(useShallow((s) => s.log.filter((e) => e.by === attackerOf(side))));
  const layer = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);
  // Shots fired before this board appeared don't explode again.
  const [earlier] = useState(shots.length);
  const last = shots.length > earlier ? shots[shots.length - 1] : undefined;

  useLayoutEffect(() => {
    if (target !== null && layer.current) setSize(layer.current.offsetWidth);
  }, [target]);

  return (
    <div ref={layer} className="feedback" aria-hidden="true">
      {last && <Impact key={`impact-${shots.length}`} shot={last} side={side} />}
      {target !== null && size > 0 && (
        <Missile key={`missile-${shots.length}`} target={target} size={size} side={side} />
      )}
    </div>
  );
}
