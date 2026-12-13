import { create } from "zustand";
import { chooseTarget } from "../lib/enemyAI";
import { accuracy, attack, createBoard, isFleetDestroyed } from "../lib/gameLogic";
import { fits, shipAt } from "../lib/placement";
import { FLEET, generateFleet } from "../lib/shipGenerator";
import type { CellState, LogEntry, Orientation, Player, Ship, ShipId, Shot, Side, Status } from "../types/game";
import { useSeaStats } from "./statsStore";

export interface Outcome {
  winner: Player;
  timeMs: number;
  /** The player's own shooting. */
  shots: number;
  hits: number;
  accuracy: number;
  isBestAccuracy: boolean;
  isFastest: boolean;
}

interface BoardState {
  fleet: Ship[];
  cells: CellState[];
}

interface GameState {
  status: Status;
  /** Counts up with every new match, so the boards and their effects start over. */
  matchId: number;
  own: BoardState;
  enemy: BoardState;
  turn: Player;
  /** Where the missile in flight is heading. */
  target: number | null;
  /** The shot of this turn has landed and the turn is about to pass. */
  spent: boolean;
  /** Every shot of this match by either side, oldest first. */
  log: LogEntry[];
  /** Time from earlier running stretches, not counting the current one. */
  bankedMs: number;
  runningSince: number | null;
  outcome: Outcome | null;

  /** Goes to ship placement. The layout from last time is kept. */
  newSetup: () => void;
  /** Places or moves one of your ships. Returns false if it would overlap. */
  placeShip: (id: ShipId, index: number, orientation: Orientation) => boolean;
  removeShip: (id: ShipId) => void;
  randomizeFleet: () => void;
  clearFleet: () => void;
  /** Hides the AI's fleet and starts the clock, once all your ships are placed. */
  startBattle: () => boolean;
  /** Your shot. Returns false if it isn't allowed right now. */
  fire: (index: number) => boolean;
  /** The AI's shot. */
  enemyFire: () => boolean;
  /** Resolves the missile in flight. */
  land: () => Shot | null;
  passTurn: () => void;
  pause: () => void;
  resume: () => void;
}

/** The board being shot at during someone's turn. */
export const underFire = (turn: Player): Side => (turn === "player" ? "enemy" : "own");

/** Who shoots at a board. */
export const attackerOf = (side: Side): Player => (side === "enemy" ? "player" : "ai");

export function elapsedMs(
  { bankedMs, runningSince }: Pick<GameState, "bankedMs" | "runningSince">,
  now = Date.now(),
): number {
  return bankedMs + (runningSince === null ? 0 : now - runningSince);
}

const emptyBoard = (fleet: Ship[] = []): BoardState => ({ fleet, cells: createBoard() });

export const useSeaGame = create<GameState>()((set, get) => {
  const canShoot = (who: Player) => {
    const s = get();
    return s.status === "playing" && s.turn === who && s.target === null && !s.spent;
  };

  return {
    status: "idle",
    matchId: 0,
    own: emptyBoard(),
    enemy: emptyBoard(),
    turn: "player",
    target: null,
    spent: false,
    log: [],
    bankedMs: 0,
    runningSince: null,
    outcome: null,

    newSetup: () =>
      set((s) => ({
        status: "setup",
        matchId: s.matchId + 1,
        own: emptyBoard(s.own.fleet),
        enemy: emptyBoard(),
        turn: "player",
        target: null,
        spent: false,
        log: [],
        bankedMs: 0,
        runningSince: null,
        outcome: null,
      })),

    placeShip: (id, index, orientation) => {
      const { status, own } = get();
      const ship = shipAt(FLEET.find((s) => s.id === id)!, index, orientation);
      if (status !== "setup" || !fits(own.fleet, ship)) return false;
      set({ own: { ...own, fleet: [...own.fleet.filter((s) => s.id !== id), ship] } });
      return true;
    },

    removeShip: (id) => {
      const { status, own } = get();
      if (status === "setup") set({ own: { ...own, fleet: own.fleet.filter((s) => s.id !== id) } });
    },

    randomizeFleet: () => {
      if (get().status === "setup") set({ own: emptyBoard(generateFleet()) });
    },

    clearFleet: () => {
      if (get().status === "setup") set({ own: emptyBoard() });
    },

    startBattle: () => {
      const { status, own } = get();
      if (status !== "setup" || own.fleet.length !== FLEET.length) return false;
      set({ status: "playing", enemy: emptyBoard(generateFleet()), runningSince: Date.now() });
      return true;
    },

    fire: (index) => {
      if (!canShoot("player") || get().enemy.cells[index] !== "unknown") return false;
      set({ target: index });
      return true;
    },

    enemyFire: () => {
      if (!canShoot("ai")) return false;
      set({ target: chooseTarget(get().own.cells) });
      return true;
    },

    land: () => {
      const s = get();
      if (s.status !== "playing" || s.target === null) return null;
      const side = underFire(s.turn);
      const board = s[side];
      const result = attack(board.fleet, board.cells, s.target);
      if (!result) {
        set({ target: null });
        return null;
      }

      const log = [...s.log, { ...result.shot, by: s.turn }];
      const mine = log.filter((entry) => entry.by === "player");
      if (s.turn === "player") useSeaStats.getState().recordShot(result.shot, mine.length === 1);
      const next = { fleet: board.fleet, cells: result.cells };
      const boards = side === "own" ? { own: next } : { enemy: next };

      if (!isFleetDestroyed(board.fleet, result.cells)) {
        set({ ...boards, log, target: null, spent: true });
        return result.shot;
      }

      const timeMs = elapsedMs(s);
      const hits = mine.filter((entry) => entry.result !== "miss").length;
      const percent = accuracy(hits, mine.length);
      const won = s.turn === "player";
      const { bestAccuracy, fastestWinMs, recordWin } = useSeaStats.getState();
      if (won) recordWin(percent, timeMs);
      set({
        ...boards,
        log,
        target: null,
        spent: true,
        status: won ? "won" : "lost",
        bankedMs: timeMs,
        runningSince: null,
        outcome: {
          winner: s.turn,
          timeMs,
          shots: mine.length,
          hits,
          accuracy: percent,
          isBestAccuracy: won && (bestAccuracy === null || percent > bestAccuracy),
          isFastest: won && (fastestWinMs === null || timeMs < fastestWinMs),
        },
      });
      return result.shot;
    },

    passTurn: () => {
      const { status, spent, turn } = get();
      if (status === "playing" && spent) set({ turn: turn === "player" ? "ai" : "player", spent: false });
    },

    pause: () => {
      // A missile already in the air lands first, so nothing happens behind the pause screen.
      get().land();
      const s = get();
      if (s.status === "playing") set({ status: "paused", bankedMs: elapsedMs(s), runningSince: null });
    },

    resume: () => {
      if (get().status === "paused") set({ status: "playing", runningSince: Date.now() });
    },
  };
});
