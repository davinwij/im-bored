import { create } from "zustand";
import { BONUS_PEG_POINTS, MODES } from "../lib/config";
import { buildLayout } from "../lib/layout";
import { randomSeed, seededRng } from "../lib/rng";
import { scoreLanding } from "../lib/scoring";
import type { BallTypeId, BoardLayout, GameRecord, LandingResult, ModeId } from "../types/plinko";
import { usePlinkoProfile } from "./profileStore";

export type Status = "idle" | "playing" | "ending" | "over";

export interface DropRequest {
  id: number;
  x: number;
  ball: BallTypeId;
}

export interface Summary {
  mode: ModeId;
  score: number;
  highestMultiplier: number;
  dropped: number;
  bestLanding: number;
  bestCombo: number;
  previousBest: number;
  isBest: boolean;
}

interface GameState {
  mode: ModeId;
  status: Status;
  seed: number;
  layout: BoardLayout;
  ball: BallTypeId;
  score: number;
  bestScore: number;
  /** null when the mode has no limit. */
  ballsRemaining: number | null;
  ballsInPlay: number;
  combo: number;
  bestCombo: number;
  highestMultiplier: number;
  bestLanding: number;
  dropped: number;
  landed: number;
  selectedDropPosition: number;
  timeLeftMs: number | null;
  /** Drops the board hasn't picked up yet. */
  queue: DropRequest[];
  summary: Summary | null;
  gameHistory: GameRecord[];
  /** Bumped on every landing, so the HUD can react to it. */
  lastLanding: { id: number; result: LandingResult } | null;

  start: (mode: ModeId, ball: BallTypeId) => void;
  setAim: (x: number) => void;
  /** Returns the drop, or null when a drop isn't allowed right now. */
  drop: (now: number) => DropRequest | null;
  takeDrops: () => DropRequest[];
  /** Scores a ball that reached a slot. Returns null if that ball was already scored. */
  land: (id: number, x: number, roll: number) => LandingResult | null;
  bonusPeg: () => void;
  tick: (dtMs: number) => void;
  /** Leaves a game in progress. Whatever was scored still counts. */
  quit: () => void;
}

const defaultMode = MODES.classic;
const startLayout = (mode: ModeId, seed: number) => buildLayout(MODES[mode], seededRng(seed));

let lastDropAt = -Infinity;
let nextId = 1;
/** Balls that are dropped and not yet scored. */
const inPlay = new Set<number>();

export const useGame = create<GameState>()((set, get) => {
  /** Ends the game: saves the result and, if it finished normally, shows the summary. */
  function finish(natural: boolean) {
    const s = get();
    if (s.status === "over" || s.status === "idle") return;
    const profile = usePlinkoProfile.getState();
    const previousBest = profile.bestByMode[s.mode];
    if (s.landed > 0 || s.score > 0) profile.recordGame(s.mode, s.score);
    if (natural && s.mode === "chaos") profile.unlock("chaos-survivor");
    const summary: Summary = {
      mode: s.mode,
      score: s.score,
      highestMultiplier: s.highestMultiplier,
      dropped: s.dropped,
      bestLanding: s.bestLanding,
      bestCombo: s.bestCombo,
      previousBest,
      isBest: s.score > previousBest,
    };
    set({
      status: natural ? "over" : "idle",
      summary: natural ? summary : null,
      gameHistory: [{ mode: s.mode, score: s.score, at: Date.now() }, ...s.gameHistory].slice(0, 10),
    });
  }

  /** Called whenever a ball lands or time runs out. */
  function checkEnd() {
    const s = get();
    if (s.ballsInPlay > 0) return;
    const outOfBalls = s.ballsRemaining === 0;
    const outOfTime = s.status === "ending";
    if (outOfBalls || outOfTime) finish(true);
  }

  return {
    mode: defaultMode.id,
    status: "idle",
    seed: 1,
    layout: startLayout("classic", 1),
    ball: "classic",
    score: 0,
    bestScore: 0,
    ballsRemaining: defaultMode.balls,
    ballsInPlay: 0,
    combo: 1,
    bestCombo: 1,
    highestMultiplier: 0,
    bestLanding: 0,
    dropped: 0,
    landed: 0,
    selectedDropPosition: 180,
    timeLeftMs: null,
    queue: [],
    summary: null,
    gameHistory: [],
    lastLanding: null,

    start: (mode, ball) => {
      const config = MODES[mode];
      const seed = randomSeed();
      inPlay.clear();
      lastDropAt = -Infinity;
      set({
        mode,
        status: "playing",
        seed,
        layout: startLayout(mode, seed),
        ball,
        score: 0,
        bestScore: usePlinkoProfile.getState().bestByMode[mode],
        ballsRemaining: config.balls,
        ballsInPlay: 0,
        combo: 1,
        bestCombo: 1,
        highestMultiplier: 0,
        bestLanding: 0,
        dropped: 0,
        landed: 0,
        selectedDropPosition: 180,
        timeLeftMs: config.duration,
        queue: [],
        summary: null,
        lastLanding: null,
      });
    },

    setAim: (x) => {
      const { dropMin, dropMax } = get().layout;
      set({ selectedDropPosition: Math.min(dropMax, Math.max(dropMin, x)) });
    },

    drop: (now) => {
      const s = get();
      if (s.status !== "playing") return null;
      if (s.ballsRemaining !== null && s.ballsRemaining <= 0) return null;
      if (now - lastDropAt < MODES[s.mode].cooldown) return null;
      lastDropAt = now;
      const request: DropRequest = { id: nextId++, x: s.selectedDropPosition, ball: s.ball };
      inPlay.add(request.id);
      set({
        queue: [...s.queue, request],
        ballsInPlay: s.ballsInPlay + 1,
        ballsRemaining: s.ballsRemaining === null ? null : s.ballsRemaining - 1,
        dropped: s.dropped + 1,
      });
      const profile = usePlinkoProfile.getState();
      profile.recordDrop();
      profile.unlock("first-drop");
      return request;
    },

    takeDrops: () => {
      const { queue } = get();
      if (queue.length === 0) return queue;
      set({ queue: [] });
      return queue;
    },

    land: (id, x, roll) => {
      // Each ball scores once: a second report for the same id is ignored.
      if (!inPlay.delete(id)) return null;
      const s = get();
      const result = scoreLanding({ layout: s.layout, x, ball: s.ball, combo: s.combo, roll });
      const score = s.score + result.points;
      set({
        score,
        ballsInPlay: s.ballsInPlay - 1,
        landed: s.landed + 1,
        combo: result.combo,
        bestCombo: Math.max(s.bestCombo, result.combo),
        highestMultiplier: Math.max(s.highestMultiplier, result.multiplier),
        bestLanding: Math.max(s.bestLanding, result.points),
        bestScore: Math.max(s.bestScore, score),
        lastLanding: { id, result },
      });

      const profile = usePlinkoProfile.getState();
      profile.recordLanding(result.points, result.multiplier);
      if (result.multiplier >= 10) profile.unlock("lucky-shot");
      if (result.combo >= 5) profile.unlock("combo-master");
      if (score >= 5000) profile.unlock("high-roller");
      if (s.mode === "classic" && score >= 10_000) profile.unlock("perfect-run");
      if (s.mode === "timeattack" && score >= 5000) profile.unlock("speed-demon");
      checkEnd();
      return result;
    },

    bonusPeg: () => {
      const s = get();
      if (s.status === "idle" || s.status === "over") return;
      const score = s.score + BONUS_PEG_POINTS;
      set({ score, bestScore: Math.max(s.bestScore, score) });
      usePlinkoProfile.getState().recordPoints(BONUS_PEG_POINTS);
    },

    tick: (dtMs) => {
      const s = get();
      if (s.status !== "playing" || s.timeLeftMs === null) return;
      const left = Math.max(0, s.timeLeftMs - dtMs);
      if (left > 0) return set({ timeLeftMs: left });
      set({ timeLeftMs: 0, status: "ending" });
      checkEnd();
    },

    quit: () => {
      const s = get();
      if (s.status === "playing" || s.status === "ending") finish(false);
      inPlay.clear();
      set({ status: "idle", queue: [], ballsInPlay: 0 });
    },
  };
});
