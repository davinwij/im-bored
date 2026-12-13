"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useArcanaGame } from "../store/gameStore";

export function Toasts() {
  const toasts = useArcanaGame((s) => s.toasts);
  return (
    <div className="ad-toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} className="ad-toast" data-tone={t.tone} initial={{ opacity: 0, y: -12, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}>
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
