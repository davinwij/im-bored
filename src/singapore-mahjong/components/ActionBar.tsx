"use client";

import { Button } from "@/components/Button";
import { kindOf } from "../data/tiles";
import type { Action, PlayerView } from "../types/mahjong";
import { MahjongTile } from "./MahjongTile";

const LABELS: Partial<Record<Action["type"], string>> = {
  win: "Hu",
  pong: "Pong",
  kong: "Kong",
  chow: "Chow",
  concealedKong: "Kong",
  addKong: "Kong",
  pass: "Pass",
};
const ORDER: Action["type"][] = ["win", "kong", "concealedKong", "addKong", "pong", "chow", "pass"];

/** The tiles that tell two buttons with the same name apart. */
function preview(view: PlayerView, action: Action) {
  if (action.type === "chow") return action.tiles;
  if (action.type === "addKong") return [action.tile];
  if (action.type === "concealedKong") return [view.hand.find((t) => kindOf(t) === action.kind)!];
  return [];
}

interface Props {
  view: PlayerView;
  canDiscard: boolean;
  onDiscard: () => void;
  onAction: (action: Action) => void;
  suggested: Action["type"] | null;
}

export function ActionBar({ view, canDiscard, onDiscard, onAction, suggested }: Props) {
  const calls = view.legal
    .filter((a) => ORDER.includes(a.type))
    .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
  const discarding = view.legal.some((a) => a.type === "discard");
  const claimed = view.phase === "claim" && calls.length > 0 && view.lastDiscard;
  return (
    <div className="mj-actions">
      {claimed && (
        <span className="mj-offer">
          <MahjongTile tile={view.lastDiscard!.tile} size="sm" marked /> Claim it?
        </span>
      )}
      {calls.map((action, i) => (
        <Button
          key={`${action.type}-${i}`}
          className="mj-action"
          data-kind={action.type}
          data-suggested={action.type === suggested || undefined}
          onClick={() => onAction(action)}
        >
          {LABELS[action.type]}
          <span aria-hidden="true" className="mj-preview">
            {preview(view, action).map((t) => (
              <MahjongTile key={t} tile={t} size="xs" />
            ))}
          </span>
        </Button>
      ))}
      {discarding && (
        <Button variant="primary" disabled={!canDiscard} onClick={onDiscard}>
          Discard
        </Button>
      )}
    </div>
  );
}
