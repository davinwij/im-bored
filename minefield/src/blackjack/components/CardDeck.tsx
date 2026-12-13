"use client";

import { useBjGame } from "../store/gameStore";

/** The shoe in the corner of the table, where every card comes from. */
export function CardDeck() {
  const left = useBjGame((s) => s.shoe.cards.length);
  const size = useBjGame((s) => s.shoe.size);

  return (
    <div className="bj-shoe" title={size ? `${left} of ${size} cards left in the shoe` : "A fresh shoe"} aria-hidden="true">
      <span style={{ translate: "3px 3px" }} />
      <span style={{ translate: "1.5px 1.5px" }} />
      <span />
    </div>
  );
}
