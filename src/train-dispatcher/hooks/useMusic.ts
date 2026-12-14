"use client";

/** Quiet ambient pads and a slow bell line, made with the Web Audio API. */
import { useEffect } from "react";
import { audioContext, tone } from "../../lib/sound";
import { useDispatcherSettings } from "../store/settingsStore";

const CHORDS = [
  [196, 247, 294],
  [175, 220, 262],
  [165, 208, 247],
  [175, 220, 294],
];
const BELLS = [587, 659, 784, 880, 988];
const BEAT_MS = 750;

export function useMusic(active: boolean) {
  const musicOn = useDispatcherSettings((s) => s.musicOn);

  useEffect(() => {
    if (!active || !musicOn) return;
    let beat = 0;
    const id = setInterval(() => {
      // Browsers only allow sound after a tap or key press.
      if (document.hidden || !navigator.userActivation?.hasBeenActive) return;
      const ctx = audioContext();
      if (!ctx) return;
      if (beat % 8 === 0) {
        const chord = CHORDS[(beat / 8) % CHORDS.length];
        chord.forEach((f) => tone(ctx, { from: f, length: 5.5, volume: 0.012, wave: "sine" }));
      }
      if (beat % 4 === 2 && Math.random() < 0.55) {
        tone(ctx, { from: BELLS[Math.floor(Math.random() * BELLS.length)], length: 1.4, volume: 0.014, wave: "sine" });
      }
      beat++;
    }, BEAT_MS);
    return () => clearInterval(id);
  }, [active, musicOn]);
}
