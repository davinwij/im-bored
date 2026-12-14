import "../../store/testStorage";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { slotFromX } from "../lib/scoring";
import { useGame } from "../store/gameStore";
import { usePlinkoProfile } from "../store/profileStore";

const game = () => useGame.getState();
const profile = () => usePlinkoProfile.getState();
let clock = 0;
const drop = () => game().drop((clock += 1000));
/** The x that lands in a slot. */
const centerOf = (slot: number) => (slot + 0.5) * game().layout.slotWidth;

beforeEach(() => {
  game().quit();
  profile().reset();
  clock = 0;
});

test("classic starts with ten balls and an empty score", () => {
  game().start("classic", "classic");
  assert.equal(game().status, "playing");
  assert.equal(game().ballsRemaining, 10);
  assert.equal(game().score, 0);
  assert.equal(game().layout.rows, 10);
});

test("each mode uses its own settings", () => {
  game().start("chaos", "classic");
  assert.equal(game().ballsRemaining, 15);
  assert.equal(game().layout.rows, 12);
  assert.ok(game().layout.pegs.some((p) => p.kind !== "normal"));
  game().start("timeattack", "classic");
  assert.equal(game().ballsRemaining, null);
  assert.equal(game().timeLeftMs, 60_000);
});

test("dropping uses a ball, queues it for the board, and respects the cooldown", () => {
  game().start("classic", "classic");
  const first = game().drop(1000);
  assert.ok(first);
  assert.equal(game().ballsRemaining, 9);
  assert.equal(game().ballsInPlay, 1);
  assert.equal(game().drop(1050), null, "too soon after the last drop");
  assert.equal(game().ballsRemaining, 9);
  assert.equal(game().takeDrops().length, 1);
  assert.equal(game().takeDrops().length, 0);
});

test("the aim is kept inside the drop range", () => {
  game().start("classic", "classic");
  game().setAim(-100);
  assert.equal(game().selectedDropPosition, game().layout.dropMin);
  game().setAim(9999);
  assert.equal(game().selectedDropPosition, game().layout.dropMax);
});

test("a ball scores exactly once", () => {
  game().start("classic", "classic");
  const d = drop()!;
  const first = game().land(d.id, centerOf(3), 1);
  assert.equal(first?.points, 100);
  assert.equal(game().land(d.id, centerOf(3), 1), null);
  assert.equal(game().score, 100);
  assert.equal(game().landed, 1);
  assert.equal(game().ballsInPlay, 0);
});

test("the combo builds on high landings and resets on a low one", () => {
  game().start("classic", "classic");
  const land = (slot: number) => game().land(drop()!.id, centerOf(slot), 1)!;
  assert.equal(land(1).combo, 2);
  assert.equal(land(0).combo, 3);
  assert.equal(game().highestMultiplier, 10);
  assert.equal(land(4).combo, 1);
  assert.equal(game().combo, 1);
  assert.equal(game().bestCombo, 3);
});

test("the game ends when every ball has landed, not before", () => {
  game().start("classic", "classic");
  const ids = Array.from({ length: 10 }, () => drop()!.id);
  assert.equal(drop(), null, "no balls left");
  ids.slice(0, 9).forEach((id) => game().land(id, centerOf(4), 1));
  assert.equal(game().status, "playing");
  game().land(ids[9], centerOf(4), 1);
  assert.equal(game().status, "over");
  assert.equal(game().summary?.score, 500);
  assert.equal(game().summary?.dropped, 10);
  assert.equal(profile().games, 1);
  assert.equal(profile().ballsDropped, 10);
});

test("time attack ends at zero, but balls still falling are scored first", () => {
  game().start("timeattack", "classic");
  const d = drop()!;
  game().tick(59_000);
  assert.equal(game().status, "playing");
  game().tick(1000);
  assert.equal(game().timeLeftMs, 0);
  assert.equal(game().status, "ending");
  assert.equal(drop(), null, "no drops after time is up");
  game().land(d.id, centerOf(0), 1);
  assert.equal(game().status, "over");
  assert.ok(game().score > 0);
});

test("time attack with nothing in the air ends right at zero", () => {
  game().start("timeattack", "classic");
  game().tick(60_000);
  assert.equal(game().status, "over");
});

test("restarting resets the round and keeps the saved stats", () => {
  game().start("classic", "classic");
  game().land(drop()!.id, centerOf(0), 1);
  const before = profile().totalPoints;
  game().start("classic", "classic");
  assert.equal(game().score, 0);
  assert.equal(game().combo, 1);
  assert.equal(game().ballsRemaining, 10);
  assert.equal(game().ballsInPlay, 0);
  assert.equal(game().dropped, 0);
  assert.equal(profile().totalPoints, before);
});

test("a late landing from the old round is ignored after a restart", () => {
  game().start("classic", "classic");
  const old = drop()!;
  game().start("classic", "classic");
  assert.equal(game().land(old.id, centerOf(0), 1), null);
  assert.equal(game().score, 0);
});

test("bonus pegs add points", () => {
  game().start("chaos", "classic");
  game().bonusPeg();
  assert.equal(game().score, 50);
  assert.equal(profile().totalPoints, 50);
});

test("personal best is tracked per mode", () => {
  game().start("classic", "classic");
  const ids = Array.from({ length: 10 }, () => drop()!.id);
  ids.forEach((id) => game().land(id, centerOf(2), 1));
  assert.equal(game().summary?.isBest, true);
  assert.equal(profile().bestByMode.classic, 2000);
  assert.equal(profile().bestByMode.chaos, 0);
  game().start("classic", "classic");
  const again = Array.from({ length: 10 }, () => drop()!.id);
  again.forEach((id) => game().land(id, centerOf(4), 1));
  assert.equal(game().summary?.isBest, false);
  assert.equal(profile().bestByMode.classic, 2000);
});

test("quitting mid-game keeps what was scored but shows no summary", () => {
  game().start("classic", "classic");
  game().land(drop()!.id, centerOf(1), 1);
  game().quit();
  assert.equal(game().status, "idle");
  assert.equal(game().summary, null);
  assert.equal(profile().games, 1);
  assert.equal(profile().highestScore, 625);
});

test("achievements unlock once", () => {
  game().start("classic", "classic");
  game().land(drop()!.id, centerOf(0), 1);
  assert.ok(profile().achievements.includes("first-drop"));
  assert.ok(profile().achievements.includes("lucky-shot"));
  assert.equal(profile().tenXLandings, 1);
  assert.ok(profile().notices.some((n) => n.key === "ball-golden"), "10x opens the golden ball");
  const count = profile().notices.filter((n) => n.key === "ach-first-drop").length;
  assert.equal(count, 1);
});

test("chaos survivor needs a finished game", () => {
  game().start("chaos", "classic");
  const ids = Array.from({ length: 15 }, () => drop()!.id);
  ids.slice(0, 14).forEach((id) => game().land(id, centerOf(4), 1));
  assert.ok(!profile().achievements.includes("chaos-survivor"));
  game().land(ids[14], centerOf(4), 1);
  assert.ok(profile().achievements.includes("chaos-survivor"));
});

test("high roller, perfect run and speed demon use their own thresholds", () => {
  game().start("classic", "classic");
  const d = drop()!;
  game().land(d.id, centerOf(4), 1);
  assert.ok(!profile().achievements.includes("high-roller"));
  useGame.setState({ score: 4900 });
  game().land(drop()!.id, centerOf(1), 1);
  assert.ok(profile().achievements.includes("high-roller"));
  assert.ok(!profile().achievements.includes("perfect-run"));
  useGame.setState({ score: 9900 });
  game().land(drop()!.id, centerOf(1), 1);
  assert.ok(profile().achievements.includes("perfect-run"));
  game().start("timeattack", "classic");
  useGame.setState({ score: 4900 });
  game().land(drop()!.id, centerOf(1), 1);
  assert.ok(profile().achievements.includes("speed-demon"));
});

test("ball unlocks follow the stats", () => {
  assert.equal(slotFromX(game().layout, 1), 0);
  for (let i = 0; i < 3; i++) {
    game().start("classic", "classic");
    game().land(drop()!.id, centerOf(4), 1);
    game().quit();
  }
  assert.ok(profile().notices.some((n) => n.key === "ball-neon"));
});
