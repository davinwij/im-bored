"use client";

import { motion } from "framer-motion";
import { memo, useState } from "react";
import type { Card, Rank } from "../types/blackjack";
import { isRed, SuitIcon } from "./SuitIcon";

/** Where the pips sit, as percentages of the pip area. Pips in the lower half are drawn upside down. */
const PIPS: Partial<Record<Rank, [number, number][]>> = {
  "2": [[50, 0], [50, 100]],
  "3": [[50, 0], [50, 50], [50, 100]],
  "4": [[0, 0], [100, 0], [0, 100], [100, 100]],
  "5": [[0, 0], [100, 0], [50, 50], [0, 100], [100, 100]],
  "6": [[0, 0], [100, 0], [0, 50], [100, 50], [0, 100], [100, 100]],
  "7": [[0, 0], [100, 0], [50, 25], [0, 50], [100, 50], [0, 100], [100, 100]],
  "8": [[0, 0], [100, 0], [50, 25], [0, 50], [100, 50], [50, 75], [0, 100], [100, 100]],
  "9": [[0, 0], [100, 0], [0, 33.3], [100, 33.3], [50, 50], [0, 66.7], [100, 66.7], [0, 100], [100, 100]],
  "10": [[0, 0], [100, 0], [50, 17], [0, 33.3], [100, 33.3], [0, 66.7], [100, 66.7], [50, 83], [0, 100], [100, 100]],
};

const RANK_NAMES: Record<Rank, string> = {
  A: "Ace", J: "Jack", Q: "Queen", K: "King",
  "2": "2", "3": "3", "4": "4", "5": "5", "6": "6", "7": "7", "8": "8", "9": "9", "10": "10",
};

export const cardName = (card: Card) => `${RANK_NAMES[card.rank]} of ${card.suit}`;

export function CardFace({ card }: { card: Card }) {
  const pips = PIPS[card.rank];
  const court = card.rank === "J" || card.rank === "Q" || card.rank === "K";
  const index = (
    <>
      <span>{card.rank}</span>
      <SuitIcon suit={card.suit} />
    </>
  );

  return (
    <div className="bj-face" data-red={isRed(card.suit)}>
      <span className="bj-index">{index}</span>
      <span className="bj-index bj-index-end">{index}</span>
      {pips && (
        <div className="bj-pips">
          {pips.map(([x, y], i) => (
            <span key={i} className="bj-pip" data-flip={y > 50 || undefined} style={{ left: `${x}%`, top: `${y}%` }}>
              <SuitIcon suit={card.suit} />
            </span>
          ))}
        </div>
      )}
      {card.rank === "A" && (
        <span className="bj-ace" data-suit={card.suit}>
          <SuitIcon suit={card.suit} />
        </span>
      )}
      {court && (
        <div className="bj-court">
          <b>{card.rank}</b>
          <SuitIcon suit={card.suit} />
        </div>
      )}
    </div>
  );
}

/** A tiny, steady tilt per card, so a hand looks dealt by a person. */
function tiltOf(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return ((Math.abs(hash) % 7) - 3) * 0.7;
}

interface PlayingCardProps {
  card: Card;
  faceDown?: boolean;
  /** Seconds to wait before sliding in. */
  delay?: number;
  /** Where the card starts, relative to its place: the shoe in the top right corner. */
  from?: "dealer" | "player";
  /** Skip the dealing animation, for decorative cards. */
  still?: boolean;
}

/**
 * A card that slides in from the shoe face down and turns over as it lands.
 * `layoutId` lets a card glide to its new hand when a pair is split.
 */
export const PlayingCard = memo(function PlayingCard({
  card,
  faceDown = false,
  delay = 0,
  from = "player",
  still = false,
}: PlayingCardProps) {
  const [start] = useState(() => {
    if (still || typeof window === "undefined") return null;
    const width = window.innerWidth;
    return {
      x: Math.min(width * 0.4, 460),
      y: from === "dealer" ? -40 : -Math.min(window.innerHeight * 0.32, 300),
    };
  });
  const tilt = tiltOf(card.id);

  return (
    <motion.div
      layoutId={still ? undefined : card.id}
      className="bj-card-slot"
      initial={start ? { x: start.x, y: start.y, rotate: -14, opacity: 0 } : false}
      animate={{ x: 0, y: 0, rotate: tilt, opacity: 1 }}
      transition={{
        default: { type: "spring", stiffness: 240, damping: 26, delay },
        opacity: { duration: 0.12, delay },
        layout: { type: "spring", stiffness: 300, damping: 30 },
      }}
      role="img"
      aria-label={faceDown ? "Face-down card" : cardName(card)}
    >
      <motion.div
        className="bj-card"
        initial={start ? { rotateY: 180 } : false}
        animate={{ rotateY: faceDown ? 180 : 0 }}
        transition={{ duration: 0.38, ease: [0.3, 0.7, 0.4, 1], delay: start ? delay + 0.22 : 0 }}
      >
        <CardFace card={card} />
        <div className="bj-back" />
      </motion.div>
    </motion.div>
  );
});
