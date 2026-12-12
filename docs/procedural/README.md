# Procedural props

Props built in code (`artifacts/arena-survival/src/procedural/`) instead of loaded from a GLB.
They are off by default. Add `?proc=crate` (comma-separated names, or `?proc=all`) to the game URL to swap them in.

| Prop | Factory | Triangles | Draw calls | Download | GLB it would replace |
|---|---|---|---|---|---|
| crate | `createCrate({ seed, wear, strapColor })` | 3,700 | 4 | about 11 KB of bundled code, textures generated at load | `crate.glb`: 19,988 triangles, 546 KB |

![crate comparison](crate_compare.jpg)

Method: fixed-camera renders of the existing GLB were used as the reference; the crate was rebuilt in the
img2threejs procedural order (blockout, structure, form, material, surface) with one correction pass, and
compared from the same three cameras. The img2threejs gated harness itself was not run.

Status: awaiting approval. Until approved the GLB stays the default. Known differences: cleaner and less
organic than the Tripo model, boxier hardware, no baked ambient occlusion.

To add a prop: write a factory returning a `THREE.Group`, register it in `PROCEDURAL` in `arena-props.tsx`,
and add a row and comparison render here.
