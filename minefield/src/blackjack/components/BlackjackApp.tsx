"use client";

import { AnimatePresence, LayoutGroup, motion, MotionConfig } from "framer-motion";
import { useEffect, useState, type MouseEvent } from "react";
import { useBlackjack } from "../hooks/useBlackjack";
import { playSound } from "../hooks/useSound";
import { useTheme } from "../hooks/useTheme";
import { useBjGame } from "../store/gameStore";
import { useBjSettings } from "../store/settingsStore";
import { useBjProfile } from "../store/statisticsStore";
import { ACTIONS } from "./ActionButtons";
import { BlackjackTable } from "./BlackjackTable";
import { ControlPanel } from "./ControlPanel";
import { History, TopBar } from "./TopBar";
import { MainMenu } from "./MainMenu";
import { OutOfCreditsModal } from "./OutOfCreditsModal";
import { SettingsModal } from "./SettingsModal";
import { StatisticsModal } from "./StatisticsModal";

const page = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
};

/** The smallest chip. Below it, no bet is possible at any table. */
const SMALLEST_BET = 10;

/** Keyboard play: H S D P R during a hand, Enter to deal or for a new bet, Space for the same bet. */
function useKeyboard(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || document.querySelector('[role="dialog"]')) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select")) return;
      const game = useBjGame.getState();
      const key = event.key.toLowerCase();

      if (game.phase === "player") {
        const match = ACTIONS.find((a) => a.key.toLowerCase() === key);
        if (match) {
          event.preventDefault();
          game.act(match.action);
        }
      } else if (game.phase === "betting") {
        if (key === "enter" && !target.closest("button, a")) {
          event.preventDefault();
          game.deal();
        } else if (key === "backspace") game.undoChip();
      } else if (game.phase === "settled") {
        if (target.closest("button, a")) return;
        if (key === "enter") {
          event.preventDefault();
          game.nextRound();
        } else if (key === " ") {
          event.preventDefault();
          game.nextRound();
          useBjGame.getState().deal();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active]);
}

export function BlackjackApp() {
  const [loaded, setLoaded] = useState(false);
  const [screen, setScreen] = useState<"menu" | "game">("menu");
  const [dialog, setDialog] = useState<"statistics" | "settings" | null>(null);
  const phase = useBjGame((s) => s.phase);
  const balance = useBjProfile((s) => s.balance);
  useTheme();
  useBlackjack();
  useKeyboard(loaded && screen === "game");

  useEffect(() => {
    // Saved settings and the balance only exist in the browser, so load them after mounting.
    void Promise.all([useBjSettings.persist.rehydrate(), useBjProfile.persist.rehydrate()]).then(() => setLoaded(true));
  }, []);

  if (!loaded) return <div className="bj-page" />;

  const broke = screen === "game" && phase === "betting" && balance < SMALLEST_BET;

  /** One click sound for buttons and links. Chips and actions have their own. */
  const clickSound = (event: MouseEvent) => {
    const target = (event.target as HTMLElement).closest("a, button");
    if (target && !target.matches(".bj-chip-button, .bj-action, :disabled")) playSound("click");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="bj-page" onClickCapture={clickSound}>
        <AnimatePresence mode="wait">
          {screen === "menu" ? (
            <motion.div key="menu" {...page}>
              <MainMenu
                inRound={phase !== "betting"}
                onPlay={() => setScreen("game")}
                onStatistics={() => setDialog("statistics")}
                onSettings={() => setDialog("settings")}
              />
            </motion.div>
          ) : (
            <motion.div key="game" className="bj-game" {...page}>
              <TopBar
                onMenu={() => setScreen("menu")}
                onStatistics={() => setDialog("statistics")}
                onSettings={() => setDialog("settings")}
              />
              <div className="flex justify-center md:hidden">
                <History />
              </div>
              <LayoutGroup>
                <BlackjackTable />
              </LayoutGroup>
              <ControlPanel />
            </motion.div>
          )}
        </AnimatePresence>

        <StatisticsModal open={dialog === "statistics"} onClose={() => setDialog(null)} />
        <SettingsModal open={dialog === "settings"} onClose={() => setDialog(null)} />
        <OutOfCreditsModal open={broke && dialog === null} onMenu={() => setScreen("menu")} />
      </div>
    </MotionConfig>
  );
}
