import type { PlayerView } from "../types/mahjong";

const SIDES = ["top", "right", "bottom", "left"] as const;

/** The four sides of the wall, two tiles to a stack. Draws open it clockwise from the top left,
    replacements eat it from the other end. */
export function Wall({ view }: { view: PlayerView }) {
  const total = view.ruleset.animals ? 148 : 144;
  const front = total - view.wallTiles - view.drawnBack;
  const end = front + view.wallTiles;
  const dead = end - view.ruleset.deadWall;
  // 72 stacks split 18 a side; with animals, 74 split 19, 18, 19, 18.
  const sizes = total === 148 ? [19, 18, 19, 18] : [18, 18, 18, 18];
  let tile = 0;
  return (
    <div className="mj-wall" aria-hidden="true">
      {SIDES.map((side, i) => (
        <div key={side} className="mj-wall-side" data-side={side}>
          {Array.from({ length: sizes[i] }, () => {
            const pair = [tile++, tile++];
            const left = pair.filter((t) => t >= front && t < end);
            return (
              <i key={pair[0]} data-tiles={left.length} data-dead={left.some((t) => t >= dead) || undefined} />
            );
          })}
        </div>
      ))}
    </div>
  );
}
