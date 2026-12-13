"use client";

import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { formatClock } from "@/game/format";
import { accuracy, formatAccuracy } from "../lib/gameLogic";
import { useSeaStats } from "../store/statsStore";

export function StatisticsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const stats = useSeaStats();
  const overall = accuracy(stats.hits, stats.shots);

  const records = [
    ["Best accuracy", stats.bestAccuracy === null ? "No win yet" : formatAccuracy(stats.bestAccuracy)],
    ["Fastest victory", stats.fastestWinMs === null ? "No win yet" : formatClock(stats.fastestWinMs)],
  ] as const;
  const totals = [
    ["Games played", stats.played],
    ["Games won", stats.won],
    ["Ships destroyed", stats.shipsDestroyed],
    ["Shots fired", stats.shots],
    ["Hits", stats.hits],
    ["Misses", stats.shots - stats.hits],
  ] as const;

  return (
    <Modal open={open} onClose={onClose} labelledBy="sea-stats-title">
      <h2 id="sea-stats-title" className="font-display text-2xl font-extrabold">
        Statistics
      </h2>

      <div className="mt-4 flex items-center gap-4">
        <div className="meter" style={{ "--value": overall } as React.CSSProperties}>
          <span className="font-display text-2xl font-extrabold tabular-nums">{formatAccuracy(overall)}</span>
          <span className="text-xs text-muted">accuracy</span>
        </div>
        <dl className="grid flex-1 gap-2">
          {records.map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-surface-2 px-3 py-2">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="font-display text-xl font-extrabold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2">
        {totals.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse rounded-2xl bg-surface-2 px-2 py-3 text-center">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="font-display text-xl font-extrabold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <Button variant="primary" data-autofocus className="mt-5 h-11 w-full" onClick={onClose}>
        Done
      </Button>
    </Modal>
  );
}
