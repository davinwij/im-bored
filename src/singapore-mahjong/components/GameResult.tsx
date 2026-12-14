"use client";

import { animate, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { tileName } from "../data/tiles";
import { rankOfSeat, type Match } from "../engine/scoring/match";
import { HUMAN, PLAYER_NAMES } from "../store/gameStore";
import { useMahjongSettings } from "../store/settingsStore";
import type { PlayerView, RoundResult, Winner } from "../types/mahjong";
import { MahjongTile } from "./MahjongTile";
import { Melds } from "./Melds";

const METHODS = { selfDraw: "by self-draw", discard: "on a discard", robKong: "by robbing a Kong" };

function CountUp({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const still = useMahjongSettings((s) => s.animations !== "full") || reduced;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (still) return;
    const controls = animate(0, value, { duration: 0.7, onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [value, still]);
  return <>{still ? value : shown}</>;
}

function WinningHand({ winner }: { winner: Winner }) {
  const from = winner.from === null ? "" : ` from ${PLAYER_NAMES[winner.from]}`;
  // The hand holds the winning tile; show it apart at the end.
  const rest = winner.hand.filter((t) => t !== winner.tile);
  return (
    <section className="mj-win">
      <h3>
        {winner.seat === HUMAN ? "You win" : `${PLAYER_NAMES[winner.seat]} wins`} {METHODS[winner.method]}
        {from}
      </h3>
      <p className="mj-combo">{winner.score.name}</p>
      <div className="mj-result-hand">
        {rest.map((t) => (
          <MahjongTile key={t} tile={t} size="sm" />
        ))}
        <span className="mj-drawn" aria-label={`Winning tile: ${tileName(winner.tile)}`}>
          <MahjongTile tile={winner.tile} size="sm" marked />
        </span>
      </div>
      <Melds melds={winner.melds} flowers={winner.flowers} size="sm" />
      <table className="mj-breakdown">
        <tbody>
          {winner.score.items.map((item, i) => (
            <tr key={i}>
              <th scope="row">{item.label}</th>
              <td>{item.tai} Tai</td>
            </tr>
          ))}
          {winner.score.items.length === 0 && (
            <tr>
              <th scope="row">No Tai</th>
              <td>0 Tai</td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">
              Total{winner.score.limit || winner.score.items.reduce((s, i) => s + i.tai, 0) > winner.score.tai ? " (limit)" : ""}
            </th>
            <td>
              <CountUp value={winner.score.tai} /> Tai
            </td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}

interface Props {
  open: boolean;
  result: RoundResult | null;
  view: PlayerView | null;
  match: Match | null;
  onClose: () => void;
  onAgain: () => void;
  onNext: () => void;
  onMenu: () => void;
}

export function GameResult({ open, result, view, match, onClose, onAgain, onNext, onMenu }: Props) {
  return (
    <Modal open={open && !!result && !!match && !!view} onClose={onClose} labelledBy="mj-result-title">
      {result && match && view && (
        <div className="mj-result">
          <h2 id="mj-result-title">
            {match.finished && match.mode === "tournament"
              ? `Tournament over: you placed ${rankOfSeat(match.scores, HUMAN)} of 4`
              : result.type === "draw"
                ? "Drawn round"
                : result.winners.some((w) => w.seat === HUMAN)
                  ? "Hu! You win"
                  : "Round over"}
          </h2>
          {result.type === "win" ? (
            result.winners.map((w) => <WinningHand key={w.seat} winner={w} />)
          ) : (
            <p>
              The wall ran out: only the {view.ruleset.deadWall} tiles that are never drawn are left ({result.wallLeft} live
              tiles). No points change hands, and the dealer {view.ruleset.dealerRepeatsOnDraw ? "stays" : "passes on"}.
            </p>
          )}
          <table className="mj-standings">
            <thead>
              <tr>
                <th>Place</th>
                <th>Player</th>
                <th>This round</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {[0, 1, 2, 3]
                .sort((a, b) => match.scores[b] - match.scores[a])
                .map((seat) => (
                  <tr key={seat} data-you={seat === HUMAN || undefined}>
                    <td>{rankOfSeat(match.scores, seat)}</td>
                    <td>{PLAYER_NAMES[seat]}</td>
                    <td>{result.deltas[seat] > 0 ? `+${result.deltas[seat]}` : result.deltas[seat]}</td>
                    <td>{match.scores[seat]}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <div className="mj-result-buttons">
            {!match.finished && (
              <Button variant="primary" data-autofocus onClick={onNext}>
                Next Round
              </Button>
            )}
            {match.finished && (
              <Button variant="primary" data-autofocus onClick={onAgain}>
                Play Again
              </Button>
            )}
            <Button onClick={onMenu}>Back to Main Menu</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
