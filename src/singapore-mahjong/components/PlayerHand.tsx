"use client";

import { motion } from "framer-motion";
import { kindOf, rankOf, suitOf } from "../data/tiles";
import type { SortMode } from "../store/settingsStore";
import type { TileId } from "../types/mahjong";
import { MahjongTile } from "./MahjongTile";

const sortKey = (mode: SortMode, tile: TileId) => {
  const kind = kindOf(tile);
  // By rank: all the ones, then all the twos, and honours at the end.
  if (mode === "rank" && kind < 27) return rankOf(kind) * 3 + suitOf(kind);
  return kind + (mode === "rank" ? 100 : 0);
};

export const sortHand = (tiles: TileId[], mode: SortMode) =>
  [...tiles].sort((a, b) => sortKey(mode, a) - sortKey(mode, b) || a - b);

/** The order to show: sorted with the new tile apart, or the player's own arrangement. */
export function handOrder(hand: TileId[], drawn: TileId | null, mode: SortMode, custom: TileId[] | null): TileId[] {
  if (custom) {
    const kept = custom.filter((t) => hand.includes(t));
    return [...kept, ...hand.filter((t) => !kept.includes(t))];
  }
  const rest = sortHand(
    hand.filter((t) => t !== drawn),
    mode,
  );
  return drawn !== null && hand.includes(drawn) ? [...rest, drawn] : rest;
}

interface Props {
  tiles: TileId[];
  drawn: TileId | null;
  selected: TileId | null;
  suggested: TileId | null;
  onTap: (tile: TileId) => void;
}

export function PlayerHand({ tiles, drawn, selected, suggested, onTap }: Props) {
  return (
    <div className="mj-hand" role="group" aria-label="Your hand">
      {tiles.map((tile) => (
        <motion.span
          key={tile}
          layout="position"
          initial={{ opacity: 0, y: -18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className={tile === drawn ? "mj-drawn" : undefined}
        >
          <MahjongTile
            tile={tile}
            size="lg"
            selected={tile === selected}
            marked={tile === suggested}
            onClick={() => onTap(tile)}
          />
        </motion.span>
      ))}
    </div>
  );
}
