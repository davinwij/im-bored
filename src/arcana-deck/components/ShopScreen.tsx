"use client";

import { motion } from "framer-motion";
import { ArrowRight, Home, RefreshCw, Scissors } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import type { ShopItem } from "../types/run";
import type { ModifierId } from "../types/card";
import { ARCANA, ARCANA_SLOTS } from "../data/arcana";
import { MODIFIERS, UPGRADES, type UpgradeOffer } from "../data/modifiers";
import { MAX_RELICS, RELICS } from "../data/relics";
import { encounterSpec } from "../engine/progression/encounterGenerator";
import { arcanaSellPrice, needsTarget, relicSellPrice } from "../engine/shop/purchaseManager";
import { priceFor, rerollCost } from "../engine/shop/shopGenerator";
import { formatScore } from "../lib/format";
import { useArcanaGame } from "../store/gameStore";
import { useArcanaRun } from "../store/runStore";
import { ArcanaCard } from "./ArcanaBar";
import { encounterRuleLines, encounterTitle } from "./EncounterPanel";
import { Coin } from "./GameTable";
import { Icon, MODIFIER_ICONS } from "./icons";
import { CardFace, describeCard } from "./PlayingCard";
import { RelicChip } from "./RelicBar";

/** Name, kind and description of a shop item, for its tile and its sheet. */
function itemInfo(item: ShopItem) {
  switch (item.kind) {
    case "relic":
      return { name: RELICS[item.id].name, kind: `${RELICS[item.id].rarity} relic`, text: RELICS[item.id].description };
    case "arcana": {
      const def = ARCANA[item.id];
      return { name: def.name, kind: `${def.rarity} Arcana`, text: `${def.condition}: ${def.description}` };
    }
    case "card":
      return { name: "A new card", kind: "Card", text: `${describeCard(item.card!)}. Joins your deck.` };
    case "modifier":
      return { name: MODIFIERS[item.id as ModifierId].name, kind: "Modifier for one card", text: MODIFIERS[item.id as ModifierId].description };
    case "upgrade":
      return { name: UPGRADES[item.id as UpgradeOffer].name, kind: "Upgrade for one card", text: UPGRADES[item.id as UpgradeOffer].description };
  }
}

function ItemArt({ item }: { item: ShopItem }) {
  if (item.kind === "relic") {
    return (
      <span className="ad-relic h-14! w-14!" data-rarity={RELICS[item.id].rarity}>
        <Icon name={RELICS[item.id].icon} className="size-7!" />
      </span>
    );
  }
  if (item.kind === "arcana") {
    const def = ARCANA[item.id];
    return (
      <span className="ad-arcana pointer-events-none" data-rarity={def.rarity} style={{ ["--arcana-w" as string]: "3.6rem" }}>
        <span className="ad-numeral">{def.numeral}</span>
        <Icon name={def.icon} />
        <span className="ad-arcana-name">{def.name.replace(/^The /, "")}</span>
      </span>
    );
  }
  if (item.kind === "card") return <span style={{ ["--card-w" as string]: "3.8rem" }}><CardFace card={item.card!} /></span>;
  const ModIcon = item.kind === "modifier" ? MODIFIER_ICONS[item.id as ModifierId] : null;
  return (
    <span className="grid h-14 w-14 place-items-center rounded-2xl border border-line" style={{ background: item.kind === "modifier" ? "var(--purple)" : "linear-gradient(135deg, #e2c27d, #8a6524)" }}>
      {ModIcon ? <ModIcon className="size-7 text-ink" /> : <span className="ad-title text-2xl font-bold text-accent-ink">{UPGRADES[item.id as UpgradeOffer].name[0]}</span>}
    </span>
  );
}

/** The shop after every encounter. Tap an item to read it and confirm the purchase. */
export function ShopScreen() {
  const run = useArcanaRun((s) => s.run);
  const buy = useArcanaRun((s) => s.buy);
  const reroll = useArcanaRun((s) => s.reroll);
  const leave = useArcanaRun((s) => s.leaveShop);
  const sellRelic = useArcanaRun((s) => s.sellRelic);
  const sellArcana = useArcanaRun((s) => s.sellArcana);
  const setPicker = useArcanaGame((s) => s.setPicker);
  const setScreen = useArcanaGame((s) => s.setScreen);
  const [open, setOpen] = useState<ShopItem | null>(null);
  if (!run?.shop) return null;

  const next = encounterSpec(run.seed, run.encounterIndex + 1, run.daily?.omen);
  const nextRules = encounterRuleLines(next);
  const sections: { title: string; kinds: ShopItem["kind"][] }[] = [
    { title: "Relics", kinds: ["relic"] },
    { title: "Arcana", kinds: ["arcana"] },
    { title: "Cards and enchantments", kinds: ["card", "modifier", "upgrade"] },
  ];
  const info = open ? itemInfo(open) : null;
  const openPrice = open ? priceFor(run, open.price) : 0;

  const renderSection = (section: (typeof sections)[number], cols: string) => {
    const items = run.shop!.items.filter((i) => section.kinds.includes(i.kind));
    if (!items.length) return null;
    return (
      <section key={section.title}>
        <h2 className="mb-2 text-sm font-bold text-muted">{section.title}</h2>
        <div className={`grid gap-2.5 ${cols}`}>
          {items.map((item) => (
            <button key={item.key} type="button" className="ad-tile" data-sold={item.sold} onClick={() => setOpen(item)} aria-label={`${itemInfo(item).name}, ${priceFor(run, item.price)} coins${item.sold ? ", sold" : ""}`}>
              <ItemArt item={item} />
              <span className="text-sm font-bold leading-tight">{itemInfo(item).name}</span>
              <span className="text-[0.7rem] text-muted first-letter:uppercase">{itemInfo(item).kind}</span>
              <span className="ad-price">{item.sold ? "Sold" : priceFor(run, item.price)}</span>
            </button>
          ))}
        </div>
      </section>
    );
  };

  const purchase = () => {
    if (!open) return;
    if (needsTarget(open.kind)) {
      setPicker({ purpose: "item", key: open.key });
      setOpen(null);
    } else if (buy(open.key)) setOpen(null);
  };

  return (
    <motion.main className="ad-screen" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
      <header className="flex items-center justify-between gap-3">
        <Button iconOnly aria-label="Main menu" title="Main menu (the run is saved)" onClick={() => setScreen("menu")}>
          <Home className="size-5" />
        </Button>
        <div className="mr-auto">
          <h1 className="ad-title text-3xl font-bold text-accent">Shop</h1>
          <p className="text-sm text-muted">Spend coins on your deck. They also carry over.</p>
        </div>
        <Coin value={run.coins} />
      </header>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_17rem]">
        <div className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
            {sections.slice(0, 2).map((section, n) => renderSection(section, n === 0 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-1"))}
          </div>
          {renderSection(sections[2], "grid-cols-2 sm:grid-cols-4")}
          <section>
            <h2 className="mb-2 text-sm font-bold text-muted">Services</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" className="ad-menu-button" onClick={() => setPicker({ purpose: "remove" })}>
                <Scissors className="size-4" /> Remove a card · {priceFor(run, run.removeCost)}
              </button>
              <button type="button" className="ad-menu-button" disabled={run.coins < rerollCost(run, run.shop.rerolls)} onClick={reroll}>
                <RefreshCw className="size-4" /> Reroll · {rerollCost(run, run.shop.rerolls)}
              </button>
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <section className="ad-panel p-4">
            <h2 className="text-sm font-bold text-muted">
              Your relics · {run.relics.length}/{MAX_RELICS}
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {run.relics.length === 0 && <p className="text-xs text-muted">None yet.</p>}
              {run.relics.map((relic, i) => (
                <RelicChip
                  key={relic.id}
                  relic={relic}
                  action={
                    <button type="button" className="w-full cursor-pointer rounded-lg bg-surface-2 py-1 text-xs font-bold" onClick={() => sellRelic(i)}>
                      Sell for {relicSellPrice(relic.id)}
                    </button>
                  }
                />
              ))}
            </div>
            <h2 className="mt-4 text-sm font-bold text-muted">
              Your Arcana · {run.arcana.length}/{ARCANA_SLOTS}
            </h2>
            <div className="mt-2 flex gap-2">
              {run.arcana.length === 0 && <p className="text-xs text-muted">None yet.</p>}
              {run.arcana.map((arcana, i) => (
                <ArcanaCard
                  key={arcana.id}
                  arcana={arcana}
                  slot={i}
                  width="3.4rem"
                  action={
                    <button type="button" className="w-full cursor-pointer rounded-lg bg-surface-2 py-1 text-xs font-bold" onClick={() => sellArcana(i)}>
                      Sell for {arcanaSellPrice(arcana.id)}
                    </button>
                  }
                />
              ))}
            </div>
          </section>

          <section className="ad-panel p-4">
            <h2 className="text-sm font-bold text-muted">Next</h2>
            <p className="ad-title mt-1 text-ink">{encounterTitle(next)}</p>
            <p className="text-sm text-muted">
              Target <b className="text-ink">{formatScore(next.target)}</b>
            </p>
            {nextRules.map((rule) => (
              <p key={rule.name} className="mt-2 text-xs text-muted">
                <b className="text-ink">{rule.name}:</b> {rule.text}
              </p>
            ))}
            <button type="button" className="ad-menu-button mt-4" data-primary="true" onClick={leave}>
              Next encounter <ArrowRight className="size-4" />
            </button>
          </section>
        </aside>
      </div>

      <Modal open={!!open} onClose={() => setOpen(null)} labelledBy="ad-item-title">
        {open && info && (
          <div className="flex flex-col items-center text-center">
            <ItemArt item={open} />
            <h2 id="ad-item-title" className="ad-title mt-3 text-xl font-bold text-accent">
              {info.name}
            </h2>
            <p className="text-xs text-muted first-letter:uppercase">{info.kind}</p>
            <p className="mt-3 text-sm">{info.text}</p>
            <button type="button" className="ad-menu-button mt-5" data-primary="true" disabled={run.coins < openPrice} onClick={purchase} data-autofocus>
              {needsTarget(open.kind) ? `Choose a card · ${openPrice} coins` : `Buy for ${openPrice} coin${openPrice === 1 ? "" : "s"}`}
            </button>
            {run.coins < openPrice && <p className="mt-2 text-xs text-muted">You have {run.coins}.</p>}
          </div>
        )}
      </Modal>
    </motion.main>
  );
}
