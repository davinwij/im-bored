import type { GameRules, MapId, Resources } from "../types";

export type GoalKind = "delivered" | "connected" | "weeks" | "score";

export interface Goal {
  kind: GoalKind;
  target: number;
}

export interface Medal {
  /** time: lower is better (sim seconds). The others: higher is better. */
  by: "time" | "delivered" | "score";
  silver: number;
  gold: number;
}

export interface ChallengeDef {
  id: string;
  name: string;
  text: string;
  mapId: MapId;
  seed: number;
  rules?: Partial<GameRules>;
  start?: Partial<Resources>;
  /** All must be met to win. */
  goals: Goal[];
  /** Lose when the clock passes this many sim seconds. */
  timeLimit?: number;
  /** Lose as soon as any station reaches critical crowding. */
  noCritical?: boolean;
  medal: Medal;
}

export const CHALLENGES: ChallengeDef[] = [
  {
    id: "first-route",
    name: "First Route",
    text: "Connect 4 stations and deliver 20 passengers.",
    mapId: "small-town",
    seed: 101,
    goals: [
      { kind: "connected", target: 4 },
      { kind: "delivered", target: 20 },
    ],
    medal: { by: "time", silver: 240, gold: 150 },
  },
  {
    id: "busy-city",
    name: "Busy City",
    text: "Connect 8 stations and deliver 50 passengers in Industrial City.",
    mapId: "industrial-city",
    seed: 202,
    goals: [
      { kind: "connected", target: 8 },
      { kind: "delivered", target: 50 },
    ],
    medal: { by: "time", silver: 480, gold: 330 },
  },
  {
    id: "no-overcrowding",
    name: "No Overcrowding",
    text: "Run Metropolis for 5 weeks without a single station reaching critical.",
    mapId: "metropolis",
    seed: 303,
    goals: [{ kind: "weeks", target: 5 }],
    noCritical: true,
    medal: { by: "delivered", silver: 60, gold: 90 },
  },
  {
    id: "limited-resources",
    name: "Limited Resources",
    text: "Only 2 lines, ever. Deliver 60 passengers in Coastal City.",
    mapId: "coastal-city",
    seed: 404,
    rules: { maxLines: 2, upgrades: ["train", "crossing", "carriage", "speed", "dwell"] },
    goals: [{ kind: "delivered", target: 60 }],
    medal: { by: "time", silver: 420, gold: 300 },
  },
  {
    id: "express-network",
    name: "Express Network",
    text: "Deliver 100 passengers before 9 minutes of game time run out.",
    mapId: "small-town",
    seed: 505,
    goals: [{ kind: "delivered", target: 100 }],
    timeLimit: 540,
    medal: { by: "time", silver: 450, gold: 360 },
  },
  {
    id: "megacity-rush",
    name: "Megacity Rush",
    text: "Keep Megacity running for 8 weeks.",
    mapId: "megacity",
    seed: 606,
    goals: [{ kind: "weeks", target: 8 }],
    medal: { by: "score", silver: 1000, gold: 1500 },
  },
];

export const getChallenge = (id: string | undefined) => CHALLENGES.find((c) => c.id === id);
