import type { ComboDef, ComboId, ScoringConfig } from "../types/scoring";

/** Starting balance. Change the numbers here to rebalance every run. */
export const COMBOS: Record<ComboId, ComboDef> = {
  single: { id: "single", name: "Single", base: 10, mult: 1, rule: "Your highest card", contains: [] },
  pair: { id: "pair", name: "Pair", base: 20, mult: 2, rule: "Two cards of the same rank", contains: ["single"] },
  triple: { id: "triple", name: "Triple", base: 35, mult: 3, rule: "Three cards of the same rank", contains: ["single", "pair"] },
  "same-suit": { id: "same-suit", name: "Same Suit", base: 40, mult: 3, rule: "Three or more cards, all one suit", contains: ["single"] },
  four: { id: "four", name: "Four of a Kind", base: 60, mult: 4, rule: "Four cards of the same rank", contains: ["single", "pair", "triple"] },
  sequence: { id: "sequence", name: "Sequence", base: 50, mult: 4, rule: "Five ranks in a row. The Ace can start or end it", contains: ["single"] },
  "element-chain": { id: "element-chain", name: "Element Chain", base: 70, mult: 5, rule: "Five cards of one element", contains: ["single", "same-suit"] },
  "perfect-five": {
    id: "perfect-five",
    name: "Perfect Five",
    base: 100,
    mult: 6,
    rule: "Five ranks in a row, all one element",
    contains: ["single", "same-suit", "sequence", "element-chain"],
  },
};

export const DEFAULT_SCORING: ScoringConfig = {
  combos: COMBOS,
  overlap: "bonus",
  looseShare: 0.5,
  maxTriggers: 4,
};
