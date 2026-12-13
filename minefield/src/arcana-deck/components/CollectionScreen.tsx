"use client";

import { motion } from "framer-motion";
import { ArrowLeft, Lock, Trophy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import type { ModifierId } from "../types/card";
import { ACHIEVEMENTS } from "../data/achievements";
import { ARCANA } from "../data/arcana";
import { BOSSES } from "../data/bosses";
import { COMBOS } from "../data/combinations";
import { MODIFIERS, UPGRADES } from "../data/modifiers";
import { RELICS } from "../data/relics";
import { unlockedContent, useCollection } from "../store/collectionStore";
import { useArcanaGame } from "../store/gameStore";
import { Icon, MODIFIER_ICONS } from "./icons";

const TABS = ["Arcana", "Relics", "Modifiers", "Bosses", "Combinations", "Achievements"] as const;

function unlockHint(kind: "relic" | "arcana", id: string) {
  const achievement = ACHIEVEMENTS.find((a) => a.unlocks?.[kind] === id);
  return achievement ? `Unlock: ${achievement.description}` : "Locked";
}

/** Everything in the game, with what is still locked and how to unlock it. */
export function CollectionScreen() {
  const setScreen = useArcanaGame((s) => s.setScreen);
  const achievements = useCollection((s) => s.achievements);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Arcana");
  const unlocked = unlockedContent(achievements);

  return (
    <motion.main className="ad-screen" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <header className="flex items-center gap-3">
        <Button iconOnly aria-label="Back to the menu" onClick={() => setScreen("menu")}>
          <ArrowLeft className="size-5" />
        </Button>
        <h1 className="ad-title text-2xl font-bold text-accent">Collection</h1>
      </header>
      <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1" role="tablist">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`ad-chip cursor-pointer px-3! py-1.5! ${tab === t ? "bg-accent! text-accent-ink" : "text-muted"}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {tab === "Arcana" &&
          Object.values(ARCANA).map((def) => {
            const locked = def.locked && !unlocked.arcana.includes(def.id);
            return (
              <article key={def.id} className={`ad-panel flex gap-3 p-3 ${locked ? "opacity-55" : ""}`}>
                <span className="ad-arcana pointer-events-none" data-rarity={def.rarity} style={{ ["--arcana-w" as string]: "3.2rem" }}>
                  <span className="ad-numeral">{def.numeral}</span>
                  {locked ? <Lock /> : <Icon name={def.icon} />}
                  <span className="ad-arcana-name"> </span>
                </span>
                <div className="min-w-0">
                  <h2 className="ad-title font-bold text-ink">{def.name}</h2>
                  <p className="text-[0.7rem] text-muted first-letter:uppercase">
                    {def.rarity} · {def.kind === "invoke" ? "Invoke" : "Passive"}
                  </p>
                  <p className="mt-1 text-sm">{locked ? unlockHint("arcana", def.id) : `${def.condition}: ${def.description}`}</p>
                </div>
              </article>
            );
          })}
        {tab === "Relics" &&
          Object.values(RELICS).map((def) => {
            const locked = def.locked && !unlocked.relics.includes(def.id);
            return (
              <article key={def.id} className={`ad-panel flex gap-3 p-3 ${locked ? "opacity-55" : ""}`}>
                <span className="ad-relic shrink-0" data-rarity={def.rarity}>
                  {locked ? <Lock /> : <Icon name={def.icon} />}
                </span>
                <div>
                  <h2 className="font-bold text-ink">{def.name}</h2>
                  <p className="text-[0.7rem] text-muted first-letter:uppercase">{def.rarity}</p>
                  <p className="mt-1 text-sm">{locked ? unlockHint("relic", def.id) : def.description}</p>
                </div>
              </article>
            );
          })}
        {tab === "Modifiers" && (
          <>
            {Object.values(MODIFIERS).map((def) => {
              const ModIcon = MODIFIER_ICONS[def.id as ModifierId];
              return (
                <article key={def.id} className="ad-panel flex gap-3 p-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full" style={{ background: "var(--purple)" }}>
                    <ModIcon className="size-5 text-ink" />
                  </span>
                  <div>
                    <h2 className="font-bold text-ink">{def.name}</h2>
                    <p className="text-[0.7rem] text-muted first-letter:uppercase">{def.rarity} modifier</p>
                    <p className="mt-1 text-sm">{def.description}</p>
                  </div>
                </article>
              );
            })}
            {Object.values(UPGRADES).map((def) => (
              <article key={def.id} className="ad-panel flex gap-3 p-3">
                <span className="ad-title grid size-10 shrink-0 place-items-center rounded-full font-bold text-accent-ink" style={{ background: "linear-gradient(135deg, #e2c27d, #8a6524)" }}>
                  {def.name[0]}
                </span>
                <div>
                  <h2 className="font-bold text-ink">{def.name}</h2>
                  <p className="text-[0.7rem] text-muted">Upgrade</p>
                  <p className="mt-1 text-sm">{def.description}</p>
                </div>
              </article>
            ))}
          </>
        )}
        {tab === "Bosses" &&
          Object.values(BOSSES).map((def) => (
            <article key={def.id} className="ad-panel flex gap-3 p-3">
              <Icon name={def.icon} className="size-8 shrink-0 text-[var(--crimson)]" />
              <div>
                <h2 className="ad-title font-bold text-ink">{def.name}</h2>
                <p className="text-[0.7rem] text-muted">Act {def.acts.join(" or ")}</p>
                <p className="mt-1 text-sm">{def.description}</p>
              </div>
            </article>
          ))}
        {tab === "Combinations" &&
          Object.values(COMBOS).map((def) => (
            <article key={def.id} className="ad-panel flex items-center justify-between gap-3 p-3">
              <div>
                <h2 className="ad-title font-bold text-ink">{def.name}</h2>
                <p className="text-sm text-muted">{def.rule}</p>
              </div>
              <span className="flex shrink-0 gap-1">
                <span className="ad-medal ad-medal-points min-w-0! px-2! text-base!">{def.base}</span>
                <span className="ad-medal ad-medal-mult min-w-0! px-2! text-base!">×{def.mult}</span>
              </span>
            </article>
          ))}
        {tab === "Achievements" &&
          ACHIEVEMENTS.map((def) => {
            const done = achievements.includes(def.id);
            const reward = def.unlocks?.relic ? RELICS[def.unlocks.relic].name : def.unlocks?.arcana ? ARCANA[def.unlocks.arcana].name : null;
            return (
              <article key={def.id} className={`ad-panel flex gap-3 p-3 ${done ? "" : "opacity-60"}`}>
                <Trophy className={`size-7 shrink-0 ${done ? "text-accent" : "text-muted"}`} />
                <div>
                  <h2 className="font-bold text-ink">{def.name}</h2>
                  <p className="text-sm">{def.description}</p>
                  {(reward || def.unlocks?.mode) && (
                    <p className="mt-1 text-xs text-muted">
                      Unlocks {[reward, def.unlocks?.mode === "endless" ? "Endless Mode" : null].filter(Boolean).join(" and ")}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
      </div>
    </motion.main>
  );
}
