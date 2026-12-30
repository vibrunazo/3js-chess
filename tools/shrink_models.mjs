// node tools/shrink_models.mjs [name ...]: packs public/models/*.glb about four times smaller (rounded coordinates,
// meshopt compression). Materials keep their names: the game tells paint, team and glow apart by them.
// Run it after building models; it leaves files alone that are already packed.
import { Logger, NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readdirSync, statSync } from 'node:fs';

const DIR = new URL('../public/models/', import.meta.url), path = (f) => decodeURIComponent(new URL(f, DIR).pathname).replace(/^\/(\w:)/, '$1');
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const want = process.argv.slice(2);
let before = 0, after = 0, n = 0;
for (const f of readdirSync(path('.')).filter((f) => f.endsWith('.glb') && (!want.length || want.some((w) => f.startsWith(w))))) {
  const doc = await io.read(path(f)); doc.setLogger(new Logger(Logger.Verbosity.ERROR));
  if (doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) continue;
  before += statSync(path(f)).size;
  await doc.transform(prune({ keepLeaves: true, keepAttributes: true }), dedup({ propertyTypes: [PropertyType.ACCESSOR] }), weld(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8 }));
  await io.write(path(f), doc); after += statSync(path(f)).size; n++;
}
console.log(`${n} models, ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`);
