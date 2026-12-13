"use client";

import { motion } from "framer-motion";
import { labelRound } from "../lib/statistics";
import { formatNet } from "../lib/statistics";
import type { HandResult } from "../types/blackjack";

function headline(results: readonly HandResult[]): string {
  const label = labelRound(results);
  if (label === "blackjack") return "Blackjack!";
  if (label === "win") return results.some((r) => r.outcome === "dealer-bust") ? "Dealer busts" : "You win";
  if (label === "push") return "Push";
  if (label === "bust") return results.length > 1 ? "Busted" : "Bust";
  if (results.every((r) => r.outcome === "surrender")) return "Surrendered";
  return "Dealer wins";
}

/** The round's result, over the middle of the table. */
export function ResultBanner({ results }: { results: readonly HandResult[] }) {
  const net = results.reduce((total, r) => total + r.net, 0);

  return (
    <motion.div
      className="bj-result"
      data-tone={net > 0 ? "good" : undefined}
      role="status"
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 320, damping: 22, delay: 0.25 }}
    >
      <strong>{headline(results)}</strong>
      <span className="text-sm tabular-nums opacity-85">
        {net === 0 ? "Your bet comes back" : `${formatNet(net)} credits`}
      </span>
    </motion.div>
  );
}
