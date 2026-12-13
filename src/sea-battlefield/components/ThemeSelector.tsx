"use client";

import { SEA_THEMES } from "../lib/themes";
import { useSeaSettings } from "../store/settingsStore";

/** `compact` shows color dots only, for the main menu. */
export function ThemeSelector({ compact = false }: { compact?: boolean }) {
  const current = useSeaSettings((s) => s.theme);
  const setTheme = useSeaSettings((s) => s.setTheme);

  return (
    <div role="group" aria-label="Theme" className={compact ? "flex justify-center gap-3" : "grid grid-cols-2 gap-1.5"}>
      {SEA_THEMES.map((theme) => (
        <button
          key={theme.id}
          type="button"
          aria-pressed={theme.id === current}
          aria-label={theme.name}
          title={theme.name}
          onClick={() => setTheme(theme.id)}
          className={compact ? "theme-dot" : "theme-row"}
        >
          <span
            aria-hidden="true"
            className="theme-swatch"
            style={{ background: `linear-gradient(135deg, ${theme.swatch[0]} 50%, ${theme.swatch[1]} 50%)` }}
          />
          {!compact && theme.name}
        </button>
      ))}
    </div>
  );
}
