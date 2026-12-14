"use client";

import { Trophy } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { MODES } from "../lib/config";
import { formatScore } from "../lib/format";
import type { Summary } from "../store/gameStore";
import { AnimatedNumber } from "./AnimatedNumber";

interface Props {
  summary: Summary | null;
  open: boolean;
  onAgain: () => void;
  onMenu: () => void;
}

export function GameOverModal({ summary, open, onAgain, onMenu }: Props) {
  const timed = summary?.mode === "timeattack";
  const cells = summary
    ? ([
        ["Highest multiplier", `${summary.highestMultiplier}x`],
        ["Balls dropped", summary.dropped],
        ["Best landing", formatScore(summary.bestLanding)],
        ["Best combo", `x${summary.bestCombo}`],
      ] as const)
    : [];

  return (
    <Modal open={open && summary !== null} onClose={onMenu} labelledBy="pl-over-title">
      {summary && (
        <>
          <p className="pl-label">{MODES[summary.mode].name}</p>
          <h2 id="pl-over-title" className="font-display text-3xl font-extrabold">
            {timed ? "Time's up" : "Game over"}
          </h2>

          <p className="pl-final mt-4" aria-label={`Final score ${formatScore(summary.score)}`}>
            <AnimatedNumber value={summary.score} ms={1100} delay={250} />
          </p>
          <div className="mt-3 min-h-8">
            {summary.isBest ? (
              <span className="pl-badge">
                <Trophy className="size-4" aria-hidden="true" />
                New personal best
              </span>
            ) : (
              <span className="text-sm text-muted">Personal best: {formatScore(summary.previousBest)}</span>
            )}
          </div>

          <dl className="pl-grid mt-4">
            {cells.map(([label, value]) => (
              <div key={label} className="pl-cell">
                <dd className="pl-cell-value">{value}</dd>
                <dt className="pl-cell-label">{label}</dt>
              </div>
            ))}
          </dl>

          <div className="mt-5 grid gap-2">
            <Button variant="primary" className="h-12" onClick={onAgain} data-autofocus>
              Play again
            </Button>
            <Button onClick={onMenu}>Change mode</Button>
            <Link
              href="/"
              className="grid h-10 place-items-center rounded-full text-sm font-semibold text-muted hover:text-ink"
            >
              Back to games
            </Link>
          </div>
        </>
      )}
    </Modal>
  );
}
