import type { Card, Rank, Rules, Shoe, Suit } from "../types/blackjack";

let next = 0;

export const card = (rank: Rank, suit: Suit = "spades"): Card => ({ id: `t${next++}`, rank, suit, deck: next });

/** A shoe that deals these ranks in this order, and never reshuffles. */
export function rigged(...ranks: Rank[]): Shoe {
  const cards = ranks.map((rank) => card(rank)).reverse();
  return { cards, generation: 0, size: cards.length };
}

export const RULES: Rules = { decks: 6, surrender: true, reshuffleAt: 0 };

export const hand = (...ranks: Rank[]) => ranks.map((rank) => card(rank));
