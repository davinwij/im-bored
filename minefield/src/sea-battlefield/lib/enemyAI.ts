/**
 * The computer opponent. It is given only what a player would see (misses, hits
 * and destroyed squares), never where your ships are.
 */
import type { CellState } from "../types/game";
import { BOARD_SIZE } from "./gameLogic";

const DIRECTIONS = [1, -1, BOARD_SIZE, -BOARD_SIZE];

/** The neighboring square in a direction, or null past the edge. */
function step(index: number, direction: number): number | null {
  const next = index + direction;
  if (next < 0 || next >= BOARD_SIZE * BOARD_SIZE) return null;
  const sideways = Math.abs(direction) === 1;
  if (sideways && Math.floor(next / BOARD_SIZE) !== Math.floor(index / BOARD_SIZE)) return null;
  return next;
}

/**
 * Picks the next square to fire at. It shoots at random until it hits something,
 * then tries the squares around the hit, and follows the line once two hits
 * show which way the ship lies.
 */
export function chooseTarget(cells: readonly CellState[], random: () => number = Math.random): number {
  const open = (i: number | null): i is number => i !== null && cells[i] === "unknown";
  const isHit = (i: number | null) => i !== null && cells[i] === "hit";
  const hits = cells.flatMap((state, i) => (state === "hit" ? [i] : []));

  const lineEnds = hits.flatMap((hit) =>
    DIRECTIONS.flatMap((direction) => {
      if (!isHit(step(hit, -direction))) return [];
      let end = step(hit, direction);
      while (isHit(end)) end = step(end!, direction);
      return open(end) ? [end] : [];
    }),
  );
  const beside = hits.flatMap((hit) => DIRECTIONS.map((d) => step(hit, d)).filter(open));
  const anywhere = cells.flatMap((state, i) => (state === "unknown" ? [i] : []));

  const choices = lineEnds.length ? lineEnds : beside.length ? beside : anywhere;
  return choices[Math.floor(random() * choices.length)];
}
