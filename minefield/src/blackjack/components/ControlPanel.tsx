"use client";

import { staked } from "../lib/blackjackEngine";
import { formatCredits } from "../lib/statistics";
import { sum, useBjGame } from "../store/gameStore";
import { useBjProfile } from "../store/statisticsStore";
import { ActionButtons, NextRoundButtons } from "./ActionButtons";
import { BettingPanel } from "./BettingPanel";

/** The bottom of the screen: balance, bet, and whatever you can do now. */
export function ControlPanel() {
  const phase = useBjGame((s) => s.phase);
  const chips = useBjGame((s) => s.chips);
  const round = useBjGame((s) => s.round);
  const balance = useBjProfile((s) => s.balance);
  const onTable = phase === "betting" ? sum(chips) : phase === "settled" ? 0 : staked(round);

  return (
    <section className="bj-panel" aria-label="Controls">
      <dl className="bj-figures">
        <div>
          <dt>Balance</dt>
          <dd>{formatCredits(balance - onTable)}</dd>
        </div>
        <div className="text-right">
          <dt>{phase === "settled" ? "Last bet" : "Bet"}</dt>
          <dd>{formatCredits(phase === "settled" ? staked(round) : onTable)}</dd>
        </div>
      </dl>
      {phase === "betting" ? <BettingPanel /> : phase === "settled" ? <NextRoundButtons /> : <ActionButtons />}
    </section>
  );
}
