/** The Daily Network: the same seeded map for everyone on a given date. */
import type { GameConfig, MapId } from "../types";
import { hashString } from "./random";

export const DAILY_MAPS: MapId[] = ["small-town", "coastal-city", "industrial-city", "metropolis", "megacity"];

/** Local date as YYYY-MM-DD. */
export function todayKey(now = new Date()): string {
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${m}-${d}`;
}

export function dailyConfig(date: string): GameConfig {
  const seed = hashString(`train-dispatcher:${date}`);
  return { mapId: DAILY_MAPS[seed % DAILY_MAPS.length], seed, mode: "daily", date };
}
