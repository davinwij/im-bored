import assert from "node:assert/strict";
import { test } from "node:test";
import { applyAction, dealerStep, legalActions, settleRound, startRound } from "../lib/blackjackEngine";
import { cardKey, createShoe } from "../lib/deck";
import { handValue } from "../lib/handEvaluator";
import type { Round } from "../types/blackjack";
import { RULES, rigged } from "./helpers";

const RICH = 1_000_000;
const ranks = (cards: { rank: string }[]) => cards.map((c) => c.rank);

/** Lets the dealer finish. */
function playDealer(round: Round): Round {
  let r = round;
  for (let i = 0; i < 20 && r.phase === "dealer"; i++) r = dealerStep(r);
  return r;
}

test("cards are dealt player, dealer, player, dealer, with the dealer's second card hidden", () => {
  const round = startRound(rigged("2", "3", "4", "5"), 100, RULES);
  assert.deepEqual(ranks(round.hands[0].cards), ["2", "4"]);
  assert.deepEqual(ranks(round.dealer), ["3", "5"]);
  assert.equal(round.holeHidden, true);
  assert.equal(round.phase, "player");
});

test("bets must be positive whole numbers", () => {
  assert.throws(() => startRound(rigged("2", "3", "4", "5"), 0, RULES));
  assert.throws(() => startRound(rigged("2", "3", "4", "5"), 12.5, RULES));
});

test("a player blackjack ends the round at once and pays 3 to 2", () => {
  const round = startRound(rigged("A", "9", "K", "7"), 100, RULES);
  assert.equal(round.phase, "done");
  assert.equal(round.holeHidden, false);
  assert.deepEqual(settleRound(round)[0], { handId: 0, outcome: "blackjack", bet: 100, payout: 250, net: 150 });
});

test("a dealer blackjack ends the round before the player acts", () => {
  const round = startRound(rigged("10", "A", "9", "K"), 100, RULES);
  assert.equal(round.phase, "done");
  assert.equal(legalActions(round, RICH).hit, false);
  assert.equal(settleRound(round)[0].outcome, "lose");
});

test("two blackjacks push", () => {
  const round = startRound(rigged("A", "A", "K", "Q"), 100, RULES);
  assert.equal(settleRound(round)[0].outcome, "push");
  assert.equal(settleRound(round)[0].payout, 100);
});

test("hitting past 21 busts, and the dealer only turns the hidden card", () => {
  let round = startRound(rigged("10", "9", "6", "7", "K", "5"), 100, RULES);
  round = applyAction(round, "hit", RICH);
  assert.equal(handValue(round.hands[0].cards).total, 26);
  assert.equal(round.phase, "dealer");
  round = dealerStep(round);
  assert.equal(round.holeHidden, false);
  assert.equal(round.phase, "done");
  assert.equal(round.dealer.length, 2, "the dealer draws nothing when every hand has bust");
  assert.equal(settleRound(round)[0].outcome, "bust");
});

test("the dealer draws to 16 and stands on 17", () => {
  let round = startRound(rigged("10", "10", "8", "6", "3", "5"), 100, RULES);
  round = applyAction(round, "stand", RICH);
  round = playDealer(round);
  assert.deepEqual(ranks(round.dealer), ["10", "6", "3"]);
  assert.equal(settleRound(round)[0].outcome, "lose", "19 beats the player's 18");
});

test("the dealer stands on soft 17", () => {
  let round = startRound(rigged("10", "A", "8", "6", "5"), 100, RULES);
  round = applyAction(round, "stand", RICH);
  round = playDealer(round);
  assert.deepEqual(ranks(round.dealer), ["A", "6"]);
  assert.equal(settleRound(round)[0].outcome, "win");
});

test("the dealer can bust", () => {
  let round = startRound(rigged("10", "10", "8", "6", "K"), 100, RULES);
  round = playDealer(applyAction(round, "stand", RICH));
  assert.equal(settleRound(round)[0].outcome, "dealer-bust");
});

test("double down doubles the bet, takes one card and stands", () => {
  let round = startRound(rigged("6", "10", "5", "7", "2"), 100, RULES);
  round = applyAction(round, "double", RICH);
  assert.equal(round.hands[0].bet, 200);
  assert.equal(round.hands[0].cards.length, 3);
  assert.equal(round.phase, "dealer");
  round = playDealer(round);
  assert.equal(settleRound(round)[0].outcome, "lose");
  assert.equal(settleRound(round)[0].net, -200);
});

test("double down needs enough credits, and only on the first two cards", () => {
  let round = startRound(rigged("6", "10", "5", "7", "2", "3"), 100, RULES);
  assert.equal(legalActions(round, 99).double, false);
  assert.equal(legalActions(round, 100).double, true);
  round = applyAction(round, "hit", RICH);
  assert.equal(legalActions(round, RICH).double, false);
});

test("a pair splits into two hands with their own bets and cards", () => {
  let round = startRound(rigged("8", "10", "8", "7", "3", "K"), 100, RULES);
  assert.equal(legalActions(round, 99).split, false, "needs credits for the second bet");
  round = applyAction(round, "split", RICH);
  assert.equal(round.hands.length, 2);
  assert.deepEqual(ranks(round.hands[0].cards), ["8", "3"]);
  assert.deepEqual(ranks(round.hands[1].cards), ["8", "K"]);
  assert.deepEqual(round.hands.map((h) => h.bet), [100, 100]);
  assert.equal(round.active, 0);
});

test("split hands are played one after the other and settled separately", () => {
  // Player 8 8, dealer 10 7. Hands become 8+3 then 8+K. First hand hits a 10 for 21.
  let round = startRound(rigged("8", "10", "8", "7", "3", "K", "10"), 100, RULES);
  round = applyAction(round, "split", RICH);
  round = applyAction(round, "hit", RICH);
  assert.equal(handValue(round.hands[0].cards).total, 21);
  assert.equal(round.active, 1, "21 stands by itself and play moves on");
  round = applyAction(round, "stand", RICH);
  round = playDealer(round);
  const results = settleRound(round);
  assert.deepEqual(results.map((r) => r.outcome), ["win", "win"]);
  assert.deepEqual(results.map((r) => r.payout), [200, 200], "21 after a split pays 1 to 1");
});

test("split aces get one card each and no more", () => {
  let round = startRound(rigged("A", "9", "A", "8", "K", "5"), 100, RULES);
  round = applyAction(round, "split", RICH);
  assert.equal(round.phase, "dealer");
  assert.ok(round.hands.every((h) => h.cards.length === 2 && h.done));
  round = playDealer(round);
  assert.deepEqual(settleRound(round).map((r) => r.outcome), ["win", "lose"]);
});

test("a round has at most four hands", () => {
  let round = startRound(rigged("8", "10", "8", "9", "8", "8", "8", "2", "2", "2", "2"), 10, RULES);
  round = applyAction(round, "split", RICH);
  round = applyAction(round, "split", RICH);
  round = applyAction(round, "split", RICH);
  assert.equal(round.hands.length, 4);
  assert.equal(legalActions(round, RICH).split, false);
  assert.equal(new Set(round.hands.map((h) => h.id)).size, 4);
});

test("surrender returns half the bet, only as the first move, and only if the table allows it", () => {
  let round = startRound(rigged("10", "10", "6", "7", "2"), 100, RULES);
  assert.equal(legalActions(round, RICH).surrender, true);
  assert.equal(legalActions({ ...round, rules: { ...RULES, surrender: false } }, RICH).surrender, false);
  round = applyAction(round, "surrender", RICH);
  round = playDealer(round);
  assert.deepEqual(settleRound(round)[0], { handId: 0, outcome: "surrender", bet: 100, payout: 50, net: -50 });

  let other = startRound(rigged("10", "10", "2", "7", "2"), 100, RULES);
  other = applyAction(other, "hit", RICH);
  assert.equal(legalActions(other, RICH).surrender, false);
});

test("no player action works outside the player's turn", () => {
  let round = startRound(rigged("10", "10", "8", "7", "2"), 100, RULES);
  round = applyAction(round, "stand", RICH);
  for (const action of ["hit", "stand", "double", "split", "surrender"] as const) {
    assert.equal(applyAction(round, action, RICH), round);
  }
  assert.equal(dealerStep(startRound(rigged("10", "10", "8", "7"), 100, RULES)).phase, "player", "the dealer waits");
  assert.throws(() => settleRound(round), "can't settle before the dealer finishes");
});

test("rounds don't change the round they were given", () => {
  const round = startRound(rigged("10", "10", "6", "7", "2"), 100, RULES);
  const before = JSON.stringify(round);
  applyAction(round, "hit", RICH);
  applyAction(round, "double", RICH);
  assert.equal(JSON.stringify(round), before);
});

test("if the shoe runs out mid-round, a new one is shuffled without the cards on the table", () => {
  let round = startRound(rigged("2", "10", "2", "6"), 10, { ...RULES, decks: 1 });
  round = applyAction(round, "hit", RICH);
  assert.equal(round.shoe.generation, 1);
  assert.equal(round.shoe.cards.length, 51 - 0, "a whole deck minus the card just dealt");
  const keys = [...round.dealer, ...round.hands.flatMap((h) => h.cards)].map(cardKey);
  assert.equal(new Set(keys).size, keys.length);
});

test("a long session never deals the same card twice from one shoe", () => {
  let shoe = createShoe(2, 1);
  const seen = new Map<number, Set<string>>();
  for (let i = 0; i < 300; i++) {
    let round = startRound(shoe, 10, { ...RULES, decks: 2, reshuffleAt: 0.25 });
    while (round.phase === "player") round = applyAction(round, handValue(round.hands[round.active].cards).total < 15 ? "hit" : "stand", RICH);
    round = playDealer(round);
    settleRound(round);
    for (const card of [...round.dealer, ...round.hands.flatMap((h) => h.cards)]) {
      const ids = seen.get(round.shoe.generation) ?? new Set();
      assert.ok(!ids.has(card.id), `dealt twice: ${card.id}`);
      ids.add(card.id);
      seen.set(round.shoe.generation, ids);
    }
    shoe = round.shoe;
  }
});
