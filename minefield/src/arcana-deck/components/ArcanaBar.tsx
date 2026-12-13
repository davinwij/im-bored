"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { CSSProperties } from "react";
import { ARCANA, ARCANA_SLOTS } from "../data/arcana";
import { useScoringView } from "../hooks/useScoring";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";
import type { ArcanaInstance } from "../types/relic";
import { Icon } from "./icons";
import { useTip } from "./InfoChip";
import { FloatLabel } from "./PlayArea";

/** One Arcana as a small tarot card. Tap it to read it, and to Invoke it when it can. */
export function ArcanaCard({ arcana, slot, width, action }: { arcana: ArcanaInstance; slot: number; width?: string; action?: React.ReactNode }) {
  const def = ARCANA[arcana.id];
  const view = useScoringView();
  const phase = useArcanaRun((s) => s.run?.phase);
  const invoke = useArcanaRun((s) => s.invoke);
  const busy = useArcanaGame((s) => !!s.stage);
  const tip = useTip();
  if (!def) return null;
  const active = view?.event?.source.kind === "arcana" && view.event.source.id === arcana.id;
  const canInvoke = def.kind === "invoke" && phase === "encounter" && !arcana.used && !busy;

  return (
    <div ref={tip.ref} {...tip.hostProps} className="ad-tip-host relative" data-open={tip.open}>
      <motion.button
        type="button"
        className="ad-arcana"
        data-rarity={def.rarity}
        data-active={active}
        style={width ? ({ "--arcana-w": width } as CSSProperties) : undefined}
        animate={active ? { y: [0, -8, 0], rotate: [0, 3, 0] } : { y: 0 }}
        aria-label={`${def.name}. ${def.condition}: ${def.description}`}
        onClick={() => tip.setOpen(!tip.open)}
      >
        <span className="ad-numeral">{def.numeral}</span>
        <Icon name={def.icon} />
        <span className="ad-arcana-name">{def.name.replace(/^The /, "")}</span>
        {arcana.stacks > 0 && <span className="absolute -top-2 -right-2 ad-chip text-ink" style={{ background: "var(--crimson)" }}>{arcana.stacks}</span>}
        {def.kind === "invoke" && (
          <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full px-1.5 text-[0.6rem] font-bold ${arcana.used ? "bg-surface-2 text-muted" : "bg-accent text-accent-ink"}`}>
            {arcana.used ? "Used" : "Invoke"}
          </span>
        )}
      </motion.button>
      <AnimatePresence>{active && view?.event && <FloatLabel event={view.event} step={view.step} />}</AnimatePresence>
      <span className="ad-tip" role="tooltip">
        <span className="ad-title block text-sm font-bold text-accent">
          {def.numeral} · {def.name}
        </span>
        <span className="block text-[0.7rem] font-semibold text-muted first-letter:uppercase">{def.rarity} Arcana</span>
        <span className="mt-1 block">
          <b>{def.condition}.</b> {def.description}
        </span>
        {canInvoke && (
          <button
            type="button"
            className="pointer-events-auto mt-2 w-full cursor-pointer rounded-lg bg-accent py-1.5 text-sm font-bold text-accent-ink"
            onClick={() => {
              invoke(slot);
              tip.setOpen(false);
            }}
          >
            Invoke {def.name}
          </button>
        )}
        {action && <span className="pointer-events-auto mt-2 block">{action}</span>}
      </span>
    </div>
  );
}

export function EmptyArcana({ width }: { width?: string }) {
  return (
    <div className="ad-arcana" data-empty="true" style={width ? ({ "--arcana-w": width } as CSSProperties) : undefined} aria-label="Empty Arcana slot">
      <span className="m-auto text-[0.6rem]">Empty</span>
    </div>
  );
}

/** The three Arcana slots. */
export function ArcanaBar({ width }: { width?: string }) {
  const arcana = useArcanaRun((s) => s.run?.arcana ?? []);
  return (
    <div className="flex gap-2" aria-label="Arcana">
      {Array.from({ length: ARCANA_SLOTS }, (_, i) =>
        arcana[i] ? <ArcanaCard key={arcana[i].id} arcana={arcana[i]} slot={i} width={width} /> : <EmptyArcana key={`empty-${i}`} width={width} />,
      )}
    </div>
  );
}
