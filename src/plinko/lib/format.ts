export const formatScore = (n: number) => Math.round(n).toLocaleString("en-US");

/** Seconds left, rounded up, so the clock reads 0 only when time is up. */
export const formatSeconds = (ms: number) => Math.ceil(ms / 1000);
