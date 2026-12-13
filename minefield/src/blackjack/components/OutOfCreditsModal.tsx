"use client";

import { Gift, RotateCcw } from "lucide-react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { DAILY_BONUS, formatCredits, STARTING_BALANCE } from "../lib/statistics";
import { bonusAvailable, useBjProfile } from "../store/statisticsStore";

export function OutOfCreditsModal({ open, onMenu }: { open: boolean; onMenu: () => void }) {
  const lastBonusDay = useBjProfile((s) => s.lastBonusDay);
  const { claimBonus, restart } = useBjProfile.getState();

  return (
    <Modal open={open} onClose={onMenu} labelledBy="bj-broke-title">
      <h2 id="bj-broke-title" className="font-display text-3xl font-semibold italic">
        Out of credits
      </h2>
      <p className="mt-2 text-muted">
        There aren't enough credits left for a bet. Credits here are virtual and free.
      </p>
      <div className="mt-5 grid gap-2">
        {bonusAvailable(lastBonusDay) && (
          <Button variant="primary" data-autofocus className="h-11" onClick={claimBonus}>
            <Gift className="size-4" />
            Claim today&apos;s {formatCredits(DAILY_BONUS)}
          </Button>
        )}
        <Button
          variant={bonusAvailable(lastBonusDay) ? "secondary" : "primary"}
          data-autofocus={!bonusAvailable(lastBonusDay) || undefined}
          className="h-11"
          onClick={restart}
        >
          <RotateCcw className="size-4" />
          Start again with {formatCredits(STARTING_BALANCE)}
        </Button>
      </div>
    </Modal>
  );
}
