import type { EncounterState } from "../../types/encounter";

/** Draws from the top of the draw pile until the hand is full or the pile is empty. */
export function drawToHandSize(encounter: EncounterState): EncounterState {
  const space = Math.max(0, encounter.handSize - encounter.hand.length);
  if (space === 0 || encounter.drawPile.length === 0) return encounter;
  const drawnIds = encounter.drawPile.slice(0, space);
  const drawn = { ...encounter.drawn };
  let count = encounter.drawCount;
  for (const id of drawnIds) drawn[id] = count++;
  return {
    ...encounter,
    drawPile: encounter.drawPile.slice(space),
    hand: [...encounter.hand, ...drawnIds],
    drawn,
    drawCount: count,
  };
}

/** Takes cards out of the hand (after a play or a discard). They don't come back this encounter. */
export function removeFromHand(encounter: EncounterState, ids: readonly string[]): EncounterState {
  const gone = new Set(ids);
  const drawn = { ...encounter.drawn };
  for (const id of ids) delete drawn[id];
  return { ...encounter, hand: encounter.hand.filter((id) => !gone.has(id)), drawn };
}
