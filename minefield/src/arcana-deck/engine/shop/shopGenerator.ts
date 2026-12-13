import { MODIFIER_IDS, RANKS, SUITS, UPGRADE_IDS, type ModifierId } from "../../types/card";
import type { Rarity } from "../../types/relic";
import type { Run, ShopItem, ShopState } from "../../types/run";
import { ARCANA } from "../../data/arcana";
import { MODIFIERS, type UpgradeOffer } from "../../data/modifiers";
import { RELICS } from "../../data/relics";
import { makeCard } from "../deck/deckFactory";
import { rngFor } from "../random";
import { availableRelics, weightedPicks } from "../progression/rewardGenerator";

/** Prices in coins. Change them here to rebalance the shop. */
export const PRICES = {
  relic: { common: 5, uncommon: 7, rare: 9, epic: 12, legendary: 16 } satisfies Record<Rarity, number>,
  arcana: { common: 5, uncommon: 6, rare: 8, epic: 10, legendary: 12 } satisfies Record<Rarity, number>,
  modifier: { common: 3, uncommon: 4, rare: 6, epic: 7, legendary: 8 } satisfies Record<Rarity, number>,
  upgrade: { polished: 3, foil: 5, golden: 4, holographic: 5, corrupted: 4, ancient: 4 } satisfies Record<UpgradeOffer, number>,
  card: 3,
  /** Each modifier or upgrade on a card for sale adds this. */
  cardExtra: 2,
  reroll: 2,
};

export const SHOP_LAYOUT = { relics: 2, arcana: 1, cards: 2, modifiers: 1, upgrades: 1 };

const UPGRADE_OFFERS: UpgradeOffer[] = ["polished", "polished", ...UPGRADE_IDS];

/** What it costs this run, after the Merchant's Scale. Never below 1. */
export function priceFor(run: Pick<Run, "relics">, base: number): number {
  const discount = run.relics.some((r) => r.id === "merchant-scale") ? RELICS["merchant-scale"].config.discount : 0;
  return Math.max(1, base - discount);
}

export const rerollCost = (run: Pick<Run, "relics">, rerolls: number) => priceFor(run, PRICES.reroll + rerolls);

/** The shop after an encounter. The seed, encounter and reroll count fix its stock. */
export function generateShop(run: Run, rerolls: number): ShopState {
  const rng = rngFor(run.seed, "shop", run.encounterIndex, rerolls);
  const act = Math.floor(run.encounterIndex / 4) + 1;
  const items: ShopItem[] = [];
  const add = (item: Omit<ShopItem, "key" | "sold">) => items.push({ ...item, key: `${run.encounterIndex}-${rerolls}-${items.length}`, sold: false });

  for (const id of weightedPicks(availableRelics(run), (id) => RELICS[id].rarity, act, SHOP_LAYOUT.relics, rng)) {
    add({ kind: "relic", id, price: PRICES.relic[RELICS[id].rarity] });
  }

  const ownedArcana = new Set(run.arcana.map((a) => a.id));
  const arcanaPool = run.pool.arcana.filter((id) => !ownedArcana.has(id) && ARCANA[id]);
  for (const id of weightedPicks(arcanaPool, (id) => ARCANA[id].rarity, act, SHOP_LAYOUT.arcana, rng)) {
    add({ kind: "arcana", id, price: PRICES.arcana[ARCANA[id].rarity] });
  }

  for (let i = 0; i < SHOP_LAYOUT.cards; i++) {
    // The card's id is only a placeholder until it is bought.
    const card = makeCard(0, rng.pick(RANKS), rng.pick(SUITS));
    card.id = `shop-${items.length}`;
    let price = PRICES.card;
    if (rng.chance(0.5)) {
      card.modifier = weightedPicks(MODIFIER_IDS, (id) => MODIFIERS[id as ModifierId].rarity, act, 1, rng)[0] as ModifierId;
      price += PRICES.cardExtra;
    }
    if (rng.chance(0.3)) {
      const upgrade = rng.pick(UPGRADE_OFFERS);
      if (upgrade === "polished") card.level = 1;
      else card.upgrade = upgrade;
      price += PRICES.cardExtra;
    }
    add({ kind: "card", id: `${card.rank}-${card.suit}`, card, price });
  }

  for (const id of weightedPicks(MODIFIER_IDS, (id) => MODIFIERS[id as ModifierId].rarity, act, SHOP_LAYOUT.modifiers, rng)) {
    add({ kind: "modifier", id, price: PRICES.modifier[MODIFIERS[id as ModifierId].rarity] });
  }
  for (let i = 0; i < SHOP_LAYOUT.upgrades; i++) {
    const id = rng.pick(UPGRADE_OFFERS);
    add({ kind: "upgrade", id, price: PRICES.upgrade[id] });
  }
  return { items, rerolls };
}
