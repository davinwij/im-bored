"use client";

import { Hand, Trash2 } from "lucide-react";
import { BOSSES } from "../data/bosses";
import { SUIT_INFO } from "../data/cards";
import { OMENS } from "../data/encounters";
import { actName } from "../lib/format";
import { useArcanaRun } from "../store/runStore";
import type { EncounterState } from "../types/encounter";
import { Icon } from "./icons";
import { ScorePanel } from "./ScorePanel";

/** The boss and omen rules of an encounter, written out. */
export function encounterRuleLines(encounter: Pick<EncounterState, "bosses" | "omen" | "judgeSuit">) {
  const lines: { icon: string; name: string; text: string; boss: boolean }[] = encounter.bosses.map((id) => ({
    icon: BOSSES[id].icon,
    name: BOSSES[id].name,
    text: id === "judge" && encounter.judgeSuit ? `Only ${SUIT_INFO[encounter.judgeSuit].name} cards score.` : BOSSES[id].description,
    boss: true,
  }));
  if (encounter.omen) lines.push({ icon: OMENS[encounter.omen].icon, name: OMENS[encounter.omen].name, text: OMENS[encounter.omen].description, boss: false });
  return lines;
}

export const encounterTitle = (e: Pick<EncounterState, "act" | "slot" | "kind" | "index">) =>
  e.act <= 3 ? `${actName(e.act)} · ${e.kind === "boss" ? "Boss" : `Encounter ${e.slot + 1} of 3`}` : `Endless · Encounter ${e.index + 1}`;

export function Counter({ icon, label, value, warn }: { icon: React.ReactNode; label: string; value: number; warn?: boolean }) {
  return (
    <div className="flex flex-col items-center rounded-xl bg-surface-2 px-3 py-1.5" aria-label={`${label}: ${value}`}>
      <span className={`ad-title text-xl font-bold leading-none ${warn ? "text-[var(--crimson)]" : "text-ink"}`}>{value}</span>
      <span className="mt-0.5 flex items-center gap-1 text-[0.68rem] font-semibold text-muted">
        {icon}
        {label}
      </span>
    </div>
  );
}

/** Desktop: the full panel on the left. */
export function EncounterPanel() {
  const encounter = useArcanaRun((s) => s.run?.encounter);
  if (!encounter) return null;
  const rules = encounterRuleLines(encounter);
  return (
    <aside className="ad-panel hidden flex-col gap-4 p-4 lg:flex">
      <div>
        <p className="text-xs font-semibold text-muted">{encounterTitle(encounter)}</p>
        {encounter.kind === "boss" && <p className="ad-title text-lg text-[var(--crimson)]">{rules[0]?.name}</p>}
      </div>
      <ScorePanel />
      <div className="grid grid-cols-2 gap-2">
        <Counter icon={<Hand className="size-3" />} label="Hands" value={encounter.handsLeft} warn={encounter.handsLeft === 1} />
        <Counter icon={<Trash2 className="size-3" />} label="Discards" value={encounter.discardsLeft} />
      </div>
      {rules.length > 0 && (
        <ul className="flex flex-col gap-3">
          {rules.map((rule) => (
            <li key={rule.name} className="ad-rule text-sm" style={rule.boss ? undefined : { borderColor: "var(--purple)" }}>
              <span className="flex items-center gap-1.5 font-bold text-ink">
                <Icon name={rule.icon} className="size-4 text-accent" />
                {rule.name}
              </span>
              <span className="text-muted">{rule.text}</span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

/** Phones and tablets: one compact strip. */
export function EncounterStrip() {
  const encounter = useArcanaRun((s) => s.run?.encounter);
  if (!encounter) return null;
  const rules = encounterRuleLines(encounter);
  return (
    <div className="ad-panel flex flex-col gap-1.5 px-3 py-2 lg:hidden">
      <div className="flex items-end gap-3">
        <ScorePanel compact />
        <Counter icon={<Hand className="size-3" />} label="Hands" value={encounter.handsLeft} warn={encounter.handsLeft === 1} />
        <Counter icon={<Trash2 className="size-3" />} label="Discards" value={encounter.discardsLeft} />
      </div>
      {rules.map((rule) => (
        <p key={rule.name} className="truncate text-xs text-muted">
          <Icon name={rule.icon} className="mr-1 inline size-3.5 align-[-2px] text-accent" />
          <b className="text-ink">{rule.name}:</b> {rule.text}
        </p>
      ))}
    </div>
  );
}
