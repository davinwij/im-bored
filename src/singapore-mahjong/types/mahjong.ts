/** One physical tile, 0 to 143 (147 with animals). See data/tiles.ts. */
export type TileId = number;
/** What a tile shows: 0-33 suits and honours, 34-41 flowers, 42-45 animals. */
export type Kind = number;
/** Turn order: 0 → 1 → 2 → 3. Seat 1 is the player. */
export type Seat = 0 | 1 | 2 | 3;

export type MeldType = "chow" | "pong" | "kong";

export interface Meld {
  type: MeldType;
  tiles: TileId[];
  concealed: boolean;
  /** Whose discard completed it, if any. */
  from: Seat | null;
}

export type Action =
  | { type: "draw" }
  | { type: "discard"; tile: TileId }
  | { type: "concealedKong"; kind: Kind }
  | { type: "addKong"; tile: TileId }
  | { type: "win" }
  | { type: "pong" }
  | { type: "kong" }
  | { type: "chow"; tiles: [TileId, TileId] }
  | { type: "pass" };

export interface PlayerState {
  hand: TileId[];
  melds: Meld[];
  flowers: TileId[];
  /** Discards still on the table. A claimed tile leaves this list. */
  discards: TileId[];
  /** Everything this seat has ever discarded, claimed or not. */
  river: Kind[];
}

export type Phase = "draw" | "discard" | "claim" | "over";

export interface Claim {
  tile: TileId;
  from: Seat;
  kind: "discard" | "robKong";
  options: Partial<Record<Seat, Action[]>>;
  responses: Partial<Record<Seat, Action>>;
}

export type TaiKey =
  | "seatFlower"
  | "completeSeasons"
  | "completeFlowers"
  | "animal"
  | "completeAnimals"
  | "dragonPong"
  | "seatWindPong"
  | "roundWindPong"
  | "allTriplets"
  | "mixedSuit"
  | "pureSuit"
  | "sevenPairs"
  | "pingHu"
  | "pingHuWithFlowers"
  | "smallThreeDragons"
  | "selfDraw"
  | "concealedHand"
  | "replacementWin"
  | "lastTile"
  | "robbingKong";

export type PatternKey =
  | "sevenPairs"
  | "thirteenOrphans"
  | "allTriplets"
  | "pureSuit"
  | "mixedSuit"
  | "allHonors"
  | "pingHu";

export interface Ruleset {
  animals: boolean;
  /** The last tiles of the wall that are never drawn. */
  deadWall: number;
  minTai: number;
  /** The limit. Limit hands score exactly this. */
  maxTai: number;
  basePoints: number;
  /** "shared": the discarder pays 2 units and the others 1. "shooter": the discarder pays all 4. */
  discardPayment: "shared" | "shooter";
  multipleWinners: "headBump" | "all";
  /** After passing up a win, no winning on a discard until your next draw. */
  missedWinLock: boolean;
  robbingKong: boolean;
  dealerRepeatsOnWin: boolean;
  dealerRepeatsOnDraw: boolean;
  patterns: Record<PatternKey, boolean>;
  tai: Record<TaiKey, number>;
}

export interface TaiItem {
  label: string;
  tai: number;
}

export interface HandScore {
  /** After the limit. */
  tai: number;
  items: TaiItem[];
  /** The name of the winning combination. */
  name: string;
  limit: boolean;
}

export type WinMethod = "selfDraw" | "discard" | "robKong";

export interface Winner {
  seat: Seat;
  method: WinMethod;
  from: Seat | null;
  tile: TileId;
  hand: TileId[];
  melds: Meld[];
  flowers: TileId[];
  score: HandScore;
}

export type RoundResult =
  | { type: "win"; winners: Winner[]; deltas: number[]; wallLeft: number }
  | { type: "draw"; reason: "wallExhausted"; deltas: number[]; wallLeft: number };

export interface GameEvent {
  id: number;
  type: "draw" | "flower" | "discard" | "chow" | "pong" | "kong" | "win" | "exhausted";
  seat: Seat;
  tile?: TileId;
}

export interface RoundState {
  ruleset: Ruleset;
  seed: number;
  wall: TileId[];
  /** Replacement tiles taken from the back of the wall. */
  drawnBack: number;
  players: PlayerState[];
  dealer: Seat;
  /** 0 East, 1 South, 2 West, 3 North. */
  roundWind: number;
  phase: Phase;
  turn: Seat;
  /** The tile just drawn by `turn`, or null after claiming a discard. */
  drawn: TileId | null;
  onReplacement: boolean;
  claim: Claim | null;
  passedWin: boolean[];
  discardCount: number;
  claimCount: number;
  events: GameEvent[];
  eventSeq: number;
  result: RoundResult | null;
}

export interface PublicPlayer {
  seat: Seat;
  wind: number;
  handCount: number;
  /** Another player's concealed kong has no tiles listed until the round ends. */
  melds: Meld[];
  flowers: TileId[];
  discards: TileId[];
  river: Kind[];
}

/** Everything one seat is allowed to know. The AI and the interface see nothing else. */
export interface PlayerView {
  seat: Seat;
  ruleset: Ruleset;
  dealer: Seat;
  roundWind: number;
  phase: Phase;
  turn: Seat;
  /** Tiles that can still be drawn. */
  wallLeft: number;
  /** Tiles still standing in the wall, dead wall included. */
  wallTiles: number;
  drawnBack: number;
  discardCount: number;
  hand: TileId[];
  drawn: TileId | null;
  players: PublicPlayer[];
  lastDiscard: { tile: TileId; from: Seat } | null;
  /** What this seat may do right now. */
  legal: Action[];
  events: GameEvent[];
  result: RoundResult | null;
}

export type Level = 1 | 2 | 3 | 4 | 5 | 6;
export type Personality = "aggressor" | "defender" | "strategist";
export type Mode = "quick" | "tournament" | "practice";
