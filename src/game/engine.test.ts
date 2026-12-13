import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { DIFFICULTIES, DIFFICULTY_ORDER, nextDifficulty } from "./difficulty";
import {
  chordTargets,
  completeBoard,
  createCells,
  isCleared,
  isFullyFlagged,
  layMines,
  neighbors,
  pickMines,
  revealCells,
} from "./engine";
import { formatClock, formatDuration } from "./format";
import { rateWin } from "./rating";

/** Builds a board from a picture, where `*` is a mine. */
function board(picture: string[]) {
  const grid = { rows: picture.length, cols: picture[0].length };
  const mines = new Set<number>();
  [...picture.join("")].forEach((char, i) => char === "*" && mines.add(i));
  return { grid, cells: layMines(createCells(grid), grid, mines) };
}

describe("difficulty", () => {
  test("matches the five specified boards", () => {
    assert.deepEqual(
      DIFFICULTY_ORDER.map((id) => {
        const { rows, cols, mines } = DIFFICULTIES[id];
        return [rows, cols, mines];
      }),
      [[9, 9, 10], [16, 16, 40], [16, 30, 99], [20, 30, 150], [24, 30, 220]],
    );
  });

  test("next difficulty stops at the top", () => {
    assert.equal(nextDifficulty("easy"), "medium");
    assert.equal(nextDifficulty("impossible"), null);
  });
});

describe("neighbors", () => {
  const grid = { rows: 3, cols: 4 };

  test("handles corners, edges and the interior", () => {
    assert.deepEqual(neighbors(grid, 0), [1, 4, 5]);
    assert.deepEqual(neighbors(grid, 3), [2, 6, 7]);
    assert.equal(neighbors(grid, 1).length, 5);
    assert.equal(neighbors(grid, 5).length, 8);
  });
});

describe("mine placement", () => {
  test("the first reveal is safe and opens an area on every difficulty", () => {
    for (const id of DIFFICULTY_ORDER) {
      const level = DIFFICULTIES[id];
      for (let trial = 0; trial < 200; trial++) {
        const start = Math.floor(Math.random() * level.rows * level.cols);
        const mines = pickMines(level, level.mines, start);
        assert.equal(mines.size, level.mines);
        assert.ok(!mines.has(start));
        assert.ok(neighbors(level, start).every((n) => !mines.has(n)));
        assert.ok([...mines].every((m) => m >= 0 && m < level.rows * level.cols));
      }
    }
  });

  test("a crowded board still keeps the clicked cell clear", () => {
    const mines = pickMines({ rows: 3, cols: 3 }, 8, 4);
    assert.equal(mines.size, 8);
    assert.ok(!mines.has(4));
  });

  test("counts adjacent mines", () => {
    const { cells } = board(["*..", "...", "..*"]);
    assert.deepEqual(cells.map((c) => c.adjacent), [0, 1, 0, 1, 2, 1, 0, 1, 0]);
  });
});

describe("reveal", () => {
  test("an empty cell cascades out to the surrounding numbers", () => {
    const { cells, grid } = board(["....", "....", "...*"]);
    const result = revealCells(cells, grid, [0]);
    assert.equal(result.opened, 11);
    assert.deepEqual(result.exploded, []);
    assert.ok(isCleared(result.cells));
    assert.equal(result.cells[0].wave, 0);
    assert.equal(result.cells[3].wave, 3);
  });

  test("a number opens only itself", () => {
    const { cells, grid } = board(["*..", "...", "..."]);
    assert.equal(revealCells(cells, grid, [1]).opened, 1);
  });

  test("a cascade leaves flagged cells closed", () => {
    const { cells, grid } = board(["....", "....", "...*"]);
    cells[0] = { ...cells[0], flagged: true };
    const result = revealCells(cells, grid, [1]);
    assert.equal(result.cells[0].revealed, false);
    assert.equal(result.opened, 10);
  });

  test("stepping on a mine explodes it", () => {
    const { cells, grid } = board(["*..", "...", "..."]);
    const result = revealCells(cells, grid, [0]);
    assert.deepEqual(result.exploded, [0]);
    assert.ok(result.cells[0].exploded);
  });

  test("does not change the board it was given", () => {
    const { cells, grid } = board(["....", "....", "...*"]);
    revealCells(cells, grid, [0]);
    assert.ok(cells.every((c) => !c.revealed));
  });
});

describe("quick reveal", () => {
  const openCenter = () => {
    const { cells, grid } = board(["*..", "...", "..."]);
    return { grid, cells: revealCells(cells, grid, [4]).cells };
  };

  test("needs exactly as many flags as the number", () => {
    const { grid, cells } = openCenter();
    assert.deepEqual(chordTargets(cells, grid, 4), []);
    cells[0] = { ...cells[0], flagged: true };
    assert.deepEqual(chordTargets(cells, grid, 4), [1, 2, 3, 5, 6, 7, 8]);
    cells[1] = { ...cells[1], flagged: true };
    assert.deepEqual(chordTargets(cells, grid, 4), []);
  });

  test("hits the mine when the flag is in the wrong place", () => {
    const { grid, cells } = openCenter();
    cells[1] = { ...cells[1], flagged: true };
    const result = revealCells(cells, grid, chordTargets(cells, grid, 4));
    assert.deepEqual(result.exploded, [0]);
  });
});

describe("winning", () => {
  test("flags must match the mines exactly", () => {
    const { cells } = board(["*.*", "..."]);
    const flag = (at: number[]) => cells.map((c, i) => ({ ...c, flagged: at.includes(i) }));
    assert.ok(isFullyFlagged(flag([0, 2])));
    assert.ok(!isFullyFlagged(flag([0])));
    assert.ok(!isFullyFlagged(flag([0, 2, 4])));
  });

  test("a completed board has safe cells open and mines flagged", () => {
    const { cells, grid } = board(["*.*", "..."]);
    const done = completeBoard(cells, grid);
    assert.ok(isCleared(done));
    assert.ok(isFullyFlagged(done));
  });
});

describe("rating", () => {
  const { easy } = DIFFICULTIES;

  test("three stars need speed and no wrong flags", () => {
    assert.equal(rateWin(easy, 30_900, 0), 3);
    assert.equal(rateWin(easy, 20_000, 1), 2);
    assert.equal(rateWin(easy, 60_000, 0), 2);
    assert.equal(rateWin(easy, 61_000, 0), 1);
  });
});

describe("time formatting", () => {
  test("clock is MM:SS", () => {
    assert.equal(formatClock(0), "00:00");
    assert.equal(formatClock(65_999), "01:05");
    assert.equal(formatClock(6_000_000), "100:00");
  });

  test("durations are readable", () => {
    assert.equal(formatDuration(9_000), "9s");
    assert.equal(formatDuration(252_000), "4m 12s");
    assert.equal(formatDuration(7_500_000), "2h 5m");
  });
});
