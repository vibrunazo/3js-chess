import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// Sounds that may not be shared live in private/sounds/ (not in git), named like the free ones in public/audio/sfx/:
// <name>_<number>.mp3. The game plays them instead of the free ones. They are used by `npm run dev` and by
// `npm run build:private`, never by `npm run build`, whose result can be put online.
const PRIVATE = 'private/sounds';
const own = () => {
  const takes = {}; if (existsSync(PRIVATE)) for (const f of readdirSync(PRIVATE)) { const name = /^(\w+)_\d+\.mp3$/.exec(f)?.[1]; if (name) (takes[name] ??= []).push(f); }
  return takes;
};

// Some hosts serve only common file types, and no .glb. `npm run build:page` packs each model as text in a .json file,
// which src/game/assets.js unpacks, and writes to dist-page/. Everything else is as in `npm run build`.
const asText = (dir) => {
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.glb'))) {
    writeFileSync(`${dir}/${f.replace('.glb', '.json')}`, JSON.stringify({ glb: readFileSync(`${dir}/${f}`, 'base64') })); rmSync(`${dir}/${f}`);
  }
};

export default defineConfig(({ command, mode }) => {
  const mine = command === 'serve' || mode === 'private', page = mode === 'page', dir = mode === 'private' ? 'dist-private' : page ? 'dist-page' : 'dist';
  return {
    base: './', // works from any folder, also from GitHub Pages
    worker: { format: 'es' },
    define: { PRIVATE_SOUNDS: JSON.stringify(mine ? own() : {}), MODELS_AS_TEXT: page },
    build: { outDir: dir, target: 'es2022', chunkSizeWarningLimit: 1500 },
    plugins: [{ name: 'private-sounds', apply: 'build', closeBundle() { if (mine && existsSync(PRIVATE)) cpSync(PRIVATE, `${dir}/${PRIVATE}`, { recursive: true }); } },
      { name: 'models-as-text', apply: 'build', closeBundle() { if (page) asText(`${dir}/models`); } }],
  };
});
