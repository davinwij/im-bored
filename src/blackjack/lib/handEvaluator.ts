import type { Card, Rank } from "../types/blackjack";

/** Aces count 1 here; `handValue` decides when one counts 11. */
export function cardValue(rank: Rank): number {
  if (rank === "A") return 1;
  if (rank === "J" || rank === "Q" || rank === "K") return 10;
  return Number(rank);
}

export interface HandValue {
  total: number;
  /** An ace is counting as 11, so one more card can't bust the hand. */
  soft: boolean;
}

export function handValue(cards: readonly Card[]): HandValue {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    total += cardValue(card.rank);
    if (card.rank === "A") aces++;
  }
  // At most one ace can count 11 without going over.
  const soft = aces > 0 && total + 10 <= 21;
  return { total: soft ? total + 10 : total, soft };
}

export const isBust = (cards: readonly Card[]) => handValue(cards).total > 21;

/** An ace and a ten-value card as the first two cards. */
export const isBlackjack = (cards: readonly Card[]) => cards.length === 2 && handValue(cards).total === 21;

/** Two cards of the same value, such as 8 and 8, or king and 10. */
export const isPair = (cards: readonly Card[]) =>
  cards.length === 2 && cardValue(cards[0].rank) === cardValue(cards[1].rank);

/** "Soft 17", "20", "Bust" and so on, for the score badges. */
export function describeHand(cards: readonly Card[], { natural = true } = {}): string {
  if (cards.length === 0) return "";
  if (natural && isBlackjack(cards)) return "Blackjack";
  const { total, soft } = handValue(cards);
  if (total > 21) return `Bust`;
  return soft && total < 21 ? `Soft ${total}` : String(total);
}
