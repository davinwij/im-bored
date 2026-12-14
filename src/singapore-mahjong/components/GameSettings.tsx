"use client";

import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { ALL_LEVELS, LEVELS, PERSONALITIES } from "../data/levels";
import { PATTERN_LABELS, TAI_LABELS } from "../data/ruleset";
import { isUnlocked } from "../engine/progression";
import { useMahjongProfile } from "../store/profileStore";
import { TOURNAMENT_LENGTHS, useMahjongSettings } from "../store/settingsStore";
import type { PatternKey, Ruleset, TaiKey } from "../types/mahjong";

export function Choices<T extends string | number | boolean>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; disabled?: boolean }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="mj-field">
      <legend>{label}</legend>
      <div className="mj-choices">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const onOff = [
  { value: true, label: "On" },
  { value: false, label: "Off" },
];

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="mj-number">
      <span>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        value={value}
        onChange={(e) => e.target.value !== "" && onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function GameSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useMahjongSettings();
  const stats = useMahjongProfile((p) => p.stats);
  const rules = s.ruleset;
  const rule = (patch: Partial<Ruleset>) => s.change({ ruleset: { ...rules, ...patch } });

  return (
    <Modal open={open} onClose={onClose} labelledBy="mj-settings-title">
      <div className="mj-dialog">
        <h2 id="mj-settings-title">Settings</h2>
        <Choices
          label="AI level (next match)"
          value={s.level}
          options={ALL_LEVELS.map((l) => ({ value: l, label: LEVELS[l].name, disabled: !isUnlocked(l, stats) }))}
          onChange={(level) => s.change({ level })}
        />
        <Choices
          label="AI personality (next match)"
          value={s.personality}
          options={[
            { value: "mixed" as const, label: "Mixed" },
            ...(["aggressor", "defender", "strategist"] as const).map((p) => ({
              value: p,
              label: PERSONALITIES[p].name.replace("The ", ""),
            })),
          ]}
          onChange={(personality) => s.change({ personality })}
        />
        <Choices
          label="AI speed"
          value={s.aiSpeed}
          options={[
            { value: "slow", label: "Slow" },
            { value: "normal", label: "Normal" },
            { value: "fast", label: "Fast" },
          ]}
          onChange={(aiSpeed) => s.change({ aiSpeed })}
        />
        <Choices
          label="Animations"
          value={s.animations}
          options={[
            { value: "full", label: "Full" },
            { value: "reduced", label: "Reduced" },
            { value: "off", label: "Off" },
          ]}
          onChange={(animations) => s.change({ animations })}
        />
        <Choices label="Game sounds" value={s.soundOn} options={onOff} onChange={(soundOn) => s.change({ soundOn })} />
        <Choices label="Background music" value={s.musicOn} options={onOff} onChange={(musicOn) => s.change({ musicOn })} />
        <Choices label="Auto-sort hand" value={s.autoSort} options={onOff} onChange={(autoSort) => s.change({ autoSort })} />
        <Choices
          label="Tile sorting"
          value={s.sortMode}
          options={[
            { value: "suit", label: "By suit" },
            { value: "rank", label: "By rank" },
          ]}
          onChange={(sortMode) => s.change({ sortMode })}
        />
        <Choices label="Hints in Practice" value={s.hints} options={onOff} onChange={(hints) => s.change({ hints })} />
        <Choices
          label="Tournament length"
          value={s.tournamentRounds}
          options={TOURNAMENT_LENGTHS.map((n) => ({ value: n, label: `${n} rounds` }))}
          onChange={(tournamentRounds) => s.change({ tournamentRounds })}
        />

        <details className="mj-details">
          <summary>Ruleset (applies to the next match)</summary>
          <NumberField label="Minimum Tai to win" value={rules.minTai} onChange={(minTai) => rule({ minTai })} />
          <NumberField label="Tai limit" value={rules.maxTai} onChange={(maxTai) => rule({ maxTai })} />
          <NumberField label="Base points" value={rules.basePoints} onChange={(basePoints) => rule({ basePoints })} />
          <NumberField label="Tiles never drawn" value={rules.deadWall} onChange={(deadWall) => rule({ deadWall })} />
          <Choices
            label="Discard win is paid by"
            value={rules.discardPayment}
            options={[
              { value: "shared", label: "Everyone" },
              { value: "shooter", label: "Discarder only" },
            ]}
            onChange={(discardPayment) => rule({ discardPayment })}
          />
          <Choices
            label="Two players can win one tile"
            value={rules.multipleWinners}
            options={[
              { value: "headBump", label: "Nearest only" },
              { value: "all", label: "Both win" },
            ]}
            onChange={(multipleWinners) => rule({ multipleWinners })}
          />
          <Choices label="Animal tiles" value={rules.animals} options={onOff} onChange={(animals) => rule({ animals })} />
          <Choices label="Missed win locks discard wins" value={rules.missedWinLock} options={onOff} onChange={(missedWinLock) => rule({ missedWinLock })} />
          <Choices label="Robbing the Kong" value={rules.robbingKong} options={onOff} onChange={(robbingKong) => rule({ robbingKong })} />
          <Choices label="Dealer stays after winning" value={rules.dealerRepeatsOnWin} options={onOff} onChange={(dealerRepeatsOnWin) => rule({ dealerRepeatsOnWin })} />
          <Choices label="Dealer stays after a draw" value={rules.dealerRepeatsOnDraw} options={onOff} onChange={(dealerRepeatsOnDraw) => rule({ dealerRepeatsOnDraw })} />
          {(Object.keys(PATTERN_LABELS) as PatternKey[]).map((key) => (
            <Choices
              key={key}
              label={PATTERN_LABELS[key]}
              value={rules.patterns[key]}
              options={onOff}
              onChange={(on) => rule({ patterns: { ...rules.patterns, [key]: on } })}
            />
          ))}
        </details>

        <details className="mj-details">
          <summary>Scoring (Tai values)</summary>
          {(Object.keys(TAI_LABELS) as TaiKey[]).map((key) => (
            <NumberField
              key={key}
              label={TAI_LABELS[key]}
              value={rules.tai[key]}
              onChange={(n) => rule({ tai: { ...rules.tai, [key]: n } })}
            />
          ))}
        </details>
        <Button onClick={s.resetRules}>Restore default rules</Button>
      </div>
    </Modal>
  );
}
