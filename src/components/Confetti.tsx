"use client";

import { motion } from "framer-motion";
import { useState } from "react";

const COLORS = ["var(--accent)", "var(--star)", "var(--n2)", "var(--n3)", "var(--n6)"];

/** One short fall of confetti. Kept small so it stays smooth on phones. */
export function Confetti({ count = 48 }: { count?: number }) {
  // Chosen once, so a re-render doesn't reshuffle pieces mid-fall.
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      left: Math.random() * 100,
      width: 6 + Math.random() * 6,
      delay: Math.random() * 0.6,
      duration: 1.8 + Math.random() * 1.4,
      drift: (Math.random() - 0.5) * 160,
      spin: (Math.random() - 0.5) * 900,
      color: COLORS[i % COLORS.length],
    })),
  );

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      {pieces.map((piece, i) => (
        <motion.span
          key={i}
          className="absolute -top-5 rounded-[2px]"
          style={{ left: `${piece.left}%`, width: piece.width, height: piece.width * 1.5, background: piece.color }}
          initial={{ y: 0, x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: "108vh", x: piece.drift, rotate: piece.spin, opacity: [1, 1, 0] }}
          transition={{ duration: piece.duration, delay: piece.delay, ease: [0.25, 0.4, 0.6, 1] }}
        />
      ))}
    </div>
  );
}
