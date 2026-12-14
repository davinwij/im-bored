"use client";

import { MODES } from "../lib/config";
import { comboFactor } from "../lib/scoring";
import { formatScore } from "../lib/format";
import { useGame } from "../store/gameStore";
import { AnimatedNumber } from "./AnimatedNumber";

/** Score, balls left and combo. */
export function GameHUD() {
  const mode = useGame((s) => s.mode);
  const score = useGame((s) => s.score);
  const remaining = useGame((s) => s.ballsRemaining);
  const dropped = useGame((s) => s.dropped);
  const combo = useGame((s) => s.combo);
  const last = useGame((s) => s.lastLanding);
  const total = MODES[mode].balls;

  const bonus = Math.round((comboFactor(combo) - 1) * 100);

  return (
    <>
      <div className="pl-stats">
        <div className="pl-stat">
          <p className="pl-stat-label">Score</p>
          <p className="pl-stat-value">
            <AnimatedNumber value={score} ms={450} />
          </p>
        </div>

        <div className="pl-stat">
          <p className="pl-stat-label">{total === null ? "Dropped" : "Balls left"}</p>
          {total === null ? (
            <p className="pl-stat-value pl-stat-small">{dropped}</p>
          ) : (
            <>
              <p className="pl-stat-value pl-stat-small">{remaining}</p>
              <div className="pl-pips" aria-hidden="true">
                {Array.from({ length: total }, (_, i) => (
                  <span key={i} className="pl-pip" data-spent={i >= (remaining ?? 0)} />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="pl-stat pl-combo" data-active={combo > 1}>
          <p className="pl-stat-label">Combo</p>
          <p className="pl-stat-value pl-stat-small">x{combo}</p>
          <p className="pl-combo-note">{combo > 1 ? `+${bonus}% on high slots` : "Land 5x or more"}</p>
        </div>
      </div>
      <p className="pl-sr" role="status" aria-live="polite">
        {last ? `Landed in the ${last.result.multiplier}x slot for ${formatScore(last.result.points)} points.` : ""}
      </p>
    </>
  );
}
