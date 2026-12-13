import { create } from "zustand";
import { applyAction, dealerStep, settleRound, staked, startRound } from "../lib/blackjackEngine";
import { EMPTY_SHOE } from "../lib/deck";
import { limitOf } from "../lib/limits";
import { labelRound } from "../lib/statistics";
import type { Action, HandResult, Round, Shoe } from "../types/blackjack";
import { playSound } from "../hooks/useSound";
import { currentRules, useBjSettings } from "./settingsStore";
import { useBjProfile } from "./statisticsStore";

export type Phase = "betting" | "dealing" | "player" | "dealer" | "settled";

/** Seconds between the four cards of the deal. */
export const DEAL_GAP = 0.17;
/** How long cards take to arrive, in milliseconds. Input waits for them. */
const DEAL_MS = 1150;
const CARD_MS = 480;
const SPLIT_MS = 650;

interface GameState {
  phase: Phase;
  /** Counts up every round, so the table starts fresh. */
  roundId: number;
  /** The chips of the bet being made, in the order placed. */
  chips: number[];
  /** The last round's chips, offered again for the next bet. */
  lastChips: number[];
  round: Round | null;
  shoe: Shoe;
  /** A new shoe was shuffled for this round. */
  shuffled: boolean;
  results: HandResult[] | null;
  /** Cards are still moving. Every action waits until they land. */
  busy: boolean;
  /** How long the current movement lasts, and an id for it. */
  wait: number;
  moveId: number;
  /** Start delays for the cards of the opening deal, by card id. */
  delays: Record<string, number>;

  addChip: (value: number) => boolean;
  undoChip: () => void;
  clearBet: () => void;
  doubleBet: () => boolean;
  deal: () => boolean;
  act: (action: Action) => boolean;
  /** The cards have landed. */
  landed: () => void;
  dealerMove: () => void;
  nextRound: () => void;
}

export const sum = (chips: readonly number[]) => chips.reduce((total, chip) => total + chip, 0);

/** The largest bet allowed right now: the table maximum or the balance, whichever is lower. */
export function betCap(): number {
  return Math.min(limitOf(useBjSettings.getState().limit).max, useBjProfile.getState().balance);
}

/** Credits not on the table. */
export function available(state: Pick<GameState, "round" | "chips" | "phase">, balance: number): number {
  return balance - (state.phase === "betting" ? sum(state.chips) : staked(state.round));
}

export const useBjGame = create<GameState>()((set, get) => {
  const move = (wait: number) => set((s) => ({ busy: true, wait, moveId: s.moveId + 1 }));

  const settle = () => {
    const { round, chips } = get();
    if (!round || round.phase !== "done") return;
    const results = settleRound(round);
    useBjProfile.getState().recordRound(results);
    set({ phase: "settled", results, lastChips: chips });

    const label = labelRound(results);
    const dealerBust = results.some((r) => r.outcome === "dealer-bust");
    if (label === "blackjack") playSound("blackjack");
    else if (dealerBust && label === "win") playSound("dealerBust");
    else if (label === "win") playSound("win");
    else if (label === "push") playSound("push");
    else playSound("lose");
  };

  return {
    phase: "betting",
    roundId: 0,
    chips: [],
    lastChips: [],
    round: null,
    shoe: EMPTY_SHOE,
    shuffled: false,
    results: null,
    busy: false,
    wait: 0,
    moveId: 0,
    delays: {},

    addChip: (value) => {
      const { phase, chips } = get();
      if (phase !== "betting" || sum(chips) + value > betCap()) return false;
      set({ chips: [...chips, value] });
      playSound("chip");
      return true;
    },

    undoChip: () => {
      const { phase, chips } = get();
      if (phase === "betting" && chips.length) set({ chips: chips.slice(0, -1) });
    },

    clearBet: () => {
      if (get().phase === "betting") set({ chips: [] });
    },

    doubleBet: () => {
      const { phase, chips } = get();
      if (phase !== "betting" || !chips.length || sum(chips) * 2 > betCap()) return false;
      set({ chips: [...chips, ...chips] });
      playSound("chip");
      return true;
    },

    deal: () => {
      const { phase, chips, roundId } = get();
      const bet = sum(chips);
      const { min } = limitOf(useBjSettings.getState().limit);
      if (phase !== "betting" || bet < min || bet > betCap()) return false;

      const rules = currentRules();
      // A different number of decks needs a new shoe.
      const shoe = get().shoe.size === rules.decks * 52 ? get().shoe : EMPTY_SHOE;
      const round = startRound(shoe, bet, rules);
      const shuffled = round.shoe.generation !== shoe.generation;
      const [p0, p1] = round.hands[0].cards;
      const [d0, d1] = round.dealer;
      // A new shoe takes a moment to shuffle before the cards come out.
      const start = shuffled ? 0.45 : 0;
      const delays = Object.fromEntries([p0, d0, p1, d1].map((card, i) => [card.id, start + i * DEAL_GAP]));

      set({ phase: "dealing", round, shoe: round.shoe, shuffled, results: null, delays, roundId: roundId + 1 });
      move(DEAL_MS + start * 1000);
      if (shuffled) playSound("shuffle");
      playSound("place");
      for (let i = 0; i < 4; i++) playSound("deal", start + i * DEAL_GAP);
      playSound("flip", start + 0.55);
      return true;
    },

    act: (action) => {
      const { phase, round, busy } = get();
      if (phase !== "player" || busy || !round) return false;
      const next = applyAction(round, action, available(get(), useBjProfile.getState().balance));
      if (next === round) return false;

      const before = round.hands.reduce((n, h) => n + h.cards.length, 0);
      const added = next.hands.reduce((n, h) => n + h.cards.length, 0) - before;
      set({ round: next, shoe: next.shoe, phase: next.phase === "player" ? "player" : "dealer" });
      if (action === "double" || action === "split") playSound("chip");
      for (let i = 0; i < added; i++) playSound("deal", i * 0.15);
      if (added) move(action === "split" ? SPLIT_MS : CARD_MS);
      else playSound("click");
      return true;
    },

    landed: () => {
      const { phase, round } = get();
      set({ busy: false, wait: 0 });
      if (!round) return;
      if (phase === "dealing") {
        if (round.phase === "done") settle();
        else set({ phase: round.phase === "player" ? "player" : "dealer" });
      } else if (phase === "dealer" && round.phase === "done") {
        settle();
      }
    },

    dealerMove: () => {
      const { phase, round, busy } = get();
      if (phase !== "dealer" || busy || !round) return;
      if (round.phase === "done") return settle();
      const next = dealerStep(round);
      set({ round: next, shoe: next.shoe });
      playSound(next.dealer.length > round.dealer.length ? "deal" : "flip");
      move(CARD_MS);
    },

    nextRound: () => {
      const { phase, lastChips } = get();
      if (phase !== "settled") return;
      const again = sum(lastChips) <= betCap() ? lastChips : [];
      set({ phase: "betting", round: null, results: null, chips: again, shuffled: false, delays: {} });
    },
  };
});
