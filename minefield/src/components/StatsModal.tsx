"use client";

import { DIFFICULTIES, DIFFICULTY_ORDER } from "@/game/difficulty";
import { formatClock, formatDuration } from "@/game/format";
import { useGame } from "@/store/game";
import { useStats, winRate } from "@/store/stats";
import { Button } from "./Button";
import { Modal } from "./Modal";
import { StarRating } from "./StarRating";

export function StatsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const stats = useStats();
  // The game is paused while this is open, so its time so far is all banked.
  const currentGameMs = useGame((s) => (s.status === "paused" ? s.bankedMs : 0));

  const figures = [
    ["Games played", stats.played],
    ["Won", stats.won],
    ["Lost", stats.lost],
    ["Win rate", `${winRate(stats)}%`],
    ["Win streak", stats.streak],
    ["Time played", formatDuration(stats.playTimeMs + currentGameMs)],
  ] as const;

  return (
    <Modal open={open} onClose={onClose} labelledBy="stats-title">
      <h2 id="stats-title" className="font-display text-2xl font-extrabold">
        Statistics
      </h2>

      <dl className="mt-4 grid grid-cols-3 gap-2">
        {figures.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse rounded-2xl bg-surface-2 px-2 py-3 text-center">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="font-display text-xl font-extrabold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mt-6 font-display text-lg font-bold">Best times</h3>
      <ul className="mt-1 divide-y divide-line">
        {DIFFICULTY_ORDER.map((id) => {
          const best = stats.bestTimes[id];
          const stars = stats.bestStars[id];
          return (
            <li key={id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="font-semibold">{DIFFICULTIES[id].name}</span>
              <span className="flex items-center gap-3">
                {stars && <StarRating value={stars} size={14} />}
                <span className={best === undefined ? "text-muted" : "font-display text-base font-bold tabular-nums"}>
                  {best === undefined ? "No win yet" : formatClock(best)}
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      <Button variant="primary" data-autofocus className="mt-5 h-11 w-full" onClick={onClose}>
        Done
      </Button>
    </Modal>
  );
}
