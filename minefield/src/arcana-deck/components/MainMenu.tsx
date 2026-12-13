"use client";

import { motion } from "framer-motion";
import { ArrowLeft, BarChart3, CalendarDays, Infinity as InfinityIcon, Library, Lock, Play, Plus, Settings } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Modal } from "@/components/Modal";
import { OMENS } from "../data/encounters";
import { makeCard } from "../engine/deck/deckFactory";
import { dailyOmen } from "../engine/progression/runManager";
import { formatScore, today } from "../lib/format";
import { endlessUnlocked, useCollection } from "../store/collectionStore";
import { useArcanaGame } from "../store/gameStore";
import { canContinue, useArcanaRun } from "../store/runStore";
import { encounterTitle } from "./EncounterPanel";
import { Icon } from "./icons";
import { CardBack, CardFace } from "./PlayingCard";

const ACE = makeCard(0, "A", "flame");

function Fan() {
  return (
    <div className="relative mx-auto h-40 w-56" aria-hidden="true" style={{ ["--card-w" as string]: "5.6rem" }}>
      <motion.div className="absolute top-3 left-2" initial={{ rotate: 0, x: 40 }} animate={{ rotate: -14, x: 0 }} transition={{ delay: 0.15, type: "spring", stiffness: 120 }}>
        <CardBack />
      </motion.div>
      <motion.div className="absolute top-0 left-[4.4rem] z-10" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }}>
        <span className="ad-arcana pointer-events-none" data-rarity="rare" style={{ ["--arcana-w" as string]: "5.6rem", aspectRatio: "5/7" }}>
          <span className="ad-numeral">I</span>
          <Icon name="wand-sparkles" />
          <span className="ad-arcana-name">Magician</span>
        </span>
      </motion.div>
      <motion.div className="absolute top-3 right-2 z-20" initial={{ rotate: 0, x: -40 }} animate={{ rotate: 14, x: 0 }} transition={{ delay: 0.15, type: "spring", stiffness: 120 }}>
        <CardFace card={ACE} />
      </motion.div>
    </div>
  );
}

export function MainMenu() {
  const run = useArcanaRun((s) => s.run);
  const newRun = useArcanaRun((s) => s.newRun);
  const setScreen = useArcanaGame((s) => s.setScreen);
  const setModal = useArcanaGame((s) => s.setModal);
  const meta = useCollection();
  const [pending, setPending] = useState<null | "standard" | "endless" | "daily">(null);
  const date = today();
  const dailyDone = meta.daily[date];
  const resumable = canContinue(run) ? run : null;
  const endless = endlessUnlocked(meta);

  const start = (mode: "standard" | "endless" | "daily") => {
    if (resumable) return setPending(mode);
    newRun(mode);
    setScreen("game");
  };

  return (
    <motion.main className="ad-screen flex min-h-dvh flex-col items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Link href="/" className="absolute top-4 left-4 flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> All games
      </Link>
      <Fan />
      <h1 className="ad-logo mt-4 text-center">Arcana Deck</h1>
      <p className="mt-2 max-w-xs text-center text-sm text-muted">Build a deck of elemental cards, chain combinations, and outscore twelve encounters.</p>

      <nav className="mt-7 flex w-full max-w-xs flex-col gap-2" aria-label="Main menu">
        {resumable && (
          <button type="button" className="ad-menu-button h-auto! flex-col gap-0! py-2.5" data-primary="true" onClick={() => setScreen("game")}>
            <span className="flex items-center gap-2">
              <Play className="size-4" fill="currentColor" /> Continue run
            </span>
            <span className="text-xs font-semibold opacity-75">
              {resumable.phase === "shop" ? "In the shop" : resumable.phase === "reward" ? "Choosing a boss reward" : resumable.encounter ? encounterTitle(resumable.encounter) : ""}
              {resumable.mode === "daily" ? " · Daily" : resumable.mode === "endless" ? " · Endless" : ""}
            </span>
          </button>
        )}
        <button type="button" className="ad-menu-button" data-primary={!resumable} onClick={() => start("standard")}>
          <Plus className="size-4" /> New run
        </button>
        <button
          type="button"
          className="ad-menu-button h-auto! flex-col gap-0! py-2"
          disabled={!!dailyDone}
          onClick={() => start("daily")}
        >
          <span className="flex items-center gap-2">
            <CalendarDays className="size-4" /> Daily Challenge
          </span>
          <span className="text-xs font-semibold text-muted">
            {dailyDone ? `Done today: ${formatScore(dailyDone.score)} points` : `Today's omen: ${OMENS[dailyOmen(date)].name}`}
          </span>
        </button>
        <button type="button" className="ad-menu-button h-auto! flex-col gap-0! py-2" disabled={!endless} onClick={() => start("endless")}>
          <span className="flex items-center gap-2">
            {endless ? <InfinityIcon className="size-4" /> : <Lock className="size-4" />} Endless Mode
          </span>
          {!endless && <span className="text-xs font-semibold text-muted">Win a run to unlock</span>}
        </button>
        <div className="grid grid-cols-3 gap-2">
          <button type="button" className="ad-menu-button h-auto! flex-col gap-1! py-2.5 text-xs" onClick={() => setScreen("collection")}>
            <Library className="size-5" /> Collection
          </button>
          <button type="button" className="ad-menu-button h-auto! flex-col gap-1! py-2.5 text-xs" onClick={() => setScreen("stats")}>
            <BarChart3 className="size-5" /> Statistics
          </button>
          <button type="button" className="ad-menu-button h-auto! flex-col gap-1! py-2.5 text-xs" onClick={() => setModal("settings")}>
            <Settings className="size-5" /> Settings
          </button>
        </div>
      </nav>

      <Modal open={!!pending} onClose={() => setPending(null)} labelledBy="ad-abandon-title">
        <h2 id="ad-abandon-title" className="ad-title text-xl font-bold text-accent">
          Start over?
        </h2>
        <p className="mt-2 text-sm text-muted">Your current run ends and counts as a loss.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" className="ad-menu-button" onClick={() => setPending(null)} data-autofocus>
            Keep it
          </button>
          <button
            type="button"
            className="ad-menu-button"
            data-primary="true"
            onClick={() => {
              if (pending) newRun(pending);
              setPending(null);
              setScreen("game");
            }}
          >
            Start new
          </button>
        </div>
      </Modal>
    </motion.main>
  );
}
