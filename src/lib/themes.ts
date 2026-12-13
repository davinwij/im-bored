/**
 * The colors for each theme live in globals.css under `[data-theme="<id>"]`.
 * `swatch` is only the preview in the theme menu: background, tile, accent.
 */
export const THEMES = [
  { id: "midnight", name: "Midnight", swatch: ["#0b1129", "#3c4c7b", "#3d93ff"] },
  { id: "ocean", name: "Ocean", swatch: ["#d8eefc", "#a3d6f5", "#06b6d4"] },
  { id: "forest", name: "Forest", swatch: ["#0e1c17", "#3d6850", "#a3e635"] },
  { id: "sunset", name: "Sunset", swatch: ["#ffe4d2", "#ffae80", "#f4651f"] },
  { id: "neon", name: "Neon", swatch: ["#14082b", "#582d99", "#ff4fb8"] },
  { id: "graphite", name: "Graphite", swatch: ["#e8eaee", "#c1c7d0", "#ffb000"] },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const DEFAULT_THEME: ThemeId = "midnight";

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

export function applyTheme(theme: ThemeId) {
  document.documentElement.dataset.theme = theme;
}
