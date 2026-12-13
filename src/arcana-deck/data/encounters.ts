import type { EncounterRules } from "../types/scoring";

/** Target scores for the three Acts: three normal encounters, then the boss. */
export const ACT_TARGETS = [100, 150, 220, 350, 500, 700, 950, 1400, 1800, 2400, 3200, 5000];

export const ENCOUNTERS_PER_ACT = 4;
export const ACTS = 3;
export const FINAL_ENCOUNTER = ACT_TARGETS.length - 1;

/** In Endless, each encounter's target grows by this much over the one before. */
export const ENDLESS_GROWTH = 1.55;

export const STARTING = {
  coins: 10,
  hands: 4,
  discards: 3,
  handSize: 8,
  maxSelected: 5,
  removeCost: 4,
};

/** Coins for clearing an encounter. */
export const CLEAR_REWARD = { normal: 4, boss: 6, perHandLeft: 1, overkill: 2 };

export interface OmenDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  rules?: Partial<EncounterRules>;
  encounter?: { discards?: number; handSize?: number };
  /** Multiplies the coins for clearing the encounter. */
  coinFactor?: number;
}

/** Omens: special rules on some normal encounters from Act 2 on, and on every Daily encounter. */
export const OMENS: Record<string, OmenDef> = Object.fromEntries(
  (
    [
      { id: "wildfire", name: "Wildfire", icon: "flame", description: "Flame cards give +6 points.", rules: { suitPoints: { flame: 6 } } },
      { id: "flood", name: "Flood", icon: "waves", description: "Wave cards give +6 points.", rules: { suitPoints: { wave: 6 } } },
      { id: "overgrowth", name: "Overgrowth", icon: "trees", description: "Nature cards give +6 points.", rules: { suitPoints: { nature: 6 } } },
      { id: "eclipse", name: "Eclipse", icon: "moon", description: "Shadow cards give +6 points.", rules: { suitPoints: { shadow: 6 } } },
      { id: "fog", name: "Fog", icon: "cloud-fog", description: "1 fewer card in hand.", encounter: { handSize: -1 } },
      { id: "greed", name: "Greed", icon: "coins", description: "Clearing this encounter pays double.", coinFactor: 2 },
      { id: "haste", name: "Haste", icon: "zap", description: "1 fewer discard, but +2 Mult on every hand.", rules: { handMult: 2 }, encounter: { discards: -1 } },
    ] satisfies OmenDef[]
  ).map((def) => [def.id, def]),
);

/** Chance that a normal encounter from Act 2 on has an omen. */
export const OMEN_CHANCE = 0.4;
