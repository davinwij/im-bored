"use client";

import { useEffect } from "react";
import { useDispatcherGame } from "../store/gameStore";

/** Pauses the game when the tab is hidden. The player resumes it themselves. */
export function useAutoPause() {
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && useDispatcherGame.getState().game) useDispatcherGame.getState().setPaused(true);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
}
