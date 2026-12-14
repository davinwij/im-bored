# I'm Bored

A small web arcade for when you have nothing to do. Built with Next.js, React, TypeScript, Tailwind CSS, Framer Motion, Zustand and Lucide icons.

| Game | What it is | Page |
| --- | --- | --- |
| Minefield | A modern arcade Minesweeper | `/minefield` |
| Sea Battlefield | A naval battle against the computer | `/sea-battlefield` |
| Blackjack | Casino blackjack against the dealer, with virtual credits | `/blackjack` |
| Arcana Deck | A roguelike deck builder: card combinations, relics and Arcana | `/arcana-deck` |
| Plinko | Drop balls through a physics pegboard into scoring slots | `/plinko` |
| Singapore Mahjong | Four-player Mahjong against three AI opponents | `/singapore-mahjong` |
| Train Dispatcher | Draw railway lines and keep a growing city's passengers moving | `/train-dispatcher` |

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

## Plinko

Drop balls from the top of a pegboard and watch real physics (Matter.js) carry them into one of nine slots. Each ball is worth 100 points times the slot's multiplier. Points only: there is nothing to bet or cash out.

### Modes

| Mode | Balls | Board |
| --- | --- | --- |
| Classic | 10 | 10 rows, slots 10x 5x 2x 1x 0.5x 1x 2x 5x 10x |
| Chaos | 15 | 12 rows, slots up to 25x, and special pegs |
| Time Attack | Unlimited, 0.45 s between drops | 60 seconds. Balls still falling when time ends are counted |

Special pegs in Chaos, each with its own color and mark: Boost (faster), Bounce (kicks the ball away), Magnet (pulls nearby balls in), Bonus (+50 points), Chaos (random push). Each acts once per ball.

### Scoring

- Landing in a 5x or higher slot raises the combo by one. Any other landing resets it. Each combo level adds 25% to that ball's slot points, up to level 10.
- Landing in the best slot is a perfect drop: +500.
- A near miss (next to a 5x slot, close to the divider) shows a banner but pays nothing extra.
- Balls: Classic; Golden (+20% score); Heavy (drifts less sideways); Bouncy (springs harder); Lucky (12% chance of +300); Neon (cosmetic). Balls unlock through play: Neon after 3 games, Bouncy after 50 balls dropped, Heavy with 2,000 points in a game, Golden with one 10x landing, Lucky with three.
- Seven achievements, plus statistics, saved in `localStorage`.

### Controls

Move the mouse and click to drop. On a phone, drag to aim and lift your finger to drop. The DROP button drops at the aimed spot. Keyboard: left and right arrows aim (Shift for bigger steps, Home and End for the limits), Space or Enter drops. Balls can only be released in the middle of the board, so the 10x edge slots stay hard to reach. The game pauses while a dialog is open.

### How the physics is tuned

The world runs in fixed 1/120 s steps, so a slow frame never changes where a ball lands. Balls pass through each other and never jam. A ball that rests on a peg is nudged, and one that has not landed after 22 seconds is placed in the slot beneath it. `src/plinko/tests` drops thousands of balls headlessly and checks that all of them land exactly once.

## Singapore Mahjong

Four players, one of them you (South at the first deal) and three AI. Complete four sets and a pair before anyone else. Scores are virtual points; there is nothing to bet or cash out.

### Modes

- **Quick Match**: one round, then the result.
- **Tournament**: 4, 8 or 16 rounds. Highest total wins.
- **Practice**: Beginner or Casual opponents, with hints and a restart button. Nothing is recorded.

### Default ruleset

Every value below can be changed in Settings, under Ruleset and Scoring. Changes apply to the next match. Defaults live in `src/singapore-mahjong/data/ruleset.ts`. Singapore tables differ, so check these against the rules you know.

- 144 tiles: three suits, winds, dragons and eight flowers. Animal tiles (148) are off.
- The dealer gets 14 tiles, the others 13. Bonus tiles are set aside and replaced from the back of the wall, as are Kong draws.
- The last 15 tiles are never drawn. A round that reaches them is a draw: no points move and the dealer stays.
- Claims: Hu first, then Pong or Kong, then Chow. Chow only from the player before you.
- If two players can win on one tile, only the nearest after the discarder does.
- Passing up a win stops you winning on a discard until your next draw.
- Adding the fourth tile to a Pong can be robbed. A concealed Kong cannot.
- Minimum 1 Tai to win; limit 5 Tai.
- The dealer stays after winning or a draw. The round wind moves on after the deal has gone round.

| Scores | Tai |
| --- | --- |
| Each flower or season matching your seat | 1 |
| All four seasons, all four flowers | 1 more each |
| Each animal (when on), all four | 1, and 1 more |
| Triplet of a dragon, your seat wind, the round wind | 1 each |
| All Triplets | 2 |
| Mixed One Suit | 2 |
| Pure Suit | 4 |
| Ping Hu (all sequences, plain pair, two-sided wait), without or with bonus tiles | 4 or 1 |
| Small Three Dragons | 1 more |
| Self-draw, concealed hand, win on a replacement tile, last tile, robbing a Kong | 1 each |
| Seven Pairs (off by default) | 2 |
| Thirteen Orphans, All Honours, Big Three Dragons, Big or Small Four Winds, Heavenly and Earthly Hands | Limit |

A hand of *n* Tai is worth a unit of 10 × 2^(n−1) points. On a self-draw all three others pay 2 units. On a discard the discarder pays 2 and the others 1 each (or, as an option, the discarder pays all 4). Instant payments for Kongs and flower pairs are not part of this version.

### AI levels

| Level | Unlocked by | How it plays |
| --- | --- | --- |
| Beginner | From the start | Mostly luck |
| Casual | Completing 3 matches | Keeps pairs and sequences |
| Intermediate | Winning 3 matches | Counts its distance to a ready hand |
| Advanced | 5 wins against Intermediate | Tracks visible tiles, builds patterns, avoids risky discards |
| Expert | 5 wins against Advanced | Reads exposed melds and folds against threats |
| Grandmaster | 5 wins against Expert | Also looks one draw further ahead |

The three opponents have their own styles: The Aggressor, The Defender and The Strategist. A style shifts the weights only.

The AI never cheats. It is given the same view a player at that seat would have (its own hand, discards, exposed melds, flowers and the wall count), and the wall is a plain seeded shuffle at every level. The top levels are only a little stronger than the one below, and Mahjong has a lot of luck, so judge them over many rounds.

### Controls

Tap a tile to lift it, then tap it again or press Discard. Chow, Pong, Kong, Hu and Pass buttons appear only when they are allowed. With Auto-sort off, move the lifted tile with the arrow buttons. Statistics, unlocks and settings are saved in `localStorage`; a match in progress is not.

## Train Dispatcher

A minimalist railway network game. Stations of different shapes appear around a growing city, and passengers appear at them wanting a station of a given shape (the small shape beside the station). Draw lines between stations, and trains carry passengers there. Everything on the map is simulated: each passenger is routed over the actual lines and boards only a train that takes them toward their destination. Points only.

### How to play

| Action | Mouse or touch |
| --- | --- |
| Draw a new line | Drag from a station across other stations. Drag back over the last station to undo it. End on the first station for a loop |
| Extend a line | Drag the bar at either end of the line |
| Insert a station | Drag a stretch of track onto a station |
| Line or station details | Tap it |

The line panel lists the stations (each can be removed), the trains and how full they are, and buttons to add or remove a train, fit a carriage, reverse the trains, make or open a loop, and delete the line (tap twice). The station panel shows who is waiting, where they are going, whether they have a route yet, how crowded the station is and which lines stop there.

Keys: Space pauses, 1, 2 and 3 set the speed, Esc opens the menu. The game pauses when the tab is hidden or a dialog is open.

### Rules

- Lines run station to station, in seven colours (red, blue, green, yellow, purple, orange, cyan). They can share stations and tracks; a line visits a station once. A line needs two stations, a loop three.
- Trains run on their own, accelerating out of each station, braking into the next and stopping at every station on their line. A plain line turns back at its ends; a loop goes round. Capacity: 6 (standard), 8 (one carriage), 12 (two carriages).
- A passenger boards only a train on one of their best routes: fewest transfers first, then fewest stops, across any number of lines. They get off at a station of their shape (delivered) or to change lines. Routes are rebuilt only when the network changes. A passenger with no route waits; if an edit leaves a rider without a route, they get off at the next stop.
- Removing a train or deleting a line drops its riders at the station ahead, where they wait.
- Crowding: 7 waiting is crowded (yellow), 10 busy (red, pulsing), 14 critical. A critical station starts a 30-second countdown that winds back at half speed once the station is below 14 again. When a countdown runs out, the game is over.
- Start: 2 lines, 3 trains, 1 bridge or tunnel token and 1 carriage (on most maps). A locomotive arrives every week (every 2 weeks in Metropolis). Every 5 weeks you choose one of three upgrades: +1 line, +1 train, +1 bridge or tunnel token, a carriage, faster trains, or shorter stops.
- A week is 30 seconds at 1× speed. Speeds: pause, 1×, 2×, 3×.

### Scoring

| Source | Points |
| --- | --- |
| Delivery | 10 |
| Combo | Deliveries within 3 seconds of each other build a combo. Each step adds 2 to a delivery, up to +10 |
| Efficiency | At the end of each week: 25 × the share of station time spent below crowded |

### Maps

| Map | What makes it different |
| --- | --- |
| Small Town | Beginner. Open ground, slow growth, one pond |
| Coastal City | A river splits the city and the sea closes the east. Bridges cost tokens, so crossings are scarce |
| Industrial City | Stations far apart, heavier demand, and a ridge that only tunnels get through |
| Metropolis | Dense blocks, a downtown with almost double demand, closed zones, and fewer trains |
| Megacity | Large: river, ridge, closed yards that funnel lines through gaps, a busy centre and quiet suburbs (half demand) |

The city grows outward from a starting area, so obstacles come into play over the first weeks.

### Modes

- **Endless**: play until the network overflows. Best score per map is kept.
- **Challenges**: First Route, Busy City, No Overcrowding, Limited Resources, Express Network and Megacity Rush, each with a bronze, silver and gold result. Goals and medal limits are in `src/train-dispatcher/data/challenges.ts`.
- **Daily Network**: one seeded map per date, the same for everyone. Replay it as often as you like; your best score that day is kept.

Statistics (deliveries, best score, longest survival, most stations and trains, best per map, challenge medals, daily records) and eight achievements are saved in `localStorage`, with theme (light, dark or system), motion, sound and music settings. Reduced motion follows the system setting unless changed.

### Tests

`src/train-dispatcher/tests` covers line editing, trains, boarding, transfers, crowding, upgrades, daily maps and saved records, and plays thousands of short automated games that check every passenger is accounted for exactly once, no train stalls, and every passenger who can reach their destination gets there once new passengers stop.

## Project layout

| Folder | Contents |
| --- | --- |
| `src/app` | One folder per page, and the shared layout |
| `src/hub` | The main menu. Add a new game's card to `GAMES` in `HubMenu.tsx` |
| `src/game`, `src/store`, `src/components` | Minefield: rules, state, interface |
| `src/sea-battlefield` | Sea Battlefield: rules, ship placement and the AI (`lib`), state (`store`), interface (`components`, `hooks`) |
| `src/blackjack` | Blackjack: the engine (`lib`, pure functions), state (`store`), interface (`components`, `hooks`), tests (`tests`) |
| `src/arcana-deck` | Arcana Deck: the engine (`engine`, pure functions with a seeded random generator), content (`data`), state (`store`), interface (`components`, `hooks`), tests (`tests`) |
| `src/plinko` | Plinko: pegboard layout, scoring and the Matter.js world (`lib`, no UI), state (`store`), interface (`components`, `hooks`), canvas drawing (`lib/renderer.ts`), tests (`tests`) |
| `src/singapore-mahjong` | Singapore Mahjong: rules, scoring and AI (`engine`, pure functions with a seeded random generator), ruleset and level data (`data`), state (`store`), interface (`components`, `hooks`), tests and full-round simulations (`tests`) |
| `src/train-dispatcher` | Train Dispatcher: the simulation (`engine`, pure functions with a fixed timestep and a seeded random generator), canvas drawing (`render`), maps, challenges and achievements (`data`), state (`store`), interface (`components`, `hooks`), tests and headless simulations (`tests`) |
| `src/lib` | Shared sound effects and storage keys, and Minefield's theme list |

Sounds are synthesized in the browser, so there are no audio files.
