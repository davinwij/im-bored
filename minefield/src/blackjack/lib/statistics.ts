import type { HandResult } from "../types/blackjack";

export const STARTING_BALANCE = 10_000;
export const DAILY_BONUS = 1_000;

/** The result of a whole round, for the history strip. */
export type RoundLabel = "blackjack" | "win" | "push" | "lose" | "bust";

export interface HistoryEntry {
  label: RoundLabel;
  net: number;
}

export interface Statistics {
  rounds: number;
  wins: number;
  losses: number;
  pushes: number;
  blackjacks: number;
  /** Hands, not rounds: a split round can bust twice. */
  busts: number;
  /** The best net gain in one round. */
  biggestWin: number;
  wagered: number;
  /** Credits gained in winning rounds and lost in losing ones. */
  creditsWon: number;
  creditsLost: number;
  currentStreak: number;
  longestStreak: number;
  highestBalance: number;
}

export const EMPTY_STATISTICS: Statistics = {
  rounds: 0,
  wins: 0,
  losses: 0,
  pushes: 0,
  blackjacks: 0,
  busts: 0,
  biggestWin: 0,
  wagered: 0,
  creditsWon: 0,
  creditsLost: 0,
  currentStreak: 0,
  longestStreak: 0,
  highestBalance: STARTING_BALANCE,
};

export function labelRound(results: readonly HandResult[]): RoundLabel {
  const net = results.reduce((sum, r) => sum + r.net, 0);
  if (results.some((r) => r.outcome === "blackjack")) return "blackjack";
  if (net > 0) return "win";
  if (net === 0) return "push";
  return results.every((r) => r.outcome === "bust") ? "bust" : "lose";
}

/** Adds a settled round. A round counts as won when it gained credits overall. */
export function withRound(stats: Statistics, results: readonly HandResult[], balanceAfter: number): Statistics {
  const net = results.reduce((sum, r) => sum + r.net, 0);
  const won = net > 0;
  const currentStreak = won ? stats.currentStreak + 1 : 0;
  return {
    rounds: stats.rounds + 1,
    wins: stats.wins + (won ? 1 : 0),
    losses: stats.losses + (net < 0 ? 1 : 0),
    pushes: stats.pushes + (net === 0 ? 1 : 0),
    blackjacks: stats.blackjacks + results.filter((r) => r.outcome === "blackjack").length,
    busts: stats.busts + results.filter((r) => r.outcome === "bust").length,
    biggestWin: Math.max(stats.biggestWin, net),
    wagered: stats.wagered + results.reduce((sum, r) => sum + r.bet, 0),
    creditsWon: stats.creditsWon + Math.max(0, net),
    creditsLost: stats.creditsLost + Math.max(0, -net),
    currentStreak,
    longestStreak: Math.max(stats.longestStreak, currentStreak),
    highestBalance: Math.max(stats.highestBalance, balanceAfter),
  };
}

export const winRate = (stats: Statistics) => (stats.rounds === 0 ? 0 : (stats.wins / stats.rounds) * 100);

/** Keeps only whole, non-negative numbers from storage. */
export function readStatistics(saved: unknown): Statistics {
  const data = (saved ?? {}) as Record<string, unknown>;
  const result = { ...EMPTY_STATISTICS };
  for (const key of Object.keys(EMPTY_STATISTICS) as (keyof Statistics)[]) {
    const value = data[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) result[key] = Math.floor(value);
  }
  return result;
}

/** The local calendar day, for the daily bonus. */
export function today(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export const formatCredits = (credits: number) => credits.toLocaleString("en-US");

export const formatNet = (net: number) => (net > 0 ? `+${formatCredits(net)}` : net < 0 ? `−${formatCredits(-net)}` : "±0");
