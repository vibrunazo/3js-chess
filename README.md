# 3js-chess

A battle chess game for children who can't read yet. Sail from island to island, attack each village, and watch the
pieces fight it out when one takes another. It runs in the browser, on computers, tablets and phones.

![A little dragon breathes fire at a pawn in a top hat](docs/dragon.jpg)

| | |
|---|---|
| ![The map with the island of the undead](docs/map.jpg) | ![A game with hats won from treasure chests](docs/board.jpg) |

## The game

- **Five villages:** humans, orcs and goblins, undead, the ice village, and the dragons' volcano. Each has its own six
  characters, board, music, way of walking and way of fighting.
- **Opponents that start out hopeless and slowly get better.** Every village has three stars, and each star is a
  stronger opponent. The first one mostly moves at random; the last one takes some beating.
- **Beat a village and you can play as its army.** You start as the humans.
- **Coins and hats.** Captures and finished games give coins, also when you lose. Coins open treasure chests, and chests hold
  silly hats for your pawns.
- **No reading.** Everything is pictures, sounds and a pointing hand. Tap a piece to see where it can go, or drag it.
- **Gentle.** You can take moves back and ask for a hint, there is no clock, and a hopeless opponent gives up by itself.

### For grown-ups

The game keeps an Elo rating that it never shows. To see it, open the browser's console and type `chessProgress().elo`.
`chessProgress()` shows everything it remembers. Progress is saved in the browser; to start over, type
`localStorage.removeItem('3js-chess')` and reload.

The pawn button at the top puts the usual chess symbols above the characters.

## Run it

```
npm install
npm run dev
```

`npm run build` writes a plain website to `dist/`, which any web server can host. `npm run build:page` writes one to
`dist-page/` for hosts that don't serve `.glb` files: it packs the models as text. `npm test` runs the tests, and
`npm run ladder` lets the engine's strengths play each other.

### Your own sounds

Sounds you may use but not share, for example from a paid service, go in `private/sounds/`. Git ignores that folder. Name them
like the ones in `public/audio/sfx/`: `chicken_1.mp3`, `chicken_2.mp3` and so on, with as many takes as you like. The game then
plays them instead of the free ones, in `npm run dev` and in `npm run build:private`, which writes to `dist-private/`.
`npm run build` always leaves them out, so its result is safe to put online.

`tools/audio/pack_private.py` turns recordings into such files, as loud as the free sound they replace.

## How it is made

| | |
|---|---|
| `src/engine/` | the opponent: [p4wn](https://github.com/douglasbagnall/p4wn) with a layer that makes it play badly on purpose, in a worker |
| `src/game/` | the map, the match, the battles; `villages.js` holds every village as data |
| `src/ui/` | buttons, sheets and rewards |
| `src/progress.js` | stars, coins, hats and the hidden rating |
| `tools/blender/` | scripts that build every character, island and prop in Blender |
| `tools/audio/` | scripts that make the sound effects and cut the music |
| `tools/dev/` | an automatic player and picture tools for testing |

[chess.js](https://github.com/jhlywa/chess.js) is the referee, and [three.js](https://threejs.org) draws it all.

### Add a village

1. Make six characters and an island: copy one of the files in `tools/blender/`, for example `frost.py`, and add the
   island to `islands.py`. Set `KAYKIT` to the folder with the
   [KayKit Complete Collection](https://kaylousberg.itch.io/kaykit-complete) and run them in Blender 5.2:
   `blender -b --factory-startup --python tools/blender/build.py -- frost`
2. Run `node tools/shrink_models.mjs` to make the models small enough for the web.
3. Add an entry to `src/game/villages.js`: colours, strengths, how its people walk, and what each piece does when it captures.
4. Add its tunes to `public/audio/music/` and to the list in `src/audio.js`.

`npm test` checks that nothing is missing.

## Licence

The code is [MIT-0](LICENSE). The models, sounds, music and pictures are [CC0](public/LICENSE-ASSETS.md). Use them for
anything, no credit needed. The libraries it uses keep their own licences, listed in
[THIRD_PARTY.md](public/THIRD_PARTY.md).
