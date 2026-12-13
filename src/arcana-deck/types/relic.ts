export const RARITIES = ["common", "uncommon", "rare", "epic", "legendary"] as const;
export type Rarity = (typeof RARITIES)[number];

/** Passive items kept for the whole run. Ids are the keys of data/relics.ts. */
export interface RelicInstance {
  id: string;
}

/** An Arcana sitting in one of the three slots. Ids are the keys of data/arcana.ts. */
export interface ArcanaInstance {
  id: string;
  /** Permanent growth, such as Death's bonus. */
  stacks: number;
  /** Arcana with an Invoke ability can use it once per encounter. */
  used: boolean;
}
