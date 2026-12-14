"use client";

import { Check, Lock } from "lucide-react";
import { Modal } from "@/components/Modal";
import { ACHIEVEMENTS, MODES, MODE_LIST } from "../lib/config";
import { formatScore } from "../lib/format";
import { favoriteMode } from "../lib/progress";
import { usePlinkoProfile } from "../store/profileStore";

export function StatsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = usePlinkoProfile();
  const favorite = favoriteMode(s);

  const cells = [
    ["Games played", formatScore(s.games)],
    ["Balls dropped", formatScore(s.ballsDropped)],
    ["Points earned", formatScore(s.totalPoints)],
    ["Highest score", formatScore(s.highestScore)],
    ["Highest multiplier", `${s.highestMultiplier}x`],
    ["Best single ball", formatScore(s.bestBallScore)],
    ["10x landings", formatScore(s.tenXLandings)],
    ["Favorite mode", favorite ? MODES[favorite].name : "None yet"],
  ];

  return (
    <Modal open={open} onClose={onClose} labelledBy="pl-stats-title">
      <h2 id="pl-stats-title" className="font-display text-3xl font-extrabold">
        Statistics
      </h2>
      <dl className="pl-grid mt-4">
        {cells.map(([label, value]) => (
          <div key={label} className="pl-cell">
            <dd className="pl-cell-value text-lg">{value}</dd>
            <dt className="pl-cell-label">{label}</dt>
          </div>
        ))}
      </dl>

      <h3 className="mt-5 font-bold">Best by mode</h3>
      <ul className="mt-2 grid gap-1 text-sm">
        {MODE_LIST.map((m) => (
          <li key={m.id} className="flex justify-between">
            <span className="text-muted">{m.name}</span>
            <span className="font-semibold tabular-nums">{formatScore(s.bestByMode[m.id])}</span>
          </li>
        ))}
      </ul>

      <h3 className="mt-5 font-bold">
        Achievements <span className="font-normal text-muted">{s.achievements.length}/{ACHIEVEMENTS.length}</span>
      </h3>
      <ul className="mt-2 grid gap-2">
        {ACHIEVEMENTS.map((a) => {
          const done = s.achievements.includes(a.id);
          return (
            <li key={a.id} className="pl-ach" data-done={done}>
              <span className="pl-ach-icon">
                {done ? <Check className="size-4" aria-hidden="true" /> : <Lock className="size-4" aria-hidden="true" />}
              </span>
              <span>
                <b className="block text-sm">{a.name}</b>
                <span className="text-sm text-muted">{a.text}</span>
                <span className="pl-sr">{done ? " Unlocked." : " Locked."}</span>
              </span>
            </li>
          );
        })}
      </ul>

      {s.history.length > 0 && (
        <>
          <h3 className="mt-5 font-bold">Recent games</h3>
          <ul className="mt-2 grid gap-1 text-sm">
            {s.history.slice(0, 5).map((g) => (
              <li key={g.at} className="flex justify-between">
                <span className="text-muted">{MODES[g.mode].name}</span>
                <span className="font-semibold tabular-nums">{formatScore(g.score)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  );
}
