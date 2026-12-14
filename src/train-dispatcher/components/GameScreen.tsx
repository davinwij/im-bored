"use client";

import { Play } from "lucide-react";
import { useEffect, useState } from "react";
import { useAutoPause } from "../hooks/useAutoPause";
import { playSound } from "../hooks/useSound";
import { useDispatcherGame } from "../store/gameStore";
import { useDispatcherSettings } from "../store/settingsStore";
import { BottomBar } from "./BottomBar";
import { EndModal, PauseMenu, UpgradeModal } from "./Dialogs";
import { Hud } from "./Hud";
import { MapCanvas } from "./MapCanvas";
import { SidePanel } from "./SidePanel";
import { Toast } from "./Toast";

interface Props {
  theme: "light" | "dark";
  reduceMotion: boolean;
  onSettings: () => void;
  settingsOpen: boolean;
}

/** First-game hints, shown until the player has drawn a line. */
function Hint() {
  const hints = useDispatcherSettings((s) => s.hints);
  const lines = useDispatcherGame((s) => s.hud?.lines ?? 0);
  const time = useDispatcherGame((s) => s.hud?.time ?? 0);
  const paused = useDispatcherGame((s) => s.paused);
  if (!hints || lines > 0 || paused) return null;
  return (
    <div className="td-hint-bubble" role="status">
      {time < 6 ? "Drag from one station to another to draw your first line." : "Passengers are waiting! Drag between stations to connect them."}
    </div>
  );
}

export function GameScreen({ theme, reduceMotion, onSettings, settingsOpen }: Props) {
  const [menu, setMenu] = useState(false);
  const paused = useDispatcherGame((s) => s.paused);
  const ending = useDispatcherGame((s) => s.ending);
  const offerOpen = useDispatcherGame((s) => s.offerOpen);
  useAutoPause();

  // Any dialog over the map stops the clock.
  useEffect(() => {
    useDispatcherGame.getState().setMenuOpen(menu || settingsOpen);
  }, [menu, settingsOpen]);

  useEffect(() => {
    if (!ending) return;
    playSound(ending.kind === "won" ? "win" : "gameover");
  }, [ending]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const store = useDispatcherGame.getState();
      if (store.ending || store.offerOpen || menu || settingsOpen) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      if (e.key === " ") {
        e.preventDefault();
        store.setPaused(!store.paused);
      } else if (e.key === "1" || e.key === "2" || e.key === "3") store.setSpeed(Number(e.key) as 1 | 2 | 3);
      else if (e.key === "Escape") {
        if (store.selection) store.select(null);
        else setMenu(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu, settingsOpen]);

  const leave = () => {
    setMenu(false);
    useDispatcherGame.getState().leave();
  };

  return (
    <div className="td-game">
      <MapCanvas theme={theme} reduceMotion={reduceMotion} />
      <Hud onMenu={() => setMenu(true)} />
      <Hint />
      {paused && !ending && !offerOpen && !menu && (
        <button type="button" className="td-paused" onClick={() => useDispatcherGame.getState().setPaused(false)}>
          <Play size={16} fill="currentColor" /> Paused · tap to resume
        </button>
      )}
      <SidePanel />
      <Toast />
      <BottomBar />
      <PauseMenu
        open={menu}
        onClose={() => setMenu(false)}
        onSettings={() => {
          setMenu(false);
          onSettings();
        }}
        onMenu={leave}
      />
      <UpgradeModal />
      <EndModal onMenu={leave} />
    </div>
  );
}
