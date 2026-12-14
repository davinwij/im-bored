"use client";

import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import Image from "next/image";
import loopBadge from "../assets/badge-loop.webp";
import { ACHIEVEMENTS } from "../data/achievements";
import { CHALLENGES } from "../data/challenges";
import { MAPS } from "../data/maps";
import { useDispatcherProfile } from "../store/profileStore";
import { clock, thousands } from "./format";
import { MedalIcon } from "./MedalIcon";

export function StatsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useDispatcherProfile((s) => s.profile);
  const rows: [string, string][] = [
    ["Games", thousands(profile.games)],
    ["Passengers delivered", thousands(profile.deliveries)],
    ["Best score", thousands(profile.bestScore)],
    ["Longest survival", clock(profile.longestSurvival)],
    ["Most stations", String(profile.mostStations)],
    ["Most trains", String(profile.mostTrains)],
  ];
  const dailies = Object.entries(profile.daily).sort(([a], [b]) => b.localeCompare(a)).slice(0, 5);
  return (
    <Modal open={open} onClose={onClose} labelledBy="td-stats-title">
      <h2 id="td-stats-title" className="td-dialog-title">
        Records
      </h2>
      <div className="td-stats">
        <dl className="td-end-stats">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd className="td-num">{v}</dd>
            </div>
          ))}
        </dl>
        <h3>Best per map</h3>
        <ul className="td-plain">
          {MAPS.map((m) => (
            <li key={m.id}>
              <span>{m.name}</span>
              <span className="td-num">{profile.bestByMap[m.id] ? thousands(profile.bestByMap[m.id]!) : "–"}</span>
            </li>
          ))}
        </ul>
        <h3>Challenges</h3>
        <ul className="td-plain">
          {CHALLENGES.map((c) => (
            <li key={c.id}>
              <span>{c.name}</span>
              <MedalIcon medal={profile.challenges[c.id]?.medal ?? 0} size={16} />
            </li>
          ))}
        </ul>
        {dailies.length > 0 && (
          <>
            <h3>Daily networks</h3>
            <ul className="td-plain">
              {dailies.map(([date, score]) => (
                <li key={date}>
                  <span>{date}</span>
                  <span className="td-num">{thousands(score)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        <h3>
          Achievements ({Object.keys(profile.achievements).length}/{ACHIEVEMENTS.length})
        </h3>
        <ul className="td-achievements">
          {ACHIEVEMENTS.map((a) => {
            const got = a.id in profile.achievements;
            return (
              <li key={a.id} className={got ? "td-got" : ""}>
                {a.id === "loop-line" && <Image className="td-achievement-art" src={loopBadge} alt="" width={40} height={40} unoptimized />}
                <strong>{a.name}</strong>
                <span>{a.text}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="td-dialog-buttons">
        <Button variant="primary" data-autofocus onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
}
