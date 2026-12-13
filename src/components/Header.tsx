"use client";

import { ArrowLeft, ChartColumn, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useSettings } from "@/store/settings";
import { Button } from "./Button";
import { DifficultyPicker } from "./DifficultyPicker";
import { ThemePicker } from "./ThemePicker";

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-9 max-[399px]:hidden" aria-hidden="true">
      <rect x="1" y="3" width="30" height="28" rx="9" fill="var(--tile-edge)" />
      <rect x="1" y="1" width="30" height="27" rx="9" fill="var(--accent)" />
      <path
        d="M11.5 21.5v-14M8 22h8"
        stroke="var(--accent-ink)"
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M12.5 7.5h11l-3.4 4.4 3.4 4.4h-11z" fill="var(--accent-ink)" />
    </svg>
  );
}

export function Header({ onOpenStats }: { onOpenStats: () => void }) {
  const soundOn = useSettings((s) => s.soundOn);
  const toggleSound = useSettings((s) => s.toggleSound);

  return (
    <header className="relative z-20 flex w-full max-w-5xl flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <Link
          href="/"
          aria-label="All games"
          title="All games"
          className="grid size-10 place-items-center rounded-full border border-line bg-surface-2 text-ink hover:border-accent"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <Logo />
        <h1 className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">Minefield</h1>
      </div>

      <div className="order-last flex w-full min-w-0 justify-center lg:order-none lg:w-auto">
        <DifficultyPicker />
      </div>

      <div className="flex gap-2">
        <ThemePicker />
        <Button
          iconOnly
          aria-label="Sound"
          aria-pressed={soundOn}
          title={soundOn ? "Sound on" : "Sound off"}
          onClick={toggleSound}
        >
          {soundOn ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
        </Button>
        <Button iconOnly aria-label="Statistics" title="Statistics" onClick={onOpenStats}>
          <ChartColumn className="size-5" />
        </Button>
      </div>
    </header>
  );
}
