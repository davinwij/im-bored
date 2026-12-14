/** Questions about the ground: where stations may stand and what a track between two points costs. */
import type { MapDef, Point, Rect } from "../types";
import { WEEK_SECONDS } from "./constants";
import {
  clamp,
  lerp,
  pointPolygonDistance,
  pointPolylineDistance,
  segmentHitsPolygon,
  segmentPolylineDistance,
} from "./geometry";

/** "bridge" and "tunnel" each cost one crossing token; "blocked" cannot be built. */
export type Crossing = "none" | "bridge" | "tunnel" | "blocked";

export function segmentCrossing(map: MapDef, a: Point, b: Point): Crossing {
  for (const zone of map.restricted) if (segmentHitsPolygon(a, b, zone)) return "blocked";
  for (const lake of map.water) if (segmentHitsPolygon(a, b, lake)) return "bridge";
  for (const river of map.rivers) if (segmentPolylineDistance(a, b, river.points) < river.width / 2) return "bridge";
  for (const ridge of map.mountains) if (segmentHitsPolygon(a, b, ridge)) return "tunnel";
  return "none";
}

/** Token cost of a track: 0, 1, or Infinity when blocked. */
export function crossingCost(map: MapDef, a: Point, b: Point): number {
  const c = segmentCrossing(map, a, b);
  return c === "none" ? 0 : c === "blocked" ? Infinity : 1;
}

/** Whether a station could stand at p, keeping `margin` from every obstacle and edge. */
export function pointClear(map: MapDef, p: Point, margin: number): boolean {
  if (p.x < margin || p.y < margin || p.x > map.width - margin || p.y > map.height - margin) return false;
  for (const poly of [...map.water, ...map.mountains, ...map.restricted]) if (pointPolygonDistance(p, poly) < margin) return false;
  for (const river of map.rivers) if (pointPolylineDistance(p, river.points) < river.width / 2 + margin) return false;
  return true;
}

/** How far the city has grown at `time`: 0 at the start, 1 once the whole map is open. */
export function growth(map: MapDef, time: number): number {
  return clamp(time / WEEK_SECONDS / Math.max(1, map.growWeeks), 0, 1);
}

/** The part of the map where stations can appear at `time`. */
export function openArea(map: MapDef, time: number): Rect {
  const t = growth(map, time);
  const pad = 40;
  const full = { x: pad, y: pad, w: map.width - 2 * pad, h: map.height - 2 * pad };
  const s = map.startArea;
  const x = lerp(s.x, full.x, t);
  const y = lerp(s.y, full.y, t);
  return { x, y, w: lerp(s.x + s.w, full.x + full.w, t) - x, h: lerp(s.y + s.h, full.y + full.h, t) - y };
}
