"use client";

/** A slow, quiet pentatonic loop, made with the Web Audio API. */
import { useEffect } from "react";
import { audioContext, tone } from "../../lib/sound";
import { useMahjongSettings } from "../store/settingsStore";

const NOTES = [262, 294, 330, 392, 440, 523];
const BEAT_MS = 620;

export function useMusic(ready: boolean) {
  const musicOn = useMahjongSettings((s) => s.musicOn);

  useEffect(() => {
    if (!ready || !musicOn) return;
    let beat = 0;
    let note = 2;
    const id = setInterval(() => {
      // Browsers only allow sound after a tap or key press.
      if (document.hidden || !navigator.userActivation?.hasBeenActive) return;
      const ctx = audioContext();
      if (!ctx) return;
      if (beat % 8 === 0) tone(ctx, { from: beat % 16 === 0 ? 131 : 98, length: 4.5, volume: 0.022, wave: "sine" });
      if (beat % 2 === 0 || Math.random() < 0.3) {
        // Wander by small steps so it sounds like a tune.
        note = Math.min(NOTES.length - 1, Math.max(0, note + Math.floor(Math.random() * 5) - 2));
        tone(ctx, { from: NOTES[note], length: 1.1, volume: 0.03, wave: "triangle" });
      }
      beat++;
    }, BEAT_MS);
    return () => clearInterval(id);
  }, [ready, musicOn]);
}
