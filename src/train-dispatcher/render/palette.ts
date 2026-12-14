/** Colours the canvas uses, per theme. The CSS palette in dispatcher.css matches these. */
export interface Palette {
  bg: string;
  map: string;
  ink: string;
  muted: string;
  water: string;
  waterEdge: string;
  mountain: string;
  mountainLine: string;
  restricted: string;
  restrictedLine: string;
  district: string;
  closed: string;
  warn: string;
  danger: string;
  good: string;
}

export const PALETTES: Record<"light" | "dark", Palette> = {
  light: {
    bg: "#F3F0E8",
    map: "#E8E4D8",
    ink: "#252A34",
    muted: "#8B8778",
    water: "#BCD3E0",
    waterEdge: "#A6C2D3",
    mountain: "#DCD2BF",
    mountainLine: "#BDAE92",
    restricted: "#EAD5CF",
    restrictedLine: "#CF9C92",
    district: "rgba(232, 139, 77, 0.09)",
    closed: "rgba(243, 240, 232, 0.55)",
    warn: "#E6B94D",
    danger: "#E85D5D",
    good: "#56A77A",
  },
  dark: {
    bg: "#151922",
    map: "#1D2230",
    ink: "#F0EEE8",
    muted: "#7D8496",
    water: "#1C3549",
    waterEdge: "#24435B",
    mountain: "#2C2B2B",
    mountainLine: "#474239",
    restricted: "#33232A",
    restrictedLine: "#6A3B42",
    district: "rgba(232, 139, 77, 0.08)",
    closed: "rgba(21, 25, 34, 0.55)",
    warn: "#E6B94D",
    danger: "#F06A6A",
    good: "#62B888",
  },
};
