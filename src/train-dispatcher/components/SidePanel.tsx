"use client";

import { ArrowLeftRight, Minus, Plus, Repeat, Trash, X } from "lucide-react";
import { useState } from "react";
import { CAPACITY_TIERS, CRITICAL_AT, LINE_COLORS, LINE_NAMES, OVERFLOW_SECONDS } from "../engine/constants";
import {
  addTrain,
  capacityOf,
  deleteLine,
  fitCarriage,
  lineById,
  removeStation,
  removeTrain,
  reverseLine,
  setLoop,
  stationById,
  trainsFree,
  trainsOn,
} from "../engine/network";
import { currentRouting, linesAt, waitCost } from "../engine/routing";
import { crowdLevel } from "../engine/sim";
import { SHAPE_NAMES } from "../render/shapes";
import { useDispatcherGame } from "../store/gameStore";
import type { EditResult, GameState, Shape } from "../types";
import { playSound } from "../hooks/useSound";
import { ShapeIcon } from "./ShapeIcon";

const TIER_NAMES = ["Standard", "Upgraded", "Advanced"];
const CROWD_NAMES = ["Normal", "Crowded", "Busy", "Critical"];

function run(change: (g: GameState) => EditResult, sound: "edit" | "remove" = "edit") {
  const res = useDispatcherGame.getState().edit(change);
  if (res.ok) playSound(sound);
  return res;
}

function LinePanel({ game, lineId }: { game: GameState; lineId: number }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const line = lineById(game, lineId);
  if (!line) return null;
  const trains = trainsOn(game, line.id);
  const color = LINE_COLORS[line.color];
  const first = stationById(game, line.stations[0]);
  const last = stationById(game, line.stations[line.stations.length - 1]);
  const direction = line.loop
    ? "Loop: trains go round and round"
    : `${first ? SHAPE_NAMES[first.shape] : "?"} to ${last ? SHAPE_NAMES[last.shape] : "?"} and back`;

  return (
    <>
      <div className="td-panel-head">
        <span className="td-swatch" style={{ background: color }} />
        <h2 id="td-panel-title">{LINE_NAMES[line.color]} line</h2>
      </div>
      <p className="td-panel-sub">
        {line.stations.length} stations · {direction}
      </p>

      <h3>Stations</h3>
      <ol className="td-stops" style={{ "--chip": color } as React.CSSProperties}>
        {line.stations.map((id) => {
          const s = stationById(game, id);
          if (!s) return null;
          return (
            <li key={id}>
              <ShapeIcon shape={s.shape} size={16} />
              <span>{SHAPE_NAMES[s.shape]}</span>
              <span className="td-stop-wait">{s.waiting.length} waiting</span>
              <button
                type="button"
                className="td-mini"
                aria-label={`Remove ${SHAPE_NAMES[s.shape]} station from the line`}
                onClick={() => run((g) => removeStation(g, line.id, id), "remove")}
              >
                <X size={13} />
              </button>
            </li>
          );
        })}
      </ol>

      <h3>
        Trains <span className="td-muted">({trainsFree(game)} in depot)</span>
      </h3>
      <ul className="td-trains">
        {trains.map((t, i) => {
          const cap = capacityOf(t);
          return (
            <li key={t.id}>
              <span className="td-train-name">Train {i + 1}</span>
              <span className="td-occ" aria-label={`${t.riders.length} of ${cap} seats taken`}>
                <span className="td-occ-fill" style={{ width: `${(t.riders.length / cap) * 100}%`, background: color }} />
              </span>
              <span className="td-num td-occ-text">
                {t.riders.length}/{cap}
              </span>
              {t.tier < CAPACITY_TIERS.length - 1 && (
                <button
                  type="button"
                  className="td-mini td-mini-text"
                  disabled={game.resources.carriages <= 0}
                  title={`${TIER_NAMES[t.tier]}: fit a carriage for ${CAPACITY_TIERS[t.tier + 1]} seats`}
                  onClick={() => run((g) => fitCarriage(g, t.id))}
                >
                  +{CAPACITY_TIERS[t.tier + 1] - cap}
                </button>
              )}
            </li>
          );
        })}
        {!trains.length && <li className="td-muted">No trains: passengers will not use this line.</li>}
      </ul>

      <div className="td-actions">
        <button type="button" disabled={trainsFree(game) <= 0} onClick={() => run((g) => addTrain(g, line.id))}>
          <Plus size={15} /> Train
        </button>
        <button type="button" disabled={!trains.length} onClick={() => run((g) => removeTrain(g, line.id), "remove")}>
          <Minus size={15} /> Train
        </button>
        <button type="button" disabled={!trains.length} onClick={() => run((g) => reverseLine(g, line.id))}>
          <ArrowLeftRight size={15} /> Reverse
        </button>
        <button
          type="button"
          disabled={!line.loop && line.stations.length < 3}
          onClick={() => run((g) => setLoop(g, line.id, !line.loop))}
        >
          <Repeat size={15} /> {line.loop ? "Open loop" : "Make loop"}
        </button>
        <button
          type="button"
          className={confirmDelete ? "td-danger" : ""}
          onClick={() => {
            if (!confirmDelete) return setConfirmDelete(true);
            run((g) => deleteLine(g, line.id), "remove");
          }}
          onBlur={() => setConfirmDelete(false)}
        >
          <Trash size={15} /> {confirmDelete ? "Tap to confirm" : "Delete"}
        </button>
      </div>
      <p className="td-hint">Drag the bar at a line&apos;s end to extend it. Drag a track onto a station to add it in the middle.</p>
    </>
  );
}

function StationPanel({ game, stationId }: { game: GameState; stationId: number }) {
  const station = stationById(game, stationId);
  if (!station) return null;
  const routing = currentRouting(game);
  const groups = new Map<Shape, number>();
  for (const p of station.waiting) groups.set(p.dest, (groups.get(p.dest) ?? 0) + 1);
  const lines = linesAt(game, station.id);
  const level = crowdLevel(station.waiting.length);
  const select = useDispatcherGame.getState().select;

  return (
    <>
      <div className="td-panel-head">
        <ShapeIcon shape={station.shape} size={22} />
        <h2 id="td-panel-title">{SHAPE_NAMES[station.shape]} station</h2>
      </div>
      <p className="td-panel-sub">
        {station.remote ? "Remote suburb, low demand" : station.demand > 1 ? "In a busy district" : "Ordinary street"}
      </p>

      <h3>Crowding</h3>
      <div className={`td-crowd td-crowd-${level}`}>
        <span className="td-crowd-bar">
          <span style={{ width: `${Math.min(1, station.waiting.length / CRITICAL_AT) * 100}%` }} />
        </span>
        <span className="td-num">
          {station.waiting.length}/{CRITICAL_AT}
        </span>
        <span>{CROWD_NAMES[level]}</span>
      </div>
      {station.overflow > 0 && (
        <p className="td-alert">Overflowing: {Math.ceil(OVERFLOW_SECONDS - station.overflow)} s until the network shuts down.</p>
      )}

      <h3>Waiting for</h3>
      {groups.size ? (
        <ul className="td-wait">
          {[...groups].map(([shape, n]) => {
            const ok = waitCost(routing, shape, station.id) < Infinity;
            return (
              <li key={shape} className={ok ? "" : "td-stuck"}>
                <ShapeIcon shape={shape} size={15} filled />
                <span>
                  {n} to {SHAPE_NAMES[shape]}
                </span>
                <span className="td-muted">{ok ? "has a route" : "no route yet"}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="td-muted">Nobody is waiting.</p>
      )}

      <h3>Lines here</h3>
      {lines.length ? (
        <div className="td-line-tags">
          {lines.map((l) => (
            <button
              key={l.id}
              type="button"
              className="td-line-tag"
              style={{ "--chip": LINE_COLORS[l.color] } as React.CSSProperties}
              onClick={() => select({ kind: "line", id: l.id })}
            >
              {LINE_NAMES[l.color]}
            </button>
          ))}
        </div>
      ) : (
        <p className="td-muted">Not connected. Drag from here to another station to draw a line.</p>
      )}
    </>
  );
}

/** Details for the selected line or station: a card on wide screens, a sheet on phones. */
export function SidePanel() {
  const selection = useDispatcherGame((s) => s.selection);
  const game = useDispatcherGame((s) => s.game);
  // Re-render a few times a second so counts stay current.
  useDispatcherGame((s) => s.hud?.tick);
  if (!selection || !game) return null;
  return (
    <aside className="td-panel" aria-labelledby="td-panel-title">
      <button type="button" className="td-panel-close" aria-label="Close" onClick={() => useDispatcherGame.getState().select(null)}>
        <X size={18} />
      </button>
      {selection.kind === "line" ? (
        <LinePanel key={selection.id} game={game} lineId={selection.id} />
      ) : (
        <StationPanel game={game} stationId={selection.id} />
      )}
    </aside>
  );
}
