# Arena Survival

three.js / React survival shooter. The game lives in `artifacts/arena-survival`
(`pnpm install`, then `pnpm run dev`, port 5173). This repository is the source of truth.

## Working rules (added 2026-12-12)

- **Spec first.** A short spec and its acceptance checks before code or assets. One system at a time.
- **GitHub-first.** Changes land by branch and pull request. The PC pulls only to run and test.
- **Verify by looking.** Each graphics change is checked with fixed-camera screenshots (Playwright)
  against reference images. Report "visually checked" separately from "ran without errors".
- **Author is never reviewer.** A review comes from a model or session that did not write the change.
- **Assets.** GLBs are compressed with meshopt and WebP before commit. Every glob-discovered model
  keeps its procedural fallback. Triangle budgets are set per tier before generation.
- **Asset order.** Tier 2 (characters, pickups) before Tier 3 (atmosphere).
- **Approval gate.** New or regenerated models are shown as renders and approved before they are wired in.
- **Art direction is numeric.** Sun angle and colour, fog, exposure and palette for the brutalist
  sci-fi look live in one file; change that file, not scattered constants.
- **Procedural props.** Hard-surface props (crates, vents, panels) may be tried as code with
  img2threejs (Apache-2.0), one prop first. Characters and creatures stay generated meshes.
- **Combat feel.** Wind-up and recovery frames, hit-stop, tiered knockback, enemies attack in turns.
  Effects come from meshes and shaders before particles. Shake and flash sit behind a settings toggle.
- **Testing.** A debug panel and URL parameters jump straight to a wave or boss.
- **Dependencies.** Before adding a package or tool: check its licence, age and last release, and pin the version.
- **Secrets.** `.env*` files are never printed, copied or committed.
