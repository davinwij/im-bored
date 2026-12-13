"use client";

import { motion, MotionConfig } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { applyTheme } from "@/lib/themes";
import { useGame } from "@/store/game";
import { useSettings } from "@/store/settings";
import { useStats } from "@/store/stats";
import { Board } from "./Board";
import { Footer } from "./Footer";
import { GameOverModal } from "./GameOverModal";
import { Header } from "./Header";
import { InfoPanel } from "./InfoPanel";
import { StatsModal } from "./StatsModal";
import { VictoryModal } from "./VictoryModal";

export function MinefieldApp() {
  const [loaded, setLoaded] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const resumeAfterStats = useRef(false);

  useEffect(() => {
    let cancelled = false;
    // Saved settings and records only exist in the browser, so load them after mounting.
    void Promise.all([useSettings.persist.rehydrate(), useStats.persist.rehydrate()]).then(() => {
      if (cancelled) return;
      const { theme, difficulty } = useSettings.getState();
      applyTheme(theme);
      // Coming back from the main menu, an unfinished game is still there, paused.
      const { gameId, status, newGame } = useGame.getState();
      if (gameId === 0 || status === "won" || status === "lost") newGame(difficulty);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Leaving for the main menu stops the clock.
  useEffect(() => () => useGame.getState().pause(), []);

  // The clock shouldn't run while the player is in another tab.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) useGame.getState().pause();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  const openStats = () => {
    resumeAfterStats.current = useGame.getState().status === "playing";
    useGame.getState().pause();
    setStatsOpen(true);
  };

  const closeStats = () => {
    setStatsOpen(false);
    if (resumeAfterStats.current) useGame.getState().resume();
  };

  if (!loaded) return null;

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="mx-auto flex w-full flex-col items-center gap-4 px-3 py-4 sm:px-6"
      >
        <Header onOpenStats={openStats} />
        <main className="flex w-full flex-col items-center gap-4">
          <InfoPanel />
          <Board />
          <Footer />
        </main>
      </motion.div>
      <VictoryModal />
      <GameOverModal />
      <StatsModal open={statsOpen} onClose={closeStats} />
    </MotionConfig>
  );
}
