import "../../store/testStorage";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createShoe } from "../lib/deck";
import { EMPTY_STATISTICS, STARTING_BALANCE } from "../lib/statistics";
import { betCap, sum, useBjGame } from "../store/gameStore";
import { useBjSettings } from "../store/settingsStore";
import { useBjProfile } from "../store/statisticsStore";
import type { Rank } from "../types/blackjack";
import { card } from "./helpers";

const game = () => useBjGame.getState();
const profile = () => useBjProfile.getState();

/** A six-deck shoe whose next cards are these ranks, in deal order. */
function stack(...ranks: Rank[]) {
  const shoe = createShoe(6, 5);
  shoe.cards.push(...ranks.map((rank) => card(rank)).reverse());
  shoe.size = 312;
  useBjGame.setState({ shoe });
}

/** Lets every movement finish and the dealer play out. */
function finish() {
  for (let i = 0; i < 30 && game().phase !== "settled"; i++) {
    if (game().busy) game().landed();
    else if (game().phase === "dealer") game().dealerMove();
    else break;
  }
}

beforeEach(() => {
  useBjSettings.setState({ decks: 6, limit: "standard", surrender: true, soundOn: false });
  useBjProfile.setState({ ...EMPTY_STATISTICS, balance: STARTING_BALANCE, history: [], lastBonusDay: null });
  useBjGame.setState({ phase: "betting", chips: [], lastChips: [], round: null, results: null, busy: false });
});

test("bets can't pass the table maximum or the balance", () => {
  assert.equal(betCap(), 5_000);
  for (let i = 0; i < 5; i++) game().addChip(1_000);
  assert.equal(game().addChip(10), false);
  assert.equal(sum(game().chips), 5_000);
  useBjProfile.setState({ balance: 60 });
  game().clearBet();
  game().addChip(50);
  assert.equal(game().addChip(25), false);
  assert.equal(game().doubleBet(), false);
});

test("undo takes back the last chip", () => {
  game().addChip(100);
  game().addChip(25);
  game().undoChip();
  assert.deepEqual(game().chips, [100]);
});

test("nothing is dealt without a bet of at least the table minimum", () => {
  assert.equal(game().deal(), false);
  useBjSettings.setState({ limit: "high" });
  game().addChip(50);
  assert.equal(game().deal(), false);
});

test("input waits while the cards are moving", () => {
  stack("10", "10", "6", "7", "5");
  game().addChip(100);
  game().deal();
  assert.equal(game().phase, "dealing");
  assert.equal(game().act("hit"), false);
  game().landed();
  assert.equal(game().phase, "player");
  assert.equal(game().act("hit"), true);
  assert.equal(game().act("stand"), false, "the new card is still moving");
});

test("a won round pays out and is recorded", () => {
  stack("10", "10", "9", "7");
  game().addChip(100);
  game().deal();
  game().landed();
  game().act("stand");
  finish();
  assert.equal(game().phase, "settled");
  assert.equal(profile().balance, STARTING_BALANCE + 100);
  assert.equal(profile().wins, 1);
  assert.deepEqual(profile().history, [{ label: "win", net: 100 }]);
});

test("a blackjack pays 3 to 2 without any action", () => {
  stack("A", "9", "K", "7");
  game().addChip(100);
  game().deal();
  finish();
  assert.equal(profile().balance, STARTING_BALANCE + 150);
  assert.equal(profile().blackjacks, 1);
});

test("doubling needs credits beyond the bet already on the table", () => {
  useBjProfile.setState({ balance: 150 });
  stack("6", "10", "5", "7", "2");
  game().addChip(100);
  game().deal();
  game().landed();
  assert.equal(game().act("double"), false);
  assert.equal(game().act("stand"), true);
  finish();
  assert.equal(profile().balance, 50);
});

test("the next round offers the same bet if it is still affordable", () => {
  stack("10", "10", "6", "7", "K");
  game().addChip(500);
  game().deal();
  game().landed();
  game().act("hit");
  finish();
  assert.equal(profile().balance, STARTING_BALANCE - 500);
  game().nextRound();
  assert.deepEqual(game().chips, [500]);
  useBjProfile.setState({ balance: 400 });
  useBjGame.setState({ phase: "settled" });
  game().nextRound();
  assert.deepEqual(game().chips, []);
});

test("the daily bonus can be claimed once a day, and the balance can restart", () => {
  assert.equal(profile().claimBonus(), true);
  assert.equal(profile().claimBonus(), false);
  assert.equal(profile().balance, STARTING_BALANCE + 1_000);
  useBjProfile.setState({ balance: 0 });
  profile().restart();
  assert.equal(profile().balance, STARTING_BALANCE);
});
