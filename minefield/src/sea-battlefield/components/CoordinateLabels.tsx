import { BOARD_SIZE, COLUMN_LABELS } from "../lib/gameLogic";

const ROW_LABELS = Array.from({ length: BOARD_SIZE }, (_, i) => String(i + 1));

/** A to J along the top, or 1 to 10 down the side. Cell names already say both. */
export function CoordinateLabels({ axis }: { axis: "columns" | "rows" }) {
  return (
    <div aria-hidden="true" className={`labels labels-${axis}`}>
      {(axis === "columns" ? COLUMN_LABELS : ROW_LABELS).map((label) => (
        <span key={label}>{label}</span>
      ))}
    </div>
  );
}
