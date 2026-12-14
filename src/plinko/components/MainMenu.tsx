"use client";

import { ArrowLeft, BarChart3, Play, Settings } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/Button";
import { MODES } from "../lib/config";
import type { ModeId } from "../types/plinko";
import { BallPicker } from "./BallPicker";
import { ModeSelector } from "./ModeSelector";

interface Props {
  mode: ModeId;
  onMode: (mode: ModeId) => void;
  onPlay: () => void;
  onStats: () => void;
  onSettings: () => void;
}

export function MainMenu({ mode, onMode, onPlay, onStats, onSettings }: Props) {
  return (
    <main className="pl-menu">
      <div className="pl-menu-top">
        <Link
          href="/"
          aria-label="Back to all games"
          className="grid size-10 place-items-center rounded-full border border-line bg-surface-2 text-ink hover:border-accent"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <div className="flex gap-2">
          <Button iconOnly aria-label="Statistics and achievements" onClick={onStats}>
            <BarChart3 className="size-5" />
          </Button>
          <Button iconOnly aria-label="Settings" onClick={onSettings}>
            <Settings className="size-5" />
          </Button>
        </div>
      </div>

      <header>
        <h1 className="pl-title" aria-label="Plinko">
          PL<span className="pl-title-ball" aria-hidden="true" />NKO
        </h1>
        <p className="pl-lede">Drop a ball. Watch it fall. Land it where it pays.</p>
      </header>

      <section className="pl-section" aria-labelledby="pl-mode-label">
        <p className="pl-label" id="pl-mode-label">
          Mode
        </p>
        <ModeSelector mode={mode} onChange={onMode} />
      </section>

      <BallPicker />

      <Button variant="primary" className="mt-auto h-14 w-full text-lg" onClick={onPlay} data-autofocus>
        <Play className="size-5" fill="currentColor" />
        Play {MODES[mode].name}
      </Button>
      <p className="-mt-3 text-center text-xs text-muted">Points only. There is nothing to bet and nothing to win but a score.</p>
    </main>
  );
}
