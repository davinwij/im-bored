import { MODES } from "../lib/config";
import { buildLayout } from "../lib/layout";
import { PlinkoPhysics, STEP_MS, type LandEvent } from "../lib/physics";
import { seededRng } from "../lib/rng";
import type { BallTypeId, ModeId } from "../types/plinko";

export interface SimResult {
  lands: LandEvent[];
  seconds: number[];
  forced: number;
}

/** Drops `count` balls one at a time and runs the world until each lands. */
export function simulate(mode: ModeId, dropX: number, count: number, type: BallTypeId = "classic", seed = 1): SimResult {
  const rng = seededRng(seed);
  const layout = buildLayout(MODES[mode], seededRng(seed + 99));
  const lands: LandEvent[] = [];
  const seconds: number[] = [];
  let forced = 0;
  const physics = new PlinkoPhysics(layout, rng, { onLand: (e) => lands.push(e) });
  for (let i = 0; i < count; i++) {
    const before = lands.length;
    physics.drop(i, dropX, type);
    let steps = 0;
    while (lands.length === before && steps < 60 * 120) {
      physics.update(STEP_MS);
      steps++;
    }
    seconds.push((steps * STEP_MS) / 1000);
    if (lands[lands.length - 1]?.forced) forced++;
  }
  physics.destroy();
  return { lands, seconds, forced };
}
