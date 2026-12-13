import "../../store/testStorage";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { EMPTY_STATISTICS } from "../lib/statistics";
import { useSeaGame } from "./gameStore";
import { useSeaStats } from "./statsStore";

const game = () => useSeaGame.getState();
const stats = () => useSeaStats.getState();
const enemyShips = () => game().enemy.fleet.flatMap((s) => s.cells);
const enemyWater = () => Array.from({ length: 100 }, (_, i) => i).filter((i) => !enemyShips().includes(i));

/** Your shot, then the AI's turn, so it's your turn again. */
function round(index: number) {
  assert.equal(game().fire(index), true, `could not fire at ${index}`);
  game().land();
  if (game().status !== "playing") return;
  game().passTurn();
  game().enemyFire();
  game().land();
  game().passTurn();
}

beforeEach(() => {
  useSeaStats.setState(EMPTY_STATISTICS);
  game().newSetup();
  game().randomizeFleet();
  game().startBattle();
});

test("the battle can't start until all five ships are placed", () => {
  game().newSetup();
  game().clearFleet();
  assert.equal(game().startBattle(), false);
  ["carrier", "battleship", "cruiser", "submarine", "destroyer"].forEach((id, row) =>
    assert.equal(game().placeShip(id as "carrier", row * 10, "horizontal"), true),
  );
  assert.equal(game().startBattle(), true);
  assert.equal(game().status, "playing");
  assert.equal(game().enemy.fleet.length, 5);
});

test("overlapping ships are refused, and a placed ship can be moved", () => {
  game().newSetup();
  game().clearFleet();
  game().placeShip("carrier", 0, "horizontal");
  assert.equal(game().placeShip("destroyer", 0, "vertical"), false);
  assert.equal(game().placeShip("carrier", 50, "horizontal"), true);
  assert.equal(game().own.fleet.length, 1);
});

test("ships can't be moved during the battle", () => {
  const before = game().own.fleet;
  game().clearFleet();
  game().removeShip("carrier");
  assert.equal(game().own.fleet, before);
});

test("your layout is kept for the next match", () => {
  const before = game().own.fleet;
  game().newSetup();
  assert.deepEqual(game().own.fleet, before);
});

test("turns alternate, one shot each", () => {
  assert.equal(game().enemyFire(), false);
  game().fire(0);
  assert.equal(game().fire(1), false, "one missile at a time");
  game().land();
  assert.equal(game().fire(1), false, "your turn is used up");
  game().passTurn();
  assert.equal(game().turn, "ai");
  assert.equal(game().fire(1), false);
  assert.equal(game().enemyFire(), true);
  game().land();
  game().passTurn();
  assert.equal(game().turn, "player");
  assert.deepEqual(
    game().log.map((e) => e.by),
    ["player", "ai"],
  );
  assert.equal(game().own.cells.filter((c) => c !== "unknown").length, 1);
  assert.equal(game().enemy.cells.filter((c) => c !== "unknown").length, 1);
});

test("sinking the whole enemy fleet first wins and records it", () => {
  enemyShips().forEach(round);
  assert.equal(game().status, "won");
  assert.equal(game().outcome?.winner, "player");
  assert.equal(game().outcome?.accuracy, 100);
  const { played, won, shots, hits, shipsDestroyed } = stats();
  assert.deepEqual([played, won, shots, hits, shipsDestroyed], [1, 1, 17, 17, 5]);
});

test("the AI wins if you keep missing, and only your shots count in statistics", () => {
  // At most 100 AI turns are needed to find all your ships.
  const water = enemyWater();
  const ships = enemyShips().slice(0, 16);
  for (const index of [...water, ...ships]) {
    if (game().status !== "playing") break;
    round(index);
  }
  if (game().status === "lost") {
    assert.equal(game().outcome?.winner, "ai");
    assert.equal(stats().won, 0);
    assert.equal(stats().shots, game().outcome?.shots);
  } else {
    assert.fail("the AI should have won within 99 turns");
  }
});

test("pausing lands the missile in the air and stops both sides", () => {
  game().fire(0);
  game().pause();
  assert.equal(game().status, "paused");
  assert.equal(game().log.length, 1);
  game().passTurn();
  assert.equal(game().turn, "player");
  game().resume();
  game().passTurn();
  assert.equal(game().turn, "ai");
});
