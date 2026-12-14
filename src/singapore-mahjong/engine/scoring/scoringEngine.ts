/** Turns a finished hand into Tai, and Tai into points. All values come from the ruleset. */
import { TAI_LABELS } from "../../data/ruleset";
import {
  EAST,
  FIRST_ANIMAL,
  FIRST_BONUS,
  RED,
  countKinds,
  isDragon,
  isSuited,
  isWind,
  kindName,
  kindOf,
  rankOf,
  suitOf,
} from "../../data/tiles";
import type { HandScore, Kind, Meld, Ruleset, Seat, TaiItem, TaiKey, TileId, WinMethod } from "../../types/mahjong";
import { decompose, isSevenPairs, isThirteenOrphans, type Decomposition, type SetShape } from "../rules/handEvaluator";

export interface WinContext {
  ruleset: Ruleset;
  /** Concealed tiles, including the winning one. */
  concealed: TileId[];
  melds: Meld[];
  flowers: TileId[];
  winningTile: TileId;
  method: WinMethod;
  seatWind: number;
  roundWind: number;
  onReplacement?: boolean;
  lastTile?: boolean;
  /** Dealer's dealt hand. */
  heavenly?: boolean;
  /** A win on the dealer's first discard. */
  earthly?: boolean;
}

interface Reading {
  items: TaiItem[];
  /** Set when a limit hand applies. */
  limit?: string;
  name: string;
}

const meldShape = (meld: Meld): SetShape => ({
  type: meld.type === "chow" ? "chow" : "pong",
  kind: Math.min(...meld.tiles.map(kindOf)),
});

function item(ruleset: Ruleset, key: TaiKey, label = TAI_LABELS[key]): TaiItem[] {
  return ruleset.tai[key] > 0 ? [{ label, tai: ruleset.tai[key] }] : [];
}

function bonusItems({ ruleset, flowers, seatWind }: WinContext): TaiItem[] {
  const kinds = flowers.map(kindOf);
  const items: TaiItem[] = [];
  for (const kind of kinds) {
    if (kind >= FIRST_ANIMAL) items.push(...item(ruleset, "animal", kindName(kind)));
    else if ((kind - FIRST_BONUS) % 4 === seatWind) items.push(...item(ruleset, "seatFlower", `Seat flower: ${kindName(kind)}`));
  }
  const group = (from: number) => [0, 1, 2, 3].every((i) => kinds.includes(from + i));
  if (group(FIRST_BONUS)) items.push(...item(ruleset, "completeSeasons"));
  if (group(FIRST_BONUS + 4)) items.push(...item(ruleset, "completeFlowers"));
  if (group(FIRST_ANIMAL)) items.push(...item(ruleset, "completeAnimals"));
  return items;
}

function situationItems(ctx: WinContext): TaiItem[] {
  const { ruleset } = ctx;
  const items: TaiItem[] = [];
  if (ctx.method === "selfDraw") items.push(...item(ruleset, "selfDraw"));
  if (ctx.method === "robKong") items.push(...item(ruleset, "robbingKong"));
  if (ctx.melds.every((m) => m.concealed)) items.push(...item(ruleset, "concealedHand"));
  if (ctx.onReplacement && ctx.method === "selfDraw") items.push(...item(ruleset, "replacementWin"));
  if (ctx.lastTile) items.push(...item(ruleset, "lastTile"));
  return items;
}

/** Suit patterns depend only on which tiles are used, not on how they are grouped. */
function suitReading(ruleset: Ruleset, kinds: Kind[]): Reading {
  const suits = new Set(kinds.filter(isSuited).map(suitOf));
  const honors = kinds.some((k) => !isSuited(k));
  if (suits.size === 0 && ruleset.patterns.allHonors) return { items: [], limit: "All Honours", name: "All Honours" };
  if (suits.size === 1 && !honors && ruleset.patterns.pureSuit)
    return { items: item(ruleset, "pureSuit"), name: "Pure Suit" };
  if (suits.size === 1 && honors && ruleset.patterns.mixedSuit)
    return { items: item(ruleset, "mixedSuit"), name: "Mixed One Suit" };
  return { items: [], name: "" };
}

/** A two-sided wait: the winning tile could have been at either end of a sequence. */
function twoSided(sets: SetShape[], winning: Kind) {
  return sets.some(
    (s) =>
      s.type === "chow" &&
      ((winning === s.kind && rankOf(s.kind) <= 6) || (winning === s.kind + 2 && rankOf(s.kind) >= 2)),
  );
}

function standardReading(ctx: WinContext, hand: Decomposition): Reading {
  const { ruleset, seatWind, roundWind } = ctx;
  const open = ctx.melds.map(meldShape);
  const sets = [...hand.sets, ...open];
  const pongs = sets.filter((s) => s.type === "pong").map((s) => s.kind);
  const items: TaiItem[] = [];
  const names: string[] = [];

  for (const kind of pongs) {
    if (isDragon(kind)) items.push(...item(ruleset, "dragonPong", `${kindName(kind)} triplet`));
    if (kind === EAST + seatWind) items.push(...item(ruleset, "seatWindPong"));
    if (kind === EAST + roundWind) items.push(...item(ruleset, "roundWindPong"));
  }

  const dragons = pongs.filter(isDragon).length;
  const winds = pongs.filter(isWind).length;
  if (dragons === 3) return { items, limit: "Big Three Dragons", name: "Big Three Dragons" };
  if (winds === 4) return { items, limit: "Big Four Winds", name: "Big Four Winds" };
  if (winds === 3 && isWind(hand.pair)) return { items, limit: "Small Four Winds", name: "Small Four Winds" };
  if (dragons === 2 && isDragon(hand.pair)) {
    items.push(...item(ruleset, "smallThreeDragons"));
    names.push("Small Three Dragons");
  }

  if (pongs.length === 4 && ruleset.patterns.allTriplets) {
    items.push(...item(ruleset, "allTriplets"));
    names.push("All Triplets");
  }

  const pairScores = hand.pair >= RED || hand.pair === EAST + seatWind || hand.pair === EAST + roundWind;
  if (ruleset.patterns.pingHu && pongs.length === 0 && !pairScores && twoSided(hand.sets, kindOf(ctx.winningTile))) {
    items.push(...item(ruleset, ctx.flowers.length ? "pingHuWithFlowers" : "pingHu"));
    names.push("Ping Hu");
  }
  return { items, name: names.join(", ") };
}

/** The best-scoring reading of the hand, or null if it is not a winning hand. */
export function scoreHand(ctx: WinContext): HandScore | null {
  const { ruleset } = ctx;
  const counts = countKinds(ctx.concealed);
  const readings: Reading[] = decompose(counts, 4 - ctx.melds.length).map((d) => standardReading(ctx, d));
  if (ctx.melds.length === 0) {
    if (ruleset.patterns.sevenPairs && isSevenPairs(counts))
      readings.push({ items: item(ruleset, "sevenPairs"), name: "Seven Pairs" });
    if (ruleset.patterns.thirteenOrphans && isThirteenOrphans(counts))
      readings.push({ items: [], limit: "Thirteen Orphans", name: "Thirteen Orphans" });
  }
  if (readings.length === 0) return null;

  const kinds = [...ctx.concealed, ...ctx.melds.flatMap((m) => m.tiles)].map(kindOf);
  // Thirteen Orphans uses all three suits, so the suit patterns never apply to it.
  const suit = suitReading(ruleset, kinds);
  const shared = [...bonusItems(ctx), ...situationItems(ctx)];
  const special = ctx.heavenly ? "Heavenly Hand" : ctx.earthly ? "Earthly Hand" : suit.limit;

  let best: HandScore | null = null;
  for (const reading of readings) {
    const limit = special ?? reading.limit;
    const items = [...reading.items, ...suit.items, ...shared];
    if (limit) items.unshift({ label: `${limit} (limit hand)`, tai: ruleset.maxTai });
    const raw = items.reduce((sum, i) => sum + i.tai, 0);
    const score: HandScore = {
      tai: limit ? ruleset.maxTai : Math.min(raw, ruleset.maxTai),
      items,
      name: limit ?? ([reading.name, suit.name].filter(Boolean).join(", ") || "Standard Hand"),
      limit: !!limit,
    };
    if (!best || score.tai > best.tai || (score.tai === best.tai && raw > best.items.reduce((s, i) => s + i.tai, 0)))
      best = score;
  }
  return best;
}

/** The basic unit a hand is worth: it doubles with every Tai. */
export const unitPoints = (tai: number, ruleset: Ruleset) => ruleset.basePoints * 2 ** Math.max(0, tai - 1);

/** Points moving between seats for one winner. Always adds up to zero. */
export function settle(tai: number, winner: Seat, from: Seat | null, ruleset: Ruleset): number[] {
  const unit = unitPoints(tai, ruleset);
  const deltas = [0, 0, 0, 0];
  for (let seat = 0; seat < 4; seat++) {
    if (seat === winner) continue;
    let pay: number;
    if (from === null) pay = 2 * unit;
    else if (ruleset.discardPayment === "shooter") pay = seat === from ? 4 * unit : 0;
    else pay = seat === from ? 2 * unit : unit;
    deltas[seat] -= pay;
    deltas[winner] += pay;
  }
  return deltas;
}
