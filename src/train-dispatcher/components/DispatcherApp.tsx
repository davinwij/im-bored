"use client";

import { MotionConfig } from "framer-motion";
import { useEffect, useState } from "react";
import { useMusic } from "../hooks/useMusic";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useTheme } from "../hooks/useTheme";
import { useDispatcherGame } from "../store/gameStore";
import { useDispatcherProfile } from "../store/profileStore";
import { useDispatcherSettings } from "../store/settingsStore";
import { HelpModal, SettingsModal } from "./Dialogs";
import { GameScreen } from "./GameScreen";
import { MainMenu } from "./MainMenu";
import { StatsModal } from "./StatsModal";

export function DispatcherApp() {
  const [loaded, setLoaded] = useState(false);
  const [dialog, setDialog] = useState<"settings" | "stats" | "help" | null>(null);
  const playing = useDispatcherGame((s) => s.game !== null);
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  useMusic(loaded);

  useEffect(() => {
    // Saved settings and records only exist in the browser, so load them after mounting.
    void Promise.all([useDispatcherSettings.persist.rehydrate(), useDispatcherProfile.persist.rehydrate()]).then(() => setLoaded(true));
    return () => useDispatcherGame.getState().leave();
  }, []);

  if (!loaded) return <div className="td-page" />;
  const close = () => setDialog(null);

  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "never"}>
      <div className="td-page">
        {playing ? (
          <GameScreen theme={theme} reduceMotion={reduceMotion} onSettings={() => setDialog("settings")} settingsOpen={dialog === "settings"} />
        ) : (
          <MainMenu onHelp={() => setDialog("help")} onStats={() => setDialog("stats")} onSettings={() => setDialog("settings")} />
        )}
        <SettingsModal open={dialog === "settings"} onClose={close} />
        <StatsModal open={dialog === "stats"} onClose={close} />
        <HelpModal open={dialog === "help"} onClose={close} />
      </div>
    </MotionConfig>
  );
}
