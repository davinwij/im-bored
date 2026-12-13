"use client";

import { AnimatePresence, LayoutGroup, MotionConfig } from "framer-motion";
import { useEffect, useState, type CSSProperties } from "react";
import { useArcanaKeys } from "../hooks/useArcanaKeys";
import { useScoring } from "../hooks/useScoring";
import { useCollection } from "../store/collectionStore";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";
import { useArcanaSettings } from "../store/settingsStore";
import { CollectionScreen } from "./CollectionScreen";
import { GameTable } from "./GameTable";
import { MainMenu } from "./MainMenu";
import { HowToPlay, PauseMenu } from "./PauseMenu";
import { RewardScreen } from "./RewardScreen";
import { RunSummary } from "./RunSummary";
import { SettingsScreen } from "./SettingsScreen";
import { ShopScreen } from "./ShopScreen";
import { StatisticsScreen } from "./StatisticsScreen";
import { Toasts } from "./Toasts";
import { DeckViewer, UpgradeScreen } from "./UpgradeScreen";

/** Gold dust drifting up the background. Positions are fixed so server and client agree. */
const MOTES = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  duration: `${14 + ((i * 7) % 11)}s`,
  delay: `${-((i * 5) % 17)}s`,
  drift: `${((i % 5) - 2) * 1.5}rem`,
}));

function Motes() {
  return (
    <div className="ad-motes" aria-hidden="true">
      {MOTES.map((m, i) => (
        <span key={i} style={{ left: m.left, animationDuration: m.duration, animationDelay: m.delay, "--drift": m.drift } as CSSProperties} />
      ))}
    </div>
  );
}

function GameScreen() {
  const run = useArcanaRun((s) => s.run);
  const stage = useArcanaGame((s) => s.stage);
  if (!run) return null;
  const onTable = run.phase === "encounter" || run.phase === "cleared" || (!!stage && !!run.encounter);
  if (onTable) return <GameTable key="table" />;
  if (run.phase === "reward") return <RewardScreen key="reward" />;
  if (run.phase === "shop") return <ShopScreen key="shop" />;
  return <RunSummary key="summary" />;
}

export function ArcanaApp() {
  const [loaded, setLoaded] = useState(false);
  const screen = useArcanaGame((s) => s.screen);
  const setScreen = useArcanaGame((s) => s.setScreen);
  const setModal = useArcanaGame((s) => s.setModal);
  const run = useArcanaRun((s) => s.run);
  const tutorialSeen = useCollection((s) => s.tutorialSeen);
  useScoring();
  useArcanaKeys(loaded && screen === "game");

  useEffect(() => {
    void Promise.all([useArcanaSettings.persist.rehydrate(), useCollection.persist.rehydrate(), useArcanaRun.persist.rehydrate()]).then(() => setLoaded(true));
    document.documentElement.dataset.arcana = "";
    return () => {
      delete document.documentElement.dataset.arcana;
    };
  }, []);

  // A finished or missing run sends the game screen back to the menu.
  useEffect(() => {
    if (loaded && screen === "game" && !run) setScreen("menu");
  }, [loaded, screen, run, setScreen]);

  // The rules open by themselves before the very first encounter.
  useEffect(() => {
    if (loaded && screen === "game" && !tutorialSeen && run?.phase === "encounter" && run.encounterIndex === 0) setModal("help");
  }, [loaded, screen, tutorialSeen, run?.phase, run?.encounterIndex, setModal]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="ad-page">
        <Motes />
        {loaded && (
          <LayoutGroup>
            <AnimatePresence mode="wait">
              {screen === "menu" && <MainMenu key="menu" />}
              {screen === "game" && <GameScreen key="game" />}
              {screen === "collection" && <CollectionScreen key="collection" />}
              {screen === "stats" && <StatisticsScreen key="stats" />}
            </AnimatePresence>
          </LayoutGroup>
        )}
        <SettingsScreen />
        <PauseMenu />
        <HowToPlay />
        <DeckViewer />
        <UpgradeScreen />
        <Toasts />
      </div>
    </MotionConfig>
  );
}
