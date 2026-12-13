"use client";

import { ArrowLeft, ChartColumn, Settings, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/Button";
import { formatNet } from "../lib/statistics";
import { useBjSettings } from "../store/settingsStore";
import { useBjProfile } from "../store/statisticsStore";

const SHORT = { blackjack: "BJ", win: "W", push: "P", lose: "L", bust: "B" };
const LONG = { blackjack: "Blackjack", win: "Win", push: "Push", lose: "Lose", bust: "Bust" };

/** Recent rounds, oldest first. */
function History() {
  const history = useBjProfile((s) => s.history);
  if (!history.length) return null;
  return (
    <ol className="bj-history" aria-label="Recent rounds">
      {history.slice(-8).map((entry, i) => (
        <li key={i}>
          <span data-label={entry.label} title={`${LONG[entry.label]} ${formatNet(entry.net)}`}>
            {SHORT[entry.label]}
            <span className="sr-only">
              {LONG[entry.label]} {formatNet(entry.net)}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function TopBar({ onMenu, onStatistics, onSettings }: { onMenu: () => void; onStatistics: () => void; onSettings: () => void }) {
  const soundOn = useBjSettings((s) => s.soundOn);
  const toggleSound = useBjSettings((s) => s.toggleSound);

  return (
    <header className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <Button iconOnly aria-label="Main menu" title="Main menu" onClick={onMenu}>
          <ArrowLeft className="size-5" />
        </Button>
        <h1 className="bj-wordmark">Blackjack</h1>
      </div>
      <div className="hidden md:block">
        <History />
      </div>
      <div className="flex gap-2">
        <Button iconOnly aria-label="Sound" aria-pressed={soundOn} title={soundOn ? "Sound on" : "Sound off"} onClick={toggleSound}>
          {soundOn ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
        </Button>
        <Button iconOnly aria-label="Statistics" title="Statistics" onClick={onStatistics}>
          <ChartColumn className="size-5" />
        </Button>
        <Button iconOnly aria-label="Settings" title="Settings" onClick={onSettings}>
          <Settings className="size-5" />
        </Button>
      </div>
    </header>
  );
}

export { History };
