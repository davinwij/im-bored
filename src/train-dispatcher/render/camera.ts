/**
 * Maps world coordinates to the screen. The view follows the open part of the city, and on a tall
 * narrow screen a wide map is turned a quarter turn so it fills the phone.
 */
import type { Point, Rect } from "../types";

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export class Camera {
  view: Rect = { x: 0, y: 0, w: 1, h: 1 };
  rotated = false;
  scale = 1;
  width = 1;
  height = 1;
  /** Screen centre of the usable area. */
  private sx = 0;
  private sy = 0;
  private initialised = false;

  /** Moves toward `target`. `blend` 1 jumps straight there. */
  update(target: Rect, width: number, height: number, insets: Insets, blend: number) {
    this.width = width;
    this.height = height;
    if (!this.initialised) {
      this.view = { ...target };
      this.initialised = true;
    } else {
      const v = this.view;
      v.x += (target.x - v.x) * blend;
      v.y += (target.y - v.y) * blend;
      v.w += (target.w - v.w) * blend;
      v.h += (target.h - v.h) * blend;
    }
    const usableW = Math.max(50, width - insets.left - insets.right);
    const usableH = Math.max(50, height - insets.top - insets.bottom);
    this.rotated = usableH > usableW * 1.15 && this.view.w > this.view.h;
    this.scale = this.rotated
      ? Math.min(usableW / this.view.h, usableH / this.view.w)
      : Math.min(usableW / this.view.w, usableH / this.view.h);
    this.sx = insets.left + usableW / 2;
    this.sy = insets.top + usableH / 2;
  }

  toScreen(p: Point): Point {
    const cx = this.view.x + this.view.w / 2;
    const cy = this.view.y + this.view.h / 2;
    const dx = (p.x - cx) * this.scale;
    const dy = (p.y - cy) * this.scale;
    return this.rotated ? { x: this.sx - dy, y: this.sy + dx } : { x: this.sx + dx, y: this.sy + dy };
  }

  toWorld(s: Point): Point {
    const cx = this.view.x + this.view.w / 2;
    const cy = this.view.y + this.view.h / 2;
    const dx = (s.x - this.sx) / this.scale;
    const dy = (s.y - this.sy) / this.scale;
    return this.rotated ? { x: cx + dy, y: cy - dx } : { x: cx + dx, y: cy + dy };
  }

  /** Screen angle of a world direction. */
  angle(worldAngle: number): number {
    return this.rotated ? worldAngle + Math.PI / 2 : worldAngle;
  }
}
