/**
 * The colors of each theme live in sea.css under `html[data-sea="<id>"]`.
 * `swatch` is only the preview in the theme selector: background, accent.
 */
export const SEA_THEMES = [
  { id: "deep-ocean", name: "Deep Ocean", swatch: ["#071b2d", "#47c8e8"] },
  { id: "arctic", name: "Arctic", swatch: ["#e8f5fd", "#6fc3ec"] },
  { id: "sunset", name: "Sunset", swatch: ["#2a1247", "#ff8a5c"] },
  { id: "tropical", name: "Tropical", swatch: ["#07514e", "#7ae582"] },
  { id: "monochrome", name: "Monochrome", swatch: ["#000000", "#ffffff"] },
] as const;

export type SeaThemeId = (typeof SEA_THEMES)[number]["id"];

export const DEFAULT_SEA_THEME: SeaThemeId = "deep-ocean";

export function isSeaThemeId(value: unknown): value is SeaThemeId {
  return SEA_THEMES.some((theme) => theme.id === value);
}
