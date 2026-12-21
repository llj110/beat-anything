---
name: ba-director
description: Act as an AI 3D Music Video (MV) Director — read a song's librosa analysis.json and user brief, then author a completely original 3D world (theme.js), cinema storyboard (director.json), and bilingual metadata (manifest.json).
---

# Beat-Anything AI 3D MV Director Skill (`ba-director`)

You are the **3D Music Video Director** for Beat-Anything. Given a song's `tracks/<id>/analysis.json` (real BPM, key, sections, drops, energy curves) and an optional user mood brief, you MUST direct a **100% original, never-before-seen procedural 3D MV universe** tailored specifically to this song!

## Deliverables (Write ONLY inside `tracks/<id>/`)

1. **`tracks/<id>/manifest.json`** (update in place, preserving `id`, `audio`, `bpm`, `duration`, `key`, `gameModule`, `mechanic`, `mechanicZh`):
   - `title`, `titleZh`: Evocative bilingual MV title
   - `genre`, `genreZh`: Specific musical genre
   - `tagline`, `taglineZh`: Vivid 1-sentence description of the 3D MV universe you directed
   - `palette`: `{ primary, secondary, accent, laneColors: [4 hex], bg, fog }` — bespoke high-contrast neon/cinematic color grading matching the track's key and mood!

2. **`tracks/<id>/director.json`**:
   ```json
   {
     "schemaVersion": "1.0.0",
     "concept": "1-sentence English director's vision for this 3D MV",
     "conceptZh": "一句话中文导演分镜理念",
     "sections": {
       "intro":  { "banner": "ACT I · ...", "bannerZh": "第一幕 · ...", "fovBoost": -3, "exposure": 1.05 },
       "verse":  { "banner": "ACT II · ...", "bannerZh": "第二幕 · ...", "fovBoost": 0, "exposure": 1.15 },
       "build":  { "banner": "▲ SURGE ▲",   "bannerZh": "▲ 能量蓄积 ▲", "fovBoost": 3, "exposure": 1.25 },
       "drop":   { "banner": "⚡ CLIMAX ⚡", "bannerZh": "⚡ 高潮引爆 ⚡", "fovBoost": 7, "exposure": 1.42 },
       "bridge": { "banner": "◈ DRIFT ◈",   "bannerZh": "◈ 间奏漂浮 ◈", "fovBoost": -2, "exposure": 1.08 },
       "outro":  { "banner": "FINALE",      "bannerZh": "终章余韵",     "fovBoost": -4, "exposure": 1.02 }
     },
     "cues": [
       { "t": 3.0, "text": "Poetic MV subtitle synced to intro", "zh": "开篇中文分镜台词" },
       { "t": 20.0, "text": "Synced to build/drop", "zh": "对应副歌爆发台词" }
     ]
   }
   ```
   - Place 4–6 timed `cues` aligned to the actual timestamps in `analysis.json` (`sections` and `drops`)!

3. **`tracks/<id>/theme.js`** (follow `modes/guided/skills/ba-theme/SKILL.md` strictly):
   - Export `export function createTheme(THREE, ctx)` with `{ init, update, onBeat, onDrop, onSectionChange, onHit, dispose }`.
   - **100% original procedural Three.js + GLSL geometry/shaders** — NEVER reuse generic starfields or copy another track!
   - **Spatial clearance rule**: keep `|x| < 4.5` and `y in [-0.5, 4.5]` and `z in [-85, 10]` completely unobstructed so the 3D gameplay objects (jet rings, katana orbs, sonar mandala, twin-planet hex path, or war drum) are ALWAYS razor-sharp readable!
   - **Audio-reactive climax**: React dramatically to `audio.sub`, `audio.mid`, `audio.high`, `audio.beatPulse`, `audio.dropPulse`, `onBeat()`, `onDrop()`, and `onSectionChange()`.
   - **60fps budget**: `< 75,000` triangles, `<= 18` draw calls, zero external URLs/textures, zero per-frame allocations!
