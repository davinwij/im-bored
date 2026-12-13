"use client";

import { ArrowUpDown, Coins, Layers, Menu } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { STARTING } from "../data/encounters";
import type { SortMode } from "../engine/progression/runManager";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";
import { ArcanaBar } from "./ArcanaBar";
import { BossEncounter } from "./BossEncounter";
import { EncounterCleared } from "./EncounterCleared";
import { EncounterPanel, EncounterStrip, encounterTitle } from "./EncounterPanel";
import { PlayArea } from "./PlayArea";
import { PlayerHand } from "./PlayerHand";
import { RelicBar } from "./RelicBar";
import { CountUp } from "./ScorePanel";

const SORTS: { mode: SortMode; label: string }[] = [
  { mode: "rank", label: "Rank" },
  { mode: "suit", label: "Suit" },
  { mode: "value", label: "Value" },
  { mode: "drawn", label: "Drawn" },
];

export function Coin({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 font-bold text-accent" aria-label={`${value} coins`}>
      <Coins className="size-4" aria-hidden="true" />
      <CountUp value={value} />
    </span>
  );
}

function TopBar() {
  const run = useArcanaRun((s) => s.run);
  const stage = useArcanaGame((s) => s.stage);
  const setModal = useArcanaGame((s) => s.setModal);
  if (!run?.encounter) return null;
  const coins = stage ? stage.coinsBefore : run.coins;
  return (
    <header className="flex items-center gap-2">
      <Button iconOnly aria-label="Pause" onClick={() => setModal("pause")}>
        <Menu className="size-5" />
      </Button>
      <div className="min-w-0 flex-1">
        <p className="ad-title truncate text-sm font-bold text-ink sm:text-base">{encounterTitle(run.encounter)}</p>
        <p className="truncate text-[0.7rem] text-muted">
          {run.mode === "daily" ? `Daily Challenge · ${run.daily?.date}` : run.mode === "endless" ? "Endless run" : `Seed ${run.seed}`}
        </p>
      </div>
      <Button iconOnly aria-label={`Deck: ${run.deck.length} cards`} title="Your deck" onClick={() => setModal("deck")}>
        <Layers className="size-5" />
      </Button>
      <Coin value={coins} />
    </header>
  );
}

function ActionBar() {
  const run = useArcanaRun((s) => s.run);
  const play = useArcanaRun((s) => s.play);
  const discard = useArcanaRun((s) => s.discard);
  const sort = useArcanaRun((s) => s.sort);
  const selected = useArcanaGame((s) => s.selected);
  const stage = useArcanaGame((s) => s.stage);
  const [sortIndex, setSortIndex] = useState(0);
  const encounter = run?.encounter;
  if (!encounter) return null;
  const busy = !!stage || run.phase !== "encounter";
  const needed = Math.min(encounter.rules.minCards, encounter.hand.length);

  return (
    <div className="ad-actions">
      <Button
        className="h-12! rounded-2xl! text-base! font-extrabold"
        disabled={busy || selected.length === 0 || encounter.discardsLeft === 0}
        onClick={discard}
        title="Discard (D)"
      >
        Discard <span className="opacity-70">{encounter.discardsLeft}</span>
      </Button>
      <Button
        className="h-12! w-auto! rounded-2xl! px-3!"
        disabled={busy}
        aria-label={`Sort by ${SORTS[sortIndex].label}`}
        title="Sort the hand (S)"
        onClick={() => {
          sort(SORTS[sortIndex].mode);
          setSortIndex((sortIndex + 1) % SORTS.length);
        }}
      >
        <ArrowUpDown className="size-4" />
        <span className="hidden text-xs sm:inline">{SORTS[sortIndex].label}</span>
      </Button>
      <Button
        variant="primary"
        className="h-12! rounded-2xl! text-base! font-extrabold"
        disabled={busy || selected.length < Math.max(1, needed)}
        onClick={play}
        title="Play (Enter)"
      >
        Play {selected.length > 0 ? `${selected.length}/${STARTING.maxSelected}` : ""}
        <span className="opacity-70">· {encounter.handsLeft}</span>
      </Button>
    </div>
  );
}

/** The encounter screen. */
export function GameTable() {
  const run = useArcanaRun((s) => s.run);
  const stage = useArcanaGame((s) => s.stage);
  if (!run?.encounter) return null;
  return (
    <div className="ad-game">
      <TopBar />
      <EncounterStrip />
      <div className="ad-board">
        <EncounterPanel />
        <section className="flex min-h-0 flex-col gap-2">
          <div className="flex items-center gap-2 lg:hidden">
            <ArcanaBar width="2.7rem" />
            <div className="min-w-0 flex-1">
              <RelicBar />
            </div>
          </div>
          <div className="hidden lg:block">
            <RelicBar />
          </div>
          <PlayArea />
        </section>
        <aside className="ad-panel hidden flex-col items-center gap-3 p-4 lg:flex">
          <p className="self-start text-xs font-semibold text-muted">Arcana</p>
          <ArcanaBar width="3.9rem" />
          <p className="mt-auto text-xs text-muted">
            Draw pile {run.encounter.drawPile.length} · Deck {run.deck.length}
          </p>
        </aside>
      </div>
      <PlayerHand />
      <ActionBar />
      <BossEncounter />
      {run.phase === "cleared" && !stage && <EncounterCleared />}
    </div>
  );
}
