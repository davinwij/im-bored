import type { CSSProperties } from "react";
import { CHIPS } from "../lib/limits";

const COLORS: Record<number, string> = {
  10: "#2f6fd6",
  25: "#2b8f58",
  50: "#c23b37",
  100: "#26262b",
  500: "#6c3fa3",
  1000: "#b8892a",
};

const label = (value: number) => (value >= 1000 ? `${value / 1000}K` : String(value));

export function Chip({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`bj-chip ${className}`} style={{ "--chip": COLORS[value] ?? "#555" } as CSSProperties} aria-hidden="true">
      {label(value)}
    </span>
  );
}

/** Splits an amount into chips, largest first. */
export function chipsFor(amount: number): number[] {
  const result: number[] = [];
  let left = amount;
  for (const chip of [...CHIPS].reverse()) {
    while (left >= chip && result.length < 12) {
      result.push(chip);
      left -= chip;
    }
  }
  return result;
}

/** A small stack. Only the top few chips are drawn. */
export function ChipStack({ chips, max = 7 }: { chips: readonly number[]; max?: number }) {
  const shown = chips.slice(-max);
  return (
    <span className="bj-stack" aria-hidden="true">
      {shown.map((value, i) => (
        <span key={`${i}-${value}`} style={{ translate: `0 ${-i * 4}px` }}>
          <Chip value={value} />
        </span>
      ))}
    </span>
  );
}
