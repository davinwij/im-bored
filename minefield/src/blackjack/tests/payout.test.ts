import assert from "node:assert/strict";
import { test } from "node:test";
import { handOutcome, payoutFor } from "../lib/payout";
import type { Hand } from "../types/blackjack";
import { hand as cards } from "./helpers";

const make = (ranks: Parameters<typeof cards>, extra: Partial<Hand> = {}): Hand => ({
  id: 0,
  cards: cards(...ranks),
  bet: 100,
  doubled: false,
  split: false,
  done: true,
  surrendered: false,
  ...extra,
});

test("payouts: blackjack 3 to 2, a win 1 to 1, a push returns the bet", () => {
  assert.equal(payoutFor("blackjack", 100), 250);
  assert.equal(payoutFor("win", 100), 200);
  assert.equal(payoutFor("dealer-bust", 100), 200);
  assert.equal(payoutFor("push", 100), 100);
  assert.equal(payoutFor("surrender", 100), 50);
  assert.equal(payoutFor("lose", 100), 0);
  assert.equal(payoutFor("bust", 100), 0);
});

test("half credits are rounded down", () => {
  assert.equal(payoutFor("blackjack", 25), 62);
  assert.equal(payoutFor("surrender", 25), 12);
});

test("comparing hands", () => {
  assert.equal(handOutcome(make(["10", "9"]), cards("10", "8")), "win");
  assert.equal(handOutcome(make(["10", "7"]), cards("10", "8")), "lose");
  assert.equal(handOutcome(make(["10", "8"]), cards("9", "9")), "push");
  assert.equal(handOutcome(make(["10", "2"]), cards("10", "6", "9")), "dealer-bust");
  assert.equal(handOutcome(make(["10", "6", "9"]), cards("10", "6", "9")), "bust", "a busted player loses even if the dealer busts");
});

test("blackjack beats a three-card 21, and ties with the dealer's blackjack", () => {
  assert.equal(handOutcome(make(["A", "K"]), cards("7", "7", "7")), "blackjack");
  assert.equal(handOutcome(make(["A", "K"]), cards("A", "Q")), "push");
  assert.equal(handOutcome(make(["7", "7", "7"]), cards("A", "Q")), "lose");
});

test("21 on a split hand is not blackjack", () => {
  assert.equal(handOutcome(make(["A", "K"], { split: true }), cards("10", "9")), "win");
});

test("surrender is its own outcome", () => {
  assert.equal(handOutcome(make(["10", "6"], { surrendered: true }), cards("10", "7")), "surrender");
});
