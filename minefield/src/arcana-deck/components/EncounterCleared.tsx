"use client";

import { motion } from "framer-motion";
import { Coins } from "lucide-react";
import { formatScore } from "../lib/format";
import { useArcanaRun } from "../store/runStore";

/** Shown when an encounter's target is reached: the coins earned, then on. */
export function EncounterCleared() {
  const run = useArcanaRun((s) => s.run);
  const next = useArcanaRun((s) => s.continueClear);
  if (!run?.clear || !run.encounter) return null;
  const { clear, encounter } = run;
  const rows: [string, number][] = [
    [encounter.kind === "boss" ? "Boss defeated" : "Encounter cleared", clear.base],
    [`${encounter.handsLeft} hand${encounter.handsLeft === 1 ? "" : "s"} left`, clear.handsLeft],
    ["Double the target", clear.overkill],
    ["Relics", clear.relics],
    ["Omen", clear.omen],
  ];

  return (
    <motion.div className="fixed inset-0 z-40 grid place-items-center bg-black/60 p-5 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ad-cleared-title"
        className="ad-panel w-full max-w-xs p-6 text-center"
        initial={{ y: 30, scale: 0.9 }}
        animate={{ y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
      >
        <h2 id="ad-cleared-title" className="ad-title text-2xl font-bold text-accent">
          {encounter.kind === "boss" ? "Boss defeated" : "Cleared"}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {formatScore(encounter.score)} of {formatScore(encounter.target)}
        </p>
        <ul className="mt-4 flex flex-col gap-1.5 text-sm">
          {rows
            .filter(([, coins]) => coins > 0)
            .map(([label, coins], i) => (
              <motion.li key={label} className="flex justify-between" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.12 }}>
                <span className="text-muted">{label}</span>
                <span className="font-bold text-ink">+{coins}</span>
              </motion.li>
            ))}
        </ul>
        <p className="mt-3 flex items-center justify-center gap-1.5 border-t border-line pt-3 font-bold text-accent">
          <Coins className="size-4" /> +{clear.total} coins
        </p>
        <button type="button" className="ad-menu-button mt-5" data-primary="true" autoFocus onClick={next}>
          Continue
        </button>
      </motion.div>
    </motion.div>
  );
}
