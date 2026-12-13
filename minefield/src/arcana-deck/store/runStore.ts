import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ARCANA_RUN_KEY } from "../../lib/storageKeys";
import type { Run } from "../types/run";
import { GameError } from "../engine/errors";
import * as manager from "../engine/progression/runManager";
import * as shop from "../engine/shop/purchaseManager";
import { playSound } from "../hooks/useSound";
import { today } from "../lib/format";
import { unlockedContent, useCollection } from "./collectionStore";
import { useArcanaGame } from "./gameStore";

interface RunState {
  run: Run | null;
  newRun: (mode: "standard" | "endless" | "daily") => void;
  play: () => void;
  discard: () => void;
  invoke: (slot: number) => void;
  sort: (mode: manager.SortMode) => void;
  reorder: (ids: string[]) => void;
  continueClear: () => void;
  chooseReward: (relicId: string | null) => void;
  buy: (key: string, targetId?: string) => boolean;
  sellRelic: (index: number) => void;
  sellArcana: (index: number) => void;
  removeCard: (cardId: string) => boolean;
  reroll: () => void;
  leaveShop: () => void;
  continueEndless: () => void;
  /** Gives up the current run. It counts as a loss. */
  abandon: () => void;
}

const finished = (run: Run) => run.phase === "victory" || run.phase === "defeat";

/** Reports what changed: notices, achievements, and finished runs. */
function afterChange(run: Run): Run {
  const game = useArcanaGame.getState();
  for (const notice of run.notices) game.toast(notice);
  for (const name of useCollection.getState().checkAchievements(run)) game.toast(`Achievement: ${name}`, "good");
  if (finished(run)) useCollection.getState().recordRunEnd(run);
  return manager.clearNotices(run);
}

export const useArcanaRun = create<RunState>()(
  persist(
    (set, get) => {
      /** Runs an engine action. Refused actions change nothing and show why. */
      const apply = (action: (run: Run) => Run): boolean => {
        const run = get().run;
        if (!run) return false;
        try {
          set({ run: afterChange(action(run)) });
          return true;
        } catch (error) {
          if (!(error instanceof GameError)) throw error;
          useArcanaGame.getState().toast(error.message, "error");
          playSound("error");
          return false;
        }
      };

      return {
        run: null,
        newRun: (mode) => {
          const previous = get().run;
          if (previous && !finished(previous)) useCollection.getState().recordRunEnd(previous);
          const unlocked = unlockedContent(useCollection.getState().achievements);
          const run = manager.createRun({ mode, unlocked, ...(mode === "daily" ? { date: today() } : {}) });
          useArcanaGame.setState({ selected: [], stage: null, picker: null, modal: null });
          set({ run });
          playSound("shuffle");
        },
        play: () => {
          const run = get().run;
          const game = useArcanaGame.getState();
          if (!run?.encounter || game.stage) return;
          const ids = game.selected;
          try {
            const { run: next, result } = manager.playHand(run, ids);
            const cards = manager.cardsByIds(run, ids);
            const before = new Set(run.encounter.hand);
            game.startStage({
              result,
              cards,
              scoreBefore: run.encounter.score,
              coinsBefore: run.coins,
              drawn: next.encounter ? next.encounter.hand.filter((id) => !before.has(id)) : [],
            });
            useCollection.getState().recordPlay(result, cards);
            set({ run: afterChange(next) });
            playSound("play");
          } catch (error) {
            if (!(error instanceof GameError)) throw error;
            game.toast(error.message, "error");
            playSound("error");
          }
        },
        discard: () => {
          const game = useArcanaGame.getState();
          if (game.stage) return;
          if (apply((run) => manager.discardCards(run, game.selected))) {
            game.clearSelection();
            playSound("discard");
          }
        },
        invoke: (slot) => {
          const game = useArcanaGame.getState();
          if (game.stage) return;
          if (apply((run) => manager.invokeArcana(run, slot, game.selected))) {
            game.clearSelection();
            playSound("relic");
          }
        },
        sort: (mode) => apply((run) => manager.sortHand(run, mode)),
        reorder: (ids) => apply((run) => manager.reorderHand(run, ids)),
        continueClear: () => apply(manager.continueAfterClear),
        chooseReward: (relicId) => {
          if (apply((run) => manager.chooseReward(run, relicId))) playSound(relicId ? "relic" : "coin");
        },
        buy: (key, targetId) => {
          const ok = apply((run) => shop.buyItem(run, key, targetId));
          if (ok) playSound("coin");
          return ok;
        },
        sellRelic: (index) => apply((run) => shop.sellRelic(run, index)) && playSound("coin"),
        sellArcana: (index) => apply((run) => shop.sellArcana(run, index)) && playSound("coin"),
        removeCard: (cardId) => {
          const ok = apply((run) => shop.removeCard(run, cardId));
          if (ok) playSound("discard");
          return ok;
        },
        reroll: () => apply(shop.rerollShop) && playSound("shuffle"),
        leaveShop: () => apply(manager.leaveShop) && playSound("shuffle"),
        continueEndless: () => apply(manager.continueEndless),
        abandon: () => {
          const run = get().run;
          if (run && !finished(run)) useCollection.getState().recordRunEnd(run);
          useArcanaGame.setState({ selected: [], stage: null, picker: null });
          set({ run: null });
        },
      };
    },
    {
      name: ARCANA_RUN_KEY,
      skipHydration: true,
      partialize: (state) => ({ run: state.run }),
      // A saved run from another version, or edited by hand, is dropped.
      merge: (saved, current) => {
        const run = (saved as { run?: Run } | undefined)?.run;
        const valid = run && run.version === 1 && Array.isArray(run.deck) && typeof run.seed === "string" && typeof run.phase === "string";
        return { ...current, run: valid ? run : null };
      },
    },
  ),
);

/** True if a saved run can be continued. */
export const canContinue = (run: Run | null): run is Run => !!run && !finished(run);
