---
name: ba-theme
description: Author a breathtaking, high-FPS procedural Three.js 3D world theme for a Beat-Anything rhythm track.
---

# Beat-Anything 3D Theme Authoring Skill (`ba-theme`)

## Contract
Write an ES module at `tracks/<id>/theme.js` exporting `export function createTheme(THREE, ctx)`.

`ctx` provides:
- `scene`: `THREE.Scene` (the 4-lane neon highway sits along `x in [-3.4, 3.4]`, `y = 0`, `z in [-86, +6]`, camera at `(0, 5.2, 8.6)` looking toward `(0, 0.85, -18)`)
- `camera`: `THREE.PerspectiveCamera`
- `palette`: `{ primary, secondary, accent, laneColors, bg, fog }` from `manifest.json`
- `manifest`: track metadata
- `analysis`: librosa analysis (`meta`, `sections`, `drops`, `beats`)

Return an object with:
- `init(scene, camera, analysis)`: create procedural 3D environment around and above the highway.
- `update(dt, songTime, audio, sectionLabel, comboState)`: animate smoothly at 60fps.
  - `audio = { sub, mid, high, rms, beatPulse, dropPulse }` (all normalized 0..1)
  - `sectionLabel`: `'intro' | 'verse' | 'build' | 'drop' | 'bridge' | 'outro'`
  - `comboState = { combo, fever, state }`
- `onBeat(beat)`: discrete beat impact trigger (pulse monuments, light pillars, rings, lanterns).
- `onDrop(drop)`: dramatic visual transformation / climax surge!
- `onSectionChange(section)`: shift sky/fog/emissive atmosphere per musical section.
- `onHit(lane, grade, worldPos)`: optional theme reaction when a note is hit.
- `dispose()`: clean up created geometries/materials if needed.

## Visual Excellence & Safety Rules (MANDATORY)
1. **Zero external URLs or textures**: 100% procedural Three.js geometry, lights, `CanvasTexture` (optional), `Points`, `InstancedMesh`, and `MeshStandardMaterial` / `MeshBasicMaterial` with strong emissive/additive glow.
2. **Keep the 4-lane highway unobstructed**: Never place solid geometry inside `|x| < 4.5` and `y in [-0.5, 4.2]` and `z in [-85, 10]`, so incoming notes are ALWAYS crystal clear! Overhead arches/gates must have clearance `y >= 5.2`.
3. **Rich depth & motion**: Build layered foreground/midground/background silhouettes along both sides (`|x| >= 5.5` to `60`) and sky/horizon (`z = -90` to `-180`), scrolling/recycling smoothly in `+z` at highway speed so the player feels exhilarating forward momentum!
4. **Audio-reactive architecture**: At least 3 distinct visual systems must react visibly to `audio.sub`, `audio.mid`, `audio.high`, `audio.beatPulse`, and `audio.dropPulse`.
5. **60fps budget**: Keep total draw calls low (use `InstancedMesh` or merged groups; total triangles < 80k; no per-frame geometry allocation!).
6. **Zero runtime errors**: Guard every array access; never assume `analysis.drops` is non-empty.
