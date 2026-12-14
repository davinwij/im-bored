export type ModeId = "classic" | "chaos" | "timeattack";
export type PegKind = "normal" | "boost" | "bounce" | "magnet" | "bonus" | "chaos";
export type BallTypeId = "classic" | "golden" | "heavy" | "bouncy" | "lucky" | "neon";
export type AchievementId =
  | "first-drop"
  | "lucky-shot"
  | "high-roller"
  | "combo-master"
  | "perfect-run"
  | "chaos-survivor"
  | "speed-demon";

export interface Peg {
  id: number;
  x: number;
  y: number;
  r: number;
  row: number;
  kind: PegKind;
}

/** Everything about the board that doesn't move. Units are logical pixels. */
export interface BoardLayout {
  width: number;
  height: number;
  rows: number;
  pegs: Peg[];
  multipliers: number[];
  slotCount: number;
  slotWidth: number;
  /** Top of the dividers between slots. */
  slotTop: number;
  /** A ball whose center passes this line has landed. */
  landY: number;
  dropY: number;
  dropMin: number;
  dropMax: number;
  ballRadius: number;
}

export interface ModeConfig {
  id: ModeId;
  name: string;
  tagline: string;
  /** null means no limit. */
  balls: number | null;
  rows: number;
  multipliers: number[];
  /** Share of pegs, outside the first and last rows, that are special. */
  specialRate: number;
  /** Milliseconds, for timed modes. */
  duration: number | null;
  /** Minimum gap between drops, in milliseconds. */
  cooldown: number;
}

export interface LandingResult {
  slot: number;
  multiplier: number;
  /** Points from the slot, ball and combo, before flat bonuses. */
  slotPoints: number;
  combo: number;
  comboFactor: number;
  perfect: boolean;
  perfectBonus: number;
  lucky: boolean;
  luckyBonus: number;
  /** Everything added to the score for this ball. */
  points: number;
  nearMiss: boolean;
}

export interface GameRecord {
  mode: ModeId;
  score: number;
  at: number;
}
