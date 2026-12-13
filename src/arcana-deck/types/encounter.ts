import type { Suit } from "./card";
import type { EncounterRules, PlayResult } from "./scoring";

export type EncounterKind = "normal" | "boss";

/** Everything fixed about an encounter before it starts. */
export interface EncounterSpec {
  index: number;
  act: number;
  /** 0, 1 and 2 are normal encounters, 3 the boss. */
  slot: number;
  kind: EncounterKind;
  target: number;
  bosses: string[];
  omen?: string;
  /** The suit The Judge allows, when The Judge is here. */
  judgeSuit?: Suit;
}

export interface EncounterState extends EncounterSpec {
  rules: EncounterRules;
  score: number;
  handsLeft: number;
  discardsLeft: number;
  handSize: number;
  handsPlayed: number;
  drawPile: string[];
  hand: string[];
  /** When each card in hand was drawn, for sorting by draw order. */
  drawn: Record<string, number>;
  drawCount: number;
  lastPlay?: PlayResult;
  /** The Phoenix Feather burned to keep this encounter going. */
  revived: boolean;
}
