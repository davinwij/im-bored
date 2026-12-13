/**
 * The rules of a round, as pure functions: each takes a round and returns a new
 * one, so the interface can't change cards behind the engine's back and every
 * step can be tested on its own.
 */
import type { Action, Card, Hand, HandResult, Round, Rules, Shoe } from "../types/blackjack";
import { createShoe, needsShuffle } from "./deck";
import { handValue, isBlackjack, isBust, isPair } from "./handEvaluator";
import { handOutcome, payoutFor } from "./payout";

export const MAX_HANDS = 4;

export const DEFAULT_RULES: Rules = { decks: 6, surrender: true, reshuffleAt: 0.25 };

function copy(round: Round): Round {
  return {
    ...round,
    shoe: { ...round.shoe, cards: [...round.shoe.cards] },
    dealer: [...round.dealer],
    hands: round.hands.map((hand) => ({ ...hand, cards: [...hand.cards] })),
  };
}

const cardsOnTable = (round: Round) => [...round.dealer, ...round.hands.flatMap((hand) => hand.cards)];

/** Takes the next card. If the shoe runs dry, a new one is shuffled without the cards on the table. */
function draw(round: Round, random: () => number): Card {
  if (round.shoe.cards.length === 0) {
    round.shoe = createShoe(round.rules.decks, round.shoe.generation + 1, random, cardsOnTable(round));
  }
  return round.shoe.cards.pop()!;
}

/**
 * Deals a new round: player, dealer, player, dealer, the dealer's second card
 * face down. If either side has blackjack the round is over at once.
 */
export function startRound(shoe: Shoe, bet: number, rules: Rules, random: () => number = Math.random): Round {
  if (!Number.isInteger(bet) || bet <= 0) throw new Error(`Invalid bet: ${bet}`);
  const ready = needsShuffle(shoe, rules) ? createShoe(rules.decks, shoe.generation + 1, random) : shoe;
  const hand: Hand = { id: 0, cards: [], bet, doubled: false, split: false, done: false, surrendered: false };
  const round: Round = {
    shoe: { ...ready, cards: [...ready.cards] },
    dealer: [],
    hands: [hand],
    active: 0,
    phase: "player",
    holeHidden: true,
    rules,
  };

  hand.cards.push(draw(round, random));
  round.dealer.push(draw(round, random));
  hand.cards.push(draw(round, random));
  round.dealer.push(draw(round, random));

  if (isBlackjack(hand.cards) || isBlackjack(round.dealer)) {
    hand.done = true;
    round.phase = "done";
    round.holeHidden = false;
  }
  return round;
}

export type Legal = Record<Action, boolean>;

/** What the player may do now. `available` is the credits not already on the table. */
export function legalActions(round: Round, available: number): Legal {
  const hand = round.hands[round.active];
  if (round.phase !== "player" || !hand || hand.done) {
    return { hit: false, stand: false, double: false, split: false, surrender: false };
  }
  const firstTwo = hand.cards.length === 2;
  return {
    hit: true,
    stand: true,
    double: firstTwo && available >= hand.bet,
    split: firstTwo && isPair(hand.cards) && round.hands.length < MAX_HANDS && available >= hand.bet,
    surrender: round.rules.surrender && firstTwo && !hand.split && round.hands.length === 1,
  };
}

/** Moves on to the next unfinished hand, or to the dealer once every hand is done. */
function advance(round: Round) {
  while (round.active < round.hands.length) {
    const hand = round.hands[round.active];
    // 21 can't be improved, so it stands by itself.
    if (!hand.done && handValue(hand.cards).total >= 21) hand.done = true;
    if (!hand.done) return;
    round.active++;
  }
  round.active = round.hands.length - 1;
  round.phase = "dealer";
}

/**
 * Plays one action on the current hand. An action that isn't allowed returns
 * the same round object, so callers can tell nothing happened.
 */
export function applyAction(round: Round, action: Action, available: number, random: () => number = Math.random): Round {
  if (!legalActions(round, available)[action]) return round;
  const next = copy(round);
  const hand = next.hands[next.active];

  switch (action) {
    case "hit":
      hand.cards.push(draw(next, random));
      break;
    case "stand":
      hand.done = true;
      break;
    case "double":
      hand.bet *= 2;
      hand.doubled = true;
      hand.cards.push(draw(next, random));
      hand.done = true;
      break;
    case "surrender":
      hand.surrendered = true;
      hand.done = true;
      break;
    case "split": {
      const [first, second] = hand.cards;
      const nextId = Math.max(...next.hands.map((h) => h.id)) + 1;
      const twin: Hand = { ...hand, id: nextId, cards: [second], split: true };
      hand.cards = [first];
      hand.split = true;
      next.hands.splice(next.active + 1, 0, twin);
      hand.cards.push(draw(next, random));
      twin.cards.push(draw(next, random));
      // Split aces get one card each and no more.
      if (first.rank === "A") hand.done = twin.done = true;
      break;
    }
  }
  advance(next);
  return next;
}

/** True if some hand is still in play, so the dealer has to draw. */
const anyLive = (round: Round) => round.hands.some((hand) => !hand.surrendered && !isBust(hand.cards));

/**
 * One move of the dealer: turn the hidden card, then draw one card at a time.
 * The dealer draws to 16 and stands on every 17, soft or hard.
 */
export function dealerStep(round: Round, random: () => number = Math.random): Round {
  if (round.phase !== "dealer") return round;
  const next = copy(round);
  if (next.holeHidden) next.holeHidden = false;
  else next.dealer.push(draw(next, random));
  if (!anyLive(next) || handValue(next.dealer).total >= 17) next.phase = "done";
  return next;
}

export function settleRound(round: Round): HandResult[] {
  if (round.phase !== "done") throw new Error("The round isn't finished yet.");
  return round.hands.map((hand) => {
    const outcome = handOutcome(hand, round.dealer);
    const payout = payoutFor(outcome, hand.bet);
    return { handId: hand.id, outcome, bet: hand.bet, payout, net: payout - hand.bet };
  });
}

/** Credits on the table in this round. */
export const staked = (round: Round | null) => round?.hands.reduce((sum, hand) => sum + hand.bet, 0) ?? 0;
