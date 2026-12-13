import type { EncounterRules } from "../types/scoring";

export interface BossDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  /** Acts it can appear in. The final boss pool is Act 3. */
  acts: number[];
  /** Changes to scoring. */
  rules?: Partial<EncounterRules>;
  /** Changes to the encounter itself. */
  encounter?: { hands?: number; noDiscards?: boolean; target?: number };
  /** The Judge allows one suit, picked when the encounter starts. */
  picksSuit?: boolean;
}

const b = (def: BossDef) => def;

export const BOSSES: Record<string, BossDef> = Object.fromEntries(
  [
    b({ id: "collector", name: "The Collector", icon: "library", acts: [1, 2], description: "Play at least four cards in every hand.", rules: { minCards: 4 } }),
    b({ id: "tyrant", name: "The Tyrant", icon: "crown", acts: [1, 2], description: "No discards.", encounter: { noDiscards: true } }),
    b({ id: "hourglass", name: "The Hourglass", icon: "hourglass", acts: [1, 2], description: "Two fewer hands.", encounter: { hands: -2 } }),
    b({ id: "miser", name: "The Miser", icon: "piggy-bank", acts: [1, 2], description: "Cards, relics and Arcana give no coins.", rules: { noCoins: true } }),
    b({ id: "silence", name: "The Silence", icon: "volume-x", acts: [2, 3], description: "Card modifiers and upgrades do nothing.", rules: { silence: true } }),
    b({ id: "void", name: "The Void", icon: "circle", acts: [3], description: "Combination Mult is halved.", rules: { comboMult: 0.5 } }),
    b({ id: "mirror", name: "The Mirror", icon: "repeat", acts: [3], description: "Every card scores twice, but the target is 50% higher.", rules: { retriggerAll: 1 }, encounter: { target: 1.5 } }),
    b({ id: "judge", name: "The Judge", icon: "scale", acts: [2, 3], description: "Only cards of one suit score.", picksSuit: true }),
  ].map((def) => [def.id, def]),
);
