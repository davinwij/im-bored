"use client";

import { motion } from "framer-motion";
import { Home, Infinity as InfinityIcon, RotateCcw } from "lucide-react";
import { COMBOS } from "../data/combinations";
import { formatScore } from "../lib/format";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";

/** The end of a run, won or lost. */
export function RunSummary() {
  const run = useArcanaRun((s) => s.run);
  const newRun = useArcanaRun((s) => s.newRun);
  const continueEndless = useArcanaRun((s) => s.continueEndless);
  const setScreen = useArcanaGame((s) => s.setScreen);
  if (!run || (run.phase !== "victory" && run.phase !== "defeat")) return null;
  const won = run.phase === "victory";
  const best = run.stats.bestHand;
  const stats: [string, string][] = [
    ["Encounters cleared", String(run.stats.encountersCleared)],
    ["Furthest", run.encounterIndex >= 12 ? `Endless ${run.encounterIndex + 1}` : `Encounter ${run.encounterIndex + 1} of 12`],
    ["Best hand", best ? `${formatScore(best.total)} · ${COMBOS[best.combo].name}` : "–"],
    ["Total score", formatScore(run.stats.totalScore)],
    ["Hands played", String(run.stats.handsPlayed)],
    ["Coins earned", String(run.stats.coinsEarned)],
    ["Deck", `${run.deck.length} cards`],
    [run.mode === "daily" ? "Daily" : "Seed", run.mode === "daily" ? (run.daily?.date ?? "") : run.seed],
  ];

  return (
    <motion.main className="ad-screen flex min-h-dvh flex-col items-center justify-center text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.h1
        className="ad-logo text-[clamp(2.4rem,9vw,4rem)]!"
        initial={{ scale: 0.6, opacity: 0, letterSpacing: "0.4em" }}
        animate={{ scale: 1, opacity: 1, letterSpacing: "0.06em" }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        style={won ? undefined : { background: "linear-gradient(180deg, #d97b84, #8f2f3a)", backgroundClip: "text" }}
      >
        {won ? "Victory" : "Defeat"}
      </motion.h1>
      <p className="mt-2 text-muted">{won ? "The final boss falls. The deck is yours." : "Out of hands before the target."}</p>
      <dl className="ad-panel mt-6 grid w-full max-w-md grid-cols-2 gap-x-4 gap-y-3 p-5 text-left">
        {stats.map(([label, value], i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.06 }}>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="font-bold text-ink">{value}</dd>
          </motion.div>
        ))}
      </dl>
      <div className="mt-6 flex w-full max-w-md flex-col gap-2">
        {won && run.mode === "standard" && (
          <button type="button" className="ad-menu-button" data-primary="true" onClick={continueEndless}>
            <InfinityIcon className="size-4" /> Keep going in Endless
          </button>
        )}
        {run.mode !== "daily" && (
          <button type="button" className="ad-menu-button" data-primary={!won || run.mode !== "standard"} onClick={() => newRun("standard")}>
            <RotateCcw className="size-4" /> New run
          </button>
        )}
        <button type="button" className="ad-menu-button" onClick={() => setScreen("menu")}>
          <Home className="size-4" /> Main menu
        </button>
      </div>
    </motion.main>
  );
}
