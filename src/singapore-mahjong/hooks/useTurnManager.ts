"use client";

/** Paces the AI, and turns what happens into sounds and announcements. */
import { useEffect, useRef, useState } from "react";
import { HUMAN, useMahjongGame } from "../store/gameStore";
import { useMahjongSettings, type AiSpeed } from "../store/settingsStore";
import type { GameEvent } from "../types/mahjong";
import { playSound } from "./useSound";

/** How long an AI appears to think, in milliseconds. */
export const THINK_MS: Record<AiSpeed, number> = { slow: 1100, normal: 600, fast: 220 };

export function useTurnManager(paused: boolean) {
  const view = useMahjongGame((s) => s.view);
  const waiting = useMahjongGame((s) => s.waiting);
  const speed = useMahjongSettings((s) => s.aiSpeed);

  useEffect(() => {
    if (paused || waiting === null) return;
    const quick = waiting === HUMAN || view?.phase === "claim";
    const delay = quick ? THINK_MS[speed] * 0.6 : THINK_MS[speed];
    const id = setTimeout(() => useMahjongGame.getState().step(), delay);
    return () => clearTimeout(id);
    // `view` changes after every move, which restarts the wait.
  }, [view, waiting, speed, paused]);
}

const CALLS = { chow: "Chow!", pong: "Pong!", kong: "Kong!", win: "Hu!" } as const;

export function useAnnouncements() {
  const events = useMahjongGame((s) => s.view?.events);
  const [call, setCall] = useState<(GameEvent & { text: string }) | null>(null);
  const seen = useRef(0);
  const mounted = useRef(false);

  useEffect(() => {
    if (!events) return;
    const last = events.at(-1)?.id ?? 0;
    // A new round starts counting again.
    if (last < seen.current) seen.current = 0;
    const fresh = events.filter((e) => e.id > seen.current);
    seen.current = last;
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    for (const event of fresh) {
      if (event.type === "win") {
        playSound(event.seat === HUMAN ? "celebrate" : "lose");
        playSound("win");
      } else playSound(event.type);
      if (event.type in CALLS) setCall({ ...event, text: CALLS[event.type as keyof typeof CALLS] });
    }
  }, [events]);

  useEffect(() => {
    if (!call) return;
    const id = setTimeout(() => setCall(null), 1100);
    return () => clearTimeout(id);
  }, [call]);

  return call;
}
