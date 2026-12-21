/**
 * Beat-Anything Musical Chart Choreographer
 * Converts librosa analysis.json into ergonomic, musical, beat-synced
 * Normal and Hyper 4-lane rhythm charts with Tap + Hold notes and symmetric phrase patterns.
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Musical lane patterns (4-lane ergonomic phrases)
const PATTERNS = {
  stairsRight: [0, 1, 2, 3],
  stairsLeft: [3, 2, 1, 0],
  zigzag: [0, 2, 1, 3],
  mirrorIn: [0, 3, 1, 2],
  mirrorOut: [1, 2, 0, 3],
  bounceLeft: [0, 1, 2, 1],
  bounceRight: [3, 2, 1, 2],
  pulseCenter: [1, 2, 1, 2],
};
const PATTERN_KEYS = Object.keys(PATTERNS);

function findSection(sections, t) {
  for (const s of sections) {
    if (t >= s.start && t < s.end) return s;
  }
  return sections[sections.length - 1] || { label: 'verse', avgEnergy: 0.5 };
}

function buildDifficultyChart(analysis, mode = 'normal', seed = 42) {
  const rng = mulberry32(seed);
  const beats = analysis.beats || [];
  const onsets = analysis.onsets || [];
  const sections = analysis.sections || [];
  const duration = analysis.meta?.duration || 60;
  const beatInterval = analysis.meta?.beatInterval || 0.5;
  const isHyper = mode === 'hyper';

  // Candidate events strictly on real musical beat/half-beat grid weighted by nearby onset energy
  const candidates = [];
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    if (b.t < 1.8 || b.t > duration - 1.5) continue;
    const sec = findSection(sections, b.t);
    candidates.push({
      t: b.t,
      subdivision: 0, // on-beat
      bar: b.bar,
      beatInBar: b.beatInBar,
      strength: b.strength || 0.6,
      section: sec.label,
      secEnergy: sec.avgEnergy,
    });

    // Half-beat subdivision when musical energy or onset supports it
    if (i + 1 < beats.length) {
      const midT = Number(((b.t + beats[i + 1].t) / 2).toFixed(4));
      if (midT < duration - 1.5) {
        // Find nearby onset within 45ms
        let nearOnset = null;
        for (const o of onsets) {
          if (Math.abs(o.t - midT) <= 0.045) {
            if (!nearOnset || o.strength > nearOnset.strength) nearOnset = o;
          }
        }
        if (nearOnset || (sec.label === 'drop' && isHyper)) {
          candidates.push({
            t: midT,
            subdivision: 1, // off-beat (1/2 beat)
            bar: b.bar,
            beatInBar: b.beatInBar,
            strength: nearOnset ? nearOnset.strength : 0.55,
            band: nearOnset?.band || 'mid',
            section: sec.label,
            secEnergy: sec.avgEnergy,
          });
        }
      }
    }
  }

  candidates.sort((a, b) => a.t - b.t);

  const notes = [];
  const lastLaneEnd = [-10, -10, -10, -10];
  let currentPattern = PATTERNS.stairsRight;
  let patIdx = 0;
  let lastBar = -1;
  const laneUsage = [0, 0, 0, 0];

  const pickErgonomicLane = (preferred, t) => {
    // Check preferred first if gap is safe and lane isn't over-represented
    const minGap = isHyper ? 0.145 : 0.18;
    const avgUse = (laneUsage[0] + laneUsage[1] + laneUsage[2] + laneUsage[3]) / 4;
    if (t - lastLaneEnd[preferred] >= minGap && laneUsage[preferred] <= avgUse + 5) {
      return preferred;
    }
    // Otherwise pick available lane with lowest usage
    let best = -1;
    let bestScore = Infinity;
    for (let l = 0; l < 4; l++) {
      if (t - lastLaneEnd[l] < minGap) continue;
      const sc = laneUsage[l] + Math.abs(l - preferred) * 0.35;
      if (sc < bestScore) {
        bestScore = sc;
        best = l;
      }
    }
    return best;
  };

  for (const c of candidates) {
    if (c.bar !== lastBar) {
      lastBar = c.bar;
      if (c.bar % 2 === 0) {
        currentPattern = PATTERNS[PATTERN_KEYS[Math.floor(rng() * PATTERN_KEYS.length)]];
        patIdx = 0;
      }
    }

    // Section-aware density gating so Drops feel explosive & Intro/Bridge breathe
    let keep = false;
    if (c.section === 'intro' || c.section === 'outro') {
      keep = c.subdivision === 0 && (c.beatInBar === 0 || c.beatInBar === 2 || (isHyper && c.strength > 0.55));
    } else if (c.section === 'bridge') {
      keep = c.subdivision === 0 && (c.beatInBar === 0 || c.beatInBar === 2 || c.strength > 0.62);
    } else if (c.section === 'verse') {
      if (c.subdivision === 0) keep = c.beatInBar === 0 || c.beatInBar === 2 || c.strength > 0.42 || isHyper;
      else keep = isHyper ? c.strength > 0.45 : c.strength > 0.68;
    } else if (c.section === 'build') {
      if (c.subdivision === 0) keep = true;
      else keep = c.strength > (isHyper ? 0.32 : 0.48);
    } else if (c.section === 'drop') {
      if (c.subdivision === 0) keep = true;
      else keep = isHyper ? (c.strength > 0.25 || rng() < 0.72) : (c.strength > 0.36 || c.beatInBar === 1 || c.beatInBar === 3);
    }

    if (!keep) continue;

    const prefLane = currentPattern[patIdx % currentPattern.length];
    patIdx++;
    const lane = pickErgonomicLane(prefLane, c.t);
    if (lane < 0) continue;

    // Occasional musical hold notes on strong downbeats in verse/bridge/intro
    let noteDur = 0;
    if (
      c.subdivision === 0 &&
      c.beatInBar === 0 &&
      (c.section === 'intro' || c.section === 'bridge' || c.section === 'verse') &&
      rng() < 0.35
    ) {
      noteDur = Number((beatInterval * 0.9).toFixed(3));
    }

    notes.push({
      t: Number(c.t.toFixed(4)),
      lane,
      duration: noteDur,
      section: c.section,
      kind: noteDur > 0 ? 'hold' : 'tap',
    });
    lastLaneEnd[lane] = c.t + noteDur;
    laneUsage[lane]++;

    // Expressive chord / double-tap on strong downbeats during Drops!
    if (
      c.section === 'drop' &&
      c.subdivision === 0 &&
      c.beatInBar === 0 &&
      noteDur === 0 &&
      (isHyper || c.strength > 0.55)
    ) {
      const symLane = 3 - lane;
      if (symLane !== lane && c.t - lastLaneEnd[symLane] >= 0.18) {
        notes.push({
          t: Number(c.t.toFixed(4)),
          lane: symLane,
          duration: 0,
          section: c.section,
          kind: 'chord',
        });
        lastLaneEnd[symLane] = c.t;
        laneUsage[symLane]++;
      }
    }
  }

  notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
  return notes;
}

export function choreographChart(analysis, options = {}) {
  const seed = options.seed ?? 2026;
  const normal = buildDifficultyChart(analysis, 'normal', seed);
  const hyper = buildDifficultyChart(analysis, 'hyper', seed + 99);
  return {
    schemaVersion: '1.0.0',
    duration: analysis.meta.duration,
    bpm: analysis.meta.bpm,
    cues: options.cues || [],
    difficulties: {
      normal,
      hyper,
    },
  };
}
