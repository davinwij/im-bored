import { SUITS, type Suit } from "../../types/card";
import { BOSSES } from "../../data/bosses";
import { ACTS, ENCOUNTERS_PER_ACT } from "../../data/encounters";
import { rngFor } from "../random";
import { shuffle } from "../deck/shuffle";

const ALL = Object.keys(BOSSES);

/** The boss of each Act. No boss shows up twice in one run. */
export function actBosses(seed: string): string[] {
  const rng = rngFor(seed, "bosses");
  const picked: string[] = [];
  for (let act = 1; act <= ACTS; act++) {
    const pool = ALL.filter((id) => BOSSES[id].acts.includes(act) && !picked.includes(id));
    picked.push(rng.pick(pool));
  }
  return picked;
}

/** Bosses for an encounter, or none. Endless bosses bring two rules at once. */
export function bossesFor(seed: string, index: number): string[] {
  if (index % ENCOUNTERS_PER_ACT !== ENCOUNTERS_PER_ACT - 1) return [];
  const act = Math.floor(index / ENCOUNTERS_PER_ACT);
  if (act < ACTS) return [actBosses(seed)[act]];
  return shuffle(ALL, rngFor(seed, "endless-boss", index)).slice(0, 2);
}

export function judgeSuit(seed: string, index: number): Suit {
  return rngFor(seed, "judge", index).pick(SUITS);
}
