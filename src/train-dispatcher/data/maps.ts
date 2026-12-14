import type { MapDef, MapId, Point } from "../types";

const pts = (...coords: number[]): Point[] => {
  const out: Point[] = [];
  for (let i = 0; i < coords.length; i += 2) out.push({ x: coords[i], y: coords[i + 1] });
  return out;
};

/** A quiet town with one pond. Plenty of room and time to learn. */
const SMALL_TOWN: MapDef = {
  id: "small-town",
  name: "Small Town",
  blurb: "Open ground and a calm start. One pond in the corner.",
  difficulty: 1,
  width: 1000,
  height: 680,
  startArea: { x: 250, y: 170, w: 500, h: 340 },
  growWeeks: 10,
  spacing: 85,
  maxStations: 16,
  stationInterval: 24,
  demand: 0.9,
  start: { lines: 2, trains: 3, crossings: 1, carriages: 1 },
  trainEvery: 1,
  rareFromWeek: 4,
  water: [pts(800, 70, 900, 60, 940, 120, 900, 180, 820, 170, 785, 120)],
  rivers: [],
  mountains: [],
  restricted: [],
  districts: [],
  remoteRadius: 0,
};

/** A river splits the city and the sea closes the east. Every crossing costs a token. */
const COASTAL_CITY: MapDef = {
  id: "coastal-city",
  name: "Coastal City",
  blurb: "A river and the sea. Bridges are scarce, so plan your crossings.",
  difficulty: 2,
  width: 1100,
  height: 740,
  startArea: { x: 80, y: 200, w: 290, h: 340 },
  growWeeks: 9,
  spacing: 80,
  maxStations: 22,
  stationInterval: 22,
  demand: 1,
  start: { lines: 2, trains: 3, crossings: 1, carriages: 1 },
  trainEvery: 1,
  rareFromWeek: 4,
  water: [pts(1100, 0, 985, 0, 945, 120, 965, 260, 905, 400, 935, 520, 865, 640, 825, 740, 1100, 740)],
  rivers: [{ points: pts(450, -10, 470, 120, 420, 260, 500, 380, 560, 500, 700, 600, 880, 690), width: 46 }],
  mountains: [],
  restricted: [],
  districts: [{ x: 760, y: 440, r: 110, demand: 1.4, label: "Harbour" }],
  remoteRadius: 0,
};

/** Wide and busy. A ridge runs north to south and only tunnels get through. */
const INDUSTRIAL_CITY: MapDef = {
  id: "industrial-city",
  name: "Industrial City",
  blurb: "Stations far apart, heavy demand, and a ridge that needs tunnels.",
  difficulty: 3,
  width: 1400,
  height: 900,
  startArea: { x: 300, y: 250, w: 400, h: 400 },
  growWeeks: 10,
  spacing: 120,
  maxStations: 22,
  stationInterval: 20,
  demand: 1.3,
  start: { lines: 2, trains: 3, crossings: 1, carriages: 1 },
  trainEvery: 1,
  rareFromWeek: 3,
  water: [],
  rivers: [],
  mountains: [
    pts(760, 120, 840, 90, 900, 180, 880, 320, 930, 450, 900, 600, 850, 760, 780, 740, 800, 600, 760, 460, 800, 320, 740, 200),
    pts(150, 700, 260, 660, 320, 740, 240, 820, 140, 790),
  ],
  restricted: [],
  districts: [{ x: 1120, y: 620, r: 170, demand: 1.6, label: "Works" }],
  remoteRadius: 0,
};

/** Tight streets, a crowded downtown, and few trains to go round. */
const METROPOLIS: MapDef = {
  id: "metropolis",
  name: "Metropolis",
  blurb: "Dense blocks, a packed downtown, closed zones and thin resources.",
  difficulty: 4,
  width: 1000,
  height: 700,
  startArea: { x: 330, y: 230, w: 340, h: 250 },
  growWeeks: 8,
  spacing: 62,
  maxStations: 30,
  stationInterval: 15,
  demand: 1.05,
  start: { lines: 2, trains: 2, crossings: 0, carriages: 0 },
  trainEvery: 2,
  rareFromWeek: 3,
  water: [],
  rivers: [],
  mountains: [],
  restricted: [
    pts(600, 100, 720, 92, 732, 205, 612, 218),
    pts(80, 480, 250, 468, 262, 625, 92, 636),
    pts(380, 575, 560, 575, 560, 620, 380, 620),
  ],
  districts: [{ x: 500, y: 350, r: 140, demand: 1.8, label: "Downtown" }],
  remoteRadius: 0,
};

/** Huge. A river, a ridge, closed yards that funnel lines through gaps, and quiet suburbs. */
const MEGACITY: MapDef = {
  id: "megacity",
  name: "Megacity",
  blurb: "A huge city with bottlenecks: river, ridge, closed yards and far suburbs.",
  difficulty: 5,
  width: 1600,
  height: 1000,
  startArea: { x: 560, y: 250, w: 480, h: 205 },
  growWeeks: 12,
  spacing: 85,
  maxStations: 40,
  stationInterval: 13,
  demand: 1.15,
  start: { lines: 3, trains: 4, crossings: 2, carriages: 1 },
  trainEvery: 1,
  rareFromWeek: 3,
  water: [pts(1300, 760, 1450, 730, 1520, 820, 1420, 900, 1290, 860)],
  rivers: [{ points: pts(-10, 520, 220, 480, 450, 540, 700, 500, 950, 560, 1200, 500, 1400, 540, 1610, 510), width: 54 }],
  mountains: [pts(120, 90, 300, 60, 380, 170, 300, 300, 160, 280, 90, 180)],
  restricted: [pts(1040, 60, 1090, 60, 1090, 330, 1040, 330), pts(520, 640, 580, 640, 580, 940, 520, 940)],
  districts: [{ x: 800, y: 400, r: 170, demand: 1.8, label: "Central" }],
  remoteRadius: 640,
};

export const MAPS: MapDef[] = [SMALL_TOWN, COASTAL_CITY, INDUSTRIAL_CITY, METROPOLIS, MEGACITY];

export const MAP_IDS = MAPS.map((m) => m.id);

export function getMap(id: MapId): MapDef {
  return MAPS.find((m) => m.id === id) ?? SMALL_TOWN;
}

export const isMapId = (value: unknown): value is MapId => MAP_IDS.includes(value as MapId);
