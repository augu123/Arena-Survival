# Procedural props

Props built in code (`artifacts/arena-survival/src/procedural/`) instead of loaded from a GLB.
Approved props are on by default (`PROCEDURAL_DEFAULT` in `arena-props.tsx`). `?proc=none` brings every GLB back; `?proc=crate,...` or `?proc=all` picks the list by hand.

| Prop | Factory | Triangles | Draw calls | Download | GLB it would replace |
|---|---|---|---|---|---|
| crate | `createCrate({ seed, wear, strapColor })` | 3,700 | 4 | about 11 KB of bundled code, textures generated at load | `crate.glb`: 19,988 triangles, 546 KB |

![crate comparison](crate_compare.jpg)

Method: fixed-camera renders of the existing GLB were used as the reference; the crate was rebuilt in the
img2threejs procedural order (blockout, structure, form, material, surface) with one correction pass, and
compared from the same three cameras. The img2threejs gated harness itself was not run.

Status: crate approved 2026-12-12 and on by default; `crate.glb` stays in the repo as the `?proc=none` comparison. Known differences: cleaner and less
organic than the Tripo model, boxier hardware, no baked ambient occlusion.

To add a prop: write a factory returning a `THREE.Group`, register it in `PROCEDURAL` in `arena-props.tsx`,
and add a row and comparison render here.
