import type { ArcanaInstance, RelicInstance } from "../../types/relic";
import type { Rng } from "../random";
import type { ScoreSheet } from "../scoring/scoreCalculator";
import { arcanaEffect, relicEffect, type CardStep, type HandInfo, type ItemEffect } from "./effectRegistry";

type Entry = { effect: ItemEffect<never>; item: never };

/**
 * Active relic and Arcana effects in the one fixed order they always run in:
 * Arcana by slot, then relics in the order they were found.
 */
export class EffectResolver {
  private readonly entries: Entry[];

  constructor(arcana: readonly ArcanaInstance[], relics: readonly RelicInstance[]) {
    const list: { effect: ItemEffect<never> | undefined; item: unknown }[] = [
      ...arcana.map((item) => ({ effect: arcanaEffect(item.id) as ItemEffect<never> | undefined, item })),
      ...relics.map((item) => ({ effect: relicEffect(item.id) as ItemEffect<never> | undefined, item })),
    ];
    this.entries = list.filter((e): e is Entry => e.effect !== undefined);
  }

  value(value: number, step: CardStep, info: HandInfo): number {
    return this.entries.reduce((v, { effect, item }) => (effect.value ? effect.value(v, step, info, item) : v), value);
  }

  triggers(step: CardStep, info: HandInfo): number {
    return this.entries.reduce((n, { effect, item }) => n + (effect.triggers?.(step, info, item) ?? 0), 0);
  }

  card(sheet: ScoreSheet, step: CardStep, info: HandInfo, rng: Rng) {
    for (const { effect, item } of this.entries) effect.card?.(sheet, step, info, item, rng);
  }

  hand(sheet: ScoreSheet, info: HandInfo, rng: Rng) {
    for (const { effect, item } of this.entries) effect.hand?.(sheet, info, item, rng);
  }
}
