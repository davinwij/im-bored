"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { formatScore } from "../lib/format";
import { playSound } from "../hooks/useSound";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";
import { encounterRuleLines, encounterTitle } from "./EncounterPanel";
import { Icon } from "./icons";

/** Opens a boss encounter, or one with an omen, by spelling out its rules. */
export function BossEncounter() {
  const run = useArcanaRun((s) => s.run);
  const introSeen = useArcanaGame((s) => s.introSeen);
  const seeIntro = useArcanaGame((s) => s.seeIntro);
  const encounter = run?.encounter;
  const key = run && encounter ? `${run.id}:${encounter.index}` : "";
  const show =
    !!encounter && run?.phase === "encounter" && encounter.handsPlayed === 0 && introSeen !== key && (encounter.kind === "boss" || !!encounter.omen);
  const boss = encounter?.kind === "boss";

  useEffect(() => {
    if (show) playSound(boss ? "boss" : "relic");
  }, [show, boss]);

  return (
    <AnimatePresence>
      {show && encounter && (
        <motion.div
          className="fixed inset-0 z-40 grid place-items-center bg-black/70 p-5 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="ad-intro-title"
        >
          <motion.div
            className="w-full max-w-sm text-center"
            initial={{ scale: boss ? 1.4 : 0.9, opacity: 0, filter: "blur(8px)" }}
            animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
            transition={{ type: "spring", stiffness: 160, damping: 18 }}
          >
            <p className="text-sm font-semibold text-muted">{encounterTitle(encounter)}</p>
            <h2 id="ad-intro-title" className="ad-title mt-1 text-4xl font-bold" style={{ color: boss ? "var(--crimson)" : "var(--accent)" }}>
              {boss ? encounterRuleLines(encounter)[0].name : "An omen"}
            </h2>
            <ul className="mt-5 flex flex-col gap-3">
              {encounterRuleLines(encounter).map((rule) => (
                <li key={rule.name} className="ad-panel flex items-center gap-3 p-3 text-left">
                  <Icon name={rule.icon} className="size-7 shrink-0 text-accent" />
                  <span>
                    <b className="block text-ink">{rule.name}</b>
                    <span className="text-sm text-muted">{rule.text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted">
              Target <b className="ad-title text-lg text-ink">{formatScore(encounter.target)}</b>
            </p>
            <button type="button" className="ad-menu-button mt-5" data-primary="true" autoFocus onClick={() => seeIntro(key)}>
              Begin
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
