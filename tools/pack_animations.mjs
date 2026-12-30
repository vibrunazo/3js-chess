// Collects the KayKit animation clips the game uses into one animation-only GLB per rig.
//   KAYKIT="<The Complete KayKit Collection>" node tools/pack_animations.mjs
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { resample, quantize, prune, dedup } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readdirSync } from 'node:fs';
import path from 'node:path';

const kit = process.env.KAYKIT;
if (!kit) throw new Error('Set KAYKIT to the folder of The Complete KayKit Collection.');
const pack = readdirSync(kit).find((d) => d.startsWith('KayKit Character Animations'));
const root = path.join(kit, pack, 'Animations', 'gltf');

const CLIPS = {
  Rig_Medium: {
    General: 'Death_A Death_B Hit_A Hit_B Idle_A Idle_B Interact Throw Use_Item Spawn_Air',
    MovementBasic: 'Jump_Full_Short Jump_Idle Running_A Running_B Walking_A Walking_B Walking_C',
    MovementAdvanced: 'Sneaking Crouching Dodge_Backward Crawling',
    CombatMelee: 'Melee_1H_Attack_Chop Melee_1H_Attack_Jump_Chop Melee_1H_Attack_Slice_Diagonal Melee_1H_Attack_Slice_Horizontal Melee_1H_Attack_Stab '
      + 'Melee_2H_Attack_Chop Melee_2H_Attack_Slice Melee_2H_Attack_Spin Melee_2H_Attack_Spinning Melee_2H_Idle Melee_Dualwield_Attack_Chop Melee_Unarmed_Attack_Kick Melee_Unarmed_Attack_Punch_A',
    CombatRanged: 'Ranged_Magic_Raise Ranged_Magic_Shoot Ranged_Magic_Spellcasting Ranged_Magic_Spellcasting_Long Ranged_Magic_Summon',
    Simulation: 'Cheering Lie_Down Lie_Idle Lie_StandUp Push_Ups Sit_Floor_Down Sit_Floor_Idle Sit_Floor_StandUp Waving',
    Special: 'Skeletons_Awaken_Floor Skeletons_Death Skeletons_Idle Skeletons_Taunt Skeletons_Walking',
  },
  Rig_Large: {
    General: 'Death_A Hit_A Idle_A Idle_B',
    MovementBasic: 'Running_A Walking_A',
    CombatMelee: 'Melee_1H_Slash Melee_2H_Slam Melee_Unarmed_Kick Melee_Unarmed_Punch Melee_Unarmed_Smash Melee_Unarmed_Idle',
    Simulation: 'Flexing',
  },
};

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

for (const [rig, files] of Object.entries(CLIPS)) {
  const out = new Document();
  const buffer = out.createBuffer();
  const scene = out.createScene(rig);
  const nodes = new Map();
  for (const [file, names] of Object.entries(files)) {
    const src = await io.read(path.join(root, rig, `${rig}_${file}.glb`));
    const joints = new Set(src.getRoot().listSkins()[0].listJoints());
    if (!nodes.size) { // the skeleton, once
      const copy = (n) => {
        const c = out.createNode(n.getName()).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale());
        nodes.set(n.getName(), c);
        for (const k of n.listChildren()) if (joints.has(k)) c.addChild(copy(k));
        return c;
      };
      scene.addChild(copy([...joints].find((j) => !joints.has(j.getParentNode()))));
    }
    for (const name of names.split(' ')) {
      const a = src.getRoot().listAnimations().find((x) => x.getName() === name);
      if (!a) throw new Error(`${rig}_${file}: no clip ${name}`);
      const clip = out.createAnimation(name);
      for (const ch of a.listChannels()) {
        const node = nodes.get(ch.getTargetNode()?.getName());
        const p = ch.getTargetPath();
        if (!node || p === 'scale') continue;
        const s = ch.getSampler();
        const values = s.getOutput().getArray();
        if (p === 'translation') { // bones that never leave their rest place need no track
          const rest = node.getTranslation();
          if (values.every((v, i) => Math.abs(v - rest[i % 3]) < 1e-3)) continue;
        }
        const time = out.createAccessor().setBuffer(buffer).setType('SCALAR').setArray(s.getInput().getArray().slice());
        const data = out.createAccessor().setBuffer(buffer).setType(s.getOutput().getType()).setArray(values.slice());
        const sampler = out.createAnimationSampler().setInput(time).setOutput(data).setInterpolation(s.getInterpolation());
        clip.addSampler(sampler).addChannel(out.createAnimationChannel().setTargetNode(node).setTargetPath(p).setSampler(sampler));
      }
    }
  }
  await out.transform(resample({ tolerance: 2e-4 }), dedup(), prune({ keepLeaves: true }));
  const dest = `public/models/${rig.toLowerCase()}.glb`;
  await io.write(dest, out);
  const bytes = (await io.writeBinary(out)).length;
  console.log(dest, `${Math.round(bytes / 1024)} KB`, out.getRoot().listAnimations().length, 'clips');
}
