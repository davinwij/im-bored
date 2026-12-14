"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { useDispatcherGame } from "../store/gameStore";

/** One short message at a time, near the bottom of the map. */
export function Toast() {
  const toast = useDispatcherGame((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => {
      if (useDispatcherGame.getState().toast?.id === toast.id) useDispatcherGame.setState({ toast: null });
    }, 2600);
    return () => clearTimeout(id);
  }, [toast]);
  return (
    <div className="td-toast-slot" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className={`td-toast td-toast-${toast.tone}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
