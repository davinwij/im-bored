import { MAX_LEVEL, type ModifierId, type UpgradeId } from "../../types/card";
import type { Run } from "../../types/run";
import { ARCANA, ARCANA_SLOTS } from "../../data/arcana";
import { cardLabel } from "../../data/cards";
import { MAX_RELICS, RELICS } from "../../data/relics";
import { check } from "../errors";
import { MIN_DECK } from "../progression/runManager";
import { generateShop, PRICES, priceFor, rerollCost } from "./shopGenerator";

function inShop(run: Run) {
  check(run.phase === "shop" && run.shop, "The shop is closed");
  return run.shop;
}

function pay(run: Run, price: number): Run {
  check(run.coins >= price, "Not enough coins");
  return { ...run, coins: run.coins - price };
}

/** True if this shop item needs a card from your deck chosen first. */
export const needsTarget = (kind: string) => kind === "modifier" || kind === "upgrade";

/**
 * Buys one shop item. Modifiers and upgrades go on `targetId`, a card in your deck.
 * Throws a GameError, and changes nothing, if the purchase isn't allowed.
 */
export function buyItem(run: Run, key: string, targetId?: string): Run {
  const shop = inShop(run);
  const item = shop.items.find((i) => i.key === key);
  check(item, "That item isn't in this shop");
  check(!item.sold, "Already sold");
  const price = priceFor(run, item.price);
  check(run.coins >= price, "Not enough coins");

  let next: Run;
  switch (item.kind) {
    case "relic":
      check(run.relics.length < MAX_RELICS, `You can carry ${MAX_RELICS} relics. Sell one first`);
      check(!run.relics.some((r) => r.id === item.id), "You already have it");
      next = { ...run, relics: [...run.relics, { id: item.id }] };
      break;
    case "arcana":
      check(run.arcana.length < ARCANA_SLOTS, `All ${ARCANA_SLOTS} Arcana slots are full. Sell one first`);
      check(!run.arcana.some((a) => a.id === item.id), "You already have it");
      next = { ...run, arcana: [...run.arcana, { id: item.id, stacks: 0, used: false }] };
      break;
    case "card": {
      check(item.card, "That card is missing");
      const card = { ...item.card, id: `c${run.nextCardId}` };
      next = { ...run, deck: [...run.deck, card], nextCardId: run.nextCardId + 1 };
      break;
    }
    case "modifier":
    case "upgrade": {
      const target = run.deck.find((c) => c.id === targetId);
      check(target, "Choose a card from your deck first");
      let changed = target;
      if (item.kind === "modifier") changed = { ...target, modifier: item.id as ModifierId };
      else if (item.id === "polished") {
        check(target.level < MAX_LEVEL, `${cardLabel(target.rank, target.suit)} is already polished ${MAX_LEVEL} times`);
        changed = { ...target, level: target.level + 1 };
      } else changed = { ...target, upgrade: item.id as UpgradeId };
      next = { ...run, deck: run.deck.map((c) => (c.id === target.id ? changed : c)) };
      break;
    }
  }
  next = pay(next, price);
  return { ...next, shop: { ...shop, items: shop.items.map((i) => (i.key === key ? { ...i, sold: true } : i)) } };
}

/** Selling gives back half the shop price, rounded down. */
export const relicSellPrice = (id: string) => Math.floor(PRICES.relic[RELICS[id].rarity] / 2);
export const arcanaSellPrice = (id: string) => Math.floor(PRICES.arcana[ARCANA[id].rarity] / 2);

export function sellRelic(run: Run, index: number): Run {
  inShop(run);
  const relic = run.relics[index];
  check(relic, "No relic there");
  return { ...run, relics: run.relics.filter((_, i) => i !== index), coins: run.coins + relicSellPrice(relic.id) };
}

export function sellArcana(run: Run, index: number): Run {
  inShop(run);
  const arcana = run.arcana[index];
  check(arcana, "No Arcana there");
  return { ...run, arcana: run.arcana.filter((_, i) => i !== index), coins: run.coins + arcanaSellPrice(arcana.id) };
}

/** Removes a card from the deck for good. Each removal costs 1 more than the last. */
export function removeCard(run: Run, cardId: string): Run {
  inShop(run);
  check(run.deck.length > MIN_DECK, `Your deck can't go below ${MIN_DECK} cards`);
  check(run.deck.some((c) => c.id === cardId), "That card is not in your deck");
  const next = pay(run, priceFor(run, run.removeCost));
  return {
    ...next,
    deck: next.deck.filter((c) => c.id !== cardId),
    removeCost: run.removeCost + 1,
    stats: { ...next.stats, cardsRemoved: next.stats.cardsRemoved + 1 },
  };
}

/** New stock for every slot. Each reroll in the same shop costs 1 more. */
export function rerollShop(run: Run): Run {
  const shop = inShop(run);
  const next = pay(run, rerollCost(run, shop.rerolls));
  return { ...next, shop: generateShop(next, shop.rerolls + 1) };
}
