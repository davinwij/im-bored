"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { playSound } from "../hooks/useSound";
import { DECK_CHOICES, TABLE_LIMITS } from "../lib/limits";
import { formatCredits } from "../lib/statistics";
import { useBjGame } from "../store/gameStore";
import { useBjSettings } from "../store/settingsStore";
import { ThemeSelector } from "./ThemeSelector";

function Switch({ id, on, onToggle, children }: { id: string; on: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span id={id} className="font-semibold">
        {children}
      </span>
      <button type="button" role="switch" aria-checked={on} aria-labelledby={id} onClick={onToggle} className="bj-switch">
        <span />
      </button>
    </div>
  );
}

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useBjSettings();
  const percent = Math.round(s.volume * 100);
  // Table rules can only change between rounds.
  const midRound = useBjGame((g) => g.phase !== "betting" && g.phase !== "settled");

  return (
    <Modal open={open} onClose={onClose} labelledBy="bj-settings-title">
      <h2 id="bj-settings-title" className="font-display text-3xl font-semibold italic">
        Settings
      </h2>

      <div className="mt-5 grid gap-4">
        <Switch id="bj-sound" on={s.soundOn} onToggle={s.toggleSound}>
          Sound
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
            step={5}
            value={percent}
            disabled={!s.soundOn}
            onChange={(event) => s.setVolume(Number(event.target.value) / 100)}
            onPointerUp={() => playSound("chip")}
            className="mt-2 w-full accent-(--accent) disabled:opacity-40"
          />
        </label>

        <fieldset disabled={midRound} className="grid gap-4 disabled:opacity-50">
          <Switch id="bj-surrender" on={s.surrender} onToggle={s.toggleSurrender}>
            Allow surrender
          </Switch>
          <div>
            <p className="mb-1.5 font-semibold">Decks in the shoe</p>
            <div className="bj-segments" role="group" aria-label="Decks in the shoe">
              {DECK_CHOICES.map((n) => (
                <button key={n} type="button" aria-pressed={s.decks === n} onClick={() => s.setDecks(n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 font-semibold">Table limits</p>
            <div className="bj-segments" role="group" aria-label="Table limits">
              {TABLE_LIMITS.map((limit) => (
                <button
                  key={limit.id}
                  type="button"
                  aria-pressed={s.limit === limit.id}
                  title={`${formatCredits(limit.min)} to ${formatCredits(limit.max)}`}
                  onClick={() => {
                    s.setLimit(limit.id);
                    useBjGame.getState().clearBet();
                  }}
                >
                  {limit.name}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-muted">
              {TABLE_LIMITS.map((l) => `${l.name} ${formatCredits(l.min)}–${formatCredits(l.max)}`).join(", ")}
            </p>
          </div>
        </fieldset>
        {midRound && <p className="-mt-2 text-xs text-muted">Table rules can change once this round is over.</p>}

        <div>
          <p className="mb-2 font-semibold">Table theme</p>
          <ThemeSelector />
        </div>
      </div>

      <Button variant="primary" data-autofocus className="mt-5 h-11 w-full" onClick={onClose}>
        Done
      </Button>
    </Modal>
  );
}
