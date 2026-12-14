/**
 * What can be worked out from one seat's view: how good a hand is, which tiles are
 * still unseen and how risky a discard looks. Only `PlayerView` comes in here, so
 * nothing hidden can leak into a decision.
 */
import { EAST, RED, countKinds, isDragon, isSuited, kindOf, rankOf, suitOf } from "../../data/tiles";
import type { Kind, Meld, PlayerView, PublicPlayer, Ruleset } from "../../types/mahjong";
import { shanten } from "../rules/handEvaluator";

/**
 * Copies of each kind this seat has not seen: in the wall or in other hands.
 * With `melds` false, exposed melds are not counted (weaker players miss them).
 */
export function unseenCounts(view: PlayerView, melds = true): number[] {
  const seen = countKinds(view.hand);
  for (const p of view.players) {
    for (const t of p.discards) if (t < 136) seen[kindOf(t)]++;
    // Your own melds are always in mind.
    if (melds || p.seat === view.seat)
      for (const m of p.melds) for (const t of m.tiles) seen[kindOf(t)]++;
  }
  return seen.map((n) => Math.max(0, 4 - n));
}

/** Kinds that would bring a 3n+1 hand closer, and how many unseen copies they have. */
export function usefulTiles(
  counts: number[],
  meldCount: number,
  unseen: number[],
  ruleset: Ruleset,
): { shanten: number; kinds: Kind[]; total: number } {
  const now = shanten(counts, meldCount, ruleset.patterns);
  const kinds: Kind[] = [];
  let total = 0;
  for (let k = 0; k < 34; k++) {
    if (unseen[k] === 0) continue;
    // A tile nowhere near anything in the hand can never help.
    if (counts[k] === 0 && !connects(counts, k) && meldCount > 0) continue;
    counts[k]++;
    if (shanten(counts, meldCount, ruleset.patterns) < now) {
      kinds.push(k);
      total += unseen[k];
    }
    counts[k]--;
  }
  return { shanten: now, kinds, total };
}

function connects(counts: number[], k: Kind) {
  if (!isSuited(k)) return false;
  const r = rankOf(k);
  return [-2, -1, 1, 2].some((d) => r + d >= 1 && r + d <= 9 && counts[k + d] > 0);
}

/** How much a tile adds to the hand by sitting next to others. Higher is worth keeping. */
export function connectivity(counts: number[], k: Kind): number {
  let value = (counts[k] - 1) * 4;
  if (!isSuited(k)) return value + (isDragon(k) ? 0.6 : 0);
  const r = rankOf(k);
  const has = (d: number) => r + d >= 1 && r + d <= 9 && counts[k + d] > 0;
  if (has(-1)) value += 2;
  if (has(1)) value += 2;
  if (has(-2)) value += 1;
  if (has(2)) value += 1;
  // Middle ranks have more ways to grow.
  return value + (4 - Math.abs(5 - r)) * 0.15;
}

const suitedCounts = (counts: number[]) =>
  [0, 1, 2].map((s) => counts.slice(s * 9, s * 9 + 9).reduce((a, b) => a + b, 0));

/**
 * How promising the hand is for scoring, in rough Tai. A hand that has no route to
 * the minimum Tai cannot win on a discard.
 */
export function taiPotential(view: PlayerView, counts: number[], melds: Meld[]): number {
  const { ruleset } = view;
  const tai = ruleset.tai;
  const me = view.players[view.seat];
  let value = 0;

  for (const tile of me.flowers) {
    const kind = kindOf(tile);
    if (kind >= 42) value += tai.animal;
    else if ((kind - 34) % 4 === me.wind) value += tai.seatFlower;
  }
  const meldKinds = melds.filter((m) => m.type !== "chow").map((m) => kindOf(m.tiles[0]));
  const scoring = [
    { kind: EAST + me.wind, tai: tai.seatWindPong },
    { kind: EAST + view.roundWind, tai: tai.roundWindPong },
    ...[0, 1, 2].map((i) => ({ kind: RED + i, tai: tai.dragonPong })),
  ];
  for (const s of scoring) {
    if (meldKinds.includes(s.kind) || counts[s.kind] >= 3) value += s.tai;
    else if (counts[s.kind] === 2) value += s.tai * 0.5;
  }

  // Flush: how much of the hand already sits in one suit.
  const totals = suitedCounts(counts);
  const meldSuits = new Set(melds.map((m) => suitOf(kindOf(m.tiles[0]))).filter((s) => s >= 0));
  const honors = counts.slice(27).reduce((a, b) => a + b, 0);
  const all = counts.reduce((a, b) => a + b, 0);
  if (meldSuits.size <= 1 && all > 0) {
    const suit = meldSuits.size ? [...meldSuits][0] : totals.indexOf(Math.max(...totals));
    const share = (totals[suit] + honors) / all;
    if (share > 0.65) {
      const pure = honors === 0 && !melds.some((m) => suitOf(kindOf(m.tiles[0])) < 0);
      value += (pure ? tai.pureSuit : tai.mixedSuit) * ((share - 0.65) / 0.35);
    }
  }

  // All triplets.
  if (ruleset.patterns.allTriplets && !melds.some((m) => m.type === "chow")) {
    const groups = melds.length + counts.filter((c) => c >= 2).length;
    if (groups >= 4) value += tai.allTriplets * Math.min(1, (groups - 3) / 2);
  }

  if (melds.every((m) => m.concealed)) value += tai.concealedHand;
  return value;
}

/** How close an opponent looks to winning, from 0 to 1, from what is on the table. */
export function threatOf(view: PlayerView, player: PublicPlayer, depth: number): number {
  let threat = player.melds.length * 0.2 + Math.max(0, player.river.length - 6) * 0.04;
  if (depth >= 5) {
    const suits = new Set(player.melds.flatMap((m) => m.tiles).map((t) => suitOf(kindOf(t))).filter((s) => s >= 0));
    if (player.melds.length >= 2 && suits.size <= 1) threat += 0.25;
    threat += player.melds.filter((m) => m.tiles.length && isDragon(kindOf(m.tiles[0]))).length * 0.15;
  }
  // Nothing left to claim once the wall is short, so every tile matters more.
  if (depth >= 6 && view.wallLeft < 20) threat += 0.15;
  return Math.min(1, threat);
}

/** How likely discarding `kind` helps this opponent, from 0 to about 1. */
export function dangerTo(
  view: PlayerView,
  player: PublicPlayer,
  kind: Kind,
  unseen: number[],
  depth: number,
): number {
  let danger: number;
  if (isSuited(kind)) {
    const r = rankOf(kind);
    danger = r === 1 || r === 9 ? 0.35 : r === 2 || r === 8 ? 0.5 : 0.7;
  } else {
    danger = 0.45;
  }
  // The more copies are gone, the fewer hands can be waiting on it.
  danger *= 0.3 + 0.7 * (unseen[kind] / 4);

  if (player.river.includes(kind)) danger *= 0.35;
  if (depth >= 6) {
    if (player.river.slice(-3).includes(kind)) danger *= 0.6;
    if (isSuited(kind)) {
      // A suit they keep throwing away is unlikely to be the one they collect.
      const thrown = player.river.filter((k) => suitOf(k) === suitOf(kind)).length;
      if (player.river.length >= 6) danger *= thrown / player.river.length > 0.45 ? 0.65 : thrown === 0 ? 1.3 : 1;
    }
  }
  if (depth >= 5 && player.melds.length >= 2) {
    const tiles = player.melds.flatMap((m) => m.tiles).map(kindOf);
    const suits = new Set(tiles.filter(isSuited).map(suitOf));
    if (suits.size === 1) danger *= !isSuited(kind) || suits.has(suitOf(kind)) ? 1.6 : 0.5;
    const dragons = new Set(tiles.filter(isDragon));
    if (dragons.size === 2 && isDragon(kind) && !dragons.has(kind)) danger += 0.8;
  }
  return Math.min(1.5, danger);
}
