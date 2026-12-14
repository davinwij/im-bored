/** Shared types for Train Dispatcher. The engine imports nothing from React or the browser. */

export type Shape = "circle" | "triangle" | "square" | "diamond" | "star" | "pentagon" | "hexagon";

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type MapId = "small-town" | "coastal-city" | "industrial-city" | "metropolis" | "megacity";

export interface River {
  /** The river's centre line. */
  points: Point[];
  /** Full width in world units. */
  width: number;
}

export interface District {
  x: number;
  y: number;
  r: number;
  /** Multiplies passenger demand for stations inside. */
  demand: number;
  label: string;
}

export interface MapDef {
  id: MapId;
  name: string;
  blurb: string;
  /** 1 (beginner) to 5. */
  difficulty: number;
  width: number;
  height: number;
  /** The area stations can appear in at the start. It grows to the whole map over `growWeeks`. */
  startArea: Rect;
  growWeeks: number;
  /** Closest two stations may be. */
  spacing: number;
  maxStations: number;
  /** Seconds between new stations (before a little randomness). */
  stationInterval: number;
  /** Passenger demand multiplier for the whole map. */
  demand: number;
  start: Resources;
  /** A free train every this many weeks; 0 for none. */
  trainEvery: number;
  /** Rare shapes (diamond and up) can appear from this week. */
  rareFromWeek: number;
  water: Point[][];
  rivers: River[];
  mountains: Point[][];
  restricted: Point[][];
  districts: District[];
  /** Stations farther than this from the map centre see half the demand. 0 turns it off. */
  remoteRadius: number;
}

export interface Resources {
  /** Lines the player may have at once (max 7). */
  lines: number;
  /** Trains owned, on lines or in the depot. */
  trains: number;
  /** Bridge or tunnel tokens owned, used or not. */
  crossings: number;
  /** Carriage tokens not yet fitted. Each lifts one train to the next capacity tier. */
  carriages: number;
}

export interface Passenger {
  id: number;
  dest: Shape;
  /** Sim time the passenger appeared. */
  born: number;
}

export interface Station {
  id: number;
  x: number;
  y: number;
  shape: Shape;
  born: number;
  waiting: Passenger[];
  /** Demand multiplier from districts and remoteness. */
  demand: number;
  remote: boolean;
  /** Seconds spent at critical crowding; game over when it reaches OVERFLOW_SECONDS. */
  overflow: number;
  /** Accumulates spawn chances. */
  spawnClock: number;
}

export interface Line {
  id: number;
  /** Index into LINE_COLORS. Unique among lines. */
  color: number;
  /** Ordered station ids. A loop runs from the last back to the first. */
  stations: number[];
  loop: boolean;
  created: number;
}

export type TrainState = "moving" | "dwelling";

export interface Train {
  id: number;
  lineId: number;
  /** 0, 1 or 2: index into CAPACITY_TIERS. */
  tier: number;
  riders: Passenger[];
  x: number;
  y: number;
  /** Where the current leg started. */
  ox: number;
  oy: number;
  /** The station the train last left or is standing at. */
  fromId: number;
  /** The station the current leg ends at. */
  toId: number;
  /** +1 runs up the station list, -1 down it. */
  dir: 1 | -1;
  progress: number;
  legLength: number;
  speed: number;
  state: TrainState;
  dwell: number;
  /** Sim time of the last arrival, used to check nothing is stuck. */
  lastArrival: number;
  /** Direction of travel in radians, for drawing. */
  angle: number;
}

export type UpgradeId = "line" | "train" | "crossing" | "carriage" | "speed" | "dwell";

export type Mode = "endless" | "challenge" | "daily";

export interface GameRules {
  /** Lines can never exceed this, whatever the upgrades. */
  maxLines: number;
  /** Upgrades that may be offered. */
  upgrades: UpgradeId[];
  /** Turns off new passengers, for tests. */
  spawnPassengers: boolean;
  /** Turns off new stations, for tests. */
  spawnStations: boolean;
}

export interface GameConfig {
  mapId: MapId;
  seed: number;
  mode: Mode;
  challengeId?: string;
  /** YYYY-MM-DD for the daily network. */
  date?: string;
  rules?: Partial<GameRules>;
  /** Overrides the map's starting resources. */
  start?: Partial<Resources>;
}

export type GameEvent =
  | { type: "station"; stationId: number }
  | { type: "deliver"; stationId: number; points: number; combo: number }
  | { type: "board"; stationId: number; trainId: number; count: number }
  | { type: "alight"; stationId: number; trainId: number; count: number }
  | { type: "arrive"; stationId: number; trainId: number }
  | { type: "depart"; stationId: number; trainId: number }
  | { type: "week"; week: number; bonus: number; freeTrain: boolean }
  | { type: "offer"; week: number }
  | { type: "warning"; stationId: number }
  | { type: "critical"; stationId: number }
  | { type: "gameover"; stationId: number };

export interface RunStats {
  delivered: number;
  maxStations: number;
  maxConnected: number;
  maxLines: number;
  maxTrains: number;
  /** A station ever reached critical crowding. */
  everCritical: boolean;
  /** A station ever reached busy (red) crowding. */
  everBusy: boolean;
  efficiencyBonus: number;
  comboBonus: number;
  bestCombo: number;
  /** Week at which a station first went busy, 0 if never. */
  firstBusyWeek: number;
  /** Week at which a station first went critical, 0 if never. */
  firstCriticalWeek: number;
}

export interface GameState {
  config: GameConfig;
  map: MapDef;
  rules: GameRules;
  rng: number;
  time: number;
  week: number;
  nextId: number;
  stations: Station[];
  lines: Line[];
  trains: Train[];
  resources: Resources;
  speedLevel: number;
  dwellLevel: number;
  score: number;
  combo: number;
  comboTimer: number;
  nextStationAt: number;
  /** Station-seconds spent busy or worse during the current week, for the efficiency bonus. */
  weekBusy: number;
  weekStationTime: number;
  /** Groups of three upgrade choices waiting for the player. */
  offers: UpgradeId[][];
  spawned: number;
  stats: RunStats;
  over: null | { stationId: number; time: number };
  /** Bumped whenever lines or trains change, so routes are rebuilt. */
  networkVersion: number;
  routing: Routing | null;
  events: GameEvent[];
}

/** Costs are transfers × 1000 + stops. Infinity means no route. */
export interface Routing {
  version: number;
  /** For each shape: station id -> best cost when waiting there. */
  wait: Partial<Record<Shape, Map<number, number>>>;
  /** For each shape: "station|line|dir" -> cost when on that train about to leave. */
  ride: Partial<Record<Shape, Map<string, number>>>;
}

export interface EditResult {
  ok: boolean;
  reason?: string;
}
