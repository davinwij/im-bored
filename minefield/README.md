# I'm Bored

A small web arcade for when you have nothing to do. Built with Next.js, React, TypeScript, Tailwind CSS, Framer Motion, Zustand and Lucide icons.

| Game | What it is | Page |
| --- | --- | --- |
| Minefield | A modern arcade Minesweeper | `/minefield` |
| Sea Battlefield | A naval battle against the computer | `/sea-battlefield` |
| Blackjack | Casino blackjack against the dealer, with virtual credits | `/blackjack` |
| Arcana Deck | A roguelike deck builder: card combinations, relics and Arcana | `/arcana-deck` |

The main menu at `/` links to all of them.

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build`, then `npm start` | Production build and server |
| `npm test` | Tests for the game rules and game state |
| `npm run typecheck` | TypeScript check |

## Minefield

### How to play

| Action | Mouse | Touch | Keyboard |
| --- | --- | --- | --- |
| Reveal | Click | Tap | Enter or Space |
| Flag | Right-click | Long press | F |
| Quick reveal around a fully flagged number | Click it | Tap it | Enter |
| Move between tiles | | | Arrow keys |

The **Click to: Reveal / Flag** switch swaps the mouse and touch actions. With **Flag** selected, click or tap flags, and right-click or long press reveals. The keyboard stays the same.

You win by revealing every safe tile, or by flagging exactly the mines.

- The first click on a new board always reveals, whichever button or control mode you use. It is always safe and opens an area.
- **New game** deals a new board. **Restart** replays the current one. A replay doesn't count toward records, win rate or streak.
- The game pauses when you switch tabs, open statistics or go to the main menu.
- On narrow screens, the 30-column boards are turned sideways.
- Records, statistics, theme and sound setting are saved in the browser's `localStorage`.

### Difficulties and stars

Winning earns 1 star. Winning within the time below earns 2 or 3. The third star also requires that you never flagged a safe tile.

| Level | Grid | Mines | 2 stars | 3 stars |
| --- | --- | --- | --- | --- |
| Easy | 9 × 9 | 10 | 01:00 | 00:30 |
| Medium | 16 × 16 | 40 | 03:00 | 01:40 |
| Hard | 16 × 30 | 99 | 06:00 | 03:30 |
| Extreme | 20 × 30 | 150 | 10:00 | 06:00 |
| Impossible | 24 × 30 | 220 | 15:00 | 10:00 |

To change these, edit `src/game/difficulty.ts`.

### Themes

Midnight, Ocean, Forest, Sunset, Neon and Graphite. To add one, add a color block to `src/app/globals.css` and an entry to `src/lib/themes.ts`.

## Sea Battlefield

You and the AI each hide five ships on a 10 × 10 sea, then take turns firing, one shot each. You shoot first. Whoever sinks the whole enemy fleet first wins.

| Ship | Squares |
| --- | --- |
| Aircraft Carrier | 5 |
| Battleship | 4 |
| Cruiser | 3 |
| Submarine | 3 |
| Destroyer | 2 |

### Place your fleet

- Pick a ship, then a square. The ship starts there and runs across or down.
- **Rotate** (or the R key, or right-click) switches between across and down.
- Pick a placed ship to move it. **Random** places all five for you.
- Your layout is kept for the next match.

### Battle

- Click or tap a square in **Enemy waters** to fire. With a keyboard, move with the arrow keys and fire with Enter or Space.
- On a phone, one board shows at a time: the one being shot at.
- A square can't be attacked twice.
- The AI shoots at random until it hits something, then hunts around the hit. It never looks at where your ships are.
- The AI places its ships at random, and every legal arrangement is equally likely.
- Accuracy is your hits divided by your shots.
- **Restart** and **New game** both go back to placing your fleet.
- The match pauses when you switch tabs or go to a menu. **Resume match** brings it back, as long as the page hasn't been reloaded.
- Statistics, theme, sound and volume are saved in the browser's `localStorage`.

Themes: Deep Ocean, Arctic, Sunset, Tropical and Monochrome. To add one, add a color block to `src/sea-battlefield/sea.css` and an entry to `src/sea-battlefield/lib/themes.ts`.

## Blackjack

Get closer to 21 than the dealer without going over. Credits are virtual: you start with 10,000, can claim 1,000 more once a day, and can start again from 10,000 when they run out. Nothing can be bought or cashed out.

### Rules

- Number cards count their value, pictures 10, and an ace 1 or 11, whichever is better.
- Blackjack (an ace and a ten-value card as the first two cards) pays 3 to 2. A win pays 1 to 1, and a push returns the bet. Half credits are rounded down.
- The dealer draws to 16 and stands on every 17, soft or hard. If either side has blackjack, the round ends at once.
- **Double**: on the first two cards of a hand. The bet doubles, one more card, then the hand stands.
- **Split**: two cards of the same value, such as 8 and 8 or king and 10. Up to four hands. Split aces get one card each, and 21 after a split counts as 21, not blackjack.
- **Surrender**: as the first move of an unsplit hand. Half the bet comes back. It can be turned off in Settings.
- A hand that reaches 21 stands by itself.
- The shoe holds 6 decks (1, 2 or 8 in Settings), shuffled with Fisher-Yates, and is reshuffled before a round once less than a quarter is left.

### Controls

| Action | Key |
| --- | --- |
| Hit, Stand, Double, Split, Surrender | H, S, D, P, R |
| Deal | Enter |
| Take back the last chip | Backspace |
| New bet, after a round | Enter |
| Same bet again, after a round | Space |

- Table limits in Settings: Casual 10 to 1,000, Standard 10 to 5,000, High roller 100 to 25,000.
- A bet is only taken off the balance when the round is settled, so a round lost to a page reload costs nothing.
- Balance, statistics, records, recent rounds and settings are saved in the browser's `localStorage`.

Themes: Classic Casino, Midnight, Royal, Crimson, Ocean and Minimal. To add one, add a color block to `src/blackjack/blackjack.css` and an entry to `src/blackjack/lib/themes.ts`.

## Arcana Deck

Play cards from a 52-card deck in four elements (Flame, Wave, Nature, Shadow) to reach each encounter's target score before your hands run out. A run is three acts of four encounters; the fourth encounter of each act is a boss. Between encounters, a shop sells relics, Arcana and card enchantments.

### How to play

- Each encounter gives 4 hands, 3 discards and 8 cards in hand. Select up to 5 cards, then play or discard them.
- Cards score in the order you select them, shown by the number above each card.
- A hand scores **points × Mult**. Cards that form the combination add their full value, other played cards half (rounded down).
- Clearing an encounter pays 4 coins (6 for a boss), plus 1 per hand left and 2 more for reaching double the target. You start with 10 coins.

| Combination | Rule | Points × Mult |
| --- | --- | --- |
| Single | Any card | 10 × 1 |
| Pair | Two cards of the same rank | 20 × 2 |
| Triple | Three cards of the same rank | 35 × 3 |
| Same Suit | Three or more played cards, all one element | 40 × 3 |
| Sequence | Five ranks in a row; the ace can start or end it | 50 × 4 |
| Four of a Kind | Four cards of the same rank | 60 × 4 |
| Element Chain | Five cards of one element | 70 × 5 |
| Perfect Five | A sequence in one element | 100 × 6 |

The strongest combination scores. Any other combination the same cards make, and that the strongest one does not already include, adds its base points but not its Mult (the "bonus" rule in `data/combinations.ts`; set `overlap: "best"` to turn it off).

Scoring order, for every hand: the combination, then each card left to right (value, upgrade, modifier, then Arcana and relic effects on that card), then cards still held, then Arcana by slot, then relics in the order you got them. Every step is shown as it scores; tap the table to skip to the total.

Targets: 100, 150, 220, 350 · 500, 700, 950, 1,400 · 1,800, 2,400, 3,200, 5,000. Endless mode, unlocked by a win, keeps going with targets growing about 1.55 times per encounter and two boss rules at each boss.

### Content

- 21 card modifiers (such as Double, Echo, Wild, Mirror, Void, Chaos) and 6 upgrades (Polished, Foil, Golden, Holographic, Corrupted, Ancient).
- 24 Arcana in 3 slots, some passive and some with an Invoke ability used once per encounter.
- 35 relics in five rarities, up to 8 at once.
- 8 boss rules and 7 omens, which can change any encounter.
- 12 achievements. Some unlock extra Arcana and relics, which are never needed to win.
- Daily Challenge: the same seed and omen for everyone that day. Only the first result of the day is recorded, in Statistics.

### Controls

| Action | Key |
| --- | --- |
| Select the 1st to 9th card | 1 to 9 |
| Play | Enter |
| Discard | D |
| Sort (rank, element, value, draw order) | S |
| Pause | Esc |

On a desktop, drag cards to rearrange the hand. On a phone, the hand scrolls sideways.

The run is saved after every move. Settings, statistics, achievements and the current run are kept in the browser's `localStorage`. Scoring animation speed (normal, fast, instant) and sound are in Settings.

## Project layout

| Folder | Contents |
| --- | --- |
| `src/app` | One folder per page, and the shared layout |
| `src/hub` | The main menu. Add a new game's card to `GAMES` in `HubMenu.tsx` |
| `src/game`, `src/store`, `src/components` | Minefield: rules, state, interface |
| `src/sea-battlefield` | Sea Battlefield: rules, ship placement and the AI (`lib`), state (`store`), interface (`components`, `hooks`) |
| `src/blackjack` | Blackjack: the engine (`lib`, pure functions), state (`store`), interface (`components`, `hooks`), tests (`tests`) |
| `src/arcana-deck` | Arcana Deck: the engine (`engine`, pure functions with a seeded random generator), content (`data`), state (`store`), interface (`components`, `hooks`), tests (`tests`) |
| `src/lib` | Shared sound effects and storage keys, and Minefield's theme list |

Sounds are synthesized in the browser, so there are no audio files.
