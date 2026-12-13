import { RANKS, SUITS, type Card, type Rank, type Suit } from "../../types/card";

/** Number cards count their rank, J Q K count 10, the Ace 11. */
export function rankValue(rank: Rank): number {
  if (rank === "A") return 11;
  if (rank === "J" || rank === "Q" || rank === "K") return 10;
  return Number(rank);
}

/** Position in a sequence: 2 is 2, Ace is 14. */
export function rankOrder(rank: Rank): number {
  return RANKS.indexOf(rank) + 2;
}

export const isFace = (rank: Rank) => rank === "J" || rank === "Q" || rank === "K";

export function makeCard(id: number, rank: Rank, suit: Suit, extra: Partial<Card> = {}): Card {
  return { id: `c${id}`, rank, suit, level: 0, bonus: 0, ...extra };
}

/** The 52-card starting deck. Card ids run from `firstId`. */
export function createStandardDeck(firstId = 1): { cards: Card[]; nextId: number } {
  const cards: Card[] = [];
  let id = firstId;
  for (const suit of SUITS) for (const rank of RANKS) cards.push(makeCard(id++, rank, suit));
  return { cards, nextId: id };
}

/** Throws if two cards share an id. */
export function assertUniqueIds(cards: readonly Card[]) {
  const seen = new Set<string>();
  for (const card of cards) {
    if (seen.has(card.id)) throw new Error(`Duplicate card id ${card.id}`);
    seen.add(card.id);
  }
}
