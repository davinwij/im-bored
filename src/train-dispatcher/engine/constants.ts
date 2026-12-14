import type { Shape, UpgradeId } from "../types";

/** Simulation step in seconds. The sim always advances in these steps. */
export const STEP = 1 / 60;
/** Length of an in-game week in sim seconds. */
export const WEEK_SECONDS = 30;
/** Weeks between upgrade offers. */
export const OFFER_EVERY = 5;

export const LINE_COLORS = ["#E85D5D", "#4C8ED9", "#56A77A", "#E6B94D", "#9174C9", "#E88B4D", "#55B9C2"];
export const LINE_NAMES = ["Red", "Blue", "Green", "Yellow", "Purple", "Orange", "Cyan"];
export const MAX_LINES = LINE_COLORS.length;

export const SHAPES: Shape[] = ["circle", "triangle", "square", "diamond", "star", "pentagon", "hexagon"];
export const COMMON_SHAPES: Shape[] = ["circle", "triangle", "square"];
export const RARE_SHAPES: Shape[] = ["diamond", "star", "pentagon", "hexagon"];

/** Train capacity: standard, upgraded, advanced. */
export const CAPACITY_TIERS = [6, 8, 12];

/** Waiting passengers at which a station turns yellow, red, then starts the countdown. */
export const CROWDED_AT = 7;
export const BUSY_AT = 10;
export const CRITICAL_AT = 14;
/** Seconds a station may stay critical before the game ends. */
export const OVERFLOW_SECONDS = 30;
/** While below critical, the countdown winds back at this fraction of real time. */
export const OVERFLOW_RECOVERY = 0.5;
/** No more passengers appear at a station holding this many. */
export const MAX_WAITING = 24;

/** World units per second. */
export const TRAIN_SPEED = 72;
export const TRAIN_ACCEL = 55;
/** Each speed upgrade adds this fraction. */
export const SPEED_STEP = 0.18;
export const DWELL_BASE = 1.1;
export const DWELL_PER_PASSENGER = 0.12;
/** Each dwell upgrade multiplies dwell time by this. */
export const DWELL_STEP = 0.75;
export const MAX_SPEED_LEVEL = 3;
export const MAX_DWELL_LEVEL = 3;

/** Passengers per second at a station of demand 1 in week 1. */
export const BASE_DEMAND = 1 / 15;
/** Demand grows by this fraction each week, up to DEMAND_CAP times the start. */
export const DEMAND_GROWTH = 0.07;
export const DEMAND_CAP = 2.6;
/** No passengers before this time, so the player can draw a first line. */
export const GRACE_SECONDS = 4;

export const POINTS_PER_DELIVERY = 10;
/** Deliveries within this many seconds of each other build a combo. */
export const COMBO_WINDOW = 3;
/** Each combo step adds this many points to a delivery, up to COMBO_MAX_BONUS. */
export const COMBO_STEP = 2;
export const COMBO_MAX_BONUS = 10;
/** Weekly efficiency bonus at zero crowding. */
export const EFFICIENCY_MAX = 25;

export const ALL_UPGRADES: UpgradeId[] = ["line", "train", "crossing", "carriage", "speed", "dwell"];

export const TRANSFER_COST = 1000;
