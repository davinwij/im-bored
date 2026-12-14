import type { PatternKey, Ruleset, TaiKey } from "../types/mahjong";

export const DEFAULT_RULESET: Ruleset = {
  animals: false,
  deadWall: 15,
  minTai: 1,
  maxTai: 5,
  basePoints: 10,
  discardPayment: "shared",
  multipleWinners: "headBump",
  missedWinLock: true,
  robbingKong: true,
  dealerRepeatsOnWin: true,
  dealerRepeatsOnDraw: true,
  patterns: {
    sevenPairs: false,
    thirteenOrphans: true,
    allTriplets: true,
    pureSuit: true,
    mixedSuit: true,
    allHonors: true,
    pingHu: true,
  },
  tai: {
    seatFlower: 1,
    completeSeasons: 1,
    completeFlowers: 1,
    animal: 1,
    completeAnimals: 1,
    dragonPong: 1,
    seatWindPong: 1,
    roundWindPong: 1,
    allTriplets: 2,
    mixedSuit: 2,
    pureSuit: 4,
    sevenPairs: 2,
    pingHu: 4,
    pingHuWithFlowers: 1,
    smallThreeDragons: 1,
    selfDraw: 1,
    concealedHand: 1,
    replacementWin: 1,
    lastTile: 1,
    robbingKong: 1,
  },
};

export const TAI_LABELS: Record<TaiKey, string> = {
  seatFlower: "Seat flower",
  completeSeasons: "All four seasons",
  completeFlowers: "All four flowers",
  animal: "Animal",
  completeAnimals: "All four animals",
  dragonPong: "Dragon triplet",
  seatWindPong: "Seat wind triplet",
  roundWindPong: "Round wind triplet",
  allTriplets: "All triplets",
  mixedSuit: "Mixed one suit",
  pureSuit: "Pure suit",
  sevenPairs: "Seven pairs",
  pingHu: "Ping Hu (no bonus tiles)",
  pingHuWithFlowers: "Ping Hu (with bonus tiles)",
  smallThreeDragons: "Small three dragons",
  selfDraw: "Self-draw",
  concealedHand: "Concealed hand",
  replacementWin: "Win on a replacement tile",
  lastTile: "Win on the last tile",
  robbingKong: "Robbing the kong",
};

export const PATTERN_LABELS: Record<PatternKey, string> = {
  sevenPairs: "Seven Pairs",
  thirteenOrphans: "Thirteen Orphans",
  allTriplets: "All Triplets",
  pureSuit: "Pure Suit",
  mixedSuit: "Mixed One Suit",
  allHonors: "All Honours",
  pingHu: "Ping Hu",
};

const int = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;

/** Fills gaps and drops nonsense in a saved or hand-edited ruleset. */
export function validRuleset(value: unknown): Ruleset {
  const d = (value && typeof value === "object" ? value : {}) as Partial<Ruleset>;
  const base = DEFAULT_RULESET;
  const patterns = { ...base.patterns };
  for (const key of Object.keys(patterns) as PatternKey[]) patterns[key] = bool(d.patterns?.[key], patterns[key]);
  const tai = { ...base.tai };
  for (const key of Object.keys(tai) as TaiKey[]) tai[key] = int(d.tai?.[key], tai[key], 0, 13);
  const maxTai = int(d.maxTai, base.maxTai, 1, 13);
  return {
    animals: bool(d.animals, base.animals),
    deadWall: int(d.deadWall, base.deadWall, 0, 40),
    minTai: Math.min(maxTai, int(d.minTai, base.minTai, 0, 13)),
    maxTai,
    basePoints: int(d.basePoints, base.basePoints, 1, 1000),
    discardPayment: oneOf(d.discardPayment, ["shared", "shooter"], base.discardPayment),
    multipleWinners: oneOf(d.multipleWinners, ["headBump", "all"], base.multipleWinners),
    missedWinLock: bool(d.missedWinLock, base.missedWinLock),
    robbingKong: bool(d.robbingKong, base.robbingKong),
    dealerRepeatsOnWin: bool(d.dealerRepeatsOnWin, base.dealerRepeatsOnWin),
    dealerRepeatsOnDraw: bool(d.dealerRepeatsOnDraw, base.dealerRepeatsOnDraw),
    patterns,
    tai,
  };
}
