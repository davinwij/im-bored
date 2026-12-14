"use client";

import { useLayoutEffect } from "react";

/** Puts the mahjong palette on <html> for as long as the game is on screen. */
export function useTheme() {
  useLayoutEffect(() => {
    document.documentElement.dataset.mahjong = "";
    return () => {
      delete document.documentElement.dataset.mahjong;
    };
  }, []);
}
