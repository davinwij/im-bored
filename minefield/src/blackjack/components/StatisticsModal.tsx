"use client";

import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { formatCredits, winRate } from "../lib/statistics";
import { useBjProfile } from "../store/statisticsStore";

export function StatisticsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useBjProfile();

  const records = [
    ["Highest balance", formatCredits(s.highestBalance)],
    ["Biggest win", formatCredits(s.biggestWin)],
    ["Longest streak", s.longestStreak],
  ] as const;
  const totals = [
    ["Rounds", s.rounds],
    ["Won", s.wins],
    ["Lost", s.losses],
    ["Pushed", s.pushes],
    ["Blackjacks", s.blackjacks],
    ["Hands bust", s.busts],
    ["Win streak", s.currentStreak],
    ["Wagered", formatCredits(s.wagered)],
    ["Credits won", formatCredits(s.creditsWon)],
  ] as const;

  return (
    <Modal open={open} onClose={onClose} labelledBy="bj-stats-title">
      <h2 id="bj-stats-title" className="font-display text-3xl font-semibold italic">
        Statistics
      </h2>

      <div className="mt-4 flex items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="font-display text-5xl font-semibold tabular-nums">{Math.round(winRate(s))}%</p>
          <p className="text-sm text-muted">of rounds won</p>
        </div>
        <p className="text-right text-sm text-muted">
          Credits lost
          <span className="block font-display text-xl font-semibold text-ink tabular-nums">
            {formatCredits(s.creditsLost)}
          </span>
        </p>
      </div>

      <h3 className="mt-4 mb-2 text-sm font-semibold">Personal records</h3>
      <dl className="grid grid-cols-3 gap-2">
        {records.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse rounded-2xl border border-line px-2 py-2.5 text-center">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="font-display text-lg font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <dl className="mt-2 grid grid-cols-3 gap-2">
        {totals.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse rounded-2xl bg-surface-2 px-2 py-2.5 text-center">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="font-display text-lg font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <Button variant="primary" data-autofocus className="mt-5 h-11 w-full" onClick={onClose}>
        Done
      </Button>
    </Modal>
  );
}
