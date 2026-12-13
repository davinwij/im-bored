"use client";

import { motion } from "framer-motion";
import { Anchor, ArrowLeft, RotateCcw, Skull } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { formatClock } from "@/game/format";
import { formatAccuracy } from "../lib/gameLogic";
import { FLEET } from "../lib/shipGenerator";
import { useSeaGame } from "../store/gameStore";
import { ShipSilhouette } from "./ShipSilhouette";

/** Long enough for the last ship to blow up. */
const DELAY_MS = 1500;

/** Bubbles and sparks floating up past the dialog. */
function Celebration() {
  // Chosen once, so a re-render doesn't reshuffle them mid-flight.
  const [bubbles] = useState(() =>
    Array.from({ length: 26 }, (_, i) => ({
      left: `${Math.random() * 100}%`,
      width: 6 + Math.random() * 18,
      animationDelay: `${Math.random() * 2.5}s`,
      animationDuration: `${3 + Math.random() * 3}s`,
      "--color": ["var(--accent)", "var(--hit)", "var(--ink)"][i % 3],
    })),
  );

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      {bubbles.map((bubble, i) => (
        <span key={i} className="bubble" style={{ ...bubble, height: bubble.width } as CSSProperties} />
      ))}
    </div>
  );
}

export function VictoryModal({ onMenu }: { onMenu: () => void }) {
  const status = useSeaGame((s) => s.status);
  const matchId = useSeaGame((s) => s.matchId);
  const outcome = useSeaGame((s) => s.outcome);
  const [shownMatch, setShownMatch] = useState<number | null>(null);

  const sunk = useSeaGame((s) => s.log.filter((e) => e.by === "player" && e.sunk).length);
  const over = status === "won" || status === "lost";
  const won = status === "won";

  useEffect(() => {
    if (!over) return;
    const timer = setTimeout(() => setShownMatch(matchId), DELAY_MS);
    return () => clearTimeout(timer);
  }, [over, matchId]);

  const open = over && shownMatch === matchId;
  const figures = outcome && [
    ["Shots fired", outcome.shots],
    ["Hits", outcome.hits],
    ["Misses", outcome.shots - outcome.hits],
    ["Accuracy", formatAccuracy(outcome.accuracy)],
  ];
  const records = [outcome?.isBestAccuracy && "Best accuracy", outcome?.isFastest && "Fastest victory"].filter(Boolean);

  return (
    <Modal
      open={open}
      onClose={() => setShownMatch(null)}
      labelledBy="sea-victory-title"
      decoration={won ? <Celebration /> : undefined}
    >
      {outcome && (
        <div className="flex flex-col items-center pt-2 text-center">
          <motion.span
            className="grid size-20 place-items-center rounded-full bg-accent text-accent-ink"
            initial={{ scale: 0, rotate: -120 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 240, damping: 15 }}
          >
            {won ? <Anchor className="size-10" strokeWidth={2.5} /> : <Skull className="size-10" strokeWidth={2.5} />}
          </motion.span>
          <h2 id="sea-victory-title" className="mt-3 font-display text-4xl font-extrabold">
            {won ? "Victory!" : "Defeat"}
          </h2>
          <p className="text-muted">
            {won ? "You destroyed the whole enemy fleet." : "The AI sank your whole fleet."}
          </p>

          <p className="mt-4 font-display text-5xl leading-none font-extrabold tabular-nums">
            {formatClock(outcome.timeMs)}
          </p>
          <p className="text-xs text-muted">Total time</p>

          <dl className="mt-4 grid w-full grid-cols-4 gap-1.5">
            {figures!.map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse rounded-2xl bg-surface-2 px-1 py-2">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="font-display text-lg font-extrabold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-sm font-semibold">
            Enemy ships destroyed: {sunk} of {FLEET.length}
          </p>
          <ul className="mt-2 flex w-full items-center justify-center gap-2">
            {won && FLEET.map((ship, i) => (
              <motion.li
                key={ship.id}
                style={{ width: `${ship.size * 5}%` }}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.45 + i * 0.1 }}
                title={ship.name}
              >
                <ShipSilhouette id={ship.id} />
              </motion.li>
            ))}
          </ul>

          {records.length > 0 && (
            <p className="mt-3 rounded-full bg-accent px-4 py-1 text-sm font-bold text-accent-ink">
              New record: {records.join(" and ").toLowerCase()}
            </p>
          )}

          <div className="mt-5 flex w-full flex-col gap-2 sm:flex-row">
            <Button variant="primary" data-autofocus className="h-11 sm:flex-1" onClick={() => useSeaGame.getState().newSetup()}>
              <RotateCcw className="size-4" />
              Play again
            </Button>
            <Button className="h-11 sm:flex-1" onClick={onMenu}>
              <ArrowLeft className="size-4" />
              Main menu
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
