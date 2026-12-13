import type { Card, ModifierId, Rank, Suit, UpgradeId } from "../types/card";
import type { EncounterRules } from "../types/scoring";
import { createRng } from "../engine/random";
import { NO_RULES, scorePlay, type PlayInput } from "../engine/scoring/scoringPipeline";

let next = 1000;

/** A card such as card("7", "wave", { modifier: "echo" }). */
export function card(rank: Rank, suit: Suit = "flame", extra: { modifier?: ModifierId; upgrade?: UpgradeId; level?: number; bonus?: number } = {}): Card {
  return { id: `t${next++}`, rank, suit, level: 0, bonus: 0, ...extra };
}

/** Scores a hand with no relics, Arcana or encounter rules unless given. */
export function score(played: Card[], options: Partial<Omit<PlayInput, "played" | "state" | "rng" | "rules">> & { state?: Partial<PlayInput["state"]>; seed?: number; rules?: Partial<EncounterRules> } = {}) {
  return scorePlay({
    played,
    held: options.held ?? [],
    relics: options.relics ?? [],
    arcana: options.arcana ?? [],
    rules: { ...NO_RULES, ...options.rules },
    state: { earlierHands: 1, runHands: 1, handsLeft: 3, discardsLeft: 3, coins: 0, ...options.state },
    rng: createRng(options.seed ?? 1),
    config: options.config,
  });
}

export const relics = (...ids: string[]) => ids.map((id) => ({ id }));
export const arcana = (...ids: string[]) => ids.map((id) => ({ id, stacks: 0, used: false }));
