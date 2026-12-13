"use client";

import { Flame, Trophy } from "lucide-react";
import { DIFFICULTIES } from "@/game/difficulty";
import { formatClock } from "@/game/format";
import { useGame } from "@/store/game";
import { useSettings } from "@/store/settings";
import { useStats } from "@/store/stats";
import { StarRating } from "./StarRating";

export function Footer() {
  const difficulty = useGame((s) => s.difficulty);
  const bestMs = useStats((s) => s.bestTimes[difficulty]);
  const bestStars = useStats((s) => s.bestStars[difficulty]);
  const streak = useStats((s) => s.streak);
  const clickFlags = useSettings((s) => s.clickFlags);

  return (
    <footer className="flex w-full max-w-xl flex-col items-center gap-3 pb-2 text-center text-sm">
      <dl className="flex flex-wrap justify-center gap-x-8 gap-y-2">
        <div className="flex items-center gap-2">
          <Trophy className="size-4 text-star" aria-hidden="true" />
          <dt className="text-muted">Best on {DIFFICULTIES[difficulty].name}</dt>
          <dd className="flex items-center gap-2 font-display font-bold tabular-nums">
            {bestMs === undefined ? "No win yet" : formatClock(bestMs)}
            {bestStars && <StarRating value={bestStars} size={13} />}
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <Flame className="size-4 text-flag" aria-hidden="true" />
          <dt className="text-muted">Win streak</dt>
          <dd className="font-display font-bold tabular-nums">{streak}</dd>
        </div>
      </dl>
      <p className="max-w-md text-balance text-muted">
        <span className="pointer-coarse:hidden">
          {clickFlags ? "Click to flag, right-click to reveal." : "Click to reveal, right-click to flag."} Click a fully flagged number to open the tiles around it.
        </span>
        <span className="hidden pointer-coarse:inline">
          {clickFlags ? "Tap to flag, hold to reveal." : "Tap to reveal, hold to flag."} Tap a fully flagged number to open the tiles around it.
        </span>
      </p>
    </footer>
  );
}
