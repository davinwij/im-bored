/**
 * Draws a game state on a canvas. It only reads the state; nothing here changes the simulation.
 * All points are projected through the camera, so shapes and text stay upright when the map turns.
 */
import { CAPACITY_TIERS, LINE_COLORS, OVERFLOW_SECONDS, WEEK_SECONDS } from "../engine/constants";
import { clamp } from "../engine/geometry";
import { capacityOf, segmentsOf, stationById } from "../engine/network";
import { crowdLevel } from "../engine/sim";
import { openArea, segmentCrossing, type Crossing } from "../engine/terrain";
import type { GameEvent, GameState, Line, Point, Rect, Station, Train } from "../types";
import { Camera, type Insets } from "./camera";
import type { Palette } from "./palette";
import { traceShape } from "./shapes";
import { bend, layoutTracks, pathLength, pointAt, route, traceTrack } from "./tracks";

/** What the player is drawing right now. */
export interface DragPreview {
  color: number;
  /** Stations already in the path, in order. */
  path: number[];
  /** Pointer in screen pixels. */
  cursor: Point;
  /** Station under the pointer, if any. */
  hover?: number;
  /** For inserting into a track: the two stations around the gap. */
  between?: [number, number];
  invalid?: boolean;
}

export interface Hit {
  kind: "station" | "handle" | "segment";
  stationId?: number;
  lineId?: number;
  end?: "head" | "tail";
  segment?: number;
}

interface Effect {
  kind: "ring" | "text" | "pulse";
  stationId: number;
  start: number;
  color: string;
  text?: string;
}

/** A line's laid-out track in screen space. */
interface Track {
  line: Line;
  segments: { a: number; b: number; points: Point[]; crossing: Crossing }[];
}

const ease = (t: number) => 1 - (1 - t) ** 3;
const easeBack = (t: number) => {
  const c = 1.7;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

export class DispatcherRenderer {
  readonly camera = new Camera();
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private cssW = 1;
  private cssH = 1;
  private seenStations = new Map<number, number>();
  private seenLines = new Map<number, number>();
  private effects: Effect[] = [];
  palette: Palette;
  reduceMotion = false;
  insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  selectedLine: number | null = null;
  selectedStation: number | null = null;
  /** Screen-space sizes, recomputed each frame from the zoom. */
  private R = 12;
  private lineWidth = 6;
  private tracks: Track[] = [];
  private now = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    palette: Palette,
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.palette = palette;
  }

  resize(width: number, height: number, dpr: number) {
    this.cssW = width;
    this.cssH = height;
    this.dpr = dpr;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
  }

  /** Remembers what happened so it can be animated. */
  onEvents(events: GameEvent[], now: number) {
    for (const e of events) {
      if (e.type === "deliver") {
        this.effects.push({ kind: "ring", stationId: e.stationId, start: now, color: this.palette.good });
        this.effects.push({ kind: "text", stationId: e.stationId, start: now, color: this.palette.ink, text: `+${e.points}` });
      } else if (e.type === "board" || e.type === "alight") {
        this.effects.push({ kind: "pulse", stationId: e.stationId, start: now, color: this.palette.ink });
      }
    }
    if (this.effects.length > 120) this.effects.splice(0, this.effects.length - 120);
  }

  /** The world rectangle the camera should show. */
  private target(game: GameState): Rect {
    const area = openArea(game.map, game.time);
    let x0 = area.x;
    let y0 = area.y;
    let x1 = area.x + area.w;
    let y1 = area.y + area.h;
    for (const s of game.stations) {
      x0 = Math.min(x0, s.x);
      y0 = Math.min(y0, s.y);
      x1 = Math.max(x1, s.x);
      y1 = Math.max(y1, s.y);
    }
    const pad = 46;
    return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
  }

  /** The track between two stations before lanes are applied, running from a to b. */
  private routeBetween(game: GameState, a: Station, b: Station): Point[] {
    // Always routed from the older station, so every line on this pair bends the same way.
    const points = a.id < b.id ? route(game.map, a, b) : route(game.map, b, a).reverse();
    return points.map((p) => this.camera.toScreen(p));
  }

  private buildTracks(game: GameState): Track[] {
    const inputs = game.lines.map((line) => {
      const pairs = segmentsOf(line.stations, line.loop).flatMap(([a, b]) => {
        const sa = stationById(game, a);
        const sb = stationById(game, b);
        return sa && sb ? [{ a, b, sa, sb }] : [];
      });
      return { line, pairs };
    });
    const laid = layoutTracks(
      inputs.map(({ line, pairs }) => ({
        lineId: line.id,
        loop: line.loop,
        segments: pairs.map((p) => this.routeBetween(game, p.sa, p.sb)),
      })),
      this.lineWidth * 1.15,
    );
    return inputs.map(({ line, pairs }, i) => ({
      line,
      segments: pairs.map((p, k) => ({ a: p.a, b: p.b, points: laid[i][k], crossing: segmentCrossing(game.map, p.sa, p.sb) })),
    }));
  }

  /** Screen positions of the line ends' grab handles. */
  handles(game: GameState, tracks = this.buildTracks(game)): { lineId: number; end: "head" | "tail"; at: Point; from: Point }[] {
    const out: { lineId: number; end: "head" | "tail"; at: Point; from: Point }[] = [];
    for (const { line, segments } of tracks) {
      if (line.loop || !segments.length) continue;
      const path = segments.flatMap((s) => s.points);
      for (const end of ["head", "tail"] as const) {
        const points = end === "head" ? path : [...path].reverse();
        const from = points[0];
        const next = points.find((p) => Math.hypot(p.x - from.x, p.y - from.y) > 1);
        if (!next) continue;
        const len = Math.hypot(from.x - next.x, from.y - next.y);
        const reach = this.R + 16;
        out.push({
          lineId: line.id,
          end,
          from,
          at: { x: from.x + ((from.x - next.x) / len) * reach, y: from.y + ((from.y - next.y) / len) * reach },
        });
      }
    }
    return out;
  }

  /** What is under a screen point: grab handles first, then stations, then tracks. */
  hitTest(game: GameState, p: Point, slop: number): Hit | null {
    const tracks = this.buildTracks(game);
    const handles = this.handles(game, tracks);
    let best: Hit | null = null;
    let bestD = Infinity;
    for (const h of handles) {
      const d = Math.hypot(h.at.x - p.x, h.at.y - p.y);
      if (d < 16 + slop && d < bestD) {
        bestD = d;
        best = { kind: "handle", lineId: h.lineId, end: h.end };
      }
    }
    if (best) return best;
    const station = this.stationAt(game, p, slop);
    if (station !== undefined) return { kind: "station", stationId: station };
    for (const { line, segments } of tracks) {
      segments.forEach(({ points }, i) => {
        for (let k = 1; k < points.length; k++) {
          const d = distToSegment(p, points[k - 1], points[k]);
          if (d < 10 + slop && d < bestD) {
            bestD = d;
            best = { kind: "segment", lineId: line.id, segment: i };
          }
        }
      });
    }
    return best;
  }

  stationAt(game: GameState, p: Point, slop: number): number | undefined {
    let best: number | undefined;
    let bestD = Math.max(this.R + 10, 22) + slop;
    for (const s of game.stations) {
      const sp = this.camera.toScreen(s);
      const d = Math.hypot(sp.x - p.x, sp.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = s.id;
      }
    }
    return best;
  }

  draw(game: GameState, now: number, dt: number, drag: DragPreview | null) {
    const { ctx, palette: pal } = this;
    this.now = now;
    const blend = this.reduceMotion ? 1 : 1 - Math.exp(-dt * 2.5);
    this.camera.update(this.target(game), this.cssW, this.cssH, this.insets, blend);
    const cam = this.camera;
    this.R = clamp(cam.scale * 12.5, 8, 15);
    this.lineWidth = clamp(this.R * 0.62, 5, 9);
    for (const s of game.stations) if (!this.seenStations.has(s.id)) this.seenStations.set(s.id, now);
    for (const l of game.lines) if (!this.seenLines.has(l.id)) this.seenLines.set(l.id, now);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, this.cssW, this.cssH);
    this.drawTerrain(game);
    this.tracks = this.buildTracks(game);
    this.drawLines(game, now);
    if (drag) this.drawDrag(game, drag);
    this.drawHandles(game);
    // A train standing at a station tucks under its symbol; moving trains ride over everything.
    // Queues and countdowns stay on top so they are never hidden.
    this.drawTrains(game, "dwelling");
    this.drawStations(game, now);
    this.drawTrains(game, "moving");
    this.drawQueues(game);
    this.drawEffects(game, now);
  }

  private poly(points: Point[]) {
    const { ctx } = this;
    ctx.beginPath();
    points.forEach((p, i) => {
      const s = this.camera.toScreen(p);
      if (i) ctx.lineTo(s.x, s.y);
      else ctx.moveTo(s.x, s.y);
    });
    ctx.closePath();
  }

  private rectPoints(r: Rect): Point[] {
    return [
      { x: r.x, y: r.y },
      { x: r.x + r.w, y: r.y },
      { x: r.x + r.w, y: r.y + r.h },
      { x: r.x, y: r.y + r.h },
    ];
  }

  /** Diagonal hatching inside the current path. */
  private hatch(color: string, gap: number, width: number) {
    const { ctx } = this;
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let x = -this.cssH; x < this.cssW; x += gap) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x + this.cssH, this.cssH);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawTerrain(game: GameState) {
    const { ctx, palette: pal, camera: cam } = this;
    const { map } = game;
    // The whole map, then a veil over the part the city has not reached yet.
    this.poly(this.rectPoints({ x: 0, y: 0, w: map.width, h: map.height }));
    ctx.fillStyle = pal.map;
    ctx.fill();

    for (const d of map.districts) {
      const c = cam.toScreen(d);
      ctx.beginPath();
      ctx.arc(c.x, c.y, d.r * cam.scale, 0, Math.PI * 2);
      ctx.fillStyle = pal.district;
      ctx.fill();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = pal.muted;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = pal.muted;
      ctx.font = `600 ${clamp(cam.scale * 13, 9, 12)}px var(--font-figtree), system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(d.label.toUpperCase(), c.x, c.y - d.r * cam.scale + 14);
      ctx.globalAlpha = 1;
    }

    for (const lake of map.water) {
      this.poly(lake);
      ctx.fillStyle = pal.water;
      ctx.fill();
      ctx.strokeStyle = pal.waterEdge;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    for (const river of map.rivers) {
      ctx.beginPath();
      river.points.forEach((p, i) => {
        const s = cam.toScreen(p);
        if (i) ctx.lineTo(s.x, s.y);
        else ctx.moveTo(s.x, s.y);
      });
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = pal.waterEdge;
      ctx.lineWidth = river.width * cam.scale + 3;
      ctx.stroke();
      ctx.strokeStyle = pal.water;
      ctx.lineWidth = river.width * cam.scale;
      ctx.stroke();
    }
    for (const ridge of map.mountains) {
      this.poly(ridge);
      ctx.fillStyle = pal.mountain;
      ctx.fill();
      this.hatch(pal.mountainLine, 7, 1.2);
    }
    for (const zone of map.restricted) {
      this.poly(zone);
      ctx.fillStyle = pal.restricted;
      ctx.fill();
      this.hatch(pal.restrictedLine, 9, 2);
      this.poly(zone);
      ctx.strokeStyle = pal.restrictedLine;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    const open = openArea(map, game.time);
    if (open.w < map.width - 81 || open.h < map.height - 81) {
      ctx.beginPath();
      for (const r of [{ x: 0, y: 0, w: map.width, h: map.height }, open]) {
        this.rectPoints(r).forEach((p, i) => {
          const s = cam.toScreen(p);
          if (i) ctx.lineTo(s.x, s.y);
          else ctx.moveTo(s.x, s.y);
        });
        ctx.closePath();
      }
      ctx.fillStyle = pal.closed;
      ctx.fill("evenodd");
    }
  }

  private drawLines(game: GameState, now: number) {
    const { ctx, palette: pal } = this;
    const lw = this.lineWidth;
    const radius = lw * 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const { line, segments } of this.tracks) {
      const color = LINE_COLORS[line.color];
      const total = segments.reduce((n, s) => n + pathLength(s.points), 0);
      const age = now - (this.seenLines.get(line.id) ?? now);
      let budget = this.reduceMotion ? Infinity : ease(clamp(age / 0.45, 0, 1)) * total;
      if (line.id === this.selectedLine) {
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = lw * 2.6;
        ctx.beginPath();
        traceTrack(ctx, segments.flatMap((s) => s.points), radius);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // Neighbouring segments on the same ground are stroked as one path, so bends stay round.
      for (let i = 0; i < segments.length && budget > 0; ) {
        const { crossing } = segments[i];
        const run: Point[] = [];
        for (; i < segments.length && segments[i].crossing === crossing; i++) run.push(...segments[i].points);
        const length = pathLength(run);
        const points = budget >= length ? run : cutPath(run, budget);
        budget -= length;
        ctx.beginPath();
        traceTrack(ctx, points, radius);
        if (crossing === "bridge") {
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = lw + 4;
          ctx.lineCap = "butt";
          ctx.stroke();
          ctx.lineCap = "round";
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        if (crossing === "tunnel") ctx.setLineDash([lw * 1.4, lw * 0.9]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  private drawHandles(game: GameState) {
    const { ctx } = this;
    const lw = this.lineWidth;
    for (const h of this.handles(game, this.tracks)) {
      const line = game.lines.find((l) => l.id === h.lineId);
      if (!line) continue;
      const age = this.now - (this.seenLines.get(line.id) ?? 0);
      if (!this.reduceMotion && age < 0.45) continue;
      const color = LINE_COLORS[line.color];
      const dx = h.at.x - h.from.x;
      const dy = h.at.y - h.from.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 8;
      const ny = (dx / len) * 8;
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(h.from.x, h.from.y);
      ctx.lineTo(h.at.x, h.at.y);
      ctx.moveTo(h.at.x - nx, h.at.y - ny);
      ctx.lineTo(h.at.x + nx, h.at.y + ny);
      ctx.stroke();
    }
  }

  private drawDrag(game: GameState, drag: DragPreview) {
    const { ctx, palette: pal } = this;
    const color = LINE_COLORS[drag.color] ?? pal.muted;
    const lw = this.lineWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const pts = drag.path.map((id) => stationById(game, id)).filter((s): s is Station => !!s).map((s) => this.camera.toScreen(s));
    if (drag.between) {
      const [a, b] = drag.between.map((id) => stationById(game, id));
      if (a && b) {
        const pa = this.camera.toScreen(a);
        const pb = this.camera.toScreen(b);
        const mid = drag.hover !== undefined ? this.camera.toScreen(stationById(game, drag.hover)!) : drag.cursor;
        ctx.strokeStyle = drag.invalid ? pal.danger : color;
        ctx.lineWidth = lw;
        ctx.globalAlpha = 0.75;
        ctx.setLineDash(drag.hover !== undefined ? [] : [lw * 1.2, lw]);
        ctx.beginPath();
        traceTrack(ctx, [...bend(pa, mid), ...bend(mid, pb).slice(1)], lw * 2.4);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      return;
    }
    if (pts.length > 1) {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      const stations = drag.path.map((id) => stationById(game, id)).filter((s): s is Station => !!s);
      traceTrack(ctx, stations.slice(1).flatMap((s, i) => this.routeBetween(game, stations[i], s)), lw * 2.4);
      ctx.stroke();
    }
    const last = pts[pts.length - 1];
    if (last) {
      ctx.strokeStyle = drag.invalid ? pal.danger : color;
      ctx.lineWidth = lw;
      ctx.globalAlpha = 0.7;
      ctx.setLineDash([lw * 1.2, lw]);
      ctx.beginPath();
      traceTrack(ctx, bend(last, drag.cursor), lw * 2.4);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    if (drag.hover !== undefined) {
      const s = stationById(game, drag.hover);
      if (s) {
        const p = this.camera.toScreen(s);
        ctx.beginPath();
        ctx.arc(p.x, p.y, this.R + 7, 0, Math.PI * 2);
        ctx.strokeStyle = drag.invalid ? pal.danger : color;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }

  /** Where to draw a train: on its line's laid-out track rather than the straight rule-book leg. */
  private trainPose(game: GameState, train: Train): { x: number; y: number; angle: number } {
    const { line, segments } = this.tracks.find((t) => t.line.id === train.lineId)!;
    if (train.state === "dwelling") {
      // Face the way it came in, or the way it is about to leave at the end of a line.
      const i = line.stations.indexOf(train.fromId);
      const other = line.stations[i - train.dir] ?? line.stations[i + train.dir];
      const seg = segments.find((s) => (s.a === train.fromId && s.b === other) || (s.b === train.fromId && s.a === other));
      if (seg) return pointAt(seg.a === train.fromId ? seg.points : [...seg.points].reverse(), 0);
    } else {
      const seg = segments.find((s) => (s.a === train.fromId && s.b === train.toId) || (s.b === train.fromId && s.a === train.toId));
      const from = stationById(game, train.fromId);
      const to = stationById(game, train.toId);
      if (seg && from && to) {
        const whole = Math.hypot(to.x - from.x, to.y - from.y) || 1;
        const left = Math.hypot(to.x - train.x, to.y - train.y);
        return pointAt(seg.a === train.fromId ? seg.points : [...seg.points].reverse(), 1 - left / whole);
      }
    }
    // Heading somewhere off the line's track, which happens right after the line was edited.
    return { ...this.camera.toScreen(train), angle: this.camera.angle(train.angle) };
  }

  private drawTrains(game: GameState, state: "dwelling" | "moving") {
    const { ctx, palette: pal } = this;
    const R = this.R;
    for (const train of game.trains) {
      if (train.state !== state) continue;
      const line = game.lines.find((l) => l.id === train.lineId);
      if (!line) continue;
      const color = LINE_COLORS[line.color];
      const p = this.trainPose(game, train);
      const cap = capacityOf(train);
      const cols = Math.ceil(cap / 2);
      const cell = R * 0.62;
      const length = Math.max(R * 2.5, cols * cell + R * 0.55);
      const width = R * 1.5;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.beginPath();
      ctx.roundRect(-length / 2, -width / 2, length, width, R * 0.35);
      ctx.fillStyle = color;
      ctx.fill();
      if (train.tier > 0) {
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = train.tier === CAPACITY_TIERS.length - 1 ? 2.2 : 1.4;
        ctx.stroke();
      }
      // Seats: riders show their destination shape, empty seats a faint dot.
      const startX = -((cols - 1) * cell) / 2;
      for (let i = 0; i < cap; i++) {
        const cx = startX + Math.floor(i / 2) * cell;
        const cy = (i % 2 ? 1 : -1) * cell * 0.5;
        const rider = train.riders[i];
        ctx.beginPath();
        if (rider) {
          traceShape(ctx, rider.dest, cx, cy, cell * 0.34);
          ctx.fillStyle = "#fff";
          ctx.fill();
        } else {
          ctx.arc(cx, cy, cell * 0.12, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255,255,255,0.45)";
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  private drawStations(game: GameState, now: number) {
    const { ctx, palette: pal, camera: cam } = this;
    const R = this.R;
    const pulse = this.reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now * 6);
    for (const s of game.stations) {
      const p = cam.toScreen(s);
      const age = now - (this.seenStations.get(s.id) ?? now);
      const grow = this.reduceMotion ? 1 : age < 0.5 ? Math.max(0.01, easeBack(age / 0.5)) : 1;
      const r = R * grow;
      const level = crowdLevel(s.waiting.length);
      if (level === 1) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2);
        ctx.fillStyle = pal.warn;
        ctx.globalAlpha = 0.35;
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (level >= 2) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 7 + pulse * 4, 0, Math.PI * 2);
        ctx.fillStyle = pal.danger;
        ctx.globalAlpha = 0.25 + 0.3 * pulse;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (s.id === this.selectedStation) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 13, 0, Math.PI * 2);
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (s.remote) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 4, 0, Math.PI * 2);
        ctx.strokeStyle = pal.muted;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      traceShape(ctx, s.shape, p.x, p.y, r);
      ctx.fillStyle = pal.map;
      ctx.fill();
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = Math.max(2.2, r * 0.27);
      ctx.lineJoin = "round";
      ctx.stroke();
    }
  }

  /** Waiting passengers and overflow countdowns, drawn above trains. */
  private drawQueues(game: GameState) {
    const { ctx, palette: pal, camera: cam } = this;
    const R = this.R;
    for (const s of game.stations) {
      const p = cam.toScreen(s);
      const r = R;
      if (s.overflow > 0) {
        const frac = clamp(s.overflow / OVERFLOW_SECONDS, 0, 1);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 9, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.strokeStyle = pal.danger;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      // Waiting passengers, in rows of six beside the station.
      const pr = clamp(R * 0.3, 2.6, 4.4);
      const gap = pr * 2.6;
      const shown = Math.min(s.waiting.length, 18);
      for (let i = 0; i < shown; i++) {
        const x = p.x + R * 1.55 + (i % 6) * gap;
        const y = p.y - R * 0.55 + Math.floor(i / 6) * gap;
        ctx.beginPath();
        traceShape(ctx, s.waiting[i].dest, x, y, pr);
        ctx.fillStyle = pal.ink;
        ctx.fill();
      }
      if (s.waiting.length > shown) {
        ctx.fillStyle = pal.ink;
        ctx.font = `700 ${Math.round(pr * 2.6)}px system-ui, sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText(`+${s.waiting.length - shown}`, p.x + R * 1.55, p.y - R * 0.55 + 3 * gap + pr);
      }
    }
  }

  private drawEffects(game: GameState, now: number) {
    const { ctx, camera: cam } = this;
    if (this.reduceMotion) {
      this.effects = this.effects.filter((e) => e.kind === "text" && now - e.start < 0.8);
    }
    this.effects = this.effects.filter((e) => now - e.start < 1);
    for (const e of this.effects) {
      const s = game.stations.find((st) => st.id === e.stationId);
      if (!s) continue;
      const p = cam.toScreen(s);
      const t = (now - e.start) / (e.kind === "pulse" ? 0.35 : 1);
      if (t > 1) continue;
      if (e.kind === "ring") {
        ctx.beginPath();
        ctx.arc(p.x, p.y, this.R + 4 + ease(t) * 18, 0, Math.PI * 2);
        ctx.strokeStyle = e.color;
        ctx.globalAlpha = 1 - t;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (e.kind === "pulse") {
        ctx.beginPath();
        ctx.arc(p.x, p.y, this.R + 2 + t * 6, 0, Math.PI * 2);
        ctx.strokeStyle = e.color;
        ctx.globalAlpha = 0.35 * (1 - t);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (e.text) {
        ctx.font = `800 13px var(--font-oxanium), system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = e.color;
        ctx.globalAlpha = 1 - t * t;
        ctx.fillText(e.text, p.x, p.y - this.R - 10 - (this.reduceMotion ? 0 : ease(t) * 18));
        ctx.globalAlpha = 1;
      }
    }
  }

  /** Fraction of the current week that has passed, for the HUD clock. */
  static weekFraction(game: GameState) {
    return (game.time % WEEK_SECONDS) / WEEK_SECONDS;
  }
}

/** The first `length` pixels of a polyline, for the draw-in animation. */
function cutPath(points: Point[], length: number): Point[] {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const step = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    if (step > length) return [...out, pointAt([points[i - 1], points[i]], length / step)];
    out.push(points[i]);
    length -= step;
  }
  return out;
}

function distToSegment(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len2, 0, 1) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
