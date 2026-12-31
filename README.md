# 3js-chess

A battle chess game that plays like an action anime, for children who can't read yet. Fly from island to island, challenge
each king, and watch the pieces fight it out when one takes another: sword duels, energy beams, meteor kicks. It runs in the
browser, on computers, tablets and phones.

**[Play it here: akadres.netlify.app](https://akadres.netlify.app/)**

![A bishop fires an energy beam at a goblin](docs/beam.jpg)

| | |
|---|---|
| ![The king faces the undead on the map](docs/map.jpg) | ![A game against the orcs](docs/board.jpg) |
| ![A pawn with spiky hair knocks a dragon into the air](docs/fight.jpg) | ![A side mission: a rook and a king corner the enemy king](docs/missions.jpg) |

## The game

- **Five villages:** humans, orcs and goblins, undead, the ice village, and the dragons' volcano. Each has its own six
  characters, board, music, way of walking and way of fighting. The map shows all of them at once: crossed swords where you
  can attack, a lock where you can't yet.
- **Opponents that start out hopeless and slowly get better.** Every village has three stars, and each star is a
  stronger opponent. The first one mostly moves at random; the last one takes some beating.
- **Beat a village and you can play as its army.** You start as the humans.
- **Captures are fights, and every two characters have their own.** A knight takes a goblin in another way than a skeleton,
  and a dragon does it differently again: 750 fights to discover. Now and then one ends in a joke. A tap speeds them up.
- **Checkmate is the big one.** The piece that gives it brings the king down, each kind in its own scene, and takes the crown.
  Every village's king has a last stand of his own.
- **Side missions.** On the training arena beside the first village, eight short lessons teach how to end a game and how to win
  a queen: mate with two rooks, a queen, one rook or two bishops, a mate in one or two moves, a pawn that becomes a queen, a
  knight's fork, a skewer and a pin. Each has three rounds. In the endings the squares where the king can still run glow red.
  A round that goes wrong can be taken back, and every finished mission gives the next belt. They are optional.
- **Coins and gear.** Captures and finished games give coins, also when you lose. Coins open treasure chests, and chests hold
  gear for your pawns: demon masks, halos, a comet's tail.
- **No reading.** Everything is pictures and sounds; the big letters in a fight are only there to look good. Tap a piece to see
  where it can go, or drag it. A mark behind a piece shows through it, and can be tapped there.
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

### On the web

The game is online at <https://akadres.netlify.app/>. Netlify builds it from the `master` branch, so a push to `master` updates it.
[docs/website.md](docs/website.md) says how that works.

### As an Android app

[Capacitor](https://capacitorjs.com) packs the game into an app that runs full screen and needs no internet. With a JDK 21 and the
Android SDK installed (`JAVA_HOME` and `ANDROID_HOME` point to them):

```
npm run build:apk
```

The app is then in `android/app/build/outputs/apk/release/`. A path after `--` copies it there: `npm run build:apk -- chess.apk`.
`npm run build:apk:private` makes one with your own sounds (see below), for your own phone only.

Android installs an update over the old app, and keeps the progress, only if the same key signed both. Put yours in
`private/android/signing.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`) and keep a copy of it somewhere
safe. Without that file, the debug key of your computer signs the app.

### Your own sounds

Sounds you may use but not share, for example from a paid service, go in `private/sounds/`. Git ignores that folder. Name them
like the ones in `public/audio/sfx/`: `beam_1.mp3`, `beam_2.mp3` and so on, with as many takes as you like. The game then
plays them instead of the free ones, in `npm run dev` and in `npm run build:private`, which writes to `dist-private/`.
`npm run build` and `npm run build:apk` always leave them out, so their results are safe to share.

`tools/audio/pack_private.py` turns recordings into such files, as loud as the free sound they replace.

## How it is made

| | |
|---|---|
| `src/engine/` | the opponent: [p4wn](https://github.com/douglasbagnall/p4wn) with a layer that makes it play badly on purpose, in a worker |
| `src/game/` | the map (`atlas.js` lays it out), the match, the battles; `villages.js` holds every village as data |
| `src/game/fights/` | what fights are made of: defences, tricks, finishing moves and exits; `mates.js` has the scenes for checkmate; `book.js` says who gets what |
| `src/game/scenery.js` | lets trees, rocks and houses duck when they stand in front of a fight |
| `src/game/heroes/` | turns the characters into anime fighters when they load: new builds, faces, hair, capes and weapons |
| `src/game/anime.js`, `toon.js` | the drawn look: ink outlines, flat shading, auras, beams, speed lines, sound words |
| `src/engine/endings.js`, `tactics.js` | solve the side missions completely, so that a hint is always right and the lone king runs as well as it should |
| `src/game/missions.js`, `drill.js`, `arena.js` | the side missions: their positions, their rules, and the place where they are fought |
| `src/ui/` | buttons, sheets and rewards |
| `src/progress.js` | stars, coins, gear and the hidden rating |
| `android/`, `capacitor.config.js` | the Android app around the game; `src/phone.js` is what the game does only there |
| `art/` | the Blender files of every character, island and prop; [its readme](art/README.md) says what they hold |
| `tools/blender/` | the scripts that build them, and the game's models, from KayKit's parts |
| `tools/audio/` | scripts that make the sound effects and cut the music |
| `tools/dev/` | an automatic player and picture tools for testing; `fights.mjs` plays any fight and draws it as a strip, `mates.mjs` does it with real checkmates |

[chess.js](https://github.com/jhlywa/chess.js) is the referee, and [three.js](https://threejs.org) draws it all.

### Add a village

1. Make six characters and an island: copy one of the files in `tools/blender/`, for example `frost.py`, and add the
   island to `islands.py`. Set `KAYKIT` to the folder with the
   [KayKit Complete Collection](https://kaylousberg.itch.io/kaykit-complete) and run them in Blender 5.2:
   `blender -b --factory-startup --python tools/blender/build.py -- frost`
2. Run `node tools/shrink_models.mjs` to make the models small enough for the web.
3. Add an entry to `src/game/villages.js`: colours, strengths, how its people walk, and what their blows shine with.
   Then its fights: in `src/game/fights/`, five defences and the king's last stand in `answers.js`, and who does what to whom in `book.js`.
4. Say in `src/game/heroes/cast.js` what each of the six wears and carries. While `npm run dev` runs,
   `/tools/dev/lineup.html` shows them side by side.
5. Add its tunes to `public/audio/music/` and to the list in `src/audio.js`.

`npm test` checks that nothing is missing. The map finds room for the new island by itself (`src/game/atlas.js`); once there are
too many for the screen, it scrolls. `src/game/annex.js` is for things that aren't villages: what it describes gets a small
islet of its own beside the first one.

### Add a side mission

Add an entry to `src/game/missions.js`: who fights, the goal, and the starting positions of its three rounds. `npm test`
checks that every one of them can be won, and in as many moves as it gives. There is one belt for every mission, so add a
colour to `BELTS` too.

## Licence

The code is [MIT-0](LICENSE). The models, sounds, music and pictures are [CC0](public/LICENSE-ASSETS.md). Use them for
anything, no credit needed. The libraries it uses keep their own licences, listed in
[THIRD_PARTY.md](public/THIRD_PARTY.md).
