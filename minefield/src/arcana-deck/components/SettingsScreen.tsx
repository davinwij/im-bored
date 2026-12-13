"use client";

import { useState } from "react";
import { Modal } from "@/components/Modal";
import { useCollection } from "../store/collectionStore";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaSettings, type Speed } from "../store/settingsStore";

const SPEEDS: { id: Speed; label: string }[] = [
  { id: "normal", label: "Normal" },
  { id: "fast", label: "Fast" },
  { id: "instant", label: "Instant" },
];

export function SettingsScreen() {
  const modal = useArcanaGame((s) => s.modal);
  const setModal = useArcanaGame((s) => s.setModal);
  const settings = useArcanaSettings();
  const resetProgress = useCollection((s) => s.reset);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <Modal open={modal === "settings"} onClose={() => setModal(null)} labelledBy="ad-settings-title">
      <h2 id="ad-settings-title" className="ad-title text-xl font-bold text-accent">
        Settings
      </h2>
      <div className="mt-4 flex flex-col gap-4">
        <label className="flex items-center justify-between gap-3">
          <span className="font-semibold">Sound</span>
          <input type="checkbox" className="size-5 accent-[var(--accent)]" checked={settings.soundOn} onChange={settings.toggleSound} data-autofocus />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="flex justify-between font-semibold">
            Volume <span className="text-muted">{Math.round(settings.volume * 100)}%</span>
          </span>
          <input type="range" min={0} max={1} step={0.05} value={settings.volume} disabled={!settings.soundOn} onChange={(e) => settings.setVolume(Number(e.target.value))} className="accent-[var(--accent)]" />
        </label>
        <div>
          <p className="font-semibold">Scoring animation</p>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Scoring animation speed">
            {SPEEDS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={settings.speed === s.id}
                onClick={() => settings.setSpeed(s.id)}
                className={`cursor-pointer rounded-lg border py-1.5 text-sm font-semibold ${settings.speed === s.id ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface-2"}`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="border-t border-line pt-4">
          {confirmReset ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm">Statistics, achievements and unlocks are deleted. This can&apos;t be undone.</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="ad-menu-button" onClick={() => setConfirmReset(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="ad-menu-button border-[var(--crimson)]!"
                  onClick={() => {
                    resetProgress();
                    setConfirmReset(false);
                  }}
                >
                  Delete progress
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="text-sm font-semibold text-muted underline hover:text-ink" onClick={() => setConfirmReset(true)}>
              Reset progress
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
