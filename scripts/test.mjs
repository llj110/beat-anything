#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { verifyChartMath } from '../harness/evaluation/verify-chart-math.mjs';
import { BeatEnv } from '../harness/agent-api/js/BeatEnv.mjs';
import { BeatDuelEnv, ARENAS } from '../harness/bench/DuelEngine.mjs';
import { createAgentRoster } from '../harness/bench/Agents.mjs';
import { TankWarsEngine } from '../harness/arenas/TankWarsEngine.mjs';
import { SoccerEngine } from '../harness/arenas/SoccerEngine.mjs';
import { GauntletEngine } from '../harness/arenas/GauntletEngine.mjs';
import { decideTankAction, decideSoccerAction, decideGauntletAction } from '../harness/arenas/Commanders.mjs';
import { parseDirectiveJson } from '../harness/arenas/LLMCommander.mjs';
import { analyzeAudioBuffer } from '../harness/core/sdk/BrowserBeatAnalyzer.js';
import { exportTrack } from '../harness/pipeline/Exporter.mjs';

const ROOT = process.cwd();
let checks = 0;

function checkSyntax(filePath) {
  const res = spawnSync(process.execPath, ['--check', filePath], { encoding: 'utf8' });
  assert.equal(res.status, 0, `Syntax error in ${filePath}:\n${res.stderr}`);
  checks++;
}

// 1. JS syntax checks across harness, SDK, BYOS, ModEngine, Exporter, and BeatHub
const jsFiles = [
  'harness/cli/ba.mjs',
  'harness/core/choreograph.mjs',
  'harness/core/sdk/BeatSDK.js',
  'harness/core/sdk/BeatAudioFX.js',
  'harness/core/sdk/BrowserBeatAnalyzer.js',
  'harness/pipeline/AgentRunner.mjs',
  'harness/pipeline/StudioPipeline.mjs',
  'harness/pipeline/ModEngine.mjs',
  'harness/pipeline/Exporter.mjs',
  'harness/evaluation/verify-chart-math.mjs',
  'harness/evaluation/verify-v2.mjs',
  'harness/agent-api/js/BeatEnv.mjs',
  'harness/agent-api/baselines/arena.mjs',
  'harness/bench/DuelEngine.mjs',
  'harness/bench/Agents.mjs',
  'harness/bench/Tournament.mjs',
  'harness/arenas/TankWarsEngine.mjs',
  'harness/arenas/SoccerEngine.mjs',
  'harness/arenas/GauntletEngine.mjs',
  'harness/arenas/Commanders.mjs',
  'harness/arenas/LLMCommander.mjs',
  'harness/arenas/ArenaBench.mjs',
  'beathub/hub.js',
  'beathub/arena.js',
  'beathub/spectate.js',
  'scripts/test.mjs',
];
for (const rel of jsFiles) checkSyntax(path.join(ROOT, rel));

// 2. Validate Style Packs, Guided Mode, & Modular Studio Skills
const spDir = path.join(ROOT, 'modes/style-packs');
const packFiles = fs.readdirSync(spDir).filter((f) => f.endsWith('.json')).sort();
assert.ok(packFiles.length >= 9, `Expected >= 9 Style Packs, found ${packFiles.length}`);
for (const f of packFiles) {
  const sp = JSON.parse(fs.readFileSync(path.join(spDir, f), 'utf8'));
  assert.ok(sp.id && sp.name && sp.palette && Array.isArray(sp.artRules), `Invalid style pack: ${f}`);
  checks++;
}
const staticPacks = JSON.parse(fs.readFileSync(path.join(ROOT, 'style-packs.json'), 'utf8'));
assert.equal(staticPacks.packs.length, packFiles.length, 'style-packs.json out of sync with modes/style-packs');

assert.ok(fs.existsSync(path.join(ROOT, 'modes/guided/SKILL.md')), 'Missing modes/guided/SKILL.md');
const skillDirs = fs.readdirSync(path.join(ROOT, 'modes/skills')).filter((d) => fs.existsSync(path.join(ROOT, 'modes/skills', d, 'SKILL.md')));
assert.ok(skillDirs.length >= 5, `Expected >= 5 modular studio skills, found ${skillDirs.length}`);
checks += 2;

// 3. Validate Registry + all standalone games (2D & Three.js 3D)
const reg = JSON.parse(fs.readFileSync(path.join(ROOT, 'registry.json'), 'utf8'));
assert.ok(Array.isArray(reg.tracks) && reg.tracks.length >= 23, `Expected >= 23 tracks, found ${reg.tracks?.length}`);

for (const tr of reg.tracks) {
  const dir = path.join(ROOT, 'tracks', tr.id);
  for (const req of ['manifest.json', 'analysis.json', 'chart.json', 'design/blueprint.json', 'game/index.html', 'game/main.js', 'qa/verification.json', 'qa/preview.gif']) {
    assert.ok(fs.existsSync(path.join(dir, req)), `Missing ${tr.id}/${req}`);
  }
  for (const gf of fs.readdirSync(path.join(dir, 'game')).filter((f) => f.endsWith('.js'))) {
    checkSyntax(path.join(dir, 'game', gf));
  }

  const html = fs.readFileSync(path.join(dir, 'game/index.html'), 'utf8');
  const mainJs = fs.readFileSync(path.join(dir, 'game/main.js'), 'utf8');
  assert.ok(!html.includes('href="/beathub/"'), `${tr.id}/game/index.html uses root-relative /beathub/`);
  assert.ok(!mainJs.includes("'/harness/core/sdk/BeatSDK.js'"), `${tr.id}/game/main.js uses root-relative /harness/`);

  const analysis = JSON.parse(fs.readFileSync(path.join(dir, 'analysis.json'), 'utf8'));
  const chart = JSON.parse(fs.readFileSync(path.join(dir, 'chart.json'), 'utf8'));
  const math = verifyChartMath(analysis, chart);
  assert.ok(math.sync.pass, `${tr.id} failed beat sync (${math.sync.syncRate}%)`);
  assert.ok(math.groundTruth.pass, `${tr.id} failed counterfactual groundTruth (Δ=${math.groundTruth.deltaPct}%)`);
  checks += 2;
}

// 4. BrowserBeatAnalyzer (BYOS) synthetic 120 BPM AudioBuffer test
{
  const sr = 22050;
  const sec = 16;
  const pcm = new Float32Array(sr * sec);
  for (let b = 0; b < sec * 2; b++) {
    const start = Math.floor(b * 0.5 * sr);
    for (let k = 0; k < Math.floor(sr * 0.09) && start + k < pcm.length; k++) {
      pcm[start + k] += Math.sin((2 * Math.PI * 110 * k) / sr) * Math.exp(-k / (sr * 0.025));
    }
  }
  const fakeBuf = { sampleRate: sr, length: pcm.length, numberOfChannels: 1, getChannelData: () => pcm };
  const { analysis, chart } = analyzeAudioBuffer(fakeBuf, 'synthetic-120.mp3');
  assert.ok(Math.abs(analysis.meta.bpm - 120) <= 4, `Expected ~120 BPM, got ${analysis.meta.bpm}`);
  assert.ok(analysis.beats.length >= 25, `Expected >=25 beats, got ${analysis.beats.length}`);
  assert.ok(chart.notes.length >= 20, `Expected >=20 chart notes, got ${chart.notes.length}`);
  checks += 3;
}

// 5. Exporter smoke test (bundle for Three.js 3D game in temp dir)
{
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'ba-export-test-'));
  try {
    const exp = exportTrack(ROOT, 'warp-corridor', { format: 'bundle', outDir: tmpOut });
    assert.ok(fs.existsSync(path.join(exp.outputPath, 'index.html')), 'Missing exported index.html');
    assert.ok(fs.existsSync(path.join(exp.outputPath, 'sdk/BeatSDK.js')), 'Missing exported BeatSDK.js');
    assert.ok(fs.existsSync(path.join(exp.outputPath, 'vendor/three.module.js')), 'Missing exported Three.js');
    const expMain = fs.readFileSync(path.join(exp.outputPath, 'game/main.js'), 'utf8');
    assert.ok(expMain.includes("'../sdk/BeatSDK.js'") && expMain.includes("'../vendor/three.module.js'"), 'Exported imports not rewritten');
    checks += 2;
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
}

// 6. Deterministic RL BeatEnv check
const sampleChart = JSON.parse(fs.readFileSync(path.join(ROOT, 'tracks/warp-corridor/chart.json'), 'utf8'));
const runOnce = () => {
  const env = new BeatEnv(sampleChart, { seed: 42 });
  env.reset();
  let total = 0;
  for (let i = 0; i < 60; i++) {
    const r = env.step(i % 5);
    total += r.reward;
    if (r.done) break;
  }
  return total;
};
assert.equal(runOnce(), runOnce(), 'BeatEnv must be deterministic under fixed seed');
checks++;

// 7. BeatBench 1v1 Competitive Duel Engine & Non-Saturation Tournament check
{
  const bench = JSON.parse(fs.readFileSync(path.join(ROOT, 'bench-results.json'), 'utf8'));
  assert.equal(bench.arenas.length, ARENAS.length, 'bench-results.json arena count mismatch');
  assert.equal(bench.leaderboard.length, 6, 'Expected 6 competitive agents in BeatBench leaderboard');
  assert.ok(bench.nonSaturated, 'BeatBench must remain non-saturated (top win rate < 96%)');
  assert.ok(bench.leaderboard[0].winRate < 95, `Top agent winRate too saturated: ${bench.leaderboard[0].winRate}%`);
  assert.ok(bench.eloSpread >= 180, `Expected meaningful Elo spread >= 180, got ${bench.eloSpread}`);

  // Deterministic 1v1 duel replay under fixed seed
  const replay = () => {
    const env = new BeatDuelEnv('tempo-clash', null, { seed: 777 });
    const [r0, r1] = [createAgentRoster()[2], createAgentRoster()[3]];
    r0.reset(11);
    r1.reset(22);
    let [o0, o1] = env.reset(777);
    while (!env.done) {
      const res = env.step(r0.act(o0), r1.act(o1));
      [o0, o1] = res.obs;
    }
    return JSON.stringify(env.getSummary());
  };
  assert.equal(replay(), replay(), 'BeatDuelEnv must be deterministic under fixed seed');
  checks += 6;
}

// 8. Real-Time 60fps Physics Arenas (Tank Wars 4-Way, Physics Soccer, 10-Room Gauntlet & Multi-LLM parser)
{
  const ab = JSON.parse(fs.readFileSync(path.join(ROOT, 'arena-bench.json'), 'utf8'));
  assert.equal(ab.leaderboard.length, 5, 'Expected 5 commanders in arena-bench.json');
  assert.ok(ab.eloSpread >= 150, `Expected physics Elo spread >= 150, got ${ab.eloSpread}`);
  assert.ok(ab.topGauntletClearRate < 80, `Gauntlet must remain genuinely hard, got ${ab.topGauntletClearRate}%`);

  const tk = new TankWarsEngine({ players: 4, seed: 99, durationSec: 8 });
  for (let i = 0; i < 60; i++) tk.step(tk.tanks.map((_, idx) => decideTankAction(tk, idx, 'apex-tactician')), 1 / 30);
  assert.ok(tk.tanks.some((t) => t.shotsFired > 0), '4-Tank Royale must fire real shells');

  const sc = new SoccerEngine({ mode: '2v2', seed: 99, durationSec: 8 });
  for (let i = 0; i < 60; i++) sc.step(sc.players.map((_, idx) => decideSoccerAction(sc, idx, 'blitz-striker')), 1 / 30);
  assert.ok(sc.players.some((p) => p.touches > 0), '2v2 Soccer must touch and drive the ball');

  const gt = new GauntletEngine({ seed: 99 });
  for (let i = 0; i < 60; i++) gt.step(decideGauntletAction(gt, 'apex-tactician'), 1 / 30);
  assert.ok(gt.player.x > 64, 'Gauntlet runner must advance through traps');

  const parsed = parseDirectiveJson('```json\n{"targetX":420,"targetY":300,"fire":true,"dash":false,"thought":"Flank north"}\n```');
  assert.equal(parsed.targetX, 420);
  assert.equal(parsed.fire, true);
  checks += 7;
}

console.log(`✓ Beat-Anything test suite passed (${checks} checks across ${reg.tracks.length} solo games, 4 live physics arenas, 4 1v1 bench arenas & ${packFiles.length} Style Packs).`);
