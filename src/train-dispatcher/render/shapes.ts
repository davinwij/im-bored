/** Station shapes as outlines, shared by the canvas and the SVG icons. */
import type { Shape } from "../types";

/** Points of a regular polygon (or star) around 0,0, first point straight up. */
function ring(count: number, r: number, inner?: number): [number, number][] {
  const out: [number, number][] = [];
  const n = inner ? count * 2 : count;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const rr = inner && i % 2 ? inner : r;
    out.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return out;
}

/** Outline for a shape of nominal radius r, sized so all shapes look about equally big. Null means circle. */
export function shapePoints(shape: Shape, r: number): [number, number][] | null {
  switch (shape) {
    case "circle":
      return null;
    case "triangle": {
      const pts = ring(3, r * 1.3);
      return pts.map(([x, y]) => [x, y + r * 0.18]);
    }
    case "square":
      return [
        [-r * 0.9, -r * 0.9],
        [r * 0.9, -r * 0.9],
        [r * 0.9, r * 0.9],
        [-r * 0.9, r * 0.9],
      ];
    case "diamond":
      return [
        [0, -r * 1.25],
        [r * 0.95, 0],
        [0, r * 1.25],
        [-r * 0.95, 0],
      ];
    case "star":
      return ring(5, r * 1.32, r * 0.6);
    case "pentagon":
      return ring(5, r * 1.08);
    case "hexagon":
      return ring(6, r * 1.04);
  }
}

/** Adds a shape's path to a canvas context, centred on cx, cy. */
export function traceShape(ctx: CanvasRenderingContext2D, shape: Shape, cx: number, cy: number, r: number) {
  const pts = shapePoints(shape, r);
  if (!pts) {
    ctx.moveTo(cx + r, cy);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    return;
  }
  ctx.moveTo(cx + pts[0][0], cy + pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(cx + pts[i][0], cy + pts[i][1]);
  ctx.closePath();
}

/** An SVG path for a shape centred on 0,0. */
export function shapeSvgPath(shape: Shape, r: number): string {
  const pts = shapePoints(shape, r);
  if (!pts) return `M${r} 0A${r} ${r} 0 1 1 ${-r} 0A${r} ${r} 0 1 1 ${r} 0Z`;
  return `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`;
}

export const SHAPE_NAMES: Record<Shape, string> = {
  circle: "Circle",
  triangle: "Triangle",
  square: "Square",
  diamond: "Diamond",
  star: "Star",
  pentagon: "Pentagon",
  hexagon: "Hexagon",
};
