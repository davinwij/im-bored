/** Playing cards. Suits are the four elements. */
export const SUITS = ["flame", "wave", "nature", "shadow"] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"] as const;
export type Rank = (typeof RANKS)[number];

/** Modifiers change how one card scores. A card holds at most one. */
export const MODIFIER_IDS = [
  "double", "echo", "wild", "mirror", "void", "chaos", "ember", "tide", "bloom", "gloom", "anchor",
  "lantern", "thorn", "prism", "ritual", "keystone", "phantom", "spark", "resonance", "omen", "rune",
] as const;
export type ModifierId = (typeof MODIFIER_IDS)[number];

/** Upgrades are a second, separate slot. Polished is not here: it raises the card's level instead. */
export const UPGRADE_IDS = ["foil", "golden", "holographic", "corrupted", "ancient"] as const;
export type UpgradeId = (typeof UPGRADE_IDS)[number];

/** The most times one card can be polished. */
export const MAX_LEVEL = 5;

export interface Card {
  /** Unique for the whole run, never reused. */
  id: string;
  rank: Rank;
  suit: Suit;
  /** Times polished. Each level adds 5 to the card's value. */
  level: number;
  /** Value grown during the run, by Bloom. */
  bonus: number;
  modifier?: ModifierId;
  upgrade?: UpgradeId;
}
