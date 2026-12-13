export type DifficultyId = "easy" | "medium" | "hard" | "extreme" | "impossible";

export interface Difficulty {
  id: DifficultyId;
  name: string;
  rows: number;
  cols: number;
  mines: number;
  /** Winning within this many seconds earns 2 stars. */
  targetSeconds: number;
  /** Winning within this many seconds, without a wrong flag, earns 3 stars. */
  excellentSeconds: number;
}

export const DIFFICULTY_ORDER: readonly DifficultyId[] = [
  "easy",
  "medium",
  "hard",
  "extreme",
  "impossible",
];

export const DIFFICULTIES: Record<DifficultyId, Difficulty> = {
  easy: { id: "easy", name: "Easy", rows: 9, cols: 9, mines: 10, targetSeconds: 60, excellentSeconds: 30 },
  medium: { id: "medium", name: "Medium", rows: 16, cols: 16, mines: 40, targetSeconds: 180, excellentSeconds: 100 },
  hard: { id: "hard", name: "Hard", rows: 16, cols: 30, mines: 99, targetSeconds: 360, excellentSeconds: 210 },
  extreme: { id: "extreme", name: "Extreme", rows: 20, cols: 30, mines: 150, targetSeconds: 600, excellentSeconds: 360 },
  impossible: { id: "impossible", name: "Impossible", rows: 24, cols: 30, mines: 220, targetSeconds: 900, excellentSeconds: 600 },
};

export function isDifficultyId(value: unknown): value is DifficultyId {
  return typeof value === "string" && (DIFFICULTY_ORDER as readonly string[]).includes(value);
}

/** The difficulty after this one, or null at the top. */
export function nextDifficulty(id: DifficultyId): DifficultyId | null {
  return DIFFICULTY_ORDER[DIFFICULTY_ORDER.indexOf(id) + 1] ?? null;
}
