"use client";

import { BJ_THEMES } from "../lib/themes";
import { useBjSettings } from "../store/settingsStore";

/** `compact` shows color dots only, for the main menu. */
export function ThemeSelector({ compact = false }: { compact?: boolean }) {
  const current = useBjSettings((s) => s.theme);
  const setTheme = useBjSettings((s) => s.setTheme);

  return (
    <div role="group" aria-label="Table theme" className={compact ? "flex flex-wrap justify-center gap-2" : "grid grid-cols-2 gap-1.5"}>
      {BJ_THEMES.map((theme) => (
        <button
          key={theme.id}
          type="button"
          aria-pressed={theme.id === current}
          aria-label={theme.name}
          title={theme.name}
          onClick={() => setTheme(theme.id)}
          className={compact ? "bj-theme-dot" : "bj-theme-row"}
        >
          <span
            aria-hidden="true"
            className="bj-swatch"
            style={{ background: `linear-gradient(135deg, ${theme.swatch[0]} 55%, ${theme.swatch[1]} 55%)` }}
          />
          {!compact && theme.name}
        </button>
      ))}
    </div>
  );
}
