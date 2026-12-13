"use client";

import { motion } from "framer-motion";
import { Bomb, RotateCcw } from "lucide-react";
import { DIFFICULTIES } from "@/game/difficulty";
import { formatClock } from "@/game/format";
import { useGame } from "@/store/game";
import { Button } from "./Button";
import { Modal } from "./Modal";
import { useEndScreen } from "./useEndScreen";

export function GameOverModal() {
  // Long enough to watch the explosion and the other mines surface.
  const { open, close } = useEndScreen("lost", 1700);
  const outcome = useGame((s) => s.outcome);
  const difficulty = useGame((s) => s.difficulty);
  const wrongFlags = useGame((s) => s.cells.filter((c) => c.flagged && !c.mine).length);

  return (
    <Modal open={open} onClose={close} labelledBy="game-over-title">
      {outcome && (
        <div className="flex flex-col items-center pt-4 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1, rotate: [0, -16, 12, -7, 0] }}
            transition={{ scale: { type: "spring", stiffness: 300, damping: 12 }, rotate: { duration: 0.7, delay: 0.15 } }}
            className="grid size-24 place-items-center rounded-full bg-boom text-white shadow-soft"
          >
            <Bomb className="size-12" strokeWidth={2.25} />
          </motion.div>
          <h2 id="game-over-title" className="mt-4 font-display text-3xl font-extrabold">
            You hit a mine
          </h2>
          <p className="text-muted">{DIFFICULTIES[difficulty].name} difficulty</p>
          <p className="mt-4 font-display text-6xl leading-none font-extrabold tabular-nums">
            {formatClock(outcome.timeMs)}
          </p>
          {wrongFlags > 0 && (
            <p className="mt-3 text-sm text-muted">
              {wrongFlags === 1 ? "1 flag was" : `${wrongFlags} flags were`} on a safe tile.
            </p>
          )}
          <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row">
            <Button variant="primary" data-autofocus className="h-11 sm:flex-1" onClick={() => useGame.getState().newGame()}>
              <RotateCcw className="size-4" />
              Retry
            </Button>
            <Button className="h-11 sm:flex-1" onClick={close}>
              View board
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
