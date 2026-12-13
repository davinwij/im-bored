import type { ModifierId } from "../../types/card";
import type { ModifierEffect } from "./effectRegistry";

const card = (id: string) => ({ kind: "card" as const, id });

/**
 * Card modifier effects. Double, Chaos, Wild, Void, Echo and Mirror change the
 * scoring itself, so the pipeline handles them; their entries here are empty.
 */
export const MODIFIER_EFFECTS: Record<ModifierId, ModifierEffect> = {
  double: {},
  echo: {},
  wild: {},
  mirror: {},
  void: {},
  chaos: {},
  ember: {
    scored: (s, { card: c }) => s.add("modifier", card(c.id), "Ember", { mult: 3 }),
  },
  tide: {
    scored: (s, { card: c }, info) => {
      const waves = info.played.filter((p) => p.suit === "wave").length;
      if (waves) s.add("modifier", card(c.id), `Tide ×${waves}`, { mult: 2 * waves });
    },
  },
  bloom: {
    // The growth itself is recorded by the pipeline.
    scored: () => {},
  },
  gloom: {
    scored: (s, { card: c, isLast }) => isLast && s.add("modifier", card(c.id), "Gloom", { factor: 1.5 }),
  },
  anchor: {
    held: (s, c) => s.add("modifier", card(c.id), "Anchor", { mult: 3 }),
  },
  lantern: {
    held: (s, c) => s.add("modifier", card(c.id), "Lantern", { points: 15 }),
  },
  thorn: {
    scored: (s, { card: c }) => s.add("modifier", card(c.id), "Thorn", { points: 30, coins: -1 }),
  },
  prism: {
    scored: (s, { card: c }, info) => s.add("modifier", card(c.id), `Prism ×${info.suits.size}`, { mult: info.suits.size }),
  },
  ritual: {
    scored: (s, { card: c }, info) => info.played.length === 5 && s.add("modifier", card(c.id), "Ritual", { mult: 6 }),
  },
  keystone: {
    scored: (s, { card: c, inCombo }) => inCombo && s.add("modifier", card(c.id), "Keystone", { factor: 1.5 }),
  },
  phantom: { triggers: 1 },
  spark: {},
  resonance: {
    scored: (s, { card: c }, info) => {
      const same = info.played.filter((p) => p.id !== c.id && p.rank === c.rank).length;
      if (same) s.add("modifier", card(c.id), `Resonance ×${same}`, { points: 8 * same });
    },
  },
  omen: {
    scored: (s, { card: c }, _info, rng) => {
      if (rng.chance(0.25)) s.add("modifier", card(c.id), "Omen", { factor: 2 });
    },
  },
  rune: {
    scored: (s, { card: c }, info) => {
      const runes = info.played.filter((p) => p.modifier === "rune").length;
      s.add("modifier", card(c.id), `Rune ×${runes}`, { mult: 2 * runes });
    },
  },
};
