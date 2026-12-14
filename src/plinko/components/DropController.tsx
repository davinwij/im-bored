"use client";

import { ArrowDown } from "lucide-react";
import { useEffect } from "react";
import { useGame } from "../store/gameStore";

const STEP = 8;

/** The DROP button, and the keyboard: arrows aim, space or enter drops. */
export function DropController({ onDrop, active }: { onDrop: () => void; active: boolean }) {
  const status = useGame((s) => s.status);
  const remaining = useGame((s) => s.ballsRemaining);
  const canDrop = status === "playing" && (remaining === null || remaining > 0);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || document.querySelector('[role="dialog"]')) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select")) return;
      const game = useGame.getState();
      const step = event.shiftKey ? STEP * 3 : STEP;
      if (event.key === "ArrowLeft") game.setAim(game.selectedDropPosition - step);
      else if (event.key === "ArrowRight") game.setAim(game.selectedDropPosition + step);
      else if (event.key === "Home") game.setAim(0);
      else if (event.key === "End") game.setAim(game.layout.width);
      else if ((event.key === " " || event.key === "Enter") && !target.closest("button, a")) onDrop();
      else return;
      event.preventDefault();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active, onDrop]);

  return (
    <button type="button" className="pl-drop" disabled={!canDrop} onClick={onDrop} aria-keyshortcuts="Space">
      <ArrowDown className="size-6" strokeWidth={3} aria-hidden="true" />
      DROP
    </button>
  );
}
