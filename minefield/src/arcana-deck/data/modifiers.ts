import type { ModifierId } from "../types/card";
import type { Rarity } from "../types/relic";

export interface ModifierDef {
  id: ModifierId;
  name: string;
  description: string;
  rarity: Rarity;
}

const m = (id: ModifierId, name: string, rarity: Rarity, description: string): ModifierDef => ({ id, name, rarity, description });

/** Card modifiers. Their effects live in engine/effects/cardModifiers.ts. */
export const MODIFIERS: Record<ModifierId, ModifierDef> = {
  double: m("double", "Double", "uncommon", "Its value counts twice."),
  echo: m("echo", "Echo", "rare", "After it scores, the card played before it scores again."),
  wild: m("wild", "Wild", "uncommon", "Counts as every suit."),
  mirror: m("mirror", "Mirror", "rare", "Copies the modifier of the card played before it, or after it if it goes first."),
  void: m("void", "Void", "uncommon", "Ignored when finding the combination, but still scores as part of it."),
  chaos: m("chaos", "Chaos", "common", "Its value is a random number from 1 to 20 each time it scores."),
  ember: m("ember", "Ember", "common", "+3 Mult when it scores."),
  tide: m("tide", "Tide", "uncommon", "+2 Mult for every Wave card in the hand you play."),
  bloom: m("bloom", "Bloom", "rare", "Grows 2 value for the rest of the run every time it scores."),
  gloom: m("gloom", "Gloom", "uncommon", "×1.5 Mult when it is the last card played."),
  anchor: m("anchor", "Anchor", "common", "+3 Mult while it stays in your hand."),
  lantern: m("lantern", "Lantern", "common", "+15 points while it stays in your hand."),
  thorn: m("thorn", "Thorn", "common", "+30 points when it scores, but costs 1 coin."),
  prism: m("prism", "Prism", "uncommon", "+1 Mult for every different suit played with it."),
  ritual: m("ritual", "Ritual", "uncommon", "+6 Mult when you play five cards."),
  keystone: m("keystone", "Keystone", "rare", "×1.5 Mult when it is part of the combination."),
  phantom: m("phantom", "Phantom", "rare", "Scores twice."),
  spark: m("spark", "Spark", "common", "+1 coin when you discard it."),
  resonance: m("resonance", "Resonance", "common", "+8 points for every other played card of the same rank."),
  omen: m("omen", "Omen", "uncommon", "1 in 4 chance of ×2 Mult when it scores."),
  rune: m("rune", "Rune", "uncommon", "+2 Mult for every Rune card played, itself included."),
};

export type UpgradeOffer = "polished" | "foil" | "golden" | "holographic" | "corrupted" | "ancient";

export interface UpgradeDef {
  id: UpgradeOffer;
  name: string;
  description: string;
}

/** Card upgrades. Polished stacks as the card's level; the rest share one slot. */
export const UPGRADES: Record<UpgradeOffer, UpgradeDef> = {
  polished: { id: "polished", name: "Polished", description: "+5 value. Stacks up to five times." },
  foil: { id: "foil", name: "Foil", description: "×1.2 score when it scores." },
  golden: { id: "golden", name: "Golden", description: "+1 coin when it scores." },
  holographic: { id: "holographic", name: "Holographic", description: "+1 Mult when it scores." },
  corrupted: { id: "corrupted", name: "Corrupted", description: "×1.5 score when it scores, but 1 in 5 chance it shatters after the hand." },
  ancient: { id: "ancient", name: "Ancient", description: "+10 points for every other Ancient card played with it." },
};
