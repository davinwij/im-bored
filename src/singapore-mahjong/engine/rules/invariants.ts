/** Checks that must hold after every action. Used by the tests and simulations. */
import { isBonus, tileSet } from "../../data/tiles";
import type { RoundState } from "../../types/mahjong";

export function findProblems(s: RoundState): string[] {
  const problems: string[] = [];
  const all = [
    ...s.wall,
    ...s.players.flatMap((p) => [...p.hand, ...p.flowers, ...p.discards, ...p.melds.flatMap((m) => m.tiles)]),
  ];
  const size = tileSet(s.ruleset.animals).length;
  if (all.length !== size) problems.push(`tile count ${all.length}, expected ${size}`);
  if (new Set(all).size !== all.length) problems.push("duplicate tile");

  s.players.forEach((p, seat) => {
    if (p.hand.some(isBonus)) problems.push(`seat ${seat} holds a bonus tile`);
    if (p.flowers.some((t) => !isBonus(t))) problems.push(`seat ${seat} has a non-bonus flower`);
    for (const m of p.melds) {
      if (m.tiles.length !== (m.type === "kong" ? 4 : 3)) problems.push(`seat ${seat} has a bad ${m.type}`);
    }
    let expected = 13 - 3 * p.melds.length;
    const holdsExtra =
      (s.phase === "discard" && s.turn === seat) ||
      (s.claim?.kind === "robKong" && s.claim.from === seat) ||
      // The winning tile goes to the first winner.
      (s.result?.type === "win" && s.result.winners[0].seat === seat);
    if (holdsExtra) expected++;
    if (p.hand.length !== expected) problems.push(`seat ${seat} holds ${p.hand.length}, expected ${expected}`);
  });

  if (s.result) {
    const sum = s.result.deltas.reduce((a, b) => a + b, 0);
    if (sum !== 0) problems.push(`scores add up to ${sum}`);
  }
  if (s.phase === "over" && !s.result) problems.push("over without a result");
  return problems;
}
