"use client";

import { motion } from "framer-motion";
import { ArrowLeft, ChartColumn, Play, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/Button";
import { useSeaGame } from "../store/gameStore";
import { useSeaSettings } from "../store/settingsStore";
import { ShipSilhouette } from "./ShipSilhouette";
import { ThemeSelector } from "./ThemeSelector";

interface MainMenuProps {
  onPlay: () => void;
  onResume: () => void;
  onStatistics: () => void;
  onSettings: () => void;
}

export function MainMenu({ onPlay, onResume, onStatistics, onSettings }: MainMenuProps) {
  const canResume = useSeaGame((s) => s.status === "paused" && s.log.length > 0);
  const soundOn = useSeaSettings((s) => s.soundOn);

  return (
    <main className="menu">
      <Link href="/" className="back-link">
        <ArrowLeft className="size-4" />
        All games
      </Link>

      <div className="hero">
        <div className="radar" aria-hidden="true" />
        <motion.div
          className="hero-ship"
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <ShipSilhouette id="battleship" />
        </motion.div>
        <motion.h1
          className="logo"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, type: "spring", stiffness: 220, damping: 20 }}
        >
          <span>Sea</span> <span>Battlefield</span>
        </motion.h1>
        <p className="relative max-w-xs text-balance text-muted">
          Place your fleet, then trade shots with the AI until one navy is gone.
        </p>
      </div>

      <div className="flex flex-col items-center gap-3">
        {canResume && (
          <Button variant="primary" className="h-14 w-64 text-lg!" onClick={onResume}>
            <Play className="size-5" fill="currentColor" />
            Resume match
          </Button>
        )}
        <Button variant={canResume ? "secondary" : "primary"} className="h-14 w-64 text-lg!" onClick={onPlay}>
          {!canResume && <Play className="size-5" fill="currentColor" />}
          {canResume ? "New game" : "Play"}
        </Button>
        <div className="flex w-64 gap-3">
          <Button className="h-11 flex-1" onClick={onStatistics}>
            <ChartColumn className="size-4" />
            Statistics
          </Button>
          <Button className="h-11 flex-1" onClick={onSettings}>
            {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            Sound
          </Button>
        </div>
      </div>

      <ThemeSelector compact />
    </main>
  );
}
