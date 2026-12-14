"use client";

import { Lock } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { BALL_LIST, BALLS } from "../lib/config";
import { isBallUnlocked } from "../lib/progress";
import { playSound } from "../hooks/useSound";
import { usePlinkoProfile } from "../store/profileStore";
import { usePlinkoSettings } from "../store/settingsStore";
import type { BallTypeId } from "../types/plinko";

export function BallPicker() {
  const selected = usePlinkoSettings((s) => s.ball);
  const setBall = usePlinkoSettings((s) => s.setBall);
  const stats = usePlinkoProfile();
  /** A locked ball the player tapped, to read how to unlock it. */
  const [peek, setPeek] = useState<BallTypeId | null>(null);
  const shown = BALLS[peek ?? selected];
  const locked = peek !== null && !isBallUnlocked(peek, stats);

  return (
    <div className="pl-section">
      <p className="pl-label" id="pl-ball-label">
        Ball
      </p>
      <div className="pl-balls" role="radiogroup" aria-labelledby="pl-ball-label">
        {BALL_LIST.map((ball) => {
          const open = isBallUnlocked(ball.id, stats);
          return (
            <button
              key={ball.id}
              type="button"
              role="radio"
              aria-checked={selected === ball.id}
              aria-label={open ? ball.name : `${ball.name}, locked`}
              className="pl-ball-pick"
              data-locked={!open}
              onClick={() => {
                playSound("click");
                if (open) {
                  setBall(ball.id);
                  setPeek(null);
                } else setPeek(ball.id);
              }}
            >
              <span className="pl-ball-swatch" style={{ "--c1": ball.colors[0], "--c2": ball.colors[1] } as CSSProperties} />
              {!open && <Lock className="pl-lock size-4" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <p className="pl-ball-note" aria-live="polite">
        <b>{shown.name}.</b> {locked ? `Locked. Unlock it: ${shown.unlock.charAt(0).toLowerCase()}${shown.unlock.slice(1)}.` : shown.effect}
      </p>
    </div>
  );
}
