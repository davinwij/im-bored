/**
 * Runs the match. The full round, with every hand and the wall, lives in a variable
 * here that nothing else can read. The store itself only publishes what the player
 * at seat 1 is allowed to see.
 */
import { create } from "zustand";
import { chooseAction } from "../engine/ai/aiPlayer";
import { randomSeed, seededRng, type Rng } from "../engine/random";
import { IllegalActionError, actingSeats, applyAction, createRound, playerView } from "../engine/rules/rulesEngine";
import { applyRound, createMatch, rankOfSeat, type Match } from "../engine/scoring/match";
import { isUnlocked, type Outcome } from "../engine/progression";
import { ALL_LEVELS } from "../data/levels";
import type { Action, Level, Mode, Personality, PlayerView, RoundState, Seat } from "../types/mahjong";
import { useMahjongProfile } from "./profileStore";
import { useMahjongSettings } from "./settingsStore";

export const HUMAN: Seat = 1;

/** Which personality sits in each seat when they are mixed. */
const SEAT_STYLES: Personality[] = ["aggressor", "strategist", "strategist", "defender"];

/** East AI1, the player, West AI3, North AI2. */
export const PLAYER_NAMES = ["AI 1", "You", "AI 3", "AI 2"];

let round: RoundState | null = null;
let rng: Rng = seededRng(1);

interface GameState {
  view: PlayerView | null;
  match: Match | null;
  /** Fixed for the whole match, even if the setting changes. */
  level: Level;
  styles: Personality[];
  /** An AI seat (or a forced draw) is waiting to move. */
  waiting: Seat | null;
  start: (mode: Mode, seed?: number) => void;
  /** The player's move. Illegal moves are ignored. */
  act: (action: Action) => boolean;
  /** Plays the next AI move, or the player's draw. */
  step: () => void;
  nextRound: (seed?: number) => void;
  leave: () => void;
}

/** The seat the table is waiting on, unless it is the player's own decision. */
function pending(state: RoundState): Seat | null {
  const seats = actingSeats(state);
  const ai = seats.find((s) => s !== HUMAN);
  if (ai !== undefined) return ai;
  // Drawing is the only thing to do, so it happens by itself.
  return state.phase === "draw" && seats[0] === HUMAN ? HUMAN : null;
}

export const useMahjongGame = create<GameState>()((set, get) => {
  const publish = () => set({ view: playerView(round!, HUMAN), waiting: pending(round!) });

  const conclude = () => {
    const { match, level } = get();
    const result = round!.result!;
    const next = applyRound(match!, result, round!.ruleset);
    const profile = useMahjongProfile.getState();
    const mine = result.type === "win" ? result.winners.find((w) => w.seat === HUMAN) : undefined;
    if (mine) profile.winHand(next.mode, mine.score.tai);
    if (next.finished) {
      let outcome: Outcome;
      const rank = rankOfSeat(next.scores, HUMAN);
      if (next.mode === "tournament") {
        const shared = next.scores.filter((s) => s === next.scores[HUMAN]).length > 1;
        outcome = rank > 1 ? "loss" : shared ? "draw" : "win";
      } else outcome = result.type === "draw" ? "draw" : mine ? "win" : "loss";
      profile.finishMatch(level, next.mode, outcome, rank, next.scores[HUMAN]);
    }
    set({ match: next });
  };

  const apply = (seat: Seat, action: Action) => {
    round = applyAction(round!, seat, action);
    if (round.result) conclude();
    publish();
  };

  const deal = (seed: number) => {
    const { match } = get();
    const { ruleset } = useMahjongSettings.getState();
    rng = seededRng(seed ^ 0x5eed);
    round = createRound({
      // A tournament keeps the rules it started with.
      ruleset: round && match!.played > 0 ? round.ruleset : ruleset,
      seed,
      dealer: match!.dealer,
      roundWind: match!.roundWind,
    });
    publish();
  };

  return {
    view: null,
    match: null,
    level: 1,
    styles: SEAT_STYLES,
    waiting: null,
    start: (mode, seed = randomSeed()) => {
      const settings = useMahjongSettings.getState();
      // Practice stays easy; the other modes only use levels that have been unlocked.
      const { stats } = useMahjongProfile.getState();
      const open = ALL_LEVELS.filter((l) => l <= settings.level && isUnlocked(l, stats));
      const level = mode === "practice" ? (Math.min(settings.level, 2) as Level) : open[open.length - 1];
      const styles =
        settings.personality === "mixed" ? SEAT_STYLES : SEAT_STYLES.map(() => settings.personality as Personality);
      round = null;
      set({ match: createMatch(mode, settings.tournamentRounds), level, styles });
      deal(seed);
    },
    act: (action) => {
      if (!round) return false;
      try {
        apply(HUMAN, action);
        return true;
      } catch (error) {
        if (error instanceof IllegalActionError) return false;
        throw error;
      }
    },
    step: () => {
      let seat = round ? pending(round) : null;
      if (seat === null) return;
      const { level, styles, match } = get();
      // Every AI answers a discard in the same step, so the pause does not show who could claim it.
      const claiming = round!.phase === "claim";
      do {
        const config = { level, personality: styles[seat], scores: match!.scores };
        apply(seat, chooseAction(playerView(round!, seat), config, rng));
        seat = pending(round!);
      } while (claiming && seat !== null && round!.phase === "claim");
    },
    nextRound: (seed = randomSeed()) => {
      const { match } = get();
      if (!match || !round?.result || match.finished) return;
      deal(seed);
    },
    leave: () => {
      round = null;
      set({ view: null, match: null, waiting: null });
    },
  };
});
