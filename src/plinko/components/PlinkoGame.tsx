"use client";

import { ArrowLeft, Settings } from "lucide-react";
import { useCallback } from "react";
import { Button } from "@/components/Button";
import { formatScore, formatSeconds } from "../lib/format";
import { playSound } from "../hooks/useSound";
import { useGame } from "../store/gameStore";
import { DropController } from "./DropController";
import { GameHUD } from "./GameHUD";
import { PlinkoBoard } from "./PlinkoBoard";

interface Props {
  /** True while a dialog is open over the game. */
  paused: boolean;
  onMenu: () => void;
  onSettings: () => void;
}

export function PlinkoGame({ paused, onMenu, onSettings }: Props) {
  const seed = useGame((s) => s.seed);
  const mode = useGame((s) => s.mode);
  const status = useGame((s) => s.status);
  const best = useGame((s) => s.bestScore);
  const secondsLeft = useGame((s) => (s.timeLeftMs === null ? null : formatSeconds(s.timeLeftMs)));

  const drop = useCallback(() => {
    if (useGame.getState().drop(performance.now())) playSound("drop");
  }, []);

  return (
    <div className="pl-game">
      <header className="pl-top">
        <div>
          <Button iconOnly aria-label="Back to menu" onClick={onMenu}>
            <ArrowLeft className="size-5" />
          </Button>
        </div>
        <h1 className="pl-top-title">PLINKO</h1>
        <div className="flex items-center justify-end gap-2">
          <p className="pl-best">
            Best
            <b>{formatScore(best)}</b>
          </p>
          <Button iconOnly aria-label="Settings" onClick={onSettings}>
            <Settings className="size-5" />
          </Button>
        </div>
      </header>

      {secondsLeft !== null && (
        <div className="pl-timer" data-low={status === "playing" && secondsLeft <= 10} role="timer" aria-label="Time left">
          <span className="pl-timer-value">{status === "ending" || status === "over" ? "TIME!" : secondsLeft}</span>
          {status === "playing" && <span className="text-sm text-muted">{secondsLeft === 1 ? "second" : "seconds"}</span>}
        </div>
      )}

      <PlinkoBoard key={seed} paused={paused} onDrop={drop} />

      <section className="pl-panel" aria-label={`${mode} game status`}>
        <GameHUD />
        <DropController onDrop={drop} active={!paused} />
      </section>
    </div>
  );
}
