// Run with node --test tracks/orbital-relay/game/orbit.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Flight } from './orbit.js';

const analysis = JSON.parse(readFileSync(new URL('../analysis.json', import.meta.url)));
function setup(difficulty, autoPlay = false) {
  const sdk = new BeatSDK({ analysis, difficulty, autoPlay, lang: 'en' });
  sdk.state = 'playing';
  const flight = new Flight(sdk, () => {});
  return { sdk, flight };
}

// Send only the inputs a player could perform. No direct position changes,
// automatic collection, invulnerability, or clearing hazards between phrases.
function playCourse(level, shoot) {
  const { sdk, flight } = setup(level);
  const { course, events } = flight.chart;
  for (const [i, beat] of analysis.beats.entries()) {
    flight.advance(beat.t);
    const keys = new Set();
    if (shoot && events.some(e => e.kind === 'relay' && e.at === i)) keys.add('fire');
    if (course[i] !== flight.lane) keys.add(course[i] > flight.lane ? 'out' : 'in');
    flight.input(keys, beat.t);
  }
  assert.equal(sdk.misses, 0);
  assert.equal(flight.stats.bursts, 0);
  assert.equal(flight.stats.dry, 0);
  return sdk.score;
}

for (const [level, windowMs] of [['standard', 120], ['master', 106], ['overclock', 94]]) {
  test(level + ' has a continuous EMP-free route and rewards accurate shooting', () => {
    assert.ok(playCourse(level, true) > 5 * playCourse(level, false));
  });

  test(level + ' pilot uses the full instrument at irregular frame rates', () => {
    const { sdk, flight } = setup(level, true);
    for (let t = 0; t < 76; t += .013 + .049 * Math.abs(Math.sin(t))) flight.advance(t);
    flight.advance(76);
    assert.equal(sdk.health, 100);
    assert.equal(sdk.peakMultiplier, 8);
    assert.equal(flight.stats.locks, flight.chart.events.filter(e => e.kind === 'relay').length);
    for (const k of ['cuts', 'links', 'bursts', 'cleared']) assert.ok(flight.stats[k] > 0, k);
  });

  test(level + ' idle play takes real damage across the track', () => {
    for (let t = 0; t <= 73; t += .5) {
      const { sdk, flight } = setup(level);
      flight.reset(t);
      flight.advance(t + 2.5);
      assert.ok(sdk.health <= 80 && sdk.misses >= 1, 'idle from ' + t);
    }
  });

  test(level + ' enforces the timing window, shift limit and dry-shot jam', () => {
    for (const error of [-1, 1]) {
      const { sdk, flight } = setup(level);
      const t = analysis.beats[1].t + (windowMs + error) / 1000;
      flight.advance(t);
      flight.input(new Set(['out']), t);
      assert.equal(flight.lane, error < 0 ? 2 : 1);
      flight.input(new Set(['in']), t);
      assert.equal(flight.lane, error < 0 ? 2 : 1);
      assert.equal(sdk.score, 0);
      for (const beat of analysis.beats.slice(2, 4)) {
        flight.advance(beat.t);
        flight.input(new Set(['fire']), beat.t);
      }
      assert.equal(flight.stats.dry, 1);
      assert.equal(flight.pin, null);
    }
  });
}
