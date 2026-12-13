"use client";

import { motion } from "framer-motion";
import { ChevronsUp, RotateCcw } from "lucide-react";
import { DIFFICULTIES, nextDifficulty, type Difficulty } from "@/game/difficulty";
import { formatClock } from "@/game/format";
import type { Stars } from "@/game/rating";
import { useGame } from "@/store/game";
import { useStats } from "@/store/stats";
import { Button } from "./Button";
import { Confetti } from "./Confetti";
import { chooseDifficulty } from "./DifficultyPicker";
import { Modal } from "./Modal";
import { StarRating } from "./StarRating";
import { useEndScreen } from "./useEndScreen";

function howToDoBetter(level: Difficulty, stars: Stars): string {
  if (stars === 3) return "Fast and flawless.";
  if (stars === 2) {
    return `For 3 stars, finish within ${formatClock(level.excellentSeconds * 1000)} without a wrong flag.`;
  }
  return `For 2 stars, finish within ${formatClock(level.targetSeconds * 1000)}.`;
}

export function VictoryModal() {
  const { open, close } = useEndScreen("won", 1100);
  const outcome = useGame((s) => s.outcome);
  const difficulty = useGame((s) => s.difficulty);
  const isReplay = useGame((s) => s.isReplay);
  const bestMs = useStats((s) => s.bestTimes[difficulty]);
  const level = DIFFICULTIES[difficulty];
  const next = nextDifficulty(difficulty);

  return (
    <Modal open={open} onClose={close} labelledBy="victory-title" decoration={<Confetti />}>
      {outcome?.stars && (
        <div className="flex flex-col items-center pt-4 text-center">
          <StarRating value={outcome.stars} size={54} animated />
          <h2 id="victory-title" className="mt-4 font-display text-3xl font-extrabold">
            Field cleared
          </h2>
          <p className="text-muted">{level.name} difficulty</p>
          <p className="mt-4 font-display text-6xl leading-none font-extrabold tabular-nums">
            {formatClock(outcome.timeMs)}
          </p>

          {outcome.isNewBest ? (
            <motion.p
              initial={{ scale: 0, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.8, type: "spring", stiffness: 380, damping: 14 }}
              className="mt-3 rounded-full bg-accent px-4 py-1 text-sm font-bold text-accent-ink"
            >
              New best time
            </motion.p>
          ) : (
            <p className="mt-3 text-sm font-medium">
              {isReplay
                ? "Replayed boards don't set records."
                : bestMs !== undefined && `Your best is ${formatClock(bestMs)}`}
            </p>
          )}

          <p className="mt-3 text-sm text-balance text-muted">{howToDoBetter(level, outcome.stars)}</p>

          <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row">
            <Button variant="primary" data-autofocus className="h-11 sm:flex-1" onClick={() => useGame.getState().newGame()}>
              <RotateCcw className="size-4" />
              Play again
            </Button>
            {next && (
              <Button className="h-11 sm:flex-1" onClick={() => chooseDifficulty(next)}>
                <ChevronsUp className="size-4" />
                Next difficulty
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
