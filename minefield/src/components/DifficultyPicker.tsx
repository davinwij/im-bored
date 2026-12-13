"use client";

import { motion } from "framer-motion";
import { DIFFICULTIES, DIFFICULTY_ORDER, type DifficultyId } from "@/game/difficulty";
import { useGame } from "@/store/game";
import { useSettings } from "@/store/settings";

export function chooseDifficulty(id: DifficultyId) {
  useSettings.getState().setDifficulty(id);
  useGame.getState().newGame(id);
}

export function DifficultyPicker() {
  const current = useGame((s) => s.difficulty);

  return (
    <div
      role="group"
      aria-label="Difficulty"
      className="no-scrollbar flex max-w-full overflow-x-auto rounded-full border border-line bg-surface p-1"
    >
      {DIFFICULTY_ORDER.map((id) => {
        const { name, rows, cols, mines } = DIFFICULTIES[id];
        const active = id === current;
        return (
          <motion.button
            key={id}
            type="button"
            aria-pressed={active}
            title={`${rows} × ${cols}, ${mines} mines`}
            onClick={() => !active && chooseDifficulty(id)}
            whileTap={{ scale: 0.93 }}
            className={`relative cursor-pointer rounded-full px-2.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors sm:px-4 sm:text-sm ${active ? "text-accent-ink" : "text-muted hover:text-ink"}`}
          >
            {active && (
              <motion.span
                layoutId="difficulty-pill"
                className="absolute inset-0 rounded-full bg-accent"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{name}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
