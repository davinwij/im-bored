"use client";

import { BookOpen, Flag, Home, Layers, Play, Settings } from "lucide-react";
import { Modal } from "@/components/Modal";
import { COMBOS } from "../data/combinations";
import { STARTING } from "../data/encounters";
import { useCollection } from "../store/collectionStore";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";

export function PauseMenu() {
  const modal = useArcanaGame((s) => s.modal);
  const setModal = useArcanaGame((s) => s.setModal);
  const setScreen = useArcanaGame((s) => s.setScreen);
  const abandon = useArcanaRun((s) => s.abandon);

  return (
    <>
      <Modal open={modal === "pause"} onClose={() => setModal(null)} labelledBy="ad-pause-title">
        <h2 id="ad-pause-title" className="ad-title text-xl font-bold text-accent">
          Paused
        </h2>
        <p className="text-sm text-muted">The run is saved after every move.</p>
        <div className="mt-4 flex flex-col gap-2">
          <button type="button" className="ad-menu-button" data-primary="true" onClick={() => setModal(null)} data-autofocus>
            <Play className="size-4" /> Resume
          </button>
          <button type="button" className="ad-menu-button" onClick={() => setModal("help")}>
            <BookOpen className="size-4" /> How to play
          </button>
          <button type="button" className="ad-menu-button" onClick={() => setModal("deck")}>
            <Layers className="size-4" /> Your deck
          </button>
          <button type="button" className="ad-menu-button" onClick={() => setModal("settings")}>
            <Settings className="size-4" /> Settings
          </button>
          <button type="button" className="ad-menu-button" onClick={() => setScreen("menu")}>
            <Home className="size-4" /> Main menu
          </button>
          <button type="button" className="ad-menu-button text-[var(--crimson)]!" onClick={() => setModal("abandon")}>
            <Flag className="size-4" /> Abandon run
          </button>
        </div>
      </Modal>
      <Modal open={modal === "abandon"} onClose={() => setModal("pause")} labelledBy="ad-abandon-run-title">
        <h2 id="ad-abandon-run-title" className="ad-title text-xl font-bold text-accent">
          Abandon this run?
        </h2>
        <p className="mt-2 text-sm text-muted">It ends now and counts as a loss.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" className="ad-menu-button" onClick={() => setModal("pause")} data-autofocus>
            Keep playing
          </button>
          <button
            type="button"
            className="ad-menu-button"
            data-primary="true"
            onClick={() => {
              abandon();
              setScreen("menu");
            }}
          >
            Abandon
          </button>
        </div>
      </Modal>
    </>
  );
}

/** The rules, short. Opens by itself before the first encounter ever. */
export function HowToPlay() {
  const modal = useArcanaGame((s) => s.modal);
  const setModal = useArcanaGame((s) => s.setModal);
  const seeTutorial = useCollection((s) => s.seeTutorial);
  const close = () => {
    seeTutorial();
    setModal(null);
  };
  return (
    <Modal open={modal === "help"} onClose={close} labelledBy="ad-help-title">
      <div className="max-h-[75dvh] overflow-y-auto pr-1">
        <h2 id="ad-help-title" className="ad-title text-xl font-bold text-accent">
          How to play
        </h2>
        <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm">
          <li>Select up to {STARTING.maxSelected} cards and play them as a combination. They score in the order you pick them.</li>
          <li>
            A hand scores <b className="text-accent">points</b> × <b className="text-[var(--crimson)]">Mult</b>. Cards in the combination add their full value, the others half.
          </li>
          <li>Reach the target before your hands run out. Discards swap cards you don&apos;t want.</li>
          <li>Spend coins in the shop on relics, Arcana and card enchantments. The last encounter of each act is a boss that changes the rules.</li>
        </ol>
        <h3 className="mt-4 text-sm font-bold text-muted">Combinations</h3>
        <table className="mt-1 w-full text-sm">
          <tbody>
            {Object.values(COMBOS)
              .slice()
              .reverse()
              .map((c) => (
                <tr key={c.id} className="border-b border-line/60">
                  <td className="py-1.5 pr-2">
                    <b className="text-ink">{c.name}</b>
                    <span className="block text-xs text-muted">{c.rule}</span>
                  </td>
                  <td className="text-right font-bold whitespace-nowrap">
                    <span className="text-accent">{c.base}</span> × <span className="text-[var(--crimson)]">{c.mult}</span>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted">Keys: 1 to 9 select cards, Enter plays, D discards, S sorts, Esc pauses.</p>
        <button type="button" className="ad-menu-button mt-4" data-primary="true" onClick={close} data-autofocus>
          Got it
        </button>
      </div>
    </Modal>
  );
}
