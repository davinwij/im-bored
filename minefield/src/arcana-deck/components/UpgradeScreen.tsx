"use client";

import { useMemo, useState } from "react";
import { Modal } from "@/components/Modal";
import type { Card } from "../types/card";
import { cardLabel, SUIT_INFO } from "../data/cards";
import { MODIFIERS, UPGRADES, type UpgradeOffer } from "../data/modifiers";
import { rankOrder } from "../engine/deck/deckFactory";
import { priceFor } from "../engine/shop/shopGenerator";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";
import { CardFace, describeCard } from "./PlayingCard";

const SUIT_ORDER = ["flame", "wave", "nature", "shadow"];
const sortDeck = (deck: Card[]) =>
  [...deck].sort((a, b) => SUIT_ORDER.indexOf(a.suit) - SUIT_ORDER.indexOf(b.suit) || rankOrder(b.rank) - rankOrder(a.rank));

/** The whole deck, grouped by suit. Tap a card to pick it, when picking. */
export function DeckGrid({ deck, onPick, picked }: { deck: Card[]; onPick?: (card: Card) => void; picked?: string }) {
  const sorted = useMemo(() => sortDeck(deck), [deck]);
  return (
    <div className="flex flex-col gap-3">
      {SUIT_ORDER.map((suit) => {
        const cards = sorted.filter((c) => c.suit === suit);
        if (!cards.length) return null;
        return (
          <section key={suit}>
            <h3 className="mb-1.5 text-xs font-bold" style={{ color: SUIT_INFO[cards[0].suit].color }}>
              {SUIT_INFO[cards[0].suit].name} · {cards.length}
            </h3>
            <div className="ad-deck-grid">
              {cards.map((card) =>
                onPick ? (
                  <button
                    key={card.id}
                    type="button"
                    className={`cursor-pointer rounded-lg transition-transform hover:-translate-y-1 ${picked === card.id ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""}`}
                    aria-label={describeCard(card)}
                    aria-pressed={picked === card.id}
                    title={describeCard(card)}
                    onClick={() => onPick(card)}
                  >
                    <CardFace card={card} />
                  </button>
                ) : (
                  <div key={card.id} title={describeCard(card)} aria-label={describeCard(card)}>
                    <CardFace card={card} />
                  </div>
                ),
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** The deck, to look at during a run. */
export function DeckViewer() {
  const modal = useArcanaGame((s) => s.modal);
  const setModal = useArcanaGame((s) => s.setModal);
  const run = useArcanaRun((s) => s.run);
  if (!run) return null;
  const modified = run.deck.filter((c) => c.modifier || c.upgrade || c.level || c.bonus);
  return (
    <Modal open={modal === "deck"} onClose={() => setModal(null)} labelledBy="ad-deck-title">
      <div className="-m-2 max-h-[78dvh] overflow-y-auto p-2 sm:max-w-none">
        <h2 id="ad-deck-title" className="ad-title text-xl font-bold text-accent">
          Your deck · {run.deck.length}
        </h2>
        {run.encounter && run.phase === "encounter" && <p className="mb-3 text-xs text-muted">{run.encounter.drawPile.length} still in the draw pile this encounter.</p>}
        {modified.length > 0 && (
          <ul className="mb-3 flex flex-col gap-1 text-xs text-muted">
            {modified.map((c) => (
              <li key={c.id}>{describeCard(c)}</li>
            ))}
          </ul>
        )}
        <DeckGrid deck={run.deck} />
      </div>
    </Modal>
  );
}

/**
 * Picks a card from the deck for a shop item (a modifier or upgrade) or for
 * removal, then asks to confirm the price before anything is paid.
 */
export function UpgradeScreen() {
  const picker = useArcanaGame((s) => s.picker);
  const setPicker = useArcanaGame((s) => s.setPicker);
  const run = useArcanaRun((s) => s.run);
  const buy = useArcanaRun((s) => s.buy);
  const removeCard = useArcanaRun((s) => s.removeCard);
  const [picked, setPicked] = useState<Card | null>(null);
  if (!run?.shop) return null;

  const item = picker?.purpose === "item" ? run.shop.items.find((i) => i.key === picker.key) : undefined;
  const price = picker?.purpose === "remove" ? priceFor(run, run.removeCost) : item ? priceFor(run, item.price) : 0;
  const title =
    picker?.purpose === "remove"
      ? "Remove a card"
      : item?.kind === "modifier"
        ? `Add ${MODIFIERS[item.id as keyof typeof MODIFIERS].name}`
        : item
          ? `Apply ${UPGRADES[item.id as UpgradeOffer].name}`
          : "";
  const effect =
    picker?.purpose === "remove"
      ? "The card leaves your deck for good."
      : item?.kind === "modifier"
        ? MODIFIERS[item.id as keyof typeof MODIFIERS].description
        : item
          ? UPGRADES[item.id as UpgradeOffer].description
          : "";
  const replaces =
    picked && item?.kind === "modifier" && picked.modifier
      ? `It replaces ${MODIFIERS[picked.modifier].name}.`
      : picked && item?.kind === "upgrade" && item.id !== "polished" && picked.upgrade
        ? `It replaces ${UPGRADES[picked.upgrade].name}.`
        : "";

  const close = () => {
    setPicked(null);
    setPicker(null);
  };
  const confirm = () => {
    if (!picked) return;
    const ok = picker?.purpose === "remove" ? removeCard(picked.id) : item ? buy(item.key, picked.id) : false;
    if (ok) close();
  };

  return (
    <Modal open={!!picker} onClose={close} labelledBy="ad-picker-title">
      <h2 id="ad-picker-title" className="ad-title text-xl font-bold text-accent">
        {title}
      </h2>
      <p className="text-sm text-muted">{effect}</p>
      <div className="-mx-2 mt-3 max-h-[46dvh] overflow-y-auto px-2 py-1">
        <DeckGrid deck={run.deck} picked={picked?.id} onPick={setPicked} />
      </div>
      <div className="mt-4 border-t border-line pt-3">
        <p className="min-h-10 text-sm">
          {picked ? (
            <>
              <b>{cardLabel(picked.rank, picked.suit)}</b>. {replaces}
            </>
          ) : (
            <span className="text-muted">Pick a card.</span>
          )}
        </p>
        <button type="button" className="ad-menu-button mt-2" data-primary="true" disabled={!picked || run.coins < price} onClick={confirm}>
          {picker?.purpose === "remove" ? "Remove" : "Apply"} for {price} coin{price === 1 ? "" : "s"}
        </button>
      </div>
    </Modal>
  );
}
