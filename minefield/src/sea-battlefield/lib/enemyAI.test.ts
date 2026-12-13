import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseTarget } from "./enemyAI";
import { attack, createBoard, isFleetDestroyed } from "./gameLogic";
import { fits, shipAt } from "./placement";
import { FLEET, generateFleet } from "./shipGenerator";

test("after one hit the AI tries a neighboring square", () => {
  const cells = createBoard();
  cells[44] = "hit";
  for (let i = 0; i < 20; i++) assert.ok([43, 45, 34, 54].includes(chooseTarget(cells)));
});

test("after two hits in a line it follows the line", () => {
  const cells = createBoard();
  cells[44] = cells[45] = "hit";
  for (let i = 0; i < 20; i++) assert.ok([43, 46].includes(chooseTarget(cells)));
});

test("it never wraps around an edge", () => {
  const cells = createBoard();
  cells[9] = "hit";
  for (let i = 0; i < 20; i++) assert.ok([8, 19].includes(chooseTarget(cells)));
});

test("it only ever picks new squares, and always finishes a fleet", () => {
  for (let match = 0; match < 200; match++) {
    const fleet = generateFleet();
    let cells = createBoard();
    let shots = 0;
    while (!isFleetDestroyed(fleet, cells)) {
      const result = attack(fleet, cells, chooseTarget(cells));
      assert.ok(result, "fired at a square twice");
      cells = result.cells;
      assert.ok(++shots <= 100);
    }
  }
});

test("a ship placed at the edge slides back onto the board", () => {
  assert.deepEqual(shipAt(FLEET[0], 9, "horizontal").cells, [5, 6, 7, 8, 9]);
  assert.deepEqual(shipAt(FLEET[0], 90, "vertical").cells, [50, 60, 70, 80, 90]);
});

test("ships may not overlap, but a ship can be moved over its old position", () => {
  const carrier = shipAt(FLEET[0], 0, "horizontal");
  assert.equal(fits([carrier], shipAt(FLEET[1], 2, "vertical")), false);
  assert.equal(fits([carrier], shipAt(FLEET[1], 10, "horizontal")), true);
  assert.equal(fits([carrier], shipAt(FLEET[0], 1, "horizontal")), true);
});
