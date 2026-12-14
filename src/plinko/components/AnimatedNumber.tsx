"use client";

import { useEffect, useRef, useState } from "react";
import { formatScore } from "../lib/format";

/** Counts up to `value`. Jumps straight there when the player prefers less motion. */
export function AnimatedNumber({ value, ms = 600, delay = 0 }: { value: number; ms?: number; delay?: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = from.current;
    if (reduce || start === value) {
      from.current = value;
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    const timer = setTimeout(() => {
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / ms);
        const eased = 1 - (1 - t) ** 3;
        from.current = start + (value - start) * eased;
        setShown(from.current);
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [value, ms, delay]);

  return <>{formatScore(shown)}</>;
}
