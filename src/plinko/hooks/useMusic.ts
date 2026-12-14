"use client";

import { useEffect } from "react";
import { setMusicVolume, startMusic, stopMusic } from "../lib/music";
import { usePlinkoSettings } from "../store/settingsStore";

/** Plays the background music while Plinko is on screen and the setting is on. */
export function useMusic(ready: boolean) {
  const musicOn = usePlinkoSettings((s) => s.musicOn);
  const volume = usePlinkoSettings((s) => s.volume);
  const level = musicOn ? volume * 0.5 : 0;

  useEffect(() => {
    if (!ready) return;
    if (!musicOn || volume <= 0) return stopMusic();
    // Browsers only allow sound after a tap or key press, so start on the first one.
    const begin = () => startMusic(level);
    if (navigator.userActivation?.hasBeenActive) begin();
    document.addEventListener("pointerdown", begin, { once: true });
    document.addEventListener("keydown", begin, { once: true });
    return () => {
      document.removeEventListener("pointerdown", begin);
      document.removeEventListener("keydown", begin);
    };
  }, [ready, musicOn, volume, level]);

  useEffect(() => {
    if (ready) setMusicVolume(level);
  }, [ready, level]);

  // Silence it when leaving the game.
  useEffect(() => stopMusic, []);
}
