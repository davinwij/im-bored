import type { Meld, TileId } from "../types/mahjong";
import { MahjongTile, type TileSize } from "./MahjongTile";

/** Exposed sets and bonus tiles. A hidden concealed kong shows four backs. */
export function Melds({ melds, flowers, size = "xs" }: { melds: Meld[]; flowers: TileId[]; size?: TileSize }) {
  if (melds.length === 0 && flowers.length === 0) return null;
  return (
    <div className="mj-melds">
      {melds.map((meld, i) => (
        <span key={i} className="mj-meld" aria-label={`${meld.concealed ? "Concealed " : ""}${meld.type}`}>
          {meld.tiles.length
            ? meld.tiles.map((t) => <MahjongTile key={t} tile={t} size={size} />)
            : [0, 1, 2, 3].map((n) => <MahjongTile key={n} size={size} />)}
        </span>
      ))}
      {flowers.length > 0 && (
        <span className="mj-meld mj-flowers" aria-label="Bonus tiles">
          {flowers.map((t) => (
            <MahjongTile key={t} tile={t} size={size} />
          ))}
        </span>
      )}
    </div>
  );
}
