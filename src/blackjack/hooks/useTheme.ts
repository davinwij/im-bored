"use client";

import { useLayoutEffect } from "react";
import { useBjSettings } from "../store/settingsStore";

/** Puts the chosen table theme on <html> for as long as Blackjack is on screen. */
export function useTheme() {
  const theme = useBjSettings((s) => s.theme);

  useLayoutEffect(() => {
    document.documentElement.dataset.bj = theme;
    return () => {
      delete document.documentElement.dataset.bj;
    };
  }, [theme]);
}
