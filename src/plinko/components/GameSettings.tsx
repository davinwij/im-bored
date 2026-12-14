"use client";

import type { ReactNode } from "react";
import { Modal } from "@/components/Modal";
import { playSound } from "../hooks/useSound";
import { usePlinkoSettings } from "../store/settingsStore";

function Switch({ id, on, onToggle, children }: { id: string; on: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span id={id} className="font-semibold">
        {children}
      </span>
      <button type="button" role="switch" aria-checked={on} aria-labelledby={id} onClick={onToggle} className="pl-switch">
        <span />
      </button>
    </div>
  );
}

export function GameSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = usePlinkoSettings();
  const percent = Math.round(s.volume * 100);

  return (
    <Modal open={open} onClose={onClose} labelledBy="pl-settings-title">
      <h2 id="pl-settings-title" className="font-display text-3xl font-extrabold">
        Settings
      </h2>
      <div className="mt-5 grid gap-4">
        <Switch id="pl-sound" on={s.soundOn} onToggle={s.toggleSound}>
          Sound effects
        </Switch>
        <Switch id="pl-music" on={s.musicOn} onToggle={s.toggleMusic}>
          Music
        </Switch>
        <label className="block">
          <span className="flex justify-between font-semibold">
            Volume
            <span className="tabular-nums text-muted">{percent}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={percent}
            onChange={(e) => s.setVolume(Number(e.target.value) / 100)}
            onPointerUp={() => playSound("click")}
            className="pl-range"
            data-autofocus
          />
        </label>
        <Switch id="pl-shake" on={s.shake} onToggle={s.toggleShake}>
          Screen shake
        </Switch>
      </div>
      <p className="mt-4 text-sm text-muted">The game pauses while this is open.</p>
    </Modal>
  );
}
