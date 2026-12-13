/**
 * The colors of each theme live in blackjack.css under `html[data-bj="<id>"]`.
 * `swatch` is only the preview in the theme selector: felt, accent.
 */
export const BJ_THEMES = [
  { id: "classic", name: "Classic Casino", swatch: ["#145c43", "#d6b36a"] },
  { id: "midnight", name: "Midnight", swatch: ["#13254a", "#4aa3ff"] },
  { id: "royal", name: "Royal", swatch: ["#3d1f5c", "#d6b36a"] },
  { id: "crimson", name: "Crimson", swatch: ["#5a1624", "#f0dcc0"] },
  { id: "ocean", name: "Ocean", swatch: ["#0d4a4f", "#4fe0e0"] },
  { id: "minimal", name: "Minimal", swatch: ["#1a1a1a", "#ffffff"] },
] as const;

export type BjThemeId = (typeof BJ_THEMES)[number]["id"];

export const DEFAULT_BJ_THEME: BjThemeId = "classic";

export const isBjThemeId = (value: unknown): value is BjThemeId => BJ_THEMES.some((theme) => theme.id === value);
