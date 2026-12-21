const DB_NAME = 'ba_byos_v1';
const STORE_NAME = 'tracks';
const ACTIVE_KEY = 'active';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveByosTrack(record) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record, ACTIVE_KEY);
    tx.oncomplete = () => { db.close(); resolve(record); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

export async function loadByosTrack() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(ACTIVE_KEY);
      req.onsuccess = () => { db.close(); resolve(req.result || null); };
      req.onerror = () => { db.close(); reject(req.error); };
    });
  } catch (_) {
    return null;
  }
}

export async function clearByosTrack() {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(ACTIVE_KEY);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch (_) {}
}

function normArray(arr) {
  let max = 1e-6;
  for (let i = 0; i < arr.length; i++) if (arr[i] > max) max = arr[i];
  return arr.map((v) => Number((v / max).toFixed(3)));
}

function estimateBpm(env, hopSec) {
  const minLag = Math.max(2, Math.round((60 / 176) / hopSec));
  const maxLag = Math.min(Math.floor(env.length / 2), Math.round((60 / 74) / hopSec));
  let bestLag = Math.round(0.5 / hopSec);
  let bestScore = -1;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    const lim = env.length - lag;
    for (let i = 0; i < lim; i++) sum += env[i] * env[i + lag];
    const bpm = 60 / (lag * hopSec);
    const prior = Math.exp(-0.5 * Math.pow((bpm - 122) / 34, 2));
    const score = (sum / Math.max(1, lim)) * (0.72 + 0.28 * prior);
    if (score > bestScore) {
      bestScore = score;
      bestLag = lag;
    }
  }
  let bpm = 60 / (bestLag * hopSec);
  while (bpm < 78) bpm *= 2;
  while (bpm > 176) bpm /= 2;
  return Number(bpm.toFixed(2));
}

function buildChartFromAnalysis(analysis) {
  const notes = [];
  const beats = analysis.beats || [];
  let prevLane = 0;
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    if (b.t < 1.2) continue;
    const lane = (prevLane + (b.beatInBar === 1 ? 2 : 1) + (i % 3 === 0 ? 1 : 0)) % 4;
    prevLane = lane;
    notes.push({
      t: b.t,
      lane,
      kind: b.strength > 0.72 ? 'heavy' : 'tap',
      strength: b.strength,
      beatInBar: b.beatInBar,
    });
  }
  return {
    schemaVersion: '2.0.0',
    duration: analysis.meta.duration,
    bpm: analysis.meta.bpm,
    notes,
    difficulties: {
      easy: notes.filter((_, i) => i % 2 === 0),
      normal: notes,
      hard: notes,
    },
  };
}

export function analyzeAudioBuffer(audioBuffer, fileName = 'custom.mp3') {
  const sr = audioBuffer.sampleRate;
  const maxSamples = Math.min(audioBuffer.length, Math.floor(sr * 180));
  const ch0 = audioBuffer.getChannelData(0);
  const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : null;
  const mono = new Float32Array(maxSamples);
  for (let i = 0; i < maxSamples; i++) {
    mono[i] = ch1 ? 0.5 * (ch0[i] + ch1[i]) : ch0[i];
  }
  const duration = Number((maxSamples / sr).toFixed(3));

  const lpAlpha = 1 - Math.exp((-2 * Math.PI * 220) / sr);
  const mpAlpha = 1 - Math.exp((-2 * Math.PI * 2400) / sr);
  const hopSec = 0.02;
  const hopN = Math.max(128, Math.floor(sr * hopSec));
  const frames = Math.floor(maxSamples / hopN);

  const subF = new Float32Array(frames);
  const midF = new Float32Array(frames);
  const highF = new Float32Array(frames);
  const rmsF = new Float32Array(frames);
  const fluxF = new Float32Array(frames);

  let lp = 0;
  let mp = 0;
  let prevE = 0;
  for (let f = 0; f < frames; f++) {
    const start = f * hopN;
    let sSum = 0;
    let mSum = 0;
    let hSum = 0;
    let rSum = 0;
    for (let i = 0; i < hopN; i++) {
      const x = mono[start + i];
      lp += lpAlpha * (x - lp);
      mp += mpAlpha * (x - mp);
      const mid = mp - lp;
      const high = x - mp;
      sSum += lp * lp;
      mSum += mid * mid;
      hSum += high * high;
      rSum += x * x;
    }
    const s = Math.sqrt(sSum / hopN);
    const m = Math.sqrt(mSum / hopN);
    const h = Math.sqrt(hSum / hopN);
    const r = Math.sqrt(rSum / hopN);
    subF[f] = s;
    midF[f] = m;
    highF[f] = h;
    rmsF[f] = r;
    const e = 0.55 * s + 0.35 * m + 0.1 * h;
    fluxF[f] = Math.max(0, e - prevE);
    prevE = e;
  }

  const bpm = estimateBpm(fluxF, hopSec);
  const beatInterval = Number((60 / bpm).toFixed(4));

  const phaseSteps = Math.max(8, Math.round(beatInterval / hopSec));
  let bestPhase = 0;
  let bestPhaseScore = -1;
  for (let p = 0; p < phaseSteps; p++) {
    let sc = 0;
    for (let t = p * hopSec; t < duration; t += beatInterval) {
      const idx = Math.min(frames - 1, Math.round(t / hopSec));
      sc += fluxF[idx] + 0.35 * subF[idx];
    }
    if (sc > bestPhaseScore) {
      bestPhaseScore = sc;
      bestPhase = p * hopSec;
    }
  }

  let maxFlux = 1e-6;
  for (let i = 0; i < frames; i++) if (fluxF[i] > maxFlux) maxFlux = fluxF[i];

  const beats = [];
  let idxBeat = 0;
  for (let t = bestPhase; t < duration - 0.05; t += beatInterval) {
    const f = Math.min(frames - 1, Math.max(0, Math.round(t / hopSec)));
    const localPeak = Math.max(fluxF[Math.max(0, f - 1)], fluxF[f], fluxF[Math.min(frames - 1, f + 1)]);
    beats.push({
      t: Number(t.toFixed(4)),
      bar: Math.floor(idxBeat / 4),
      beatInBar: (idxBeat % 4) + 1,
      strength: Number(Math.min(1, localPeak / maxFlux).toFixed(3)),
    });
    idxBeat++;
  }

  const onsets = [];
  const win = 8;
  for (let f = 2; f < frames - 2; f++) {
    const v = fluxF[f];
    if (v <= fluxF[f - 1] || v < fluxF[f + 1]) continue;
    let avg = 0;
    const a = Math.max(0, f - win);
    const b = Math.min(frames - 1, f + win);
    for (let k = a; k <= b; k++) avg += fluxF[k];
    avg /= (b - a + 1);
    if (v < avg * 1.48 || v < maxFlux * 0.14) continue;
    const t = Number((f * hopSec).toFixed(4));
    if (onsets.length && t - onsets[onsets.length - 1].t < 0.14) continue;
    let nearest = t;
    let minD = 999;
    for (let i = 0; i < beats.length; i++) {
      const d = Math.abs(beats[i].t - t);
      if (d < minD) { minD = d; nearest = beats[i].t; }
      if (beats[i].t > t + beatInterval) break;
    }
    const band = subF[f] >= midF[f] && subF[f] >= highF[f] ? 'sub' : midF[f] >= highF[f] ? 'mid' : 'high';
    onsets.push({
      t,
      snappedT: minD <= 0.075 ? nearest : t,
      gridDistMs: Number((minD * 1000).toFixed(1)),
      strength: Number(Math.min(1, v / maxFlux).toFixed(3)),
      band,
      sub: Number(Math.min(1, subF[f] / (maxFlux * 2 + 1e-4)).toFixed(3)),
      mid: Number(Math.min(1, midF[f] / (maxFlux * 2 + 1e-4)).toFixed(3)),
      high: Number(Math.min(1, highF[f] / (maxFlux * 2 + 1e-4)).toFixed(3)),
    });
  }

  const step5 = 5;
  const ecLen = Math.max(1, Math.floor(frames / step5));
  const subC = [];
  const midC = [];
  const highC = [];
  const rmsC = [];
  const fluxC = [];
  for (let i = 0; i < ecLen; i++) {
    let s = 0, m = 0, h = 0, r = 0, fl = 0;
    for (let k = 0; k < step5; k++) {
      const idx = i * step5 + k;
      s += subF[idx];
      m += midF[idx];
      h += highF[idx];
      r += rmsF[idx];
      fl += fluxF[idx];
    }
    subC.push(s / step5);
    midC.push(m / step5);
    highC.push(h / step5);
    rmsC.push(r / step5);
    fluxC.push(fl / step5);
  }
  const energyCurve = {
    dt: 0.1,
    sub: normArray(subC),
    mid: normArray(midC),
    high: normArray(highC),
    rms: normArray(rmsC),
    flux: normArray(fluxC),
  };

  const secCount = 6;
  const secDur = duration / secCount;
  const sections = [];
  for (let i = 0; i < secCount; i++) {
    const start = Number((i * secDur).toFixed(3));
    const end = Number((i === secCount - 1 ? duration : (i + 1) * secDur).toFixed(3));
    const s0 = Math.floor(start / 0.1);
    const s1 = Math.min(ecLen, Math.max(s0 + 1, Math.floor(end / 0.1)));
    let avg = 0, peak = 0, subAvg = 0;
    for (let k = s0; k < s1; k++) {
      avg += energyCurve.rms[k];
      subAvg += energyCurve.sub[k];
      if (energyCurve.rms[k] > peak) peak = energyCurve.rms[k];
    }
    avg /= (s1 - s0);
    subAvg /= (s1 - s0);
    sections.push({
      id: i,
      start,
      end,
      avgEnergy: Number(avg.toFixed(3)),
      peakEnergy: Number(peak.toFixed(3)),
      subEnergy: Number(subAvg.toFixed(3)),
      dominantBand: subAvg > avg * 0.85 ? 'sub' : 'mid',
      label: i === 0 ? 'intro' : i === secCount - 1 ? 'outro' : 'verse',
    });
  }

  const ranked = sections.slice(1, secCount - 1).sort((a, b) => b.avgEnergy - a.avgEnergy);
  const drops = [];
  for (const s of ranked.slice(0, 2)) {
    s.label = 'drop';
    if (s.id > 1 && sections[s.id - 1].label === 'verse') sections[s.id - 1].label = 'build';
    drops.push({
      t: s.start,
      intensity: Number(Math.max(0.75, s.peakEnergy).toFixed(3)),
      preBuildStart: Number(Math.max(0, s.start - beatInterval * 4).toFixed(3)),
    });
  }
  drops.sort((a, b) => a.t - b.t);

  const energyMean = Number((energyCurve.rms.reduce((a, b) => a + b, 0) / Math.max(1, ecLen)).toFixed(3));
  const analysis = {
    schemaVersion: '2.0.0',
    meta: {
      sourceFile: fileName,
      duration,
      bpm,
      beatInterval,
      key: 'Custom Audio',
      energyMean,
      energyPeak: 1,
      beatCount: beats.length,
      onsetCount: onsets.length,
    },
    sections,
    drops,
    beats,
    onsets,
    energyCurve,
  };
  const chart = buildChartFromAnalysis(analysis);
  return { analysis, chart };
}

export async function analyzeAndStoreByosFile(file) {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const { analysis, chart } = analyzeAudioBuffer(audioBuffer, file.name);
    const record = {
      name: file.name.replace(/\.[^.]+$/, ''),
      fileName: file.name,
      arrayBuffer,
      analysis,
      chart,
      bpm: analysis.meta.bpm,
      duration: analysis.meta.duration,
      beats: analysis.beats.length,
      drops: analysis.drops.length,
      savedAt: new Date().toISOString(),
    };
    await saveByosTrack(record);
    return record;
  } finally {
    try { await ctx.close(); } catch (_) {}
  }
}
