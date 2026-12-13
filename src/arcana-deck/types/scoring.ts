import type { Suit } from "./card";

export const COMBO_IDS = ["single", "pair", "triple", "same-suit", "four", "sequence", "element-chain", "perfect-five"] as const;
export type ComboId = (typeof COMBO_IDS)[number];

export interface ComboDef {
  id: ComboId;
  name: string;
  base: number;
  mult: number;
  rule: string;
  /** Combinations this one already includes. They never add a bonus on top of it. */
  contains: ComboId[];
}

/**
 * How a hand that qualifies for several combinations is rewarded.
 * best: only the strongest scores.
 * bonus: the strongest scores, and every other one it doesn't include adds its base points.
 */
export type OverlapRule = "best" | "bonus";

export interface ScoringConfig {
  combos: Record<ComboId, ComboDef>;
  overlap: OverlapRule;
  /** Loose cards (played but not in the combination) add this share of their value. */
  looseShare: number;
  /** A safety cap: no card scores more often than this in one hand. */
  maxTriggers: number;
}

export type EventCategory = "base" | "combo" | "card" | "modifier" | "upgrade" | "arcana" | "relic" | "encounter";

export interface EventSource {
  kind: "combo" | "card" | "relic" | "arcana" | "encounter";
  id: string;
}

/** One step of the scoring, in the order it happened. */
export interface ScoreEvent {
  category: EventCategory;
  source: EventSource;
  label: string;
  points?: number;
  mult?: number;
  factor?: number;
  coins?: number;
  /** Totals after this step, so the animation can show them as it goes. */
  totals: { points: number; mult: number; factor: number };
}

/** Rules the current encounter puts on scoring, from its boss and omen. */
export interface EncounterRules {
  /** Card modifiers and upgrades do nothing. */
  silence: boolean;
  /** Multiplies the combination's Mult (rounded up, at least 1). */
  comboMult: number;
  /** Only cards of this suit score. */
  suitOnly?: Suit;
  /** Extra times every card scores. */
  retriggerAll: number;
  /** No coins from cards, relics or Arcana while scoring. */
  noCoins: boolean;
  /** Extra points for every scored card of a suit. */
  suitPoints: Partial<Record<Suit, number>>;
  /** Mult added to every hand. */
  handMult: number;
  /** The fewest cards a hand may hold. */
  minCards: number;
}

export interface PlayResult {
  combo: ComboId;
  qualifying: ComboId[];
  /** Ids of the cards that formed the combination. */
  members: string[];
  events: ScoreEvent[];
  points: number;
  mult: number;
  factor: number;
  total: number;
  coins: number;
  /** Cards destroyed by this hand. */
  destroyed: string[];
  /** Value each card grew by (Bloom). */
  grown: Record<string, number>;
}
