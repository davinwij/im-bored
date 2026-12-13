import type { EventCategory, EventSource, ScoreEvent } from "../../types/scoring";

/** The largest score a hand can report, so runaway Endless builds stay readable. */
export const SCORE_CAP = 1e15;

export interface Change {
  points?: number;
  mult?: number;
  factor?: number;
  coins?: number;
}

/**
 * Collects the hand's score in order: points and Mult add up, factors multiply.
 * Final score = points × Mult × factor.
 */
export class ScoreSheet {
  points = 0;
  mult = 0;
  factor = 1;
  coins = 0;
  readonly events: ScoreEvent[] = [];

  constructor(private readonly noCoins = false) {}

  add(category: EventCategory, source: EventSource, label: string, change: Change) {
    const coins = this.noCoins ? 0 : change.coins;
    if (change.points) this.points += change.points;
    if (change.mult) this.mult += change.mult;
    if (change.factor !== undefined) this.factor *= change.factor;
    if (coins) this.coins += coins;
    this.events.push({
      category,
      source,
      label,
      ...(change.points ? { points: change.points } : {}),
      ...(change.mult ? { mult: change.mult } : {}),
      ...(change.factor !== undefined ? { factor: change.factor } : {}),
      ...(coins ? { coins } : {}),
      totals: { points: this.points, mult: this.mult, factor: this.factor },
    });
  }

  /** A step that changes nothing, such as a card The Judge ignores. */
  note(category: EventCategory, source: EventSource, label: string) {
    this.events.push({ category, source, label, totals: { points: this.points, mult: this.mult, factor: this.factor } });
  }

  total(): number {
    return finalScore(this.points, this.mult, this.factor);
  }
}

export function finalScore(points: number, mult: number, factor: number): number {
  const raw = Math.floor(Math.max(0, points) * Math.max(1, mult) * Math.max(0, factor) + 1e-9);
  return Math.min(SCORE_CAP, raw);
}
