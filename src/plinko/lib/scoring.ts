import {
  BASE_VALUE,
  BALLS,
  COMBO_STEP,
  HIGH_MULTIPLIER,
  LUCKY_BONUS,
  LUCKY_CHANCE,
  MAX_COMBO,
  PERFECT_BONUS,
} from "./config";
import type { BallTypeId, BoardLayout, LandingResult } from "../types/plinko";

export function slotFromX(layout: BoardLayout, x: number): number {
  const slot = Math.floor(x / layout.slotWidth);
  return Math.min(layout.slotCount - 1, Math.max(0, slot));
}

export const isHigh = (multiplier: number) => multiplier >= HIGH_MULTIPLIER;

/** A high landing raises the combo by one. Anything else drops it back to 1. */
export function nextCombo(previous: number, multiplier: number): number {
  return isHigh(multiplier) ? Math.min(MAX_COMBO, previous + 1) : 1;
}

/** Combo 1 is no bonus. Each level after adds a quarter. */
export const comboFactor = (combo: number) => 1 + COMBO_STEP * (combo - 1);

/**
 * A ball that dropped into the slot beside a high one, near the divider between them.
 * `x` is where the ball crossed the landing line.
 */
export function isNearMiss(layout: BoardLayout, x: number, slot: number): boolean {
  const here = layout.multipliers[slot];
  if (isHigh(here)) return false;
  const margin = layout.ballRadius * 1.1;
  const left = slot > 0 && isHigh(layout.multipliers[slot - 1]) && x - slot * layout.slotWidth < margin;
  const right =
    slot < layout.slotCount - 1 &&
    isHigh(layout.multipliers[slot + 1]) &&
    (slot + 1) * layout.slotWidth - x < margin;
  return left || right;
}

interface LandingInput {
  layout: BoardLayout;
  x: number;
  ball: BallTypeId;
  /** The combo before this ball. */
  combo: number;
  /** A number from 0 to 1, for the Lucky ball. */
  roll: number;
}

export function scoreLanding({ layout, x, ball, combo, roll }: LandingInput): LandingResult {
  const slot = slotFromX(layout, x);
  const multiplier = layout.multipliers[slot];
  const info = BALLS[ball];
  const newCombo = nextCombo(combo, multiplier);
  // The combo bonus applies to the ball that earns it, so the first high landing already pays 1.25x.
  const factor = comboFactor(newCombo);
  const slotPoints = Math.round(BASE_VALUE * multiplier * info.scoreFactor * factor);
  const perfect = multiplier === Math.max(...layout.multipliers);
  const perfectBonus = perfect ? PERFECT_BONUS : 0;
  const lucky = info.lucky && roll < LUCKY_CHANCE;
  const luckyBonus = lucky ? LUCKY_BONUS : 0;
  return {
    slot,
    multiplier,
    slotPoints,
    combo: newCombo,
    comboFactor: factor,
    perfect,
    perfectBonus,
    lucky,
    luckyBonus,
    points: slotPoints + perfectBonus + luckyBonus,
    nearMiss: isNearMiss(layout, x, slot),
  };
}
