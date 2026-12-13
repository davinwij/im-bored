import type { Card, ModifierId, Suit } from "../../types/card";
import type { ArcanaInstance, RelicInstance } from "../../types/relic";
import type { ComboId, EncounterRules, ScoringConfig } from "../../types/scoring";
import type { Rng } from "../random";
import type { ScoreSheet } from "../scoring/scoreCalculator";
import { ARCANA_EFFECTS } from "./arcanaEffects";
import { MODIFIER_EFFECTS } from "./cardModifiers";
import { RELIC_EFFECTS } from "./relicEffects";

/** What every effect may look at while a hand is scored. */
export interface HandInfo {
  played: readonly Card[];
  held: readonly Card[];
  combo: ComboId;
  qualifying: readonly ComboId[];
  members: ReadonlySet<string>;
  /** Different suits among the played cards. */
  suits: ReadonlySet<Suit>;
  /** Plain values of the played cards added up. */
  rawTotal: number;
  firstHand: boolean;
  lastHand: boolean;
  /** 1 for the first hand of the run. */
  runHand: number;
  /** Hands played this encounter before this one. */
  earlierHands: number;
  discardsLeft: number;
  coins: number;
  relicCount: number;
  rules: EncounterRules;
  /** False under The Silence. */
  modifiersActive: boolean;
  config: ScoringConfig;
}

export interface CardStep {
  card: Card;
  index: number;
  inCombo: boolean;
  isLast: boolean;
}

/** Hooks for relics and Arcana. Each runs at one point of the scoring, in a fixed order. */
export interface ItemEffect<I> {
  /** Changes a scoring card's value (before Double and loose halving). */
  value?(value: number, step: CardStep, info: HandInfo, item: I): number;
  /** Extra times a played card scores. */
  triggers?(step: CardStep, info: HandInfo, item: I): number;
  /** After each scoring of a card. */
  card?(sheet: ScoreSheet, step: CardStep, info: HandInfo, item: I, rng: Rng): void;
  /** Once per hand, after the cards. */
  hand?(sheet: ScoreSheet, info: HandInfo, item: I, rng: Rng): void;
}

export type RelicEffect = ItemEffect<RelicInstance>;
export type ArcanaEffect = ItemEffect<ArcanaInstance>;

export interface ModifierEffect {
  /** Extra times the card scores (Phantom). */
  triggers?: number;
  /** Each time the card scores. */
  scored?(sheet: ScoreSheet, step: CardStep, info: HandInfo, rng: Rng): void;
  /** Once per hand while the card stays in hand. */
  held?(sheet: ScoreSheet, card: Card, info: HandInfo): void;
}

export function modifierEffect(id: ModifierId): ModifierEffect {
  return MODIFIER_EFFECTS[id];
}

export function relicEffect(id: string): RelicEffect | undefined {
  return RELIC_EFFECTS[id];
}

export function arcanaEffect(id: string): ArcanaEffect | undefined {
  return ARCANA_EFFECTS[id];
}
