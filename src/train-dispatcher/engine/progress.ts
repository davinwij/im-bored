/** Saved records: pure functions, so the profile store stays thin and testable. */
import type { GameState, MapId, Mode } from "../types";

export interface ChallengeRecord {
  medal: number;
  bestTime: number;
}

export interface Profile {
  games: number;
  deliveries: number;
  bestScore: number;
  longestSurvival: number;
  mostStations: number;
  mostTrains: number;
  bestByMap: Partial<Record<MapId, number>>;
  challenges: Record<string, ChallengeRecord>;
  /** YYYY-MM-DD -> best score that day. */
  daily: Record<string, number>;
  /** Achievement id -> time unlocked (ms since epoch). */
  achievements: Record<string, number>;
}

export interface RunSummary {
  mode: Mode;
  mapId: MapId;
  challengeId?: string;
  date?: string;
  score: number;
  delivered: number;
  /** Sim seconds survived. */
  time: number;
  week: number;
  stations: number;
  trains: number;
  lines: number;
  /** Challenge medal 1-3 when won, else 0. */
  medal: number;
}

export const emptyProfile = (): Profile => ({
  games: 0,
  deliveries: 0,
  bestScore: 0,
  longestSurvival: 0,
  mostStations: 0,
  mostTrains: 0,
  bestByMap: {},
  challenges: {},
  daily: {},
  achievements: {},
});

export function summarize(state: GameState, medal = 0): RunSummary {
  return {
    mode: state.config.mode,
    mapId: state.config.mapId,
    challengeId: state.config.challengeId,
    date: state.config.date,
    score: state.score,
    delivered: state.stats.delivered,
    time: state.time,
    week: state.week,
    stations: state.stats.maxStations,
    trains: state.stats.maxTrains,
    lines: state.stats.maxLines,
    medal,
  };
}

/** Folds a finished run into the profile. */
export function recordRun(profile: Profile, run: RunSummary): Profile {
  const p: Profile = {
    ...profile,
    bestByMap: { ...profile.bestByMap },
    challenges: { ...profile.challenges },
    daily: { ...profile.daily },
  };
  p.games++;
  p.deliveries += run.delivered;
  p.longestSurvival = Math.max(p.longestSurvival, Math.round(run.time));
  p.mostStations = Math.max(p.mostStations, run.stations);
  p.mostTrains = Math.max(p.mostTrains, run.trains);
  if (run.mode !== "challenge") p.bestScore = Math.max(p.bestScore, run.score);
  if (run.mode === "endless") p.bestByMap[run.mapId] = Math.max(p.bestByMap[run.mapId] ?? 0, run.score);
  if (run.mode === "daily" && run.date) p.daily[run.date] = Math.max(p.daily[run.date] ?? 0, run.score);
  if (run.mode === "challenge" && run.challengeId && run.medal > 0) {
    const old = p.challenges[run.challengeId];
    p.challenges[run.challengeId] = {
      medal: Math.max(old?.medal ?? 0, run.medal),
      bestTime: Math.min(old?.bestTime ?? Infinity, Math.round(run.time)),
    };
  }
  return p;
}

/** Adds newly earned achievements; returns the profile and which ids are new. */
export function unlock(profile: Profile, ids: string[], now: number): { profile: Profile; added: string[] } {
  const added = ids.filter((id) => !(id in profile.achievements));
  if (!added.length) return { profile, added };
  const achievements = { ...profile.achievements };
  for (const id of added) achievements[id] = now;
  return { profile: { ...profile, achievements }, added };
}
