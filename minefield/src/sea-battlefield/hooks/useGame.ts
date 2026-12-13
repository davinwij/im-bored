"use client";

import { useEffect, useState } from "react";
import { elapsedMs, useSeaGame } from "../store/gameStore";
import { playSound } from "./useSound";

/** How long a missile takes to reach its square. */
export const FLIGHT_MS = 520;
/** How long a result stays on screen before the turn passes. */
const HOLD_MS = 800;
const HOLD_SUNK_MS = 1500;
/** The AI's pause before it fires. */
const AIM_MS = 650;

/** Fires at an enemy square, if it's your turn. */
export function launch(index: number) {
  if (useSeaGame.getState().fire(index)) playSound("launch");
}

function resolveShot() {
  const shot = useSeaGame.getState().land();
  if (!shot) return;
  if (shot.result === "miss") playSound("impact", "splash");
  else playSound("impact", shot.result === "sunk" ? "destroyed" : "hit");
  if (useSeaGame.getState().status === "won") setTimeout(() => playSound("victory"), 800);
}

/**
 * Keeps a battle moving: lands each missile, passes the turn, lets the AI fire,
 * and pauses when the player switches tabs or leaves the game.
 */
export function useGame() {
  const status = useSeaGame((s) => s.status);
  const turn = useSeaGame((s) => s.turn);
  const target = useSeaGame((s) => s.target);
  const spent = useSeaGame((s) => s.spent);

  useEffect(() => {
    if (status !== "playing") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (target !== null) {
      timer = setTimeout(resolveShot, FLIGHT_MS);
    } else if (spent) {
      const sunk = useSeaGame.getState().log.at(-1)?.sunk;
      timer = setTimeout(() => useSeaGame.getState().passTurn(), sunk ? HOLD_SUNK_MS : HOLD_MS);
    } else if (turn === "ai") {
      timer = setTimeout(() => {
        if (useSeaGame.getState().enemyFire()) playSound("launch");
      }, AIM_MS);
    }
    return () => clearTimeout(timer);
  }, [status, turn, target, spent]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) useSeaGame.getState().pause();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      useSeaGame.getState().pause();
    };
  }, []);
}

/** The match time, updated a few times a second while the clock runs. */
export function useMatchClock(): number {
  const bankedMs = useSeaGame((s) => s.bankedMs);
  const runningSince = useSeaGame((s) => s.runningSince);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (runningSince === null) return;
    const timer = setInterval(() => setTick((n) => n + 1), 250);
    return () => clearInterval(timer);
  }, [runningSince]);

  return elapsedMs({ bankedMs, runningSince });
}
