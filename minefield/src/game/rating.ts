import type { Difficulty } from "./difficulty";

export type Stars = 1 | 2 | 3;

/**
 * 1 star for winning, 2 for winning within the target time, 3 for winning
 * within the excellent time without ever flagging a safe tile.
 */
export function rateWin(difficulty: Difficulty, timeMs: number, wrongFlags: number): Stars {
  // Whole seconds, so the rating agrees with the clock the player sees.
  const seconds = Math.floor(timeMs / 1000);
  if (seconds <= difficulty.excellentSeconds && wrongFlags === 0) return 3;
  if (seconds <= difficulty.targetSeconds) return 2;
  return 1;
}
