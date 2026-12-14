/**
 * Track geometry, drawing only: the simulation still measures straight station-to-station legs.
 * Tracks run like on a transit map (straight or 45 degrees) and lines that share a corridor lie
 * side by side.
 */
import { segmentCrossing, type Crossing } from "../engine/terrain";
import type { MapDef, Point } from "../types";

/** The corner of a route from a to b made of one straight and one diagonal leg. */
function corner(a: Point, b: Point, diagonalFirst: boolean): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const m = Math.min(Math.abs(dx), Math.abs(dy));
  const sx = Math.sign(dx) * m;
  const sy = Math.sign(dy) * m;
  return diagonalFirst ? { x: a.x + sx, y: a.y + sy } : { x: b.x - sx, y: b.y - sy };
}

/** Drops zero-length legs, so a route that needs no bend is just its two ends. */
function tidy(points: Point[]): Point[] {
  return points.filter((p, i) => i === 0 || Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y) > 0.5);
}

export function bend(a: Point, b: Point, diagonalFirst = true): Point[] {
  const c = corner(a, b, diagonalFirst);
  const direct = Math.hypot(c.x - a.x, c.y - a.y) < 0.5 || Math.hypot(c.x - b.x, c.y - b.y) < 0.5;
  return direct ? tidy([a, b]) : [a, c, b];
}

/**
 * A bent route over the map. It must cross the same kind of ground as the straight leg the rules
 * charge for, so the track never wades through a river it paid no bridge for. If neither bend
 * manages that, the track stays straight.
 */
export function route(map: MapDef, a: Point, b: Point): Point[] {
  const straight = segmentCrossing(map, a, b);
  for (const diagonalFirst of [true, false]) {
    const points = bend(a, b, diagonalFirst);
    const seen = new Set<Crossing>();
    for (let i = 1; i < points.length; i++) seen.add(segmentCrossing(map, points[i - 1], points[i]));
    seen.delete("none");
    if (straight === "none" ? seen.size === 0 : seen.size === 1 && seen.has(straight)) return points;
  }
  return [a, b];
}

export interface TrackInput {
  lineId: number;
  loop: boolean;
  /** One polyline per station-to-station segment, in line order. */
  segments: Point[][];
}

interface Leg {
  a: Point;
  b: Point;
  lineId: number;
  segment: number;
  /** Unit direction, folded so that opposite directions match. */
  ux: number;
  uy: number;
  /** Signed distance of the leg from the origin along its normal. */
  offset: number;
  from: number;
  to: number;
  shift: number;
}

function makeLeg(a: Point, b: Point, lineId: number, segment: number): Leg {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  let ux = (b.x - a.x) / len;
  let uy = (b.y - a.y) / len;
  if (ux < -1e-6 || (Math.abs(ux) <= 1e-6 && uy < 0)) {
    ux = -ux;
    uy = -uy;
  }
  const s = a.x * ux + a.y * uy;
  const t = b.x * ux + b.y * uy;
  return { a, b, lineId, segment, ux, uy, offset: -uy * a.x + ux * a.y, from: Math.min(s, t), to: Math.max(s, t), shift: 0 };
}

/** Whether two legs run along the same corridor. */
function sharesCorridor(p: Leg, q: Leg, spacing: number) {
  if (Math.abs(p.ux * q.uy - p.uy * q.ux) > 0.02) return false;
  if (Math.abs(p.offset - q.offset) >= spacing) return false;
  return Math.min(p.to, q.to) - Math.max(p.from, q.from) > spacing;
}

/** Gives every leg that shares a corridor its own lane. */
function assignLanes(legs: Leg[], spacing: number) {
  const parent = legs.map((_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  for (let i = 0; i < legs.length; i++)
    for (let j = i + 1; j < legs.length; j++) if (sharesCorridor(legs[i], legs[j], spacing)) parent[root(j)] = root(i);
  const groups = new Map<number, Leg[]>();
  legs.forEach((leg, i) => {
    const group = groups.get(root(i)) ?? [];
    group.push(leg);
    groups.set(root(i), group);
  });
  for (const group of groups.values()) {
    const ids = [...new Set(group.map((l) => l.lineId))].sort((x, y) => x - y);
    if (ids.length < 2) continue;
    const centre = group.reduce((n, l) => n + l.offset, 0) / group.length;
    for (const leg of group) leg.shift = centre + (ids.indexOf(leg.lineId) - (ids.length - 1) / 2) * spacing - leg.offset;
  }
}

const moved = (p: Point, leg: Leg): Point => ({ x: p.x - leg.uy * leg.shift, y: p.y + leg.ux * leg.shift });

/** Where two shifted legs meet, or nothing if they are parallel or would meet far from the joint. */
function meet(p: Leg, q: Leg, near: Point, reach: number): Point | null {
  const cross = p.ux * q.uy - p.uy * q.ux;
  if (Math.abs(cross) < 0.02) return null;
  const a = moved(p.b, p);
  const b = moved(q.a, q);
  const t = ((b.x - a.x) * q.uy - (b.y - a.y) * q.ux) / cross;
  const hit = { x: a.x + p.ux * t, y: a.y + p.uy * t };
  return Math.hypot(hit.x - near.x, hit.y - near.y) <= reach ? hit : null;
}

/** Moves shared legs into lanes and re-joins each line. Keeps one polyline per segment. */
export function layoutTracks(lines: TrackInput[], spacing: number): Point[][][] {
  const perLine = lines.map((line) =>
    line.segments.flatMap((points, segment) => points.slice(1).map((b, i) => makeLeg(points[i], b, line.lineId, segment))),
  );
  assignLanes(perLine.flat(), spacing);
  return lines.map((line, n) => {
    const legs = perLine[n];
    const starts = legs.map((l) => moved(l.a, l));
    const ends = legs.map((l) => moved(l.b, l));
    const joints = line.loop ? legs.length : legs.length - 1;
    for (let i = 0; i < joints; i++) {
      const j = (i + 1) % legs.length;
      const hit = meet(legs[i], legs[j], legs[i].b, spacing * 4);
      if (hit) ends[i] = starts[j] = hit;
    }
    return line.segments.map((_, segment) => {
      const points: Point[] = [];
      legs.forEach((leg, i) => {
        if (leg.segment !== segment) return;
        points.push(starts[i], ends[i]);
        // A short jog closes the gap where two parallel legs sit in different lanes.
        const next = legs[(i + 1) % legs.length];
        if (i < joints && next.segment !== segment) points.push(starts[(i + 1) % legs.length]);
      });
      return tidy(points);
    });
  });
}

export function pathLength(points: Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return total;
}

/** The point and heading a fraction of the way along a polyline. */
export function pointAt(points: Point[], fraction: number): { x: number; y: number; angle: number } {
  let left = Math.max(0, Math.min(1, fraction)) * pathLength(points);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= len || i === points.length - 1) {
      const t = len ? Math.min(1, left / len) : 0;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    left -= len;
  }
  return { x: points[0]?.x ?? 0, y: points[0]?.y ?? 0, angle: 0 };
}

/** Adds a polyline with rounded bends to the current path. */
export function traceTrack(ctx: CanvasRenderingContext2D, points: Point[], radius: number) {
  if (points.length < 2) return;
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const room = Math.min(Math.hypot(b.x - a.x, b.y - a.y), Math.hypot(c.x - b.x, c.y - b.y)) / 2;
    ctx.arcTo(b.x, b.y, c.x, c.y, Math.min(radius, room));
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
}
