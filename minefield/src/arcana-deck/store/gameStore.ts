import { create } from "zustand";
import type { Card } from "../types/card";
import type { PlayResult } from "../types/scoring";

/** A played hand being scored on screen. The run itself has already moved on. */
export interface Stage {
  result: PlayResult;
  /** The played cards as they were, in play order. */
  cards: Card[];
  scoreBefore: number;
  coinsBefore: number;
  /** Cards drawn after the play. They stay hidden until the scoring ends. */
  drawn: string[];
}

export interface Toast {
  id: number;
  text: string;
  tone: "info" | "error" | "good";
}

export type Screen = "menu" | "game" | "collection" | "stats";
export type Modal = null | "settings" | "pause" | "help" | "deck" | "abandon" | "new-run";

/** A deck picker for shop items that go on a card, and for removing a card. */
export type Picker = null | { purpose: "item"; key: string } | { purpose: "remove" };

interface GameState {
  screen: Screen;
  modal: Modal;
  picker: Picker;
  /** Selected hand cards, in the order they will be played. */
  selected: string[];
  stage: Stage | null;
  /** The scoring event on screen: -1 is the combination banner. */
  step: number;
  toasts: Toast[];
  /** "runId:encounter" of the last encounter intro dismissed. */
  introSeen: string;

  setScreen: (screen: Screen) => void;
  setModal: (modal: Modal) => void;
  setPicker: (picker: Picker) => void;
  toggle: (id: string, max: number) => boolean;
  clearSelection: () => void;
  startStage: (stage: Stage) => void;
  setStep: (step: number) => void;
  endStage: () => void;
  toast: (text: string, tone?: Toast["tone"]) => void;
  dismiss: (id: number) => void;
  seeIntro: (key: string) => void;
}

let toastId = 0;

export const useArcanaGame = create<GameState>()((set, get) => ({
  screen: "menu",
  modal: null,
  picker: null,
  selected: [],
  stage: null,
  step: -1,
  toasts: [],
  introSeen: "",

  setScreen: (screen) => set({ screen, modal: null, picker: null }),
  setModal: (modal) => set({ modal }),
  setPicker: (picker) => set({ picker }),
  toggle: (id, max) => {
    const { selected, stage } = get();
    if (stage) return false;
    if (selected.includes(id)) {
      set({ selected: selected.filter((s) => s !== id) });
      return true;
    }
    if (selected.length >= max) return false;
    set({ selected: [...selected, id] });
    return true;
  },
  clearSelection: () => set({ selected: [] }),
  startStage: (stage) => set({ stage, step: -1, selected: [] }),
  setStep: (step) => set({ step }),
  endStage: () => set({ stage: null, step: -1 }),
  toast: (text, tone = "info") => {
    const id = ++toastId;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
    setTimeout(() => get().dismiss(id), tone === "error" ? 2600 : 3400);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  seeIntro: (key) => set({ introSeen: key }),
}));
