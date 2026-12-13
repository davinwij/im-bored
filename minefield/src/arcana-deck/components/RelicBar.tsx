"use client";

import { AnimatePresence, motion } from "framer-motion";
import { MAX_RELICS, RELICS } from "../data/relics";
import { useScoringView } from "../hooks/useScoring";
import { useArcanaRun } from "../store/runStore";
import type { RelicInstance } from "../types/relic";
import { Icon } from "./icons";
import { Tip, useTip } from "./InfoChip";
import { FloatLabel } from "./PlayArea";

export function RelicChip({ relic, up = false, action }: { relic: RelicInstance; up?: boolean; action?: React.ReactNode }) {
  const def = RELICS[relic.id];
  const view = useScoringView();
  const tip = useTip();
  if (!def) return null;
  const active = view?.event?.source.kind === "relic" && view.event.source.id === relic.id;
  return (
    <div ref={tip.ref} {...tip.hostProps} className={`ad-tip-host relative ${up ? "ad-tip-up" : ""}`} data-open={tip.open}>
      <motion.button
        type="button"
        className="ad-relic"
        data-rarity={def.rarity}
        data-active={active}
        animate={active ? { scale: [1, 1.25, 1], rotate: [0, -8, 0] } : { scale: 1 }}
        transition={{ duration: 0.3 }}
        aria-label={`${def.name}: ${def.description}`}
        onClick={() => tip.setOpen(!tip.open)}
      >
        <Icon name={def.icon} />
      </motion.button>
      <AnimatePresence>{active && view?.event && <FloatLabel event={view.event} step={view.step} />}</AnimatePresence>
      <Tip title={def.name} meta={`${def.rarity} relic`}>
        {def.description}
        {action && <span className="pointer-events-auto mt-2 block">{action}</span>}
      </Tip>
    </div>
  );
}

/** The relics carried this run, in the order they work. */
export function RelicBar() {
  const relics = useArcanaRun((s) => s.run?.relics ?? []);
  return (
    <div className="ad-shelf" aria-label={`Relics, ${relics.length} of ${MAX_RELICS}`}>
      {relics.length === 0 && <span className="px-1 text-xs text-muted">No relics yet. The shop sells them.</span>}
      {relics.map((relic) => (
        <RelicChip key={relic.id} relic={relic} />
      ))}
    </div>
  );
}
