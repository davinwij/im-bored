import type { Kind, TileId } from "../types/mahjong";

/*
 * Kinds: 0-8 Characters, 9-17 Dots, 18-26 Bamboo, 27-30 Winds (E S W N),
 * 31-33 Dragons (Red Green White), 34-37 Seasons, 38-41 Flowers, 42-45 Animals.
 * Ids: four copies of each of the first 34 kinds (0-135), then one of each bonus tile.
 */
export const EAST = 27;
export const RED = 31;
export const GREEN = 32;
export const WHITE = 33;
export const FIRST_BONUS = 34;
export const FIRST_ANIMAL = 42;

export const kindOf = (id: TileId): Kind => (id < 136 ? id >> 2 : id - 102);
export const isBonusKind = (kind: Kind) => kind >= FIRST_BONUS;
export const isBonus = (id: TileId) => id >= 136;
export const isSuited = (kind: Kind) => kind < 27;
export const suitOf = (kind: Kind) => (kind < 27 ? Math.floor(kind / 9) : -1);
export const rankOf = (kind: Kind) => (kind % 9) + 1;
export const isDragon = (kind: Kind) => kind >= 31 && kind <= 33;
export const isWind = (kind: Kind) => kind >= 27 && kind <= 30;
export const isTerminalOrHonor = (kind: Kind) => kind >= 27 || kind % 9 === 0 || kind % 9 === 8;

/** A whole set: 144 tiles, or 148 with animals. */
export function tileSet(animals: boolean): TileId[] {
  return Array.from({ length: animals ? 148 : 144 }, (_, i) => i);
}

export const SUIT_NAMES = ["Characters", "Dots", "Bamboo"];
export const WIND_NAMES = ["East", "South", "West", "North"];
const HONORS = ["East Wind", "South Wind", "West Wind", "North Wind", "Red Dragon", "Green Dragon", "White Dragon"];
const BONUS = [
  "Spring", "Summer", "Autumn", "Winter",
  "Plum", "Orchid", "Chrysanthemum", "Bamboo flower",
  "Cat", "Mouse", "Rooster", "Centipede",
];

export function kindName(kind: Kind): string {
  if (kind < 27) return `${rankOf(kind)} of ${SUIT_NAMES[suitOf(kind)]}`;
  return kind < 34 ? HONORS[kind - 27] : BONUS[kind - 34];
}

export const tileName = (id: TileId) => kindName(kindOf(id));

/** By suit then rank, then honours, then bonus tiles. */
export const sortTiles = (tiles: TileId[]) => [...tiles].sort((a, b) => a - b);

/** How many of each of the 34 playing kinds. */
export function countKinds(tiles: TileId[]): number[] {
  const counts = new Array<number>(34).fill(0);
  for (const id of tiles) if (id < 136) counts[id >> 2]++;
  return counts;
}
