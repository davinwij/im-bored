"use client";

import { Eraser, Undo2 } from "lucide-react";
import { Button } from "@/components/Button";
import { limitOf } from "../lib/limits";
import { formatCredits } from "../lib/statistics";
import { betCap, sum, useBjGame } from "../store/gameStore";
import { useBjSettings } from "../store/settingsStore";
import { useBjProfile } from "../store/statisticsStore";
import { ChipSelector } from "./ChipSelector";

export function BettingPanel() {
  const chips = useBjGame((s) => s.chips);
  const limit = limitOf(useBjSettings((s) => s.limit));
  const balance = useBjProfile((s) => s.balance);
  const bet = sum(chips);
  const { undoChip, clearBet, doubleBet, deal } = useBjGame.getState();
  const tooPoor = balance < limit.min;

  return (
    <>
      <ChipSelector />
      <div className="grid grid-cols-3 gap-2 sm:flex">
        <Button className="sm:w-28" disabled={!chips.length} onClick={undoChip}>
          <Undo2 className="size-4" />
          Undo
        </Button>
        <Button className="sm:w-28" disabled={!chips.length} onClick={clearBet}>
          <Eraser className="size-4" />
          Clear
        </Button>
        <Button className="sm:w-28" disabled={!chips.length || bet * 2 > betCap()} onClick={doubleBet}>
          ×2
        </Button>
        <Button
          variant="primary"
          className="col-span-3 h-12 text-base! sm:ml-auto sm:w-48"
          disabled={bet < limit.min}
          onClick={deal}
        >
          Deal
        </Button>
      </div>
      <p className="text-center text-xs text-muted">
        {tooPoor
          ? `This table's minimum is ${formatCredits(limit.min)}. Choose a lower table limit in Settings.`
          : `${limit.name} table: bets from ${formatCredits(limit.min)} to ${formatCredits(limit.max)}.`}
      </p>
    </>
  );
}
