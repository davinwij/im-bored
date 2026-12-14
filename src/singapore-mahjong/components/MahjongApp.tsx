"use client";

import { MotionConfig } from "framer-motion";
import { useEffect, useState } from "react";
import { useMusic } from "../hooks/useMusic";
import { useTheme } from "../hooks/useTheme";
import { useMahjongGame } from "../store/gameStore";
import { useMahjongProfile } from "../store/profileStore";
import { useMahjongSettings } from "../store/settingsStore";
import type { Mode } from "../types/mahjong";
import { GameSettings } from "./GameSettings";
import { MahjongGame } from "./MahjongGame";
import { MainMenu } from "./MainMenu";
import { ProgressModal } from "./ProgressModal";
import { RulesModal } from "./RulesModal";

export function MahjongApp() {
  const [loaded, setLoaded] = useState(false);
  const [dialog, setDialog] = useState<"settings" | "progress" | "rules" | null>(null);
  const playing = useMahjongGame((s) => s.view !== null);
  const animations = useMahjongSettings((s) => s.animations);
  useTheme();
  useMusic(loaded);

  useEffect(() => {
    // Saved settings and progress only exist in the browser, so load them after mounting.
    void Promise.all([useMahjongSettings.persist.rehydrate(), useMahjongProfile.persist.rehydrate()]).then(() =>
      setLoaded(true),
    );
    return () => useMahjongGame.getState().leave();
  }, []);

  if (!loaded) return <div className="mj-page" />;

  const play = (mode: Mode) => useMahjongGame.getState().start(mode);
  const close = () => setDialog(null);

  return (
    <MotionConfig reducedMotion={animations === "full" ? "user" : "always"} transition={animations === "off" ? { duration: 0 } : undefined}>
      <div className="mj-page" data-animations={animations}>
        {playing ? (
          <MahjongGame
            paused={dialog !== null}
            onMenu={() => useMahjongGame.getState().leave()}
            onSettings={() => setDialog("settings")}
            onRules={() => setDialog("rules")}
          />
        ) : (
          <MainMenu
            onPlay={play}
            onProgress={() => setDialog("progress")}
            onSettings={() => setDialog("settings")}
            onRules={() => setDialog("rules")}
          />
        )}
        <GameSettings open={dialog === "settings"} onClose={close} />
        <ProgressModal open={dialog === "progress"} onClose={close} />
        <RulesModal open={dialog === "rules"} onClose={close} />
      </div>
    </MotionConfig>
  );
}
