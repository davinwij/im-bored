"use client";

import { Container, Gift, Spline, TrainFront } from "lucide-react";
import { LINE_COLORS, LINE_NAMES, MAX_LINES } from "../engine/constants";
import { useDispatcherGame } from "../store/gameStore";

/** Lines, trains and tokens at a glance, plus the upgrade button. */
export function BottomBar() {
  const hud = useDispatcherGame((s) => s.hud);
  const game = useDispatcherGame((s) => s.game);
  const selection = useDispatcherGame((s) => s.selection);
  if (!hud || !game) return null;
  const byColor = new Map(game.lines.map((l) => [l.color, l]));
  const allowed = hud.linesAllowed;
  const store = useDispatcherGame.getState;

  return (
    <footer className="td-bar">
      <div className="td-lines" role="group" aria-label="Lines">
        {Array.from({ length: MAX_LINES }, (_, c) => {
          const line = byColor.get(c);
          const usable = line || c < allowed;
          const free = !line && usable;
          const selected = line && selection?.kind === "line" && selection.id === line.id;
          return (
            <button
              key={c}
              type="button"
              className={`td-chip ${line ? "td-chip-used" : free ? "td-chip-free" : "td-chip-locked"} ${selected ? "td-chip-selected" : ""}`}
              style={{ "--chip": LINE_COLORS[c] } as React.CSSProperties}
              disabled={!line}
              aria-label={line ? `${LINE_NAMES[c]} line, ${line.stations.length} stations` : free ? `${LINE_NAMES[c]} line free` : "Locked line"}
              onClick={() => line && store().select(selected ? null : { kind: "line", id: line.id })}
            />
          );
        })}
      </div>
      <div className="td-res" title="Trains in the depot / owned">
        <TrainFront size={17} aria-hidden="true" />
        <span className="td-num">{hud.trainsFree}</span>
        <span className="td-res-of">/{hud.trainsTotal}</span>
        <span className="sr-only">trains free</span>
      </div>
      <div className="td-res" title="Bridge or tunnel tokens free / owned">
        <Spline size={17} aria-hidden="true" />
        <span className="td-num">{hud.crossingsFree}</span>
        <span className="td-res-of">/{hud.crossingsTotal}</span>
        <span className="sr-only">crossing tokens free</span>
      </div>
      <div className="td-res" title="Carriages to fit (+capacity)">
        <Container size={17} aria-hidden="true" />
        <span className="td-num">{hud.carriages}</span>
        <span className="sr-only">carriages</span>
      </div>
      <button
        type="button"
        className={`td-upgrade ${hud.offers ? "td-upgrade-ready" : ""}`}
        disabled={!hud.offers}
        onClick={() => store().setOfferOpen(true)}
        aria-label={hud.offers ? `Choose an upgrade (${hud.offers} waiting)` : "No upgrade waiting. One comes every 5 weeks."}
        title={hud.offers ? "Choose an upgrade" : "An upgrade arrives every 5 weeks"}
      >
        <Gift size={17} aria-hidden="true" />
        <span className="td-upgrade-text">Upgrade</span>
        {hud.offers > 0 && <span className="td-badge">{hud.offers}</span>}
      </button>
    </footer>
  );
}
