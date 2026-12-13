import type { KeyboardEvent } from "react";
import { BOARD_SIZE } from "../lib/gameLogic";

const ARROWS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -BOARD_SIZE,
  ArrowDown: BOARD_SIZE,
};

/** Moves focus around a board. Only one square at a time is in the tab order. */
export function moveWithArrows(event: KeyboardEvent<HTMLDivElement>) {
  const cell = event.target as HTMLElement;
  const step = ARROWS[event.key];
  if (!step || cell.dataset.index === undefined) return;
  event.preventDefault();

  const from = Number(cell.dataset.index);
  const to = from + step;
  const leavesRow = Math.abs(step) === 1 && Math.floor(to / BOARD_SIZE) !== Math.floor(from / BOARD_SIZE);
  const next = leavesRow ? null : event.currentTarget.querySelector<HTMLElement>(`[data-index="${to}"]`);
  if (!next) return;
  cell.tabIndex = -1;
  next.tabIndex = 0;
  next.focus();
}
