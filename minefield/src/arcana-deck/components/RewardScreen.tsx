"use client";

import { motion } from "framer-motion";
import { MAX_RELICS, RELICS } from "../data/relics";
import { SKIP_REWARD_COINS } from "../engine/progression/runManager";
import { useArcanaRun } from "../store/runStore";
import { Icon } from "./icons";

/** After a boss: pick one of three relics for free, or take coins instead. */
export function RewardScreen() {
  const run = useArcanaRun((s) => s.run);
  const choose = useArcanaRun((s) => s.chooseReward);
  if (!run?.reward) return null;
  const full = run.relics.length >= MAX_RELICS;
  return (
    <motion.main className="ad-screen flex min-h-dvh flex-col items-center justify-center text-center" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
      <h1 className="ad-title text-3xl font-bold text-accent">Spoils of the boss</h1>
      <p className="mt-1 text-muted">Take one relic.</p>
      <div className="mt-6 grid w-full max-w-2xl gap-3 sm:grid-cols-3">
        {run.reward.relics.map((id, i) => {
          const def = RELICS[id];
          return (
            <motion.button
              key={id}
              type="button"
              className="ad-tile py-6"
              disabled={full}
              initial={{ opacity: 0, y: 30, rotateY: 90 }}
              animate={{ opacity: 1, y: 0, rotateY: 0 }}
              transition={{ delay: 0.15 + i * 0.15, type: "spring", stiffness: 200, damping: 20 }}
              onClick={() => choose(id)}
            >
              <span className="ad-relic h-16! w-16!" data-rarity={def.rarity}>
                <Icon name={def.icon} className="size-8!" />
              </span>
              <span className="ad-title font-bold text-ink">{def.name}</span>
              <span className="text-xs text-muted first-letter:uppercase">{def.rarity}</span>
              <span className="text-sm">{def.description}</span>
            </motion.button>
          );
        })}
      </div>
      {full && <p className="mt-4 text-sm text-muted">You already carry {MAX_RELICS} relics.</p>}
      <button type="button" className="ad-menu-button mt-6 max-w-xs" onClick={() => choose(null)}>
        Skip and take {SKIP_REWARD_COINS} coins
      </button>
    </motion.main>
  );
}
