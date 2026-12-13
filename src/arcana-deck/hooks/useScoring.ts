import { useEffect } from "react";
import type { ScoreEvent } from "../types/scoring";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";
import { useArcanaSettings, type Speed } from "../store/settingsStore";
import { playSound } from "./useSound";

/** Milliseconds for the combination banner, each scoring step, and the final total. */
export const TIMING: Record<Speed, { intro: number; step: number; total: number }> = {
  normal: { intro: 700, step: 230, total: 1000 },
  fast: { intro: 320, step: 95, total: 550 },
  instant: { intro: 0, step: 0, total: 300 },
};

function soundFor(event: ScoreEvent, step: number) {
  if (event.source.kind === "relic" || event.source.kind === "arcana") return playSound("relic");
  if (event.factor !== undefined || event.mult) return playSound("mult", step);
  if (event.coins) return playSound("coin");
  if (event.points) playSound("tick", step);
}

/**
 * Steps through a played hand's scoring events on a timer, one at a time,
 * then shows the total and ends the stage. The run was already updated.
 */
export function useScoring() {
  const stage = useArcanaGame((s) => s.stage);
  const step = useArcanaGame((s) => s.step);
  const speed = useArcanaSettings((s) => s.speed);

  useEffect(() => {
    if (!stage) return;
    const { events } = stage.result;
    const timing = TIMING[speed];
    const { setStep, endStage } = useArcanaGame.getState();
    let delay: number;
    let next: () => void;

    if (step === -1) {
      if (step === -1 && timing.intro > 0) playSound("combo");
      delay = timing.intro;
      next = () => setStep(timing.step === 0 ? events.length : 0);
    } else if (step < events.length) {
      if (timing.step > 0) soundFor(events[step], step);
      delay = timing.step;
      next = () => setStep(step + 1);
    } else {
      playSound("total");
      delay = timing.total;
      next = () => {
        endStage();
        const run = useArcanaRun.getState().run;
        if (run?.phase === "cleared") playSound("clear");
        else if (run?.phase === "defeat") playSound("defeat");
        else playSound("draw");
      };
    }
    const timer = setTimeout(next, delay);
    return () => clearTimeout(timer);
  }, [stage, step, speed]);
}

/** Jumps to the total. */
export function skipScoring() {
  const { stage, step, setStep } = useArcanaGame.getState();
  if (stage && step < stage.result.events.length) setStep(stage.result.events.length);
}

/** The event on screen, if any, and the totals so far. */
export function useScoringView() {
  const stage = useArcanaGame((s) => s.stage);
  const step = useArcanaGame((s) => s.step);
  if (!stage) return null;
  const { events } = stage.result;
  const done = step >= events.length;
  const event = step >= 0 && !done ? events[step] : null;
  const totals = done ? { points: stage.result.points, mult: stage.result.mult, factor: stage.result.factor } : (event?.totals ?? (step >= 0 ? events[Math.max(0, step - 1)].totals : events[0]?.totals));
  return { stage, step, event, done, totals };
}
