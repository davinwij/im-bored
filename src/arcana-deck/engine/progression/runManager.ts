import type { Card } from "../../types/card";
import type { PlayResult } from "../../types/scoring";
import type { Run, RunMode, RunStats } from "../../types/run";
import { ARCANA } from "../../data/arcana";
import { cardLabel } from "../../data/cards";
import { FINAL_ENCOUNTER, OMENS, STARTING } from "../../data/encounters";
import { MAX_RELICS, RELICS } from "../../data/relics";
import { createStandardDeck, rankOrder, rankValue } from "../deck/deckFactory";
import { drawToHandSize, removeFromHand } from "../deck/draw";
import { check } from "../errors";
import { createRng, hashSeed, randomSeed, rngFor } from "../random";
import { scorePlay } from "../scoring/scoringPipeline";
import { generateShop } from "../shop/shopGenerator";
import { startEncounter } from "./encounterGenerator";
import { bossReward, clearSummary } from "./rewardGenerator";

/** The smallest deck allowed. Removing or destroying cards stops here. */
export const MIN_DECK = 20;

const BASE_POOL = {
  relics: Object.keys(RELICS).filter((id) => !RELICS[id].locked),
  arcana: Object.keys(ARCANA).filter((id) => !ARCANA[id].locked),
};

const EMPTY_STATS: RunStats = {
  handsPlayed: 0,
  cardsPlayed: 0,
  combos: {},
  bestHand: null,
  totalScore: 0,
  coinsEarned: 0,
  cardsRemoved: 0,
  encountersCleared: 0,
  cardUse: {},
};

export interface NewRunOptions {
  mode?: RunMode;
  seed?: string;
  /** For Daily runs: the local date, such as 2026-12-11. */
  date?: string;
  /** Unlocked relic and Arcana ids, added to the base pool. Daily runs ignore them. */
  unlocked?: { relics: string[]; arcana: string[] };
}

/** The seed of a day's Daily Challenge. */
export const dailySeed = (date: string) => `DAILY-${date}`;

export function dailyOmen(date: string): string {
  return rngFor(dailySeed(date), "omen").pick(Object.keys(OMENS));
}

export function createRun(options: NewRunOptions = {}): Run {
  const mode = options.mode ?? "standard";
  const seed = mode === "daily" ? dailySeed(options.date ?? "") : (options.seed ?? randomSeed());
  const { cards, nextId } = createStandardDeck();
  const extra = mode === "daily" ? undefined : options.unlocked;
  const run: Run = {
    version: 1,
    id: `${seed}-${Date.now().toString(36)}`,
    mode,
    seed,
    rng: hashSeed(`${seed}:play`),
    ...(mode === "daily" ? { daily: { date: options.date ?? "", omen: dailyOmen(options.date ?? "") } } : {}),
    pool: {
      relics: [...new Set([...BASE_POOL.relics, ...(extra?.relics ?? [])])].filter((id) => RELICS[id]),
      arcana: [...new Set([...BASE_POOL.arcana, ...(extra?.arcana ?? [])])].filter((id) => ARCANA[id]),
    },
    deck: cards,
    nextCardId: nextId,
    relics: [],
    arcana: [],
    coins: STARTING.coins,
    encounterIndex: 0,
    phase: "encounter",
    encounter: null,
    shop: null,
    reward: null,
    clear: null,
    removeCost: STARTING.removeCost,
    handsPlayed: 0,
    stats: EMPTY_STATS,
    notices: [],
  };
  return startEncounter(run);
}

export const cardById = (run: Run, id: string) => run.deck.find((c) => c.id === id);

export function cardsByIds(run: Run, ids: readonly string[]): Card[] {
  return ids.map((id) => {
    const card = cardById(run, id);
    check(card, "That card is not in your deck");
    return card;
  });
}

function validSelection(run: Run, ids: readonly string[]) {
  check(run.phase === "encounter" && run.encounter, "No encounter is in progress");
  check(ids.length >= 1, "Select at least one card");
  check(ids.length <= STARTING.maxSelected, `Select at most ${STARTING.maxSelected} cards`);
  check(new Set(ids).size === ids.length, "A card was selected twice");
  const hand = new Set(run.encounter.hand);
  check(ids.every((id) => hand.has(id)), "Those cards are not in your hand");
  return run.encounter;
}

const addCoins = (run: Run, amount: number): Pick<Run, "coins" | "stats"> => ({
  coins: Math.max(0, run.coins + amount),
  stats: { ...run.stats, coinsEarned: run.stats.coinsEarned + Math.max(0, amount) },
});

/** Removes cards from the deck for good, and from the current encounter. */
function destroyCards(run: Run, ids: readonly string[]): Run {
  if (!ids.length) return run;
  const gone = new Set(ids);
  const encounter = run.encounter && {
    ...removeFromHand(run.encounter, ids),
    drawPile: run.encounter.drawPile.filter((id) => !gone.has(id)),
  };
  return { ...run, deck: run.deck.filter((c) => !gone.has(c.id)), encounter };
}

/** Plays the selected cards, in the order given. */
export function playHand(run: Run, ids: readonly string[]): { run: Run; result: PlayResult } {
  const encounter = validSelection(run, ids);
  const handSize = encounter.hand.length;
  check(
    ids.length >= Math.min(encounter.rules.minCards, handSize),
    `This boss needs at least ${encounter.rules.minCards} cards in every hand`,
  );

  const played = cardsByIds(run, ids);
  const chosen = new Set(ids);
  const held = cardsByIds(run, encounter.hand.filter((id) => !chosen.has(id)));
  const rng = createRng(run.rng);
  const result = scorePlay({
    played,
    held,
    relics: run.relics,
    arcana: run.arcana,
    rules: encounter.rules,
    state: {
      earlierHands: encounter.handsPlayed,
      runHands: run.handsPlayed,
      handsLeft: encounter.handsLeft,
      discardsLeft: encounter.discardsLeft,
      coins: run.coins,
    },
    rng,
  });

  // Cards that grew (Bloom).
  const deck = run.deck.map((c) => (result.grown[c.id] ? { ...c, bonus: c.bonus + result.grown[c.id] } : c));
  const cardUse = { ...run.stats.cardUse };
  for (const card of played) cardUse[`${card.rank}-${card.suit}`] = (cardUse[`${card.rank}-${card.suit}`] ?? 0) + 1;
  const best = run.stats.bestHand;

  let next: Run = {
    ...run,
    rng: rng.state,
    deck,
    ...addCoins(run, result.coins),
    handsPlayed: run.handsPlayed + 1,
    encounter: drawToHandSize({
      ...removeFromHand(encounter, ids),
      score: Math.min(Number.MAX_SAFE_INTEGER, encounter.score + result.total),
      handsLeft: encounter.handsLeft - 1,
      handsPlayed: encounter.handsPlayed + 1,
      lastPlay: result,
    }),
  };
  next.stats = {
    ...next.stats,
    handsPlayed: run.stats.handsPlayed + 1,
    cardsPlayed: run.stats.cardsPlayed + played.length,
    combos: { ...run.stats.combos, [result.combo]: (run.stats.combos[result.combo] ?? 0) + 1 },
    bestHand: !best || result.total > best.total ? { total: result.total, combo: result.combo } : best,
    totalScore: run.stats.totalScore + result.total,
    cardUse,
  };

  if (result.destroyed.length) {
    const names = result.destroyed.map((id) => cardById(next, id)).filter(Boolean).map((c) => cardLabel(c!.rank, c!.suit));
    next = destroyCards(next, result.destroyed.slice(0, Math.max(0, next.deck.length - MIN_DECK)));
    next.notices = [...next.notices, ...names.map((n) => `${n} shattered`)];
  }
  return { run: settleEncounter(next), result };
}

/** After a hand: cleared, out of hands, or keep going. */
function settleEncounter(run: Run): Run {
  const encounter = run.encounter!;
  if (encounter.score >= encounter.target) {
    const clear = clearSummary(run, encounter);
    const paid = addCoins(run, clear.total);
    return { ...run, ...paid, phase: "cleared", clear, stats: { ...paid.stats, encountersCleared: run.stats.encountersCleared + 1 } };
  }
  const stuck = encounter.hand.length === 0;
  if (encounter.handsLeft > 0 && !stuck) return run;
  const phoenix = run.relics.findIndex((r) => r.id === "phoenix-feather");
  if (phoenix >= 0 && !stuck) {
    return {
      ...run,
      relics: run.relics.filter((_, i) => i !== phoenix),
      encounter: { ...encounter, handsLeft: encounter.handsLeft + RELICS["phoenix-feather"].config.hands, revived: true },
      notices: [...run.notices, "The Phoenix Feather burned. One more hand"],
    };
  }
  return { ...run, phase: "defeat" };
}

/** Throws the selected cards away and draws new ones. */
export function discardCards(run: Run, ids: readonly string[]): Run {
  const encounter = validSelection(run, ids);
  check(encounter.discardsLeft > 0, "No discards left");
  const cards = cardsByIds(run, ids);
  const sparks = encounter.rules.silence || encounter.rules.noCoins ? 0 : cards.filter((c) => c.modifier === "spark").length;
  let next: Run = {
    ...run,
    ...addCoins(run, sparks),
    encounter: drawToHandSize({ ...removeFromHand(encounter, ids), discardsLeft: encounter.discardsLeft - 1 }),
  };
  const heart = next.relics.findIndex((r) => r.id === "glass-heart");
  if (heart >= 0) {
    next = { ...next, relics: next.relics.filter((_, i) => i !== heart), notices: [...next.notices, "The Glass Heart broke"] };
  }
  return next.encounter!.hand.length === 0 ? settleEncounter(next) : next;
}

/** Uses an Arcana's Invoke ability. Death needs exactly one selected card. */
export function invokeArcana(run: Run, slot: number, selected: readonly string[] = []): Run {
  check(run.phase === "encounter" && run.encounter, "Invoke works during an encounter");
  const arcana = run.arcana[slot];
  check(arcana, "No Arcana in that slot");
  const def = ARCANA[arcana.id];
  check(def.kind === "invoke", `${def.name} has no Invoke ability`);
  check(!arcana.used, `${def.name} was already invoked this encounter`);
  const used = run.arcana.map((a, i) => (i === slot ? { ...a, used: true } : a));
  const encounter = run.encounter;

  switch (arcana.id) {
    case "hermit": {
      const gain = Math.min(def.config.max, Math.floor(run.coins / 2));
      return { ...run, ...addCoins(run, gain), arcana: used };
    }
    case "hanged":
      return { ...run, arcana: used, encounter: { ...encounter, discardsLeft: encounter.discardsLeft + def.config.discards } };
    case "judgement":
      return { ...run, arcana: used, encounter: { ...encounter, handsLeft: encounter.handsLeft + def.config.hands } };
    case "death": {
      check(selected.length === 1, "Select one card for Death to take");
      check(encounter.hand.includes(selected[0]), "That card is not in your hand");
      check(run.deck.length > MIN_DECK, `Your deck can't go below ${MIN_DECK} cards`);
      const card = cardById(run, selected[0])!;
      const withStack = used.map((a, i) => (i === slot ? { ...a, stacks: a.stacks + 1 } : a));
      const next = destroyCards({ ...run, arcana: withStack }, selected);
      return {
        ...next,
        encounter: drawToHandSize(next.encounter!),
        notices: [...next.notices, `Death took the ${cardLabel(card.rank, card.suit)}`],
      };
    }
    default:
      return run;
  }
}

export type SortMode = "rank" | "suit" | "value" | "drawn";

export function sortHand(run: Run, mode: SortMode): Run {
  if (!run.encounter) return run;
  const encounter = run.encounter;
  const cards = cardsByIds(run, encounter.hand);
  const suitOrder = ["flame", "wave", "nature", "shadow"];
  const compare: Record<SortMode, (a: Card, b: Card) => number> = {
    rank: (a, b) => rankOrder(b.rank) - rankOrder(a.rank) || suitOrder.indexOf(a.suit) - suitOrder.indexOf(b.suit),
    suit: (a, b) => suitOrder.indexOf(a.suit) - suitOrder.indexOf(b.suit) || rankOrder(b.rank) - rankOrder(a.rank),
    value: (a, b) => rankValue(b.rank) + b.level * 5 + b.bonus - (rankValue(a.rank) + a.level * 5 + a.bonus) || rankOrder(b.rank) - rankOrder(a.rank),
    drawn: (a, b) => (encounter.drawn[a.id] ?? 0) - (encounter.drawn[b.id] ?? 0),
  };
  return { ...run, encounter: { ...encounter, hand: [...cards].sort(compare[mode]).map((c) => c.id) } };
}

/** Puts the hand in the player's own order. The ids must be the same cards. */
export function reorderHand(run: Run, ids: readonly string[]): Run {
  if (!run.encounter) return run;
  const current = [...run.encounter.hand].sort().join();
  if ([...ids].sort().join() !== current) return run;
  return { ...run, encounter: { ...run.encounter, hand: [...ids] } };
}

export const isFinalEncounter = (run: Run) => run.encounterIndex === FINAL_ENCOUNTER && run.mode !== "endless";

/** From the cleared screen: the boss reward, the shop, or victory. */
export function continueAfterClear(run: Run): Run {
  check(run.phase === "cleared" && run.encounter, "Nothing to continue from");
  if (isFinalEncounter(run)) return { ...run, phase: "victory" };
  if (run.encounter.kind === "boss") {
    const relics = bossReward(run);
    if (relics.length) return { ...run, phase: "reward", reward: { relics } };
  }
  return openShop(run);
}

export const SKIP_REWARD_COINS = 4;

/** Takes one relic from the boss reward, or skips it for coins. */
export function chooseReward(run: Run, relicId: string | null): Run {
  check(run.phase === "reward" && run.reward, "No reward to choose");
  if (relicId === null) return openShop({ ...run, ...addCoins(run, SKIP_REWARD_COINS) });
  check(run.reward.relics.includes(relicId), "That relic isn't offered");
  check(run.relics.length < MAX_RELICS, `You can carry ${MAX_RELICS} relics. Skip this one instead`);
  return openShop({ ...run, relics: [...run.relics, { id: relicId }] });
}

function openShop(run: Run): Run {
  return { ...run, phase: "shop", reward: null, shop: generateShop(run, 0) };
}

/** Leaves the shop for the next encounter. */
export function leaveShop(run: Run): Run {
  check(run.phase === "shop", "You're not in the shop");
  return startEncounter({ ...run, encounterIndex: run.encounterIndex + 1 });
}

/** After winning a standard run: keep going with ever higher targets. */
export function continueEndless(run: Run): Run {
  check(run.phase === "victory" && run.mode === "standard", "Only a won standard run can go on into Endless");
  return openShop({ ...run, mode: "endless" });
}

/** Moves notices out of the run once the interface has shown them. */
export const clearNotices = (run: Run): Run => (run.notices.length ? { ...run, notices: [] } : run);
