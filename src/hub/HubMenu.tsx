import { Play } from "lucide-react";
import { Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";
import type { CSSProperties } from "react";
import "./hub.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });

/** The title, word by word. Each letter has slumped by a tilt (degrees) and a sag (ems). */
const TITLE: [letter: string, tilt: number, sag: number][][] = [
  [["I", -6, 0.02], ["’", 18, 0.08], ["m", 4, 0.02]],
  [["B", -4, 0.02], ["o", 7, 0.06], ["r", -3, 0.04], ["e", 9, 0.09], ["d", 18, 0.12]],
];

/** A corner of a minefield. # hidden, F flagged, . open and empty, digits are clues. */
const MINE_ROWS = ["###1..1#", "#F21..12", "#31....1", "##1.121#", "##112F##"];
const CLUE_COLORS: Record<string, string> = { "1": "#6cb0ff", "2": "#5fd996", "3": "#ff7d7d" };

/** A stretch of sea. ~ water, o miss, h hit, x a destroyed ship. */
const SEA_ROWS = ["~~~~~~o~", "~xxxx~~~", "~~~~~~~~", "~o~~~h~~", "~~~~~h~o"];

/** Draws a board 8 squares wide, 26 units to a square with 4 between them. */
function Squares({ rows, draw }: { rows: string[]; draw: (kind: string) => React.ReactNode }) {
  return (
    <svg viewBox="0 0 236 148" aria-hidden="true">
      {rows.flatMap((row, y) =>
        [...row].map((kind, x) => (
          <g key={`${x}-${y}`} transform={`translate(${x * 30} ${y * 30})`}>
            {draw(kind)}
          </g>
        )),
      )}
    </svg>
  );
}

function MineArt() {
  return (
    <Squares
      rows={MINE_ROWS}
      draw={(kind) =>
        kind === "#" || kind === "F" ? (
          <>
            <rect y="2" width="26" height="26" rx="7" fill="#232e55" />
            <rect width="26" height="26" rx="7" fill="#4b5d92" />
            {kind === "F" && (
              <path d="M9 6h12l-4 5 4 5H11v5h3v2H6v-2h3V6z" fill="#ff7a7a" />
            )}
          </>
        ) : (
          <>
            <rect x="0.5" y="0.5" width="25" height="25" rx="7" fill="#151e42" stroke="#2b3869" />
            {kind !== "." && (
              <text x="13" y="19" textAnchor="middle" className="hub-clue" fill={CLUE_COLORS[kind]}>
                {kind}
              </text>
            )}
          </>
        )
      }
    />
  );
}

const SEA_FILLS: Record<string, string> = { "~": "#1a5074", o: "#3b5265", h: "#f05d5e", x: "#4a1f2c" };

function SeaArt() {
  return (
    <div className="hub-sea">
      <Squares
        rows={SEA_ROWS}
        draw={(kind) => (
          <>
            <rect width="26" height="26" rx="7" fill={SEA_FILLS[kind]} />
            {kind === "o" && <path d="m8 8 10 10m0-10L8 18" stroke="#b8cdd9" strokeWidth="3.5" strokeLinecap="round" />}
            {kind === "h" && <circle cx="13" cy="13" r="7" fill="#ff9f43" />}
          </>
        )}
      />
      {/* The ship lying across the destroyed squares. */}
      <svg viewBox="0 0 236 148" aria-hidden="true">
        <path d="M33 36h86l25 7-25 7H33z" fill="#ffd166" />
        <g fill="#8a6a1f">
          <circle cx="51" cy="43" r="4.500" />
          <rect x="68" y="38.500" width="22" height="9" rx="3" />
          <circle cx="107" cy="43" r="4.500" />
        </g>
      </svg>
    </div>
  );
}

/** One playing card: a white face with a corner index and a big suit in the middle. */
function MiniCard({ x, y, tilt, rank, suit, red }: { x: number; y: number; tilt: number; rank: string; suit: string; red: boolean }) {
  const ink = red ? "#b8202e" : "#17171b";
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt} 34 48)`}>
      <rect width="68" height="96" rx="7" fill="#fbf8f1" stroke="#e4ddcd" />
      <text x="8" y="22" className="hub-card-index" fill={ink}>
        {rank}
      </text>
      <path d={suit} transform="translate(19 33) scale(0.3)" fill={ink} />
    </g>
  );
}

const SPADE = "M50 3c19 24 45 37 45 59 0 14-10 23-22 23-8 0-15-4-19-10 1 10 5 17 13 23H33c8-6 12-13 13-23-4 6-11 10-19 10C15 85 5 76 5 62 5 40 31 27 50 3Z";
const HEART = "M50 92C22 70 4 52 4 32 4 16 15 6 29 6c9 0 17 5 21 14C54 11 62 6 71 6c14 0 25 10 25 26 0 20-18 38-46 60Z";

function CardArt() {
  return (
    <svg viewBox="0 0 236 148" aria-hidden="true">
      <path d="M8 18h220a0 0 0 0 1 0 0v40c0 50-50 82-110 82S8 108 8 58V18z" fill="none" stroke="#d6b36a" strokeOpacity="0.45" strokeWidth="1.5" />
      <MiniCard x={58} y={22} tilt={-10} rank="A" suit={SPADE} red={false} />
      <MiniCard x={108} y={26} tilt={8} rank="K" suit={HEART} red />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(196 ${112 - i * 5})`}>
          <ellipse rx="16" ry="7" fill="#c23b37" />
          <ellipse rx="16" ry="7" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="4 6" />
        </g>
      ))}
    </svg>
  );
}


const FLAME = "M50 4c6 18 26 30 26 56 0 20-12 34-26 34S22 82 22 62c0-14 7-24 14-31 0 11 4 18 10 21-3-16 0-34 4-48Z";

function ArcanaArt() {
  return (
    <svg viewBox="0 0 236 148" aria-hidden="true">
      {[[20, 30], [212, 22], [36, 118], [200, 120], [118, 10]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 2 ? 1.6 : 2.2} fill="#d6b36a" opacity="0.7" />
      ))}
      <g transform="translate(46 30) rotate(-14 32 46)">
        <rect width="64" height="92" rx="7" fill="#2e1f4a" stroke="#d6b36a" strokeOpacity="0.7" />
        <path d="M32 22 48 46 32 70 16 46Z" fill="none" stroke="#d6b36a" strokeWidth="1.5" />
        <circle cx="32" cy="46" r="5" fill="#d6b36a" />
      </g>
      <g transform="translate(126 30) rotate(13 32 46)">
        <rect width="64" height="92" rx="7" fill="#f3ebdd" stroke="#e0d2b8" />
        <rect x="4" y="4" width="56" height="84" rx="4" fill="none" stroke="#a68034" strokeOpacity="0.6" />
        <text x="9" y="20" className="hub-card-index" fill="#c24a3a">A</text>
        <path d={FLAME} transform="translate(17 28) scale(0.3)" fill="#c24a3a" />
      </g>
      <g transform="translate(86 18)">
        <rect width="64" height="102" rx="7" fill="#221733" stroke="#d6b36a" strokeWidth="1.5" />
        <rect x="4" y="4" width="56" height="94" rx="4" fill="none" stroke="#d6b36a" strokeOpacity="0.35" />
        <text x="32" y="22" textAnchor="middle" className="hub-card-index" fill="#d6b36a" style={{ fontSize: 13 }}>XVII</text>
        <path d="M32 36l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" fill="#d6b36a" />
        <path d="M14 86h36" stroke="#d6b36a" strokeOpacity="0.6" />
      </g>
    </svg>
  );
}

/** A few rows of pegs, a ball on its way down and the slots below. */
function PlinkoArt() {
  const rows = [3, 4, 5, 6];
  return (
    <svg viewBox="0 0 236 148" aria-hidden="true">
      {rows.flatMap((count, r) =>
        Array.from({ length: count }, (_, i) => (
          <circle
            key={`${r}-${i}`}
            cx={118 + (i - (count - 1) / 2) * 34}
            cy={16 + r * 24}
            r="4.5"
            fill="#dfe5ff"
            opacity="0.92"
          />
        )),
      )}
      <path d="M118 -2v3" stroke="#39d9ff" strokeWidth="2" />
      <path d="M126 28c6 10 4 22-4 30" stroke="#39d9ff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.35" />
      <circle cx="118" cy="62" r="7" fill="#39d9ff" />
      <circle cx="116" cy="60" r="2.4" fill="#fff" opacity="0.9" />
      {[
        ["#ffd166", "10x"],
        ["#ff5da2", "5x"],
        ["#7c5cfc", "2x"],
        ["#39d9ff", "1x"],
        ["#5f6a8f", ".5x"],
        ["#39d9ff", "1x"],
        ["#7c5cfc", "2x"],
        ["#ff5da2", "5x"],
        ["#ffd166", "10x"],
      ].map(([color, label], i) => (
        <g key={i} transform={`translate(${i * 26.2} 112)`}>
          <rect x="1" y="0" width="24" height="30" rx="5" fill={color} opacity="0.3" />
          <rect x="1" y="26" width="24" height="4" rx="2" fill={color} />
          <text x="13" y="17" textAnchor="middle" className="hub-slot" fill="#fff">
            {label}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Four ivory tiles fanned over the felt: the three dragons and a wind. */
function MahjongArt() {
  const tiles = [
    { x: 22, y: 40, tilt: -12, text: "東", color: "#232323" },
    { x: 70, y: 28, tilt: -4, text: "中", color: "#b3261e" },
    { x: 118, y: 28, tilt: 4, text: "發", color: "#14693c" },
    { x: 166, y: 40, tilt: 12, text: "", color: "#1d4f91" },
  ];
  return (
    <svg viewBox="0 0 236 148" aria-hidden="true">
      <circle cx="118" cy="74" r="62" fill="none" stroke="#dcb45c" strokeOpacity="0.35" strokeWidth="1.5" />
      {tiles.map((t) => (
        <g key={t.x} transform={`translate(${t.x} ${t.y}) rotate(${t.tilt} 23 32)`}>
          <rect y="4" width="46" height="64" rx="7" fill="#b9a979" />
          <rect width="46" height="64" rx="7" fill="#f8f1de" />
          {t.text ? (
            <text x="23" y="43" textAnchor="middle" fontSize="30" fontWeight="700" fill={t.color}>
              {t.text}
            </text>
          ) : (
            <rect x="10" y="12" width="26" height="40" rx="3" fill="none" stroke={t.color} strokeWidth="3.5" />
          )}
        </g>
      ))}
      <circle cx="118" cy="124" r="9" fill="#dcb45c" />
      <text x="118" y="128" textAnchor="middle" fontSize="11" fontWeight="700" fill="#231a05">
        南
      </text>
    </svg>
  );
}

/** Three coloured lines meeting at shaped stations, with a train on the red one. */
function DispatcherArt() {
  const ink = "#252a34";
  return (
    <svg viewBox="0 0 236 148" aria-hidden="true">
      <path d="M150 -4c-6 40 26 70 8 100s10 40 4 56" stroke="#bcd3e0" strokeWidth="16" fill="none" strokeLinecap="round" />
      <g fill="none" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 40 L92 40 L150 100 L212 100" stroke="#e85d5d" />
        <path d="M44 118 L92 40 L118 14" stroke="#4c8ed9" />
        <path d="M44 118 L150 100 L196 30" stroke="#56a77a" />
      </g>
      <g transform="translate(0 9) rotate(46 126 66)">
        <rect x="111" y="58" width="30" height="16" rx="4" fill="#e85d5d" stroke="#e8e4d8" strokeWidth="2" />
        <g fill="#fff">
          <circle cx="117" cy="62" r="2.2" />
          <rect x="123.8" y="59.8" width="4.4" height="4.4" />
          <circle cx="134" cy="62" r="2.2" />
          <circle cx="117" cy="70" r="2.2" />
        </g>
      </g>
      <g fill="#e8e4d8" stroke={ink} strokeWidth="4" strokeLinejoin="round">
        <circle cx="24" cy="40" r="9" />
        <path d="M92 28 103 47H81Z" />
        <rect x="141" y="91" width="18" height="18" />
        <circle cx="212" cy="100" r="9" />
        <circle cx="44" cy="118" r="9" />
        <path d="M118 3l3 7 7.6.6-5.8 5 1.8 7.4-6.6-4-6.6 4 1.8-7.4-5.8-5 7.6-.6Z" />
        <path d="M196 19l10 11-10 11-10-11Z" />
      </g>
      <g fill={ink}>
        <circle cx="34" cy="54" r="2.4" />
        <path d="M40 51.5l3 4.5h-6Z" />
        <rect x="46" y="51.6" width="4.6" height="4.6" />
      </g>
    </svg>
  );
}

const GAMES = [
  {
    href: "/minefield",
    name: "Minefield",
    text: "Clear the board without stepping on a mine. Five levels, from easy to impossible.",
    art: <MineArt />,
    artClass: "hub-art-mine",
  },
  {
    href: "/sea-battlefield",
    name: "Sea Battlefield",
    text: "Place your fleet, then take turns firing with the AI. Sink its ships first.",
    art: <SeaArt />,
    artClass: "hub-art-sea",
  },
  {
    href: "/blackjack",
    name: "Blackjack",
    text: "Beat the dealer to 21 at a quiet casino table. Bets use free virtual credits.",
    art: <CardArt />,
    artClass: "hub-art-cards",
  },
  {
    href: "/arcana-deck",
    name: "Arcana Deck",
    text: "Build a deck of elemental cards and chain combinations through twelve encounters.",
    art: <ArcanaArt />,
    artClass: "hub-art-arcana",
  },
  {
    href: "/plinko",
    name: "Plinko",
    text: "Drop balls through a board of pegs and aim for the big multipliers. Points only.",
    art: <PlinkoArt />,
    artClass: "hub-art-plinko",
  },
  {
    href: "/singapore-mahjong",
    name: "Singapore Mahjong",
    text: "Build a winning hand before three AI opponents do. Six difficulty levels, points only.",
    art: <MahjongArt />,
    artClass: "hub-art-mahjong",
  },
  {
    href: "/train-dispatcher",
    name: "Train Dispatcher",
    text: "Draw railway lines between stations and keep a growing city moving. Five maps.",
    art: <DispatcherArt />,
    artClass: "hub-art-dispatcher",
  },
];

export function HubMenu() {
  return (
    <main className={`hub ${bricolage.variable}`}>
      <header>
        <h1 className="hub-title" aria-label="I'm Bored">
          {TITLE.map((word, w) => (
            <span key={w} className="hub-word" aria-hidden="true">
              {word.map(([letter, tilt, sag], i) => (
                <span
                  key={i}
                  // The apostrophe hangs high, so it turns around its own middle.
                  className={letter === "’" ? "hub-letter hub-apostrophe" : "hub-letter"}
                  style={{ "--tilt": `${tilt}deg`, "--sag": `${sag}em`, "--n": w * 3 + i } as CSSProperties}
                >
                  {letter}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <p className="hub-intro">Pick a game and fix that.</p>
      </header>

      <ul className="hub-games">
        {GAMES.map((game) => (
          <li key={game.href}>
            <Link href={game.href} className="hub-card">
              <div className={`hub-art ${game.artClass}`}>{game.art}</div>
              <div className="hub-card-body">
                <h2>{game.name}</h2>
                <p>{game.text}</p>
                <span className="hub-play">
                  <Play size={16} fill="currentColor" aria-hidden="true" />
                  Play
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
