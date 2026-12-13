"use client";

import { useEffect } from "react";
import { useBjGame } from "../store/gameStore";

/** The dealer's pause between moves, in milliseconds. */
const DEALER_PAUSE_MS = 520;

/**
 * Keeps a round moving: waits for cards to land before accepting input, and
 * plays the dealer's turn one card at a time.
 */
export function useBlackjack() {
  const busy = useBjGame((s) => s.busy);
  const wait = useBjGame((s) => s.wait);
  const moveId = useBjGame((s) => s.moveId);
  const phase = useBjGame((s) => s.phase);
  const round = useBjGame((s) => s.round);

  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => useBjGame.getState().landed(), wait);
    return () => clearTimeout(timer);
  }, [busy, wait, moveId]);

  useEffect(() => {
    if (phase !== "dealer" || busy) return;
    const timer = setTimeout(() => useBjGame.getState().dealerMove(), DEALER_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [phase, busy, round]);
}
