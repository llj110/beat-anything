#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { verifyChartMath } from '../harness/evaluation/verify-chart-math.mjs';
import { BeatEnv } from '../harness/agent-api/js/BeatEnv.mjs';

const ROOT = process.cwd();
let checks = 0;

function checkSyntax(filePath) {
  const res = spawnSync(process.execPath, ['--check', filePath], { encoding: 'utf8' });
  assert.equal(res.status, 0, `Syntax error in ${filePath}:\n${res.stderr}`);
  checks++;
}

// 1. JS syntax checks across harness, BeatHub, and all standalone games
const jsFiles = [
  'harness/cli/ba.mjs',
  'harness/core/choreograph.mjs',
  'harness/core/sdk/BeatSDK.js',
  'harness/core/sdk/BeatAudioFX.js',
  'harness/pipeline/AgentRunner.mjs',
  'harness/pipeline/StudioPipeline.mjs',
  'harness/evaluation/verify-chart-math.mjs',
  'harness/evaluation/verify-v2.mjs',
  'harness/agent-api/js/BeatEnv.mjs',
  'harness/agent-api/baselines/arena.mjs',
  'beathub/hub.js',
  'scripts/test.mjs',
];
for (const rel of jsFiles) checkSyntax(path.join(ROOT, rel));

// 2. Validate Style Packs & static index
const spDir = path.join(ROOT, 'modes/style-packs');
const packFiles = fs.readdirSync(spDir).filter((f) => f.endsWith('.json')).sort();
assert.ok(packFiles.length >= 8, `Expected >= 8 Style Packs, found ${packFiles.length}`);
for (const f of packFiles) {
  const sp = JSON.parse(fs.readFileSync(path.join(spDir, f), 'utf8'));
  assert.ok(sp.id && sp.name && sp.palette && Array.isArray(sp.artRules), `Invalid style pack: ${f}`);
  checks++;
}
const staticPacks = JSON.parse(fs.readFileSync(path.join(ROOT, 'style-packs.json'), 'utf8'));
assert.equal(staticPacks.packs.length, packFiles.length, 'style-packs.json out of sync with modes/style-packs');

// 3. Validate Registry + all 20 standalone games (integrity, beat math, subpath portability, RL determinism)
const reg = JSON.parse(fs.readFileSync(path.join(ROOT, 'registry.json'), 'utf8'));
assert.ok(Array.isArray(reg.tracks) && reg.tracks.length >= 20, `Expected >= 20 tracks, found ${reg.tracks?.length}`);

for (const tr of reg.tracks) {
  const dir = path.join(ROOT, 'tracks', tr.id);
  for (const req of ['manifest.json', 'analysis.json', 'chart.json', 'design/blueprint.json', 'game/index.html', 'game/main.js', 'qa/verification.json', 'qa/preview.gif']) {
    assert.ok(fs.existsSync(path.join(dir, req)), `Missing ${tr.id}/${req}`);
  }
  for (const gf of fs.readdirSync(path.join(dir, 'game')).filter((f) => f.endsWith('.js'))) {
    checkSyntax(path.join(dir, 'game', gf));
  }

  // Subpath portability check (works on GitHub Pages /beat-anything/ as well as root)
  const html = fs.readFileSync(path.join(dir, 'game/index.html'), 'utf8');
  const mainJs = fs.readFileSync(path.join(dir, 'game/main.js'), 'utf8');
  assert.ok(!html.includes('href="/beathub/"'), `${tr.id}/game/index.html uses root-relative /beathub/`);
  assert.ok(!mainJs.includes("'/harness/core/sdk/BeatSDK.js'"), `${tr.id}/game/main.js uses root-relative /harness/`);

  // Real beat-sync & counterfactual ground-truth math verification
  const analysis = JSON.parse(fs.readFileSync(path.join(dir, 'analysis.json'), 'utf8'));
  const chart = JSON.parse(fs.readFileSync(path.join(dir, 'chart.json'), 'utf8'));
  const math = verifyChartMath(analysis, chart);
  assert.ok(math.sync.pass, `${tr.id} failed beat sync (${math.sync.syncRate}%)`);
  assert.ok(math.groundTruth.pass, `${tr.id} failed counterfactual groundTruth (Δ=${math.groundTruth.deltaPct}%)`);
  checks += 2;
}

// 4. Deterministic RL BeatEnv check
const sampleChart = JSON.parse(fs.readFileSync(path.join(ROOT, 'tracks/pulse-geometry/chart.json'), 'utf8'));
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

console.log(`✓ Beat-Anything test suite passed (${checks} checks across ${reg.tracks.length} games & ${packFiles.length} Style Packs).`);
