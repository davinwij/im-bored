import type { Suit } from "../../types/card";
import { RELICS } from "../../data/relics";
import { rankValue } from "../deck/deckFactory";
import type { RelicEffect } from "./effectRegistry";

const src = (id: string) => ({ kind: "relic" as const, id });
const cfg = (id: string) => RELICS[id].config;
const name = (id: string) => RELICS[id].name;

const suitCharm = (id: string, suit: Suit): RelicEffect => ({
  card: (s, { card }) => card.suit === suit && s.add("relic", src(id), name(id), { points: cfg(id).points }),
});

/** Relic effects by id. Relics with only run-wide effects (hands, shop) have no entry here. */
export const RELIC_EFFECTS: Record<string, RelicEffect> = {
  "golden-ring": { hand: (s) => s.add("relic", src("golden-ring"), name("golden-ring"), { factor: cfg("golden-ring").factor }) },
  "lucky-coin": {
    hand: (s, _i, _r, rng) => {
      if (rng.chance(1 / cfg("lucky-coin").odds)) s.add("relic", src("lucky-coin"), name("lucky-coin"), { coins: cfg("lucky-coin").coins });
    },
  },
  whetstone: { hand: (s) => s.add("relic", src("whetstone"), name("whetstone"), { points: cfg("whetstone").points }) },
  candle: { hand: (s) => s.add("relic", src("candle"), name("candle"), { mult: cfg("candle").mult }) },
  "ember-charm": suitCharm("ember-charm", "flame"),
  "tide-shell": suitCharm("tide-shell", "wave"),
  "seed-pod": suitCharm("seed-pod", "nature"),
  "raven-feather": suitCharm("raven-feather", "shadow"),
  "loaded-die": {
    hand: (s, info) => info.combo === "pair" && s.add("relic", src("loaded-die"), name("loaded-die"), { points: cfg("loaded-die").points }),
  },
  chalice: {
    hand: (s, info) => {
      const points = Math.min(cfg("chalice").max, info.coins * cfg("chalice").per);
      if (points > 0) s.add("relic", src("chalice"), name("chalice"), { points });
    },
  },
  "broken-clock": {
    value: (value, { isLast }) => (isLast ? value * cfg("broken-clock").times : value),
  },
  "silver-compass": {
    hand: (s, info) =>
      info.qualifying.includes("sequence") &&
      s.add("relic", src("silver-compass"), name("silver-compass"), { points: cfg("silver-compass").points, mult: cfg("silver-compass").mult }),
  },
  "blood-contract": { hand: (s) => s.add("relic", src("blood-contract"), name("blood-contract"), { factor: cfg("blood-contract").factor }) },
  "glass-heart": { hand: (s) => s.add("relic", src("glass-heart"), name("glass-heart"), { factor: cfg("glass-heart").factor }) },
  "twin-mask": {
    hand: (s, info) => info.combo === "pair" && s.add("relic", src("twin-mask"), name("twin-mask"), { mult: cfg("twin-mask").mult }),
  },
  quill: {
    hand: (s, info) => s.add("relic", src("quill"), `${name("quill")} ×${info.members.size}`, { mult: cfg("quill").mult * info.members.size }),
  },
  "moth-lamp": {
    hand: (s, info) => info.played.length <= cfg("moth-lamp").cards && s.add("relic", src("moth-lamp"), name("moth-lamp"), { mult: cfg("moth-lamp").mult }),
  },
  "tally-stick": {
    hand: (s, info) =>
      info.earlierHands > 0 && s.add("relic", src("tally-stick"), `${name("tally-stick")} ×${info.earlierHands}`, { mult: cfg("tally-stick").mult * info.earlierHands }),
  },
  "black-mirror": { triggers: ({ index }) => (index === 0 ? cfg("black-mirror").triggers : 0) },
  "ancient-crown": {
    hand: (s, info) => info.combo === "four" && s.add("relic", src("ancient-crown"), name("ancient-crown"), { factor: cfg("ancient-crown").factor }),
  },
  "prism-lens": {
    card: (s, { card }, info) =>
      info.modifiersActive && card.modifier === "wild" && s.add("relic", src("prism-lens"), name("prism-lens"), { mult: cfg("prism-lens").mult }),
  },
  "alchemist-flask": {
    card: (s, { card }, info) =>
      info.modifiersActive && card.modifier && s.add("relic", src("alchemist-flask"), name("alchemist-flask"), { points: cfg("alchemist-flask").points }),
  },
  "storm-bottle": {
    hand: (s, info) =>
      (info.combo === "same-suit" || info.combo === "element-chain") &&
      s.add("relic", src("storm-bottle"), name("storm-bottle"), { factor: cfg("storm-bottle").factor }),
  },
  "thief-glove": {
    card: (s, { card, inCombo }) => !inCombo && s.add("relic", src("thief-glove"), name("thief-glove"), { coins: cfg("thief-glove").coins }),
  },
  "crown-of-ash": {
    hand: (s, info) =>
      s.add("relic", src("crown-of-ash"), `${name("crown-of-ash")} ×${info.relicCount}`, {
        factor: Math.round((1 + cfg("crown-of-ash").step * info.relicCount) * 100) / 100,
      }),
  },
  "heart-of-deck": {
    hand: (s, info) => info.firstHand && s.add("relic", src("heart-of-deck"), name("heart-of-deck"), { factor: cfg("heart-of-deck").factor }),
  },
  ouroboros: { triggers: () => cfg("ouroboros").triggers },
};

/** Relics whose effect sits outside scoring, handled by the run manager or shop. */
export const RUN_RELICS = ["old-map", "hourglass", "satchel", "merchant-scale", "bone-dice", "phoenix-feather", "starforge", "echo-chamber"];

/** Plain value used by relics that read a card's printed value. */
export { rankValue };
