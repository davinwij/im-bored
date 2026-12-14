"use client";

import { useLayoutEffect } from "react";

/** Puts the Plinko palette on <html> for as long as the game is on screen. */
export function useTheme() {
  useLayoutEffect(() => {
    document.documentElement.dataset.plinko = "";
    return () => {
      delete document.documentElement.dataset.plinko;
    };
  }, []);
}
