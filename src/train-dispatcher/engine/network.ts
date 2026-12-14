/** Building and editing lines, and putting trains on them. Every edit is checked before it is applied. */
import type { EditResult, GameState, Line, Station, Train } from "../types";
import { CAPACITY_TIERS, MAX_LINES } from "./constants";
import { dist } from "./geometry";
import { crossingCost } from "./terrain";

const fail = (reason: string): EditResult => ({ ok: false, reason });
const OK: EditResult = { ok: true };

export function stationById(state: GameState, id: number): Station | undefined {
  return state.stations.find((s) => s.id === id);
}

export function lineById(state: GameState, id: number): Line | undefined {
  return state.lines.find((l) => l.id === id);
}

export const trainsOn = (state: GameState, lineId: number) => state.trains.filter((t) => t.lineId === lineId);

export const capacityOf = (train: Train) => CAPACITY_TIERS[train.tier] ?? CAPACITY_TIERS[0];

/** Consecutive station pairs of a layout, including the closing pair of a loop. */
export function segmentsOf(stations: number[], loop: boolean): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 1; i < stations.length; i++) out.push([stations[i - 1], stations[i]]);
  if (loop && stations.length >= 3) out.push([stations[stations.length - 1], stations[0]]);
  return out;
}

function pairCost(state: GameState, a: number, b: number): number {
  const sa = stationById(state, a);
  const sb = stationById(state, b);
  if (!sa || !sb) return Infinity;
  return crossingCost(state.map, sa, sb);
}

/** Crossing tokens a layout uses. Infinity if any track is blocked. */
export function layoutCost(state: GameState, stations: number[], loop: boolean): number {
  let total = 0;
  for (const [a, b] of segmentsOf(stations, loop)) total += pairCost(state, a, b);
  return total;
}

export const crossingsUsed = (state: GameState, exceptLine?: number) =>
  state.lines.reduce((sum, l) => (l.id === exceptLine ? sum : sum + layoutCost(state, l.stations, l.loop)), 0);

export const crossingsFree = (state: GameState) => state.resources.crossings - crossingsUsed(state);

export const linesAllowed = (state: GameState) => Math.min(state.resources.lines, state.rules.maxLines, MAX_LINES);

export const linesFree = (state: GameState) => linesAllowed(state) - state.lines.length;

export const trainsFree = (state: GameState) => state.resources.trains - state.trains.length;

/** Stations that are on at least one line. */
export function connectedStations(state: GameState): Set<number> {
  const set = new Set<number>();
  for (const line of state.lines) for (const id of line.stations) set.add(id);
  return set;
}

/** Checks a proposed layout for `lineId` (or a new line when undefined). */
export function checkLayout(state: GameState, stations: number[], loop: boolean, lineId?: number): EditResult {
  if (stations.length < 2) return fail("A line needs at least two stations.");
  if (loop && stations.length < 3) return fail("A loop needs at least three stations.");
  if (new Set(stations).size !== stations.length) return fail("A line can visit a station only once.");
  for (const id of stations) if (!stationById(state, id)) return fail("That station does not exist.");
  const cost = layoutCost(state, stations, loop);
  if (cost === Infinity) return fail("Tracks cannot cross a restricted zone.");
  if (crossingsUsed(state, lineId) + cost > state.resources.crossings) return fail("Not enough bridge or tunnel tokens.");
  return OK;
}

/** Cost of one extra track between a and b, for previews: 0, 1 or Infinity. */
export const trackCost = (state: GameState, a: number, b: number) => pairCost(state, a, b);

function bump(state: GameState) {
  state.networkVersion++;
}

/** Index of a station on a line, or -1. */
export const indexOn = (line: Line, stationId: number) => line.stations.indexOf(stationId);

/** The direction a train leaves station `i` in, given it arrived travelling `dir`. Lines bounce at their ends. */
export function departDir(line: Line, i: number, dir: 1 | -1): 1 | -1 {
  if (line.loop) return dir;
  const j = i + dir;
  if (j < 0 || j >= line.stations.length) return dir === 1 ? -1 : 1;
  return dir;
}

/** The station index after `i` going `dir` (call departDir first for lines). */
export function stepIndex(line: Line, i: number, dir: 1 | -1): number {
  const n = line.stations.length;
  return line.loop ? (i + dir + n) % n : i + dir;
}

/** Starts a leg from the train's current position to a station. */
export function setLeg(train: Train, station: Station) {
  train.ox = train.x;
  train.oy = train.y;
  train.toId = station.id;
  train.progress = 0;
  train.legLength = dist(train, station);
  train.state = "moving";
  train.dwell = 0;
  if (train.legLength > 0.01) train.angle = Math.atan2(station.y - train.y, station.x - train.x);
}

/** Sends a train to the station on its line nearest to where it is. */
export function retargetNearest(state: GameState, train: Train) {
  const line = lineById(state, train.lineId);
  if (!line) return;
  let best: Station | undefined;
  let bestD = Infinity;
  for (const id of line.stations) {
    const s = stationById(state, id);
    if (!s) continue;
    const d = dist(train, s);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  if (best) setLeg(train, best);
}

/** After a line changes shape, keep each of its trains moving along the new layout. */
function fixTrains(state: GameState, line: Line) {
  for (const train of trainsOn(state, line.id)) {
    const fromIdx = indexOn(line, train.fromId);
    if (train.state === "dwelling") {
      if (fromIdx < 0) retargetNearest(state, train);
      else train.dir = departDir(line, fromIdx, train.dir);
      continue;
    }
    const toIdx = indexOn(line, train.toId);
    if (fromIdx >= 0 && toIdx >= 0) {
      const n = line.stations.length;
      let dir: 1 | -1;
      if (line.loop) dir = (toIdx - fromIdx + n) % n <= n / 2 ? 1 : -1;
      else dir = toIdx > fromIdx ? 1 : -1;
      train.dir = departDir(line, fromIdx, dir);
      const next = line.stations[stepIndex(line, fromIdx, train.dir)];
      if (next !== train.toId) {
        const station = stationById(state, next);
        if (station) setLeg(train, station);
      }
    } else if (toIdx < 0) {
      if (fromIdx >= 0) {
        const dir = departDir(line, fromIdx, train.dir);
        const station = stationById(state, line.stations[stepIndex(line, fromIdx, dir)]);
        train.dir = dir;
        if (station) setLeg(train, station);
      } else retargetNearest(state, train);
    }
    // Otherwise the train keeps heading for a station still on the line and sorts itself out on arrival.
  }
}

function freeColor(state: GameState): number {
  for (let c = 0; c < MAX_LINES; c++) if (!state.lines.some((l) => l.color === c)) return c;
  return -1;
}

/** Drops a train's riders at a station; they wait there as normal passengers. */
function unload(state: GameState, train: Train) {
  if (!train.riders.length) return;
  const at = stationById(state, train.state === "dwelling" ? train.fromId : train.toId) ?? stationById(state, train.fromId);
  if (at) {
    at.waiting.push(...train.riders);
    state.events.push({ type: "alight", stationId: at.id, trainId: train.id, count: train.riders.length });
  }
  train.riders = [];
}

function destroyTrain(state: GameState, train: Train) {
  unload(state, train);
  state.resources.carriages += train.tier;
  state.trains = state.trains.filter((t) => t !== train);
}

/** Creates a line through the given stations. Ending on the first station makes a loop. */
export function createLine(state: GameState, path: number[]): EditResult & { lineId?: number } {
  if (linesFree(state) <= 0) return fail("No free lines. Earn more with upgrades.");
  let stations = [...path];
  let loop = false;
  if (stations.length >= 4 && stations[0] === stations[stations.length - 1]) {
    stations = stations.slice(0, -1);
    loop = true;
  }
  const check = checkLayout(state, stations, loop);
  if (!check.ok) return check;
  const color = freeColor(state);
  if (color < 0) return fail("No free colours.");
  const line: Line = { id: state.nextId++, color, stations, loop, created: state.time };
  state.lines.push(line);
  bump(state);
  if (trainsFree(state) > 0) addTrain(state, line.id);
  return { ok: true, lineId: line.id };
}

/** Replaces a line's layout after checking it. */
export function setLayout(state: GameState, lineId: number, stations: number[], loop: boolean): EditResult {
  const line = lineById(state, lineId);
  if (!line) return fail("That line no longer exists.");
  const check = checkLayout(state, stations, loop, lineId);
  if (!check.ok) return check;
  line.stations = [...stations];
  line.loop = loop;
  bump(state);
  fixTrains(state, line);
  return OK;
}

/** Adds a station at one end. Adding the other end's station closes a loop. */
export function extendLine(state: GameState, lineId: number, end: "head" | "tail", stationId: number): EditResult {
  const line = lineById(state, lineId);
  if (!line) return fail("That line no longer exists.");
  if (line.loop) return fail("A loop has no ends. Insert stations into its tracks instead.");
  const other = end === "tail" ? line.stations[0] : line.stations[line.stations.length - 1];
  if (stationId === other && line.stations.length >= 3) return setLayout(state, lineId, line.stations, true);
  const stations = end === "tail" ? [...line.stations, stationId] : [stationId, ...line.stations];
  return setLayout(state, lineId, stations, false);
}

/** Inserts a station into track `segment` (between stations[segment] and the next one). */
export function insertStation(state: GameState, lineId: number, segment: number, stationId: number): EditResult {
  const line = lineById(state, lineId);
  if (!line) return fail("That line no longer exists.");
  const count = segmentsOf(line.stations, line.loop).length;
  if (segment < 0 || segment >= count) return fail("That track no longer exists.");
  const stations = [...line.stations];
  stations.splice(segment + 1, 0, stationId);
  return setLayout(state, lineId, stations, line.loop);
}

/** Takes a station off a line. A line left with one station is deleted. */
export function removeStation(state: GameState, lineId: number, stationId: number): EditResult {
  const line = lineById(state, lineId);
  if (!line) return fail("That line no longer exists.");
  if (indexOn(line, stationId) < 0) return fail("That station is not on this line.");
  const stations = line.stations.filter((id) => id !== stationId);
  if (stations.length < 2) return deleteLine(state, lineId);
  return setLayout(state, lineId, stations, line.loop && stations.length >= 3);
}

/** Opens a loop into a line, or closes a line into a loop. */
export function setLoop(state: GameState, lineId: number, loop: boolean): EditResult {
  const line = lineById(state, lineId);
  if (!line) return fail("That line no longer exists.");
  if (line.loop === loop) return OK;
  return setLayout(state, lineId, line.stations, loop);
}

export function deleteLine(state: GameState, lineId: number): EditResult {
  const line = lineById(state, lineId);
  if (!line) return fail("That line no longer exists.");
  for (const train of trainsOn(state, lineId)) destroyTrain(state, train);
  state.lines = state.lines.filter((l) => l.id !== lineId);
  bump(state);
  return OK;
}

/** Turns every train on the line around. */
export function reverseLine(state: GameState, lineId: number): EditResult {
  const line = lineById(state, lineId);
  if (!line) return fail("That line no longer exists.");
  for (const train of trainsOn(state, lineId)) {
    const flipped: 1 | -1 = train.dir === 1 ? -1 : 1;
    const at = indexOn(line, train.fromId);
    if (train.state === "dwelling" && at >= 0) {
      train.dir = departDir(line, at, flipped);
    } else if (train.state === "moving" && at >= 0) {
      train.dir = flipped;
      const back = stationById(state, train.fromId);
      if (back) {
        train.fromId = train.toId;
        setLeg(train, back);
      }
    } else {
      train.dir = flipped;
    }
  }
  bump(state);
  return OK;
}

/** Puts a train from the depot on a line, spread away from the trains already there. */
export function addTrain(state: GameState, lineId: number): EditResult & { trainId?: number } {
  const line = lineById(state, lineId);
  if (!line) return fail("That line no longer exists.");
  if (trainsFree(state) <= 0) return fail("No trains in the depot.");
  const existing = trainsOn(state, lineId);
  const n = line.stations.length;
  const taken = existing.map((t) => indexOn(line, t.state === "dwelling" ? t.fromId : t.toId)).filter((i) => i >= 0);
  let index = 0;
  if (taken.length) {
    let bestGap = -1;
    for (let i = 0; i < n; i++) {
      const gap = Math.min(...taken.map((j) => (line.loop ? Math.min(Math.abs(i - j), n - Math.abs(i - j)) : Math.abs(i - j))));
      if (gap > bestGap) {
        bestGap = gap;
        index = i;
      }
    }
  }
  let dir: 1 | -1 = existing.length % 2 === 0 ? 1 : -1;
  if (line.loop) {
    const forward = existing.filter((t) => t.dir === 1).length;
    dir = forward <= existing.length - forward ? 1 : -1;
  }
  dir = departDir(line, index, dir);
  const station = stationById(state, line.stations[index])!;
  const train: Train = {
    id: state.nextId++,
    lineId,
    tier: 0,
    riders: [],
    x: station.x,
    y: station.y,
    ox: station.x,
    oy: station.y,
    fromId: station.id,
    toId: station.id,
    dir,
    progress: 0,
    legLength: 0,
    speed: 0,
    // A zero-length leg: the train "arrives" on the next step, so passengers board at once.
    state: "moving",
    dwell: 0,
    lastArrival: state.time,
    angle: 0,
  };
  const next = stationById(state, line.stations[stepIndex(line, index, dir)]);
  if (next) train.angle = Math.atan2(next.y - station.y, next.x - station.x);
  state.trains.push(train);
  bump(state);
  return { ok: true, trainId: train.id };
}

/** Sends a train back to the depot. Its riders get off at the station it was heading for. */
export function removeTrain(state: GameState, lineId: number, trainId?: number): EditResult {
  const trains = trainsOn(state, lineId);
  const train = trainId === undefined ? trains[trains.length - 1] : trains.find((t) => t.id === trainId);
  if (!train) return fail("No train to remove.");
  destroyTrain(state, train);
  bump(state);
  return OK;
}

/** Fits a carriage: standard 6 to upgraded 8 to advanced 12. */
export function fitCarriage(state: GameState, trainId: number): EditResult {
  const train = state.trains.find((t) => t.id === trainId);
  if (!train) return fail("That train no longer exists.");
  if (state.resources.carriages <= 0) return fail("No carriages left.");
  if (train.tier >= CAPACITY_TIERS.length - 1) return fail("This train is already at full size.");
  train.tier++;
  state.resources.carriages--;
  return OK;
}
