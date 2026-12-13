import type { Card } from "./card";
import type { EncounterState } from "./encounter";
import type { ArcanaInstance, RelicInstance } from "./relic";
import type { ComboId } from "./scoring";

export type RunMode = "standard" | "daily" | "endless";
export type RunPhase = "encounter" | "cleared" | "reward" | "shop" | "victory" | "defeat";

export type ShopItemKind = "relic" | "arcana" | "card" | "modifier" | "upgrade";

export interface ShopItem {
  key: string;
  kind: ShopItemKind;
  /** Relic, Arcana, modifier or upgrade id. Upgrade "polished" raises a card's level. */
  id: string;
  /** The card for sale, for kind "card". */
  card?: Card;
  price: number;
  sold: boolean;
}

export interface ShopState {
  items: ShopItem[];
  rerolls: number;
}

export interface RewardState {
  relics: string[];
}

export interface ClearSummary {
  base: number;
  handsLeft: number;
  overkill: number;
  relics: number;
  omen: number;
  total: number;
}

export interface RunStats {
  handsPlayed: number;
  cardsPlayed: number;
  combos: Partial<Record<ComboId, number>>;
  bestHand: { total: number; combo: ComboId } | null;
  totalScore: number;
  coinsEarned: number;
  cardsRemoved: number;
  encountersCleared: number;
  /** Times each card was played, keyed "rank-suit". */
  cardUse: Record<string, number>;
}

export interface Run {
  version: 1;
  id: string;
  mode: RunMode;
  seed: string;
  /** The running random state, for luck during play (Chaos, Omen, Lucky Coin). */
  rng: number;
  /** Daily runs: the date, and the omen on every encounter. */
  daily?: { date: string; omen: string };
  /** Relics and Arcana that can appear in this run. */
  pool: { relics: string[]; arcana: string[] };
  deck: Card[];
  nextCardId: number;
  relics: RelicInstance[];
  arcana: ArcanaInstance[];
  coins: number;
  /** 0 to 11 for the three Acts, 12 and up in Endless. */
  encounterIndex: number;
  phase: RunPhase;
  encounter: EncounterState | null;
  shop: ShopState | null;
  reward: RewardState | null;
  clear: ClearSummary | null;
  /** The next card removal's price. */
  removeCost: number;
  /** Hands played over the whole run, for The Tower. */
  handsPlayed: number;
  stats: RunStats;
  /** Events for the interface to announce once, such as a relic breaking. */
  notices: string[];
}
