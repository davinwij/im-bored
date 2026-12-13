"use client";

import { CHIPS } from "../lib/limits";
import { betCap, sum, useBjGame } from "../store/gameStore";
import { useBjProfile } from "../store/statisticsStore";
import { useBjSettings } from "../store/settingsStore";
import { Chip } from "./Chip";

/** The chip rack. A chip that would push the bet past the limit or the balance is greyed out. */
export function ChipSelector() {
  const chips = useBjGame((s) => s.chips);
  // Read so the rack updates when either changes.
  useBjProfile((s) => s.balance);
  useBjSettings((s) => s.limit);
  const room = betCap() - sum(chips);

  return (
    <div role="group" aria-label="Chips" className="bj-rack">
      {CHIPS.map((value) => (
        <button
          key={value}
          type="button"
          className="bj-chip-button"
          disabled={value > room}
          aria-label={`Add ${value.toLocaleString("en-US")}`}
          onClick={() => useBjGame.getState().addChip(value)}
        >
          <Chip value={value} />
        </button>
      ))}
    </div>
  );
}
