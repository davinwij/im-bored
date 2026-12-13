"use client";

import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { useGame } from "@/store/game";
import { useSettings } from "@/store/settings";

const LONG_PRESS_MS = 380;
/** A finger that moves further than this is scrolling, not pressing. */
const MOVE_TOLERANCE_PX = 10;
/** A repeat of the same action on the same tile within this time is an accidental double click. */
const DOUBLE_CLICK_MS = 300;

function tileIndex(target: EventTarget): number | null {
  const tile = (target as HTMLElement).closest<HTMLElement>("[data-index]");
  return tile ? Number(tile.dataset.index) : null;
}

/**
 * Event handlers for the whole board:
 * mouse: click reveals, right click flags.
 * touch and pen: tap reveals, long press flags.
 * The `clickFlags` setting swaps the two. The first click on a new board always
 * reveals, clicking an open number always quick reveals, and the keyboard
 * (Enter reveals, F flags) is not affected.
 */
export function useTileGestures() {
  const press = useRef<{ x: number; y: number; timer: number } | null>(null);
  const pointer = useRef("mouse");
  const swallowClick = useRef(false);
  const lastAction = useRef({ key: "", at: 0 });

  const cancelPress = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };
  useEffect(() => cancelPress, []);

  /** The main button is click or tap; the other is right click or long press. */
  const actionFor = (main: boolean, index: number): "activate" | "toggleFlag" => {
    const { cells, minesPlaced } = useGame.getState();
    const cell = cells[index];
    if (cell?.revealed) return "activate";
    // Until the first reveal there is nothing to flag, so any click reveals.
    if (!minesPlaced && !cell?.flagged) return "activate";
    return main !== useSettings.getState().clickFlags ? "activate" : "toggleFlag";
  };

  const perform = (action: "activate" | "toggleFlag", index: number) => {
    const key = `${useGame.getState().gameId}:${action}:${index}`;
    const now = performance.now();
    if (lastAction.current.key === key && now - lastAction.current.at < DOUBLE_CLICK_MS) return;
    lastAction.current = { key, at: now };
    useGame.getState()[action](index);
  };

  return {
    onPointerDown: (event: PointerEvent) => {
      pointer.current = event.pointerType;
      swallowClick.current = false;
      cancelPress();
      const index = tileIndex(event.target);
      if (event.pointerType === "mouse" || index === null) return;

      press.current = {
        x: event.clientX,
        y: event.clientY,
        timer: window.setTimeout(() => {
          press.current = null;
          const { cells, status } = useGame.getState();
          const hidden = (status === "ready" || status === "playing") && !cells[index]?.revealed;
          if (!hidden) return;
          // Lifting the finger fires a click, which must not act a second time.
          swallowClick.current = true;
          perform(actionFor(false, index), index);
          navigator.vibrate?.(25);
        }, LONG_PRESS_MS),
      };
    },
    onPointerMove: (event: PointerEvent) => {
      const start = press.current;
      if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > MOVE_TOLERANCE_PX) {
        cancelPress();
      }
    },
    onPointerUp: cancelPress,
    onPointerCancel: cancelPress,
    onPointerLeave: cancelPress,
    onClick: (event: MouseEvent) => {
      if (swallowClick.current) {
        swallowClick.current = false;
        return;
      }
      const index = tileIndex(event.target);
      // `detail` is 0 when Enter or Space clicked the tile.
      if (index !== null) perform(event.detail === 0 ? "activate" : actionFor(true, index), index);
    },
    onContextMenu: (event: MouseEvent) => {
      event.preventDefault();
      // Some touch browsers send this on long press, which the timer already handles.
      if (pointer.current !== "mouse") return;
      const index = tileIndex(event.target);
      if (index !== null) perform(actionFor(false, index), index);
    },
  };
}
