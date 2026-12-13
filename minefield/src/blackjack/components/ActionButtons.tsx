"use client";

import { legalActions } from "../lib/blackjackEngine";
import { limitOf } from "../lib/limits";
import { available, betCap, sum, useBjGame } from "../store/gameStore";
import { useBjProfile } from "../store/statisticsStore";
import { useBjSettings } from "../store/settingsStore";
import type { Action } from "../types/blackjack";

/** The buttons and their keyboard keys. */
export const ACTIONS: { action: Action; name: string; key: string }[] = [
  { action: "hit", name: "Hit", key: "H" },
  { action: "stand", name: "Stand", key: "S" },
  { action: "double", name: "Double", key: "D" },
  { action: "split", name: "Split", key: "P" },
  { action: "surrender", name: "Surrender", key: "R" },
];

export function ActionButtons() {
  const state = useBjGame();
  const balance = useBjProfile((s) => s.balance);
  const surrenderOn = useBjSettings((s) => s.surrender);
  const legal =
    state.round && state.phase === "player" && !state.busy
      ? legalActions(state.round, available(state, balance))
      : null;
  const shown = ACTIONS.filter((a) => a.action !== "surrender" || surrenderOn);

  return (
    <div role="group" aria-label="Actions" className="bj-actions" data-count={shown.length}>
      {shown.map(({ action, name, key }) => (
        <button
          key={action}
          type="button"
          className="bj-action"
          data-main={action === "hit" || action === "stand" || undefined}
          disabled={!legal?.[action]}
          aria-keyshortcuts={key}
          onClick={() => state.act(action)}
        >
          {name}
          <span className="bj-key">{key}</span>
        </button>
      ))}
    </div>
  );
}

/** Next round, or the same bet again straight away. */
export function NextRoundButtons() {
  const lastChips = useBjGame((s) => s.lastChips);
  // Read so the buttons update when either changes.
  useBjProfile((s) => s.balance);
  const limit = limitOf(useBjSettings((s) => s.limit));
  const { nextRound, deal } = useBjGame.getState();
  const bet = sum(lastChips);
  const again = bet >= limit.min && bet <= betCap();

  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className="bj-action" onClick={nextRound} aria-keyshortcuts="Enter">
        New bet
        <span className="bj-key">Enter</span>
      </button>
      <button
        type="button"
        className="bj-action"
        data-main=""
        disabled={!again}
        aria-keyshortcuts="Space"
        onClick={() => {
          nextRound();
          deal();
        }}
      >
        Same bet, deal
        <span className="bj-key">Space</span>
      </button>
    </div>
  );
}
