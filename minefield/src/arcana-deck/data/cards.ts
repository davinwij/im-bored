import type { Suit } from "../types/card";

export interface SuitInfo {
  name: string;
  /** The element's ink on a card face. */
  color: string;
}

export const SUIT_INFO: Record<Suit, SuitInfo> = {
  flame: { name: "Flame", color: "#c24a3a" },
  wave: { name: "Wave", color: "#2f73a3" },
  nature: { name: "Nature", color: "#3f7d45" },
  shadow: { name: "Shadow", color: "#6a4a98" },
};

export const RANK_NAMES: Record<string, string> = { J: "Jack", Q: "Queen", K: "King", A: "Ace" };

export const cardLabel = (rank: string, suit: Suit) => `${RANK_NAMES[rank] ?? rank} of ${SUIT_INFO[suit].name}`;
