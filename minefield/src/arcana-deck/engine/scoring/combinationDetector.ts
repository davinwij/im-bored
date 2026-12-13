import { SUITS, type Card } from "../../types/card";
import type { ComboId, ScoringConfig } from "../../types/scoring";
import { DEFAULT_SCORING } from "../../data/combinations";
import { rankOrder, rankValue } from "../deck/deckFactory";

export interface Detection {
  best: ComboId;
  /** Every combination the hand qualifies for, strongest first. */
  qualifying: ComboId[];
  /** Ids of the cards in the best combination, Void cards included. */
  members: string[];
}

export interface DetectOptions {
  /** False under The Silence: Wild and Void stop working. */
  modifiers?: boolean;
  config?: ScoringConfig;
}

/** True if these five rank positions run in a row. The Ace can be low (A 2 3 4 5) or high. */
export function isRun(orders: number[]): boolean {
  if (orders.length !== 5 || new Set(orders).size !== 5) return false;
  const sorted = [...orders].sort((x, y) => x - y);
  if (sorted[4] - sorted[0] === 4) return true;
  // Ace low: 14 counts as 1.
  const low = sorted.map((n) => (n === 14 ? 1 : n)).sort((x, y) => x - y);
  return low[4] - low[0] === 4;
}

const strength = (id: ComboId, config: ScoringConfig) => config.combos[id].base * config.combos[id].mult;

/**
 * Finds every combination in the played cards. Void cards sit out of the
 * search; Wild cards count as any suit.
 */
export function detectCombinations(played: readonly Card[], options: DetectOptions = {}): Detection {
  const config = options.config ?? DEFAULT_SCORING;
  const active = options.modifiers ?? true;
  const isVoid = (c: Card) => active && c.modifier === "void";
  const isWild = (c: Card) => active && c.modifier === "wild";
  const core = played.filter((c) => !isVoid(c));
  const voids = played.filter(isVoid).map((c) => c.id);

  const found = new Map<ComboId, string[]>();

  // Ranks.
  const byRank = new Map<string, Card[]>();
  for (const card of core) byRank.set(card.rank, [...(byRank.get(card.rank) ?? []), card]);
  const groups = [...byRank.values()];
  const largest = Math.max(0, ...groups.map((g) => g.length));
  const grouped = groups.filter((g) => g.length >= 2).flat().map((c) => c.id);
  if (largest >= 4) found.set("four", groups.find((g) => g.length >= 4)!.slice(0, 4).map((c) => c.id));
  if (largest >= 3) found.set("triple", grouped);
  if (largest >= 2) found.set("pair", grouped);

  // Suits.
  const oneSuit = core.length >= 3 && SUITS.some((suit) => core.every((c) => c.suit === suit || isWild(c)));
  const all = core.map((c) => c.id);
  if (oneSuit) found.set("same-suit", all);
  if (oneSuit && core.length === 5) found.set("element-chain", all);

  // Runs.
  const run = isRun(core.map((c) => rankOrder(c.rank)));
  if (run) found.set("sequence", all);
  if (run && oneSuit) found.set("perfect-five", all);

  // Single: the highest card. Ties go to the higher rank.
  if (core.length > 0) {
    const top = core.reduce((best, c) =>
      rankValue(c.rank) > rankValue(best.rank) || (rankValue(c.rank) === rankValue(best.rank) && rankOrder(c.rank) > rankOrder(best.rank)) ? c : best,
    );
    found.set("single", [top.id]);
  } else {
    found.set("single", []);
  }

  const order = Object.keys(config.combos) as ComboId[];
  const qualifying = [...found.keys()].sort(
    (x, y) => strength(y, config) - strength(x, config) || order.indexOf(y) - order.indexOf(x),
  );
  const best = qualifying[0];
  return { best, qualifying, members: [...found.get(best)!, ...voids] };
}

/** Qualifying combinations that add a bonus under the "bonus" overlap rule. */
export function bonusCombos(detection: Detection, config: ScoringConfig): ComboId[] {
  if (config.overlap === "best") return [];
  const contained = new Set(config.combos[detection.best].contains);
  return detection.qualifying.filter((id) => id !== detection.best && !contained.has(id));
}
