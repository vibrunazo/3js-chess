# The website

The game is online at **<https://akadres.netlify.app/>**. It is free to play, needs no account, and works on computers, tablets
and phones.

| | |
|---|---|
| Host | [Netlify](https://www.netlify.com), project `akadres` |
| Branch | `master` |
| Build command | `npm run build` |
| Published folder | `dist/` |

## Updating it

Push to `master`. Netlify builds the new version and puts it online by itself, usually in under a minute. If a build fails, the
version before it stays online.

`npm run build` and then `npm run preview` shows the same build on your own computer first.

## Good to know

- The website has the free (CC0) sounds. Your own sounds from `private/sounds/` are not in git, so Netlify never sees them.
- Progress is saved in the browser. Each device has its own, and the website doesn't share it with the Android app or with
  `npm run dev`.
- The game needs no server of its own: `dist/` is a plain website, and `base: './'` in `vite.config.js` lets it run from any
  address or folder. `npm run build:page` is for hosts that don't serve `.glb` files; Netlify does, so it isn't needed here.
