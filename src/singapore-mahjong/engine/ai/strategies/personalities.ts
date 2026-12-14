/** Personalities only tilt the weights. What a level can see and do stays the same. */
import type { Personality, PlayerView } from "../../../types/mahjong";

export interface Style {
  /** Above 1 claims more readily. */
  claim: number;
  risk: number;
  value: number;
}

export function styleOf(personality: Personality, view: PlayerView, scores?: number[]): Style {
  if (personality === "aggressor") return { claim: 1.5, risk: 0.6, value: 1.3 };
  if (personality === "defender") return { claim: 0.6, risk: 1.7, value: 0.9 };
  // The Strategist protects a lead and presses when behind.
  const lead = scores ? scores[view.seat] - Math.max(...scores.filter((_, i) => i !== view.seat)) : 0;
  return { claim: 1, risk: lead > 0 ? 1.35 : 1, value: lead < 0 ? 1.2 : 1 };
}
