"use client";

import { ChevronLeft, CircleQuestionMark, Play, Settings, Trophy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import cover from "../assets/cover.webp";
import { CHALLENGES } from "../data/challenges";
import { getMap, MAPS } from "../data/maps";
import { dailyConfig, todayKey } from "../engine/daily";
import { useDispatcherGame } from "../store/gameStore";
import { useDispatcherProfile } from "../store/profileStore";
import { MapThumb } from "./MapThumb";
import { MedalIcon } from "./MedalIcon";
import { thousands } from "./format";

type Tab = "endless" | "challenges" | "daily";

interface Props {
  onHelp: () => void;
  onStats: () => void;
  onSettings: () => void;
}

export function MainMenu({ onHelp, onStats, onSettings }: Props) {
  const [tab, setTab] = useState<Tab>("endless");
  const profile = useDispatcherProfile((s) => s.profile);
  const game = useDispatcherGame.getState;
  const today = todayKey();
  const daily = getMap(dailyConfig(today).mapId);

  return (
    <main className="td-menu">
      <div className="td-menu-top">
        <Link href="/" className="td-round" aria-label="Back to all games">
          <ChevronLeft size={20} />
        </Link>
        <div className="td-menu-tools">
          <button type="button" className="td-round" aria-label="How to play" onClick={onHelp}>
            <CircleQuestionMark size={19} />
          </button>
          <button type="button" className="td-round" aria-label="Records and achievements" onClick={onStats}>
            <Trophy size={18} />
          </button>
          <button type="button" className="td-round" aria-label="Settings" onClick={onSettings}>
            <Settings size={18} />
          </button>
        </div>
      </div>

      <header className="td-hero">
        <Image src={cover} alt="" unoptimized loading="eager" />
        <div className="td-menu-title">
          <div className="td-signal" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <h1>Train Dispatcher</h1>
          <p>Draw the lines. Run the trains. Keep the city moving.</p>
        </div>
      </header>

      <div className="td-tabs" role="tablist" aria-label="Mode">
        {(
          [
            ["endless", "Endless"],
            ["challenges", "Challenges"],
            ["daily", "Daily"],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "endless" && (
        <ul className="td-cards">
          {MAPS.map((m) => (
            <li key={m.id}>
              <button type="button" className="td-card" onClick={() => game().startEndless(m.id)}>
                <MapThumb map={m} />
                <span className="td-card-body">
                  <span className="td-card-name">{m.name}</span>
                  <span className="td-dots" aria-label={`Difficulty ${m.difficulty} of 5`}>
                    {[1, 2, 3, 4, 5].map((d) => (
                      <i key={d} className={d <= m.difficulty ? "on" : ""} />
                    ))}
                  </span>
                  <span className="td-card-text">{m.blurb}</span>
                  <span className="td-card-best">Best {profile.bestByMap[m.id] ? thousands(profile.bestByMap[m.id]!) : "–"}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {tab === "challenges" && (
        <ul className="td-cards td-cards-list">
          {CHALLENGES.map((c) => {
            const rec = profile.challenges[c.id];
            return (
              <li key={c.id}>
                <button type="button" className="td-card td-card-row" onClick={() => game().startChallenge(c.id)}>
                  <MedalIcon medal={rec?.medal ?? 0} size={26} />
                  <span className="td-card-body">
                    <span className="td-card-name">{c.name}</span>
                    <span className="td-card-text">{c.text}</span>
                    <span className="td-card-best">{getMap(c.mapId).name}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {tab === "daily" && (
        <section className="td-daily">
          <MapThumb map={daily} />
          <h2>Daily Network · {today}</h2>
          <p>
            Today&apos;s city is <b>{daily.name}</b>. Everyone gets the same stations in the same order. Play it as often as you like; your best
            score counts.
          </p>
          <p className="td-card-best">Your best today: {profile.daily[today] ? thousands(profile.daily[today]) : "–"}</p>
          <button type="button" className="td-cta" onClick={() => game().startDaily(today)}>
            <Play size={16} fill="currentColor" /> Play today&apos;s network
          </button>
        </section>
      )}
    </main>
  );
}
