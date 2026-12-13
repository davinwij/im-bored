"use client";

import { Flame, X } from "lucide-react";
import { memo } from "react";
import { coordinateName } from "../lib/gameLogic";
import { underFire, useSeaGame } from "../store/gameStore";
import type { CellState, Side } from "../types/game";

const STATE_NAMES: Record<CellState, string> = {
  unknown: "not attacked",
  miss: "miss",
  hit: "hit",
  sunk: "destroyed ship",
};

/**
 * One square of sea. It only ever learns what has been fired at, so nothing on
 * screen can give away where the hidden ships are.
 */
export const BoardCell = memo(function BoardCell({ side, index }: { side: Side; index: number }) {
  const state = useSeaGame((s) => s[side].cells[index]);
  const targeted = useSeaGame((s) => s.target === index && underFire(s.turn) === side);

  return (
    <button
      type="button"
      className="cell"
      data-index={index}
      data-state={state}
      data-targeted={targeted || undefined}
      aria-label={`${coordinateName(index)}: ${STATE_NAMES[state]}`}
      aria-disabled={side === "own" || state !== "unknown"}
      // Only one enemy square is in the tab order; arrow keys move between them.
      tabIndex={side === "enemy" && index === 0 ? 0 : -1}
    >
      {state === "miss" && <X className="cell-mark" strokeWidth={3.5} />}
      {state === "hit" && <Flame className="cell-flame" fill="currentColor" strokeWidth={1.5} />}
    </button>
  );
});
