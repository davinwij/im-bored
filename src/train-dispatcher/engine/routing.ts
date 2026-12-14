/**
 * Passenger routing. For every shape on the map we work out, for each way of being on a train
 * ("at station X, on line L, about to leave in direction d"), the cheapest way to reach a station of
 * that shape. Cost is transfers × TRANSFER_COST + stops, so fewer transfers always wins and stops
 * break ties. Tables are rebuilt only when the network changes.
 */
import type { GameState, Line, Passenger, Routing, Shape } from "../types";
import { TRANSFER_COST } from "./constants";
import { departDir, indexOn, stationById, stepIndex } from "./network";

export const rideKey = (stationId: number, lineId: number, dir: 1 | -1) => `${stationId}|${lineId}|${dir}`;

interface RideState {
  key: string;
  stationId: number;
  /** Where the train goes next, and the direction it will leave that station in. */
  nextStation: number;
  nextKey: string;
}

/** Directions a line is actually run in: both for a line, only the trains' own for a loop. */
function servedDirs(state: GameState, line: Line): (1 | -1)[] {
  const trains = state.trains.filter((t) => t.lineId === line.id);
  if (!trains.length) return [];
  if (!line.loop) return [1, -1];
  return ([1, -1] as const).filter((d) => trains.some((t) => t.dir === d));
}

function rideStates(state: GameState): RideState[] {
  const out: RideState[] = [];
  for (const line of state.lines) {
    const n = line.stations.length;
    for (const dir of servedDirs(state, line)) {
      for (let i = 0; i < n; i++) {
        // On a line, a train never leaves an end station heading off the end.
        if (departDir(line, i, dir) !== dir) continue;
        const j = stepIndex(line, i, dir);
        const leave = departDir(line, j, dir);
        out.push({
          key: rideKey(line.stations[i], line.id, dir),
          stationId: line.stations[i],
          nextStation: line.stations[j],
          nextKey: rideKey(line.stations[j], line.id, leave),
        });
      }
    }
  }
  return out;
}

export function buildRouting(state: GameState): Routing {
  const states = rideStates(state);
  const shapeOf = new Map(state.stations.map((s) => [s.id, s.shape]));
  const shapes = [...new Set(state.stations.map((s) => s.shape))];
  const routing: Routing = { version: state.networkVersion, wait: {}, ride: {} };

  for (const shape of shapes) {
    const ride = new Map<string, number>();
    const wait = new Map<number, number>();
    for (const s of states) ride.set(s.key, Infinity);
    // Bellman-Ford style relaxation; the graph is small (lines × stations × 2).
    for (let round = 0; round <= states.length + 1; round++) {
      let changed = false;
      for (const s of states) {
        let cost: number;
        if (shapeOf.get(s.nextStation) === shape) cost = 1;
        else {
          const stay = ride.get(s.nextKey) ?? Infinity;
          const change = (wait.get(s.nextStation) ?? Infinity) + TRANSFER_COST;
          cost = 1 + Math.min(stay, change);
        }
        if (cost < (ride.get(s.key) ?? Infinity)) {
          ride.set(s.key, cost);
          changed = true;
        }
      }
      for (const s of states) {
        const c = ride.get(s.key)!;
        if (c < (wait.get(s.stationId) ?? Infinity)) {
          wait.set(s.stationId, c);
          changed = true;
        }
      }
      if (!changed) break;
    }
    routing.ride[shape] = ride;
    routing.wait[shape] = wait;
  }
  return routing;
}

/** Rebuilds the tables if the network changed since they were made. */
export function currentRouting(state: GameState): Routing {
  if (!state.routing || state.routing.version !== state.networkVersion) state.routing = buildRouting(state);
  return state.routing;
}

export const waitCost = (routing: Routing, dest: Shape, stationId: number) => routing.wait[dest]?.get(stationId) ?? Infinity;

export const rideCost = (routing: Routing, dest: Shape, stationId: number, lineId: number, dir: 1 | -1) =>
  routing.ride[dest]?.get(rideKey(stationId, lineId, dir)) ?? Infinity;

/** A waiting passenger boards only a train that is on one of their best routes. */
export function shouldBoard(routing: Routing, p: Passenger, stationId: number, lineId: number, dir: 1 | -1): boolean {
  const ride = rideCost(routing, p.dest, stationId, lineId, dir);
  return ride < Infinity && ride <= waitCost(routing, p.dest, stationId);
}

/** A rider stays aboard unless changing here is strictly better, or there is no route at all. */
export function shouldStay(routing: Routing, p: Passenger, stationId: number, lineId: number, dir: 1 | -1): boolean {
  const ride = rideCost(routing, p.dest, stationId, lineId, dir);
  return ride < Infinity && ride <= waitCost(routing, p.dest, stationId) + TRANSFER_COST;
}

/** Whether a passenger waiting at a station has any route to their shape. */
export function reachable(state: GameState, p: Passenger, stationId: number): boolean {
  return waitCost(currentRouting(state), p.dest, stationId) < Infinity;
}

/** Shapes reachable from a station, for the station panel. */
export function reachableShapes(state: GameState, stationId: number): Shape[] {
  const routing = currentRouting(state);
  const station = stationById(state, stationId);
  return (Object.keys(routing.wait) as Shape[]).filter((s) => s !== station?.shape && waitCost(routing, s, stationId) < Infinity);
}

/** Lines passing through a station. */
export const linesAt = (state: GameState, stationId: number) => state.lines.filter((l) => indexOn(l, stationId) >= 0);
