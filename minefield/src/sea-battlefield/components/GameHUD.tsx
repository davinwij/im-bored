"use client";

import { ArrowLeft, Pause, Play, Plus, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/Button";
import { formatClock } from "@/game/format";
import { useMatchClock } from "../hooks/useGame";
import { accuracy, coordinateName, formatAccuracy } from "../lib/gameLogic";
import { FLEET } from "../lib/shipGenerator";
import { useShallow } from "zustand/react/shallow";
import { useSeaGame } from "../store/gameStore";
import { useSeaSettings } from "../store/settingsStore";
import type { Shot } from "../types/game";
import { ShipSilhouette } from "./ShipSilhouette";

const shipName = (id: Shot["sunk"]) => FLEET.find((ship) => ship.id === id)?.name;

function StatusLine() {
  const status = useSeaGame((s) => s.status);
  const turn = useSeaGame((s) => s.turn);
  const target = useSeaGame((s) => s.target);
  const spent = useSeaGame((s) => s.spent);
  const last = useSeaGame((s) => s.log.at(-1));
  const clock = useMatchClock();
  const yours = turn === "player";

  let message = yours ? "Your turn. Pick an enemy square." : "The AI is taking aim…";
  let tone: Shot["result"] | undefined;
  if (status === "setup") message = "Place your ships to begin.";
  else if (status === "paused") message = "Match paused.";
  else if (status === "won") message = "Enemy fleet destroyed. You win!";
  else if (status === "lost") message = "Your fleet is gone. The AI wins.";
  else if (target !== null) {
    message = yours ? `Missile away to ${coordinateName(target)}…` : `Incoming at ${coordinateName(target)}…`;
  } else if (spent && last) {
    const at = coordinateName(last.index);
    const mine = last.by === "player";
    tone = last.result;
    if (last.sunk) message = mine ? `You destroyed the ${shipName(last.sunk)}!` : `The AI sank your ${shipName(last.sunk)}!`;
    else if (last.result === "hit") message = mine ? `Hit at ${at}!` : `The AI hit your ship at ${at}!`;
    else message = mine ? `Miss at ${at}.` : `The AI missed at ${at}.`;
  }

  return (
    <div className="status-line">
      <p role="status" data-tone={tone}>
        {message}
      </p>
      <span role="timer" aria-label="Match time" className="font-display font-bold tabular-nums">
        {formatClock(clock)}
      </span>
    </div>
  );
}

/** Top of the screen: logo, status, sound, pause and restart. */
export function TopBar({ onMenu }: { onMenu: () => void }) {
  const status = useSeaGame((s) => s.status);
  const soundOn = useSeaSettings((s) => s.soundOn);
  const toggleSound = useSeaSettings((s) => s.toggleSound);
  const { pause, resume, newSetup } = useSeaGame.getState();
  const paused = status === "paused";

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3">
      <div className="flex items-center gap-2.5">
        <Button iconOnly aria-label="Main menu" title="Main menu" onClick={onMenu}>
          <ArrowLeft className="size-5" />
        </Button>
        <h1 className="wordmark">
          Sea <br className="sm:hidden" />
          Battlefield
        </h1>
      </div>

      <div className="order-last w-full md:order-none md:w-auto">
        <StatusLine />
      </div>

      <div className="flex gap-2">
        <Button
          iconOnly
          aria-label="Sound"
          aria-pressed={soundOn}
          title={soundOn ? "Sound on" : "Sound off"}
          onClick={toggleSound}
        >
          {soundOn ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
        </Button>
        <Button
          iconOnly
          aria-label={paused ? "Resume" : "Pause"}
          title={paused ? "Resume" : "Pause"}
          disabled={!paused && status !== "playing"}
          onClick={paused ? resume : pause}
        >
          {paused ? <Play className="size-5" /> : <Pause className="size-5" />}
        </Button>
        <Button iconOnly aria-label="Restart" title="Restart" disabled={status === "setup"} onClick={newSetup}>
          <RotateCcw className="size-5" />
        </Button>
      </div>
    </header>
  );
}

function Figure({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col-reverse items-center rounded-2xl bg-surface-2 px-1 py-1.5 lg:py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-display text-xl font-extrabold tabular-nums lg:text-2xl">{value}</dd>
    </div>
  );
}

/** Shots, hits, misses, accuracy and which ships are still afloat. */
export function InfoPanel() {
  const shots = useSeaGame(useShallow((s) => s.log.filter((e) => e.by === "player")));
  const hits = shots.filter((shot) => shot.result !== "miss").length;
  const sunk = new Set(shots.map((shot) => shot.sunk));
  const afloat = FLEET.filter((ship) => !sunk.has(ship.id)).length;

  return (
    <section aria-label="This match" className="panel">
      <dl className="grid grid-cols-4 gap-2 lg:grid-cols-2">
        <Figure label="Shots" value={shots.length} />
        <Figure label="Hits" value={hits} />
        <Figure label="Misses" value={shots.length - hits} />
        <Figure label="Accuracy" value={formatAccuracy(accuracy(hits, shots.length))} />
      </dl>

      <div>
        <h2 className="flex items-baseline justify-between text-sm font-semibold">
          Enemy ships left
          <span className="font-display text-lg font-extrabold tabular-nums">
            {afloat}
            <span className="text-muted">/{FLEET.length}</span>
          </span>
        </h2>
        <ul className="fleet">
          {FLEET.map((ship) => (
            <li key={ship.id} data-sunk={sunk.has(ship.id)} title={ship.name}>
              <span className="fleet-ship" style={{ width: `${ship.size * 20}%` }}>
                <ShipSilhouette id={ship.id} />
              </span>
              <span className="fleet-name">
                {ship.name}
                <span className="sr-only">{sunk.has(ship.id) ? ", destroyed" : ", afloat"}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const RESULT_NAMES = { miss: "Miss", hit: "Hit", sunk: "Sunk" };

/** Instructions, both sides' shots and the New Game button. */
export function HistoryPanel() {
  const log = useSeaGame((s) => s.log);

  return (
    <section aria-label="Attack history" className="panel">
      <p className="text-sm text-balance text-muted">
        You and the AI take turns. Sink all five enemy ships first to win.
      </p>

      <div>
        <h2 className="text-sm font-semibold">Attack history</h2>
        {log.length === 0 ? (
          <p className="mt-1 text-sm text-muted">No shots yet.</p>
        ) : (
          <ol reversed className="history no-scrollbar">
            {log
              .map((shot, n) => (
                <li key={n} data-result={shot.result}>
                  <span className="whitespace-nowrap">
                    {shot.by === "player" ? "You" : "AI"}{" "}
                    <span className="font-display font-bold">{coordinateName(shot.index)}</span>
                  </span>
                  {/* "Aircraft Carrier" is too long for one line here. */}
                  <span>
                    {shot.sunk ? `${shipName(shot.sunk)?.replace("Aircraft ", "")} sunk` : RESULT_NAMES[shot.result]}
                  </span>
                </li>
              ))
              .reverse()}
          </ol>
        )}
      </div>

      <Button variant="primary" className="h-11 w-full" onClick={() => useSeaGame.getState().newSetup()}>
        <Plus className="size-4" strokeWidth={3} />
        New game
      </Button>
    </section>
  );
}
