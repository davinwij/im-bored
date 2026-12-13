"use client";

import { AnimatePresence, motion } from "framer-motion";
import { COMBOS } from "../data/combinations";
import { cardsByIds } from "../engine/progression/runManager";
import { previewCombo } from "../engine/scoring/scoringPipeline";
import { formatFactor, formatScore } from "../lib/format";
import { useScoringView } from "../hooks/useScoring";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";

/** The combination name and the Points × Mult equation, live while a hand scores. */
export function CombinationDisplay() {
  const run = useArcanaRun((s) => s.run);
  const selected = useArcanaGame((s) => s.selected);
  const view = useScoringView();
  const encounter = run?.encounter;
  if (!run || !encounter) return null;

  let name = "";
  let points: number | null = null;
  let mult: number | null = null;
  let factor = 1;
  let total: number | null = null;

  if (view) {
    name = COMBOS[view.stage.result.combo].name;
    points = view.totals?.points ?? 0;
    mult = view.totals?.mult ?? 0;
    factor = view.totals?.factor ?? 1;
    if (view.done) total = view.stage.result.total;
  } else if (selected.length) {
    const preview = previewCombo(cardsByIds(run, selected), encounter.rules);
    if (preview) {
      name = preview.name;
      points = preview.base;
      mult = preview.mult;
    }
  }

  return (
    <div className="flex flex-col items-center gap-1.5" aria-live="polite">
      <AnimatePresence mode="wait">
        <motion.p
          key={name || "empty"}
          initial={{ opacity: 0, y: 8, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: view && view.step === -1 ? 1.25 : 1 }}
          exit={{ opacity: 0, y: -6 }}
          className="ad-title min-h-7 text-xl text-accent"
        >
          {name || (encounter.hand.length ? "Select up to 5 cards" : "")}
        </motion.p>
      </AnimatePresence>
      <div className="ad-equation">
        <motion.span key={`p${points}`} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="ad-medal ad-medal-points">
          {points === null ? "–" : formatScore(points)}
        </motion.span>
        <span className="ad-title text-lg text-muted">×</span>
        <motion.span key={`m${mult}`} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="ad-medal ad-medal-mult">
          {mult === null ? "–" : formatScore(mult)}
        </motion.span>
        {factor !== 1 && (
          <motion.span key={`f${factor}`} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="ad-chip text-base text-ink">
            {formatFactor(factor)}
          </motion.span>
        )}
      </div>
      <div className="h-8">
        <AnimatePresence>
          {total !== null && (
            <motion.p
              initial={{ opacity: 0, y: 10, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              className="ad-title text-2xl font-bold text-ink"
            >
              {formatScore(total)}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
