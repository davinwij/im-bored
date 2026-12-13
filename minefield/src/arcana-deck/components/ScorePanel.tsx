"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect } from "react";
import { formatScore } from "../lib/format";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";

/** A number that counts up to its new value. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const shown = useMotionValue(value);
  const text = useTransform(shown, (v) => formatScore(Math.round(v)));
  useEffect(() => {
    const controls = animate(shown, value, { duration: 0.7, ease: "easeOut" });
    return () => controls.stop();
  }, [shown, value]);
  return <motion.span className={className}>{text}</motion.span>;
}

/** The encounter's score against its target. It catches up once a hand finishes scoring. */
export function ScorePanel({ compact = false }: { compact?: boolean }) {
  const encounter = useArcanaRun((s) => s.run?.encounter);
  const stage = useArcanaGame((s) => s.stage);
  if (!encounter) return null;
  const score = stage ? stage.scoreBefore : encounter.score;
  const share = Math.min(1, score / encounter.target);

  return (
    <div className={compact ? "min-w-0 flex-1" : ""}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-muted">Score</span>
        <span className="text-xs font-semibold text-muted">
          Target <span className="ad-title text-sm text-ink">{formatScore(encounter.target)}</span>
        </span>
      </div>
      <CountUp value={score} className={`ad-title block font-bold text-accent ${compact ? "text-2xl" : "text-4xl"}`} />
      <div className="ad-progress mt-1" role="progressbar" aria-valuemin={0} aria-valuemax={encounter.target} aria-valuenow={score} aria-label="Score toward the target">
        <motion.div initial={false} animate={{ width: `${share * 100}%` }} transition={{ duration: 0.7 }} />
      </div>
    </div>
  );
}
