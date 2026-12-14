import { shapeSvgPath } from "../render/shapes";
import type { Shape } from "../types";

interface Props {
  shape: Shape;
  size?: number;
  filled?: boolean;
  className?: string;
  title?: string;
}

/** A station shape as an inline SVG. */
export function ShapeIcon({ shape, size = 16, filled = false, className = "", title }: Props) {
  return (
    <svg
      viewBox="-10 -10 20 20"
      width={size}
      height={size}
      className={`td-shape ${className}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path
        d={shapeSvgPath(shape, 6.4)}
        fill={filled ? "currentColor" : "var(--td-map)"}
        stroke="currentColor"
        strokeWidth={filled ? 0 : 2.2}
        strokeLinejoin="round"
      />
    </svg>
  );
}
