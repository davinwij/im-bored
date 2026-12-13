"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { useEffect, useState, type MouseEvent } from "react";
import { useGame } from "../hooks/useGame";
import { useSound } from "../hooks/useSound";
import { useTheme } from "../hooks/useTheme";
import { underFire, useSeaGame } from "../store/gameStore";
import { useSeaSettings } from "../store/settingsStore";
import { useSeaStats } from "../store/statsStore";
import { GameBoard } from "./GameBoard";
import { HistoryPanel, InfoPanel, TopBar } from "./GameHUD";
import { MainMenu } from "./MainMenu";
import { OceanBackground } from "./OceanBackground";
import { SettingsModal } from "./SettingsModal";
import { SetupScreen } from "./SetupScreen";
import { StatisticsModal } from "./StatisticsModal";
import { VictoryModal } from "./VictoryModal";

const page = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10, transition: { duration: 0.15 } },
};

export function SeaBattlefield() {
  const [loaded, setLoaded] = useState(false);
  const [screen, setScreen] = useState<"menu" | "game">("menu");
  const [dialog, setDialog] = useState<"statistics" | "settings" | null>(null);
  const play = useSound();
  const placing = useSeaGame((s) => s.status === "setup");
  // A phone shows one board at a time: the one being shot at.
  const view = useSeaGame((s) => underFire(s.turn));
  useTheme();
  useGame();

  useEffect(() => {
    // Saved settings and records only exist in the browser, so load them after mounting.
    void Promise.all([useSeaSettings.persist.rehydrate(), useSeaStats.persist.rehydrate()]).then(() =>
      setLoaded(true),
    );
  }, []);

  if (!loaded) return null;

  const startMatch = () => {
    useSeaGame.getState().newSetup();
    setScreen("game");
  };
  const resumeMatch = () => {
    useSeaGame.getState().resume();
    setScreen("game");
  };
  const openMenu = () => {
    useSeaGame.getState().pause();
    setScreen("menu");
  };

  /** One click sound for every button and link. Board squares have their own sounds. */
  const clickSound = (event: MouseEvent) => {
    if ((event.target as HTMLElement).closest("a, button:not(.cell)")) play("click");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div onClickCapture={clickSound}>
        <OceanBackground />

        <AnimatePresence mode="wait">
          {screen === "menu" ? (
            <motion.div key="menu" {...page}>
              <MainMenu
                onPlay={startMatch}
                onResume={resumeMatch}
                onStatistics={() => setDialog("statistics")}
                onSettings={() => setDialog("settings")}
              />
            </motion.div>
          ) : (
            <motion.div key="game" className="game" {...page}>
              <TopBar onMenu={openMenu} />
              {placing ? (
                <main>
                  <SetupScreen />
                </main>
              ) : (
                <main className="layout">
                  <InfoPanel />
                  <div className="arena" data-view={view}>
                    <GameBoard side="own" />
                    <GameBoard side="enemy" />
                  </div>
                  <HistoryPanel />
                </main>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {screen === "game" && <VictoryModal onMenu={openMenu} />}
        <StatisticsModal open={dialog === "statistics"} onClose={() => setDialog(null)} />
        <SettingsModal open={dialog === "settings"} onClose={() => setDialog(null)} />
      </div>
    </MotionConfig>
  );
}
