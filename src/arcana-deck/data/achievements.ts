import type { Run } from "../types/run";

export interface AchievementContext {
  run: Run;
  /** Won runs over all time, this one included if it was won. */
  victories: number;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  /** Content this achievement unlocks. */
  unlocks?: { relic?: string; arcana?: string; mode?: "endless" };
  test: (ctx: AchievementContext) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-clear", name: "First Light", description: "Clear an encounter.", test: ({ run }) => run.stats.encountersCleared >= 1 },
  { id: "act-one", name: "Past the Gate", description: "Defeat the Act 1 boss.", unlocks: { arcana: "oracle" }, test: ({ run }) => run.stats.encountersCleared >= 4 },
  { id: "thousand", name: "Four Figures", description: "Score 1,000 in one hand.", unlocks: { relic: "starforge" }, test: ({ run }) => (run.stats.bestHand?.total ?? 0) >= 1000 },
  { id: "chain", name: "Elemental", description: "Play an Element Chain.", test: ({ run }) => (run.stats.combos["element-chain"] ?? 0) > 0 },
  { id: "perfect", name: "Perfection", description: "Play a Perfect Five.", unlocks: { arcana: "world" }, test: ({ run }) => (run.stats.combos["perfect-five"] ?? 0) > 0 },
  { id: "hoard", name: "Hoarder", description: "Hold 40 coins at once.", unlocks: { relic: "heart-of-deck" }, test: ({ run }) => run.coins >= 40 },
  { id: "curator", name: "Curator", description: "Carry 6 relics at once.", unlocks: { relic: "ouroboros" }, test: ({ run }) => run.relics.length >= 6 },
  { id: "lean", name: "Lean Deck", description: "Remove 5 cards in one run.", unlocks: { arcana: "abyss" }, test: ({ run }) => run.stats.cardsRemoved >= 5 },
  { id: "victory", name: "Arcanist", description: "Win a run.", unlocks: { relic: "phoenix-feather", mode: "endless" }, test: ({ victories }) => victories >= 1 },
  { id: "beyond", name: "Beyond the End", description: "Reach encounter 16 in Endless.", unlocks: { arcana: "judgement" }, test: ({ run }) => run.mode === "endless" && run.encounterIndex >= 15 },
  { id: "daily", name: "Daily Ritual", description: "Finish a Daily Challenge.", test: ({ run }) => run.mode === "daily" && (run.phase === "victory" || run.phase === "defeat") },
  { id: "astronomical", name: "Astronomical", description: "Score 100,000 in one hand.", test: ({ run }) => (run.stats.bestHand?.total ?? 0) >= 100_000 },
];
