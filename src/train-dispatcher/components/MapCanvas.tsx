"use client";

import { useEffect, useRef } from "react";
import { playSound } from "../hooks/useSound";
import { MAX_LINES } from "../engine/constants";
import {
  createLine,
  crossingsFree,
  insertStation,
  lineById,
  linesFree,
  segmentsOf,
  setLayout,
  trackCost,
} from "../engine/network";
import { DispatcherRenderer, type DragPreview } from "../render/renderer";
import { PALETTES } from "../render/palette";
import { useDispatcherGame } from "../store/gameStore";
import type { GameEvent, GameState, Point } from "../types";

interface Props {
  theme: "light" | "dark";
  reduceMotion: boolean;
}

type Gesture =
  | { kind: "new"; path: number[]; closed: boolean; down: Point; moved: boolean }
  | { kind: "extend"; lineId: number; end: "head" | "tail"; path: number[]; closed: boolean; down: Point; moved: boolean }
  | { kind: "insert"; lineId: number; segment: number; between: [number, number]; target?: number; down: Point; moved: boolean }
  | { kind: "empty"; down: Point; moved: boolean };

const MOVE_THRESHOLD = 7;

function freeColor(game: GameState) {
  for (let c = 0; c < MAX_LINES; c++) if (!game.lines.some((l) => l.color === c)) return c;
  return 0;
}

/** Crossing tokens a drawn path would use. */
function pathCost(game: GameState, path: number[]) {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += trackCost(game, path[i - 1], path[i]);
  return total;
}

function playEvents(events: GameEvent[]) {
  for (const e of events) {
    if (e.type === "deliver") playSound("deliver", e.combo);
    else if (e.type === "station") playSound("station");
    else if (e.type === "depart") playSound("depart");
    else if (e.type === "arrive") playSound("arrive");
    else if (e.type === "warning" || e.type === "critical") playSound("warning");
    else if (e.type === "gameover") playSound("gameover");
    else if (e.type === "offer") playSound("upgrade");
  }
}

/**
 * The map. Owns the renderer and the frame loop, and turns pointer drags (mouse or touch) into
 * line edits: drag from a station to draw a new line, from a line's end to extend it, or from a
 * track onto a station to insert it.
 */
export function MapCanvas({ theme, reduceMotion }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<DispatcherRenderer | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const preview = useRef<DragPreview | null>(null);
  const lastWarning = useRef({ text: "", at: 0 });

  useEffect(() => {
    const el = canvas.current;
    const box = wrap.current;
    if (!el || !box) return;
    const r = new DispatcherRenderer(el, PALETTES.light);
    renderer.current = r;

    const fit = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      const narrow = w < 640;
      // The right inset leaves room for the queue of passengers drawn beside each station.
      r.insets = narrow ? { top: 108, right: 44, bottom: 88, left: 18 } : { top: 84, right: 70, bottom: 96, left: 36 };
      r.resize(w, h, Math.min(window.devicePixelRatio || 1, 2.5));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);

    let last = performance.now();
    let frame = 0;
    const loop = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      const store = useDispatcherGame.getState();
      const events = store.advance(dt);
      if (events.length) {
        playEvents(events);
        r.onEvents(events, t / 1000);
      }
      const { game, selection } = useDispatcherGame.getState();
      r.selectedLine = selection?.kind === "line" ? selection.id : null;
      r.selectedStation = selection?.kind === "station" ? selection.id : null;
      if (game) r.draw(game, t / 1000, dt, preview.current);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.current = null;
    };
  }, []);

  useEffect(() => {
    if (renderer.current) renderer.current.palette = PALETTES[theme];
  }, [theme]);
  useEffect(() => {
    if (renderer.current) renderer.current.reduceMotion = reduceMotion;
  }, [reduceMotion]);

  const warn = (text: string) => {
    const now = performance.now();
    if (lastWarning.current.text === text && now - lastWarning.current.at < 1500) return;
    lastWarning.current = { text, at: now };
    useDispatcherGame.getState().notify(text, "warn");
  };

  const point = (e: React.PointerEvent): Point => {
    const rect = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const slop = (e: React.PointerEvent) => (e.pointerType === "touch" ? 12 : 2);

  /** Tries to add a station to the end of the path being drawn. */
  const extendPath = (game: GameState, g: Extract<Gesture, { kind: "new" | "extend" }>, s: number) => {
    const path = g.path;
    const last = path[path.length - 1];
    if (s === last) return;
    // Dragging back over the previous station undoes the last step.
    if (path.length >= 2 && s === path[path.length - 2]) {
      path.pop();
      g.closed = false;
      return;
    }
    if (g.closed) return;
    const line = g.kind === "extend" ? lineById(game, g.lineId) : undefined;
    const onLine = line?.stations ?? [];
    const loopStart = g.kind === "new" ? path[0] : line ? (g.end === "tail" ? line.stations[0] : line.stations[line.stations.length - 1]) : -1;
    const total = g.kind === "new" ? path.length : onLine.length + path.length - 1;
    const closing = s === loopStart && total >= 3;
    if (!closing && (path.includes(s) || onLine.includes(s))) return;
    if (g.kind === "new" && path.length === 1 && linesFree(game) <= 0) {
      warn("No free lines. Drag a line's end to extend it, or wait for an upgrade.");
      return;
    }
    const cost = trackCost(game, last, s);
    if (cost === Infinity) return warn("Tracks cannot cross a restricted zone.");
    if (cost > 0 && pathCost(game, path) + cost > crossingsFree(game)) return warn("Not enough bridge or tunnel tokens.");
    if (closing) g.closed = true;
    else path.push(s);
    playSound("click");
  };

  const updatePreview = (game: GameState, cursor: Point, hover?: number) => {
    const g = gesture.current;
    if (!g || g.kind === "empty" || !g.moved) {
      preview.current = null;
      return;
    }
    if (g.kind === "insert") {
      const line = lineById(game, g.lineId);
      const blocked =
        g.target !== undefined && trackCost(game, g.between[0], g.target) + trackCost(game, g.target, g.between[1]) === Infinity;
      preview.current = { color: line?.color ?? 0, path: [], cursor, hover: g.target, between: g.between, invalid: blocked };
      return;
    }
    const line = g.kind === "extend" ? lineById(game, g.lineId) : undefined;
    const path = g.closed ? [...g.path, g.kind === "new" ? g.path[0] : line ? (g.end === "tail" ? line.stations[0] : line.stations[line.stations.length - 1]) : g.path[0]] : g.path;
    preview.current = { color: line ? line.color : freeColor(game), path, cursor, hover };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { game, ending } = useDispatcherGame.getState();
    const r = renderer.current;
    if (!game || !r || ending || (e.pointerType === "mouse" && e.button !== 0)) return;
    try {
      canvas.current?.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic or already-ended pointers cannot be captured; the drag still works without it.
    }
    const p = point(e);
    const hit = r.hitTest(game, p, slop(e));
    if (hit?.kind === "handle" && hit.lineId !== undefined && hit.end) {
      const line = lineById(game, hit.lineId)!;
      const endId = hit.end === "tail" ? line.stations[line.stations.length - 1] : line.stations[0];
      gesture.current = { kind: "extend", lineId: line.id, end: hit.end, path: [endId], closed: false, down: p, moved: false };
    } else if (hit?.kind === "station" && hit.stationId !== undefined) {
      gesture.current = { kind: "new", path: [hit.stationId], closed: false, down: p, moved: false };
    } else if (hit?.kind === "segment" && hit.lineId !== undefined && hit.segment !== undefined) {
      const line = lineById(game, hit.lineId)!;
      const [a, b] = segmentsOf(line.stations, line.loop)[hit.segment];
      gesture.current = { kind: "insert", lineId: line.id, segment: hit.segment, between: [a, b], down: p, moved: false };
    } else {
      gesture.current = { kind: "empty", down: p, moved: false };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gesture.current;
    const { game } = useDispatcherGame.getState();
    const r = renderer.current;
    if (!g || !game || !r) return;
    const p = point(e);
    if (!g.moved && Math.hypot(p.x - g.down.x, p.y - g.down.y) > MOVE_THRESHOLD) g.moved = true;
    if (!g.moved) return;
    const hover = r.stationAt(game, p, slop(e));
    if ((g.kind === "new" || g.kind === "extend") && hover !== undefined) extendPath(game, g, hover);
    if (g.kind === "insert") {
      const line = lineById(game, g.lineId);
      g.target = hover !== undefined && line && !line.stations.includes(hover) ? hover : undefined;
    }
    updatePreview(game, p, hover);
  };

  const finish = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gesture.current;
    gesture.current = null;
    preview.current = null;
    const store = useDispatcherGame.getState();
    const game = store.game;
    if (!g || !game) return;
    if (e.type === "pointercancel") return;
    if (g.kind === "new") {
      if (g.path.length >= 2) {
        const res = store.edit((s) => createLine(s, g.closed ? [...g.path, g.path[0]] : g.path));
        if (res.ok) playSound("connect");
      } else if (!g.moved) store.select({ kind: "station", id: g.path[0] });
    } else if (g.kind === "extend") {
      const line = lineById(game, g.lineId);
      if (!line) return;
      const added = g.path.slice(1);
      if (added.length || g.closed) {
        const stations = g.end === "tail" ? [...line.stations, ...added] : [...added.reverse(), ...line.stations];
        const res = store.edit((s) => setLayout(s, line.id, stations, g.closed));
        if (res.ok) playSound("connect");
      } else if (!g.moved) store.select({ kind: "line", id: g.lineId });
    } else if (g.kind === "insert") {
      if (g.target !== undefined) {
        const target = g.target;
        const res = store.edit((s) => insertStation(s, g.lineId, g.segment, target));
        if (res.ok) playSound("edit");
      } else if (!g.moved) store.select({ kind: "line", id: g.lineId });
    } else if (!g.moved) store.select(null);
  };

  return (
    <div ref={wrap} className="td-canvas-wrap">
      <canvas
        ref={canvas}
        className="td-canvas"
        aria-label="Railway map. Drag from station to station to draw a line."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  );
}
