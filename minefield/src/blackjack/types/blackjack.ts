export const SUITS = ["spades", "hearts", "diamonds", "clubs"] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
export type Rank = (typeof RANKS)[number];

export interface Card {
  /** Unique for the whole session, so no card can be dealt twice or mistaken for another. */
  id: string;
  rank: Rank;
  suit: Suit;
  /** Which of the shoe's decks the card came from. */
  deck: number;
}

/** The cards waiting to be dealt. The next card is the last one. */
export interface Shoe {
  cards: Card[];
  /** Counts up with every reshuffle. */
  generation: number;
  /** How many cards the shoe held when it was shuffled. */
  size: number;
}

export interface Rules {
  decks: number;
  surrender: boolean;
  /** Reshuffle before a round once less than this share of the shoe is left. */
  reshuffleAt: number;
}

export interface Hand {
  id: number;
  cards: Card[];
  bet: number;
  doubled: boolean;
  /** Made by splitting a pair. A two-card 21 then counts as 21, not blackjack. */
  split: boolean;
  /** No more cards for this hand. */
  done: boolean;
  surrendered: boolean;
}

export type Action = "hit" | "stand" | "double" | "split" | "surrender";

export interface Round {
  shoe: Shoe;
  dealer: Card[];
  hands: Hand[];
  /** The hand being played. */
  active: number;
  phase: "player" | "dealer" | "done";
  /** The dealer's second card is face down. */
  holeHidden: boolean;
  rules: Rules;
}

export type Outcome = "blackjack" | "win" | "dealer-bust" | "push" | "lose" | "bust" | "surrender";

export interface HandResult {
  handId: number;
  outcome: Outcome;
  bet: number;
  /** What goes back to the player, stake included. */
  payout: number;
  /** Payout minus stake. */
  net: number;
}
