"use client";

import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { useSound } from "../hooks/useSound";
import { useSeaSettings } from "../store/settingsStore";
import { ThemeSelector } from "./ThemeSelector";

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const soundOn = useSeaSettings((s) => s.soundOn);
  const volume = useSeaSettings((s) => s.volume);
  const toggleSound = useSeaSettings((s) => s.toggleSound);
  const setVolume = useSeaSettings((s) => s.setVolume);
  const play = useSound();
  const percent = Math.round(volume * 100);

  return (
    <Modal open={open} onClose={onClose} labelledBy="settings-title">
      <h2 id="settings-title" className="font-display text-2xl font-extrabold">
        Settings
      </h2>

      <div className="mt-5 flex items-center justify-between">
        <span id="sound-label" className="font-semibold">
          Sound
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={soundOn}
          aria-labelledby="sound-label"
          onClick={toggleSound}
          className="switch"
        >
          <span />
        </button>
      </div>

      <label className="mt-4 block">
        <span className="flex justify-between font-semibold">
          Volume
          <span className="tabular-nums text-muted">{percent}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={percent}
          disabled={!soundOn}
          onChange={(event) => setVolume(Number(event.target.value) / 100)}
          // Play a sample at the new level once the slider is let go.
          onPointerUp={() => play("hit")}
          onKeyUp={(event) => event.key.startsWith("Arrow") && play("click")}
          className="mt-2 w-full accent-(--accent) disabled:opacity-40"
        />
      </label>

      <h3 className="mt-5 mb-2 font-semibold">Theme</h3>
      <ThemeSelector />

      <Button variant="primary" data-autofocus className="mt-5 h-11 w-full" onClick={onClose}>
        Done
      </Button>
    </Modal>
  );
}
