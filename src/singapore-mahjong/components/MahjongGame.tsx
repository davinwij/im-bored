"use client";

import { ArrowDownUp, ArrowLeft, ArrowRight, BookOpen, Lightbulb, RotateCcw, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { LEVELS } from "../data/levels";
import { kindOf } from "../data/tiles";
import { hint } from "../engine/ai/aiPlayer";
import { playSound } from "../hooks/useSound";
import { useAnnouncements, useTurnManager } from "../hooks/useTurnManager";
import { HUMAN, useMahjongGame } from "../store/gameStore";
import { useMahjongSettings } from "../store/settingsStore";
import type { Action, TileId } from "../types/mahjong";
import { ActionBar } from "./ActionBar";
import { GameResult } from "./GameResult";
import { MahjongTable } from "./MahjongTable";
import { Melds } from "./Melds";
import { PlayerHand, handOrder, sortHand } from "./PlayerHand";

interface Props {
  paused: boolean;
  onMenu: () => void;
  onSettings: () => void;
  onRules: () => void;
}

/** How long the winning tile stays on view before the result appears. */
const RESULT_DELAY_MS = 1200;

export function MahjongGame({ paused, onMenu, onSettings, onRules }: Props) {
  const view = useMahjongGame((s) => s.view);
  const match = useMahjongGame((s) => s.match);
  const level = useMahjongGame((s) => s.level);
  const styles = useMahjongGame((s) => s.styles);
  const waiting = useMahjongGame((s) => s.waiting);
  const { autoSort, sortMode, hints } = useMahjongSettings();
  const [picked, setSelected] = useState<TileId | null>(null);
  const [custom, setCustom] = useState<TileId[] | null>(null);
  const [advice, setAdvice] = useState<{ view: unknown; text: string; action: Action } | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const call = useAnnouncements();
  useTurnManager(paused || leaving);

  const over = !!view?.result;
  useEffect(() => {
    if (!over) return;
    const id = setTimeout(() => setResultOpen(true), RESULT_DELAY_MS);
    return () => {
      clearTimeout(id);
      setResultOpen(false);
    };
  }, [over]);

  if (!view || !match) return null;

  const me = view.players[HUMAN];
  // With auto-sort off, the hand keeps the order the player gave it.
  const manual = autoSort ? null : (custom ?? sortHand(view.hand, sortMode));
  const tiles = handOrder(view.hand, view.drawn, sortMode, manual);
  const selected = picked !== null && view.hand.includes(picked) ? picked : null;
  const suggestion = advice?.view === view ? advice : null;
  const suggestedTile = suggestion?.action.type === "discard" ? suggestion.action.tile : null;
  const suggested =
    suggestedTile === null ? null : (tiles.find((t) => kindOf(t) === kindOf(suggestedTile)) ?? null);

  const act = (action: Action) => {
    if (useMahjongGame.getState().act(action)) setSelected(null);
  };
  const discard = (tile: TileId) => act({ type: "discard", tile });
  const canDiscard = (tile: TileId) => view.legal.some((a) => a.type === "discard" && a.tile === tile);
  const tap = (tile: TileId) => {
    if (tile === selected && canDiscard(tile)) return discard(tile);
    playSound("select");
    setSelected(tile === selected ? null : tile);
  };
  const move = (by: number) => {
    const from = tiles.indexOf(selected!);
    const to = from + by;
    if (from < 0 || to < 0 || to >= tiles.length) return;
    const next = [...tiles];
    [next[from], next[to]] = [next[to], next[from]];
    setCustom(next);
  };

  const restart = () => {
    setSelected(null);
    setCustom(null);
    useMahjongGame.getState().start(match.mode);
  };
  const next = () => {
    setSelected(null);
    setCustom(null);
    useMahjongGame.getState().nextRound();
  };

  const status = view.result
    ? "Round over"
    : view.legal.some((a) => a.type === "discard")
      ? "Your turn: discard a tile"
      : view.legal.length && view.phase === "claim"
        ? "You may claim the discard"
        : view.turn === HUMAN
          ? "Your turn"
          : "Waiting for the other players";

  return (
    <div className="mj-game">
      <div className="mj-bar">
        <button
          type="button"
          className="mj-back"
          aria-label="Back to the Mahjong menu"
          onClick={() => (view.result ? onMenu() : setLeaving(true))}
        >
          <ArrowLeft size={20} />
        </button>
        <h1>
          Mahjong
          <span>
            {match.mode === "quick" ? "Quick Match" : match.mode === "tournament" ? "Tournament" : "Practice"} ·{" "}
            {LEVELS[level].name}
          </span>
        </h1>
        <Button iconOnly aria-label="How to play" onClick={onRules}>
          <BookOpen size={18} />
        </Button>
        <Button iconOnly aria-label="Settings" onClick={onSettings}>
          <Settings size={18} />
        </Button>
      </div>

      {leaving && (
        <div className="mj-confirm" role="alertdialog" aria-label="Leave this match?">
          <span>Leave this match? It will not be recorded.</span>
          <Button variant="primary" onClick={onMenu}>
            Leave
          </Button>
          <Button onClick={() => setLeaving(false)}>Stay</Button>
        </div>
      )}

      <MahjongTable
        view={view}
        match={match}
        styles={styles}
        // Never during a claim: it would show which opponent is able to take the tile.
        thinking={waiting === HUMAN || view.phase === "claim" ? null : waiting}
        call={call}
      />

      <section className="mj-dock" aria-label="You">
        <div className="mj-me" data-active={(view.turn === HUMAN && !over) || undefined}>
          <span className="mj-wind">{["東", "南", "西", "北"][me.wind]}</span>
          {view.dealer === HUMAN && <span className="mj-dealer">Dealer</span>}
          <strong>You</strong>
          <span className="mj-score">{match.scores[HUMAN]}</span>
          <p aria-live="polite">{status}</p>
        </div>
        <Melds melds={me.melds} flowers={me.flowers} size="sm" />
        <PlayerHand tiles={tiles} drawn={view.drawn} selected={selected} suggested={suggested} onTap={tap} />

        {suggestion && <p className="mj-advice">{suggestion.text}</p>}
        <ActionBar
          view={view}
          canDiscard={selected !== null && canDiscard(selected)}
          onDiscard={() => discard(selected!)}
          onAction={act}
          suggested={suggestion?.action.type ?? null}
        />

        <div className="mj-tools">
          {!autoSort && (
            <>
              <Button iconOnly aria-label="Move tile left" disabled={selected === null} onClick={() => move(-1)}>
                <ArrowLeft size={16} />
              </Button>
              <Button iconOnly aria-label="Move tile right" disabled={selected === null} onClick={() => move(1)}>
                <ArrowRight size={16} />
              </Button>
              <Button onClick={() => setCustom(sortHand(view.hand, sortMode))}>
                <ArrowDownUp size={16} /> Sort
              </Button>
            </>
          )}
          {match.mode === "practice" && hints && view.legal.length > 0 && (
            <Button
              onClick={() => {
                const h = hint(view);
                if (h) setAdvice({ view, ...h });
              }}
            >
              <Lightbulb size={16} /> Hint
            </Button>
          )}
          {match.mode === "practice" && (
            <Button onClick={restart}>
              <RotateCcw size={16} /> Restart
            </Button>
          )}
          {over && !resultOpen && (
            <Button variant="primary" onClick={() => setResultOpen(true)}>
              Show result
            </Button>
          )}
        </div>
      </section>

      <GameResult
        open={resultOpen && !paused}
        result={view.result}
        view={view}
        match={match}
        onClose={() => setResultOpen(false)}
        onAgain={restart}
        onNext={next}
        onMenu={onMenu}
      />
    </div>
  );
}
