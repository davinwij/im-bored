"use client";

import { House, Play, RotateCcw, Settings } from "lucide-react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { ACHIEVEMENTS } from "../data/achievements";
import { getChallenge } from "../data/challenges";
import { UPGRADES } from "../data/upgrades";
import { COMBO_MAX_BONUS, COMBO_STEP, COMBO_WINDOW, EFFICIENCY_MAX, POINTS_PER_DELIVERY } from "../engine/constants";
import { useDispatcherGame } from "../store/gameStore";
import { useDispatcherSettings, type MotionSetting, type ThemeSetting } from "../store/settingsStore";
import { playSound } from "../hooks/useSound";
import { clock, thousands } from "./format";
import { MedalIcon } from "./MedalIcon";

export function PauseMenu({ open, onClose, onSettings, onMenu }: { open: boolean; onClose: () => void; onSettings: () => void; onMenu: () => void }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="td-pause-title">
      <h2 id="td-pause-title" className="td-dialog-title">
        Paused
      </h2>
      <div className="td-dialog-buttons">
        <Button variant="primary" data-autofocus onClick={onClose}>
          <Play size={16} fill="currentColor" /> Resume
        </Button>
        <Button
          onClick={() => {
            useDispatcherGame.getState().restart();
            onClose();
          }}
        >
          <RotateCcw size={16} /> Restart
        </Button>
        <Button onClick={onSettings}>
          <Settings size={16} /> Settings
        </Button>
        <Button onClick={onMenu}>
          <House size={16} /> Main menu
        </Button>
      </div>
    </Modal>
  );
}

export function UpgradeModal() {
  const open = useDispatcherGame((s) => s.offerOpen);
  const game = useDispatcherGame((s) => s.game);
  useDispatcherGame((s) => s.hud?.offers);
  const offer = game?.offers[0];
  const later = () => useDispatcherGame.getState().setOfferOpen(false);
  return (
    <Modal open={open && !!offer} onClose={later} labelledBy="td-offer-title">
      <h2 id="td-offer-title" className="td-dialog-title">
        Week {game?.week}: pick an upgrade
      </h2>
      <p className="td-dialog-text">The city council approved one of these. The game waits while you choose.</p>
      <div className="td-offers">
        {offer?.map((id, i) => (
          <button
            key={id}
            type="button"
            className="td-offer"
            data-autofocus={i === 0 ? "" : undefined}
            onClick={() => {
              const store = useDispatcherGame.getState();
              store.chooseUpgrade(id);
              store.notify(`Upgrade: ${UPGRADES[id].name}`, "good");
              playSound("upgrade");
            }}
          >
            <strong>{UPGRADES[id].name}</strong>
            <span>{UPGRADES[id].text}</span>
          </button>
        ))}
      </div>
      <button type="button" className="td-link" onClick={later}>
        Decide later
      </button>
    </Modal>
  );
}

const TITLES = { over: "Network overloaded", won: "Challenge complete", lost: "Challenge failed" };

export function EndModal({ onMenu }: { onMenu: () => void }) {
  const ending = useDispatcherGame((s) => s.ending);
  const game = useDispatcherGame((s) => s.game);
  if (!ending || !game) return null;
  const { summary } = ending;
  const def = getChallenge(summary.challengeId);
  const base = summary.delivered * POINTS_PER_DELIVERY;
  const rows: [string, string][] = [
    ["Delivered", thousands(summary.delivered)],
    ["Survived", `${clock(summary.time)} · week ${summary.week}`],
    ["Stations", String(summary.stations)],
    ["Lines", String(summary.lines)],
    ["Trains", String(summary.trains)],
  ];
  return (
    <Modal open onClose={onMenu} labelledBy="td-end-title">
      <div className="td-end">
        {ending.kind === "won" && <MedalIcon medal={ending.medal} size={56} />}
        <h2 id="td-end-title" className="td-dialog-title">
          {TITLES[ending.kind]}
        </h2>
        {ending.reason && ending.kind !== "won" && <p className="td-dialog-text">{ending.reason}</p>}
        {def && ending.kind === "won" && <p className="td-dialog-text">{["", "Bronze", "Silver", "Gold"][ending.medal]} medal · {def.name}</p>}
        <p className="td-end-score td-num">{thousands(summary.score)}</p>
        {ending.newBest && summary.score > 0 && <p className="td-new-best">New best{summary.mode === "daily" ? " for today" : " on this map"}!</p>}
        <p className="td-formula">
          {thousands(base)} deliveries + {thousands(game.stats.comboBonus)} combo + {thousands(game.stats.efficiencyBonus)} efficiency
        </p>
        <dl className="td-end-stats">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd className="td-num">{v}</dd>
            </div>
          ))}
        </dl>
        {ending.achievements.length > 0 && (
          <p className="td-dialog-text">
            Unlocked: {ending.achievements.map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name).join(", ")}
          </p>
        )}
        <div className="td-dialog-buttons">
          <Button variant="primary" data-autofocus onClick={() => useDispatcherGame.getState().restart()}>
            <RotateCcw size={16} /> Play again
          </Button>
          <Button onClick={onMenu}>
            <House size={16} /> Main menu
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="td-setting">
      <span>{label}</span>
      <div className="td-seg" role="group" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="td-setting">
      <span>{label}</span>
      <input type="checkbox" className="td-switch" checked={value} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useDispatcherSettings();
  return (
    <Modal open={open} onClose={onClose} labelledBy="td-settings-title">
      <h2 id="td-settings-title" className="td-dialog-title">
        Settings
      </h2>
      <div className="td-settings">
        <Segmented<ThemeSetting>
          label="Theme"
          value={s.theme}
          options={[
            ["system", "Auto"],
            ["light", "Light"],
            ["dark", "Dark"],
          ]}
          onChange={(theme) => s.change({ theme })}
        />
        <Segmented<MotionSetting>
          label="Motion"
          value={s.motion}
          options={[
            ["system", "Auto"],
            ["full", "Full"],
            ["reduced", "Reduced"],
          ]}
          onChange={(motion) => s.change({ motion })}
        />
        <Toggle label="Sound effects" value={s.soundOn} onChange={(soundOn) => s.change({ soundOn })} />
        <Toggle label="Ambient music" value={s.musicOn} onChange={(musicOn) => s.change({ musicOn })} />
        <Toggle label="Hints for new players" value={s.hints} onChange={(hints) => s.change({ hints })} />
      </div>
      <div className="td-dialog-buttons">
        <Button variant="primary" data-autofocus onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  );
}

export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="td-help-title">
      <h2 id="td-help-title" className="td-dialog-title">
        How to dispatch
      </h2>
      <div className="td-help">
        <p>Passengers wait at stations, showing the shape of the station they want. Get them there.</p>
        <ul>
          <li>
            <b>Draw a line:</b> drag from a station across other stations. Drag back to undo a step; end on the first station for a loop.
          </li>
          <li>
            <b>Extend:</b> drag the bar at a line&apos;s end. <b>Insert:</b> drag a track onto a station.
          </li>
          <li>
            <b>Edit:</b> tap a line or station for details: remove stations, add trains, reverse, loop or delete.
          </li>
          <li>Crossing water needs a bridge token, crossing a ridge a tunnel token. Hatched red zones are closed to tracks.</li>
          <li>
            A station turns yellow at 7 waiting, red at 10, and at 14 a {30}-second countdown starts. If it runs out, the network shuts down.
          </li>
          <li>Every week brings a locomotive on most maps; every 5 weeks you pick an upgrade.</li>
        </ul>
        <h3>Scoring</h3>
        <p>
          {POINTS_PER_DELIVERY} points per delivery. Deliveries within {COMBO_WINDOW} s of each other build a combo worth +{COMBO_STEP} per step (up
          to +{COMBO_MAX_BONUS}). Each week adds up to {EFFICIENCY_MAX} efficiency points: the full amount when no station was crowded.
        </p>
        <h3>Keys</h3>
        <p>Space pauses, 1 2 3 set the speed, Esc opens the menu.</p>
      </div>
      <div className="td-dialog-buttons">
        <Button variant="primary" data-autofocus onClick={onClose}>
          Got it
        </Button>
      </div>
    </Modal>
  );
}
