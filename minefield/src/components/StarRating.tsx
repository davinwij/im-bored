"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";

interface StarRatingProps {
  value: number;
  size?: number;
  /** Pop the stars in one by one, with the middle one raised. */
  animated?: boolean;
}

export function StarRating({ value, size = 16, animated = false }: StarRatingProps) {
  return (
    <span role="img" aria-label={`${value} of 3 stars`} className="inline-flex items-end gap-1">
      {[1, 2, 3].map((n) => {
        const star = (
          <Star size={size} fill="currentColor" className={n <= value ? "text-star" : "text-line"} />
        );
        if (!animated) return <span key={n}>{star}</span>;
        return (
          <motion.span
            key={n}
            className={n === 2 ? "mb-3" : ""}
            initial={{ scale: 0, rotate: -140 }}
            animate={{ scale: n === 2 ? 1.2 : 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 13, delay: 0.1 + n * 0.22 }}
          >
            {star}
          </motion.span>
        );
      })}
    </span>
  );
}
