import assert from "node:assert/strict";
import { test } from "node:test";
import { BALL_RADIUS, MODES, SPECIAL_PEG_RADIUS } from "../lib/config";
import { buildLayout } from "../lib/layout";
import { seededRng } from "../lib/rng";

test("pegs are staggered, evenly spaced and inside the board", () => {
  for (const mode of Object.values(MODES)) {
    const layout = buildLayout(mode, seededRng(5));
    assert.equal(layout.rows, mode.rows);
    assert.ok(mode.rows >= 9 && mode.rows <= 12);
    for (const peg of layout.pegs) {
      assert.ok(peg.x > 0 && peg.x < layout.width);
      assert.ok(peg.y > 0 && peg.y < layout.slotTop);
    }
    // Each row is offset by half a slot from the one above it.
    for (let row = 1; row < layout.rows; row++) {
      const above = layout.pegs.find((p) => p.row === row - 1)!;
      const here = layout.pegs.find((p) => p.row === row)!;
      assert.equal(Math.abs(above.x - here.x) % layout.slotWidth, layout.slotWidth / 2);
    }
  }
});

test("a ball always fits between neighbouring pegs", () => {
  const layout = buildLayout(MODES.chaos, seededRng(8));
  const rows = new Map<number, number[]>();
  for (const p of layout.pegs) rows.set(p.row, [...(rows.get(p.row) ?? []), p.x]);
  for (const xs of rows.values()) {
    const gap = xs[1] - xs[0] - 2 * SPECIAL_PEG_RADIUS;
    assert.ok(gap > BALL_RADIUS * 2 + 4);
  }
});

test("only Chaos has special pegs, and never on the first or last row", () => {
  assert.ok(buildLayout(MODES.classic, seededRng(1)).pegs.every((p) => p.kind === "normal"));
  assert.ok(buildLayout(MODES.timeattack, seededRng(1)).pegs.every((p) => p.kind === "normal"));
  const chaos = buildLayout(MODES.chaos, seededRng(1));
  assert.ok(chaos.pegs.filter((p) => p.row === 0 || p.row === chaos.rows - 1).every((p) => p.kind === "normal"));
});

test("the same seed makes the same board", () => {
  const a = buildLayout(MODES.chaos, seededRng(42));
  const b = buildLayout(MODES.chaos, seededRng(42));
  assert.deepEqual(a.pegs, b.pegs);
});
