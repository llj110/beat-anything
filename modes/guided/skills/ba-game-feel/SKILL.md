---
name: ba-game-feel
description: Studio handbook for tactile game feel, visual telegraphs, no-text readability, and fair difficulty curves in Beat-Anything Native 3D games.
---

# Beat-Anything Game Feel & Juice Handbook (`ba-game-feel`)

A rhythm-action game feels great in the first 3 seconds only when players **read threats visually without reading instructions** and **feel every beat impact physically**.

## 1. No-Text First-Look Readability (`notext` Gate)
- Hide all HUD words mentally: can a first-time player still understand **where they are**, **what is dangerous**, **when to press**, and **what happened when they pressed**?
- Use universal visual grammar:
  - **Cyan / Gold converging ring** around the player or target = *press Action/Strike when rings meet!*
  - **Pulsing crimson floor strip / expanding red circle** = *danger telegraph — move out or Beat-Dash through it!*
  - **Diegetic 3D meters** (floating 3D Boss HP bar, glowing player weapon charge, thruster heat) directly in the 3D world!

## 2. Tactile Impact & Feedback
- Every beat-synced hit MUST trigger:
  1. `host.registerHit(grade, worldPos, colorHex, lane, timingErrorSec)` (spawns particles, hitsound, combo, Fever gauge);
  2. **Immediate physical reaction** on the target (flash white/emissive for 80ms, recoil/stagger animation, armor chip, or shatter);
  3. **Subtle camera punch** (`host.addShake(0.18..0.38)` on big hits / drops).
- Every miss or player hit MUST have visible consequence (screen/player flash, Sync Shield drop, combo reset — never let an idle player score high or look unaffected!).

## 3. Anti-Dominance & Real Stakes (`antiDominance` Gate)
- Standing completely still or spamming one button MUST fail or take steady shield damage / misses.
- Require genuine spatial reading (dodge hazards, aim/move into zones, or alternate Strike vs Dash) synced to `host.getNotes()` and `host.analysis.beats`.

## 4. Pacing Arc Across the Song
- **Intro (0–15%)**: Safe onboarding telegraph; introduce 1 core mechanic cleanly.
- **Verse / Build**: Layer a second threat type; accelerate beat cadence.
- **Drop (Climax)**: Dramatic environmental transformation (lava floor, phase-2 boss wings, warp speed, collapsing bridges) + elevated reward & intensity.
- **Bridge / Outro**: Brief breather followed by final climax push and clear victory/finale state.
