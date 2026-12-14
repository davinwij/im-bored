import type { GameState } from "../types";

export interface AchievementDef {
  id: string;
  name: string;
  text: string;
  /** Checked during play and at the end of a game. */
  check: (state: GameState) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-connection", name: "First Connection", text: "Draw your first line.", check: (s) => s.lines.length > 0 },
  { id: "public-transport", name: "Public Transport", text: "Deliver 100 passengers in one game.", check: (s) => s.stats.delivered >= 100 },
  { id: "city-planner", name: "City Planner", text: "Have 10 stations connected at once.", check: (s) => s.stats.maxConnected >= 10 },
  {
    id: "no-traffic",
    name: "No Traffic",
    text: "Get through 5 weeks without a station turning red.",
    check: (s) => s.week >= 6 && (!s.stats.everBusy || s.stats.firstBusyWeek >= 6),
  },
  { id: "network-master", name: "Network Master", text: "Run 5 lines at once.", check: (s) => s.lines.length >= 5 },
  {
    id: "metropolis-expert",
    name: "Metropolis Expert",
    text: "Reach 20 stations in Endless mode.",
    check: (s) => s.config.mode === "endless" && s.stations.length >= 20,
  },
  { id: "loop-line", name: "Round and Round", text: "Close a line into a loop.", check: (s) => s.lines.some((l) => l.loop) },
  { id: "combo-ten", name: "Rush Hour", text: "Reach a 10-delivery combo.", check: (s) => s.stats.bestCombo >= 10 },
];
