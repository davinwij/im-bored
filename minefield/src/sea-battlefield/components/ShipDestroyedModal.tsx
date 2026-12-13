"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { FLEET } from "../lib/shipGenerator";
import { attackerOf, useSeaGame } from "../store/gameStore";
import type { Shot, Side } from "../types/game";
import { ShipSilhouette } from "./ShipSilhouette";

const SHOWN_MS = 1700;

/**
 * Announces a destroyed ship over the board. It doesn't block clicks, so the
 * player can keep firing while it's up.
 */
export function ShipDestroyedModal({ side }: { side: Side }) {
  const sinking = useSeaGame((s) => s.log.findLast((e) => e.sunk && e.by === attackerOf(side)));
  const over = useSeaGame((s) => s.status === "won" || s.status === "lost");
  // Ships destroyed before this board appeared aren't announced again.
  const [earlier] = useState(sinking);
  const [dismissed, setDismissed] = useState<Shot>();

  useEffect(() => {
    if (!sinking) return;
    const timer = setTimeout(() => setDismissed(sinking), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [sinking]);

  const ship = FLEET.find((s) => s.id === sinking?.sunk);
  const open = sinking !== earlier && sinking !== dismissed && !over;

  return (
    // The status line already announces this to screen readers.
    <div className="banner-anchor" aria-hidden="true">
      <AnimatePresence>
        {open && ship && (
          <motion.div
            key={ship.id}
            className="banner"
            initial={{ opacity: 0, scale: 0.6, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, y: -14, transition: { duration: 0.2 } }}
            transition={{ type: "spring", stiffness: 340, damping: 20, delay: 0.2 }}
          >
            <ShipSilhouette id={ship.id} className="h-8" />
            <p className="font-display text-lg font-extrabold">
              {side === "enemy" ? `Enemy ${ship.name} destroyed!` : `Your ${ship.name} was sunk!`}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
