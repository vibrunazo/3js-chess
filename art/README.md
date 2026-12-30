# Blender files

One file for each of the 30 characters and five islands, and one with all props. They were made for Blender 5.2.

- **Every part is an object of its own**, named after what it is: a head, a helmet, a tree. Characters are skinned to the KayKit
  skeleton (`rig`), so they can be posed.
- **Colours** are painted on the corners of the faces, in the colour attribute `Col`. There are no textures. Three materials
  matter to the game: `team` gets the owner's colour, which is why it is white or grey here, `glow` shines, and `paint` is the rest.
- **Props** stand in rows, each under an empty with its name. The empty only gives it a place in this file.

## What you see in the game is more than this

The game turns the characters into anime fighters when it loads them: longer legs, smaller heads, new faces, hair, capes and
weapons. That happens in code, in `src/game/heroes/`, and so do the ink outlines and flat shading (`src/game/toon.js`). These
files hold the characters before that step.

The winter village loses its gingerbread house there and gets a fortress of ice (`src/game/lands.js`), and the gear from the
treasure chests is made in `src/game/gear.js`. The silly hats in `props.blend` are from an earlier version of the game.

The moves aren't in these files: they come from KayKit's animation library, see `tools/pack_animations.mjs`.

## Change one

Save the file, then make the game's model from it and pack it:

```
blender -b --factory-startup --python tools/blender/export.py -- humans_pawn
node tools/shrink_models.mjs humans_pawn
```

The scripts in `tools/blender/` made these files. Running them again overwrites changes made by hand.

The characters and islands are built from parts of the
[KayKit Complete Collection](https://kaylousberg.itch.io/kaykit-complete) by Kay Lousberg (CC0). Like all art of the game, these
files are CC0.
