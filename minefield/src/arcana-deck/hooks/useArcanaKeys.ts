import { useEffect } from "react";
import { STARTING } from "../data/encounters";
import type { SortMode } from "../engine/progression/runManager";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";
import { playSound } from "./useSound";

const SORT_CYCLE: SortMode[] = ["rank", "suit", "value", "drawn"];
let sortIndex = 0;

/** 1–9 select cards, Enter plays, D discards, S sorts, Esc pauses. */
export function useArcanaKeys(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (document.querySelector('[role="dialog"]')) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select")) return;
      const run = useArcanaRun.getState();
      const game = useArcanaGame.getState();
      const encounter = run.run?.encounter;
      if (!encounter || run.run?.phase !== "encounter") return;
      const key = event.key.toLowerCase();

      if (key === "escape") return game.setModal("pause");
      if (game.stage) return;
      if (/^[1-9]$/.test(key)) {
        const id = encounter.hand[Number(key) - 1];
        if (!id) return;
        const was = game.selected.includes(id);
        if (game.toggle(id, STARTING.maxSelected)) playSound(was ? "deselect" : "select");
      } else if (key === "enter" && !target.closest("button, a, [role='button']")) {
        event.preventDefault();
        run.play();
      } else if (key === "d") run.discard();
      else if (key === "s") {
        run.sort(SORT_CYCLE[sortIndex]);
        sortIndex = (sortIndex + 1) % SORT_CYCLE.length;
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active]);
}
