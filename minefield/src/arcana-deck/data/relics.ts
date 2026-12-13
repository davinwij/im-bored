import type { Rarity } from "../types/relic";

export interface RelicDef {
  id: string;
  name: string;
  rarity: Rarity;
  description: string;
  /** The lucide icon for it. */
  icon: string;
  config: Record<string, number>;
  /** Changes to every encounter: hands, discards and hand size. */
  encounter?: { hands?: number; discards?: number; handSize?: number };
  /** Unlocked by an achievement. */
  locked?: boolean;
}

const r = (def: RelicDef) => def;

/** Relics. Effects live in engine/effects/relicEffects.ts. */
export const RELICS: Record<string, RelicDef> = Object.fromEntries(
  [
    // Common
    r({ id: "golden-ring", name: "Golden Ring", rarity: "common", icon: "torus", description: "×1.2 score on every hand.", config: { factor: 1.2 } }),
    r({ id: "lucky-coin", name: "Lucky Coin", rarity: "common", icon: "coins", description: "1 in 3 chance of +1 coin on every hand.", config: { odds: 3, coins: 1 } }),
    r({ id: "whetstone", name: "Whetstone", rarity: "common", icon: "hammer", description: "+15 points on every hand.", config: { points: 15 } }),
    r({ id: "candle", name: "Candle Stub", rarity: "common", icon: "flame-kindling", description: "+2 Mult on every hand.", config: { mult: 2 } }),
    r({ id: "ember-charm", name: "Ember Charm", rarity: "common", icon: "flame", description: "Flame cards give +4 points.", config: { points: 4 } }),
    r({ id: "tide-shell", name: "Tide Shell", rarity: "common", icon: "shell", description: "Wave cards give +4 points.", config: { points: 4 } }),
    r({ id: "seed-pod", name: "Seed Pod", rarity: "common", icon: "leaf", description: "Nature cards give +4 points.", config: { points: 4 } }),
    r({ id: "raven-feather", name: "Raven Feather", rarity: "common", icon: "feather", description: "Shadow cards give +4 points.", config: { points: 4 } }),
    r({ id: "loaded-die", name: "Loaded Die", rarity: "common", icon: "dice-5", description: "Pairs get +20 points.", config: { points: 20 } }),
    r({ id: "old-map", name: "Old Map", rarity: "common", icon: "map", description: "+2 coins every time you clear an encounter.", config: { coins: 2 } }),
    r({ id: "chalice", name: "Gilded Chalice", rarity: "common", icon: "wine", description: "+2 points for every coin you hold, up to 60.", config: { per: 2, max: 60 } }),
    // Uncommon
    r({ id: "broken-clock", name: "Broken Clock", rarity: "uncommon", icon: "clock", description: "The last card played counts its value twice.", config: { times: 2 } }),
    r({ id: "silver-compass", name: "Silver Compass", rarity: "uncommon", icon: "compass", description: "Sequences and Perfect Fives get +40 points and +3 Mult.", config: { points: 40, mult: 3 } }),
    r({ id: "blood-contract", name: "Blood Contract", rarity: "uncommon", icon: "scroll", description: "×1.5 score, but 1 fewer discard in every encounter.", config: { factor: 1.5 }, encounter: { discards: -1 } }),
    r({ id: "glass-heart", name: "Glass Heart", rarity: "uncommon", icon: "heart-crack", description: "×2 score. Breaks the first time you discard.", config: { factor: 2 } }),
    r({ id: "twin-mask", name: "Twin Mask", rarity: "uncommon", icon: "venetian-mask", description: "Pairs get +4 Mult.", config: { mult: 4 } }),
    r({ id: "hourglass", name: "Hourglass", rarity: "uncommon", icon: "hourglass", description: "+1 hand in every encounter.", config: {}, encounter: { hands: 1 } }),
    r({ id: "satchel", name: "Satchel", rarity: "uncommon", icon: "shopping-bag", description: "+1 hand size.", config: {}, encounter: { handSize: 1 } }),
    r({ id: "quill", name: "Scribe's Quill", rarity: "uncommon", icon: "pen-tool", description: "+1 Mult for every card in the combination.", config: { mult: 1 } }),
    r({ id: "moth-lamp", name: "Moth Lamp", rarity: "uncommon", icon: "lamp", description: "+6 Mult when you play three cards or fewer.", config: { cards: 3, mult: 6 } }),
    r({ id: "tally-stick", name: "Tally Stick", rarity: "uncommon", icon: "tally-5", description: "+2 Mult for every hand already played this encounter.", config: { mult: 2 } }),
    r({ id: "merchant-scale", name: "Merchant's Scale", rarity: "uncommon", icon: "scale", description: "Everything in the shop costs 1 coin less.", config: { discount: 1 } }),
    // Rare
    r({ id: "black-mirror", name: "Black Mirror", rarity: "rare", icon: "circle-dot", description: "The first card played scores twice.", config: { triggers: 1 } }),
    r({ id: "ancient-crown", name: "Ancient Crown", rarity: "rare", icon: "crown", description: "Four of a Kind gets ×2 Mult.", config: { factor: 2 } }),
    r({ id: "prism-lens", name: "Prism Lens", rarity: "rare", icon: "gem", description: "Wild cards give +4 Mult when they score.", config: { mult: 4 } }),
    r({ id: "alchemist-flask", name: "Alchemist's Flask", rarity: "rare", icon: "flask-conical", description: "Cards with a modifier give +10 points when they score.", config: { points: 10 } }),
    r({ id: "storm-bottle", name: "Storm in a Bottle", rarity: "rare", icon: "wind", description: "Same Suit and Element Chain get ×1.5 Mult.", config: { factor: 1.5 } }),
    r({ id: "bone-dice", name: "Bone Dice", rarity: "rare", icon: "dices", description: "Chaos cards roll twice and keep the higher number.", config: {} }),
    r({ id: "thief-glove", name: "Thief's Glove", rarity: "rare", icon: "hand", description: "+1 coin for every played card outside the combination.", config: { coins: 1 } }),
    // Epic
    r({ id: "phoenix-feather", name: "Phoenix Feather", rarity: "epic", icon: "bird", description: "When you would lose an encounter, it burns and gives you one more hand.", config: { hands: 1 }, locked: true }),
    r({ id: "crown-of-ash", name: "Crown of Ash", rarity: "epic", icon: "award", description: "×0.15 more score for every relic you own, itself included.", config: { step: 0.15 } }),
    r({ id: "starforge", name: "Starforge Anvil", rarity: "epic", icon: "anvil", description: "Polished levels give twice the value.", config: { times: 2 }, locked: true }),
    r({ id: "echo-chamber", name: "Echo Chamber", rarity: "epic", icon: "repeat", description: "Echo and Phantom cards trigger one more time.", config: { triggers: 1 } }),
    // Legendary
    r({ id: "heart-of-deck", name: "Heart of the Deck", rarity: "legendary", icon: "heart", description: "×3 score on the first hand of every encounter.", config: { factor: 3 }, locked: true }),
    r({ id: "ouroboros", name: "Ouroboros", rarity: "legendary", icon: "infinity", description: "Every card scores twice, but you have 1 fewer hand.", config: { triggers: 1 }, encounter: { hands: -1 }, locked: true }),
  ].map((def) => [def.id, def]),
);

/** The most relics you can carry. */
export const MAX_RELICS = 8;
