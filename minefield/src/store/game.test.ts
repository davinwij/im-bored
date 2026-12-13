import "./testStorage";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, mock, test } from "node:test";
import { DIFFICULTIES } from "../game/difficulty";
import { elapsedMs, useGame } from "./game";
import { EMPTY_STATS, useStats } from "./stats";

const game = () => useGame.getState();
const stats = () => useStats.getState();
const indexesWhere = (match: (mine: boolean) => boolean) =>
  game().cells.flatMap((c, i) => (match(c.mine) ? [i] : []));

/** Starts an Easy game that is still in progress after the first reveal. */
function startGame() {
  do {
    game().newGame("easy");
    game().activate(40);
  } while (game().status !== "playing");
  useStats.setState(EMPTY_STATS);
}

beforeEach(() => {
  mock.timers.enable({ apis: ["Date"], now: 1_000 });
  game().newGame("easy");
  useStats.setState(EMPTY_STATS);
});

afterEach(() => mock.timers.reset());

describe("first move", () => {
  test("is always safe", () => {
    for (let i = 0; i < 300; i++) {
      game().newGame("easy");
      const index = i % 81;
      game().activate(index);
      assert.notEqual(game().status, "lost");
      assert.ok(game().cells[index].revealed);
      assert.ok(!game().cells[index].mine);
    }
  });

  test("starts the clock, and a flag before it does not", () => {
    game().toggleFlag(0);
    mock.timers.tick(5_000);
    assert.equal(game().status, "ready");
    assert.equal(elapsedMs(game()), 0);

    game().activate(40);
    mock.timers.tick(3_000);
    if (game().status === "playing") assert.equal(elapsedMs(game()), 3_000);
  });

  test("places the right number of mines", () => {
    game().activate(40);
    assert.equal(indexesWhere((mine) => mine).length, DIFFICULTIES.easy.mines);
  });
});

describe("flags", () => {
  test("update the counter and protect the cell", () => {
    startGame();
    const mine = indexesWhere((m) => m)[0];
    game().toggleFlag(mine);
    assert.equal(game().flagCount, 1);
    game().activate(mine);
    assert.equal(game().status, "playing");
    game().toggleFlag(mine);
    assert.equal(game().flagCount, 0);
  });

  test("on exactly the mines wins the game", () => {
    startGame();
    indexesWhere((m) => m).forEach((i) => game().toggleFlag(i));
    assert.equal(game().status, "won");
    assert.equal(game().outcome?.stars, 3);
    assert.equal(stats().won, 1);
  });
});

describe("ending a game", () => {
  test("revealing every safe cell wins and records the time", () => {
    startGame();
    mock.timers.tick(45_000);
    for (const i of indexesWhere((m) => !m)) game().activate(i);
    assert.equal(game().status, "won");
    assert.equal(game().outcome?.timeMs, 45_000);
    assert.equal(game().outcome?.stars, 2);
    assert.equal(game().outcome?.isNewBest, true);
    assert.equal(stats().bestTimes.easy, 45_000);
    assert.equal(stats().streak, 1);
    assert.equal(game().flagCount, DIFFICULTIES.easy.mines);
  });

  test("hitting a mine loses, stops the clock and resets the streak", () => {
    startGame();
    useStats.setState({ streak: 4 });
    mock.timers.tick(7_000);
    const mine = indexesWhere((m) => m)[0];
    game().activate(mine);
    mock.timers.tick(60_000);
    assert.equal(game().status, "lost");
    assert.equal(game().explodedIndex, mine);
    assert.equal(elapsedMs(game()), 7_000);
    assert.equal(stats().lost, 1);
    assert.equal(stats().streak, 0);
  });

  test("ignores moves afterwards", () => {
    startGame();
    const [first, second] = indexesWhere((m) => m);
    game().activate(first);
    game().toggleFlag(second);
    assert.equal(game().flagCount, 0);
    assert.equal(stats().played, 1);
  });
});

describe("pause", () => {
  test("freezes the clock and blocks moves", () => {
    startGame();
    mock.timers.tick(2_000);
    game().pause();
    mock.timers.tick(30_000);
    game().activate(indexesWhere((m) => m)[0]);
    assert.equal(game().status, "paused");
    assert.equal(elapsedMs(game()), 2_000);

    game().resume();
    mock.timers.tick(1_000);
    assert.equal(elapsedMs(game()), 3_000);
  });
});

describe("restart and new game", () => {
  test("restart replays the same mines without counting toward records", () => {
    startGame();
    const before = indexesWhere((m) => m);
    game().activate(before[0]);
    useStats.setState(EMPTY_STATS);

    game().restart();
    assert.equal(game().status, "ready");
    assert.equal(game().isReplay, true);
    assert.deepEqual(indexesWhere((m) => m), before);
    assert.ok(game().cells[40].revealed);

    indexesWhere((m) => m).forEach((i) => game().toggleFlag(i));
    assert.equal(game().status, "won");
    assert.equal(stats().played, 0);
    assert.equal(stats().bestTimes.easy, undefined);
  });

  test("new game clears the board and keeps the time already spent", () => {
    startGame();
    mock.timers.tick(4_000);
    game().newGame("medium");
    assert.equal(game().cells.length, 256);
    assert.equal(game().status, "ready");
    assert.equal(game().minesPlaced, false);
    assert.equal(stats().playTimeMs, 4_000);
  });
});
