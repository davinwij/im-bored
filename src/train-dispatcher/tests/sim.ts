/** A simple automated player and a headless game runner, for simulation tests. */
import type { MapId } from "../types";
import type { GameState } from "../types";
import { dist } from "../engine/geometry";
import {
  addTrain,
  connectedStations,
  createLine,
  deleteLine,
  extendLine,
  fitCarriage,
  insertStation,
  lineById,
  linesFree,
  removeStation,
  removeTrain,
  reverseLine,
  segmentsOf,
  setLoop,
  stationById,
  trainsFree,
  trainsOn,
} from "../engine/network";
import { random, type HasRng } from "../engine/random";
import { applyUpgrade, createGame, drainEvents, step } from "../engine/sim";
import { checkInvariants } from "./invariants";

export interface Bot extends HasRng {
  /** 0 plays sensibly; 1 also makes lots of random edits. */
  chaos: number;
}

const pickOf = <T>(bot: Bot, items: T[]): T | undefined => (items.length ? items[Math.floor(random(bot) * items.length)] : undefined);

/** Nearest stations to `from` that are not in `exclude`. */
function nearest(game: GameState, fromId: number, exclude: Set<number>, count: number) {
  const from = stationById(game, fromId)!;
  return game.stations
    .filter((s) => !exclude.has(s.id) && s.id !== fromId)
    .sort((a, b) => dist(a, from) - dist(b, from))
    .slice(0, count);
}

/** One decision by the bot. Edits that fail validation are simply ignored. */
export function botTurn(game: GameState, bot: Bot) {
  while (game.offers.length) applyUpgrade(game, pickOf(bot, game.offers[0])!);
  const connected = connectedStations(game);
  const loose = game.stations.filter((s) => !connected.has(s.id));

  if (loose.length && linesFree(game) > 0 && random(bot) < 0.7) {
    const start = pickOf(bot, loose)!;
    const path = [start.id];
    const length = 2 + Math.floor(random(bot) * 3);
    while (path.length < length) {
      const next = nearest(game, path[path.length - 1], new Set(path), 2);
      const n = pickOf(bot, next);
      if (!n) break;
      path.push(n.id);
    }
    if (random(bot) < 0.15 && path.length >= 3) path.push(path[0]);
    createLine(game, path);
  } else if (loose.length && game.lines.length) {
    const line = pickOf(bot, game.lines)!;
    const station = pickOf(bot, loose)!;
    if (line.loop) {
      const segs = segmentsOf(line.stations, line.loop);
      insertStation(game, line.id, Math.floor(random(bot) * segs.length), station.id);
    } else extendLine(game, line.id, random(bot) < 0.5 ? "head" : "tail", station.id);
  }

  if (trainsFree(game) > 0 && game.lines.length) {
    const line = [...game.lines].sort((a, b) => trainsOn(game, a.id).length - trainsOn(game, b.id).length)[0];
    addTrain(game, line.id);
  }
  if (game.resources.carriages > 0 && game.trains.length) fitCarriage(game, pickOf(bot, game.trains)!.id);

  if (random(bot) < bot.chaos) {
    const line = pickOf(bot, game.lines);
    const r = random(bot);
    if (!line) return;
    if (r < 0.2) removeStation(game, line.id, pickOf(bot, line.stations)!);
    else if (r < 0.35) {
      const segs = segmentsOf(line.stations, line.loop);
      const s = pickOf(bot, game.stations)!;
      insertStation(game, line.id, Math.floor(random(bot) * segs.length), s.id);
    } else if (r < 0.45) deleteLine(game, line.id);
    else if (r < 0.6) reverseLine(game, line.id);
    else if (r < 0.7) removeTrain(game, line.id);
    else if (r < 0.8) setLoop(game, line.id, !line.loop);
    else if (r < 0.9) extendLine(game, line.id, random(bot) < 0.5 ? "head" : "tail", pickOf(bot, game.stations)!.id);
    else if (lineById(game, line.id)) addTrain(game, line.id);
  }
}

export interface SimResult {
  problems: string[];
  time: number;
  delivered: number;
  over: boolean;
  game: GameState;
}

/** Longest a train may go without reaching a station before it counts as stuck. */
export const STALL_SECONDS = 45;

/**
 * Plays one game headlessly: the bot acts every couple of seconds, invariants are checked as it
 * runs, and trains that stop arriving anywhere are reported.
 */
export function simulate(mapId: MapId, seed: number, seconds: number, opts: { chaos?: number; dt?: number; checkEvery?: number } = {}): SimResult {
  const dt = opts.dt ?? 1 / 20;
  const checkEvery = opts.checkEvery ?? 20;
  const game = createGame({ mapId, seed, mode: "endless" });
  const bot: Bot = { rng: seed ^ 0x5bd1e995, chaos: opts.chaos ?? 0.3 };
  const problems: string[] = [];
  const steps = Math.round(seconds / dt);
  const turnEvery = Math.round(2 / dt);
  for (let i = 0; i < steps && !game.over; i++) {
    if (i % turnEvery === 0) botTurn(game, bot);
    step(game, dt);
    drainEvents(game);
    if (i % checkEvery === 0) {
      for (const p of checkInvariants(game)) problems.push(`${mapId}#${seed} t=${game.time.toFixed(1)}: ${p}`);
      for (const t of game.trains)
        if (game.time - t.lastArrival > STALL_SECONDS) problems.push(`${mapId}#${seed} t=${game.time.toFixed(1)}: train ${t.id} stalled`);
      if (problems.length > 5) break;
    }
  }
  return { problems, time: game.time, delivered: game.stats.delivered, over: !!game.over, game };
}
