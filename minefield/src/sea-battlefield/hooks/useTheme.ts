"use client";

import { useLayoutEffect } from "react";
import { useSeaSettings } from "../store/settingsStore";

/** Puts the chosen theme on <html> for as long as Sea Battlefield is on screen. */
export function useTheme() {
  const theme = useSeaSettings((s) => s.theme);

  useLayoutEffect(() => {
    document.documentElement.dataset.sea = theme;
    return () => {
      delete document.documentElement.dataset.sea;
    };
  }, [theme]);
}
