# TheoLangevin.github.io

Portfolio of Théo Langevin, an immersive 3D version of it, **Shardstorm**, a 3D arena survival game, **La Poule Traverse**, a small road-crossing game played with fake tokens (/poule/), **Poulaterre**, a hen MMORPG in the making (/poulaterre/), and **Bouclette**, a 3D pet sheep to raise (/bouclette/). Built with [React](https://react.dev), [Vite](https://vite.dev) and [React Three Fiber](https://r3f.docs.pmnd.rs).

## Development

```bash
npm install
npm run dev      # local dev server (portfolio on /, game on /game.html, immersive site on /new, La Poule Traverse on /poule, Poulaterre on /poulaterre, Bouclette on /bouclette)
npm test         # unit tests (game engine, immersive world, La Poule Traverse, Poulaterre, Bouclette)
npm run build    # production build in dist/
npm run preview  # serve the production build locally
```

## Project layout

The site has six pages, each with its own entry point, so the 3D libraries are never loaded by the portfolio.

```
index.html              portfolio page
game.html               game page
new/index.html          immersive version of the portfolio (/new)
poule/index.html        La Poule Traverse (/poule)
poulaterre/index.html   Poulaterre, the hen MMORPG (/poulaterre)
bouclette/index.html    Bouclette, the pet sheep (/bouclette)
src/
├── shared/styles/      design tokens, reset and buttons used by both pages
├── portfolio/
│   ├── main.jsx        entry point
│   ├── App.jsx         page composition
│   ├── content.js      all the text: projects, experiences, skills, links
│   ├── sections/       one component + stylesheet per section
│   ├── styles/         page-wide layout (bento tiles)
│   └── assets/         images
└── game/
    ├── main.jsx        entry point
    ├── GameApp.jsx     3D canvas + interface layered on top
    ├── config/         balance, enemies, upgrades, waves (data only)
    ├── engine/         the simulation: plain JavaScript, no React, no three.js
    │   ├── step.js     advances the world by one frame
    │   └── systems/    player, enemies, weapons, projectiles, pickups, spawner...
    ├── scene/          React Three Fiber components that draw the world
    ├── feedback/       particles, shockwaves, camera shake, event reactions
    ├── audio/          sound effects synthesised with Web Audio
    ├── input/          keyboard, mouse and touch state
    ├── state/          zustand store (screens, HUD, settings) and persistence
    └── ui/             HUD, menus, upgrade picker, touch controls
└── matrix/             the immersive version (/new)
    ├── main.jsx        entry point
    ├── MatrixApp.jsx   boot screen, then the 3D world with its interface on top
    ├── content/        the map of the world: sectors and nodes, built from portfolio/content.js
    ├── boot/           the old computer: self test, link sequence, CRT effects
    ├── world/          React Three Fiber scene (lazy-loaded while the machine boots)
    │   ├── environment/  floor grid, code rain, sky, towers, mist, particles
    │   ├── structures/   one 3D structure per section: projects, log, stack, portals...
    │   ├── player/       first-person movement (physics.js is plain, tested JavaScript)
    │   ├── interaction/  what the visitor looks at, clicks and walks through
    │   ├── shaders/      GLSL of the floor, rain, holograms and portals
    │   └── fx/           bloom and glitches, adaptive quality
    ├── panels/         holographic windows: content, directory, pause menu
    ├── hud/            heads-up display, radar, touch controls
    ├── textmode/       the same content without 3D, for devices without WebGL 2
    ├── audio/          sounds synthesised with Web Audio (no audio files)
    ├── input/          keyboard, mouse capture and touch state
    └── state/          zustand store and the visitor's body (rig)
└── poule/              La Poule Traverse (/poule)
    ├── main.jsx        entry point
    ├── PouleApp.jsx    page layout
    ├── config/         economy, modes, shop catalog, seasons, achievements, levels, timings (data only)
    ├── domain/         the rules: multipliers, fair draws, a round, progression, seasons, saves (pure, tested)
    ├── data/           storage: SQLite (sql.js) in the browser, saved in IndexedDB
    │   ├── store.js      the store contract the service talks to
    │   ├── sqlite/       loader, migrations, every SQL query, SqlDatabase wrapper
    │   ├── memory/       same contract in memory (tests, and fallback without SQLite)
    │   └── persistence/  IndexedDB file and debounced saver
    ├── services/       use cases: play, cash out, buy, equip, reset (the only writer)
    ├── account/        accounts: sync service, cloud contract, Firebase (auth + Firestore)
    ├── state/          zustand stores: the game's UI state, and the account's
    └── ui/             shell (top bar, tab bar, routes), screens (play, shop, ranking, profile), road, sounds
```

### How the game is wired

- **The engine knows nothing about rendering.** `engine/step.js` mutates a plain `world` object from an input (`moveX`, `moveY`, `dash`, aim). That makes it deterministic for a given seed and testable without a browser (`engine/__tests__`).
- **The engine emits events** (`hit`, `kill`, `levelUp`...) instead of playing sounds or spawning particles. `feedback/handleEvents.js` decides how each one looks and sounds.
- **The scene never re-renders during play.** Components read the world inside `useFrame` and write straight into instanced meshes; only the small HUD snapshot goes through the store, ten times a second.
- **Balance lives in `config/`.** Adding an enemy or an upgrade is a new entry in a data file.

### The immersive version (/new)

`/new` opens on an old computer booting, then drops the visitor into a 3D world where every section of the portfolio is a place: the identity core in the middle of the plaza, the projects in the Archive, the experiences in the Log, the skills in the Core, and the links as portals (contact, the game, back to the classic site). Its content comes from `src/portfolio/content.js`, so editing the portfolio updates both versions; `src/matrix/content/profile.js` repeats the few texts written inline in the portfolio's sections, and a test fails if they drift apart.

- Controls: ZQSD or WASD (key positions, so any layout works), mouse to look, E or click to interact, Shift to run, Space to jump, Tab for the directory (fast travel), Esc for the menu, M for sound. On touch screens: left thumb moves, right thumb looks, tap or ACCESS to interact.
- Without WebGL 2, or if the 3D world fails to load, the boot screen offers a text mode with the same content.
- Graphics adapt to the device and step down by themselves when the frame rate drops; the menu can pin a level.
- URL options, handy when developing: `?skipboot` skips the boot sequence, `?skipintro` skips the dive into the world, `?quality=high|medium|low` pins the graphics.

## Deployment

Every push to `main` runs the tests, builds the site and publishes it to GitHub Pages through `.github/workflows/deploy.yml`.

The repository's Pages source must be set to **GitHub Actions** (Settings → Pages → Build and deployment → Source).

### La Poule Traverse (/poule)

A road-crossing game played with fake tokens: pick a bet and a difficulty, the hen crosses lane by lane, each lane raises the multiplier, cash out before a car gets her. It returns 95.5 % of the bets on average, and the page says so, with the visitor's own observed return.

- **Layers, one direction.** `ui → state → services → domain`, and `services → data`. The domain knows nothing about React or storage; the service is the only code that writes to the database; the UI only calls the zustand store.
- **SQLite in the browser.** The database is a real SQLite file run by [sql.js](https://sql.js.org) (WebAssembly), kept in IndexedDB and saved a moment after each write. Its schema is versioned (`data/sqlite/migrations.js`, `PRAGMA user_version`): change it by adding a migration, never by editing one. All SQL lives in `data/sqlite/queries.js`. Money is stored in integer cents, and every bet or payout is written in the same transaction as its round, so a reload cannot lose a bet or pay twice; a round left in progress is resumed on the same road.
- **sql.js comes from cdnjs**, pinned in `data/sqlite/loadSqlJs.js`, so it is not an npm dependency. If it cannot load, the game runs on the in-memory store and says it will not be saved.
- **Progression.** Every lane crossed earns XP (more per lane in harder modes, never more for a bigger bet), which sets the level and the weekly score. Tokens are the only currency: each new level pays a token bonus (level × 10 tokens), achievements pay tokens once, and so do events and seasons. Upgrades change looks and handling, never the odds. A break reminder shows after 30 minutes of play. Migration 4 turned the old feathers into tokens (1 feather = 10 tokens); older saves are converted the same way when they are read.
- **Accounts (Firebase).** Players can sign in with Google to get their progress on every device, a public pseudo and a leaderboard (by level and by best multiplier). The device's SQLite database stays the one the game plays on; the account keeps a copy (a *save*, `domain/save.js`) in Firestore with a revision number. Changes go up a moment after they happen, never during a round; a newer save comes down on sign-in and when the page comes back into focus; when both sides moved since the last sync, the player chooses which to keep. `account/createSyncService.js` holds that logic and is tested against an in-memory cloud. The Firebase SDK is loaded from Google's CDN, pinned in `account/firebase/config.js` with the project's web config (public by design). What protects the data is `firestore.rules`: a save is readable and writable by its owner only, each write must be the next revision, pseudos are unique, and a leaderboard line must match its owner's pseudo and save. Publish the rules from the Firebase console or with `firebase deploy --only firestore:rules`. Without a config (`FIREBASE_CONFIG = null`) the game runs without accounts.
- **Mobile first.** The page is an app: a top bar (level, tokens, account), one screen at a time (Jouer, Boutique, Classement, Profil, kept in the URL hash so the back button works) and a tab bar at thumb height. The play screen never scrolls: figures, the road (which takes the room left), the last rounds and the controls fit one viewport down to an iPhone SE, with safe areas for notches and the home indicator. It installs on the home screen (`public/poule/manifest.webmanifest`, icons) and vibrates on Android. On a computer the same app sits in a phone-width column.
- **Shop.** 50 items, all bought with tokens (hats, neck items, plumages, trails, road themes, confetti palettes, titles shown on the leaderboard, two perks), plus exclusive season rewards. Purchases wait for the round to end. Every item is data in `config/upgrades.js`; the hen's accessories are drawn in `ui/road/sprites.jsx` and road themes are CSS variables in `ui/road/road.css`. A player with less than 200 tokens can take a free refill of 50 tokens, once every 10 minutes.
- **Random events.** After a round (even if a new round has started: an event may interrupt, it is never skipped), now and then (12 % once three rounds have passed since the last one): the wheel of fortune (a few tokens, or a double hen), a tornado that blows in tokens, or a double hen whose next round pays double XP and tokens on every lane, with a twin following on the road. Bonuses only; the odds of a round never change (`config/events.js`, `domain/events.js`, `ui/events/`).
- **Hidden item.** The traffic cone (*Ceci n’est pas un chapeau*) is not listed in the shop: tapping the dressing-room hen five times reveals it, and buying it starts a dance party.
- **Admin stats.** `poule/#admin`, linked from the profile of the admin account only (`config/admin.js`): players (accounts, active 24 h / 7 d / 30 d, sign-ups and activity per day, levels), rounds (return to players against the 95.5 % target, by mode, multipliers, bets), economy, shop, achievements, season claims, and a watch list (returns far above the target, huge wallets). It reads every save (`users/{uid}`, which `firestore.rules` opens to the admin's verified Google address, read only) and counts in the browser (`domain/adminStats.js`). Rounds are the last 1000 of each player.
- **Seasons, leagues and leaderboards.** A big season (`CURRENT_SEASON` in `config/seasons.js`, Saison 1 now) starts everyone at 1000 tokens: any save from an earlier one is reset when read (`seasonReset` in `domain/save.js`), keeping level, items and achievements; players of the beta get the exclusive "Chantier" skin (the hen becomes a traffic cone, cars become bulldozers). Every ISO week (Monday 00:00 UTC) is then settled into league points (PL): 6 × √(weekly XP), capped at 300, plus a rank bonus, minus the league's upkeep; a week without play costs points. PL place the player in 17 divisions, Bronze III to Légende; Maître needs a top-10 week and Légende a first place, whatever the points (`domain/leagues.js`). Each settled week pays the division's reward plus the rank reward (tokens, exclusive items). Boards: the week (with the rival just above you), the daily challenge, leagues, tokens, level, best multiplier. Weekly lines live in `seasons/{week}/entries/{uid}`, daily lines in `daily/{day}/entries/{uid}`.
- **Daily challenge.** Each UTC day: the day's mode (by weekday), a fixed 10-token bet, 3 tries; the best multiplier cashed out counts. The best are paid the next day (`config/daily.js`, `domain/daily.js`).
- **Missions and streak.** Three daily missions, the same for everyone (picked from the date), counted on the day's rounds and paid in tokens; a comeback bonus every day, growing with the streak up to 7 days (`config/missions.js`, `domain/missions.js`, the 🎯 button).
- **Duels.** From a player's profile: both stake the same (25, 100 or 500 tokens), 3 tries in the duel's mode within 24 h, the best multiplier takes both stakes; a tie, refusal or no answer gives stakes back. Duels live in `duels/{id}`, readable and writable by their two players only; each client pays its own side once (`config/duels.js`, `domain/duels.js`, `ui/duels/`).
- **Modes Nuit and Mystère.** Night: lower survival, higher multipliers, cars only visible near the hen. Mystery: a lane's multiplier shows once crossed. Odds are shown for both (`config/modes.js`).
- **Calendar events.** Weekends double XP in Hardcore and Night; in December, a free snowy road and limited Christmas items (`config/calendar.js`). Events never touch the odds.
- **Collection.** Completion in the profile, sets paying tokens once, and a surprise box at a fixed price that gives a cosmetic not owned yet, odds shown by rarity (`config/collection.js`, `domain/collection.js`).
- **Poulaillers and live feed.** Teams of up to 10 whose members' league points add up on their own board (`teams/{id}`), and an "En direct" feed of big cash-outs, full crossings, duel wins and promotions (`feed/{id}`), both on the ranking screen (`ui/social/`).
- **Updates.** The game checks every few minutes whether a newer bundle is online and offers to reload (`ui/layout/UpdateBanner.jsx`).
- **All-in.** The bet goes up to the whole balance ("Tapis", cents included); the payout cap is 10 million tokens.
- **Provably fair.** The road is drawn from a secret seed whose SHA-256 is shown before the round and revealed after it (`domain/fairness.js`).
- **Tests** cover the rules, the draws and the service (`domain/__tests__`, `services/__tests__`), on the in-memory store.

### Poulaterre (/poulaterre)

A hen MMORPG built step by step, in plain JavaScript on a canvas (no React), in `src/poulaterre/`:

```
config.js        settings: database address, name lengths, plumages, starting values
domain/          names and hens (pure, tested)
backend/         firebaseBackend.js (Google sign-in + Realtime Database) and memoryBackend.js (same contract, in memory)
art/             pixel art as text sprites (hen.js) and the code that paints them
game/            the solo progression: levels, skills, the story (quests.js: quests, people, grimoire pages, the Fermier's notes, almanac and letters, chapters, daily chores), the hen's journal (journal.js), the nest (nest.js: eggs, brooding, chicks), saved adventure, the saver
world/           the other hens of the zone (presence.js); the zones: maps as text (basseCour.js, champs.js, silo.js, ferme.js, maison.js) and their registry (zones.js), creatures (creatures.js), tiles, path finding, walking, camera, the simulation (sim.js), drawing (render.js), the HUD (hud.js), the game loop (game.js)
ui/              the screens (app.js), the hen canvas, a tiny DOM helper
__tests__/       unit tests, and a check that database.rules.json matches config.js
```

- **Same accounts as La Poule Traverse.** Same Firebase project and same site, so a player signed in on /poule is signed in here too (signing out signs out of both). The game's data lives in the project's **Realtime Database** (europe-west1), not in Firestore.
- **Rules.** `database.rules.json` protects the data: a hen is read and written by its owner only, names are unique (case aside, through `/noms/{name in lower case}`), and level, XP and grains keep their starting values until the steps that earn them. `/config/ouvert = false` closes the game (written by the admin account only). Publish the rules from the console (Realtime Database → Rules) or with `firebase deploy --only database`.
- **Moving.** The player taps (or clicks) where the hen should go; a path is found around obstacles (8 directions, no corner cutting, deterministic so other devices can recompute it from a start and a goal), then smoothed into straight lines. The map is painted once into a canvas and drawn at a whole-number zoom, 30 images a second, paused when the page is hidden.
- **Solo adventure.** `world/sim.js` runs the Basse-cour without any DOM: grain piles, fox cubs that fight back when attacked, Goupil le Fourbe (aggressive, in the south-east corner), golden feathers in the forest clearings, the old rooster Archibald and his six quests (`game/quests.js`). Levels 1 to 25 and four skills (exploding egg, wing flapping, war cry, feather tornado) are in `game/progress.js`. Progress (level, XP, grains and the adventure as a short JSON string) is saved on the account at most every few seconds by `game/saver.js`; the rules never let a level or XP go down and refuse writes less than a second apart. Foxes are still per player: sharing them comes with multiplayer.
- **Zones and chapters.** Each zone is a text map plus what lives on it, by character (creatures, people, piles, finds, places, buildings, exits). Chapter I is the Basse-cour; chapter II, the Champs de Maïs (a corn maze, Mémé Pintade, rats, crows, Corbak le Noir, the Silo, five pages of the grimoire), opens through the east gate once Goupil is beaten; chapter III, the Silo, three floors joined by ladders (Pépin the mouse, Gaston the glowworm, grey mice, bats, weasels, Dame Fouine, five notes of the Fermier), opens once Corbak is beaten and Mémé Pintade has given the oil. Inside, each floor's grille lifts once all its levers are pulled (kept in the adventure), and the middle floor is dark: only the hen, the lanterns and Gaston give light. Chapter IV, the Ferme Abandonnée (Barnabé the goat, buzzards, alley cats, owls, five pages of the Fermier's almanac), lies east of the Champs once Gaston sends the hen after the Grand-Duc; it is night there (a lighter veil of moonlight), and the Grand-Duc dives on the hen: his shadow shows where he will fall, he cannot be hit in the air. Season 1 ends with the Grain Sacré brought back to Archibald. Season 2 opens with chapter V, the Fermier's house (its door at the Ferme) and its dark cellar: the Fermier walks his rounds with a lantern (`zone.fermier`: the tiles he walks between, how far and how wide he sees) and puts back at the front door any hen he sees outside a basket (`zone.cachettes`); Mistigri the house cat, five letters, sewer rats, spiders, and Brutus the dog, who charges along a red line (the Grand-Duc's dive, on the ground). Walking onto an exit tile changes zone; the adventure saves which zone and tile the hen is on. The world pauses while a dialogue or the journal is open. The **journal** (button under « Poulailler ») lists the quests done chapter by chapter, the titles, the pages and notes read so far and what is left to find, without telling the story ahead. **The nest**: a hen lays an egg every half hour, even while her player is away (up to 12, by the player's clock), broods one at a time for twenty minutes, and the chick that hatches (eight kinds, odds shown) follows her and pecks at her foes (`game/nest.js`, the Nid tab of the journal). **Daily chores**: every person the hen has met offers one chore a day (picked from their list by the date, `dailyOf` in `game/progress.js`), counted from the moment accepted and kept in the adventure for that day; a blue « ! » or « ? » marks them, the tracker shows the one under way, and the story always comes first in a dialogue (the chore stays one tap away).
- **Other hens, live.** Each player's hen is present in her zone at `/zones/{zone}/presents/{uid}` (removed by the server when the connection drops, when the page is hidden, or after 5 minutes without a tap). She is sent as a route, not a stream of positions: where she stands, where she walks to, and the server time, at most once a second; every device finds the same way between the two (deterministic path finding) and walks her along it (`world/presence.js`). Only the player's own zone is listened to. The rules accept a hen only under her own uid, with her account's name and plumage, in a zone of the game, at most every 250 ms. Foxes and the rest are still per player.
- **Offline demo.** On a local server, `/poulaterre/?demo` runs on the in-memory backend: no network, no account.

### Bouclette (/bouclette)

A virtual pet in the spirit of Tamagotchi: a sheep who lives in real time, in plain JavaScript and three.js (no React), in `src/bouclette/`:

```
config.js        all the content and balance: food, crops, knits, tricks, levels, badges, facts (data only)
sim.js, temps.js her life, and the sky: needs, health, growth, absence, weather, seasons (pure, tested)
sheep.js         the 3D model: about 700 independent locks of wool, the face, the animations
monde.js         the places (barn, meadow, vegetable garden) and the light
objets.js        food, tools, clothes, furniture, small animals; formes.js: the helper that builds them; effets.js: particles
jeu.js           the game loop, gestures, care, tricks, photo, progression
parties.js       the four mini-games
ui.js, style.css the interface
audio.js, voix.js synthesised sounds; she repeats the player's voice (nothing is kept or sent)
sauvegarde.js    saves on the device
compte/          the Google account: sync (synchro.js), Firestore (nuage.js), sign-in (compte.js)
```

- **Real time.** `vivre()` moves her life forward by a number of hours; `absence()` replays the time the page was closed, in small steps and at a gentler pace. She never dies: at zero health the neighbour takes her in.
- **Wool is state.** Length, dirt, water, foam and dye are kept per lock (instanced attributes); tools edit the locks around the finger. Growth and dirt computed by the simulation are spread on the locks by `croitre()`.
- **No asset files.** Models, textures and sounds are made by code; the interface's pictures are photos of the 3D objects taken at start-up.
- **Saves** live in `localStorage` (`bouclette.v1`); a code (Réglages → Sauvegarde) moves a game without an account. `migrer()` fills in what an older save lacks.
- **Account (Firebase).** Same Google account as La Poule Traverse and Poulaterre. `compte/synchro.js` keeps the device and `bouclettes/{uid}` in Firestore in step (tested on an in-memory cloud): only the player's gestures count as a change (each stamps `S.gestes` anew), each write is the next revision, and when both sides moved the player chooses. Photos stay on the device. Publish `firestore.rules` for it to work; until then the game says so and keeps saving on the device.
- **Testing by hand.** Réglages → Établi unlocks everything, skips time and forces the season, weather or hour.
