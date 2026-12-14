/** m:ss from seconds. */
export function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const thousands = (n: number) => Math.round(n).toLocaleString("en-US");
