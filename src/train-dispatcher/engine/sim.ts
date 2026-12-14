/**
 * The simulation: stations appear, passengers appear and travel, trains run.
 * `step` advances the world by one fixed timestep and never reads the clock or the screen.
 */
import { getMap } from "../data/maps";
import type { GameConfig, GameRules, GameState, Passenger, Shape, Station, Train, UpgradeId } from "../types";
import {
  ALL_UPGRADES,
  BASE_DEMAND,
  BUSY_AT,
  COMBO_MAX_BONUS,
  COMBO_STEP,
  COMBO_WINDOW,
  COMMON_SHAPES,
  CRITICAL_AT,
  CROWDED_AT,
  DEMAND_CAP,
  DEMAND_GROWTH,
  DWELL_BASE,
  DWELL_PER_PASSENGER,
  DWELL_STEP,
  EFFICIENCY_MAX,
  GRACE_SECONDS,
  MAX_DWELL_LEVEL,
  MAX_LINES,
  MAX_SPEED_LEVEL,
  MAX_WAITING,
  OFFER_EVERY,
  OVERFLOW_RECOVERY,
  OVERFLOW_SECONDS,
  POINTS_PER_DELIVERY,
  RARE_SHAPES,
  SPEED_STEP,
  TRAIN_ACCEL,
  TRAIN_SPEED,
  WEEK_SECONDS,
} from "./constants";
import { dist, pointSegmentDistance } from "./geometry";
import {
  capacityOf,
  connectedStations,
  departDir,
  indexOn,
  lineById,
  retargetNearest,
  segmentsOf,
  setLeg,
  stationById,
  stepIndex,
} from "./network";
import { random, shuffle } from "./random";
import { currentRouting, shouldBoard, shouldStay } from "./routing";
import { openArea, pointClear, segmentCrossing } from "./terrain";

export const DEFAULT_RULES: GameRules = {
  maxLines: MAX_LINES,
  upgrades: ALL_UPGRADES,
  spawnPassengers: true,
  spawnStations: true,
};

export function createGame(config: GameConfig): GameState {
  const map = getMap(config.mapId);
  const rules: GameRules = { ...DEFAULT_RULES, ...config.rules };
  const resources = { ...map.start, ...config.start };
  resources.lines = Math.min(resources.lines, rules.maxLines);
  const state: GameState = {
    config,
    map,
    rules,
    rng: config.seed >>> 0,
    time: 0,
    week: 1,
    nextId: 1,
    stations: [],
    lines: [],
    trains: [],
    resources,
    speedLevel: 0,
    dwellLevel: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    nextStationAt: 0,
    weekBusy: 0,
    weekStationTime: 0,
    offers: [],
    spawned: 0,
    stats: {
      delivered: 0,
      maxStations: 0,
      maxConnected: 0,
      maxLines: 0,
      maxTrains: 0,
      everCritical: false,
      everBusy: false,
      efficiencyBonus: 0,
      comboBonus: 0,
      bestCombo: 0,
      firstBusyWeek: 0,
      firstCriticalWeek: 0,
    },
    over: null,
    networkVersion: 0,
    routing: null,
    events: [],
  };
  for (const shape of shuffle(state, COMMON_SHAPES)) placeStation(state, shape, true);
  state.nextStationAt = map.stationInterval * (0.8 + 0.3 * random(state));
  state.stats.maxStations = state.stations.length;
  state.events = [];
  return state;
}

/** Demand multiplier for a spot: districts raise it, far suburbs halve it. */
function demandAt(state: GameState, x: number, y: number) {
  const { map } = state;
  let demand = 1;
  for (const d of map.districts) if (Math.hypot(x - d.x, y - d.y) <= d.r) demand *= d.demand;
  const remote = map.remoteRadius > 0 && Math.hypot(x - map.width / 2, y - map.height / 2) > map.remoteRadius;
  return { demand: remote ? demand * 0.5 : demand, remote };
}

/**
 * Finds a spot for a new station: in the open area, clear of obstacles, apart from other stations,
 * and with at least one existing station it can be joined to by a track that is not blocked.
 */
export function placeStation(state: GameState, shape: Shape, initial = false): Station | null {
  const { map } = state;
  const area = openArea(map, state.time);
  const tracks = state.lines.flatMap((l) =>
    segmentsOf(l.stations, l.loop).map(([a, b]) => [stationById(state, a)!, stationById(state, b)!] as const),
  );
  for (const relax of [1, 0.85, 0.7]) {
    let best: { x: number; y: number } | null = null;
    let bestScore = -Infinity;
    const spacing = map.spacing * relax;
    for (let k = 0; k < 90; k++) {
      const p =
        state.stations.length === 0
          ? { x: area.x + area.w * (0.3 + 0.4 * random(state)), y: area.y + area.h * (0.3 + 0.4 * random(state)) }
          : { x: area.x + random(state) * area.w, y: area.y + random(state) * area.h };
      if (!pointClear(map, p, 26)) continue;
      let nearest = Infinity;
      for (const s of state.stations) nearest = Math.min(nearest, dist(s, p));
      if (nearest < spacing) continue;
      if (relax === 1 && tracks.some(([a, b]) => pointSegmentDistance(p, a, b) < 22)) continue;
      if (state.stations.length) {
        const reach = map.spacing * (initial ? 3 : 3.4) / relax;
        const ok = state.stations.some((s) => {
          if (dist(s, p) > reach) return false;
          const c = segmentCrossing(map, s, p);
          return initial ? c === "none" : c !== "blocked";
        });
        if (!ok) continue;
      }
      const score = Math.min(nearest, map.spacing * 2.2) + random(state) * map.spacing * 0.4;
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
    if (best) {
      const { demand, remote } = demandAt(state, best.x, best.y);
      const station: Station = {
        id: state.nextId++,
        x: Math.round(best.x),
        y: Math.round(best.y),
        shape,
        born: state.time,
        waiting: [],
        demand,
        remote,
        overflow: 0,
        spawnClock: random(state) * 0.5,
      };
      state.stations.push(station);
      state.events.push({ type: "station", stationId: station.id });
      state.networkVersion++;
      return station;
    }
  }
  return null;
}

function nextShape(state: GameState): Shape {
  const present = new Set(state.stations.map((s) => s.shape));
  if (state.week >= state.map.rareFromWeek && random(state) < 0.14) {
    const missing = RARE_SHAPES.filter((s) => !present.has(s));
    const pool = missing.length ? missing : RARE_SHAPES;
    return pool[Math.floor(random(state) * pool.length)];
  }
  const r = random(state);
  return r < 0.5 ? "circle" : r < 0.8 ? "triangle" : "square";
}

function spawnPassenger(state: GameState, station: Station) {
  const shapes = [...new Set(state.stations.map((s) => s.shape))].filter((s) => s !== station.shape);
  if (!shapes.length) return;
  const dest = shapes[Math.floor(random(state) * shapes.length)];
  const p: Passenger = { id: state.nextId++, dest, born: state.time };
  station.waiting.push(p);
  state.spawned++;
  if (station.waiting.length === BUSY_AT) state.events.push({ type: "warning", stationId: station.id });
  if (station.waiting.length === CRITICAL_AT) state.events.push({ type: "critical", stationId: station.id });
}

/** Passengers per second at a station right now. */
export function demandRate(state: GameState, station: Station) {
  const growth = Math.min(DEMAND_CAP, 1 + DEMAND_GROWTH * (state.time / WEEK_SECONDS));
  return BASE_DEMAND * state.map.demand * station.demand * growth;
}

export const trainTopSpeed = (state: GameState) => TRAIN_SPEED * (1 + SPEED_STEP * state.speedLevel);

function deliver(state: GameState, station: Station) {
  state.combo = state.comboTimer > 0 ? state.combo + 1 : 1;
  state.comboTimer = COMBO_WINDOW;
  const bonus = Math.min((state.combo - 1) * COMBO_STEP, COMBO_MAX_BONUS);
  const points = POINTS_PER_DELIVERY + bonus;
  state.score += points;
  state.stats.delivered++;
  state.stats.comboBonus += bonus;
  state.stats.bestCombo = Math.max(state.stats.bestCombo, state.combo);
  state.events.push({ type: "deliver", stationId: station.id, points, combo: state.combo });
}

/** A train has reached a station: riders get off, waiting passengers get on. */
export function arrive(state: GameState, train: Train, station: Station) {
  train.x = station.x;
  train.y = station.y;
  train.fromId = station.id;
  train.toId = station.id;
  train.speed = 0;
  train.progress = 0;
  train.legLength = 0;
  train.state = "dwelling";
  train.lastArrival = state.time;
  const line = lineById(state, train.lineId);
  const i = line ? indexOn(line, station.id) : -1;
  if (!line || i < 0) {
    train.dwell = 0.3;
    return;
  }
  train.dir = departDir(line, i, train.dir);
  const routing = currentRouting(state);
  state.events.push({ type: "arrive", stationId: station.id, trainId: train.id });

  let moved = 0;
  const staying: Passenger[] = [];
  const off: Passenger[] = [];
  for (const p of train.riders) {
    if (p.dest === station.shape) {
      deliver(state, station);
      moved++;
    } else if (shouldStay(routing, p, station.id, line.id, train.dir)) staying.push(p);
    else off.push(p);
  }
  train.riders = staying;
  if (off.length) {
    station.waiting.push(...off);
    moved += off.length;
    state.events.push({ type: "alight", stationId: station.id, trainId: train.id, count: off.length });
  }

  const capacity = capacityOf(train);
  let boarded = 0;
  if (train.riders.length < capacity) {
    const left: Passenger[] = [];
    for (const p of station.waiting) {
      if (train.riders.length < capacity && !off.includes(p) && shouldBoard(routing, p, station.id, line.id, train.dir)) {
        train.riders.push(p);
        boarded++;
      } else left.push(p);
    }
    station.waiting = left;
  }
  if (boarded) state.events.push({ type: "board", stationId: station.id, trainId: train.id, count: boarded });
  moved += boarded;
  train.dwell = (DWELL_BASE + DWELL_PER_PASSENGER * moved) * DWELL_STEP ** state.dwellLevel;
}

function depart(state: GameState, train: Train) {
  const line = lineById(state, train.lineId);
  if (!line) return;
  const i = indexOn(line, train.fromId);
  if (i < 0) return retargetNearest(state, train);
  train.dir = departDir(line, i, train.dir);
  const next = stationById(state, line.stations[stepIndex(line, i, train.dir)]);
  if (!next) return retargetNearest(state, train);
  setLeg(train, next);
  state.events.push({ type: "depart", stationId: train.fromId, trainId: train.id });
}

function moveTrain(state: GameState, train: Train, dt: number) {
  if (train.state === "dwelling") {
    train.dwell -= dt;
    if (train.dwell <= 0) depart(state, train);
    return;
  }
  const target = stationById(state, train.toId);
  if (!target) return retargetNearest(state, train);
  const top = trainTopSpeed(state);
  const remaining = train.legLength - train.progress;
  // Accelerate out of a station and brake into the next along a constant-deceleration curve.
  const brake = Math.sqrt(2 * TRAIN_ACCEL * Math.max(0, remaining)) + 3;
  const limit = Math.min(top, brake);
  train.speed = train.speed < limit ? Math.min(limit, train.speed + TRAIN_ACCEL * dt) : limit;
  train.progress += train.speed * dt;
  if (train.progress >= train.legLength - 0.05) return arrive(state, train, target);
  const t = train.progress / train.legLength;
  train.x = train.ox + (target.x - train.ox) * t;
  train.y = train.oy + (target.y - train.oy) * t;
}

/** The current three-way upgrade choice, built from what can still be improved. */
export function makeOffer(state: GameState): UpgradeId[] {
  const eligible = state.rules.upgrades.filter((u) => {
    if (u === "line") return state.resources.lines < Math.min(state.rules.maxLines, MAX_LINES);
    if (u === "speed") return state.speedLevel < MAX_SPEED_LEVEL;
    if (u === "dwell") return state.dwellLevel < MAX_DWELL_LEVEL;
    return true;
  });
  return shuffle(state, eligible).slice(0, 3);
}

/** Applies a choice from the first waiting offer. */
export function applyUpgrade(state: GameState, id: UpgradeId): boolean {
  const offer = state.offers[0];
  if (!offer || !offer.includes(id)) return false;
  state.offers.shift();
  const r = state.resources;
  if (id === "line") r.lines = Math.min(r.lines + 1, state.rules.maxLines, MAX_LINES);
  else if (id === "train") r.trains++;
  else if (id === "crossing") r.crossings++;
  else if (id === "carriage") r.carriages++;
  else if (id === "speed") state.speedLevel = Math.min(MAX_SPEED_LEVEL, state.speedLevel + 1);
  else if (id === "dwell") state.dwellLevel = Math.min(MAX_DWELL_LEVEL, state.dwellLevel + 1);
  return true;
}

/** Weekly efficiency bonus: EFFICIENCY_MAX × the share of station time spent below crowded. */
export function efficiencyBonus(busySeconds: number, stationSeconds: number): number {
  if (stationSeconds <= 0) return 0;
  return Math.round(EFFICIENCY_MAX * Math.max(0, 1 - busySeconds / stationSeconds));
}

function newWeek(state: GameState) {
  state.week++;
  const bonus = state.stats.delivered > 0 ? efficiencyBonus(state.weekBusy, state.weekStationTime) : 0;
  state.score += bonus;
  state.stats.efficiencyBonus += bonus;
  state.weekBusy = 0;
  state.weekStationTime = 0;
  const every = state.map.trainEvery;
  const freeTrain = every > 0 && (state.week - 1) % every === 0;
  if (freeTrain) state.resources.trains++;
  state.events.push({ type: "week", week: state.week, bonus, freeTrain });
  if ((state.week - 1) % OFFER_EVERY === 0) {
    const offer = makeOffer(state);
    if (offer.length) {
      state.offers.push(offer);
      state.events.push({ type: "offer", week: state.week });
    }
  }
}

/** Crowding level of a station: 0 normal, 1 crowded (yellow), 2 busy (red), 3 critical (countdown). */
export function crowdLevel(waiting: number): 0 | 1 | 2 | 3 {
  if (waiting >= CRITICAL_AT) return 3;
  if (waiting >= BUSY_AT) return 2;
  if (waiting >= CROWDED_AT) return 1;
  return 0;
}

/** Advances the world by dt seconds (one fixed step). */
export function step(state: GameState, dt: number) {
  if (state.over) return;
  // Nobody is reading events (a headless run): keep the list from growing forever.
  if (state.events.length > 1000) state.events.splice(0, state.events.length - 500);
  state.time += dt;
  if (Math.floor(state.time / WEEK_SECONDS) + 1 > state.week) newWeek(state);
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }

  if (state.rules.spawnStations && state.stations.length < state.map.maxStations && state.time >= state.nextStationAt) {
    placeStation(state, nextShape(state));
    state.nextStationAt = state.time + state.map.stationInterval * (0.85 + 0.3 * random(state));
  }

  if (state.rules.spawnPassengers && state.time > GRACE_SECONDS) {
    for (const s of state.stations) {
      if (s.waiting.length >= MAX_WAITING) continue;
      s.spawnClock += demandRate(state, s) * dt;
      if (s.spawnClock >= 1) {
        s.spawnClock -= 0.6 + 0.8 * random(state);
        spawnPassenger(state, s);
      }
    }
  }

  currentRouting(state);
  for (const train of state.trains) moveTrain(state, train, dt);

  for (const s of state.stations) {
    const level = crowdLevel(s.waiting.length);
    state.weekStationTime += dt;
    if (level >= 1) state.weekBusy += dt;
    if (level >= 2 && !state.stats.everBusy) {
      state.stats.everBusy = true;
      state.stats.firstBusyWeek = state.week;
    }
    if (level === 3) {
      if (!state.stats.everCritical) {
        state.stats.everCritical = true;
        state.stats.firstCriticalWeek = state.week;
      }
      s.overflow += dt;
      if (s.overflow >= OVERFLOW_SECONDS && !state.over) {
        state.over = { stationId: s.id, time: state.time };
        state.events.push({ type: "gameover", stationId: s.id });
      }
    } else if (s.overflow > 0) s.overflow = Math.max(0, s.overflow - dt * OVERFLOW_RECOVERY);
  }

  const st = state.stats;
  st.maxStations = Math.max(st.maxStations, state.stations.length);
  st.maxLines = Math.max(st.maxLines, state.lines.length);
  st.maxTrains = Math.max(st.maxTrains, state.trains.length);
  if (state.lines.length) st.maxConnected = Math.max(st.maxConnected, connectedStations(state).size);
}

/** Runs whole steps until `seconds` of sim time have passed. */
export function advance(state: GameState, seconds: number, stepSize: number) {
  const steps = Math.round(seconds / stepSize);
  for (let i = 0; i < steps && !state.over; i++) step(state, stepSize);
}

export const waitingCount = (state: GameState) => state.stations.reduce((n, s) => n + s.waiting.length, 0);
export const ridingCount = (state: GameState) => state.trains.reduce((n, t) => n + t.riders.length, 0);

/** Takes and clears the events produced since the last call. */
export function drainEvents(state: GameState) {
  const events = state.events;
  state.events = [];
  return events;
}
