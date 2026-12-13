"use client";

import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/Button";
import type { Rank, Suit } from "../types/card";
import { ACHIEVEMENTS } from "../data/achievements";
import { ARCANA } from "../data/arcana";
import { cardLabel } from "../data/cards";
import { COMBOS } from "../data/combinations";
import { RELICS } from "../data/relics";
import { formatScore } from "../lib/format";
import { unlockedContent, useCollection } from "../store/collectionStore";
import { useArcanaGame } from "../store/gameStore";

/** Totals over every run, records, and past Daily results. */
export function StatisticsScreen() {
  const setScreen = useArcanaGame((s) => s.setScreen);
  const meta = useCollection();
  const unlocked = unlockedContent(meta.achievements);
  const lockedArcana = Object.values(ARCANA).filter((a) => a.locked).length;
  const lockedRelics = Object.values(RELICS).filter((r) => r.locked).length;
  const topCards = Object.entries(meta.cardUse).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topCombo = Object.entries(meta.combos).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0];
  const dailies = Object.values(meta.daily).sort((a, b) => b.score - a.score).slice(0, 10);

  const figures: [string, string][] = [
    ["Runs", String(meta.totalRuns)],
    ["Victories", String(meta.victories)],
    ["Best hand", meta.bestHand ? formatScore(meta.bestHand.total) : "–"],
    ["Best run score", formatScore(meta.bestRunScore)],
    ["Furthest encounter", meta.highestEncounter ? String(meta.highestEncounter) : "–"],
    ["Combinations played", formatScore(meta.combosPlayed)],
    ["Coins collected", formatScore(meta.coinsCollected)],
    ["Achievements", `${meta.achievements.length}/${ACHIEVEMENTS.length}`],
    ["Arcana unlocked", `${Object.keys(ARCANA).length - lockedArcana + unlocked.arcana.length}/${Object.keys(ARCANA).length}`],
    ["Relics unlocked", `${Object.keys(RELICS).length - lockedRelics + unlocked.relics.length}/${Object.keys(RELICS).length}`],
  ];

  return (
    <motion.main className="ad-screen" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <header className="flex items-center gap-3">
        <Button iconOnly aria-label="Back to the menu" onClick={() => setScreen("menu")}>
          <ArrowLeft className="size-5" />
        </Button>
        <h1 className="ad-title text-2xl font-bold text-accent">Statistics</h1>
      </header>

      <dl className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {figures.map(([label, value]) => (
          <div key={label} className="ad-panel p-3">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="ad-title text-xl font-bold text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <section className="ad-panel p-4">
          <h2 className="text-sm font-bold text-muted">Most powerful hand</h2>
          <p className="ad-title mt-1 text-2xl font-bold text-accent">{meta.bestHand ? formatScore(meta.bestHand.total) : "–"}</p>
          <p className="text-sm">{meta.bestHand ? COMBOS[meta.bestHand.combo].name : "Play a hand to set one."}</p>
          {topCombo && (
            <p className="mt-3 text-xs text-muted">
              Played most: <b className="text-ink">{COMBOS[topCombo[0] as keyof typeof COMBOS].name}</b>, {topCombo[1]} times
            </p>
          )}
        </section>
        <section className="ad-panel p-4">
          <h2 className="text-sm font-bold text-muted">Most used cards</h2>
          {topCards.length === 0 && <p className="mt-1 text-sm text-muted">None yet.</p>}
          <ol className="mt-1 flex flex-col gap-1 text-sm">
            {topCards.map(([key, count]) => {
              const [rank, suit] = key.split("-") as [Rank, Suit];
              return (
                <li key={key} className="flex justify-between">
                  <span>{cardLabel(rank, suit)}</span>
                  <span className="text-muted">{count}</span>
                </li>
              );
            })}
          </ol>
        </section>
        <section className="ad-panel p-4">
          <h2 className="text-sm font-bold text-muted">Your Daily results</h2>
          {dailies.length === 0 && <p className="mt-1 text-sm text-muted">No Daily Challenge finished yet.</p>}
          <ol className="mt-1 flex flex-col gap-1 text-sm">
            {dailies.map((d, i) => (
              <li key={d.date} className="flex justify-between gap-2">
                <span>
                  <span className="text-muted">{i + 1}.</span> {d.date}
                </span>
                <span>
                  <b>{formatScore(d.score)}</b> <span className="text-xs text-muted">{d.won ? "won" : `enc. ${d.reached}`}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </motion.main>
  );
}
