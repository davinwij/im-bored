"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useScoringView, skipScoring } from "../hooks/useScoring";
import { formatFactor, formatScore } from "../lib/format";
import type { ScoreEvent } from "../types/scoring";
import { CardFace, describeCard } from "./PlayingCard";
import { CombinationDisplay } from "./CombinationDisplay";

/** The text of a scoring step, such as +12, +3 Mult or ×1.5. */
export function eventText(event: ScoreEvent): { text: string; kind: string } {
  if (event.factor !== undefined) return { text: formatFactor(event.factor), kind: "factor" };
  if (event.mult) return { text: `${event.mult > 0 ? "+" : ""}${event.mult} Mult`, kind: "mult" };
  if (event.coins) return { text: `${event.coins > 0 ? "+" : ""}${event.coins} coin${Math.abs(event.coins) === 1 ? "" : "s"}`, kind: "coins" };
  if (event.points) return { text: `+${formatScore(event.points)}`, kind: "points" };
  return { text: event.label, kind: "note" };
}

/** A label that floats up over whatever caused a scoring step. */
export function FloatLabel({ event, step }: { event: ScoreEvent; step: number }) {
  const { text, kind } = eventText(event);
  return (
    <motion.span
      key={step}
      className="ad-float"
      data-kind={kind}
      initial={{ opacity: 0, y: 8, scale: 0.7 }}
      animate={{ opacity: 1, y: -4, scale: 1 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.18 }}
    >
      {text}
    </motion.span>
  );
}

/** The middle of the table: played cards being scored, and the combination. */
export function PlayArea() {
  const view = useScoringView();
  const members = new Set(view?.stage.result.members ?? []);

  return (
    <div
      className="ad-stage flex-1"
      onClick={skipScoring}
      title={view ? "Tap to skip to the total" : undefined}
    >
      <div className="ad-played" aria-label="Played cards">
        <AnimatePresence>
          {view?.stage.cards.map((card) => {
            const active = view.event?.source.kind === "card" && view.event.source.id === card.id;
            return (
              <motion.div
                key={card.id}
                layoutId={card.id}
                className="ad-table-card relative"
                data-member={members.has(card.id)}
                data-active={active}
                animate={{ y: active ? -10 : 0, scale: active ? 1.06 : 1 }}
                exit={{ opacity: 0, y: -50, scale: 0.8, transition: { duration: 0.35 } }}
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                aria-label={describeCard(card)}
              >
                <AnimatePresence>{active && view.event && <FloatLabel event={view.event} step={view.step} />}</AnimatePresence>
                <CardFace card={card} />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <CombinationDisplay />
    </div>
  );
}
