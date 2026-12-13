/** The local date, such as 2026-12-11. Daily Challenges change at local midnight. */
export function today(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const whole = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

/** 12,345 below a million, then 1.2M. */
export function formatScore(n: number): string {
  return Math.abs(n) < 1_000_000 ? whole.format(Math.floor(n)) : compact.format(n);
}

/** ×1.5, ×2, ×1.25 */
export function formatFactor(n: number): string {
  return `×${Number(n.toFixed(2))}`;
}

export const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"];

export const actName = (act: number) => (act <= 3 ? `Act ${ROMAN[act]}` : "Endless");
