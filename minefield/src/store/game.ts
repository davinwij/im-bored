import { create } from "zustand";
import { DIFFICULTIES, type DifficultyId } from "../game/difficulty";
import {
  chordTargets,
  completeBoard,
  createCells,
  isCleared,
  isFullyFlagged,
  layMines,
  pickMines,
  revealCells,
  type Cell,
  type RevealResult,
} from "../game/engine";
import { rateWin, type Stars } from "../game/rating";
import { playSound } from "../lib/sound";
import { useStats } from "./stats";

export type Status = "ready" | "playing" | "paused" | "won" | "lost";

export interface Outcome {
  timeMs: number;
  /** Null for a loss. */
  stars: Stars | null;
  isNewBest: boolean;
}

interface GameState {
  difficulty: DifficultyId;
  cells: Cell[];
  status: Status;
  /** Mines are placed on the first reveal, which is why that reveal is always safe. */
  minesPlaced: boolean;
  /** The first cell revealed. A restart opens it again. */
  openingIndex: number | null;
  explodedIndex: number | null;
  flagCount: number;
  /** Times the player flagged a safe cell. Any of these rules out the third star. */
  wrongFlags: number;
  /** Time from earlier running stretches, not counting the current one. */
  bankedMs: number;
  runningSince: number | null;
  /** A restarted board. The player has seen it, so it doesn't count toward records. */
  isReplay: boolean;
  /** Changes on every new or restarted game so the board can animate in. */
  gameId: number;
  outcome: Outcome | null;

  newGame: (difficulty?: DifficultyId) => void;
  restart: () => void;
  /** Click or tap: reveals a hidden cell, or quick reveals around an open number. */
  activate: (index: number) => void;
  toggleFlag: (index: number) => void;
  pause: () => void;
  resume: () => void;
}

export function elapsedMs(
  { bankedMs, runningSince }: Pick<GameState, "bankedMs" | "runningSince">,
  now = Date.now(),
): number {
  return bankedMs + (runningSince === null ? 0 : now - runningSince);
}

function freshGame(difficulty: DifficultyId) {
  return {
    difficulty,
    cells: createCells(DIFFICULTIES[difficulty]),
    status: "ready" as Status,
    minesPlaced: false,
    openingIndex: null,
    explodedIndex: null,
    flagCount: 0,
    wrongFlags: 0,
    bankedMs: 0,
    runningSince: null,
    isReplay: false,
    outcome: null,
  };
}

export const useGame = create<GameState>()((set, get) => {
  const acceptsMoves = () => get().status === "ready" || get().status === "playing";

  const startClock = () => {
    if (get().status === "ready") set({ status: "playing", runningSince: Date.now() });
  };

  /** Time on a game that is about to be thrown away still counts as time played. */
  const bankAbandonedTime = () => {
    const s = get();
    if (s.status === "playing" || s.status === "paused") {
      useStats.getState().addPlayTime(elapsedMs(s));
    }
  };

  const finish = (won: boolean, cells: Cell[], explodedIndex: number | null = null) => {
    const state = get();
    const level = DIFFICULTIES[state.difficulty];
    const timeMs = elapsedMs(state);
    const stars = won ? rateWin(level, timeMs, state.wrongFlags) : null;

    const stats = useStats.getState();
    let isNewBest = false;
    if (state.isReplay) stats.addPlayTime(timeMs);
    else if (stars) isNewBest = stats.recordWin(state.difficulty, timeMs, stars);
    else stats.recordLoss(timeMs);

    set({
      cells: won ? completeBoard(cells, level) : cells,
      flagCount: won ? level.mines : state.flagCount,
      status: won ? "won" : "lost",
      bankedMs: timeMs,
      runningSince: null,
      explodedIndex,
      outcome: { timeMs, stars, isNewBest },
    });
    playSound(won ? "win" : "boom");
  };

  const applyReveal = ({ cells, opened, exploded }: RevealResult) => {
    if (exploded.length > 0) return finish(false, cells, exploded[0]);
    if (opened === 0) return;
    if (isCleared(cells)) return finish(true, cells);
    set({ cells });
    playSound(opened > 1 ? "cascade" : "reveal");
  };

  return {
    ...freshGame("easy"),
    gameId: 0,

    newGame: (difficulty) => {
      bankAbandonedTime();
      set((s) => ({ ...freshGame(difficulty ?? s.difficulty), gameId: s.gameId + 1 }));
    },

    restart: () => {
      const { minesPlaced, openingIndex, difficulty, cells, gameId } = get();
      if (!minesPlaced || openingIndex === null) return get().newGame();

      const hidden = cells.map((c) => ({ ...c, revealed: false, flagged: false, exploded: false, wave: 0 }));
      const opening = revealCells(hidden, DIFFICULTIES[difficulty], [openingIndex]).cells;
      // If the opening alone clears the board there is nothing to replay.
      if (isCleared(opening)) return get().newGame();

      bankAbandonedTime();
      set({
        ...freshGame(difficulty),
        cells: opening,
        minesPlaced: true,
        openingIndex,
        isReplay: true,
        gameId: gameId + 1,
      });
    },

    activate: (index) => {
      if (!acceptsMoves()) return;
      const state = get();
      const level = DIFFICULTIES[state.difficulty];
      const cell = state.cells[index];
      if (!cell || cell.flagged) return;

      if (cell.revealed) {
        const targets = chordTargets(state.cells, level, index);
        if (targets.length === 0) return;
        startClock();
        return applyReveal(revealCells(state.cells, level, targets));
      }

      let { cells } = state;
      if (!state.minesPlaced) {
        cells = layMines(cells, level, pickMines(level, level.mines, index));
        set({ cells, minesPlaced: true, openingIndex: index });
      }
      startClock();
      applyReveal(revealCells(cells, level, [index]));
    },

    toggleFlag: (index) => {
      if (!acceptsMoves()) return;
      const { cells, minesPlaced, flagCount, wrongFlags } = get();
      const cell = cells[index];
      if (!cell || cell.revealed) return;

      const flagged = !cell.flagged;
      const next = cells.slice();
      next[index] = { ...cell, flagged };
      // Before the first reveal there are no mines yet, so a flag is not a move.
      if (minesPlaced) startClock();
      set({
        cells: next,
        flagCount: flagCount + (flagged ? 1 : -1),
        wrongFlags: wrongFlags + (flagged && minesPlaced && !cell.mine ? 1 : 0),
      });

      if (minesPlaced && isFullyFlagged(next)) return finish(true, next);
      playSound(flagged ? "flag" : "unflag");
    },

    pause: () => {
      const s = get();
      if (s.status === "playing") set({ status: "paused", bankedMs: elapsedMs(s), runningSince: null });
    },

    resume: () => {
      if (get().status === "paused") set({ status: "playing", runningSince: Date.now() });
    },
  };
});
