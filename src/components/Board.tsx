"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Play } from "lucide-react";
import { useMemo, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { DIFFICULTIES } from "@/game/difficulty";
import { useGame } from "@/store/game";
import { Button } from "./Button";
import { Tile } from "./Tile";
import { useBoardLayout } from "./useBoardLayout";
import { useTileGestures } from "./useTileGestures";

export function Board() {
  const difficulty = useGame((s) => s.difficulty);
  const gameId = useGame((s) => s.gameId);
  const status = useGame((s) => s.status);
  const { name, rows, cols } = DIFFICULTIES[difficulty];
  const frame = useRef<HTMLDivElement>(null);
  const { tileSize, sideways } = useBoardLayout(frame, rows, cols);
  const gestures = useTileGestures();
  const across = sideways ? rows : cols;

  const tiles = useMemo(
    () =>
      Array.from({ length: rows * cols }, (_, position) => {
        const x = position % across;
        const y = Math.floor(position / across);
        // Sideways, screen column x shows board row x.
        const index = sideways ? x * cols + y : position;
        return { index, position, delayMs: (x + y) * 11 };
      }),
    [rows, cols, across, sideways],
  );

  /** Arrow keys move between tiles and F flags. Enter and Space click natively. */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const tile = event.target as HTMLElement;
    if (tile.dataset.position === undefined) return;
    const position = Number(tile.dataset.position);

    if (event.key.toLowerCase() === "f" && !event.metaKey && !event.ctrlKey) {
      useGame.getState().toggleFlag(Number(tile.dataset.index));
      return;
    }
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();

    const column = position % across;
    if (event.key === "ArrowLeft" && column === 0) return;
    if (event.key === "ArrowRight" && column === across - 1) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -across, ArrowDown: across }[event.key] ?? 0;
    const next = event.currentTarget.querySelector<HTMLElement>(`[data-position="${position + step}"]`);
    if (!next) return;
    // Only one tile is in the tab order at a time.
    tile.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  };

  return (
    <div className="relative w-full min-w-0">
      <div ref={frame} className="board-scroll">
        <AnimatePresence mode="wait">
          {tileSize > 0 && (
            <motion.div
              key={gameId}
              className="board-tray"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                x: status === "lost" ? [0, -11, 10, -7, 5, -2, 0] : 0,
              }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
              transition={{ type: "spring", stiffness: 300, damping: 28, x: { type: "tween", duration: 0.5 } }}
            >
              <div
                role="group"
                aria-label={`${name} minefield. Arrow keys move, Enter reveals, F flags.`}
                className="board"
                data-status={status}
                data-large={rows * cols > 81}
                data-live={status === "ready" || status === "playing"}
                style={{ "--tile-size": `${tileSize}px`, gridTemplateColumns: `repeat(${across}, var(--tile-size))` } as CSSProperties}
                onKeyDown={onKeyDown}
                {...gestures}
              >
                {tiles.map((tile) => (
                  <Tile key={tile.index} {...tile} size={tileSize} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {status === "paused" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 grid place-items-center"
          >
            <div className="flex flex-col items-center gap-3 rounded-3xl border border-line bg-surface px-10 py-6 shadow-pop">
              <p className="font-display text-2xl font-extrabold">Game paused</p>
              <Button variant="primary" onClick={() => useGame.getState().resume()}>
                <Play className="size-4" fill="currentColor" />
                Resume
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
