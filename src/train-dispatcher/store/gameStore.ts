/**
 * The running game. The simulation object lives here and is advanced by the canvas frame loop;
 * React components read the small `hud` snapshot, which changes only when something visible does.
 */
import { create } from "zustand";
import { ACHIEVEMENTS } from "../data/achievements";
import { getChallenge } from "../data/challenges";
import { STEP, WEEK_SECONDS } from "../engine/constants";
import { dailyConfig } from "../engine/daily";
import { crossingsFree, linesAllowed } from "../engine/network";
import { evaluateChallenge, type ChallengeStatus } from "../engine/objectives";
import { summarize, type RunSummary } from "../engine/progress";
import { randomSeed } from "../engine/random";
import { applyUpgrade, createGame, drainEvents, step } from "../engine/sim";
import type { EditResult, GameConfig, GameEvent, GameState, MapId, UpgradeId } from "../types";
import { useDispatcherProfile } from "./profileStore";

export type Speed = 1 | 2 | 3;

export type Selection = { kind: "line"; id: number } | { kind: "station"; id: number } | null;

export interface Hud {
  score: number;
  week: number;
  /** 0..1 through the current week, in steps of 5%. */
  weekProgress: number;
  delivered: number;
  stations: number;
  lines: number;
  linesAllowed: number;
  trainsFree: number;
  trainsTotal: number;
  crossingsFree: number;
  crossingsTotal: number;
  carriages: number;
  offers: number;
  combo: number;
  /** Whole sim seconds. */
  time: number;
  /** Bumps a few times a second so panels showing passengers refresh. */
  tick: number;
}

export interface Ending {
  kind: "over" | "won" | "lost";
  summary: RunSummary;
  reason?: string;
  medal: number;
  /** Achievement ids unlocked during this run. */
  achievements: string[];
  newBest: boolean;
}

export interface Toast {
  id: number;
  text: string;
  tone: "info" | "warn" | "good";
}

interface GameStore {
  game: GameState | null;
  speed: Speed;
  paused: boolean;
  /** Paused because a dialog (pause menu, settings) is open; separate so closing it resumes. */
  menuOpen: boolean;
  offerOpen: boolean;
  hud: Hud | null;
  selection: Selection;
  challenge: ChallengeStatus | null;
  ending: Ending | null;
  toast: Toast | null;
  /** Unlocked during the current run. */
  runAchievements: string[];
  start: (config: GameConfig) => void;
  startEndless: (mapId: MapId, seed?: number) => void;
  startChallenge: (id: string) => void;
  startDaily: (date: string) => void;
  restart: () => void;
  leave: () => void;
  /** Runs the sim for `realSeconds` of wall time at the current speed. Returns what happened. */
  advance: (realSeconds: number) => GameEvent[];
  setSpeed: (speed: Speed) => void;
  setPaused: (paused: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  /** Applies a network edit, shows its reason if it fails, and refreshes the HUD. */
  edit: <R extends EditResult>(change: (game: GameState) => R) => R;
  select: (selection: Selection) => void;
  chooseUpgrade: (id: UpgradeId) => void;
  setOfferOpen: (open: boolean) => void;
  notify: (text: string, tone?: Toast["tone"]) => void;
}

let accumulator = 0;
let lastHudAt = 0;
let hudClock = 0;
let toastId = 0;
/** Wall-clock seconds, for HUD throttling; tests can run without a browser clock. */
const now = () => (typeof performance !== "undefined" ? performance.now() / 1000 : Date.now() / 1000);

export function makeHud(game: GameState, tick: number): Hud {
  return {
    score: game.score,
    week: game.week,
    weekProgress: Math.floor(((game.time % WEEK_SECONDS) / WEEK_SECONDS) * 20) / 20,
    delivered: game.stats.delivered,
    stations: game.stations.length,
    lines: game.lines.length,
    linesAllowed: linesAllowed(game),
    trainsFree: game.resources.trains - game.trains.length,
    trainsTotal: game.resources.trains,
    crossingsFree: crossingsFree(game),
    crossingsTotal: game.resources.crossings,
    carriages: game.resources.carriages,
    offers: game.offers.length,
    combo: game.combo,
    time: Math.floor(game.time),
    tick,
  };
}

const sameHud = (a: Hud | null, b: Hud) => !!a && (Object.keys(b) as (keyof Hud)[]).every((k) => a[k] === b[k]);

export const useDispatcherGame = create<GameStore>()((set, get) => {
  /** Refreshes the HUD snapshot; `force` skips the throttle. */
  const refresh = (force = false) => {
    const { game, hud } = get();
    if (!game) return;
    const t = now();
    if (force || t - lastHudAt > 0.25) {
      lastHudAt = t;
      hudClock++;
    }
    const next = makeHud(game, hudClock);
    if (!sameHud(hud, next)) set({ hud: next });
  };

  const checkAchievements = () => {
    const { game } = get();
    if (!game) return;
    const earned = ACHIEVEMENTS.filter((a) => a.check(game)).map((a) => a.id);
    const added = useDispatcherProfile.getState().unlock(earned);
    if (added.length) {
      set((s) => ({ runAchievements: [...s.runAchievements, ...added] }));
      const names = added.map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name).join(", ");
      get().notify(`Achievement: ${names}`, "good");
    }
  };

  /** Saves the run and shows the end screen. */
  const finish = (kind: Ending["kind"], medal: number, reason?: string) => {
    const { game, ending } = get();
    if (!game || ending) return;
    checkAchievements();
    const summary = summarize(game, medal);
    const profile = useDispatcherProfile.getState().profile;
    const before =
      summary.mode === "daily" && summary.date
        ? profile.daily[summary.date] ?? 0
        : summary.mode === "endless"
          ? profile.bestByMap[summary.mapId] ?? 0
          : Infinity;
    useDispatcherProfile.getState().record(summary);
    set({
      ending: { kind, summary, reason, medal, achievements: get().runAchievements, newBest: summary.score > before },
      paused: true,
      offerOpen: false,
      selection: null,
    });
    refresh(true);
  };

  return {
    game: null,
    speed: 1,
    paused: false,
    menuOpen: false,
    offerOpen: false,
    hud: null,
    selection: null,
    challenge: null,
    ending: null,
    toast: null,
    runAchievements: [],

    start: (config) => {
      accumulator = 0;
      const game = createGame(config);
      const def = getChallenge(config.challengeId);
      set({
        game,
        paused: false,
        menuOpen: false,
        offerOpen: false,
        selection: null,
        ending: null,
        toast: null,
        runAchievements: [],
        hud: null,
        challenge: def ? evaluateChallenge(def, game) : null,
      });
      refresh(true);
    },

    startEndless: (mapId, seed = randomSeed()) => get().start({ mapId, seed, mode: "endless" }),

    startChallenge: (id) => {
      const def = getChallenge(id);
      if (!def) return;
      get().start({ mapId: def.mapId, seed: def.seed, mode: "challenge", challengeId: id, rules: def.rules, start: def.start });
    },

    startDaily: (date) => get().start(dailyConfig(date)),

    restart: () => {
      const { game, ending } = get();
      if (!game) return;
      // Leaving a game early still counts toward lifetime statistics.
      if (!ending && game.time >= 15) useDispatcherProfile.getState().record(summarize(game));
      const { config } = game;
      if (config.mode === "endless") get().startEndless(config.mapId);
      else get().start(config);
    },

    leave: () => {
      const { game, ending } = get();
      if (game && !ending && game.time >= 15) useDispatcherProfile.getState().record(summarize(game));
      set({ game: null, hud: null, ending: null, selection: null, challenge: null, offerOpen: false, menuOpen: false, paused: false });
    },

    advance: (realSeconds) => {
      const { game, paused, menuOpen, offerOpen, ending, speed } = get();
      if (!game || paused || menuOpen || offerOpen || ending) return [];
      accumulator = Math.min(accumulator + Math.min(realSeconds, 0.1) * speed, STEP * 12);
      while (accumulator >= STEP && !game.over) {
        step(game, STEP);
        accumulator -= STEP;
      }
      const events = drainEvents(game);
      if (events.some((e) => e.type === "offer")) set({ offerOpen: true });
      if (events.some((e) => e.type === "station" || e.type === "week")) refresh(true);
      else refresh();
      if (events.some((e) => e.type === "week" || e.type === "deliver")) checkAchievements();

      const def = getChallenge(game.config.challengeId);
      if (def) {
        const status = evaluateChallenge(def, game);
        const old = get().challenge;
        if (!old || old.state !== status.state || old.goals.some((g, i) => g.current !== status.goals[i].current)) set({ challenge: status });
        if (status.state === "won") finish("won", status.medal);
        else if (status.state === "lost") finish("lost", 0, status.reason);
      } else if (game.over) finish("over", 0, "A station overflowed.");
      return events;
    },

    setSpeed: (speed) => set({ speed, paused: false }),
    setPaused: (paused) => set({ paused }),
    setMenuOpen: (menuOpen) => set({ menuOpen }),

    edit: <R extends EditResult>(change: (game: GameState) => R): R => {
      const { game, ending } = get();
      if (!game || ending) return { ok: false, reason: "The game is over." } as R;
      const result = change(game);
      if (!result.ok && result.reason) get().notify(result.reason, "warn");
      // Edits can delete what is selected.
      const sel = get().selection;
      if (sel?.kind === "line" && !game.lines.some((l) => l.id === sel.id)) set({ selection: null });
      refresh(true);
      if (result.ok) checkAchievements();
      return result;
    },

    select: (selection) => set({ selection }),

    chooseUpgrade: (id) => {
      const { game } = get();
      if (!game || !applyUpgrade(game, id)) return;
      set({ offerOpen: game.offers.length > 0 });
      refresh(true);
    },

    setOfferOpen: (open) => {
      const { game } = get();
      set({ offerOpen: open && !!game?.offers.length });
    },

    notify: (text, tone = "info") => set({ toast: { id: ++toastId, text, tone } }),
  };
});
