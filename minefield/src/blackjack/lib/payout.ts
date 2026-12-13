import type { Card, Hand, Outcome } from "../types/blackjack";
import { handValue, isBlackjack } from "./handEvaluator";

/** How a finished hand did against the dealer's finished hand. */
export function handOutcome(hand: Hand, dealer: readonly Card[]): Outcome {
  if (hand.surrendered) return "surrender";
  const player = handValue(hand.cards).total;
  if (player > 21) return "bust";

  const natural = !hand.split && isBlackjack(hand.cards);
  const dealerNatural = isBlackjack(dealer);
  if (natural) return dealerNatural ? "push" : "blackjack";
  if (dealerNatural) return "lose";

  const dealerTotal = handValue(dealer).total;
  if (dealerTotal > 21) return "dealer-bust";
  if (player > dealerTotal) return "win";
  return player < dealerTotal ? "lose" : "push";
}

/**
 * What the player gets back, stake included. Blackjack pays 3 to 2 and a win
 * 1 to 1. Credits are whole numbers, so half credits are rounded down, as a
 * casino would.
 */
export function payoutFor(outcome: Outcome, bet: number): number {
  switch (outcome) {
    case "blackjack":
      return bet + Math.floor((bet * 3) / 2);
    case "win":
    case "dealer-bust":
      return bet * 2;
    case "push":
      return bet;
    case "surrender":
      return Math.floor(bet / 2);
    default:
      return 0;
  }
}
