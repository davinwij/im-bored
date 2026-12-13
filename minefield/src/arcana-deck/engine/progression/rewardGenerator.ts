import type { ClearSummary, Run } from "../../types/run";
import type { EncounterState } from "../../types/encounter";
import { RELICS } from "../../data/relics";
import { CLEAR_REWARD, OMENS } from "../../data/encounters";
import { rngFor, type Rng } from "../random";
import type { Rarity } from "../../types/relic";

const WEIGHTS: Record<Rarity, number> = { common: 50, uncommon: 30, rare: 14, epic: 5, legendary: 1 };

/** Rarer things grow more likely in later Acts. */
export function rarityWeight(rarity: Rarity, act: number): number {
  const later = Math.max(0, act - 1);
  const boost: Record<Rarity, number> = { common: 1, uncommon: 1 + 0.15 * later, rare: 1 + 0.4 * later, epic: 1 + 0.8 * later, legendary: 1 + later };
  return WEIGHTS[rarity] * boost[rarity];
}

/** Picks `count` different ids, each weighted by its rarity. */
export function weightedPicks(ids: readonly string[], rarityOf: (id: string) => Rarity, act: number, count: number, rng: Rng): string[] {
  const left = [...ids];
  const picked: string[] = [];
  while (picked.length < count && left.length) {
    const weights = left.map((id) => rarityWeight(rarityOf(id), act));
    let roll = rng.next() * weights.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < left.length - 1 && roll >= weights[i]) roll -= weights[i++];
    picked.push(left.splice(i, 1)[0]);
  }
  return picked;
}

/** Relics that can still appear: in the pool and not owned. */
export function availableRelics(run: Run, exclude: readonly string[] = []): string[] {
  const owned = new Set(run.relics.map((r) => r.id));
  return run.pool.relics.filter((id) => !owned.has(id) && !exclude.includes(id) && RELICS[id]);
}

/** The three relics offered after a boss. */
export function bossReward(run: Run): string[] {
  const act = Math.floor(run.encounterIndex / 4) + 1;
  return weightedPicks(availableRelics(run), (id) => RELICS[id].rarity, act + 1, 3, rngFor(run.seed, "reward", run.encounterIndex));
}

/** Coins for clearing an encounter. */
export function clearSummary(run: Run, encounter: EncounterState): ClearSummary {
  const base = encounter.kind === "boss" ? CLEAR_REWARD.boss : CLEAR_REWARD.normal;
  const handsLeft = encounter.handsLeft * CLEAR_REWARD.perHandLeft;
  const overkill = encounter.score >= encounter.target * 2 ? CLEAR_REWARD.overkill : 0;
  const relics = run.relics.reduce((sum, r) => sum + (r.id === "old-map" ? RELICS[r.id].config.coins : 0), 0);
  const subtotal = base + handsLeft + overkill + relics;
  const factor = encounter.omen ? (OMENS[encounter.omen].coinFactor ?? 1) : 1;
  const omen = Math.round(subtotal * factor) - subtotal;
  return { base, handsLeft, overkill, relics, omen, total: subtotal + omen };
}
