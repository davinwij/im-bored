"use client";

import { ChevronLeft, Pause, Play } from "lucide-react";
import { getChallenge } from "../data/challenges";
import { useDispatcherGame, type Speed } from "../store/gameStore";
import { clock, thousands } from "./format";

const GOAL_LABEL = { delivered: "Delivered", connected: "Connected", weeks: "Weeks", score: "Score" } as const;

/** The strip across the top: title, map, score, week clock and speed. */
export function Hud({ onMenu }: { onMenu: () => void }) {
  const hud = useDispatcherGame((s) => s.hud);
  const game = useDispatcherGame((s) => s.game);
  const speed = useDispatcherGame((s) => s.speed);
  const paused = useDispatcherGame((s) => s.paused);
  const challenge = useDispatcherGame((s) => s.challenge);
  if (!hud || !game) return null;
  const def = getChallenge(game.config.challengeId);
  const subtitle = def ? def.name : game.config.mode === "daily" ? `Daily · ${game.config.date}` : game.map.name;
  const setSpeed = (s: Speed) => useDispatcherGame.getState().setSpeed(s);
  const togglePause = () => useDispatcherGame.getState().setPaused(!paused);

  return (
    <header className="td-hud">
      <div className="td-hud-row">
        <button type="button" className="td-round" aria-label="Pause menu" onClick={onMenu}>
          <ChevronLeft size={20} />
        </button>
        <div className="td-hud-title">
          <span className="td-wordmark">Train Dispatcher</span>
          <span className="td-hud-map">{subtitle}</span>
        </div>
        <div className="td-hud-stat" aria-label={`Score ${hud.score}`}>
          <span className="td-hud-label">Score</span>
          <span className="td-num">{thousands(hud.score)}</span>
        </div>
        <div className="td-hud-stat td-week" aria-label={`Week ${hud.week}`}>
          <svg viewBox="0 0 36 36" className="td-week-ring" aria-hidden="true">
            <circle cx="18" cy="18" r="15" className="td-week-track" />
            <circle cx="18" cy="18" r="15" className="td-week-fill" strokeDasharray={`${hud.weekProgress * 94.2} 94.2`} />
          </svg>
          <span className="td-num td-week-num">{hud.week}</span>
          <span className="td-hud-label td-week-label">Week</span>
        </div>
        <div className="td-speed" role="group" aria-label="Game speed">
          <button type="button" aria-label={paused ? "Resume" : "Pause"} aria-pressed={paused} onClick={togglePause}>
            {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
          </button>
          {([1, 2, 3] as Speed[]).map((s) => (
            <button key={s} type="button" aria-pressed={!paused && speed === s} onClick={() => setSpeed(s)}>
              {s}×
            </button>
          ))}
        </div>
      </div>
      {challenge && def && (
        <div className="td-goals" aria-label="Challenge goals">
          {challenge.goals.map((g) => (
            <span key={g.goal.kind} className={g.done ? "td-goal td-goal-done" : "td-goal"}>
              {GOAL_LABEL[g.goal.kind]} {Math.min(g.current, g.goal.target)}/{g.goal.target}
            </span>
          ))}
          {def.timeLimit !== undefined && <span className="td-goal">Time left {clock(def.timeLimit - hud.time)}</span>}
          {def.noCritical && <span className="td-goal">No critical stations</span>}
        </div>
      )}
    </header>
  );
}
