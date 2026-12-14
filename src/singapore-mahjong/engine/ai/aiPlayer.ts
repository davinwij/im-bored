/**
 * Picks an action for a seat. The candidates are always the legal actions from the
 * rules engine; each is scored as
 * hand efficiency + winning and scoring potential - risk.
 */
import { EAST, countKinds, isDragon, kindName, kindOf } from "../../data/tiles";
import type { Action, Kind, Level, Meld, Personality, PlayerView, TileId } from "../../types/mahjong";
import { pick, type Rng } from "../random";
import { shanten } from "../rules/handEvaluator";
import { connectivity, dangerTo, taiPotential, threatOf, unseenCounts, usefulTiles } from "./analysis";
import { LEVEL_PROFILES, type LevelProfile } from "./strategies/levels";
import { styleOf, type Style } from "./strategies/personalities";

export interface AIConfig {
  level: Level;
  personality: Personality;
  /** Running match scores, which the Strategist adapts to. */
  scores?: number[];
}

export interface DiscardOption {
  tile: TileId;
  value: number;
  shanten: number;
  /** Unseen tiles that would improve the hand. */
  useful: number;
  risk: number;
}

type Discard = Extract<Action, { type: "discard" }>;

const meldsOf = (view: PlayerView) => view.players[view.seat].melds;

/** Is some opponent dangerous enough, and this hand slow enough, to stop attacking? */
function shouldFold(view: PlayerView, profile: LevelProfile, style: Style, handShanten: number) {
  if (!profile.folds) return false;
  const threat = Math.max(
    ...view.players.filter((p) => p.seat !== view.seat).map((p) => threatOf(view, p, profile.level)),
  );
  const nerve = style.risk >= 1.5 ? 0.5 : style.risk < 1 ? 0.85 : 0.65;
  return threat >= nerve && handShanten >= (view.wallLeft < 25 ? 1 : 2);
}

/** Every distinct discard with its score, best first. */
export function rankDiscards(view: PlayerView, config: AIConfig): DiscardOption[] {
  const profile = LEVEL_PROFILES[config.level];
  const style = styleOf(config.personality, view, config.scores);
  const { ruleset } = view;
  const melds = meldsOf(view);
  const counts = countKinds(view.hand);
  const unseen = unseenCounts(view, profile.seesMelds);
  const opponents = view.players
    .filter((p) => p.seat !== view.seat)
    .map((p) => ({ p, threat: threatOf(view, p, profile.level) }));

  const candidates = new Map<Kind, TileId>();
  for (const a of view.legal) if (a.type === "discard") candidates.set(kindOf(a.tile), a.tile);

  const options = [...candidates].map(([kind, tile]) => {
    counts[kind]--;
    const useful = usefulTiles(counts, melds.length, unseen, ruleset);
    const potential = profile.value ? taiPotential(view, counts, melds) : 0;
    counts[kind]++;
    const risk = profile.defense
      ? opponents.reduce((sum, o) => sum + o.threat * dangerTo(view, o.p, kind, unseen, profile.level), 0)
      : 0;
    // A hand short of the minimum Tai needs a way to get there.
    const stuck = profile.level >= 4 && potential < ruleset.minTai ? 25 : 0;
    const efficiency = -100 * useful.shanten + Math.min(useful.total, 60) * 1.2 - connectivity(counts, kind);
    return {
      tile,
      shanten: useful.shanten,
      useful: useful.total,
      risk,
      potential,
      efficiency,
      value: efficiency + potential * 14 * profile.value * style.value - stuck,
    };
  });

  const best = Math.min(...options.map((o) => o.shanten));
  const folding = shouldFold(view, profile, style, best);
  for (const o of options) {
    const weight = folding ? 260 : o.shanten > best ? 20 : 30;
    o.value -= o.risk * weight * profile.defense * style.risk;
  }
  options.sort((a, b) => b.value - a.value);

  if (profile.lookahead && !folding && best >= 0 && best <= 2 && view.wallLeft > 0) {
    for (const o of options.slice(0, 3)) if (o.shanten === best) o.value += lookAhead(view, counts, o, unseen) * 0.6;
    options.sort((a, b) => b.value - a.value);
  }
  return options;
}

/** Average useful tiles the hand would have after its next improvement. */
function lookAhead(view: PlayerView, counts: number[], option: DiscardOption, unseen: number[]): number {
  const { ruleset } = view;
  const meldCount = meldsOf(view).length;
  const kind = kindOf(option.tile);
  counts[kind]--;
  const { kinds, total, shanten: now } = usefulTiles(counts, meldCount, unseen, ruleset);
  let sum = 0;
  if (now > 0) {
    for (const draw of kinds) {
      counts[draw]++;
      unseen[draw]--;
      let best = 0;
      for (let k = 0; k < 34; k++) {
        if (counts[k] === 0) continue;
        counts[k]--;
        if (shanten(counts, meldCount, ruleset.patterns) < now)
          best = Math.max(best, usefulTiles(counts, meldCount, unseen, ruleset).total);
        counts[k]++;
      }
      sum += best * (unseen[draw] + 1);
      unseen[draw]++;
      counts[draw]--;
    }
  }
  counts[kind]++;
  return total ? sum / total : 0;
}

function chooseDiscard(view: PlayerView, config: AIConfig, rng: Rng): Discard {
  const profile = LEVEL_PROFILES[config.level];
  const discards = view.legal.filter((a): a is Discard => a.type === "discard");
  const counts = countKinds(view.hand);
  const byShape = [...discards].sort(
    (a, b) => connectivity(counts, kindOf(a.tile)) - connectivity(counts, kindOf(b.tile)),
  );

  if (profile.method === "random") {
    // Loose tiles go first about half the time; otherwise anything.
    return rng() < 1 - profile.blunder ? pick(byShape.slice(0, 4), rng) : pick(discards, rng);
  }
  if (profile.method === "shape") {
    return rng() < profile.blunder ? pick(byShape.slice(0, 5), rng) : byShape[0];
  }
  const ranked = rankDiscards(view, config);
  const choice = rng() < profile.blunder ? ranked[Math.min(1 + Math.floor(rng() * 2), ranked.length - 1)] : ranked[0];
  return { type: "discard", tile: choice.tile };
}

/** Shanten after the best discard, once the claim's tiles have left the hand. */
function afterClaim(view: PlayerView, gone: Kind[], meldCount: number) {
  const counts = countKinds(view.hand);
  for (const k of gone) counts[k]--;
  let best = 9;
  for (let k = 0; k < 34; k++) {
    if (counts[k] === 0) continue;
    counts[k]--;
    best = Math.min(best, shanten(counts, meldCount, view.ruleset.patterns));
    counts[k]++;
  }
  return best;
}

function chooseClaim(view: PlayerView, config: AIConfig, rng: Rng): Action {
  const profile = LEVEL_PROFILES[config.level];
  const style = styleOf(config.personality, view, config.scores);
  const pass: Action = { type: "pass" };
  const claims = view.legal.filter((a) => a.type === "pong" || a.type === "kong" || a.type === "chow");
  if (claims.length === 0) return pass;
  const tile = view.lastDiscard!.tile;
  const kind = kindOf(tile);
  const me = view.players[view.seat];
  const valued = isDragon(kind) || kind === EAST + me.wind || kind === EAST + view.roundWind;

  if (profile.method === "random") return rng() < 0.3 * style.claim ? pick(claims, rng) : pass;

  const melds = meldsOf(view);
  const counts = countKinds(view.hand);
  const before = shanten(counts, melds.length, view.ruleset.patterns);

  let best: { action: Action; score: number } | null = null;
  for (const action of claims) {
    const gone =
      action.type === "chow" ? action.tiles.map(kindOf) : Array<Kind>(action.type === "kong" ? 3 : 2).fill(kind);
    const after =
      action.type === "kong"
        ? shanten(remove(counts, gone), melds.length + 1, view.ruleset.patterns)
        : afterClaim(view, gone, melds.length + 1);
    const improves = after < before;

    let take: boolean;
    if (profile.method === "shape") {
      take = action.type === "chow" ? improves && rng() < 0.5 * style.claim : valued || rng() < 0.45 * style.claim;
    } else {
      const meld: Meld = {
        type: action.type as Meld["type"],
        tiles: action.type === "chow" ? [...action.tiles, tile] : [tile, tile, tile],
        concealed: false,
        from: null,
      };
      const rest = remove(counts, gone);
      // Opening the hand must still leave a way to reach the minimum Tai.
      const route = taiPotential(view, rest, [...melds, meld]) >= view.ruleset.minTai;
      const worthIt = valued && action.type !== "chow" ? after <= before : action.type === "kong" ? after <= before : improves;
      take = worthIt && (route || (profile.level === 3 && style.claim > 1));
      if (take && style.claim < 1 && !valued && before > 2) take = false;
      if (take && shouldFold(view, profile, style, after)) take = false;
    }
    const score = -after * 10 + (action.type === "chow" ? 0 : valued ? 3 : 1);
    if (take && (!best || score > best.score)) best = { action, score };
  }
  return best ? best.action : pass;
}

function remove(counts: number[], kinds: Kind[]) {
  const out = counts.slice();
  for (const k of kinds) out[k]--;
  return out;
}

/** A kong declared on your own turn, if it does not set the hand back. */
function chooseKong(view: PlayerView, config: AIConfig, rng: Rng): Action | null {
  const profile = LEVEL_PROFILES[config.level];
  const kongs = view.legal.filter((a) => a.type === "concealedKong" || a.type === "addKong");
  if (kongs.length === 0) return null;
  if (profile.method === "random") return rng() < 0.5 ? kongs[0] : null;

  const counts = countKinds(view.hand);
  const melds = meldsOf(view).length;
  const { patterns } = view.ruleset;
  // Best shanten of the hand as it is, after its discard.
  const before = afterClaim(view, [], melds);
  for (const kong of kongs) {
    const concealed = kong.type === "concealedKong";
    const kind = concealed ? kong.kind : kindOf(kong.tile);
    const rest = remove(counts, Array<Kind>(concealed ? 4 : 1).fill(kind));
    if (shanten(rest, concealed ? melds + 1 : melds, patterns) > before) continue;
    // Adding to a pong can be robbed, so strong players hold back against a threat.
    if (!concealed && profile.folds && view.ruleset.robbingKong) {
      const threat = Math.max(
        ...view.players.filter((p) => p.seat !== view.seat).map((p) => threatOf(view, p, profile.level)),
      );
      if (threat > 0.6 && view.wallLeft < 30) continue;
    }
    return kong;
  }
  return null;
}

export function chooseAction(view: PlayerView, config: AIConfig, rng: Rng): Action {
  const { legal } = view;
  if (legal.length === 0) throw new Error("Nothing to choose from");
  const win = legal.find((a) => a.type === "win");
  if (win) return win;
  if (legal[0].type === "draw") return legal[0];
  if (view.phase === "claim") return chooseClaim(view, config, rng);
  return chooseKong(view, config, rng) ?? chooseDiscard(view, config, rng);
}

/** A suggestion with a reason, for Practice mode. */
export function hint(view: PlayerView): { action: Action; text: string } | null {
  if (view.legal.length === 0) return null;
  const config: AIConfig = { level: 5, personality: "strategist" };
  const action = chooseAction(view, config, () => 0.5);
  switch (action.type) {
    case "win":
      return { action, text: "You can win. Declare Hu." };
    case "draw":
      return { action, text: "Draw a tile." };
    case "pass":
      return { action, text: "Pass: claiming this would not help your hand." };
    case "pong":
    case "kong":
    case "chow":
      return { action, text: `${action.type === "chow" ? "Chow" : action.type === "pong" ? "Pong" : "Kong"} moves your hand forward.` };
    case "concealedKong":
      return { action, text: `Declare a Kong of ${kindName(action.kind)} for a free tile.` };
    case "addKong":
      return { action, text: `Upgrade your Pong of ${kindName(kindOf(action.tile))} to a Kong.` };
    case "discard": {
      const option = rankDiscards(view, config).find((o) => kindOf(o.tile) === kindOf(action.tile))!;
      const distance =
        option.shanten === 0 ? "you will be ready" : `you will be ${option.shanten} away from ready`;
      return {
        action,
        text: `Discard ${kindName(kindOf(action.tile))}: ${distance}, with ${option.useful} useful tiles unseen.`,
      };
    }
  }
}
