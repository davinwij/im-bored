import type { EncounterSpec, EncounterState } from "../../types/encounter";
import type { EncounterRules } from "../../types/scoring";
import type { Run } from "../../types/run";
import { ARCANA } from "../../data/arcana";
import { BOSSES } from "../../data/bosses";
import { ACT_TARGETS, ENCOUNTERS_PER_ACT, ENDLESS_GROWTH, OMEN_CHANCE, OMENS, STARTING } from "../../data/encounters";
import { RELICS } from "../../data/relics";
import { drawToHandSize } from "../deck/draw";
import { shuffle } from "../deck/shuffle";
import { rngFor } from "../random";
import { NO_RULES } from "../scoring/scoringPipeline";
import { bossesFor, judgeSuit } from "./bossGenerator";

/** Rounds to two significant digits: 7,750 becomes 7,800. */
export function niceRound(value: number): number {
  if (value < 1000) return Math.round(value / 10) * 10;
  const step = 10 ** (Math.floor(Math.log10(value)) - 1);
  return Math.round(value / step) * step;
}

/** The target before boss changes. After the final boss, each one grows by ENDLESS_GROWTH. */
export function baseTarget(index: number): number {
  if (index < ACT_TARGETS.length) return ACT_TARGETS[index];
  const last = ACT_TARGETS[ACT_TARGETS.length - 1];
  return niceRound(last * ENDLESS_GROWTH ** (index - ACT_TARGETS.length + 1));
}

/** Everything about an encounter that the seed decides, the same for every player. */
export function encounterSpec(seed: string, index: number, dailyOmen?: string): EncounterSpec {
  const slot = index % ENCOUNTERS_PER_ACT;
  const bosses = bossesFor(seed, index);
  const kind = bosses.length ? "boss" : "normal";
  let omen = dailyOmen;
  if (!omen && kind === "normal" && index >= ENCOUNTERS_PER_ACT) {
    const rng = rngFor(seed, "omen", index);
    if (rng.chance(OMEN_CHANCE)) omen = rng.pick(Object.keys(OMENS));
  }
  const targetFactor = bosses.reduce((f, id) => f * (BOSSES[id].encounter?.target ?? 1), 1);
  return {
    index,
    act: Math.floor(index / ENCOUNTERS_PER_ACT) + 1,
    slot,
    kind,
    target: niceRound(baseTarget(index) * targetFactor),
    bosses,
    ...(omen ? { omen } : {}),
    ...(bosses.some((id) => BOSSES[id].picksSuit) ? { judgeSuit: judgeSuit(seed, index) } : {}),
  };
}

/** The scoring rules the bosses and omen put on an encounter. */
export function encounterRules(spec: EncounterSpec): EncounterRules {
  const rules: EncounterRules = { ...NO_RULES, suitPoints: {} };
  const parts = [...spec.bosses.map((id) => BOSSES[id].rules), spec.omen ? OMENS[spec.omen].rules : undefined];
  for (const part of parts) {
    if (!part) continue;
    if (part.silence) rules.silence = true;
    if (part.noCoins) rules.noCoins = true;
    if (part.comboMult !== undefined) rules.comboMult *= part.comboMult;
    if (part.retriggerAll) rules.retriggerAll += part.retriggerAll;
    if (part.handMult) rules.handMult += part.handMult;
    if (part.minCards) rules.minCards = Math.max(rules.minCards, part.minCards);
    for (const [suit, points] of Object.entries(part.suitPoints ?? {})) {
      rules.suitPoints[suit as keyof typeof rules.suitPoints] = (rules.suitPoints[suit as keyof typeof rules.suitPoints] ?? 0) + points;
    }
  }
  if (spec.judgeSuit) rules.suitOnly = spec.judgeSuit;
  return rules;
}

/** Hands, discards and hand size, after relics, Arcana, bosses and the omen. */
export function encounterLimits(run: Pick<Run, "relics" | "arcana">, spec: EncounterSpec) {
  let hands = STARTING.hands;
  let discards = STARTING.discards;
  let handSize = STARTING.handSize;
  for (const { id } of run.relics) {
    const change = RELICS[id]?.encounter;
    hands += change?.hands ?? 0;
    discards += change?.discards ?? 0;
    handSize += change?.handSize ?? 0;
  }
  for (const { id } of run.arcana) {
    discards += ARCANA[id]?.config.discards ?? 0;
    handSize += ARCANA[id]?.config.handSize ?? 0;
  }
  for (const id of spec.bosses) hands += BOSSES[id].encounter?.hands ?? 0;
  if (spec.omen) {
    discards += OMENS[spec.omen].encounter?.discards ?? 0;
    handSize += OMENS[spec.omen].encounter?.handSize ?? 0;
  }
  if (spec.bosses.some((id) => BOSSES[id].encounter?.noDiscards)) discards = 0;
  return {
    hands: Math.max(1, hands),
    discards: Math.max(0, discards),
    handSize: Math.min(12, Math.max(5, handSize)),
  };
}

/** Sets up the next encounter: shuffles the whole deck into the draw pile and deals a hand. */
export function startEncounter(run: Run): Run {
  const spec = encounterSpec(run.seed, run.encounterIndex, run.daily?.omen);
  const limits = encounterLimits(run, spec);
  const order = shuffle(
    run.deck.map((c) => c.id),
    rngFor(run.seed, "draw", run.encounterIndex),
  );
  const encounter: EncounterState = drawToHandSize({
    ...spec,
    rules: encounterRules(spec),
    score: 0,
    handsLeft: limits.hands,
    discardsLeft: limits.discards,
    handSize: limits.handSize,
    handsPlayed: 0,
    drawPile: order,
    hand: [],
    drawn: {},
    drawCount: 0,
    revived: false,
  });
  return {
    ...run,
    phase: "encounter",
    encounter,
    shop: null,
    reward: null,
    clear: null,
    arcana: run.arcana.map((a) => ({ ...a, used: false })),
  };
}
