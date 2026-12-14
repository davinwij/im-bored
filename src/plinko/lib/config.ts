import type { AchievementId, BallTypeId, ModeConfig, ModeId, PegKind } from "../types/plinko";

export const BOARD_WIDTH = 360;
export const BOARD_HEIGHT = 490;
export const BALL_RADIUS = 6;
export const PEG_RADIUS = 4.5;
export const SPECIAL_PEG_RADIUS = 6;
export const SLOT_COUNT = 9;
export const FIRST_ROW_Y = 70;
export const LAST_ROW_Y = 394;
export const SLOT_TOP = 430;
export const DROP_Y = 26;
/** The player can only release a ball in this middle stretch, so the edge slots stay hard to hit. */
export const DROP_MIN = 130;
export const DROP_MAX = 230;

export const BASE_VALUE = 100;
/** Landing in a slot at or above this multiplier counts as a high landing. */
export const HIGH_MULTIPLIER = 5;
export const MAX_COMBO = 10;
export const COMBO_STEP = 0.25;
export const PERFECT_BONUS = 500;
export const LUCKY_CHANCE = 0.12;
export const LUCKY_BONUS = 300;
export const BONUS_PEG_POINTS = 50;

const CLASSIC_SLOTS = [10, 5, 2, 1, 0.5, 1, 2, 5, 10];

export const MODES: Record<ModeId, ModeConfig> = {
  classic: {
    id: "classic",
    name: "Classic",
    tagline: "Ten balls, nine slots. Score as much as you can.",
    balls: 10,
    rows: 10,
    multipliers: CLASSIC_SLOTS,
    specialRate: 0,
    duration: null,
    cooldown: 150,
  },
  chaos: {
    id: "chaos",
    name: "Chaos",
    tagline: "Fifteen balls through wild pegs and bigger multipliers.",
    balls: 15,
    rows: 12,
    multipliers: [25, 10, 3, 1, 0.5, 1, 3, 10, 25],
    specialRate: 0.17,
    duration: null,
    cooldown: 150,
  },
  timeattack: {
    id: "timeattack",
    name: "Time Attack",
    tagline: "Sixty seconds. Drop as many balls as you can.",
    balls: null,
    rows: 10,
    multipliers: CLASSIC_SLOTS,
    specialRate: 0,
    duration: 60_000,
    cooldown: 450,
  },
};

export const MODE_LIST = [MODES.classic, MODES.chaos, MODES.timeattack];

export interface PegInfo {
  name: string;
  text: string;
  color: string;
}

export const PEG_INFO: Record<Exclude<PegKind, "normal">, PegInfo> = {
  boost: { name: "Boost", text: "Speeds the ball up", color: "#4de2a8" },
  bounce: { name: "Bounce", text: "Kicks the ball away", color: "#ff5da2" },
  magnet: { name: "Magnet", text: "Pulls nearby balls in", color: "#7c5cfc" },
  bonus: { name: "Bonus", text: `+${BONUS_PEG_POINTS} points`, color: "#ffd166" },
  chaos: { name: "Chaos", text: "Throws the ball a random way", color: "#39d9ff" },
};

/** Weighted so the common effects show up more than the wild one. */
export const SPECIAL_WEIGHTS: [Exclude<PegKind, "normal">, number][] = [
  ["boost", 3],
  ["bounce", 3],
  ["bonus", 3],
  ["magnet", 2],
  ["chaos", 2],
];

export interface BallInfo {
  id: BallTypeId;
  name: string;
  effect: string;
  unlock: string;
  /** Fill colors, light to dark. */
  colors: [string, string];
  restitution: number;
  /** Multiplies the horizontal speed each physics step. */
  lateralDamping: number;
  density: number;
  scoreFactor: number;
  lucky: boolean;
}

export const BALLS: Record<BallTypeId, BallInfo> = {
  classic: {
    id: "classic",
    name: "Classic",
    effect: "A standard ball.",
    unlock: "Always available",
    colors: ["#ffffff", "#39d9ff"],
    restitution: 0.52,
    lateralDamping: 1,
    density: 0.001,
    scoreFactor: 1,
    lucky: false,
  },
  golden: {
    id: "golden",
    name: "Golden",
    effect: "+20% score on every landing.",
    unlock: "Land in a 10x slot",
    colors: ["#fff1b8", "#ffb800"],
    restitution: 0.52,
    lateralDamping: 1,
    density: 0.0012,
    scoreFactor: 1.2,
    lucky: false,
  },
  heavy: {
    id: "heavy",
    name: "Heavy",
    effect: "Holds its line: less sideways drift.",
    unlock: "Score 2,000 in one game",
    colors: ["#c8d0e8", "#56608a"],
    restitution: 0.4,
    lateralDamping: 0.994,
    density: 0.004,
    scoreFactor: 1,
    lucky: false,
  },
  bouncy: {
    id: "bouncy",
    name: "Bouncy",
    effect: "Springs harder off every peg.",
    unlock: "Drop 50 balls",
    colors: ["#ffd0e6", "#ff5da2"],
    restitution: 0.66,
    lateralDamping: 1,
    density: 0.0008,
    scoreFactor: 1,
    lucky: false,
  },
  lucky: {
    id: "lucky",
    name: "Lucky",
    effect: "12% chance of +300 points on a landing.",
    unlock: "Land in a 10x slot 3 times",
    colors: ["#d4ffe9", "#27c98a"],
    restitution: 0.52,
    lateralDamping: 1,
    density: 0.001,
    scoreFactor: 1,
    lucky: true,
  },
  neon: {
    id: "neon",
    name: "Neon",
    effect: "Cosmetic only. Glows and shifts color.",
    unlock: "Play 3 games",
    colors: ["#e4d8ff", "#7c5cfc"],
    restitution: 0.52,
    lateralDamping: 1,
    density: 0.001,
    scoreFactor: 1,
    lucky: false,
  },
};

export const BALL_LIST = Object.values(BALLS);

export interface AchievementInfo {
  id: AchievementId;
  name: string;
  text: string;
}

export const ACHIEVEMENTS: AchievementInfo[] = [
  { id: "first-drop", name: "First drop", text: "Drop your first ball." },
  { id: "lucky-shot", name: "Lucky shot", text: "Land in a 10x slot." },
  { id: "high-roller", name: "High roller", text: "Score 5,000 points in one game." },
  { id: "combo-master", name: "Combo master", text: "Reach a 5x combo." },
  { id: "perfect-run", name: "Perfect run", text: "Score 10,000 points in Classic." },
  { id: "chaos-survivor", name: "Chaos survivor", text: "Finish a game of Chaos." },
  { id: "speed-demon", name: "Speed demon", text: "Score 5,000 points in Time Attack." },
];

/** Slot colors by multiplier. Bigger is hotter. */
export function slotColor(multiplier: number): string {
  if (multiplier >= 10) return "#ffd166";
  if (multiplier >= 5) return "#ff5da2";
  if (multiplier >= 2) return "#7c5cfc";
  if (multiplier >= 1) return "#39d9ff";
  return "#5f6a8f";
}

export function formatMultiplier(multiplier: number): string {
  return `${multiplier}x`;
}
