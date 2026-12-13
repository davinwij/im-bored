import type { Card, ModifierId } from "../../types/card";
import type { ArcanaInstance, RelicInstance } from "../../types/relic";
import type { EncounterRules, PlayResult, ScoringConfig } from "../../types/scoring";
import { cardLabel, SUIT_INFO } from "../../data/cards";
import { COMBOS, DEFAULT_SCORING } from "../../data/combinations";
import { MODIFIERS } from "../../data/modifiers";
import { RELICS } from "../../data/relics";
import { rankValue } from "../deck/deckFactory";
import { EffectResolver } from "../effects/effectResolver";
import { modifierEffect, type CardStep, type HandInfo } from "../effects/effectRegistry";
import type { Rng } from "../random";
import { bonusCombos, detectCombinations } from "./combinationDetector";
import { ScoreSheet } from "./scoreCalculator";

export const NO_RULES: EncounterRules = {
  silence: false,
  comboMult: 1,
  retriggerAll: 0,
  noCoins: false,
  suitPoints: {},
  handMult: 0,
  minCards: 1,
};

export interface PlayInput {
  played: readonly Card[];
  held: readonly Card[];
  relics: readonly RelicInstance[];
  arcana: readonly ArcanaInstance[];
  rules?: EncounterRules;
  state: {
    /** Hands played this encounter before this one. */
    earlierHands: number;
    /** Hands played this run before this one. */
    runHands: number;
    /** Hands left, this one included. */
    handsLeft: number;
    discardsLeft: number;
    coins: number;
  };
  rng: Rng;
  config?: ScoringConfig;
}

const CORRUPT_ODDS = 1 / 5;
const has = (relics: readonly RelicInstance[], id: string) => relics.some((r) => r.id === id);

/**
 * Scores one played hand. The order never changes:
 * 1. the combination's base points and Mult, plus bonus combinations;
 * 2. each played card left to right, each time it triggers:
 *    value, upgrade, modifier, Arcana and relic card effects, the omen;
 * 3. cards left in hand (Anchor, Lantern);
 * 4. Arcana by slot, then relics in order, then the encounter.
 * Same input and random state, same result.
 */
export function scorePlay(input: PlayInput): PlayResult {
  const config = input.config ?? DEFAULT_SCORING;
  const rules = input.rules ?? NO_RULES;
  const { played, held, relics, arcana, rng, state } = input;
  if (played.length === 0) throw new Error("A hand needs at least one card");

  const active = !rules.silence;
  const detection = detectCombinations(played, { modifiers: active, config });
  const members = new Set(detection.members);
  const sheet = new ScoreSheet(rules.noCoins);
  const effects = new EffectResolver(arcana, relics);

  const info: HandInfo = {
    played,
    held,
    combo: detection.best,
    qualifying: detection.qualifying,
    members,
    suits: new Set(played.map((c) => c.suit)),
    rawTotal: played.reduce((sum, c) => sum + rankValue(c.rank), 0),
    firstHand: state.earlierHands === 0,
    lastHand: state.handsLeft === 1,
    runHand: state.runHands + 1,
    earlierHands: state.earlierHands,
    discardsLeft: state.discardsLeft,
    coins: state.coins,
    relicCount: relics.length,
    rules,
    modifiersActive: active,
    config,
  };

  // 1. The combination.
  const combo = config.combos[detection.best] ?? COMBOS[detection.best];
  const comboMult = rules.comboMult === 1 ? combo.mult : Math.max(1, Math.ceil(combo.mult * rules.comboMult));
  sheet.add("base", { kind: "combo", id: combo.id }, combo.name, { points: combo.base, mult: comboMult });
  for (const id of bonusCombos(detection, config)) {
    sheet.add("combo", { kind: "combo", id }, `Also ${config.combos[id].name}`, { points: config.combos[id].base });
  }

  // 2. The played cards.
  const grown: Record<string, number> = {};
  const echoChamber = has(relics, "echo-chamber") ? 1 : 0;
  const starforge = has(relics, "starforge") ? 2 : 1;
  const boneDice = has(relics, "bone-dice");

  const steps: CardStep[] = played.map((card, index) => ({
    card,
    index,
    inCombo: members.has(card.id),
    isLast: index === played.length - 1,
  }));

  /** Mirror copies its neighbour's modifier. It never copies another Mirror. */
  const modifierOf = (index: number): ModifierId | undefined => {
    if (!active) return undefined;
    const own = played[index].modifier;
    if (own !== "mirror") return own;
    const neighbour = index > 0 ? played[index - 1] : played[index + 1];
    const copied = neighbour?.modifier;
    return copied && copied !== "mirror" ? copied : undefined;
  };

  const scoreOnce = (step: CardStep, fromEcho: boolean) => {
    const { card } = step;
    const source = { kind: "card" as const, id: card.id };
    if (rules.suitOnly && card.suit !== rules.suitOnly && !(active && card.modifier === "wild")) {
      sheet.note("encounter", source, `${SUIT_INFO[rules.suitOnly].name} only`);
      return;
    }
    const modifier = modifierOf(step.index);

    // Value.
    let value = rankValue(card.rank);
    if (modifier === "chaos") {
      value = rng.int(1, 20);
      if (boneDice) value = Math.max(value, rng.int(1, 20));
    }
    value += card.level * 5 * starforge + card.bonus;
    value = effects.value(value, step, info);
    if (modifier === "double") value *= 2;
    if (!step.inCombo) value = Math.floor(value * config.looseShare);
    sheet.add("card", source, cardLabel(card.rank, card.suit), { points: value });

    // Upgrade.
    if (active && card.upgrade) {
      const label = card.upgrade[0].toUpperCase() + card.upgrade.slice(1);
      if (card.upgrade === "foil") sheet.add("upgrade", source, label, { factor: 1.2 });
      if (card.upgrade === "golden") sheet.add("upgrade", source, label, { coins: 1 });
      if (card.upgrade === "holographic") sheet.add("upgrade", source, label, { mult: 1 });
      if (card.upgrade === "corrupted") sheet.add("upgrade", source, label, { factor: 1.5 });
      if (card.upgrade === "ancient") {
        const others = played.filter((p) => p.id !== card.id && p.upgrade === "ancient").length;
        if (others) sheet.add("upgrade", source, `${label} ×${others}`, { points: 10 * others });
      }
    }

    // Modifier.
    if (modifier) {
      modifierEffect(modifier).scored?.(sheet, step, info, rng);
      if (modifier === "bloom") {
        grown[card.id] = (grown[card.id] ?? 0) + 2;
        sheet.note("modifier", source, "Bloom grows +2");
      }
    }

    // Arcana and relics that react to cards, then the omen.
    effects.card(sheet, step, info, rng);
    const omenPoints = rules.suitPoints[card.suit];
    if (omenPoints) sheet.add("encounter", source, "Omen", { points: omenPoints });

    // Echo: the card before scores again, once (or twice with the Echo Chamber).
    if (modifier === "echo" && !fromEcho && step.index > 0) {
      for (let i = 0; i < 1 + echoChamber; i++) scoreOnce(steps[step.index - 1], true);
    }
  };

  for (const step of steps) {
    const modifier = modifierOf(step.index);
    const own = (modifier ? (modifierEffect(modifier).triggers ?? 0) : 0) + (modifier === "phantom" ? echoChamber : 0);
    const times = Math.min(config.maxTriggers, 1 + own + rules.retriggerAll + effects.triggers(step, info));
    for (let t = 0; t < times; t++) scoreOnce(step, false);
  }

  // 3. Cards left in hand.
  if (active) {
    for (const card of held) if (card.modifier) modifierEffect(card.modifier).held?.(sheet, card, info);
  }

  // 4. Arcana, relics and the encounter.
  effects.hand(sheet, info, rng);
  if (rules.handMult) sheet.add("encounter", { kind: "encounter", id: "omen" }, "Omen", { mult: rules.handMult });

  // Corrupted cards may shatter, once per hand each.
  const destroyed: string[] = [];
  if (active) {
    for (const card of played) {
      if (card.upgrade === "corrupted" && rng.chance(CORRUPT_ODDS)) destroyed.push(card.id);
    }
  }

  return {
    combo: detection.best,
    qualifying: detection.qualifying,
    members: detection.members,
    events: sheet.events,
    points: sheet.points,
    mult: sheet.mult,
    factor: sheet.factor,
    total: sheet.total(),
    coins: sheet.coins,
    destroyed,
    grown,
  };
}

/** A quick preview for the interface: the combination and its base, before any luck. */
export function previewCombo(played: readonly Card[], rules: EncounterRules = NO_RULES, config: ScoringConfig = DEFAULT_SCORING) {
  if (played.length === 0) return null;
  const detection = detectCombinations(played, { modifiers: !rules.silence, config });
  const combo = config.combos[detection.best];
  const mult = rules.comboMult === 1 ? combo.mult : Math.max(1, Math.ceil(combo.mult * rules.comboMult));
  return { combo: detection.best, name: combo.name, base: combo.base, mult, members: detection.members };
}

/** Names for the scoring breakdown. */
export const describeModifier = (id: ModifierId) => MODIFIERS[id].name;
export const describeRelic = (id: string) => RELICS[id]?.name ?? id;
