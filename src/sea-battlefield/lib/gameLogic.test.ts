import assert from "node:assert/strict";
import { test } from "node:test";
import { accuracy, attack, BOARD_SIZE, coordinateName, createBoard, isFleetDestroyed } from "./gameLogic";
import { allPlacements, FLEET, generateFleet } from "./shipGenerator";

test("coordinates are named column letter, then row number", () => {
  assert.equal(coordinateName(0), "A1");
  assert.equal(coordinateName(31), "B4");
  assert.equal(coordinateName(9), "J1");
  assert.equal(coordinateName(99), "J10");
});

test("the fleet is five ships covering 17 cells", () => {
  assert.deepEqual(
    FLEET.map((s) => [s.name, s.size]),
    [
      ["Aircraft Carrier", 5],
      ["Battleship", 4],
      ["Cruiser", 3],
      ["Submarine", 3],
      ["Destroyer", 2],
    ],
  );
});

test("every placement stays on the board", () => {
  // (11 - size) starts along the ship, 10 lines, 2 orientations.
  for (const size of [2, 3, 4, 5]) {
    const placements = allPlacements(size);
    assert.equal(placements.length, (BOARD_SIZE + 1 - size) * BOARD_SIZE * 2);
    for (const { cells, orientation } of placements) {
      assert.equal(cells.length, size);
      assert.ok(cells.every((c) => c >= 0 && c < 100));
      const line = orientation === "horizontal" ? (c: number) => Math.floor(c / 10) : (c: number) => c % 10;
      assert.equal(new Set(cells.map(line)).size, 1, "a ship may not wrap around an edge");
    }
  }
});

test("random fleets never overlap, and use both orientations", () => {
  const orientations = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const fleet = generateFleet();
    const cells = fleet.flatMap((ship) => ship.cells);
    assert.equal(fleet.length, 5);
    assert.equal(cells.length, 17);
    assert.equal(new Set(cells).size, 17, "ships overlap");
    fleet.forEach((ship) => orientations.add(ship.orientation));
  }
  assert.equal(orientations.size, 2);
});

test("a collision redraws the whole fleet, which keeps placement uniform", () => {
  // First draw: the carrier and battleship both want the first spot. Second draw
  // is legal: five ships on their own rows.
  const spot = (size: number, row: number) => {
    const all = allPlacements(size);
    const index = all.findIndex((p) => p.orientation === "horizontal" && p.row === row && p.col === 0);
    return (index + 0.5) / all.length;
  };
  const draws = [spot(5, 0), spot(4, 0), spot(5, 9), spot(4, 1), spot(3, 2), spot(3, 3), spot(2, 4)];
  const fleet = generateFleet(() => draws.shift()!);
  assert.deepEqual(
    fleet.map((s) => s.row),
    [9, 1, 2, 3, 4],
  );
  assert.equal(draws.length, 0);
});

test("a shot misses, hits, or destroys a ship", () => {
  const fleet = generateFleet();
  const destroyer = fleet.find((s) => s.id === "destroyer")!;
  const empty = Array.from({ length: 100 }, (_, i) => i).find((i) => !fleet.some((s) => s.cells.includes(i)))!;

  const miss = attack(fleet, createBoard(), empty)!;
  assert.deepEqual(miss.shot, { index: empty, result: "miss", sunk: null });
  assert.equal(miss.cells[empty], "miss");

  const hit = attack(fleet, miss.cells, destroyer.cells[0])!;
  assert.equal(hit.shot.result, "hit");
  assert.equal(hit.shot.sunk, null);

  const sunk = attack(fleet, hit.cells, destroyer.cells[1])!;
  assert.equal(sunk.shot.result, "sunk");
  assert.equal(sunk.shot.sunk, "destroyer");
  assert.ok(destroyer.cells.every((i) => sunk.cells[i] === "sunk"));
});

test("a cell can't be attacked twice, and the board is not changed in place", () => {
  const fleet = generateFleet();
  const board = createBoard();
  const first = attack(fleet, board, 0)!;
  assert.equal(board[0], "unknown");
  assert.equal(attack(fleet, first.cells, 0), null);
  assert.equal(attack(fleet, board, 100), null);
});

test("the fleet is destroyed only once all 17 cells are hit", () => {
  const fleet = generateFleet();
  let cells = createBoard();
  const targets = fleet.flatMap((s) => s.cells);
  targets.forEach((index, n) => {
    assert.equal(isFleetDestroyed(fleet, cells), false, `after ${n} hits`);
    cells = attack(fleet, cells, index)!.cells;
  });
  assert.equal(isFleetDestroyed(fleet, cells), true);
});

test("accuracy is hits over shots", () => {
  assert.equal(accuracy(0, 0), 0);
  assert.equal(accuracy(17, 17), 100);
  assert.equal(accuracy(17, 68), 25);
});
