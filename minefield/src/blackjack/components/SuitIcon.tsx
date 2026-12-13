import type { Suit } from "../types/blackjack";

/** Suit shapes in a 100 × 100 box. */
export function SuitIcon({ suit, className }: { suit: Suit; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" fill="currentColor">
      {suit === "hearts" && (
        <path d="M50 92C22 70 4 52 4 32 4 16 15 6 29 6c9 0 17 5 21 14C54 11 62 6 71 6c14 0 25 10 25 26 0 20-18 38-46 60Z" />
      )}
      {suit === "diamonds" && <path d="M50 2 88 50 50 98 12 50Z" />}
      {suit === "spades" && (
        <path d="M50 3c19 24 45 37 45 59 0 14-10 23-22 23-8 0-15-4-19-10 1 10 5 17 13 23H33c8-6 12-13 13-23-4 6-11 10-19 10C15 85 5 76 5 62 5 40 31 27 50 3Z" />
      )}
      {suit === "clubs" && (
        <>
          <circle cx="50" cy="28" r="21" />
          <circle cx="25" cy="58" r="21" />
          <circle cx="75" cy="58" r="21" />
          <circle cx="50" cy="52" r="12" />
          <path d="M46 56c0 18-4 30-14 39h36c-10-9-14-21-14-39Z" />
        </>
      )}
    </svg>
  );
}

export const isRed = (suit: Suit) => suit === "hearts" || suit === "diamonds";

export const SUIT_NAMES: Record<Suit, string> = {
  spades: "spades",
  hearts: "hearts",
  diamonds: "diamonds",
  clubs: "clubs",
};
