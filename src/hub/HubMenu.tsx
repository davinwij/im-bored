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
