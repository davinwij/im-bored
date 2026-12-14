import { DEFAULT_RULESET } from "../data/ruleset";
import { createRound } from "../engine/rules/rulesEngine";
import type { RoundState, Ruleset, Seat, TileId } from "../types/mahjong";

const SUITS: Record<string, number> = { m: 0, p: 9, s: 18 };
const HONORS = "ESWNRGB"; // B = White (blank)

/** Kinds from text like "123m 55p EEE". Flowers are written f1-f8. */
export function kinds(text: string): number[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((group) => {
      if (/^f\d$/.test(group)) return [33 + Number(group[1])];
      const suit = group.at(-1)!;
      if (suit in SUITS) return [...group.slice(0, -1)].map((r) => SUITS[suit] + Number(r) - 1);
      return [...group].map((c) => 27 + HONORS.indexOf(c));
    });
}

/** Distinct tile ids for the text, skipping copies already `used`. */
export function tiles(text: string, used = new Set<number>()): TileId[] {
  return kinds(text).map((kind) => {
    if (kind >= 34) {
      used.add(kind + 102);
      return kind + 102;
    }
    for (let copy = 0; copy < 4; copy++) {
      const id = kind * 4 + copy;
      if (!used.has(id)) {
        used.add(id);
        return id;
      }
    }
    throw new Error(`Too many copies of kind ${kind}`);
  });
}

export interface Setup {
  /** Starting hands by seat, as text. The dealer's has 14 tiles. Missing ones are filled. */
  hands?: Partial<Record<Seat, string>>;
  /** Next tiles from the front of the wall. */
  front?: string;
  /** Next replacement tiles, in the order they will be taken. */
  back?: string;
  dealer?: Seat;
  ruleset?: Partial<Ruleset>;
}

/** Deals a round with a stacked wall. */
export function stacked({ hands = {}, front = "", back = "", dealer = 0, ruleset }: Setup): RoundState {
  const used = new Set<number>();
  const given = ([0, 1, 2, 3] as Seat[]).map((s) => (hands[s] ? tiles(hands[s]!, used) : null));
  const next = tiles(front, used);
  const last = tiles(back, used);
  const rest = Array.from({ length: 136 }, (_, i) => i).filter((i) => !used.has(i));
  // Filler is spread out so random hands do not form easy melds.
  rest.sort((a, b) => ((a * 37) % 136) - ((b * 37) % 136));
  const flowers = Array.from({ length: 8 }, (_, i) => 136 + i).filter((i) => !used.has(i));

  const order = [0, 1, 2, 3].map((i) => (dealer + i) % 4);
  const dealt: number[] = [];
  const hand = order.map((s) => given[s] ?? rest.splice(0, s === dealer ? 14 : 13));
  for (let n = 0; n < 13; n++) for (let i = 0; i < 4; i++) dealt.push(hand[i][n]);
  dealt.push(hand[0][13]);

  // Spare flowers go in the middle, out of reach of both ends.
  const wall = [...dealt, ...next, ...rest.slice(0, 30), ...flowers, ...rest.slice(30), ...last.reverse()];
  return createRound({ ruleset: { ...DEFAULT_RULESET, ...ruleset }, seed: 1, dealer, roundWind: 0, wall });
}
