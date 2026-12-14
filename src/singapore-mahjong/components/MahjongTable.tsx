"use client";

import { AnimatePresence, motion } from "framer-motion";
import { WIND_NAMES } from "../data/tiles";
import { PERSONALITIES } from "../data/levels";
import type { Match } from "../engine/scoring/match";
import { HUMAN, PLAYER_NAMES } from "../store/gameStore";
import type { Personality, PlayerView, Seat } from "../types/mahjong";
import { MahjongTile } from "./MahjongTile";
import { Melds } from "./Melds";
import { Wall } from "./Wall";

/** East AI at the top, North AI on the left, West AI on the right. */
const POSITIONS: { seat: Seat; area: string }[] = [
  { seat: 0, area: "top" },
  { seat: 3, area: "left" },
  { seat: 2, area: "right" },
];

interface Props {
  view: PlayerView;
  match: Match;
  styles: Personality[];
  /** The AI seat that is deciding. */
  thinking: Seat | null;
  call: { seat: Seat; text: string; id: number } | null;
}

function Badges({ view, seat }: { view: PlayerView; seat: Seat }) {
  return (
    <>
      <span className="mj-wind" title={`${WIND_NAMES[view.players[seat].wind]} seat`}>
        {["東", "南", "西", "北"][view.players[seat].wind]}
      </span>
      {view.dealer === seat && <span className="mj-dealer">Dealer</span>}
    </>
  );
}

function OpponentHand({ view, seat, match, styles, thinking }: Omit<Props, "call"> & { seat: Seat }) {
  const player = view.players[seat];
  const active = view.turn === seat && view.phase !== "over";
  return (
    <section className="mj-seat" data-active={active || undefined} aria-label={PLAYER_NAMES[seat]}>
      <header>
        <Badges view={view} seat={seat} />
        <strong>{PLAYER_NAMES[seat]}</strong>
        <span className="mj-score">{match.scores[seat]}</span>
      </header>
      <p className="mj-style">{PERSONALITIES[styles[seat]].name}</p>
      <div className="mj-backs" aria-label={`${player.handCount} concealed tiles`}>
        <span className="mj-stack" aria-hidden="true">
          {Array.from({ length: player.handCount }, (_, i) => (
            <MahjongTile key={i} size="xs" />
          ))}
        </span>
        <span className="mj-count">{player.handCount} tiles</span>
      </div>
      <Melds melds={player.melds} flowers={player.flowers} />
      <p className="mj-status" aria-live="polite">
        {thinking === seat ? (
          <span className="mj-thinking">
            Thinking<i>.</i>
            <i>.</i>
            <i>.</i>
          </span>
        ) : active ? (
          "Their turn"
        ) : (
          " "
        )}
      </p>
    </section>
  );
}

function DiscardPile({ view, seat }: { view: PlayerView; seat: Seat }) {
  const last = view.lastDiscard?.from === seat ? view.lastDiscard.tile : null;
  return (
    <div className="mj-pile">
      <h3>{PLAYER_NAMES[seat]}</h3>
      <div>
        <AnimatePresence initial={false}>
          {view.players[seat].discards.map((tile) => (
            <motion.span
              key={tile}
              initial={{ opacity: 0, y: -14, scale: 1.25 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.2 }}
            >
              <MahjongTile tile={tile} size="sm" marked={tile === last} />
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function MahjongTable(props: Props) {
  const { view, match, call } = props;
  const rounds = match.rounds > 1 ? `Round ${Math.min(match.played + (view.result ? 0 : 1), match.rounds)} of ${match.rounds}` : "";
  return (
    <div className="mj-table">
      {POSITIONS.map(({ seat, area }) => (
        <div key={seat} style={{ gridArea: area }}>
          <OpponentHand {...props} seat={seat} />
        </div>
      ))}
      <div className="mj-center">
        <Wall view={view} />
        <div className="mj-info">
          <span>{WIND_NAMES[view.roundWind]} round</span>
          {rounds && <span>{rounds}</span>}
          <span>
            Wall <strong>{view.wallLeft}</strong>
          </span>
        </div>
        <div className="mj-piles">
          {([0, 3, 2, HUMAN] as Seat[]).map((seat) => (
            <DiscardPile key={seat} view={view} seat={seat} />
          ))}
        </div>
        <AnimatePresence>
          {call && (
            <motion.div
              key={call.id}
              className="mj-call"
              role="status"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.15 }}
              transition={{ type: "spring", stiffness: 380, damping: 22 }}
            >
              <strong>{call.text}</strong>
              <span>{PLAYER_NAMES[call.seat]}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
