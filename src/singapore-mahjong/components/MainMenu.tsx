"use client";

import { ArrowLeft, BookOpen, ChartNoAxesColumn, GraduationCap, Lock, Play, Settings, Trophy } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/Button";
import { ALL_LEVELS, LEVELS } from "../data/levels";
import { UNLOCKS, isUnlocked } from "../engine/progression";
import { useMahjongProfile } from "../store/profileStore";
import { useMahjongSettings } from "../store/settingsStore";
import type { Mode } from "../types/mahjong";

interface Props {
  onPlay: (mode: Mode) => void;
  onProgress: () => void;
  onSettings: () => void;
  onRules: () => void;
}

export function MainMenu({ onPlay, onProgress, onSettings, onRules }: Props) {
  const level = useMahjongSettings((s) => s.level);
  const rounds = useMahjongSettings((s) => s.tournamentRounds);
  const stats = useMahjongProfile((p) => p.stats);
  const locked = ALL_LEVELS.find((l) => !isUnlocked(l, stats));

  return (
    <main className="mj-menu">
      <div className="mj-bar">
        <Link href="/" className="mj-back" aria-label="Back to the game menu">
          <ArrowLeft size={20} />
        </Link>
        <Button iconOnly aria-label="Settings" onClick={onSettings}>
          <Settings size={18} />
        </Button>
      </div>
      <header>
        <p className="mj-kicker" aria-hidden="true">
          麻雀
        </p>
        <h1>Singapore Mahjong</h1>
        <p>Four sets and a pair, against three opponents. Points only.</p>
      </header>

      <fieldset className="mj-field">
        <legend>Opponents</legend>
        <div className="mj-choices">
          {ALL_LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={l === level}
              disabled={!isUnlocked(l, stats)}
              onClick={() => useMahjongSettings.getState().change({ level: l })}
            >
              {!isUnlocked(l, stats) && <Lock size={13} aria-hidden="true" />}
              {LEVELS[l].name}
            </button>
          ))}
        </div>
        <p className="mj-note">{LEVELS[level].text}</p>
        {locked && (
          <p className="mj-note">
            Next unlock, {LEVELS[locked].name}: {UNLOCKS[locked - 1].text.toLowerCase()} ({UNLOCKS[locked - 1].have(stats)}/
            {UNLOCKS[locked - 1].need}).
          </p>
        )}
      </fieldset>

      <div className="mj-modes">
        <Button variant="primary" onClick={() => onPlay("quick")}>
          <Play size={18} /> Quick Match
        </Button>
        <Button onClick={() => onPlay("tournament")}>
          <Trophy size={18} /> Tournament ({rounds} rounds)
        </Button>
        <Button onClick={() => onPlay("practice")}>
          <GraduationCap size={18} /> Practice ({LEVELS[level > 1 ? 2 : 1].name})
        </Button>
      </div>
      <div className="mj-links">
        <Button onClick={onProgress}>
          <ChartNoAxesColumn size={18} /> Progress
        </Button>
        <Button onClick={onRules}>
          <BookOpen size={18} /> How to play
        </Button>
      </div>
    </main>
  );
}
