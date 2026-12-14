/**
 * The one authority on a round. State goes in, a new state comes out, and an action
 * that is not in `legalActions` is refused.
 */
import { countKinds, isBonus, isSuited, kindOf, rankOf, sortTiles, tileSet } from "../../data/tiles";
import type {
  Action,
  GameEvent,
  HandScore,
  Kind,
  PlayerView,
  RoundState,
  Ruleset,
  Seat,
  TileId,
  WinMethod,
  Winner,
} from "../../types/mahjong";
import { seededRng, shuffle } from "../random";
import { scoreHand, settle } from "../scoring/scoringEngine";

export class IllegalActionError extends Error {}

export const SEATS: Seat[] = [0, 1, 2, 3];
export const nextSeat = (seat: Seat) => ((seat + 1) % 4) as Seat;
/** 0 East (the dealer), 1 South, 2 West, 3 North. */
export const seatWind = (seat: Seat, dealer: Seat) => (seat - dealer + 4) % 4;
export const wallLeft = (s: RoundState) => Math.max(0, s.wall.length - s.ruleset.deadWall);

const MAX_EVENTS = 12;

function emit(s: RoundState, type: GameEvent["type"], seat: Seat, tile?: TileId) {
  s.events.push({ id: ++s.eventSeq, type, seat, tile });
  if (s.events.length > MAX_EVENTS) s.events.shift();
}

function clone(s: RoundState): RoundState {
  return {
    ...s,
    wall: s.wall.slice(),
    players: s.players.map((p) => ({
      hand: p.hand.slice(),
      melds: p.melds.map((m) => ({ ...m, tiles: m.tiles.slice() })),
      flowers: p.flowers.slice(),
      discards: p.discards.slice(),
      river: p.river.slice(),
    })),
    claim: s.claim && { ...s.claim, responses: { ...s.claim.responses } },
    passedWin: s.passedWin.slice(),
    events: s.events.slice(),
  };
}

export interface RoundOptions {
  ruleset: Ruleset;
  seed: number;
  dealer: Seat;
  roundWind: number;
  /** For tests: the wall from front to back, instead of a shuffle. */
  wall?: TileId[];
}

export function createRound({ ruleset, seed, dealer, roundWind, wall }: RoundOptions): RoundState {
  const s: RoundState = {
    ruleset,
    seed,
    wall: wall ? wall.slice() : shuffle(tileSet(ruleset.animals), seededRng(seed)),
    drawnBack: 0,
    players: SEATS.map(() => ({ hand: [], melds: [], flowers: [], discards: [], river: [] })),
    dealer,
    roundWind,
    phase: "discard",
    turn: dealer,
    drawn: null,
    onReplacement: false,
    claim: null,
    passedWin: [false, false, false, false],
    discardCount: 0,
    claimCount: 0,
    events: [],
    eventSeq: 0,
    result: null,
  };
  const order = SEATS.map((i) => ((dealer + i) % 4) as Seat);
  for (let n = 0; n < 13; n++) for (const seat of order) s.players[seat].hand.push(s.wall.shift()!);
  s.players[dealer].hand.push(s.wall.shift()!);

  // Swap bonus tiles for tiles from the back, dealer first.
  for (const seat of order) {
    const p = s.players[seat];
    for (let i = p.hand.findIndex(isBonus); i >= 0; i = p.hand.findIndex(isBonus)) {
      p.flowers.push(p.hand[i]);
      emit(s, "flower", seat, p.hand[i]);
      p.hand[i] = s.wall.pop()!;
      s.drawnBack++;
    }
    p.hand = sortTiles(p.hand);
  }
  s.drawn = s.players[dealer].hand[s.players[dealer].hand.length - 1];
  return s;
}

function exhaust(s: RoundState) {
  s.phase = "over";
  s.claim = null;
  s.drawn = null;
  s.result = { type: "draw", reason: "wallExhausted", deltas: [0, 0, 0, 0], wallLeft: 0 };
  emit(s, "exhausted", s.turn);
}

/** Draws for `seat`, exposing bonus tiles and replacing them from the back of the wall. */
function draw(s: RoundState, seat: Seat, replacement: boolean) {
  s.turn = seat;
  s.claim = null;
  s.passedWin[seat] = false;
  let fromBack = replacement;
  for (;;) {
    if (wallLeft(s) === 0) return exhaust(s);
    const tile = fromBack ? s.wall.pop()! : s.wall.shift()!;
    if (fromBack) s.drawnBack++;
    if (!isBonus(tile)) {
      s.players[seat].hand.push(tile);
      s.drawn = tile;
      s.onReplacement = fromBack;
      s.phase = "discard";
      emit(s, "draw", seat, tile);
      return;
    }
    s.players[seat].flowers.push(tile);
    emit(s, "flower", seat, tile);
    fromBack = true;
  }
}

/** The score `seat` would get by winning with `tile`, or null if they may not. */
export function winScore(s: RoundState, seat: Seat, tile: TileId, method: WinMethod): HandScore | null {
  const p = s.players[seat];
  const concealed = method === "selfDraw" ? p.hand : [...p.hand, tile];
  const untouched = s.claimCount === 0 && p.melds.length === 0;
  const score = scoreHand({
    ruleset: s.ruleset,
    concealed,
    melds: p.melds,
    flowers: p.flowers,
    winningTile: tile,
    method,
    seatWind: seatWind(seat, s.dealer),
    roundWind: s.roundWind,
    onReplacement: s.onReplacement,
    lastTile: method !== "robKong" && wallLeft(s) === 0,
    heavenly: method === "selfDraw" && seat === s.dealer && s.discardCount === 0 && untouched,
    earthly: method === "discard" && seat !== s.dealer && s.discardCount === 1 && untouched,
  });
  return score && score.tai >= s.ruleset.minTai ? score : null;
}

function chowOptions(hand: TileId[], kind: Kind): Action[] {
  if (!isSuited(kind)) return [];
  const rank = rankOf(kind);
  const out: Action[] = [];
  for (const [a, b] of [[-2, -1], [-1, 1], [1, 2]]) {
    if (rank + a < 1 || rank + b > 9) continue;
    const first = hand.find((t) => kindOf(t) === kind + a);
    const second = hand.find((t) => kindOf(t) === kind + b);
    if (first !== undefined && second !== undefined) out.push({ type: "chow", tiles: [first, second] });
  }
  return out;
}

function claimOptions(s: RoundState, seat: Seat, tile: TileId, from: Seat, kind: "discard" | "robKong"): Action[] {
  const hand = s.players[seat].hand;
  const out: Action[] = [];
  const locked = s.ruleset.missedWinLock && s.passedWin[seat];
  if (!locked && winScore(s, seat, tile, kind === "robKong" ? "robKong" : "discard")) out.push({ type: "win" });
  if (kind === "discard") {
    const same = hand.filter((t) => kindOf(t) === kindOf(tile)).length;
    if (same >= 3 && wallLeft(s) > 0) out.push({ type: "kong" });
    if (same >= 2) out.push({ type: "pong" });
    if (seat === nextSeat(from)) out.push(...chowOptions(hand, kindOf(tile)));
  }
  if (out.length) out.push({ type: "pass" });
  return out;
}

export function legalActions(s: RoundState, seat: Seat): Action[] {
  if (s.phase === "over") return [];
  if (s.phase === "claim") {
    const claim = s.claim!;
    return claim.responses[seat] ? [] : (claim.options[seat] ?? []);
  }
  if (seat !== s.turn) return [];
  if (s.phase === "draw") return [{ type: "draw" }];

  const p = s.players[seat];
  const out: Action[] = [];
  // Winning and kongs need a drawn tile, not a claimed one.
  if (s.drawn !== null) {
    if (winScore(s, seat, s.drawn, "selfDraw")) out.push({ type: "win" });
    if (wallLeft(s) > 0) {
      countKinds(p.hand).forEach((n, kind) => n === 4 && out.push({ type: "concealedKong", kind }));
      for (const tile of p.hand) {
        if (p.melds.some((m) => m.type === "pong" && kindOf(m.tiles[0]) === kindOf(tile)))
          out.push({ type: "addKong", tile });
      }
    }
  }
  for (const tile of p.hand) out.push({ type: "discard", tile });
  return out;
}

export function sameAction(a: Action, b: Action): boolean {
  if (a.type !== b.type) return false;
  if (a.type === "discard" || a.type === "addKong") return a.tile === (b as typeof a).tile;
  if (a.type === "concealedKong") return a.kind === (b as typeof a).kind;
  if (a.type === "chow") {
    const other = (b as typeof a).tiles;
    return a.tiles.every((t) => other.some((o) => kindOf(o) === kindOf(t)));
  }
  return true;
}

/** Removes exactly these tiles from a hand. */
function take(hand: TileId[], tiles: TileId[]) {
  for (const tile of tiles) {
    const i = hand.indexOf(tile);
    if (i < 0) throw new IllegalActionError("Tile is not in the hand");
    hand.splice(i, 1);
  }
}

/** Passes the turn on. The round is drawn if there is nothing left to draw. */
function advance(s: RoundState, from: Seat) {
  s.claim = null;
  s.drawn = null;
  s.turn = nextSeat(from);
  if (wallLeft(s) === 0) exhaust(s);
  else s.phase = "draw";
}

function finishWin(s: RoundState, winners: Winner[]) {
  const deltas = [0, 0, 0, 0];
  for (const w of winners) {
    settle(w.score.tai, w.seat, w.from, s.ruleset).forEach((d, i) => (deltas[i] += d));
    emit(s, "win", w.seat, w.tile);
  }
  s.phase = "over";
  s.claim = null;
  s.result = { type: "win", winners, deltas, wallLeft: wallLeft(s) };
}

function winner(s: RoundState, seat: Seat, tile: TileId, method: WinMethod, from: Seat | null): Winner {
  const score = winScore(s, seat, tile, method)!;
  const p = s.players[seat];
  const hand = method === "selfDraw" ? p.hand : [...p.hand, tile];
  return { seat, method, from, tile, hand: sortTiles(hand), melds: p.melds, flowers: p.flowers, score };
}

function addKong(s: RoundState, seat: Seat, tile: TileId) {
  const p = s.players[seat];
  const meld = p.melds.find((m) => m.type === "pong" && kindOf(m.tiles[0]) === kindOf(tile))!;
  take(p.hand, [tile]);
  meld.type = "kong";
  meld.tiles.push(tile);
  s.claimCount++;
  emit(s, "kong", seat, tile);
  draw(s, seat, true);
}

function resolveClaim(s: RoundState) {
  const { tile, from, kind, responses } = s.claim!;
  const order = [1, 2, 3].map((i) => ((from + i) % 4) as Seat);
  let winning = order.filter((seat) => responses[seat]?.type === "win");

  if (winning.length) {
    if (s.ruleset.multipleWinners === "headBump") winning = winning.slice(0, 1);
    const method: WinMethod = kind === "robKong" ? "robKong" : "discard";
    const winners = winning.map((seat) => winner(s, seat, tile, method, from));
    // The tile leaves the discarder and ends up with the first winner.
    if (kind === "robKong") take(s.players[from].hand, [tile]);
    else s.players[from].discards.pop();
    s.players[winning[0]].hand.push(tile);
    return finishWin(s, winners);
  }

  if (kind === "robKong") return addKong(s, from, tile);

  const seat =
    order.find((o) => responses[o]?.type === "pong" || responses[o]?.type === "kong") ??
    order.find((o) => responses[o]?.type === "chow");
  if (seat === undefined) return advance(s, from);

  const action = responses[seat]!;
  const p = s.players[seat];
  const own =
    action.type === "chow"
      ? action.tiles
      : p.hand.filter((t) => kindOf(t) === kindOf(tile)).slice(0, action.type === "kong" ? 3 : 2);
  take(p.hand, own);
  s.players[from].discards.pop();
  const type = action.type as "chow" | "pong" | "kong";
  p.melds.push({ type, tiles: sortTiles([...own, tile]), concealed: false, from });
  s.claimCount++;
  emit(s, type, seat, tile);
  s.turn = seat;
  s.claim = null;
  s.drawn = null;
  s.onReplacement = false;
  if (type === "kong") draw(s, seat, true);
  else s.phase = "discard";
}

export function applyAction(state: RoundState, seat: Seat, action: Action): RoundState {
  const legal = legalActions(state, seat).find((a) => sameAction(a, action));
  if (!legal) throw new IllegalActionError(`Seat ${seat} may not ${action.type} now`);
  const s = clone(state);
  const p = s.players[seat];

  if (s.phase === "claim") {
    const claim = s.claim!;
    claim.responses[seat] = legal;
    if (legal.type !== "win" && claim.options[seat]!.some((a) => a.type === "win")) s.passedWin[seat] = true;
    if (SEATS.every((i) => !claim.options[i] || claim.responses[i])) resolveClaim(s);
    return s;
  }

  switch (legal.type) {
    case "draw":
      draw(s, seat, false);
      break;
    case "win":
      finishWin(s, [winner(s, seat, s.drawn!, "selfDraw", null)]);
      break;
    case "discard": {
      take(p.hand, [legal.tile]);
      p.hand = sortTiles(p.hand);
      p.discards.push(legal.tile);
      p.river.push(kindOf(legal.tile));
      s.discardCount++;
      s.drawn = null;
      s.onReplacement = false;
      emit(s, "discard", seat, legal.tile);
      openClaims(s, seat, legal.tile, "discard");
      if (!s.claim) advance(s, seat);
      break;
    }
    case "concealedKong": {
      const tiles = p.hand.filter((t) => kindOf(t) === legal.kind);
      take(p.hand, tiles);
      p.melds.push({ type: "kong", tiles, concealed: true, from: null });
      s.claimCount++;
      emit(s, "kong", seat);
      draw(s, seat, true);
      break;
    }
    case "addKong":
      if (s.ruleset.robbingKong) openClaims(s, seat, legal.tile, "robKong");
      if (!s.claim) addKong(s, seat, legal.tile);
      break;
  }
  return s;
}

/** Enters the claim phase if anyone can react to this tile. */
function openClaims(s: RoundState, from: Seat, tile: TileId, kind: "discard" | "robKong") {
  const options: Partial<Record<Seat, Action[]>> = {};
  for (const seat of SEATS) {
    if (seat === from) continue;
    const found = claimOptions(s, seat, tile, from, kind);
    if (found.length) options[seat] = found;
  }
  if (Object.keys(options).length === 0) return;
  s.claim = { tile, from, kind, options, responses: {} };
  s.phase = "claim";
}

/** Seats that must act before the round can go on. */
export function actingSeats(s: RoundState): Seat[] {
  return SEATS.filter((seat) => legalActions(s, seat).length > 0);
}

export function playerView(s: RoundState, seat: Seat): PlayerView {
  const over = s.phase === "over";
  const lastEvent = [...s.events].reverse().find((e) => e.type === "discard");
  const lastDiscard =
    s.claim?.kind === "discard"
      ? { tile: s.claim.tile, from: s.claim.from }
      : lastEvent && s.players[lastEvent.seat].discards.at(-1) === lastEvent.tile
        ? { tile: lastEvent.tile!, from: lastEvent.seat }
        : s.claim
          ? { tile: s.claim.tile, from: s.claim.from }
          : null;
  return {
    seat,
    ruleset: s.ruleset,
    dealer: s.dealer,
    roundWind: s.roundWind,
    phase: s.phase,
    turn: s.turn,
    wallLeft: wallLeft(s),
    wallTiles: s.wall.length,
    drawnBack: s.drawnBack,
    discardCount: s.discardCount,
    hand: s.players[seat].hand.slice(),
    drawn: s.turn === seat ? s.drawn : null,
    players: SEATS.map((i) => {
      const p = s.players[i];
      return {
        seat: i,
        wind: seatWind(i, s.dealer),
        handCount: p.hand.length,
        melds: p.melds.map((m) => ({ ...m, tiles: m.concealed && i !== seat && !over ? [] : m.tiles.slice() })),
        flowers: p.flowers.slice(),
        discards: p.discards.slice(),
        river: p.river.slice(),
      };
    }),
    lastDiscard,
    legal: legalActions(s, seat),
    // What someone else drew stays secret.
    events: s.events.map((e) => (e.type === "draw" && e.seat !== seat ? { ...e, tile: undefined } : { ...e })),
    result: s.result,
  };
}
