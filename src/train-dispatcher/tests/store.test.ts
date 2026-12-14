import "../../store/testStorage";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { DISPATCHER_PROFILE_KEY } from "../../lib/storageKeys";
import { CRITICAL_AT, OVERFLOW_SECONDS } from "../engine/constants";
import { createLine } from "../engine/network";
import { emptyProfile, recordRun, summarize } from "../engine/progress";
import { useDispatcherGame } from "../store/gameStore";
import { cleanProfile, useDispatcherProfile } from "../store/profileStore";
import { cleanSettings, DEFAULT_SETTINGS } from "../store/settingsStore";

const store = () => useDispatcherGame.getState();

/** Calls advance in small slices, like animation frames. */
function frames(seconds: number, frame = 0.05) {
  for (let t = 0; t < seconds; t += frame) store().advance(frame);
}

/** Overfills a station so the game ends after the countdown. */
function overflow() {
  const game = store().game!;
  const s = game.stations[0];
  while (s.waiting.length < CRITICAL_AT + 2) {
    s.waiting.push({ id: game.nextId++, dest: "square", born: game.time });
    game.spawned++;
  }
  store().setSpeed(3);
  frames(OVERFLOW_SECONDS / 3 + 2);
}

beforeEach(() => {
  store().leave();
  useDispatcherProfile.getState().reset();
});

test("pause stops the clock and speed multiplies it", () => {
  store().startEndless("small-town", 7);
  store().setPaused(true);
  frames(1);
  assert.equal(store().game!.time, 0);
  store().setSpeed(2);
  assert.equal(store().paused, false, "picking a speed resumes");
  frames(1);
  assert.ok(Math.abs(store().game!.time - 2) < 0.05, `2x speed: ${store().game!.time}`);
  store().setSpeed(3);
  const t = store().game!.time;
  frames(1);
  assert.ok(Math.abs(store().game!.time - t - 3) < 0.05, "3x speed");
  store().setMenuOpen(true);
  const frozen = store().game!.time;
  frames(1);
  assert.equal(store().game!.time, frozen, "an open menu pauses the game");
});

test("the HUD tracks the game", () => {
  store().startEndless("small-town", 7);
  const res = store().edit((g) => createLine(g, g.stations.slice(0, 2).map((s) => s.id)));
  assert.ok(res.ok);
  assert.equal(store().hud!.lines, 1);
  assert.equal(store().hud!.trainsFree, 2);
  assert.equal(store().selection, null);
  const bad = store().edit((g) => createLine(g, [g.stations[0].id]));
  assert.equal(bad.ok, false);
  assert.equal(store().toast?.tone, "warn", "a refused edit explains itself");
});

test("drawing a first line unlocks First Connection", () => {
  store().startEndless("small-town", 7);
  store().edit((g) => createLine(g, g.stations.slice(0, 2).map((s) => s.id)));
  assert.ok("first-connection" in useDispatcherProfile.getState().profile.achievements);
  assert.deepEqual(store().runAchievements, ["first-connection"]);
});

test("game over records statistics and saves them", () => {
  store().startEndless("small-town", 11);
  frames(3);
  overflow();
  const ending = store().ending;
  assert.ok(ending, "the game ended");
  assert.equal(ending.kind, "over");
  const profile = useDispatcherProfile.getState().profile;
  assert.equal(profile.games, 1);
  assert.equal(profile.bestByMap["small-town"], ending.summary.score);
  assert.ok(profile.longestSurvival >= OVERFLOW_SECONDS);
  const saved = JSON.parse(window.localStorage.getItem(DISPATCHER_PROFILE_KEY)!);
  assert.deepEqual(cleanProfile(saved.state.profile), profile, "the saved copy reads back the same");
  const t = store().game!.time;
  frames(1);
  assert.equal(store().game!.time, t, "nothing moves after the end");
});

test("challenges end with a medal when the goals are met", () => {
  store().startChallenge("first-route");
  const game = store().game!;
  assert.equal(game.config.mode, "challenge");
  frames(1);
  while (game.stations.length < 4) frames(1);
  store().edit((g) => createLine(g, g.stations.slice(0, 4).map((s) => s.id)));
  game.stats.delivered = 20;
  frames(0.1);
  const ending = store().ending!;
  assert.equal(ending.kind, "won");
  assert.equal(ending.medal, 3, "fast enough for gold");
  assert.equal(useDispatcherProfile.getState().profile.challenges["first-route"].medal, 3);
});

test("a challenge is lost when its rule is broken", () => {
  store().startChallenge("no-overcrowding");
  const game = store().game!;
  const s = game.stations[0];
  while (s.waiting.length < CRITICAL_AT) {
    s.waiting.push({ id: game.nextId++, dest: "square", born: 0 });
    game.spawned++;
  }
  frames(0.2);
  assert.equal(store().ending?.kind, "lost");
  assert.equal(useDispatcherProfile.getState().profile.challenges["no-overcrowding"], undefined);
});

test("limited resources caps lines for good", () => {
  store().startChallenge("limited-resources");
  const game = store().game!;
  assert.equal(game.rules.maxLines, 2);
  assert.ok(!game.rules.upgrades.includes("line"));
  game.resources.lines = 5;
  assert.equal(store().hud!.linesAllowed, 2);
});

test("daily scores are kept per date", () => {
  store().startDaily("2026-03-04");
  frames(2);
  overflow();
  const score = store().ending!.summary.score;
  assert.equal(useDispatcherProfile.getState().profile.daily["2026-03-04"], score);
  store().restart();
  assert.equal(store().game!.config.date, "2026-03-04", "replaying keeps the date");
});

test("records keep the best of each kind", () => {
  let p = emptyProfile();
  const base = { mode: "endless" as const, mapId: "coastal-city" as const, delivered: 10, time: 100, week: 4, stations: 9, trains: 4, lines: 2, medal: 0 };
  p = recordRun(p, { ...base, score: 300 });
  p = recordRun(p, { ...base, score: 200, delivered: 5, time: 300, stations: 12 });
  assert.equal(p.games, 2);
  assert.equal(p.deliveries, 15);
  assert.equal(p.bestScore, 300);
  assert.equal(p.bestByMap["coastal-city"], 300);
  assert.equal(p.longestSurvival, 300);
  assert.equal(p.mostStations, 12);
  p = recordRun(p, { ...base, mode: "challenge", challengeId: "busy-city", score: 50, medal: 2 });
  p = recordRun(p, { ...base, mode: "challenge", challengeId: "busy-city", score: 50, medal: 1, time: 90 });
  assert.deepEqual(p.challenges["busy-city"], { medal: 2, bestTime: 90 });
  assert.equal(p.bestScore, 300, "challenge scores are not compared with endless ones");
});

test("saved data that was tampered with is cleaned", () => {
  const p = cleanProfile({ games: -3, deliveries: "lots", bestByMap: { "small-town": 50, mars: 9 }, challenges: { nope: { medal: 3 } }, daily: { yesterday: 4, "2026-01-01": 12 }, achievements: { "first-connection": 1, fake: 2 } });
  assert.equal(p.games, 0);
  assert.equal(p.deliveries, 0);
  assert.deepEqual(p.bestByMap, { "small-town": 50 });
  assert.deepEqual(p.challenges, {});
  assert.deepEqual(p.daily, { "2026-01-01": 12 });
  assert.deepEqual(Object.keys(p.achievements), ["first-connection"]);
  assert.deepEqual(cleanSettings({ theme: "neon", soundOn: "yes", musicOn: true }), { ...DEFAULT_SETTINGS, musicOn: true });
});

test("a summary reflects the run", () => {
  store().startEndless("metropolis", 3);
  frames(2);
  const s = summarize(store().game!);
  assert.equal(s.mapId, "metropolis");
  assert.equal(s.stations, 3);
});
