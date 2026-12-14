import {
  BALL_RADIUS,
  BOARD_HEIGHT,
  BOARD_WIDTH,
  DROP_MAX,
  DROP_MIN,
  DROP_Y,
  FIRST_ROW_Y,
  LAST_ROW_Y,
  PEG_RADIUS,
  SLOT_COUNT,
  SLOT_TOP,
  SPECIAL_PEG_RADIUS,
  SPECIAL_WEIGHTS,
} from "./config";
import type { Rng } from "./rng";
import type { BoardLayout, ModeConfig, Peg, PegKind } from "../types/plinko";

function pickSpecial(rng: Rng): Exclude<PegKind, "normal"> {
  const total = SPECIAL_WEIGHTS.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [kind, weight] of SPECIAL_WEIGHTS) {
    if ((roll -= weight) < 0) return kind;
  }
  return SPECIAL_WEIGHTS[0][0];
}

/**
 * Rows alternate between pegs centered in each slot's width and pegs on the
 * slot dividers, so the last row (always the divider kind) sits above the dividers
 * and every ball is nudged left or right of one on its way in.
 */
export function buildLayout(mode: ModeConfig, rng: Rng): BoardLayout {
  const slotWidth = BOARD_WIDTH / SLOT_COUNT;
  const pegs: Peg[] = [];
  const gap = (LAST_ROW_Y - FIRST_ROW_Y) / (mode.rows - 1);

  for (let row = 0; row < mode.rows; row++) {
    const onDividers = row % 2 === 1;
    const y = FIRST_ROW_Y + row * gap;
    const first = onDividers ? 1 : 0;
    for (let k = first; k < SLOT_COUNT; k++) {
      const x = onDividers ? k * slotWidth : k * slotWidth + slotWidth / 2;
      const interior = row > 0 && row < mode.rows - 1;
      const special = interior && mode.specialRate > 0 && rng() < mode.specialRate;
      const kind: PegKind = special ? pickSpecial(rng) : "normal";
      pegs.push({
        id: pegs.length,
        x,
        y,
        r: kind === "normal" ? PEG_RADIUS : SPECIAL_PEG_RADIUS,
        row,
        kind,
      });
    }
  }

  return {
    width: BOARD_WIDTH,
    height: BOARD_HEIGHT,
    rows: mode.rows,
    pegs,
    multipliers: mode.multipliers,
    slotCount: SLOT_COUNT,
    slotWidth,
    slotTop: SLOT_TOP,
    landY: SLOT_TOP + 24,
    dropY: DROP_Y,
    dropMin: DROP_MIN,
    dropMax: DROP_MAX,
    ballRadius: BALL_RADIUS,
  };
}
