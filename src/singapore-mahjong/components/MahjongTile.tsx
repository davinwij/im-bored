import { kindOf, rankOf, suitOf, tileName } from "../data/tiles";
import type { Kind, TileId } from "../types/mahjong";

const NUMERALS = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
const HONORS = ["東", "南", "西", "北", "中", "發", ""];
const HONOR_INDEX = ["E", "S", "W", "N", "R", "G", "Wh"];
const BONUS = ["春", "夏", "秋", "冬", "梅", "蘭", "菊", "竹", "猫", "鼠", "雞", "蚣"];

const RED = "#b3261e";
const GREEN = "#14693c";
const BLUE = "#1d4f91";
const INK = "#232323";

/** Where the pips of each rank sit, in a 40 × 54 tile. */
const PIPS: [number, number][][] = [
  [[20, 30]],
  [[20, 19], [20, 41]],
  [[11, 17], [20, 30], [29, 43]],
  [[12, 19], [28, 19], [12, 41], [28, 41]],
  [[12, 18], [28, 18], [20, 30], [12, 42], [28, 42]],
  [[12, 17], [28, 17], [12, 30], [28, 30], [12, 43], [28, 43]],
  [[10, 15], [20, 19], [30, 23], [13, 34], [27, 34], [13, 45], [27, 45]],
  [[13, 15], [27, 15], [13, 25], [27, 25], [13, 35], [27, 35], [13, 45], [27, 45]],
  [[10, 17], [20, 17], [30, 17], [10, 30], [20, 30], [30, 30], [10, 43], [20, 43], [30, 43]],
];
const PIP_SIZE = [11, 7.5, 5.6, 6.4, 5.4, 5.2, 4.4, 4.2, 4.4];

function Index({ text, color }: { text: string; color: string }) {
  return (
    <text x="3.5" y="10" fontSize="8.5" fontWeight="700" fill={color}>
      {text}
    </text>
  );
}

function Face({ kind }: { kind: Kind }) {
  const rank = kind < 27 ? rankOf(kind) : 0;
  if (suitOf(kind) === 0)
    return (
      <>
        <Index text={String(rank)} color={INK} />
        <text x="21" y="27" textAnchor="middle" fontSize="20" fontWeight="700" fill={BLUE}>
          {NUMERALS[rank - 1]}
        </text>
        <text x="21" y="49" textAnchor="middle" fontSize="19" fontWeight="700" fill={RED}>
          萬
        </text>
      </>
    );
  if (suitOf(kind) === 1) {
    const r = PIP_SIZE[rank - 1];
    return (
      <>
        <Index text={String(rank)} color={BLUE} />
        {PIPS[rank - 1].map(([x, y], i) => {
          const color = rank === 1 ? RED : i % 2 ? GREEN : BLUE;
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={r * 0.42} />
              <circle cx={x} cy={y} r={r * 0.3} fill={color} />
            </g>
          );
        })}
      </>
    );
  }
  if (suitOf(kind) === 2) {
    const height = rank === 1 ? 30 : rank <= 3 ? 16 : rank <= 6 ? 11 : 9;
    const width = rank === 1 ? 9 : 5;
    return (
      <>
        <Index text={String(rank)} color={GREEN} />
        {PIPS[rank - 1].map(([x, y], i) => (
          <g key={i} fill={rank === 1 || (rank % 2 === 1 && i === Math.floor(rank / 2)) ? RED : GREEN}>
            <rect x={x - width / 2} y={y - height / 2} width={width} height={height} rx={width / 2} />
            <rect x={x - width / 2 - 1} y={y - 1} width={width + 2} height="2" rx="1" />
          </g>
        ))}
      </>
    );
  }
  if (kind < 34) {
    const i = kind - 27;
    const color = i === 4 ? RED : i === 5 ? GREEN : i === 6 ? BLUE : INK;
    return (
      <>
        <Index text={HONOR_INDEX[i]} color={color} />
        {i === 6 ? (
          <g fill="none" stroke={BLUE}>
            <rect x="8" y="14" width="24" height="32" rx="3" strokeWidth="3" />
            <rect x="13" y="19" width="14" height="22" rx="2" strokeWidth="1.2" />
          </g>
        ) : (
          <text x="21" y="41" textAnchor="middle" fontSize="27" fontWeight="700" fill={color}>
            {HONORS[i]}
          </text>
        )}
      </>
    );
  }
  const i = kind - 34;
  const color = i < 4 ? RED : i < 8 ? BLUE : GREEN;
  return (
    <>
      <Index text={i < 8 ? String((i % 4) + 1) : "★"} color={color} />
      <text x="21" y="40" textAnchor="middle" fontSize="24" fontWeight="700" fill={color}>
        {BONUS[i]}
      </text>
    </>
  );
}

export type TileSize = "lg" | "md" | "sm" | "xs";

interface Props {
  /** Leave out for a face-down tile. */
  tile?: TileId;
  size?: TileSize;
  selected?: boolean;
  /** A gold ring: the last discard or a suggestion. */
  marked?: boolean;
  onClick?: () => void;
}

export function MahjongTile({ tile, size = "md", selected, marked, onClick }: Props) {
  const Tag = onClick ? "button" : "span";
  const name = tile === undefined ? "Face-down tile" : tileName(tile);
  return (
    <Tag
      {...(onClick ? { type: "button" as const, onClick, "aria-pressed": selected } : { role: "img" })}
      aria-label={name}
      title={tile === undefined ? undefined : name}
      className="mj-tile"
      data-size={size}
      data-back={tile === undefined || undefined}
      data-selected={selected || undefined}
      data-marked={marked || undefined}
    >
      {tile !== undefined && (
        <svg viewBox="0 0 40 54" aria-hidden="true">
          <Face kind={kindOf(tile)} />
        </svg>
      )}
    </Tag>
  );
}
