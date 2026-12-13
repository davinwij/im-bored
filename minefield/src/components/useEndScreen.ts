"use client";

import { useEffect, useState } from "react";
import { useGame } from "@/store/game";

/**
 * Opens an end-of-game dialog after the board's own animation has had time to
 * play. Closing it leaves the finished board on screen.
 */
export function useEndScreen(result: "won" | "lost", delayMs: number) {
  const status = useGame((s) => s.status);
  const gameId = useGame((s) => s.gameId);
  const [shownGame, setShownGame] = useState<number | null>(null);

  useEffect(() => {
    if (status !== result) return;
    const timer = setTimeout(() => setShownGame(gameId), delayMs);
    return () => clearTimeout(timer);
  }, [status, gameId, result, delayMs]);

  return {
    open: status === result && shownGame === gameId,
    close: () => setShownGame(null),
  };
}
