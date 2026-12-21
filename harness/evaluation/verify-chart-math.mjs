/**
 * Beat-Anything Zero-Token Mathematical & Counterfactual Chart Verifier
 * Gates:
 *   1. sync        - Beat-grid & onset alignment precision (<= 38ms)
 *   2. playability - Ergonomics, NPS bounds, lane balance, section density contrast
 *   3. groundTruth - Counterfactual audio timeline perturbation must degrade alignment
 */

export function buildGridTimes(analysis) {
  const beats = (analysis.beats || []).map((b) => Number(b.t));
  const grid = [];
  for (let i = 0; i < beats.length - 1; i++) {
    const t0 = beats[i];
    const t1 = beats[i + 1];
    grid.push(t0, 0.5 * (t0 + t1));
  }
  if (beats.length) grid.push(beats[beats.length - 1]);
  return grid;
}

function nearestDistMs(t, sortedArr) {
  if (!sortedArr.length) return 9999;
  let lo = 0;
  let hi = sortedArr.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedArr[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  let best = Math.abs(sortedArr[lo] - t);
  if (lo > 0) best = Math.min(best, Math.abs(sortedArr[lo - 1] - t));
  return best * 1000;
}

export function verifyChartMath(analysis, chart) {
  const normal = (chart.difficulties?.normal || chart.notes || []).slice().sort((a, b) => a.t - b.t || a.lane - b.lane);
  const hyper = (chart.difficulties?.hyper || []).slice().sort((a, b) => a.t - b.t || a.lane - b.lane);
  const duration = analysis.meta?.duration || chart.duration || 60;
  const beatInterval = analysis.meta?.beatInterval || 0.5;

  const grid = buildGridTimes(analysis);
  const onsets = (analysis.onsets || []).map((o) => Number(o.t)).sort((a, b) => a - b);

  // 1. SYNC CHECK
  let alignedCount = 0;
  let distSum = 0;
  for (const n of normal) {
    const dGrid = nearestDistMs(n.t, grid);
    const dOnset = nearestDistMs(n.t, onsets);
    const d = Math.min(dGrid, dOnset);
    distSum += d;
    if (d <= 38) alignedCount++;
  }
  const syncRate = normal.length ? alignedCount / normal.length : 0;
  const meanErrorMs = normal.length ? distSum / normal.length : 999;
  const syncPass = normal.length >= 40 && syncRate >= 0.9;

  // 2. PLAYABILITY & ANTI-DOMINANCE CHECK
  const laneCounts = [0, 0, 0, 0];
  let sameLaneViolations = 0;
  let holdOverlapViolations = 0;
  const lastLaneEnd = [-10, -10, -10, -10];
  let maxNps = 0;

  for (let i = 0; i < normal.length; i++) {
    const n = normal[i];
    const l = n.lane | 0;
    if (l >= 0 && l < 4) laneCounts[l]++;
    const gap = n.t - lastLaneEnd[l];
    if (gap < 0.115) {
      if (gap < 0) holdOverlapViolations++;
      else sameLaneViolations++;
    }
    lastLaneEnd[l] = n.t + Number(n.duration || 0);

    // 1-second sliding window NPS
    let winCount = 1;
    for (let j = i + 1; j < normal.length && normal[j].t - n.t <= 1.0; j++) winCount++;
    if (winCount > maxNps) maxNps = winCount;
  }

  const maxLaneShare = normal.length ? Math.max(...laneCounts) / normal.length : 1;
  const minLaneShare = normal.length ? Math.min(...laneCounts) / normal.length : 0;

  // Section density contrast: drop density vs non-drop calm density
  const sections = analysis.sections || [];
  let dropNotes = 0, dropSec = 0, calmNotes = 0, calmSec = 0;
  for (const s of sections) {
    const len = Math.max(0.1, s.end - s.start);
    const cnt = normal.filter((n) => n.t >= s.start && n.t < s.end).length;
    if (s.label === 'drop') {
      dropNotes += cnt;
      dropSec += len;
    } else if (s.label === 'intro' || s.label === 'bridge' || s.label === 'outro' || s.label === 'verse') {
      calmNotes += cnt;
      calmSec += len;
    }
  }
  const dropNps = dropSec > 0 ? dropNotes / dropSec : 0;
  const calmNps = calmSec > 0 ? calmNotes / calmSec : 0;
  const densityRatio = calmNps > 0 ? dropNps / calmNps : 1.0;

  const playabilityPass =
    sameLaneViolations === 0 &&
    holdOverlapViolations === 0 &&
    maxNps <= 9 &&
    maxLaneShare <= 0.42 &&
    minLaneShare >= 0.1 &&
    densityRatio >= 1.08;

  // 3. GROUND-TRUTH COUNTERFACTUAL CHECK
  // Shift the real audio beat-grid phase by an exact quarter-beat (halfway between 1/2-beat lines)
  // Proves chart timestamps are genuinely locked to this track's beat phase rather than arbitrary times
  const shift = beatInterval * 0.25;
  const shiftedGrid = grid.map((t) => t + shift);
  let cfAligned = 0;
  for (const n of normal) {
    const d = nearestDistMs(n.t, shiftedGrid);
    if (d <= 32) cfAligned++;
  }
  const cfSyncRate = normal.length ? cfAligned / normal.length : 0;
  const syncDrop = syncRate - cfSyncRate;
  const groundTruthPass = syncDrop >= 0.5;

  return {
    sync: {
      pass: syncPass,
      noteCount: normal.length,
      hyperNoteCount: hyper.length,
      syncRate: Number((syncRate * 100).toFixed(1)),
      meanErrorMs: Number(meanErrorMs.toFixed(1)),
    },
    playability: {
      pass: playabilityPass,
      sameLaneViolations,
      holdOverlapViolations,
      maxNps,
      avgNps: Number((normal.length / Math.max(1, duration)).toFixed(2)),
      laneCounts,
      maxLaneShare: Number((maxLaneShare * 100).toFixed(1)),
      dropNps: Number(dropNps.toFixed(2)),
      calmNps: Number(calmNps.toFixed(2)),
      densityRatio: Number(densityRatio.toFixed(2)),
    },
    groundTruth: {
      pass: groundTruthPass,
      realSyncRate: Number((syncRate * 100).toFixed(1)),
      counterfactualSyncRate: Number((cfSyncRate * 100).toFixed(1)),
      deltaPct: Number((syncDrop * 100).toFixed(1)),
    },
  };
}
