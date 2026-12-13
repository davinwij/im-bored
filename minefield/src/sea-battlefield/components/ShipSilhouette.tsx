import type { ReactNode } from "react";
import { FLEET } from "../lib/shipGenerator";
import type { Orientation, ShipId } from "../types/game";

/** Hulls seen from above, bow to the right, drawn 100 units to a square. */
const SHAPES: Record<ShipId, ReactNode> = {
  // A flat deck with a runway and an island tower on one side.
  carrier: (
    <>
      <path d="M18 24H432L492 40V62L452 76H18Q8 76 8 66V34Q8 24 18 24Z" />
      <path className="ship-line" d="M34 52H438" strokeDasharray="34 20" />
      <rect x="280" y="10" width="92" height="24" rx="7" />
      <rect className="ship-dark" x="300" y="16" width="34" height="12" rx="4" />
    </>
  ),
  // A heavy hull with three gun turrets.
  battleship: (
    <>
      <path d="M26 26H280Q348 28 394 50Q348 72 280 74H26Q8 74 8 56V44Q8 26 26 26Z" />
      <g className="ship-dark">
        <rect x="128" y="34" width="68" height="32" rx="9" />
        <circle cx="84" cy="50" r="15" />
        <path d="M34 41h40v6H34zM34 53h40v6H34z" />
        <circle cx="234" cy="50" r="15" />
        <path d="M244 41h40v6h-40zM244 53h40v6h-40z" />
        <circle cx="308" cy="50" r="11" />
        <path d="M314 47h36v6h-36z" />
      </g>
    </>
  ),
  // Slimmer, with a helipad at the stern and a tall bridge.
  cruiser: (
    <>
      <path d="M22 32H196Q252 36 294 50Q252 64 196 68H22Q8 68 8 56V44Q8 32 22 32Z" />
      <circle className="ship-line" cx="48" cy="50" r="12" />
      <g className="ship-dark">
        <rect x="94" y="28" width="62" height="44" rx="10" />
        <circle cx="200" cy="50" r="11" />
        <path d="M206 47h40v6h-40z" />
      </g>
      <circle cx="125" cy="50" r="9" />
    </>
  ),
  // A rounded cigar with tail fins and a conning tower.
  submarine: (
    <>
      <path d="M40 40 10 18H36L68 36ZM40 60 10 82H36L68 64Z" />
      <path d="M62 30H214Q292 30 292 50Q292 70 214 70H62Q16 62 16 50Q16 38 62 30Z" />
      <rect className="ship-dark" x="128" y="38" width="76" height="24" rx="12" />
      <circle cx="184" cy="50" r="7" />
    </>
  ),
  // A short, sharp wedge with two funnels and one gun.
  destroyer: (
    <>
      <path d="M10 30H112L194 50L112 70H10Z" />
      <g className="ship-dark">
        <circle cx="38" cy="50" r="10" />
        <circle cx="66" cy="50" r="10" />
        <circle cx="108" cy="50" r="13" />
        <path d="M114 47h42v6h-42z" />
      </g>
    </>
  ),
};

interface ShipSilhouetteProps {
  id: ShipId;
  orientation?: Orientation;
  className?: string;
}

export function ShipSilhouette({ id, orientation = "horizontal", className = "" }: ShipSilhouetteProps) {
  const length = FLEET.find((ship) => ship.id === id)!.size * 100;
  const upright = orientation === "vertical";

  return (
    <svg
      viewBox={upright ? `0 0 100 ${length}` : `0 0 ${length} 100`}
      className={`ship ${className}`}
      style={{ color: `var(--ship-${id})` }}
      aria-hidden="true"
    >
      <g transform={upright ? "translate(100 0) rotate(90)" : undefined}>{SHAPES[id]}</g>
    </svg>
  );
}
