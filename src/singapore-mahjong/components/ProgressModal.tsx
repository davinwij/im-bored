"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { ALL_LEVELS, LEVELS } from "../data/levels";
import { UNLOCKS, highestDefeated, isUnlocked, winRate } from "../engine/progression";
import { useMahjongProfile } from "../store/profileStore";

export function ProgressModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { stats, reset } = useMahjongProfile();
  const [confirming, setConfirming] = useState(false);
  const best = highestDefeated(stats);
  const rows: [string, string | number][] = [
    ["Matches played", stats.matches],
    ["Wins", stats.wins],
    ["Losses", stats.losses],
    ["Draws", stats.draws],
    ["Win rate", `${Math.round(winRate(stats) * 100)}%`],
    ["Total Tai", stats.totalTai],
    ["Highest Tai in a round", stats.highestTai],
    ["Current winning streak", stats.streak],
    ["Best winning streak", stats.bestStreak],
    ["Highest AI level defeated", best ? LEVELS[best].name : "None yet"],
    ["Tournaments won", `${stats.tournamentWins} of ${stats.tournaments}`],
  ];
  return (
    <Modal open={open} onClose={onClose} labelledBy="mj-progress-title">
      <div className="mj-dialog">
        <h2 id="mj-progress-title">Progress</h2>
        <ol className="mj-levels">
          {ALL_LEVELS.map((level) => {
            const unlock = UNLOCKS[level - 1];
            const open = isUnlocked(level, stats);
            return (
              <li key={level} data-locked={!open || undefined}>
                <strong>
                  {level}. {LEVELS[level].name}
                </strong>
                <span>
                  {open
                    ? `Unlocked. Won ${stats.winsByLevel[level]} of ${stats.playedByLevel[level]}.`
                    : `${unlock.text} (${Math.min(unlock.have(stats), unlock.need)}/${unlock.need})`}
                </span>
              </li>
            );
          })}
        </ol>
        <dl className="mj-stats">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {stats.recentTournaments.length > 0 && (
          <>
            <h3>Recent tournaments</h3>
            <ul>
              {stats.recentTournaments.map((t, i) => (
                <li key={i}>
                  {LEVELS[t.level].name}: place {t.rank}, {t.score} points
                </li>
              ))}
            </ul>
          </>
        )}
        <Button
          onClick={() => {
            if (confirming) reset();
            setConfirming(!confirming);
          }}
        >
          {confirming ? "Tap again to erase everything" : "Reset progress"}
        </Button>
      </div>
    </Modal>
  );
}
