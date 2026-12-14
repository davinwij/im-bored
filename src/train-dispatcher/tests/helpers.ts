import { STEP } from "../engine/constants";
import { createGame, step } from "../engine/sim";
import type { GameState, MapId, Passenger, Resources, Shape, Station } from "../types";

export interface TestStation {
  shape: Shape;
  x: number;
  y: number;
}

/** A quiet game with hand-placed stations and nothing spawning, so tests control everything. */
export function testGame(stations: TestStation[], opts: { mapId?: MapId; start?: Partial<Resources>; passengers?: boolean } = {}): GameState {
  const game = createGame({
    mapId: opts.mapId ?? "small-town",
    seed: 1,
    mode: "endless",
    rules: { spawnPassengers: opts.passengers ?? false, spawnStations: false },
    start: { lines: 7, trains: 10, crossings: 5, carriages: 2, ...opts.start },
  });
  game.stations = [];
  for (const s of stations) addStation(game, s);
  game.networkVersion++;
  game.events = [];
  return game;
}

export function addStation(game: GameState, s: TestStation): Station {
  const station: Station = {
    id: game.nextId++,
    x: s.x,
    y: s.y,
    shape: s.shape,
    born: game.time,
    waiting: [],
    demand: 1,
    remote: false,
    overflow: 0,
    spawnClock: 0,
  };
  game.stations.push(station);
  game.networkVersion++;
  return station;
}

export function addPassenger(game: GameState, station: Station, dest: Shape): Passenger {
  const p: Passenger = { id: game.nextId++, dest, born: game.time };
  station.waiting.push(p);
  game.spawned++;
  return p;
}

export function run(game: GameState, seconds: number, dt = STEP) {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps && !game.over; i++) step(game, dt);
}

/** Runs until `done` is true or the time runs out. Returns whether it became true. */
export function runUntil(game: GameState, done: () => boolean, maxSeconds = 120, dt = STEP): boolean {
  const steps = Math.round(maxSeconds / dt);
  for (let i = 0; i < steps; i++) {
    if (done()) return true;
    step(game, dt);
  }
  return done();
}

export const ids = (stations: Station[]) => stations.map((s) => s.id);
