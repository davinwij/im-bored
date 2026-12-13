"use client";

import type { CSSProperties } from "react";
import type { Card } from "../types/card";
import { cardLabel, SUIT_INFO } from "../data/cards";
import { MODIFIERS, UPGRADES } from "../data/modifiers";
import { MODIFIER_ICONS, SuitGlyph } from "./icons";

/** A one-line description of a card, its modifier and upgrade, for labels and tooltips. */
export function describeCard(card: Card): string {
  const parts = [cardLabel(card.rank, card.suit)];
  if (card.modifier) parts.push(`${MODIFIERS[card.modifier].name}: ${MODIFIERS[card.modifier].description}`);
  if (card.upgrade) parts.push(`${UPGRADES[card.upgrade].name}: ${UPGRADES[card.upgrade].description}`);
  if (card.level) parts.push(`Polished ×${card.level}: +${card.level * 5} value`);
  if (card.bonus) parts.push(`Grown +${card.bonus} value`);
  return parts.join(". ");
}

/** The printed face of a card. Sized by the --card-w of its container. */
export function CardFace({ card, className = "" }: { card: Card; className?: string }) {
  const court = card.rank === "J" || card.rank === "Q" || card.rank === "K";
  const ModIcon = card.modifier ? MODIFIER_ICONS[card.modifier] : null;
  return (
    <div
      className={`ad-card ${card.upgrade ? `ad-up-${card.upgrade}` : ""} ${className}`}
      style={{ "--suit": SUIT_INFO[card.suit].color } as CSSProperties}
    >
      <div className="ad-face">
        <span className="ad-index">
          {card.rank}
          <SuitGlyph suit={card.suit} />
        </span>
        {court ? (
          <div className="ad-court">
            <b>{card.rank}</b>
            <SuitGlyph suit={card.suit} />
          </div>
        ) : card.rank === "A" ? (
          <div className="ad-court ad-ace-ring">
            <SuitGlyph suit={card.suit} className="w-[46cqw]" />
          </div>
        ) : (
          <div className="ad-glyph">
            <SuitGlyph suit={card.suit} />
          </div>
        )}
        <span className="ad-index ad-flip">
          {card.rank}
          <SuitGlyph suit={card.suit} />
        </span>
        {ModIcon && (
          <span className="ad-mod">
            <ModIcon />
          </span>
        )}
        {card.level > 0 && (
          <span className="ad-level">
            {Array.from({ length: card.level }, (_, i) => (
              <i key={i} />
            ))}
          </span>
        )}
        {card.bonus > 0 && <span className="ad-bonus">+{card.bonus}</span>}
      </div>
    </div>
  );
}

export function CardBack({ className = "" }: { className?: string }) {
  return (
    <div className={`ad-card ${className}`}>
      <div className="ad-back" />
    </div>
  );
}
