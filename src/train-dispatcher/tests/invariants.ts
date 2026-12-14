import { CAPACITY_TIERS, MAX_LINES } from "../engine/constants";
import { capacityOf, crossingsUsed, indexOn, layoutCost, linesAllowed, segmentsOf, stationById } from "../engine/network";
import type { GameState } from "../types";

/**
 * Everything that must always hold. Returns a list of problems (empty when the state is valid).
 * `delivered` is what the passenger count must add up with: spawned = delivered + waiting + riding.
 */
export function checkInvariants(game: GameState): string[] {
  const problems: string[] = [];
  const seen = new Set<number>();
  let waiting = 0;
  let riding = 0;
  const note = (id: number, where: string) => {
    if (seen.has(id)) problems.push(`passenger ${id} is in two places (${where})`);
    seen.add(id);
  };
  for (const s of game.stations) {
    for (const p of s.waiting) note(p.id, `station ${s.id}`);
    waiting += s.waiting.length;
    if (!Number.isFinite(s.overflow) || s.overflow < 0) problems.push(`station ${s.id} overflow ${s.overflow}`);
  }
  for (const t of game.trains) {
    for (const p of t.riders) note(p.id, `train ${t.id}`);
    riding += t.riders.length;
    if (t.riders.length > capacityOf(t)) problems.push(`train ${t.id} carries ${t.riders.length} > ${capacityOf(t)}`);
    if (t.tier < 0 || t.tier >= CAPACITY_TIERS.length) problems.push(`train ${t.id} tier ${t.tier}`);
    const line = game.lines.find((l) => l.id === t.lineId);
    if (!line) problems.push(`train ${t.id} on missing line ${t.lineId}`);
    else if (t.state === "dwelling" && indexOn(line, t.fromId) < 0) {
      // Allowed only for a moment after an edit; the train retargets when its dwell ends.
      if (t.dwell > 0.5) problems.push(`train ${t.id} dwelling off its line`);
    } else if (t.state === "moving" && indexOn(line, t.toId) < 0) problems.push(`train ${t.id} heading to a station off its line`);
    for (const v of [t.x, t.y, t.speed, t.progress, t.legLength]) if (!Number.isFinite(v)) problems.push(`train ${t.id} has a non-finite value`);
    if (t.speed < 0) problems.push(`train ${t.id} negative speed`);
  }
  const expected = game.spawned - game.stats.delivered;
  if (waiting + riding !== expected) problems.push(`passengers: ${waiting} waiting + ${riding} riding != ${game.spawned} spawned - ${game.stats.delivered} delivered`);

  const colors = new Set<number>();
  for (const line of game.lines) {
    if (colors.has(line.color)) problems.push(`colour ${line.color} used twice`);
    colors.add(line.color);
    if (line.color < 0 || line.color >= MAX_LINES) problems.push(`line ${line.id} bad colour`);
    if (line.stations.length < 2) problems.push(`line ${line.id} has ${line.stations.length} stations`);
    if (line.loop && line.stations.length < 3) problems.push(`loop ${line.id} too short`);
    if (new Set(line.stations).size !== line.stations.length) problems.push(`line ${line.id} visits a station twice`);
    for (const id of line.stations) if (!stationById(game, id)) problems.push(`line ${line.id} uses missing station ${id}`);
    if (layoutCost(game, line.stations, line.loop) === Infinity) problems.push(`line ${line.id} crosses a restricted zone`);
    const pairs = segmentsOf(line.stations, line.loop).map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`));
    if (new Set(pairs).size !== pairs.length) problems.push(`line ${line.id} repeats a track`);
  }
  if (game.lines.length > linesAllowed(game)) problems.push(`${game.lines.length} lines > ${linesAllowed(game)} allowed`);
  if (game.trains.length > game.resources.trains) problems.push(`${game.trains.length} trains > ${game.resources.trains} owned`);
  if (crossingsUsed(game) > game.resources.crossings) problems.push(`crossings ${crossingsUsed(game)} > ${game.resources.crossings}`);
  if (game.resources.carriages < 0) problems.push("negative carriages");
  for (let i = 0; i < game.stations.length; i++)
    for (let j = i + 1; j < game.stations.length; j++) {
      const a = game.stations[i];
      const b = game.stations[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) < game.map.spacing * 0.69) problems.push(`stations ${a.id} and ${b.id} overlap`);
    }
  return problems;
}
