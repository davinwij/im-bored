"use client";

import { AnimatePresence, motion, Reorder } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Card } from "../types/card";
import { STARTING } from "../data/encounters";
import { cardById } from "../engine/progression/runManager";
import { useFinePointer } from "../hooks/useFinePointer";
import { playSound } from "../hooks/useSound";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";
import { CardFace, describeCard } from "./PlayingCard";

/**
 * The cards in hand. Tap to select up to five; the numbers show the play order.
 * With a mouse, drag a card sideways to rearrange the hand.
 */
export function PlayerHand() {
  const run = useArcanaRun((s) => s.run);
  const reorder = useArcanaRun((s) => s.reorder);
  const selected = useArcanaGame((s) => s.selected);
  const stage = useArcanaGame((s) => s.stage);
  const toggle = useArcanaGame((s) => s.toggle);
  const fine = useFinePointer();
  const dragging = useRef(false);

  const handIds = run?.encounter?.hand;
  // Cards drawn after a play stay hidden until its scoring is over.
  const visible = useMemo(
    () => (handIds ?? []).filter((id) => !stage?.drawn.includes(id)),
    [handIds, stage],
  );
  const [order, setOrder] = useState(visible);
  useEffect(() => setOrder(visible), [visible]);

  const played = useMemo(() => new Set(stage?.cards.map((c) => c.id) ?? []), [stage]);
  if (!run?.encounter) return null;
  const cards = order.map((id) => cardById(run, id)).filter((c): c is Card => !!c);

  const onTap = (id: string) => {
    if (dragging.current || stage) return;
    const wasSelected = selected.includes(id);
    if (toggle(id, STARTING.maxSelected)) playSound(wasSelected ? "deselect" : "select");
    else if (!wasSelected) useArcanaGame.getState().toast(`Up to ${STARTING.maxSelected} cards`, "error");
  };

  return (
    <Reorder.Group
      as="div"
      axis="x"
      values={order}
      onReorder={setOrder}
      className="ad-hand"
      aria-label="Your hand"
      role="group"
    >
      <AnimatePresence custom={played} initial={false}>
        {cards.map((card, i) => {
          const pick = selected.indexOf(card.id);
          return (
            <Reorder.Item
              as="div"
              key={card.id}
              value={card.id}
              layoutId={card.id}
              drag={fine && !stage ? "x" : false}
              dragListener={fine && !stage}
              onDragStart={() => (dragging.current = true)}
              onDragEnd={() => {
                reorder(order);
                setTimeout(() => (dragging.current = false), 50);
              }}
              custom={played}
              initial={{ opacity: 0, y: -60, rotate: 12, scale: 0.85 }}
              animate={{ opacity: 1, y: pick >= 0 ? -16 : 0, rotate: 0, scale: 1, transition: { type: "spring", stiffness: 380, damping: 30, delay: stage ? 0 : i * 0.02 } }}
              exit="exit"
              variants={{
                exit: (playedIds: Set<string>) =>
                  playedIds?.has(card.id) ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 110, rotate: -8, transition: { duration: 0.3 } },
              }}
              whileHover={fine && !stage ? { y: pick >= 0 ? -20 : -6 } : undefined}
              className="ad-hand-card relative"
              data-selected={pick >= 0}
              role="button"
              tabIndex={0}
              aria-pressed={pick >= 0}
              aria-label={describeCard(card)}
              title={fine ? describeCard(card) : undefined}
              onClick={() => onTap(card.id)}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  e.stopPropagation();
                  onTap(card.id);
                }
              }}
              style={{ zIndex: pick >= 0 ? 10 + i : i }}
            >
              {pick >= 0 && <span className="ad-order">{pick + 1}</span>}
              <CardFace card={card} />
            </Reorder.Item>
          );
        })}
      </AnimatePresence>
    </Reorder.Group>
  );
}
