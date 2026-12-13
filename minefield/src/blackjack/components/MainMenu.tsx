"use client";

import { motion } from "framer-motion";
import { ArrowLeft, ChartColumn, Gift, Play, Settings } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/Button";
import { DAILY_BONUS, formatCredits } from "../lib/statistics";
import { bonusAvailable, useBjProfile } from "../store/statisticsStore";
import type { Card } from "../types/blackjack";
import { playSound } from "../hooks/useSound";
import { PlayingCard } from "./PlayingCard";
import { ThemeSelector } from "./ThemeSelector";

const ACE: Card = { id: "menu-ace", rank: "A", suit: "spades", deck: 0 };
const KING: Card = { id: "menu-king", rank: "K", suit: "hearts", deck: 0 };

interface MainMenuProps {
  inRound: boolean;
  onPlay: () => void;
  onStatistics: () => void;
  onSettings: () => void;
}

export function MainMenu({ inRound, onPlay, onStatistics, onSettings }: MainMenuProps) {
  const balance = useBjProfile((s) => s.balance);
  const lastBonusDay = useBjProfile((s) => s.lastBonusDay);

  return (
    <main className="bj-menu">
      <Link href="/" className="bj-back-link inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 text-sm font-semibold">
        <ArrowLeft className="size-4" />
        All games
      </Link>

      {/* Blackjack itself: an ace and a king. */}
      <div className="bj-fan" aria-hidden="true">
        <motion.div
          initial={{ rotate: 0, x: 0 }}
          animate={{ rotate: -9, x: "-22%" }}
          transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.15 }}
        >
          <PlayingCard card={ACE} still />
        </motion.div>
        <motion.div
          className="-ml-[calc(var(--card-w)*0.55)]"
          initial={{ rotate: 0, x: 0, y: 0 }}
          animate={{ rotate: 8, x: "22%", y: 6 }}
          transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.15 }}
        >
          <PlayingCard card={KING} still />
        </motion.div>
      </div>

      <div>
        <h1 className="bj-logo">Blackjack</h1>
        <p className="mt-3 text-muted">Beat the dealer to 21 without going over.</p>
      </div>

      <p className="bj-pill">
        <span className="text-sm text-muted">Balance</span>
        <span className="bj-serif text-xl font-semibold">{formatCredits(balance)}</span>
        <span className="text-sm text-muted">credits</span>
      </p>

      <div className="flex flex-col items-center gap-3">
        <Button variant="primary" className="h-14 w-64 text-lg!" onClick={onPlay}>
          <Play className="size-5" fill="currentColor" />
          {inRound ? "Back to the table" : "Play"}
        </Button>
        <div className="flex gap-2">
          <Button className="w-[7.75rem]" onClick={onStatistics}>
            <ChartColumn className="size-4" />
            Statistics
          </Button>
          <Button className="w-[7.75rem]" onClick={onSettings}>
            <Settings className="size-4" />
            Settings
          </Button>
        </div>
        {bonusAvailable(lastBonusDay) && (
          <Button
            className="w-64"
            onClick={() => {
              if (useBjProfile.getState().claimBonus()) playSound("win");
            }}
          >
            <Gift className="size-4" />
            Daily bonus: {formatCredits(DAILY_BONUS)} credits
          </Button>
        )}
      </div>

      <ThemeSelector compact />

      <p className="max-w-xs text-xs text-muted">Credits are virtual and have no money value. Nothing here can be bought or cashed out.</p>
    </main>
  );
}
