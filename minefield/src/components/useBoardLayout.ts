"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

/** Width taken by the padding and border around the grid. */
const FRAME_PX = 36;
/** Height taken by everything on the page that isn't the grid. */
const CHROME_PX = 380;
const LARGEST_TILE = 46;

/**
 * Chooses a tile size for the available space. `sideways` means rows and columns
 * are swapped on screen: neighbors stay neighbors, and wide boards fit a phone
 * with far less horizontal scrolling.
 */
export function useBoardLayout(frame: RefObject<HTMLDivElement | null>, rows: number, cols: number) {
  const [layout, setLayout] = useState({ tileSize: 0, sideways: false });

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;

    const touch = window.matchMedia("(pointer: coarse)");
    let frameWidth = -1;
    let screenHeight = 0;

    const measure = () => {
      // Phones resize the window when the address bar slides away during a
      // scroll. Resizing the board then makes scrolling stutter, so a touch
      // screen takes a new height only when the width changes too (rotation).
      if (!touch.matches || element.clientWidth !== frameWidth) {
        frameWidth = element.clientWidth;
        screenHeight = window.innerHeight;
      }
      const width = element.clientWidth - FRAME_PX;
      const sideways = cols > rows && width < 560;
      const across = sideways ? rows : cols;
      const down = sideways ? cols : rows;
      // 1.1 accounts for the gap between tiles.
      const fitWidth = width / (across * 1.1);
      const fitHeight = (screenHeight - CHROME_PX) / (down * 1.1);
      // Touch needs a bigger minimum than a mouse. Below it, the board scrolls.
      const smallest = touch.matches ? 28 : 22;
      const preferred = Math.min(fitWidth, Math.max(fitHeight, 26), LARGEST_TILE);
      const tileSize = Math.floor(Math.max(preferred, smallest));
      setLayout((old) =>
        old.tileSize === tileSize && old.sideways === sideways ? old : { tileSize, sideways },
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [frame, rows, cols]);

  return layout;
}
