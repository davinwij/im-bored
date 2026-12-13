import { RANKS, SUITS, type Card, type Rules, type Shoe } from "../types/blackjack";
import { shuffle } from "./shuffle";

/** Identifies a physical card: the same deck, rank and suit. */
export const cardKey = (card: Card) => `${card.deck}-${card.rank}-${card.suit}`;

/** One ordered 52-card deck. */
export function createDeck(deck = 0, generation = 0): Card[] {
  return SUITS.flatMap((suit) =>
    RANKS.map((rank) => ({ id: `${generation}:${deck}-${rank}-${suit}`, rank, suit, deck })),
  );
}

/**
 * A shuffled shoe of several decks. Cards in `exclude` are left out: they are
 * still on the table when the shoe runs out in the middle of a round.
 */
export function createShoe(
  decks: number,
  generation: number,
  random: () => number = Math.random,
  exclude: readonly Card[] = [],
): Shoe {
  const onTable = new Set(exclude.map(cardKey));
  const cards = Array.from({ length: decks }, (_, deck) => createDeck(deck, generation))
    .flat()
    .filter((card) => !onTable.has(cardKey(card)));
  return { cards: shuffle(cards, random), generation, size: decks * 52 };
}

/** An empty shoe, so the first round shuffles a new one. */
export const EMPTY_SHOE: Shoe = { cards: [], generation: 0, size: 0 };

export function needsShuffle(shoe: Shoe, rules: Rules): boolean {
  return shoe.cards.length === 0 || shoe.cards.length < shoe.size * rules.reshuffleAt;
}
