import { ARCANA } from "../../data/arcana";
import { isFace } from "../deck/deckFactory";
import type { ArcanaEffect } from "./effectRegistry";

const src = (id: string) => ({ kind: "arcana" as const, id });
const cfg = (id: string) => ARCANA[id].config;
const name = (id: string) => ARCANA[id].name;

/** Passive Arcana effects by id. Invoke abilities live in the run manager. */
export const ARCANA_EFFECTS: Record<string, ArcanaEffect> = {
  fool: { hand: (s, info) => info.firstHand && s.add("arcana", src("fool"), name("fool"), { points: cfg("fool").points }) },
  magician: { triggers: ({ index }) => (index === 0 ? cfg("magician").triggers : 0) },
  priestess: {
    hand: (s, info) =>
      info.discardsLeft > 0 && s.add("arcana", src("priestess"), `${name("priestess")} ×${info.discardsLeft}`, { mult: cfg("priestess").mult * info.discardsLeft }),
  },
  empress: { value: (v, { card }) => (card.suit === "nature" ? v + cfg("empress").value : v) },
  emperor: {
    hand: (s, info) =>
      (info.combo === "triple" || info.combo === "four") && s.add("arcana", src("emperor"), name("emperor"), { mult: cfg("emperor").mult }),
  },
  hierophant: { hand: (s, info) => info.combo === "pair" && s.add("arcana", src("hierophant"), name("hierophant"), { points: cfg("hierophant").points }) },
  lovers: { hand: (s, info) => info.suits.size === 2 && s.add("arcana", src("lovers"), name("lovers"), { factor: cfg("lovers").factor }) },
  chariot: { hand: (s, info) => info.lastHand && s.add("arcana", src("chariot"), name("chariot"), { mult: cfg("chariot").mult }) },
  strength: { value: (v, { card }) => (isFace(card.rank) ? v + cfg("strength").value : v) },
  wheel: {
    hand: (s, _info, _a, rng) => {
      if (rng.chance(1 / cfg("wheel").odds)) s.add("arcana", src("wheel"), name("wheel"), { factor: cfg("wheel").factor });
    },
  },
  justice: {
    hand: (s, info) =>
      info.played.every((c) => info.members.has(c.id)) && s.add("arcana", src("justice"), name("justice"), { factor: cfg("justice").factor }),
  },
  death: {
    hand: (s, _info, item) => item.stacks > 0 && s.add("arcana", src("death"), `${name("death")} ×${item.stacks}`, { mult: cfg("death").mult * item.stacks }),
  },
  temperance: {
    hand: (s, info) => info.rawTotal <= cfg("temperance").limit && s.add("arcana", src("temperance"), name("temperance"), { mult: cfg("temperance").mult }),
  },
  devil: { hand: (s) => s.add("arcana", src("devil"), name("devil"), { factor: cfg("devil").factor }) },
  tower: {
    hand: (s, info) => info.runHand % cfg("tower").every === 0 && s.add("arcana", src("tower"), name("tower"), { factor: cfg("tower").factor }),
  },
  star: {
    value: (v, { card }, info) => (info.modifiersActive && card.modifier === "wild" ? v + cfg("star").value : v),
    card: (s, { card }, info) =>
      info.modifiersActive && card.modifier === "wild" && s.add("arcana", src("star"), name("star"), { coins: cfg("star").coins }),
  },
  moon: {
    card: (s, { card }, info) =>
      card.suit === "wave" && info.qualifying.includes("sequence") && s.add("arcana", src("moon"), name("moon"), { mult: cfg("moon").mult }),
  },
  sun: { card: (s, { card }) => card.suit === "flame" && s.add("arcana", src("sun"), name("sun"), { mult: cfg("sun").mult }) },
  world: { hand: (s, info) => info.suits.size === 4 && s.add("arcana", src("world"), name("world"), { factor: cfg("world").factor }) },
  abyss: { card: (s, { card }) => card.suit === "shadow" && s.add("arcana", src("abyss"), name("abyss"), { points: cfg("abyss").points }) },
};

/** Arcana with effects outside scoring: Invoke abilities and run-wide changes. */
export const RUN_ARCANA = ["hermit", "hanged", "judgement", "oracle", "devil", "death"];
