"use client";

import { describeHand, handValue, isBlackjack, isBust } from "../lib/handEvaluator";
import { useBjGame } from "../store/gameStore";
import { PlayingCard } from "./PlayingCard";

function dealerStatus(phase: string, cards: ReturnType<typeof useBjGame.getState>["round"]): string {
  if (!cards || phase === "betting") return "";
  const { total } = handValue(cards.dealer);
  if (cards.holeHidden) return phase === "dealer" ? "Dealer turns the hidden card…" : "";
  if (cards.phase !== "done") return "Dealer draws to 16…";
  if (isBlackjack(cards.dealer)) return "Dealer has blackjack";
  if (total > 21) return "Dealer busts";
  // With every hand bust or surrendered, the dealer doesn't play.
  const played = cards.hands.some((hand) => !hand.surrendered && !isBust(hand.cards));
  return played ? `Dealer stands on ${total}` : `Dealer has ${total}`;
}

export function DealerArea() {
  const round = useBjGame((s) => s.round);
  const phase = useBjGame((s) => s.phase);
  const delays = useBjGame((s) => s.delays);
  const roundId = useBjGame((s) => s.roundId);
  const cards = round?.dealer ?? [];
  const hidden = round?.holeHidden ?? true;
  // Only the face-up card counts while the second one is hidden.
  const shown = hidden ? cards.slice(0, 1) : cards;
  const label = shown.length ? describeHand(shown, { natural: !hidden }) : "";
  const total = handValue(shown).total;

  return (
    <div className="bj-zone" aria-label="Dealer">
      <div className="bj-cards" data-dealer="" key={roundId}>
        {cards.map((card, i) => (
          <PlayingCard key={card.id} card={card} from="dealer" faceDown={i === 1 && hidden} delay={delays[card.id] ?? 0} />
        ))}
      </div>
      <div className="flex items-center gap-2">
        {label && (
          <span className="bj-score" data-tone={total > 21 ? "bad" : label === "Blackjack" ? "good" : undefined}>
            {label}
            {hidden && cards.length > 1 && <span className="opacity-60">+ ?</span>}
          </span>
        )}
      </div>
      <p className="bj-status" role="status">
        {dealerStatus(phase, round)}
      </p>
    </div>
  );
}
