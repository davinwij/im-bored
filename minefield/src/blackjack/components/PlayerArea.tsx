"use client";

import { AnimatePresence, motion } from "framer-motion";
import { describeHand, handValue } from "../lib/handEvaluator";
import { formatCredits, formatNet } from "../lib/statistics";
import { sum, useBjGame } from "../store/gameStore";
import type { Hand, HandResult, Outcome } from "../types/blackjack";
import { ChipStack, chipsFor } from "./Chip";
import { PlayingCard } from "./PlayingCard";

const OUTCOME_NAMES: Record<Outcome, string> = {
  blackjack: "Blackjack",
  win: "Win",
  "dealer-bust": "Win",
  push: "Push",
  lose: "Lose",
  bust: "Bust",
  surrender: "Surrendered",
};

function HandView({ hand, active, result, delays, label }: {
  hand: Hand;
  active: boolean;
  result?: HandResult;
  delays: Record<string, number>;
  label: string;
}) {
  const { total } = handValue(hand.cards);
  const text = describeHand(hand.cards, { natural: !hand.split });
  const good = text === "Blackjack" || total === 21;

  return (
    <div className="bj-hand" data-active={active} data-result={result?.outcome} aria-label={label}>
      <div className="bj-cards">
        {hand.cards.map((card) => (
          <PlayingCard key={card.id} card={card} delay={delays[card.id] ?? 0} />
        ))}
      </div>
      <span className="bj-score" data-tone={total > 21 ? "bad" : good ? "good" : undefined}>
        {text}
      </span>
      <div className="flex items-center gap-1.5 text-xs" style={{ "--chip-size": "1.6rem" } as React.CSSProperties}>
        <ChipStack chips={chipsFor(hand.bet)} max={4} />
        <span className="font-semibold tabular-nums">
          {formatCredits(hand.bet)}
          {hand.doubled && <span className="opacity-70"> doubled</span>}
        </span>
      </div>
      <AnimatePresence>
        {result && (
          <motion.span
            className="bj-score"
            data-tone={result.net > 0 ? "good" : result.net < 0 ? "bad" : undefined}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            {OUTCOME_NAMES[result.outcome]} {result.net !== 0 && formatNet(result.net)}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Your hands during a round, or the betting spot before one. */
export function PlayerArea() {
  const round = useBjGame((s) => s.round);
  const phase = useBjGame((s) => s.phase);
  const chips = useBjGame((s) => s.chips);
  const results = useBjGame((s) => s.results);
  const delays = useBjGame((s) => s.delays);

  if (!round) {
    const bet = sum(chips);
    return (
      <div className="bj-zone" aria-label="Your bet">
        <div className="bj-spot">
          {chips.length ? <ChipStack chips={chips} /> : <span className="bj-spot-label">Place<br />your bet</span>}
        </div>
        <p className="bj-status">{bet ? `${formatCredits(bet)} credits` : "Pick chips below"}</p>
      </div>
    );
  }

  return (
    <div className="bj-hands" aria-label="Your hands">
      {round.hands.map((hand, i) => (
        <HandView
          key={hand.id}
          hand={hand}
          active={phase === "player" && round.hands.length > 1 && i === round.active}
          result={results?.find((r) => r.handId === hand.id)}
          delays={delays}
          label={round.hands.length > 1 ? `Hand ${i + 1} of ${round.hands.length}` : "Your hand"}
        />
      ))}
    </div>
  );
}
