#!/usr/bin/env node
/**
 * Beat-Anything Agent Arena
 * Evaluates Random, Late-Reactive, Tabular Q-Learning (trained on first 60% of track,
 * evaluated on held-out final 40%!), and Lookahead Oracle policies.
 */

import fs from 'node:fs';
import path from 'node:path';
import { BeatEnv } from '../js/BeatEnv.mjs';

function discretizeDt(dt) {
  if (dt < -0.14) return 0;
  if (dt < -0.07) return 1;
  if (dt < -0.03) return 2;
  if (dt < 0.025) return 3; // sweet-spot PERFECT window around 0
  if (dt < 0.065) return 4;
  if (dt < 0.115) return 5;
  if (dt < 0.22) return 6;
  return 7; // far / none
}

export function runArena(chart, options = {}) {
  const difficulty = options.difficulty || 'normal';
  const raw = chart.difficulties?.[difficulty] || chart.notes || [];
  const duration = chart.duration || (raw.length ? raw[raw.length - 1].t + 2 : 60);
  const splitTime = duration * 0.6;

  // Train per-lane tabular Q-learner on first 60% of song (timing anticipation)
  // State = discretized dt bucket (0..7), Action = 0 (wait) or 1 (press)
  const Q = Array.from({ length: 8 }, () => [0, 0]);
  const alpha = 0.25;
  const gamma = 0.94;
  const trainEpisodes = options.episodes || 22;
  const learningCurve = [];

  const evalHeldOut = (policyFn, seed = 101) => {
    const env = new BeatEnv(chart, { difficulty, startTime: splitTime, endTime: duration, seed });
    let obs = env.reset(seed);
    let totalReward = 0;
    while (!env.done) {
      const action = policyFn(obs, env);
      const res = env.step(action);
      obs = res.obs;
      totalReward += res.reward;
    }
    return { ...env.getMetrics(), totalReward: Number(totalReward.toFixed(2)) };
  };

  for (let ep = 0; ep <= trainEpisodes; ep++) {
    if (ep === 0 || ep === 2 || ep === 5 || ep === 10 || ep === trainEpisodes) {
      const m = evalHeldOut((obs) => {
        let mask = 0;
        for (let l = 0; l < 4; l++) {
          const s = discretizeDt(obs.laneDt[l]);
          if (Q[s][1] > Q[s][0]) mask |= (1 << l);
        }
        return mask;
      }, 200 + ep);
      learningCurve.push({ episode: ep, accuracy: m.accuracy, score: m.score });
    }
    if (ep === trainEpisodes) break;

    const eps = Math.max(0.05, 0.45 * Math.pow(0.82, ep));
    const env = new BeatEnv(chart, { difficulty, startTime: 0, endTime: splitTime, seed: 10 + ep });
    let obs = env.reset(10 + ep);
    while (!env.done) {
      let mask = 0;
      const laneStates = [];
      const laneActs = [];
      for (let l = 0; l < 4; l++) {
        const s = discretizeDt(obs.laneDt[l]);
        const a = env.rng() < eps ? (env.rng() < 0.2 ? 1 : 0) : (Q[s][1] > Q[s][0] ? 1 : 0);
        laneStates.push(s);
        laneActs.push(a);
        if (a) mask |= (1 << l);
      }
      const prevCounts = { ...env.counts };
      const prevFalse = env.falsePresses;
      const res = env.step(mask);
      const nextObs = res.obs;

      // Credit assignment per lane from immediate delta
      const hitDelta =
        (env.counts.PERFECT - prevCounts.PERFECT) * 1.0 +
        (env.counts.GREAT - prevCounts.GREAT) * 0.7 +
        (env.counts.GOOD - prevCounts.GOOD) * 0.4;
      const missDelta = env.counts.MISS - prevCounts.MISS;
      const falseDelta = env.falsePresses - prevFalse;

      for (let l = 0; l < 4; l++) {
        const s = laneStates[l];
        const a = laneActs[l];
        const ns = discretizeDt(nextObs.laneDt[l]);
        let r = 0;
        if (a === 1) {
          const ad = Math.abs(obs.laneDt[l]);
          if (hitDelta > 0 && ad <= 0.052) r = 1.0;
          else if (hitDelta > 0 && ad <= 0.098) r = 0.55;
          else if (hitDelta > 0 && ad <= 0.148) r = 0.25;
          else r = falseDelta > 0 ? -0.35 : -0.15;
        } else if (missDelta > 0 && obs.laneDt[l] < -0.1) {
          r = -0.9;
        }
        const bestNext = Math.max(Q[ns][0], Q[ns][1]);
        Q[s][a] += alpha * (r + gamma * bestNext - Q[s][a]);
      }
      obs = nextObs;
    }
  }

  // Evaluate all 4 policies on held-out final 40% segment
  const randomRes = evalHeldOut((_, env) => {
    let mask = 0;
    for (let l = 0; l < 4; l++) if (env.rng() < 0.08) mask |= (1 << l);
    return mask;
  }, 42);

  const reactiveRes = evalHeldOut((obs) => {
    let mask = 0;
    for (let l = 0; l < 4; l++) {
      // Reacts slightly late after crossing 0
      if (obs.laneDt[l] <= -0.05 && obs.laneDt[l] >= -0.13) mask |= (1 << l);
    }
    return mask;
  }, 43);

  const qLearningRes = evalHeldOut((obs) => {
    let mask = 0;
    for (let l = 0; l < 4; l++) {
      const s = discretizeDt(obs.laneDt[l]);
      if (Q[s][1] > Q[s][0]) mask |= (1 << l);
    }
    return mask;
  }, 44);

  const oracleRes = evalHeldOut((obs) => {
    let mask = 0;
    for (let l = 0; l < 4; l++) {
      if (Math.abs(obs.laneDt[l]) <= 0.015) mask |= (1 << l);
    }
    return mask;
  }, 45);

  return {
    splitTime: Number(splitTime.toFixed(2)),
    heldOutDuration: Number((duration - splitTime).toFixed(2)),
    policies: {
      random: randomRes,
      reactive: reactiveRes,
      qLearning: qLearningRes,
      oracle: oracleRes,
    },
    learningCurve,
    masteryGain: Number((qLearningRes.accuracy - randomRes.accuracy).toFixed(2)),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const trackDir = process.argv[2];
  if (!trackDir) {
    console.error('Usage: node arena.mjs <track-dir>');
    process.exit(1);
  }
  const chart = JSON.parse(fs.readFileSync(path.join(trackDir, 'chart.json'), 'utf8'));
  const report = runArena(chart);
  console.log(JSON.stringify(report, null, 2));
}
