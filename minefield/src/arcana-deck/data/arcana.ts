import type { Rarity } from "../types/relic";

export interface ArcanaDef {
  id: string;
  name: string;
  numeral: string;
  rarity: Rarity;
  /** passive works by itself; invoke is a button, usable once per encounter. */
  kind: "passive" | "invoke";
  /** When it works. */
  condition: string;
  description: string;
  /** The lucide icon drawn on the card. */
  icon: string;
  /** Numbers the effect uses, so balancing never touches the code. */
  config: Record<string, number>;
  /** Unlocked by an achievement. */
  locked?: boolean;
}

const a = (def: ArcanaDef) => def;

/** Arcana cards: three slots per run. Effects live in engine/effects/arcanaEffects.ts. */
export const ARCANA: Record<string, ArcanaDef> = Object.fromEntries(
  [
    a({ id: "fool", name: "The Fool", numeral: "0", rarity: "common", kind: "passive", icon: "footprints", condition: "First hand of each encounter", description: "+40 points.", config: { points: 40 } }),
    a({ id: "magician", name: "The Magician", numeral: "I", rarity: "rare", kind: "passive", icon: "wand-sparkles", condition: "Every hand", description: "The first card played scores twice.", config: { triggers: 1 } }),
    a({ id: "priestess", name: "The High Priestess", numeral: "II", rarity: "uncommon", kind: "passive", icon: "book-open", condition: "Every hand", description: "+2 Mult for every discard you have left.", config: { mult: 2 } }),
    a({ id: "empress", name: "The Empress", numeral: "III", rarity: "common", kind: "passive", icon: "sprout", condition: "Nature cards", description: "Nature cards get +4 value.", config: { value: 4 } }),
    a({ id: "emperor", name: "The Emperor", numeral: "IV", rarity: "uncommon", kind: "passive", icon: "castle", condition: "Triple or Four of a Kind", description: "+4 Mult.", config: { mult: 4 } }),
    a({ id: "hierophant", name: "The Hierophant", numeral: "V", rarity: "common", kind: "passive", icon: "key", condition: "Pair", description: "+30 points.", config: { points: 30 } }),
    a({ id: "lovers", name: "The Lovers", numeral: "VI", rarity: "uncommon", kind: "passive", icon: "heart", condition: "Exactly two suits played", description: "×1.5 Mult.", config: { factor: 1.5 } }),
    a({ id: "chariot", name: "The Chariot", numeral: "VII", rarity: "common", kind: "passive", icon: "swords", condition: "Last hand of an encounter", description: "+6 Mult.", config: { mult: 6 } }),
    a({ id: "strength", name: "Strength", numeral: "VIII", rarity: "uncommon", kind: "passive", icon: "shield", condition: "J, Q and K", description: "Face cards get +6 value.", config: { value: 6 } }),
    a({ id: "hermit", name: "The Hermit", numeral: "IX", rarity: "rare", kind: "invoke", icon: "lamp", condition: "Invoke once per encounter", description: "Gain half your coins, up to 8.", config: { max: 8 } }),
    a({ id: "wheel", name: "Wheel of Fortune", numeral: "X", rarity: "uncommon", kind: "passive", icon: "orbit", condition: "Every hand, 1 in 3 chance", description: "×2 Mult.", config: { odds: 3, factor: 2 } }),
    a({ id: "justice", name: "Justice", numeral: "XI", rarity: "uncommon", kind: "passive", icon: "scale", condition: "Every played card is in the combination", description: "×1.5 Mult.", config: { factor: 1.5 } }),
    a({ id: "hanged", name: "The Hanged Man", numeral: "XII", rarity: "uncommon", kind: "invoke", icon: "rotate-ccw", condition: "Invoke once per encounter", description: "+2 discards this encounter.", config: { discards: 2 } }),
    a({ id: "death", name: "Death", numeral: "XIII", rarity: "rare", kind: "invoke", icon: "skull", condition: "Invoke with one card selected", description: "Destroy that card forever. Death gains +3 Mult on every hand, for good.", config: { mult: 3 } }),
    a({ id: "temperance", name: "Temperance", numeral: "XIV", rarity: "common", kind: "passive", icon: "wine", condition: "Played cards add up to 30 or less", description: "+5 Mult.", config: { limit: 30, mult: 5 } }),
    a({ id: "devil", name: "The Devil", numeral: "XV", rarity: "rare", kind: "passive", icon: "flame-kindling", condition: "Every hand", description: "×2 Mult, but 1 fewer discard in every encounter.", config: { factor: 2, discards: -1 } }),
    a({ id: "tower", name: "The Tower", numeral: "XVI", rarity: "uncommon", kind: "passive", icon: "zap", condition: "Every fourth hand of the run", description: "×3 Mult.", config: { every: 4, factor: 3 } }),
    a({ id: "star", name: "The Star", numeral: "XVII", rarity: "uncommon", kind: "passive", icon: "star", condition: "Wild cards", description: "Wild cards get +5 value and give 2 coins when they score.", config: { value: 5, coins: 2 } }),
    a({ id: "moon", name: "The Moon", numeral: "XVIII", rarity: "uncommon", kind: "passive", icon: "moon", condition: "Wave cards in a Sequence", description: "Each gives +3 Mult.", config: { mult: 3 } }),
    a({ id: "sun", name: "The Sun", numeral: "XIX", rarity: "common", kind: "passive", icon: "sun", condition: "Flame cards", description: "Each gives +2 Mult when it scores.", config: { mult: 2 } }),
    a({ id: "judgement", name: "Judgement", numeral: "XX", rarity: "rare", kind: "invoke", icon: "flag", condition: "Invoke once per encounter", description: "+1 hand this encounter.", config: { hands: 1 }, locked: true }),
    a({ id: "world", name: "The World", numeral: "XXI", rarity: "legendary", kind: "passive", icon: "globe", condition: "All four suits played", description: "×3 Mult.", config: { factor: 3 }, locked: true }),
    a({ id: "abyss", name: "The Abyss", numeral: "XXII", rarity: "uncommon", kind: "passive", icon: "eye", condition: "Shadow cards", description: "Each gives +12 points when it scores.", config: { points: 12 }, locked: true }),
    a({ id: "oracle", name: "The Oracle", numeral: "XXIII", rarity: "rare", kind: "passive", icon: "sparkles", condition: "Always", description: "+1 hand size.", config: { handSize: 1 }, locked: true }),
  ].map((def) => [def.id, def]),
);

/** Arcana slots in a run. */
export const ARCANA_SLOTS = 3;
