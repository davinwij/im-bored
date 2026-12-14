"use client";

import { MODE_LIST, PEG_INFO, formatMultiplier } from "../lib/config";
import { formatScore } from "../lib/format";
import { playSound } from "../hooks/useSound";
import { usePlinkoProfile } from "../store/profileStore";
import type { ModeId } from "../types/plinko";

export function ModeSelector({ mode, onChange }: { mode: ModeId; onChange: (mode: ModeId) => void }) {
  const best = usePlinkoProfile((s) => s.bestByMode);

  return (
    <div className="pl-modes" role="radiogroup" aria-label="Game mode">
      {MODE_LIST.map((m) => (
        <button
          key={m.id}
          type="button"
          role="radio"
          aria-checked={mode === m.id}
          className="pl-mode"
          onClick={() => {
            playSound("click");
            onChange(m.id);
          }}
        >
          <span className="pl-mode-name">
            {m.name}
            <span className="pl-mode-best">{best[m.id] > 0 ? `Best ${formatScore(best[m.id])}` : "No score yet"}</span>
          </span>
          <span className="pl-mode-text">{m.tagline}</span>
          {mode === m.id && m.id === "chaos" && (
            <ul className="pl-legend" aria-label="Special pegs">
              {Object.values(PEG_INFO).map((p) => (
                <li key={p.name} style={{ "--c": p.color } as React.CSSProperties}>
                  <span className="pl-dot" aria-hidden="true" />
                  <span>
                    <b>{p.name} peg</b>: {p.text}
                  </span>
                </li>
              ))}
              <li>
                <span className="pl-dot" style={{ "--c": "#ffd166" } as React.CSSProperties} aria-hidden="true" />
                <span>Edge slots pay up to {formatMultiplier(Math.max(...m.multipliers))}</span>
              </li>
            </ul>
          )}
        </button>
      ))}
    </div>
  );
}
