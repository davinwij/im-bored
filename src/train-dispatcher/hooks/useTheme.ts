"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useDispatcherSettings } from "../store/settingsStore";

function systemDark() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Resolves the theme setting and puts it on <html> for as long as the game is on screen. */
export function useTheme(): "light" | "dark" {
  const setting = useDispatcherSettings((s) => s.theme);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setDark(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const theme = setting === "system" ? (dark || systemDark() ? "dark" : "light") : setting;

  useLayoutEffect(() => {
    document.documentElement.dataset.dispatcher = theme;
  }, [theme]);
  useLayoutEffect(() => () => void delete document.documentElement.dataset.dispatcher, []);
  return theme;
}
