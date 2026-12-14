/** Challenge goals and medals. */
import type { ChallengeDef, Goal } from "../data/challenges";
import type { GameState } from "../types";
import { WEEK_SECONDS } from "./constants";
import { connectedStations } from "./network";

export interface GoalProgress {
  goal: Goal;
  current: number;
  done: boolean;
}

export interface ChallengeStatus {
  state: "running" | "won" | "lost";
  goals: GoalProgress[];
  /** 1 bronze, 2 silver, 3 gold; 0 unless won. */
  medal: 0 | 1 | 2 | 3;
  reason?: string;
}

function goalValue(state: GameState, goal: Goal): number {
  switch (goal.kind) {
    case "delivered":
      return state.stats.delivered;
    case "connected":
      return connectedStations(state).size;
    case "weeks":
      return Math.floor(state.time / WEEK_SECONDS);
    case "score":
      return state.score;
  }
}

export function medalFor(def: ChallengeDef, state: GameState): 1 | 2 | 3 {
  const { by, silver, gold } = def.medal;
  if (by === "time") return state.time <= gold ? 3 : state.time <= silver ? 2 : 1;
  const value = by === "delivered" ? state.stats.delivered : state.score;
  return value >= gold ? 3 : value >= silver ? 2 : 1;
}

export function evaluateChallenge(def: ChallengeDef, state: GameState): ChallengeStatus {
  const goals = def.goals.map((goal) => {
    const current = goalValue(state, goal);
    return { goal, current, done: current >= goal.target };
  });
  if (goals.every((g) => g.done)) return { state: "won", goals, medal: medalFor(def, state) };
  if (state.over) return { state: "lost", goals, medal: 0, reason: "A station overflowed." };
  if (def.noCritical && state.stats.everCritical) return { state: "lost", goals, medal: 0, reason: "A station reached critical." };
  if (def.timeLimit !== undefined && state.time >= def.timeLimit) return { state: "lost", goals, medal: 0, reason: "Time ran out." };
  return { state: "running", goals, medal: 0 };
}
