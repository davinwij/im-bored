"use client";

import { motion } from "framer-motion";
import { Flag, Pause, Play, Plus, RotateCcw, Timer } from "lucide-react";
import { useEffect, useReducer, type ReactNode } from "react";
import { DIFFICULTIES } from "@/game/difficulty";
import { formatClock } from "@/game/format";
import { elapsedMs, useGame } from "@/store/game";
import { useSettings } from "@/store/settings";
import { Button } from "./Button";

/** Re-renders only itself while the game clock runs. */
function Clock() {
  const bankedMs = useGame((s) => s.bankedMs);
  const runningSince = useGame((s) => s.runningSince);
  const [, tick] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (runningSince === null) return;
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [runningSince]);

  return <span role="timer">{formatClock(elapsedMs({ bankedMs, runningSince }))}</span>;
}

function Readout({ label, icon, end, children }: { label: string; icon: ReactNode; end?: boolean; children: ReactNode }) {
  return (
    <div className={`flex flex-col gap-1 ${end ? "items-end" : "items-start"}`}>
      <span className="font-display text-3xl leading-none font-extrabold tabular-nums sm:text-4xl">
        {children}
      </span>
      <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
        {icon}
        {label}
      </span>
    </div>
  );
}

function ControlSwitch() {
  const clickFlags = useSettings((s) => s.clickFlags);
  const setClickFlags = useSettings((s) => s.setClickFlags);

  return (
    <div role="group" aria-label="Controls" className="col-span-3 flex items-center justify-center gap-2 text-xs font-medium text-muted">
      <span className="pointer-coarse:hidden">Click to</span>
      <span className="hidden pointer-coarse:inline">Tap to</span>
      <span className="flex rounded-full border border-line p-0.5">
        {[false, true].map((flags) => (
          <button
            key={String(flags)}
            type="button"
            aria-pressed={clickFlags === flags}
            onClick={() => setClickFlags(flags)}
            className="cursor-pointer rounded-full px-3 py-1 font-semibold transition-colors hover:text-ink aria-pressed:bg-accent aria-pressed:text-accent-ink"
          >
            {flags ? "Flag" : "Reveal"}
          </button>
        ))}
      </span>
    </div>
  );
}

export function InfoPanel() {
  const difficulty = useGame((s) => s.difficulty);
  const flagCount = useGame((s) => s.flagCount);
  const status = useGame((s) => s.status);
  const isReplay = useGame((s) => s.isReplay);
  const { newGame, restart, pause, resume } = useGame.getState();
  const { name, rows, cols, mines } = DIFFICULTIES[difficulty];
  const minesLeft = mines - flagCount;
  const paused = status === "paused";

  return (
    <section
      aria-label="Game status"
      className="grid w-full max-w-xl grid-cols-[1fr_auto_1fr] items-center gap-x-3 gap-y-3 rounded-3xl border border-line bg-surface px-4 py-4 shadow-soft sm:px-5"
    >
      <Readout label="Mines left" icon={<Flag className="size-3.5 text-flag" fill="currentColor" />}>
        <motion.span
          key={minesLeft}
          initial={{ scale: 1.3 }}
          animate={{ scale: 1 }}
          className="inline-block"
          data-testid="mines-left"
        >
          {minesLeft}
        </motion.span>
      </Readout>

      <div className="text-center">
        <p className="font-display text-lg leading-tight font-bold">{name}</p>
        <p className="text-xs text-muted">{isReplay ? "Replay, not ranked" : `${rows} × ${cols} board`}</p>
      </div>

      <Readout end label="Time" icon={<Timer className="size-3.5 text-accent" />}>
        <Clock />
      </Readout>

      {/* Three equal buttons on phones, natural widths from the sm breakpoint up. */}
      <div className="col-span-3 flex justify-center gap-1.5 sm:gap-2">
        <Button onClick={restart} title="Play this board again from the start" className="max-sm:flex-1 max-sm:px-2">
          <RotateCcw className="size-4" />
          Restart
        </Button>
        <Button
          onClick={paused ? resume : pause}
          disabled={status !== "playing" && !paused}
          className="max-sm:flex-1 max-sm:px-2 sm:min-w-28"
        >
          {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
          {paused ? "Resume" : "Pause"}
        </Button>
        <Button variant="primary" onClick={() => newGame()} title="Deal a new board" className="max-sm:flex-1 max-sm:px-2">
          <Plus className="size-4" strokeWidth={3} />
          New game
        </Button>
      </div>

      <ControlSwitch />
    </section>
  );
}
