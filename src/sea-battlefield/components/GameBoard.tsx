"use client";

import { AnimatePresence, motion, useAnimate } from "framer-motion";
import { Play } from "lucide-react";
import { useEffect, useState, type MouseEvent } from "react";
import { Button } from "@/components/Button";
import { launch } from "../hooks/useGame";
import { BOARD_SIZE, CELL_COUNT } from "../lib/gameLogic";
import { gridPlace } from "../lib/placement";
import { attackerOf, useSeaGame } from "../store/gameStore";
import type { Side } from "../types/game";
import { AttackFeedback } from "./AttackFeedback";
import { BoardCell } from "./BoardCell";
import { CoordinateLabels } from "./CoordinateLabels";
import { moveWithArrows } from "./moveWithArrows";
import { ShipDestroyedModal } from "./ShipDestroyedModal";
import { ShipSilhouette } from "./ShipSilhouette";

const INDEXES = Array.from({ length: CELL_COUNT }, (_, i) => i);

/** The turret under the enemy board. It turns toward your latest shot. */
function Launcher() {
  const aim = useSeaGame((s) =>
    s.turn === "player" && s.target !== null ? s.target : s.log.findLast((e) => e.by === "player")?.index,
  );
  const firing = useSeaGame((s) => s.turn === "player" && s.target !== null);
  const across = aim === undefined ? 0 : (aim % BOARD_SIZE) + 0.5 - BOARD_SIZE / 2;
  const up = aim === undefined ? 1 : BOARD_SIZE - Math.floor(aim / BOARD_SIZE) + 0.5;
  const degrees = (Math.atan2(across, up) * 180) / Math.PI;

  return (
    <div className="launcher" data-firing={firing || undefined} aria-hidden="true">
      <span className="launcher-base">
        <span className="launcher-barrel" style={{ rotate: `${degrees}deg` }} />
      </span>
    </div>
  );
}

export function GameBoard({ side }: { side: Side }) {
  const matchId = useSeaGame((s) => s.matchId);
  const status = useSeaGame((s) => s.status);
  const yourTurn = useSeaGame((s) => s.turn === "player" && !s.spent && s.target === null);
  const fleet = useSeaGame((s) => s[side].fleet);
  const cells = useSeaGame((s) => s[side].cells);
  const sinking = useSeaGame((s) => s.log.findLast((e) => e.sunk && e.by === attackerOf(side)));
  const [earlier] = useState(sinking);
  const [field, animate] = useAnimate<HTMLDivElement>();
  const enemy = side === "enemy";
  const isSunk = (index: number) => cells[index] === "sunk";
  // Your ships are always drawn. The AI's stay secret until destroyed, or until the match is lost.
  const shown = fleet.filter((ship) => !enemy || isSunk(ship.cells[0]) || status === "lost");
  const afloat = fleet.filter((ship) => !isSunk(ship.cells[0])).length;

  // A destroyed ship shakes its board.
  useEffect(() => {
    if (sinking && sinking !== earlier) animate(field.current, { x: [0, -9, 8, -5, 3, 0] }, { duration: 0.45 });
  }, [sinking, earlier, animate, field]);

  const onClick = (event: MouseEvent) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-index]");
    if (enemy && cell) launch(Number(cell.dataset.index));
  };

  return (
    <div className="board-area" data-side={side}>
      <h2 className="board-title">
        {enemy ? "Enemy waters" : "Your fleet"}
        <span>
          {afloat} of {fleet.length} ships afloat
        </span>
      </h2>

      <div className="sea-board">
        <span />
        <CoordinateLabels axis="columns" />
        <CoordinateLabels axis="rows" />

        <div ref={field} className="sea-field">
          <motion.div
            key={matchId}
            role="group"
            aria-label={enemy ? "Enemy waters. Arrow keys move, Enter fires." : "Your fleet"}
            className="sea-grid"
            data-live={enemy && status === "playing" && yourTurn}
            onClick={onClick}
            onKeyDown={moveWithArrows}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
          >
            {INDEXES.map((index) => (
              <BoardCell key={index} side={side} index={index} />
            ))}
          </motion.div>

          <div className="sea-wrecks">
            {shown.map((ship) => (
              <motion.div
                key={`${matchId}-${ship.id}`}
                className="wreck"
                data-sunk={isSunk(ship.cells[0])}
                data-revealed={(enemy && !isSunk(ship.cells[0])) || undefined}
                style={gridPlace(ship)}
                initial={enemy ? { opacity: 0, scale: 1.4 } : false}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.25, type: "spring", stiffness: 260, damping: 17 }}
              >
                <ShipSilhouette id={ship.id} orientation={ship.orientation} />
              </motion.div>
            ))}
          </div>

          <AttackFeedback key={`feedback-${matchId}`} side={side} />
          <ShipDestroyedModal key={`banner-${matchId}`} side={side} />

          <AnimatePresence>
            {status === "paused" && (
              <motion.div className="sea-paused" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <p className="font-display text-2xl font-extrabold">Match paused</p>
                <Button variant="primary" onClick={() => useSeaGame.getState().resume()}>
                  <Play className="size-4" fill="currentColor" />
                  Resume
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {enemy ? <Launcher /> : <div className="launcher" />}
    </div>
  );
}
