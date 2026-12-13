export type ShipId = "carrier" | "battleship" | "cruiser" | "submarine" | "destroyer";

export type Orientation = "horizontal" | "vertical";

export interface ShipType {
  id: ShipId;
  name: string;
  size: number;
}

export interface Ship extends ShipType {
  /** Row and column of the ship's top or left end. */
  row: number;
  col: number;
  orientation: Orientation;
  /** The board indexes it covers. */
  cells: number[];
}

/** What the player knows about a cell. */
export type CellState = "unknown" | "miss" | "hit" | "sunk";

export type ShotResult = "miss" | "hit" | "sunk";

export interface Shot {
  index: number;
  result: ShotResult;
  /** The ship this shot destroyed. A plain hit doesn't say which ship it struck. */
  sunk: ShipId | null;
}

export type Status = "idle" | "setup" | "playing" | "paused" | "won" | "lost";

export type Player = "player" | "ai";

/** Which board: the player's own ships, or the AI's hidden ones. */
export type Side = "own" | "enemy";

export interface LogEntry extends Shot {
  by: Player;
}
