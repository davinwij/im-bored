"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useMusic } from "../hooks/useMusic";
import { playSound } from "../hooks/useSound";
import { useTheme } from "../hooks/useTheme";
import { isBallUnlocked } from "../lib/progress";
import { useGame } from "../store/gameStore";
import { usePlinkoProfile } from "../store/profileStore";
import { usePlinkoSettings } from "../store/settingsStore";
import type { ModeId } from "../types/plinko";
import { GameOverModal } from "./GameOverModal";
import { GameSettings } from "./GameSettings";
import { MainMenu } from "./MainMenu";
import { Notices } from "./Notices";
import { PlinkoGame } from "./PlinkoGame";
import { StatsModal } from "./StatsModal";

const page = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
};

/** How long the last ball's effects play before the result appears. */
const RESULT_DELAY_MS = 1100;

export function PlinkoApp() {
  const [loaded, setLoaded] = useState(false);
  const [screen, setScreen] = useState<"menu" | "game">("menu");
  const [mode, setMode] = useState<ModeId>("classic");
  const [dialog, setDialog] = useState<"stats" | "settings" | null>(null);
  const [showResult, setShowResult] = useState(false);
  const status = useGame((s) => s.status);
  const summary = useGame((s) => s.summary);
  useTheme();
  useMusic(loaded);

  useEffect(() => {
    // Saved settings and progress only exist in the browser, so load them after mounting.
    void Promise.all([usePlinkoSettings.persist.rehydrate(), usePlinkoProfile.persist.rehydrate()]).then(() =>
      setLoaded(true),
    );
    return () => useGame.getState().quit();
  }, []);

  useEffect(() => {
    if (status !== "over") {
      const id = requestAnimationFrame(() => setShowResult(false));
      return () => cancelAnimationFrame(id);
    }
    playSound("gameOver");
    const id = setTimeout(() => setShowResult(true), RESULT_DELAY_MS);
    return () => clearTimeout(id);
  }, [status]);

  if (!loaded) return <div className="pl-page" />;

  const start = (next: ModeId) => {
    const { ball } = usePlinkoSettings.getState();
    const stats = usePlinkoProfile.getState();
    useGame.getState().start(next, isBallUnlocked(ball, stats) ? ball : "classic");
    setScreen("game");
  };
  const toMenu = () => {
    useGame.getState().quit();
    setScreen("menu");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="pl-page">
        <AnimatePresence mode="wait">
          {screen === "menu" ? (
            <motion.div key="menu" {...page}>
              <MainMenu
                mode={mode}
                onMode={setMode}
                onPlay={() => {
                  playSound("click");
                  start(mode);
                }}
                onStats={() => setDialog("stats")}
                onSettings={() => setDialog("settings")}
              />
            </motion.div>
          ) : (
            <motion.div key="game" {...page}>
              <PlinkoGame paused={dialog !== null} onMenu={toMenu} onSettings={() => setDialog("settings")} />
            </motion.div>
          )}
        </AnimatePresence>

        <GameOverModal
          summary={summary}
          open={showResult && screen === "game" && dialog === null}
          onAgain={() => start(summary?.mode ?? mode)}
          onMenu={toMenu}
        />
        <StatsModal open={dialog === "stats"} onClose={() => setDialog(null)} />
        <GameSettings open={dialog === "settings"} onClose={() => setDialog(null)} />
        <Notices />
      </div>
    </MotionConfig>
  );
}
