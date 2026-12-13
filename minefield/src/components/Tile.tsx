"use client";

import { motion } from "framer-motion";
import { Bomb, Flag, TriangleAlert } from "lucide-react";
import { memo, type CSSProperties } from "react";
import { DIFFICULTIES } from "@/game/difficulty";
import type { Cell } from "@/game/engine";
import { useGame } from "@/store/game";

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

function Explosion({ size }: { size: number }) {
  return (
    <>
      {[0, 0.15].map((delay) => (
        <motion.span
          key={delay}
          aria-hidden="true"
          className="shockwave"
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 4.5, opacity: [1, 0] }}
          transition={{ duration: 0.75, delay, ease: "easeOut" }}
        />
      ))}
      {SPARK_ANGLES.map((angle) => (
        <motion.span
          key={angle}
          aria-hidden="true"
          className="spark"
          initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
          animate={{
            x: Math.cos((angle * Math.PI) / 180) * size * 1.9,
            y: Math.sin((angle * Math.PI) / 180) * size * 1.9,
            scale: 0.2,
            opacity: 0,
          }}
          transition={{ duration: 0.65, ease: "easeOut" }}
        />
      ))}
      <motion.span
        aria-hidden="true"
        className="tile-icon"
        initial={{ scale: 0 }}
        animate={{ scale: [0, 1.7, 0.9, 1.1], rotate: [0, -18, 12, 0] }}
        transition={{ duration: 0.65 }}
      >
        <Bomb size={Math.round(size * 0.66)} strokeWidth={2.5} />
      </motion.span>
    </>
  );
}

/** What a tile shows. A number is an open safe tile. */
type Face = number | "hidden" | "flag" | "wrong-flag" | "mine" | "exploded";

function faceOf(cell: Cell, lost: boolean): Face {
  if (cell.exploded) return "exploded";
  if (cell.flagged) return lost && !cell.mine ? "wrong-flag" : "flag";
  // A loss also uncovers the mines that were never touched.
  if (lost && cell.mine) return "mine";
  return cell.revealed ? cell.adjacent : "hidden";
}

function describeFace(face: Face) {
  if (face === "hidden") return "hidden";
  if (face === "flag") return "flagged";
  if (face === "wrong-flag") return "wrong flag";
  if (face === "mine" || face === "exploded") return "mine";
  return `${face} adjacent mines`;
}

/** Cascades spread out from the click, and mines surface in a ring around a blast. */
function revealDelayMs(index: number, cols: number, face: Face): number {
  const { cells, explodedIndex } = useGame.getState();
  if (face !== "mine" && face !== "wrong-flag") return Math.min((cells[index]?.wave ?? 0) * 32, 650);
  if (explodedIndex === null) return 0;
  const distance = Math.hypot(
    Math.floor(index / cols) - Math.floor(explodedIndex / cols),
    (index % cols) - (explodedIndex % cols),
  );
  return Math.round(Math.min(200 + distance * 45, 1200));
}

interface TileProps {
  index: number;
  /** Place on screen, which differs from `index` when the board is sideways. */
  position: number;
  /** Stagger for the waves when a board appears and when it is won. */
  delayMs: number;
  size: number;
}

export const Tile = memo(function Tile({ index, position, delayMs, size }: TileProps) {
  // A single subscription that changes only when the tile looks different. With
  // up to 720 tiles, this keeps a move from re-rendering the whole board.
  const face = useGame((s) => {
    const cell = s.cells[index];
    return cell ? faceOf(cell, s.status === "lost") : null;
  });

  // Missing for a moment while a smaller board replaces a larger one.
  if (face === null) return <span className="tile" />;

  const cols = DIFFICULTIES[useGame.getState().difficulty].cols;
  const number = typeof face === "number" ? face : 0;
  const open = typeof face === "number" || face === "mine" || face === "exploded";
  const iconSize = Math.round(size * 0.62);
  const where = `Row ${Math.floor(index / cols) + 1}, column ${(index % cols) + 1}`;

  return (
    <button
      type="button"
      className="tile"
      data-index={index}
      data-position={position}
      data-open={open}
      data-number={number || undefined}
      data-mine={face === "mine" || face === "exploded" || undefined}
      data-exploded={face === "exploded" || undefined}
      data-wrong={face === "wrong-flag" || undefined}
      tabIndex={position === 0 ? 0 : -1}
      aria-label={`${where}: ${describeFace(face)}`}
      style={{ "--delay": `${delayMs}ms`, "--reveal": `${revealDelayMs(index, cols, face)}ms` } as CSSProperties}
    >
      {number > 0 && (
        <span aria-hidden="true" className="tile-number" style={{ color: `var(--n${number})` }}>
          {number}
        </span>
      )}

      {face === "flag" && (
        <span aria-hidden="true" className="tile-icon tile-flag text-flag">
          <Flag size={iconSize} fill="currentColor" strokeWidth={2.5} />
        </span>
      )}

      {face === "wrong-flag" && (
        <span aria-hidden="true" className="tile-icon tile-warning">
          <TriangleAlert size={iconSize} strokeWidth={2.5} />
        </span>
      )}

      {face === "mine" && (
        <span aria-hidden="true" className="tile-icon tile-mine">
          <span className="mine-pulse">
            <Bomb size={iconSize} strokeWidth={2.25} />
          </span>
        </span>
      )}

      {face === "exploded" && <Explosion size={size} />}
    </button>
  );
});
