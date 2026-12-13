"use client";

import { Dices, Eraser, RotateCw, Swords } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { Button } from "@/components/Button";
import { playSound } from "../hooks/useSound";
import { CELL_COUNT, coordinateName } from "../lib/gameLogic";
import { fits, gridPlace, shipAt } from "../lib/placement";
import { FLEET } from "../lib/shipGenerator";
import { useSeaGame } from "../store/gameStore";
import type { Orientation, ShipId } from "../types/game";
import { CoordinateLabels } from "./CoordinateLabels";
import { moveWithArrows } from "./moveWithArrows";
import { ShipSilhouette } from "./ShipSilhouette";

const INDEXES = Array.from({ length: CELL_COUNT }, (_, i) => i);

const firstWaiting = (placed: readonly { id: ShipId }[]) =>
  FLEET.find((type) => !placed.some((ship) => ship.id === type.id))?.id ?? null;

/** Before the battle: put your five ships where you want them. */
export function SetupScreen() {
  const fleet = useSeaGame((s) => s.own.fleet);
  const [selected, setSelected] = useState<ShipId | null>(() => firstWaiting(fleet));
  const [orientation, setOrientation] = useState<Orientation>("horizontal");
  const [pointed, setPointed] = useState<number | null>(null);
  const { placeShip, removeShip, randomizeFleet, clearFleet, startBattle } = useSeaGame.getState();

  const type = FLEET.find((ship) => ship.id === selected);
  const preview = type && pointed !== null ? shipAt(type, pointed, orientation) : null;
  const previewFits = preview !== null && fits(fleet, preview);
  const ready = fleet.length === FLEET.length;

  const rotate = () => setOrientation((o) => (o === "horizontal" ? "vertical" : "horizontal"));

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() === "r" && !event.metaKey && !event.ctrlKey) rotate();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  /** Takes a ship off the board so it can be put somewhere else. */
  const pickUp = (id: ShipId) => {
    const ship = fleet.find((s) => s.id === id);
    if (ship) setOrientation(ship.orientation);
    removeShip(id);
    setSelected(id);
  };

  const indexOf = (target: EventTarget) => {
    const cell = (target as HTMLElement).closest<HTMLElement>("[data-index]");
    return cell ? Number(cell.dataset.index) : null;
  };

  const onClick = (event: MouseEvent) => {
    const index = indexOf(event.target);
    if (index === null) return;
    const occupant = fleet.find((ship) => ship.cells.includes(index));
    if (occupant) {
      pickUp(occupant.id);
      playSound("click");
    } else if (selected && placeShip(selected, index, orientation)) {
      setSelected(firstWaiting(useSeaGame.getState().own.fleet));
      playSound("impact");
    }
  };

  // A finger has no hover, so the preview follows only a mouse or the keyboard.
  const onPointerOver = (event: PointerEvent) => {
    if (event.pointerType === "mouse") setPointed(indexOf(event.target));
  };

  return (
    <div className="setup">
      <div className="board-area">
        <div className="sea-board">
          <span />
          <CoordinateLabels axis="columns" />
          <CoordinateLabels axis="rows" />
          <div className="sea-field">
            <div
              role="group"
              aria-label="Your waters. Arrow keys move, Enter places a ship, R rotates."
              className="sea-grid"
              data-live="true"
              onClick={onClick}
              onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => moveWithArrows(event)}
              onPointerOver={onPointerOver}
              onPointerLeave={() => setPointed(null)}
              onFocus={(event) => event.target.matches(":focus-visible") && setPointed(indexOf(event.target))}
              onContextMenu={(event) => {
                event.preventDefault();
                rotate();
              }}
            >
              {INDEXES.map((index) => {
                const occupant = fleet.find((ship) => ship.cells.includes(index));
                return (
                  <button
                    key={index}
                    type="button"
                    className="cell"
                    data-index={index}
                    data-state="unknown"
                    data-preview={preview?.cells.includes(index) ? (previewFits ? "ok" : "bad") : undefined}
                    aria-label={`${coordinateName(index)}: ${occupant ? occupant.name : "empty"}`}
                    tabIndex={index === 0 ? 0 : -1}
                  />
                );
              })}
            </div>
            <div className="sea-wrecks">
              {fleet.map((ship) => (
                <motion.div
                  key={`${ship.id}-${ship.row}-${ship.col}-${ship.orientation}`}
                  className="wreck"
                  style={gridPlace(ship)}
                  initial={{ opacity: 0, scale: 1.25 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <ShipSilhouette id={ship.id} orientation={ship.orientation} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <section aria-label="Your ships" className="panel">
        <div>
          <h2 className="font-display text-xl font-extrabold">Place your fleet</h2>
          <p className="mt-1 text-sm text-muted">
            Pick a ship, then a square. Pick a placed ship to move it.
          </p>
        </div>

        <ul className="dock">
          {FLEET.map((ship) => {
            const placed = fleet.some((s) => s.id === ship.id);
            return (
              <li key={ship.id}>
                <button
                  type="button"
                  aria-pressed={selected === ship.id}
                  data-placed={placed}
                  onClick={() => (placed ? pickUp(ship.id) : setSelected(ship.id))}
                >
                  <span className="dock-ship" style={{ width: `${ship.size * 20}%` }}>
                    <ShipSilhouette id={ship.id} />
                  </span>
                  <span className="dock-name">{ship.name}</span>
                  <span className="dock-note">{placed ? "Placed" : `${ship.size} squares`}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="grid grid-cols-3 gap-2 [&_button]:gap-1.5! [&_button]:px-1! [&_svg]:shrink-0">
          <Button onClick={rotate} title="Rotate (R)">
            <RotateCw className="size-4" />
            Rotate
          </Button>
          <Button
            onClick={() => {
              randomizeFleet();
              setSelected(null);
            }}
          >
            <Dices className="size-4" />
            Random
          </Button>
          <Button
            disabled={fleet.length === 0}
            onClick={() => {
              clearFleet();
              setSelected(FLEET[0].id);
            }}
          >
            <Eraser className="size-4" />
            Clear
          </Button>
        </div>
        <p className="text-center text-sm text-muted">
          Ships lie <strong className="text-ink">{orientation === "horizontal" ? "across" : "down"}</strong>.
        </p>

        <Button variant="primary" className="h-12 w-full" disabled={!ready} onClick={startBattle}>
          <Swords className="size-5" />
          {ready ? "Start battle" : `Place ${FLEET.length - fleet.length} more`}
        </Button>
      </section>
    </div>
  );
}
