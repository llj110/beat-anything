import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';

const json = async (url) => (await fetch(url)).json();
const [manifest, analysis, blueprint] = await Promise.all([
  json('../manifest.json'),
  json('../analysis.json'),
  json('../design/blueprint.json').catch(() => null),
]);
const sdk = new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest });
const loading = sdk.init();
const P = blueprint?.palette || manifest.palette;
const { beats, sections, drops } = analysis;
const B = sdk.beatInterval,
  TAU = Math.PI * 2;
const { sin, cos, abs, floor, min, max, sqrt, exp, atan2 } = Math;
const clamp = (n, a = 0, b = 1) => max(a, min(b, n));
const mix = (a, b, u) => a + (b - a) * u;
const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
const mod = (x, m) => ((x % m) + m) % m;
const hash = (n) => mod(sin(n * 43.238 + 0.37) * 9765.753, 1);
const pulse = (t, a, b, r = 1.6) => smooth((t - a) / r) * smooth((b - t) / r);
const $ = (id) => document.getElementById(id);
const canvas = $('world'),
  c = canvas.getContext('2d', { alpha: false });
let W,
  H,
  scale,
  portrait,
  px,
  baseline,
  clock = 0,
  muted = false;
function resize() {
  const ratio = min(2, devicePixelRatio || 1, sqrt(5200000 / (innerWidth * innerHeight)));
  canvas.width = Math.round(innerWidth * ratio);
  canvas.height = Math.round(innerHeight * ratio);
  scale = min(canvas.width / 830, canvas.height / 800);
  W = canvas.width / scale;
  H = canvas.height / scale;
  portrait = W <= H;
  px = W * (portrait ? 0.215 : 0.263);
  baseline = H * 0.746;
  c.setTransform(scale, 0, 0, scale, 0, 0);
}
resize();
window.addEventListener('resize', resize);

// Each route uses measured launch beats. Extra hazards subdivide the same
// phrases on harder routes, without changing the music or the physics clock.
const routes = [
  [
    '2s 7s 11s 14g 17w 21w 27g',
    '30a 35p 40d 46a 51p 56d 62s',
    '66w 72c 75w 81d 87c 90w 96w 102d',
    '106a 110p 113d 117a 121p 124d 128a 131p',
  ],
  [
    '2s 5s 8g 11s 14g 17w 21w 25s 28g',
    '31a 35p 39d 44a 48p 52d 57a 61p',
    '66w 71c 74w 79d 84c 87w 92s 95w 100d',
    '106a 109p 112d 116a 119p 122d 126a 129p 132g',
  ],
  [
    '2s 5g 8s 11g 14s 17w 21w 25s 28g',
    '31a 34p 37d 41a 44p 47d 51a 54p 57d 61s',
    '65w 69c 72w 76d 80c 83w 87s 90c 93w 97d 101w',
    '106a 109p 112d 116a 119p 122d 126a 129p 132d',
  ],
];
const kinds = { s: 'spire', g: 'gap', a: 'arch', p: 'pillar', d: 'double', w: 'wind', c: 'crumble' };
let course, knots, speed, windowSec, climax;
function buildCourse(diff) {
  sdk.setDifficulty(diff);
  const scale = sdk.getDifficultyScale();
  speed = 365 * scale.speedMult;
  windowSec = 0.11 * scale.windowScale;
  climax = sdk.duration * 0.78;
  const tier = ['standard', 'master', 'overclock'].indexOf(scale.id);
  course = routes[tier]
    .join(' ')
    .split(' ')
    .map((code, n) => {
      const i = Number(code.slice(0, -1)),
        kind = kinds[code.at(-1)];
      const { bar, t } = beats[i],
        center = beats[i + 1].t;
      const long = kind === 'wind' || kind === 'double';
      const rail = kind === 'arch' || kind === 'crumble';
      const gap = long || rail || kind === 'gap';
      const end = beats[i + (long ? 3 : 2)].t;
      const y = -16 + sin(bar * 1.8) * 28;
      const rings = [];
      if (kind === 'wind') {
        // The first musical drop previews the sky path before the full storm.
        for (const u of t < sdk.duration * 0.48 ? [0.5] : [0.32, 0.5, 0.68]) {
          rings.push({ s: mix(t, end, u), y: y - 27 - 248 * 4 * u * (1 - u) });
        }
      }
      return {
        i,
        n,
        t,
        kind,
        long,
        rail,
        gap,
        end,
        y,
        center,
        rings,
        left: gap ? t + 0.115 : kind === 'pillar' ? end - 0.08 : center - 0.068,
        right: rail
          ? beats[i + 3].t
          : gap
            ? end - (long ? 0.17 : 0.28)
            : kind === 'pillar'
              ? end + 0.08
              : center + 0.068,
        size: 48 + hash(i) * 15,
      };
    });
  knots = [
    [-5, 0, 0],
    [-0.6, -54, 0],
  ];
  for (const h of course) {
    const prev = knots.at(-1),
      d = h.t - prev[0];
    if (d > 0.88) knots.push([prev[0] + d * 0.44, max(h.y, prev[1]) + min(64, d * 35), 0]);
    knots.push([h.t, h.y, -68], [h.center, h.y - (h.gap ? 7 : 1), 0], [h.end, h.y + 17, 92]);
  }
  knots.push([77, 53, 0], [79, 0, 0], [90, 0, 0]);
}
function ground(s) {
  let lo = 0,
    hi = knots.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (knots[mid][0] <= s) lo = mid;
    else hi = mid;
  }
  const [a, y, v] = knots[lo],
    [b, z, w] = knots[hi],
    d = b - a,
    u = clamp((s - a) / d);
  return mix(y, z, smooth(u)) + d * u * (1 - u) * (v * (1 - u) - w * u);
}
// Integrating the final speed change keeps scenery continuous at 78%.
const X = (s) => speed * (s + 0.35 * max(0, s - climax)) + 0.22 * ground(s);
const slope = (s) => atan2(ground(s + 0.005) - ground(s - 0.005), X(s + 0.005) - X(s - 0.005));
const STEP = 1 / 180,
  GRAVITY = 963;
let rider,
  sim,
  plan,
  next,
  stats,
  assisted,
  riskUntil,
  particles = [],
  scarf = [],
  echoes = [],
  strokePath = [],
  landing,
  dustBudget,
  flashes,
  lastBar = -1;
const at = (s) => course.find((h) => s >= h.left && s <= h.right);
const railStart = (h) => h.end - 0.42;
const railY = (h, s) => ground(s) - 82 * smooth((h.right - s) / (h.right - h.end + 0.05));
const railSlope = (h, s) => atan2(railY(h, s + 0.005) - railY(h, s - 0.005), X(s + 0.005) - X(s - 0.005));
// A wave of falling masonry chases the board to the next launch.
const collapse = (h, t) => (h.kind === 'crumble' ? clamp((t - h.end + 0.04) / (h.right - h.end + 0.08)) : 0);
function newRider(t) {
  return {
    s: t,
    y: ground(t),
    vy: 0,
    air: false,
    tuck: false,
    turn: 0,
    angle: slope(t),
    launch: -10,
    release: -10,
    boost: -10,
    boostSpan: 2 * B,
    boostPower: 0,
    flipBoost: false,
    land: -10,
    crash: -10,
    protectedTo: -10,
    lip: null,
    flip: false,
    dive: false,
    grind: null,
    shattered: null,
    chargedTo: -10,
    caught: 0,
    checked: 0,
    lifted: false,
  };
}
function reset(t = 0) {
  if (!t) {
    stats = { flips: 0, archGrinds: 0, diveShatters: 0, rings: 0, timed: 0 };
    assisted = sdk.autoPlay;
  } else assisted = true;
  rider = newRider(t);
  riskUntil = -10;
  sdk.setRiskMultiplier(1);
  sim = t;
  plan = null;
  next = course.findIndex((h) => h.end + 0.18 > t);
  if (next < 0) next = course.length;
  particles = [];
  scarf = [];
  echoes = [];
  strokePath = [];
  landing = null;
  dustBudget = 0;
  flashes = 0;
  lastBar = -1;
  sdk.beatPulse = sdk.dropPulse = 0;
  // Replay the same physical inputs across a seek, without awarding skipped points.
  const h = course.find((h) => h.t <= t && t < (h.rail ? h.right : h.end + 0.18));
  if (h && sdk.autoPlay) {
    next = h.n;
    rider = newRider(h.t);
    plan = chooseFlight(rider, h, h.t);
    for (let u = h.t; u < t; u += STEP) {
      follow(rider, plan, u);
      const event = advance(rider, min(u + STEP, t), min(STEP, t - u));
      if (event === 'land') {
        next++;
        plan = null;
      }
    }
  } else if (h && t > h.left - 0.25) {
    rider.protectedTo = h.right + 0.03;
    next = h.n + 1;
  }
}
function jump(r, t) {
  if (r.air || t - r.crash < 0.32 || t < r.rescue) return false;
  const lip = course.find((h) => abs(r.s - h.t) < 0.32);
  if (lip?.gap && r.s > lip.left + 0.08) return false;
  r.lip = lip;
  r.air = r.tuck = true;
  r.flip = r.dive = r.lifted = false;
  r.grind = null;
  r.turn = r.caught = r.checked = r.lift = 0;
  r.launch = t;
  r.release = Infinity;
  const kick =
    lip?.kind === 'double'
      ? 710
      : lip?.kind === 'wind'
        ? 540
        : lip?.rail
          ? 497
          : lip?.kind === 'pillar'
            ? 545
            : 409;
  r.vy = -kick + clamp(slope(r.s) * 46, -15, 12);
  return true;
}
function unfurl(r, t) {
  if (!r.tuck) return false;
  r.tuck = false;
  r.release = t;
  const lift = clamp((ground(r.s) - r.y) / 135);
  const bonus =
    r.lip?.kind === 'double' ? (r.turn >= TAU * 2 ? 170 : 0) : r.lip?.long ? 92 : r.lip?.rail ? 118 : 210;
  r.vy -= 12 + lift * 31 + (r.flip ? bonus : 0);
  r.lift = lift;
  return true;
}
function slam(r, t) {
  if (!r.air || r.dive) return false;
  r.tuck = false;
  r.dive = true;
  r.release = t;
  r.lift = 0;
  r.vy = max(815, r.vy + 420);
  r.angle = 0.66;
  return true;
}
function advance(r, t, dt) {
  const elapsed = t - r.boost;
  // Give back the burst gradually before the next beat-locked takeoff.
  r.s = t + r.boostSpan * r.boostPower * pulse(elapsed, 0, r.boostSpan, r.boostSpan * 0.5);
  const y = ground(r.s),
    h = at(r.s),
    safe = r.s < r.protectedTo;
  const rail = h?.rail && r.s >= railStart(h) && r.s >= mix(railStart(h), h.right, collapse(h, t));
  const floorY = rail ? railY(h, r.s) : y;
  const angle = rail ? railSlope(h, r.s) : slope(r.s);
  if (h?.kind === 'pillar' && r.shattered !== h && !safe) {
    if (!(r.dive || t <= r.chargedTo)) return 'pillar';
    r.shattered = h;
    r.chargedTo = -10;
    if (!r.air) {
      r.y = y;
      r.angle = angle;
      r.land = t;
      return 'smash';
    }
  }
  if (!r.air) {
    if (!safe && h?.gap && !(rail && r.grind === h) && r.s > h.left + 0.08) return 'fall';
    if (!rail) r.grind = null;
    r.y = floorY;
    r.angle = angle;
  } else {
    const age = t - r.launch,
      lip = r.lip;
    if (!r.lifted && !r.dive && lip?.kind === 'wind' && r.s >= lip.t + 0.16 && r.s < lip.t + 0.32) {
      r.vy -= 175;
      r.lifted = true;
    }
    if (r.tuck) {
      r.turn = (max(0, age - 0.105) * TAU) / 0.485;
      r.angle = -r.turn + slope(r.launch) * exp(-age * 6);
      r.flip = r.turn >= TAU;
    } else {
      const target = r.dive ? 0.65 : angle - 0.22 * clamp(-r.vy / 400);
      r.angle += atan2(sin(target - r.angle), cos(target - r.angle)) * (1 - exp(-dt * 12));
    }
    const sail = r.tuck || r.dive ? 0 : (215 + 115 * r.lift) * clamp(1 - (t - r.release) / 1.45);
    r.vy += (GRAVITY - sail) * dt;
    r.y += r.vy * dt;
    const ring = lip?.rings[r.checked];
    if (ring && r.s >= ring.s) {
      r.checked++;
      if (abs(r.y - 27 - ring.y) < 48 * (windowSec / 0.11)) r.caught++;
    }
    if (!safe && h?.gap && r.y > y + 10) return 'fall';
    if ((!h?.gap || safe || rail) && r.y >= floorY && r.vy > 0) {
      if (!safe && (r.y > floorY + 11 || cos(r.angle - angle) < 0.25)) return 'impact';
      r.y = floorY;
      r.angle = angle;
      r.land = t;
      r.grind = rail ? h : null;
      r.air = r.tuck = false;
      return 'land';
    }
  }
  if (
    !safe &&
    h?.kind === 'spire' &&
    r.y > ground(h.center) - h.size * (1 - (0.58 * abs(r.s - h.center)) / 0.068)
  )
    return 'spire';
  return '';
}
function follow(r, p, t) {
  if (!p) return;
  if (!r.air && t >= p.launch) jump(r, t);
  if (t >= p.dive) slam(r, t);
  else if (t >= p.release) unfurl(r, t);
}
function cleared(r, h) {
  return r.grind === h || (h.kind === 'pillar' ? r.shattered === h : r.s > h.right);
}
// Score candidate inputs with the same collision model as a human run.
function chooseFlight(base, h, now) {
  let best,
    cost = Infinity;
  const pillar = h.kind === 'pillar';
  const holds =
    h.kind === 'double'
      ? [1.09, 1.13, 1.18, 1.23]
      : h.kind === 'wind'
        ? [0.61, 0.68, 0.74, 0.82, 0.92, 1.09, 0.35]
        : pillar
          ? [Infinity]
          : [0.61, 0.655, 0.71, 0.77, 0.05, 0.19, 0.37, 0.5];
  for (const offset of [0, -0.05, 0.05, -0.1, 0.095]) {
    const start = max(now, h.t + offset);
    const takeoff = { ...base };
    advance(takeoff, start, 0);
    if (!jump(takeoff, start)) continue;
    for (const hold of holds) {
      for (const lead of pillar ? [0.155, 0.12, 0.19, 0.23] : [0]) {
        const p = { launch: start, release: start + hold, dive: lead ? h.end - lead : Infinity };
        const r = { ...takeoff };
        for (let u = start; u < h.end + 0.4; u += STEP) {
          follow(r, p, u);
          const event = advance(r, u + STEP, STEP);
          if (!event) continue;
          if (event === 'land' && cleared(r, h)) {
            const value =
              abs(r.land - h.end) +
              abs(start - h.t) * 0.5 +
              (h.rings.length - r.caught) * 0.35 +
              (!r.flip ? 0.052 : 0);
            if (value < cost) {
              cost = value;
              best = p;
            }
          }
          break;
        }
      }
    }
    if (cost < 0.018) break;
  }
  return best ?? { launch: h.t, release: h.t + 0.61, dive: pillar ? h.end - 0.15 : Infinity };
}
function foley(method, ...args) {
  if (!muted && sdk.state === 'playing') sdk.fx[method](...args);
}
function spray(count, color, force = 1, opacity = 1) {
  for (let i = 0; i < count; i++) {
    const k = Math.random(),
      life = 0.23 + k * 0.68;
    particles.push({
      x: X(rider.s),
      y: rider.y - 3,
      vx: (0.12 - Math.random()) * 225 * force,
      vy: -(18 + Math.random() * 128) * force,
      age: 0,
      life,
      color,
      opacity,
      size: 0.6 + k * 1.8,
    });
  }
}
function launch() {
  if (!jump(rider, sim)) return;
  strokePath = [];
  spray(15, P.sun);
  foley('playWhoosh', 0.055, 0.12);
}
function release() {
  if (unfurl(rider, sim)) foley('playWhoosh', 0.055, 0.12 + 0.22 * clamp(rider.turn / TAU));
}
function dive() {
  if (!slam(rider, sim)) return;
  foley('playWhoosh', 0.09, 0.15);
  spray(14, P.gold, 1.3);
}
function crash(h, reason) {
  rider.failure = reason;
  sdk.recordMiss(34);
  sdk.setRiskMultiplier(1);
  foley('playDamage', 0.1);
  spray(37, P.scarf, 1.65);
  rider.crash = sim;
  rider.rescue = h?.gap ? h.right : null;
  rider.protectedTo = max(sim + B, (h?.right ?? sim) + 0.04);
  rider.air = rider.tuck = rider.dive = false;
  rider.grind = null;
  rider.turn = 0;
  rider.boost = rider.chargedTo = -10;
  rider.y = ground(rider.s);
  plan = null;
  strokePath = [];
  if (h && h === course[next]) next++;
  if (!sdk.health) {
    sdk.pause();
    sdk.state = 'failed';
    syncUI();
  }
}
function raiseRisk() {
  sdk.setRiskMultiplier(sdk.riskMultiplier * 2);
  riskUntil = sim + 12 * B;
}
function burst(power) {
  rider.boost = sim;
  rider.boostPower = power;
  rider.boostSpan = clamp((course[next]?.t ?? Infinity) - sim, STEP, 2 * B);
  rider.chargedTo = sim + 5 * B;
}
function land(groundSmash = false) {
  plan = null;
  const h = course[next];
  const clear = h && cleared(rider, h) && rider.launch < h.left + 0.08 && rider.s >= rider.protectedTo;
  const sync = clear && abs(h.end - sim) <= windowSec;
  const turns = groundSmash ? 0 : floor(rider.turn / TAU);
  const bank = rider.angle > 0.02 && (turns || rider.dive);
  foley('playDrum', rider.dive ? 52 : 78, rider.dive ? 0.095 : 0.055);
  spray(sync ? 56 : 14, sync ? P.gold : P.sun, sync ? 1.65 : 0.8);
  if (clear) {
    next++;
    stats.flips += turns;
    if (sync) {
      stats.timed++;
      landing = { h, s: rider.s, t: sim };
      flashes = 1;
    }
    if (!sync && !rider.grind) sdk.setRiskMultiplier(sdk.riskMultiplier / 2);
    if (rider.grind) {
      stats.archGrinds++;
      raiseRisk();
      spray(38, P.sun, 1.45);
      foley('playChime', 5, 0.06);
    }
    const shattered = rider.shattered === h;
    if (shattered && rider.dive) stats.diveShatters++;
    const tricks =
      turns * 350 +
      (turns >= 2 ? 450 : 0) +
      (groundSmash ? 0 : rider.caught * 300) +
      (rider.grind ? 450 : 0) +
      (shattered ? (rider.dive ? 700 : 350) : 0);
    sdk.recordSuccess(500 + (sync ? 300 : 0) + tricks, 0);
    if (strokePath.length > 3) echoes.push(strokePath);
    if (echoes.length > 10) echoes.shift();
  }
  rider.flipBoost = Boolean(bank && turns);
  if (bank || rider.grind) {
    burst(rider.dive ? 0.245 : 0.095);
    foley('playChime', 2, 0.065);
    setTimeout(() => foley('playChime', 6, 0.035), 65);
    setTimeout(() => foley('playChime', 2, 0.02), 145);
  } else if (sync) foley('playChime', 2, 0.03);
  rider.dive = false;
  strokePath = [];
}
function step(dt) {
  const h = course[next];
  if (sdk.autoPlay && h && !rider.air && sim >= h.t - 0.16 && !plan) plan = chooseFlight(rider, h, sim);
  if (sdk.autoPlay && plan) {
    if (!rider.air && sim >= plan.launch) launch();
    if (sim >= plan.dive && !rider.dive) dive();
    else if (rider.tuck && sim >= plan.release) release();
  }
  if (sim > riskUntil && sdk.riskMultiplier > 1) sdk.setRiskMultiplier(1);
  const { checked, caught, lifted, shattered } = rider;
  sim += dt;
  const event = advance(rider, sim, dt);
  if (rider.lifted && !lifted) {
    spray(24, P.sun, 1.5);
    foley('playWhoosh', 0.065, 0.38);
  }
  if (rider.checked > checked) {
    if (rider.caught > caught) {
      stats.rings++;
      raiseRisk();
      spray(30, P.gold, 1.6);
      flashes = 1;
      foley('playChime', 2 + rider.caught * 2, 0.075);
    } else sdk.setRiskMultiplier(1);
  }
  if (rider.shattered !== shattered) {
    foley('playSlash', 0.12);
    spray(55, P.scarf, 2);
    spray(32, P.sun, 1.75);
    flashes = 1;
  }
  if (event === 'land' || event === 'smash') land(event === 'smash');
  else if (event) crash(h && rider.s >= h.t - 0.1 ? h : null, event);
  if (h === course[next] && h && rider.s > h.right && !rider.air) {
    next++;
    plan = null;
  }
}
// Small drawing primitives. Scene coordinates stay in board-length units.
const path = (d, fill, stroke, width = 1) => {
  const p = typeof d === 'string' ? new Path2D(d) : d;
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
};
function line(x, y, u, v, color, w = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
function disc(x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function rect(x, y, w, h, fill) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}
function stops(g, colors) {
  colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k));
  return g;
}
const vertical = (a, b, ...colors) => stops(c.createLinearGradient(0, a, 0, b), colors);
function glow(x, y, r, ...colors) {
  const g = stops(c.createRadialGradient(x, y, 0, x, y, r), colors);
  rect(x - r, y - r, 2 * r, 2 * r, g);
}
function tint(a, b, f) {
  const rgb = [1, 3, 5].map((i) =>
    Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp(f))),
  );
  return 'rgb(' + rgb.join(',') + ')';
}
function gleam(x, y, r, color) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r * 0.69, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r * 0.69, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fillStyle = color;
  c.fill();
}
const paper = document.createElement('canvas');
paper.width = paper.height = 220;
const pc = paper.getContext('2d'),
  grain = pc.createImageData(220, 220);
for (let i = 0; i < grain.data.length; i += 4) {
  grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = Math.random() > 0.49 ? 255 : 0;
  grain.data[i + 3] = floor(Math.random() * 18);
}
pc.putImageData(grain, 0, 0);
const texture = c.createPattern(paper, 'repeat');
// Cache the light falloff once. Each aurora strand samples this strip at a
// different height, avoiding hundreds of new gradient objects per frame.
const curtains = ['#ff695f', '#ffa75e', '#c17bd1'].map((color) => {
  const strip = document.createElement('canvas');
  strip.width = 8;
  strip.height = 192;
  const paint = strip.getContext('2d');
  paint.fillStyle = stops(paint.createLinearGradient(0, 0, 0, 192), [
    color + '00',
    color + '44',
    color + 'b0',
    color + '00',
  ]);
  paint.fillRect(0, 0, 8, 192);
  return strip;
});
let sky, sunX, sunY, radius, night, storm, wind, camera, title;
function light(t) {
  const [a, b] = drops;
  night = title ? 0 : pulse(t, sections[3].start - 1.6, sections[5].start + 3, 4.5);
  storm = title
    ? 0
    : pulse(t, a.t - 0.2, sections[3].start + 1, 1.3) + pulse(t, b.t - 0.2, sections[7].start + 1.8, 1.8);
  if (!title) {
    night = max(night, 0.84 * smooth((t - climax + 1.2) / 3.8));
    storm = max(storm, pulse(t, sdk.duration * 0.48 - 1, climax + 1.5, 1.7));
  }
  wind = title ? 0.15 : storm + max(...drops.map((d) => pulse(t, d.preBuildStart, d.t + 0.65, 0.62)));
  sunX = title
    ? (portrait ? 0.694 : 0.702) * W
    : W * 0.68 + W * 0.135 * cos((camera * 0.025) / (W * 0.135) + 0.93);
  sunY = H * (title ? (portrait ? 0.526 : 0.444) : 0.429) - night * H * 0.09;
  radius = title ? min(0.184 * H, 0.206 * W) : min(0.153 * H, 0.207 * W);
  const warm = title ? 1 : smooth(t / a.t);
  sky = vertical(
    0,
    H * 0.78,
    P.skyTop,
    tint('#553156', '#302955', night),
    tint('#ab5069', '#4e447c', night),
    tint('#fa886c', '#896999', night),
    tint('#ffbe76', '#e296a2', night),
    tint('#ffe4a2', '#f4bac0', night),
  );
  rect(0, 0, W, H, sky);
  if (warm < 1) rect(0, 0, W, H, 'rgba(68,32,92,' + 0.23 * (1 - warm) + ')');
  glow(
    sunX,
    sunY + radius * 0.4,
    radius * 3.45,
    night > 0.7 ? '#f9e2ff87' : '#ffda8899',
    '#ff9d582d',
    '#ffa76700',
  );
  for (let i = 0; i < 240; i++) {
    const x = mod(hash(i + 900) * W - camera * 0.01, W),
      y = hash(i + 1401) * H * 0.53;
    const r = hash(i * 2 + 80);
    c.globalAlpha = (0.44 + 0.31 * sin(clock * (1 + r) + i)) * (1 - smooth(y / (H * 0.53))) * (0.4 + 0.6 * r);
    if (r > 0.953) gleam(x, y, 3.8 + r * 1.5, P.sun);
    else disc(x, y, 0.36 + r * 0.83, P.sun);
  }
  c.globalAlpha = 1;
}
function aurora(t) {
  if (storm < 0.005) return;
  c.save();
  c.globalCompositeOperation = 'screen';
  for (let j = 0; j < 3; j++) {
    const h = H * (0.27 + j * 0.049);
    const wave = (x) =>
      h +
      sin(x * 0.006 + t * 0.67 + j * 0.4) * 48 +
      cos(x * 0.011 - t * 0.76 + j) * 19 +
      sin(x * 0.002 - t * 0.2) * 69;

    for (let x = 0; x < W + 6; x += 5) {
      const y = wave(x),
        v = H * (0.15 + 0.125 * sin(x * 0.01 + t * 0.5 + j));
      c.globalAlpha = storm * (0.25 + 0.17 * hash(x) + 0.14 * cos(x * 0.069 + t));
      c.drawImage(curtains[j], x, y - v, 5.3, v + 16);
    }
    c.globalAlpha = 0.18 * storm;
    c.beginPath();
    for (let x = 0; x < W + 7; x += 6) c.lineTo(x, wave(x) - 4);
    c.strokeStyle = P.sun;
    c.lineWidth = 1.3;
    c.stroke();
  }
  // Real scarf-tip traces, carried back above the final set of arches.
  if (t >= drops[1].t)
    echoes.forEach((pts, i) => {
      c.globalAlpha = storm * 0.54;
      c.beginPath();
      const x = mod(i * 494 - t * 91, W + 700) - 440;
      for (const [dx, dy] of pts) c.lineTo(x + dx, H * (0.2 + 0.04 * (i % 6)) + dy * 0.45);
      c.strokeStyle = i % 2 ? P.gold : P.scarf;
      c.lineWidth = 1.6;
      c.stroke();
    });
  c.restore();
}
function sun() {
  const r = radius * (1 + 0.008 * sdk.beatPulse),
    x = sunX,
    y = sunY;
  c.save();
  c.translate(x, y);
  glow(0, 0, 2.08 * r, night > 0.5 ? '#fffaf0ba' : '#fff4a9e0', '#ffc97577', '#ffd48700');
  for (const [k, a] of [
    [1.055, 0.49],
    [1.31, 0.27],
    [1.345, 0.13],
    [1.81, 0.085],
  ]) {
    c.globalAlpha = a;
    c.beginPath();
    c.arc(0, 0, r * k, 0, TAU);
    c.lineWidth = 0.9;
    c.strokeStyle = P.sun;
    c.stroke();
  }
  c.globalAlpha = 0.94;
  line(0, -r * 1.15, 0, -r * 1.62, '#ffe5ad9e', 0.85);
  gleam(0, -r * 1.31, 10, P.sun);
  disc(0, -r * 1.62, 1.8, P.sun);
  for (const sign of [-1, 1]) gleam(r * 1.31 * sign, 0, 5, P.sun);
  c.globalAlpha = 1;
  disc(
    0,
    0,
    r,
    vertical(-r, r, '#fffbe2', tint('#fff5bf', '#fffbf4', night), tint('#ffda82', '#edddfa', night)),
  );
  c.restore();
}
// Long broken cloud edges, like overlapping washes of gouache.
function cloud(x, y, len, thick, a, dir) {
  c.save();
  c.translate(x, y);
  c.scale((len / 500) * dir, thick / 56);
  c.globalAlpha = a;
  path(
    'M-40 0 Q18 -11 69 -13 Q112 -18 163 -21 Q179 -33 214 -28 Q228 -40 278 -42 Q303 -59 363 -48 C418 -50 461 -44 551 -30 L540 -5 Q408 -4 386 -1 L284 -2 L332 1 L213 3 L185 1 L122 4Z',
    vertical(-52, 5, '#b6587320', '#d9677188', '#ffaf76'),
  );
  path('M-61 1 Q127 -5 208 1 L330 2 Q65 5 -61 1 M65 9 Q166 5 256 8 L195 10Z', '#ffe199');
  line(-113, 5, 22, 4, '#ffe694bb', 1.4);
  line(281, 11, 482, 9, '#ffd28e99', 2.2);
  c.restore();
}
function atmosphere(t) {
  for (let i = 0; i < 17; i++) {
    const x = mod(hash(i + 18) * (W + 920) - camera * 0.045 - clock * (1 + (i % 4)), W + 920) - 460;
    const y = (0.25 + hash(i + 66) * 0.38) * H;
    cloud(x, y, 165 + hash(i + 2) * 400, 6 + hash(i + 34) * 29, 0.11 + hash(i + 42) * 0.26, i % 2 ? -1 : 1);
  }
  cloud(sunX - radius * 1.38, sunY + radius * 0.52, radius * 1.44, 13, 0.52, -1);
  cloud(sunX + radius * 0.39, sunY + radius * 0.64, radius * 1.81, 17, 0.59, 1);
  for (let i = 0; i < 9; i++) {
    const x = sunX + radius * (0.43 + i * 0.174) - mod(clock * 5, 2.7 * W),
      y = sunY + radius * (-0.34 - 0.093 * i) + sin(i * 4) * 22 + sin(i + clock) * 3;
    if (x < 0) continue;
    const w = 3 + hash(i + 3) * 8;
    c.save();
    c.translate(x, y);
    c.scale(w, w * (0.39 + sin(clock * 3 + i) * 0.25));
    c.rotate(-0.13);
    path('M-1 -0.5Q-.36 -.54 0 0Q.41 -.8 1 -.8Q.27 -.38 0 .48Q-.44 -.27 -1 -.5', '#4a263fe6');
    c.restore();
  }
}
function banner(x, y, l, flip = 1) {
  c.save();
  c.translate(x, y);
  c.scale((flip * l) / 90, l / 90);
  const u = sin(clock * 2 + y * 0.1) * 6;
  path(
    'M0 0Q-14 15 -37 10 Q-62 ' +
      (5 + u) +
      ' -89 ' +
      (26 + u) +
      ' Q-66 ' +
      (14 + u) +
      ' -54 19 L-73 24 Q-58 23 -45 24 Q-18 29 0 15Z',
    '#a52e42',
  );
  line(-4, 5, -4, 16, '#ffc46c', 1.7);
  c.restore();
}
function spire(x, y, z, color, flag = false) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  path(
    'M-39 160L-34 -68 -27 -73 -25 -103 -20 -104 -19 -135 -23 -141 -22 -147 -16 -147 -15 -176 -9 -184 -5 -204 0 -250 5 -204 10 -183 15 -179 16 -148 22 -148 23 -141 19 -135 21 -104 26 -104 28 -73 34 -68 39 160Z',
    color,
  );
  path('M-19 -139H19L19 -136H-19ZM-26 -102H26L26 -99H-26Z', '#ffca7e50');
  path('M-3 -164L0 -176 3 -164 2 -152H-3Z', '#ffdf94a1');
  if (flag) banner(0, -228, 77);
  c.restore();
}
function arcade(x, y, k, color, flag) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  // Broken processional bridge, with light coming through pointed openings.
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(123 * i, 0);
    path(
      'M-14 180L-9 -152 -15 -156 -15 -165 -9 -166 -7 -180 130 -180 137 180 108 180 105 -77 Q103 -126 61 -145 Q20 -126 17 -77 L14 180Z',
      color,
    );
    path('M12 -60 Q11 -127 61 -152 Q113 -128 111 -60 M-11 -164H137 M-8 -170H129', null, '#ffbf792e', 2);
    path('M-7 -180L-5 -202H5L8 -180 M15 -180L17 -188H22V-180 M111 -180V-192H116L118 -180Z', color);
    path('M-6 -144L0 -134 6 -144 0 -114Z', '#ffad674c');
    if (flag && i % 2 === 0) {
      line(0, -198, 0, -257, color, 2.5);
      banner(0, -254, 64);
    }
    c.restore();
  }
  c.restore();
}
function ridge(y, depth, amp, seed, col, lit, rough = 0) {
  const off = camera * depth,
    dx = rough ? 5 : 12;
  const p = new Path2D();
  const hill = (x) =>
    sin(x * 0.0065 + seed) * amp +
    sin(x * 0.0117 + seed * 3) * amp * 0.48 +
    sin(x * 0.0035 + seed) * amp * 0.65;
  for (let i = floor(off / dx) - 1; i <= (W + off) / dx + 1; i++) {
    const x = i * dx;
    p.lineTo(x - off, y + hill(x) + rough * (sin(x * 0.033) + sin(x * 0.09) * 0.32 + hash(i) * 0.52));
  }
  p.lineTo(W + dx, H + 10);
  p.lineTo(-dx, H + 10);
  p.closePath();
  path(p, col, lit, 1.4);
}
function landscape() {
  const horizon = H * (title && portrait ? 0.67 : 0.642);
  const dist = tint('#be6367', '#675688', night),
    m = tint('#934662', '#423667', night);
  const k = min(1.3, W / 1400);
  for (let i = 0; i < Math.ceil((W + 480) / 660); i++) {
    const x = mod(i * 660 + W * 0.525 - camera * 0.09, Math.ceil((W + 480) / 660) * 660) - 260;
    const z = 0.52 + hash(i + 20) * 0.39;
    if (!title || x > W * 0.39) {
      arcade(x, horizon + 60, z * 0.68, dist, false);
      spire(x + 85 * z, horizon, z, dist);
      spire(x + 127 * z, horizon, 0.7 * z, dist);
    }
  }
  ridge(
    horizon - 0.041 * H,
    0.12,
    31,
    6,
    vertical(horizon - 92, horizon + 65, dist, tint('#ffae76', '#ba85a6', night)),
    null,
    8,
  );
  glow(sunX, horizon - 72, radius * 2.15, '#ffdf9183', '#ffb77630', '#ffbc8200');
  ridge(
    horizon + 7,
    0.23,
    36,
    2,
    vertical(horizon - 70, horizon + 110, m, tint('#ed896b', '#715483', night)),
    '#ffd08a66',
    3,
  );
  const temple = tint('#613152', '#332952', night);
  if (title) {
    const u = portrait ? 0.71 : k;
    const anchor = W * (portrait ? 0.946 : 0.914),
      base = horizon + 42;
    arcade(anchor - 104 * u, base, u, temple, true);
    spire(anchor + 33 * u, base, 1.43 * u, temple, true);
    spire(anchor + 103 * u, base, 1.14 * u, temple);
    spire(anchor + 2 * u, base, 1.01 * u, temple);
  } else {
    const off = mod(camera * 0.23, 1450);
    for (let x = 820 - off; x < W + 550; x += 1450) {
      arcade(x, horizon + 66, 0.94, temple, true);
      spire(x + 352, horizon + 70, 1.45, temple, true);
      spire(x + 405, horizon + 70, 1.1, temple);
    }
  }
  ridge(
    horizon + H * 0.068,
    0.34,
    43,
    3.3,
    vertical(horizon - 58, horizon + 157, temple, tint('#bb5761', '#583d6b', night)),
    '#ff996477',
  );
  ridge(
    horizon + H * 0.13,
    0.52,
    60,
    4.5,
    vertical(horizon + 7, horizon + 200, P.midRidge, tint('#7a3957', '#3e3059', night)),
    '#f6987580',
  );
  ridge(horizon + H * 0.206, 0.69, 51, 8.6, vertical(horizon + 55, H, P.foreground, P.farRidge), '#e8936b4a');
}

function grass(x, y, k, seed) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  for (let i = 0; i < 11; i++) {
    const dx = (hash(i + seed) - 0.65) * 66,
      dy = -hash(i + seed + 11) * 55 - 9;
    const p = new Path2D();
    p.moveTo(-3, 3);
    p.quadraticCurveTo(dx * 0.39, dy * 0.75, dx, dy);
    p.quadraticCurveTo(dx * 0.36, dy * 0.5, 2, 3);
    path(p, P.foreground);
    if (i % 4 === 1) {
      c.save();
      c.translate(dx, dy);
      c.rotate(-0.6);
      path('M0 0Q-7 -15 0 -21Q6 -14 0 0', P.foreground);
      c.restore();
    }
  }
  c.restore();
}
function titleDune() {
  const crest = portrait ? 0.682 : 0.627,
    width = portrait ? 0.258 : 0.217;
  const bank = (x) =>
    H *
    ((portrait ? 0.838 : 0.861) -
      (portrait ? 0.208 : 0.264) * exp(-(((x / W - crest) / width) ** 2)) -
      0.083 * cos((x / W) * 7) * exp((-x / W) * 3));
  const mound = new Path2D();
  mound.moveTo(-1, H);
  for (let i = -1; i <= W + 5; i += 4) mound.lineTo(i, bank(i));
  mound.lineTo(W + 5, H);
  path(mound, vertical(H * 0.55, H, '#371c33', P.foreground, '#100c1c'));
  c.save();
  c.clip(mound);
  for (let i = 0; i < 14; i++) {
    const p = new Path2D(),
      x0 = W * (0.22 + hash(i + 2) * 0.36);
    for (let x = x0; x < W + 5; x += 6)
      p.lineTo(x, bank(x) + 3 + i * (3 + 0.04 * (x - x0)) + sin(x * 0.013 + i) * 3);
    path(p, null, '#e2745b1c', 1.3);
  }
  for (let i = 0; i < 960; i++) {
    const x = W * hash(i + 1),
      y = bank(x) + hash(i + 534) ** 3 * 55;
    rect(x, y, hash(i + 345) * 2 + 1, 1, '#fa9c676e');
  }
  c.restore();
  const lip = new Path2D();
  for (let x = -2; x < W + 5; x += 4) lip.lineTo(x, bank(x));
  const gold = stops(c.createLinearGradient(0, 0, W, 0), [
    '#ff866100',
    '#ee766458',
    '#ff9b64',
    '#ffe597',
    '#ff875300',
  ]);
  path(lip, null, gold, 2.8);
  for (let i = 0; i < 15; i++) {
    const x = W * hash(i + 701);
    if (x < W * 0.32 || x > W * 0.88) grass(x, bank(x) + 3, 0.28 + hash(i * 999) * 0.71, i);
  }
  for (let i = 0; i < 108; i++) {
    const k = mod(hash(i) + clock * (0.09 + 0.16 * hash(i + 81)), 1),
      x = W * (crest + 0.04) - k * W * 0.33;
    const y = bank(x) - k * (24 + hash(i + 49) * 80) * sin(k * 3.12);
    c.globalAlpha = 1 - k;
    line(x, y, x + hash(i + 347) * 10, y - 2, P.gold, 1.4);
  }
  c.globalAlpha = 1;
  const x = W * (crest + 0.037);
  return [x, bank(x) - 3, atan2(bank(x + 1) - bank(x - 1), 2)];
}
// Each voussoir follows the same curved surface used by the collision test.
function sandstone(h) {
  const a = railStart(h),
    b = h.right,
    count = 12;
  const decay = collapse(h, sim);
  const x = (u) => X(mix(a, b, u)) - camera;
  const y = (u) => baseline + railY(h, mix(a, b, u));
  const depth = (u) => 42 + 175 * (2 * u - 1) ** 2;
  for (let i = 0; i < count; i++) {
    const u = i / count,
      v = (i + 1) / count;
    const fall = max(0, decay - u);
    if (fall > 0.64) continue;
    c.save();
    c.translate(x(u), y(u) + fall * fall * 1140);
    c.rotate(fall * (hash(i) - 0.45) * 3);
    const w = x(v) - x(u),
      dy = y(v) - y(u);
    const side = new Path2D();
    side.moveTo(0, 0);
    side.lineTo(w, dy);
    side.lineTo(w, dy + depth(v));
    side.lineTo(0, depth(u));
    side.closePath();
    path(side, vertical(0, 125, i % 3 ? '#a75049' : '#ba614b', '#52263c', '#24172e'), '#452039', 1.5);
    line(0, depth(u) - 9, w, dy + depth(v) - 9, '#f6ac6f91', 2);
    line(0, 10, w, dy + 10, '#ffbd77', 1.2);
    line(0, 0, w, dy, '#643241', 9);
    line(0, 0, w, dy, P.gold, 4);
    if (i === 5 || i === 6) gleam(w / 2, 24 + dy * 0.5, 8, P.gold);
    if (h.kind === 'crumble') {
      path('M7 1L14 12 9 18 22 34 14 19 19 11Z', '#38172c', '#ff876d', 1);
      const k = mod(hash(i) + sim * 1.5, 1);
      c.globalAlpha = 1 - k;
      disc(w * 0.5, depth(u) + k * k * 146, 3 + hash(i) * 4, '#9c4a49');
    }
    c.restore();
  }
}
function pillar(h) {
  const x = X(h.end) - camera,
    y = baseline + ground(h.end);
  const age = rider.shattered === h ? max(0, sim - h.left) : -1;
  c.save();
  c.translate(x, y);
  if (age >= 0) {
    for (let i = 0; i < 16 && age < 0.7; i++) {
      c.save();
      c.translate((hash(i) - 0.56) * 480 * age, -hash(i + 24) * 142 - age * 154 + 485 * age * age);
      c.rotate(age * (i - 8));
      c.globalAlpha = clamp(1 - age / 0.7);
      path('M-12 -10L10 -4 4 17 -6 8Z', '#27142e', '#ff9b69', 1.5);
      c.restore();
    }
  } else {
    const lit = smooth((sim - h.end + B) / B);
    c.scale((speed / 365) * (h.end > climax ? 1.35 : 1), 1);
    glow(0, -88, 104, '#ff6139b3', '#ff473500');
    path('M-33 4L-28 -51 -34 -91 -23 -158 -5 -142 10 -165 29 -134 26 -63 34 14Z', '#180e26', '#ff9066', 2.3);
    path('M-23 -156L-5 -142 -16 -99 -28 -61ZM10 -164L29 -134 19 -64 12 -118ZM-13 -53L22 -78 7 5Z', '#582239');
    const crack = 'M-5 -143L8 -112 -12 -85 8 -65 -3 -30 7 7 M-12 -85L-30 -98 M8 -65L27 -78';
    path(crack, null, '#ff4d3f', 6 + 3 * lit);
    path(crack, null, '#ffdfa1', 2 + lit);
    c.translate(0, -188 + 9 * lit);
    glow(0, 0, 40, '#ff663bba', '#f3493300');
    path('M-18 -11L0 1 18 -11 0 10Z M-11 -24L0 -16 11 -24 0 -11Z', P.sun, '#952537', 1);
  }
  c.restore();
}
function windArc(h) {
  const x0 = X(h.left) - camera,
    x1 = X(h.right) - camera;
  const y0 = baseline + ground(h.left),
    y1 = baseline + ground(h.right);
  const arc = (u) => mix(y0, y1, u) - 4 * u * (1 - u) * 270;
  c.save();
  // Feathered streamers and a bright travelling crest lead to the far bank.
  const ribbon = stops(c.createLinearGradient(x0, 0, x1, 0), [
    '#ffdda530',
    '#fff5ae',
    '#fff9e1',
    '#ffce96',
    '#fff6c5ad',
  ]);
  for (let j = 0; j < 4; j++) {
    const p = new Path2D();
    for (let i = 0; i <= 100; i++) {
      const u = i / 100;
      p.lineTo(
        mix(x0, x1, u),
        arc(u) + sin(Math.PI * u) * (sin(u * 16 - clock * 3 + j) * (6 + 4 * j) + 5 * j),
      );
    }
    if (!j) {
      path(p, null, '#f75f7259', 31);
      path(p, null, '#fff49c66', 16);
    }
    path(p, null, ribbon, j ? 1.8 : 5);
  }
  for (let i = 0; i < 37; i++) {
    const u = mod(hash(i + 90) + clock * 0.36, 1);
    gleam(mix(x0, x1, u), arc(u) + 58 * (hash(i) - 0.5), 2 + 5 * hash(i + 4), P.sun);
  }
  const u = mod((sim - h.t) / (h.end - h.t), 1);
  c.save();
  c.translate(mix(x0, x1, u), arc(u));
  c.rotate(atan2(1080 * (2 * u - 1), x1 - x0));
  glow(0, 0, 46, '#fffadb', '#ffe49000');
  path('M-70 3Q-26 9 0 -2Q14 -20 36 -16Q22 -12 14 -3Q28 -3 34 5L9 2Q-21 13 -70 3', P.sun);
  c.restore();
  // Wind lifts only a jumping board. The vertical plume starts at the broken lip.
  glow(x0, y0 - 72, 92, '#fff6bc82', '#ffba5300');
  for (let i = 0; i < 27; i++) {
    const k = mod(clock * (1 + hash(i)) + hash(i + 24), 1);
    const x = x0 + 63 * (hash(i + 10) - 0.4) + 52 * k * k;
    c.globalAlpha = sin(k * Math.PI) * 0.8;
    line(x, y0 + 18 - k * 163, x + 6 * k, y0 + 7 - k * 178, P.sun, 1 + hash(i));
  }
  c.restore();
  for (const ring of h.rings) {
    const x = X(ring.s) - camera,
      y = baseline + ring.y;
    const age = sim - ring.s;
    if (age > 0.42) continue;
    c.save();
    c.translate(x, y);
    c.globalAlpha = 1 - smooth(age / 0.42);
    c.scale(1 + max(0, age), 1 + max(0, age));
    glow(0, 0, 94, '#ffb24500', '#ffa42972', '#ffe78200');
    const hoop = new Path2D();
    hoop.ellipse(0, 0, 40, 57, 0.17, 0, TAU);
    path(hoop, null, '#963d35', 9);
    path(hoop, null, '#ffb331', 7);
    path(hoop, null, '#fff8ca', 2.8);
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + clock * 0.48;
      gleam(49 * cos(a) - 10 * sin(a), 67 * sin(a), i % 2 ? 3.5 : 7, P.sun);
    }
    gleam(10, -57, 11 + 5 * sdk.beatPulse, '#fffce8');
    c.restore();
  }
}
function needle(h) {
  const x = X(h.center) - camera,
    y = baseline + ground(h.center);
  c.save();
  c.translate(x, y + 3);
  c.scale(1, h.size / 54);
  glow(0, -27, 67, '#ff473990', '#ef493500');
  path(
    'M-37 10L-34 -14 -19 -5 -18 -35 -7 -22 6 -61 13 -21 28 -37 24 -7 39 -12 34 13Z',
    '#140e21',
    '#ff8768',
    1.6,
  );
  path('M6 -61L4 -15 -9 -4ZM28 -37L24 -7 14 2ZM-18 -35L-6 -16 -14 -7Z', '#ac3647');
  path('M-2 -14L3 -26 6 -16 1 -4Z', '#ff7254');
  for (let i = 0; i < 8; i++) {
    const f = mod(hash(i) + clock * 0.68, 1);
    c.globalAlpha = 1 - f;
    gleam(hash(i + 12) * 54 - 27, -13 - 61 * f, 3.5, P.scarf);
  }
  c.restore();
}
// Float the three gusts beyond the board nose, pointing into the jump.
function takeoffMark(h) {
  const before = beats[h.i - 1].t;
  const phase = clamp((sim - before) / (h.t - before));
  const fade = smooth((h.t + 0.10 - sim) / 0.10);
  if (!fade) return;
  const peak = smooth((phase - 0.77) / 0.23);
  c.save();
  const lip = h.gap ? h.left : h.t;
  c.translate(max(X(lip) + 12, X(h.t) + 60) - camera, baseline + ground(lip) - 22);
  c.globalAlpha = fade * (0.35 + phase * 0.65);
  glow(24, -13, 35 + 20 * peak, '#ffc25899', '#ff933300');
  for (let i = 0; i < 3; i++) {
    const lit = smooth(phase * 3 - i);
    c.save();
    c.translate(i * 20, -i);
    c.rotate(0.4);
    c.scale(1 + 0.1 * peak, (0.62 + 0.22 * i) * (0.76 + 0.24 * lit + 0.18 * peak));
    c.globalAlpha = fade * (0.84 + 0.16 * lit);
    const stroke = 'M-7 1 Q4 -5 15 -36 Q14 -16 2 -1 Q-1 2 -7 1Z';
    path(stroke, null, '#713431ac', 3);
    path(stroke, vertical(0, -31, '#ff983e', P.gold, P.sun));
    c.globalAlpha = fade * (0.84 * lit + 0.16 * peak);
    path(stroke, '#ffe579');
    c.restore();
  }
  c.restore();
}

function landingBand(h) {
  const start = beats[h.i + (h.long ? 1 : 0)].t;
  const remaining = h.end - sim;
  if (remaining < -windowSec) return;
  const approach = clamp(1 - remaining / (h.end - start));
  const flash = remaining > 0 ? 0 : 1 - smooth(-remaining / windowSec);
  const flare = landing?.h === h ? 1 - smooth((sim - landing.t) / 0.38) : 0;
  const intensity = max(flare, approach);
  const a = h.end - windowSec,
    b = h.end + windowSec;
  const surface = (s) => baseline + (h.rail ? railY(h, s) : ground(s));
  c.save();
  c.globalAlpha = remaining > 0 ? 1 : flash;
  const bank = new Path2D();
  for (let i = 0; i <= 16; i++) {
    const s = mix(a, b, i / 16);
    bank.lineTo(X(s) - camera, surface(s));
  }
  const x = X(h.end) - camera,
    y = surface(h.end);
  glow(x, y, 40 + 24 * intensity, '#fffad68c', '#ffb34b33', '#ff863500');
  path(bank, null, '#472235', 12);
  path(bank, null, '#ffc57d', 9);
  path(bank, null, '#fff2cf', 4.5 + intensity);
  line(x, y - 19, x, y + 15, '#502536', 6);
  line(x, y - 18, x, y + 14, '#ffffed', 3);
  if (sim >= start) {
    // Follow the actual receiving surface, including elevated arch rails.
    const s = mix(a, h.end, approach);
    const u = X(s) - camera,
      v = surface(s);
    const size = 16 + 2 * cos(TAU * approach * 2) + 21 * flash;
    glow(u, v, size * 2.4, '#ffffef', '#ffdf8899', '#ff9f3700');
    gleam(u, v, size + 3, '#e78542');
    gleam(u, v, size, '#fffffa');
    disc(u, v, 4 + 4 * flash, '#ffffff');
  }
  c.restore();
}
function terrain() {
  const a = rider.s - (px + 230) / speed,
    b = rider.s + (W - px + 230) / speed;
  const visible = course.filter((h) => h.end > a - 0.7 && h.t < b + 0.7);
  for (const h of visible) if (h.kind === 'wind') windArc(h);
  let start = a,
    left = null;
  function section(end, right) {
    if (end <= start) return;
    const top = new Path2D();
    const x1 = X(start) - camera,
      x2 = X(end) - camera,
      y1 = baseline + ground(start),
      y2 = baseline + ground(end);
    top.moveTo(x1, y1);
    for (let s = start + 0.016; s < end; s += 0.016) top.lineTo(X(s) - camera, baseline + ground(s));
    top.lineTo(x2, y2);
    const bottom = new Path2D(top);
    const edge = (x, y, sign) => {
      for (const [dx, dy] of [
        [5, 14],
        [2, 27],
        [14, 35],
        [18, 62],
        [32, 76],
        [32, 98],
        [46, 121],
        [49, 180],
        [68, 236],
        [73, H],
      ]) {
        bottom.lineTo(x + dx * sign, y + dy);
      }
    };
    edge(x2, y2, -1);
    bottom.lineTo(x1 + 68, y1 + H);
    if (left) {
      bottom.lineTo(x1 + 50, y1 + 174);
      bottom.lineTo(x1 + 35, y1 + 138);
      bottom.lineTo(x1 + 30, y1 + 82);
      bottom.lineTo(x1 + 13, y1 + 68);
      bottom.lineTo(x1 + 16, y1 + 45);
      bottom.lineTo(x1 + 3, y1 + 37);
    }
    bottom.closePath();
    // Carve openings only where a whole arch fits beneath the bank.
    if (right && x2 - x1 > 206) {
      bottom.moveTo(x2 - 200, H + 16);
      bottom.lineTo(x2 - 200, y2 + 133);
      bottom.quadraticCurveTo(x2 - 193, y2 + 68, x2 - 131, y2 + 45);
      bottom.quadraticCurveTo(x2 - 88, y2 + 64, x2 - 74, y2 + 126);
      bottom.lineTo(x2 - 74, H + 16);
      bottom.closePath();
    }
    if (left)
      for (let x = x1 + 79; x + 104 < x2 - (right ? 225 : 78); x += 131) {
        const y = baseline + 128;
        bottom.moveTo(x, H + 12);
        bottom.lineTo(x, y + 69);
        bottom.quadraticCurveTo(x + 3, y + 22, x + 51, y);
        bottom.quadraticCurveTo(x + 99, y + 22, x + 102, y + 69);
        bottom.lineTo(x + 102, H + 12);
        bottom.closePath();
      }
    c.fillStyle = vertical(baseline - 55, baseline + 156, '#351b34', P.foreground, '#100c1c');
    c.fill(bottom, 'evenodd');
    path(top, null, '#ff825e80', 4.7);
    path(top, null, '#ffc280', 1.35);
    c.save();
    c.clip(bottom, 'evenodd');
    for (let i = 1; i <= 5; i++) {
      c.save();
      c.translate(-i * 7, 4 + i * i * 3.2);
      path(top, null, '#fc8c5a19', 1.2);
      c.restore();
    }
    for (let i = Math.ceil(start * 46); i < end * 46; i++) {
      const s = i / 46;
      rect(X(s) - camera, baseline + ground(s) + hash(i + 55) ** 2 * 33, hash(i) * 4 + 1, 1.2, '#ffb25c50');
    }
    if (right && x2 - x1 > 206) {
      c.save();
      c.translate(x2, y2);
      path(
        'M-211 158Q-210 68 -131 34Q-68 58 -63 153 M-208 158Q-206 72 -131 39Q-73 61 -68 153',
        null,
        '#e28b578a',
        2,
      );
      path('M-140 31L-132 49 -122 31 -131 23Z', '#db8857');
      path('M-17 1L-39 29 -34 46 -62 73 -43 44 -48 30Z', '#a456486e');
      c.restore();
    }
    if (left) {
      // The far bank is supported by a vaulted stone span.
      const color = '#f6956352';
      for (let x = x1 + 74; x + 109 < x2 - (right ? 225 : 78); x += 131) {
        const y = baseline + 211;
        c.beginPath();
        c.moveTo(x, H + 12);
        c.lineTo(x, y - 16);
        c.quadraticCurveTo(x + 9, y - 81, x + 56, y - 92);
        c.quadraticCurveTo(x + 111, y - 70, x + 112, y - 16);
        c.lineTo(x + 112, H + 12);
        c.strokeStyle = color;
        c.lineWidth = 2;
        c.stroke();
      }
    }
    c.restore();
    if (right || left) {
      const x = right ? x2 : x1,
        y = right ? y2 : y1;
      for (let i = 0; i < 8; i++) {
        const dx = (hash(i + 420) * 76 + 4) * (right ? 1 : -1),
          dy = 53 + hash(i + 269) * 205 + 7 * sin(clock + i);
        c.save();
        c.translate(x + dx, y + dy);
        c.rotate(i * 0.9);
        c.scale(0.5 + hash(i) * 1.4, 1.2);
        path('M-7 -6L3 -8 8 3 -2 13Z', P.midRidge, '#ef927e4a');
        c.restore();
      }
    }
  }
  for (const h of visible) {
    if (h.gap && h.right > a && h.left < b) {
      section(h.left, true);
      start = h.right;
      left = h;
    }
  }
  section(b, false);
  for (const h of visible) {
    if (h.kind === 'spire') needle(h);
    if (h.rail) sandstone(h);
    if (h.kind === 'pillar') pillar(h);
    landingBand(h);
    if (h.kind === 'double') {
      // Two curling gusts echo the pair of turns needed to bank this flight.
      for (let j = 0; j < 2; j++) {
        c.save();
        c.translate(X(mix(h.t, h.end, 0.37 + j * 0.26)) - camera, baseline + h.y - 252);
        c.rotate(-clock * 1.6 + j * 0.7);
        path(
          'M48 0C43 -57 -45 -57 -48 0C-50 50 23 62 37 20C17 57 -45 43 -42 0C-38 -50 38 -52 48 0',
          '#fff3bcad',
        );
        gleam(48, 0, 7, P.sun);
        c.restore();
      }
    }
    const x = X(h.t) - camera,
      y = baseline + h.y;
    for (let i = 0; i < 12; i++) {
      const u = mod(hash(i + 611) + clock * (0.52 + hash(i) * 0.61), 1);
      const a = x - 87 + 96 * u - hash(i + 7) * 11,
        b = y + 24 - u * u * (35 + hash(i) * 40);
      c.globalAlpha = sin(u * Math.PI) * 0.25;
      line(a, b, a + 5, b - 3 * u, '#f9ae68', 1.1);
    }
    c.globalAlpha = 1;
    takeoffMark(h);
    if (h.gap) {
      const end = X(h.right) - camera;

      for (let i = 0; i < 14; i++) {
        const z = mod(clock * (0.26 + 0.26 * hash(i)) + hash(i + 108), 1);
        c.globalAlpha = 0.48 * sin(z * Math.PI);
        disc(
          mix(x + 57, end, hash(i + 24)),
          y + 139 - z * (h.long ? 315 : 218),
          hash(i) * 1.65 + 0.5,
          P.gold,
        );
      }
      c.globalAlpha = 1;
    }
  }
}

// Wind biases the cloth toward a travelling wave. Constrain neighbouring
// nodes after Verlet integration, so a tuck winds from the neck outwards.
function cloth(dt, x, y, k, tuck, angle, sail) {
  const count = 32,
    span = title ? 5.1 : mix(4.45, min(6.95, (px / k - 18) / (count - 1)), sail),
    turn = title ? 0 : rider.turn;
  const charged = rider.air && rider.flip;
  const opening = title || rider.tuck ? 0 : exp(-max(0, sim - rider.release) * 4);
  const coil = tuck * smooth(turn / TAU) * 0.94;
  const gust = rider.lip?.long ? coil : 0;
  const bounds = [];
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1),
      w = u * u * (3 - 2 * u),
      a = angle + u * turn * 0.85;
    const dx = -i * span * (0.94 - 0.03 * sin(u * 6 + clock * 2));
    const dy =
      (-23 * sin(u * 6.8) + 9 * sin(u * 10 - clock * 2) - 44 * u - 42 * opening * sin(u * 3)) * min(1, u * 4);
    const loop = 27 + 42 * u * gust;
    const tx = x + mix(dx, loop * cos(a) - 27 * cos(angle) - 52 * u * gust, coil);
    const billow = -76 * sin(u * 2.72) - 43 * u + 8 * u * sin(10 * u - clock * 5);
    const ty = y + mix(mix(dy, billow, sail), loop * sin(a) - 27 * sin(angle) + 19 * u, coil);
    if (!scarf[i]) scarf[i] = { x: tx, y: ty, ox: tx, oy: ty, step: 1 };
    scarf[i].tx = tx;
    scarf[i].ty = ty;
    bounds.push((1 - 0.66 * w) * (4.3 + 1.35 * sin(9 * u + clock * 4) + opening * 4.9 + gust * 4));
  }
  // Use the previous step length for Verlet velocity. Subdivide slow
  // frames so the hem never snaps past the rider during the unfurl.
  const steps = Math.ceil(dt * 60 - 1e-6);
  for (let i = 0; i < steps; i++) {
    const step = (dt * 60) / steps;
    const drag = 0.73 ** step;
    for (const p of scarf) {
      const v = (drag * step) / p.step;
      const vx = (p.x - p.ox) * v,
        vy = (p.y - p.oy) * v;
      p.ox = p.x;
      p.oy = p.y;
      p.step = step;
      p.x += vx + (p.tx - p.x) * 0.32 * step * step;
      p.y += vy + (p.ty - p.y) * 0.19 * step * step;
    }
    scarf[0].x = x;
    scarf[0].y = y;
    for (let pass = 0; pass < 5; pass++) {
      for (let j = 1; j < count; j++) {
        const p = scarf[j - 1],
          q = scarf[j],
          dx = q.x - p.x,
          dy = q.y - p.y;
        const dif = max(0, 1 - span / max(0.1, Math.hypot(dx, dy))) * 0.46;
        if (j > 1) {
          p.x += dx * dif;
          p.y += dy * dif;
        }
        q.x -= dx * dif;
        q.y -= dy * dif;
      }
    }
    // Relax tight bends without pushing slack segments apart.
    for (let j = 1; j < count - 1; j++) {
      const p = scarf[j],
        a = scarf[j - 1],
        b = scarf[j + 1];
      p.x = mix(p.x, (a.x + b.x) * 0.5, 0.36 * step);
      p.y = mix(p.y, (a.y + b.y) * 0.5, 0.36 * step);
    }
  }
  const ribbon = new Path2D(),
    hem = new Path2D(),
    seam = new Path2D();
  // Run the highlight along the cloth itself, even when the scarf coils.
  const accent = charged ? new Path2D() : null;
  const head = (mod(sim - rider.launch, B) / B) * (count - 1);
  let spark;
  for (const sign of [-1, 1]) {
    for (let j = 0; j < count; j++) {
      const i = sign === 1 ? count - 1 - j : j;
      const p = scarf[i],
        a = scarf[max(i - 1, 0)],
        b = scarf[min(i + 1, count - 1)];
      const dir = atan2(b.y - a.y, b.x - a.x);
      const u = i / (count - 1);
      const spread = sail * sin(Math.PI * u) * (46 - 23 * u);
      const xx = p.x - sign * sin(dir) * bounds[i],
        yy = p.y + sign * (cos(dir) * bounds[i] - spread);
      ribbon.lineTo(xx, yy);
      if (sign === 1) {
        hem.lineTo(xx, yy);
        if (charged && i <= head && i > head - 9) {
          accent.lineTo(xx, yy);
          if (i === floor(head)) spark = { x: xx, y: yy };
        }
        seam.lineTo(xx, yy + spread * (0.5 + 0.27 * sin(7 * u - clock * 3)));
      }
    }
  }
  const tip = scarf[count - 1],
    g = c.createLinearGradient(x, y, tip.x, tip.y);
  g.addColorStop(0, '#971731');
  g.addColorStop(0.28, '#fc393f');
  g.addColorStop(0.72, charged ? '#ff9a3e' : '#dd1e36');
  g.addColorStop(1, charged ? P.sun : '#ff5b44');
  if (sail) {
    c.save();
    c.globalAlpha = sail * 0.72;
    glow(x - 90, y - 94, 123, '#ffed9fc4', '#ffab4600');
    c.restore();
  }
  path(ribbon, g);
  if (sail) {
    c.save();
    c.globalAlpha = sail;
    path(ribbon, vertical(y - 133, y - 22, '#fff5ab', '#ffae49cc', '#fa333197', '#ab133dbb'));
    path(seam, null, '#ffef9eb8', 1.6);
    c.restore();
  }
  if (charged) {
    path(hem, null, '#e47826', 6);
    path(hem, null, P.gold, 3.8);
    path(accent, null, '#fffbd2', 4.5);
    glow(spark.x, spark.y, 28, '#fffdd7', '#ffc5338c', '#ff8b3200');
    gleam(spark.x, spark.y, 12, '#fffef0');
  } else path(hem, null, '#ff9272', 0.88 + 1.8 * sail);
  if (!title) {
    for (let i = 0; i < 3; i++) {
      const p = scarf[6 + i * 4];
      if (sdk.health > i * 33) {
        disc(p.x, p.y, 2.65, P.gold);
        gleam(p.x, p.y, 4.2, P.sun);
      }
    }
    if (dt && rider.air && (strokePath.length === 0 || sim - rider.launch > strokePath.at(-1)[2] + 0.024))
      strokePath.push([(sim - rider.launch) * speed + tip.x * k, rider.y + tip.y * k, sim - rider.launch]);
  }
}
function surfer(x, y, angle, k, dt) {
  const r = rider;
  const crashAge = sim - r.crash;
  const tuck =
    title || !r.air ? 0 : r.tuck ? smooth((sim - r.launch) / 0.2) : 1 - smooth((sim - r.release) / 0.17);
  // Let the cloth fill on release, then spill its wind as the board
  // approaches the actual surface. Short hops keep a narrow streamer.
  const sail =
    !title && r.air && !r.dive && !r.tuck && r.lip?.gap
      ? smooth((sim - r.release) / 0.2) * smooth((ground(r.s) - r.y) / 108) * r.lift
      : 0;
  const squash = title ? 0 : sin(clamp((sim - r.land) / 0.25) * Math.PI);
  const bob = title ? sin(clock * 2) * 0.52 : sin(sim * 10) * 0.79;
  if (!title && r.rescue && sim < r.rescue) {
    const u = (sim - r.crash) / (r.rescue - r.crash);
    y += sin(u * Math.PI) * (H * 0.29);
    c.save();
    c.globalAlpha = sin(u * Math.PI);
    glow(x, y, 87, '#ffd278bb', '#ff816400');
    c.restore();
  }
  if (!title && crashAge < 0.43) {
    angle += TAU * smooth(crashAge / 0.43);
    y -= sin((crashAge / 0.43) * Math.PI) * 48;
  }
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  if (!title && r.s < r.protectedTo) c.globalAlpha = 0.58 + 0.28 * cos(sim * 32);
  if (!title && r.dive) {
    path(
      'M-14 -10Q-44 -76 -62 -142L-5 -43 4 -104 12 -7Z',
      vertical(-126, 0, '#ffd97000', '#ff9755b0', '#fff6bc'),
    );
    glow(6, -7, 47, '#ffb741bf', '#ff883300');
  }
  const turn = angle;
  const shoulderX = 5 + 6 * tuck - 8 * sail,
    shoulderY = -43 + 12 * tuck + 6 * squash + bob - 10 * sail;
  const ax = cos(turn) * shoulderX - sin(turn) * (shoulderY + 25),
    ay = -25 + sin(turn) * shoulderX + cos(turn) * (shoulderY + 25);
  cloth(dt, ax, ay, k, tuck, angle, sail);
  c.translate(0, -25);
  c.rotate(angle);
  c.translate(0, 25);
  const ink = '#140e20',
    shade = '#30152a';
  const wake = !title && !r.air && r.flipBoost ? smooth((r.boost + B - sim) / (0.3 * B)) : 0;
  if (!title && sim < r.chargedTo) {
    const energy = clamp((r.chargedTo - sim) / B);
    c.save();
    c.globalAlpha *= energy;
    glow(33, -5, 28, '#ffec93ce', '#ff8a4100');
    gleam(32, -5, 7, P.sun);
    c.restore();
  }
  if (wake) {
    c.save();
    c.globalAlpha *= wake;
    c.translate(-26, -2);
    c.scale(0.35 + 0.65 * smooth((sim - r.boost) / 0.09), wake);
    const fire = stops(c.createLinearGradient(-215, 0, 0, 0), ['#ff792300', '#ff982e', P.gold, '#fffbd1']);
    path('M8 0Q-80 -19 -216 -8Q-118 -7 -73 1L-174 7Q-48 9 8 0', fire);
    path('M6 0Q-75 -10 -162 -6Q-70 1 6 2', '#fff9ba');
    path('M-20 -5Q-86 -26 -190 -17Q-98 -19 -20 -5', fire);
    glow(-12, 0, 48, '#fff9b6', '#ffb3298a', '#ff8c1700');
    gleam(-9, 0, 16, '#fffef0');
    c.restore();
  }
  path(
    'M-36 -6 Q-31 -2 -18 -3 L23 -3 Q33 -3 38 -9 Q37 -1 24 0 Q-7 2 -28 -1Z',
    ink,
    wake ? P.sun : '#ffb264',
    0.72,
  );
  path('M-31 -3 Q-23 -5 -8 -4L23 -4Q-14 -1 -31 -3', P.gold);
  const hip = -6 + 3 * tuck,
    hy = -23 + 6 * tuck + 5 * squash + bob - 7 * sail;
  c.save();
  c.translate(hip, hy);
  c.scale(1, -hy / 23);
  path('M-4 -4Q-9 1 -8 8L-13 17 -17 18 -18 21 -6 21 -3 19 -6 17 3 11 8 1Z', shade);
  path('M-7 -2Q-7 4 -2 6L16 8 19 18 17 21 31 21Q32 19 25 17L24 5Q23 1 18 0L5 -5Z', ink);
  path('M10 1Q19 0 22 4L24 14 22 4Z', '#9a473a');
  c.restore();
  c.save();
  c.translate(shoulderX, shoulderY);
  c.rotate(0.32 * tuck - 0.25 * sail);
  c.save();
  c.rotate(0.72 * sail);
  path('M-2 -3Q-9 -3 -17 5L-27 5 -32 7 -29 8 -34 10 -30 11 -24 9 -13 10 -1 5Z', shade);
  c.restore();
  path('M0 -5Q-9 -4 -14 6 Q-19 15 -34 18L-27 20 -31 24Q-16 26 -3 21L3 9 7 0Z', ink);
  path('M-16 9Q-18 16 -30 18L-18 18 -10 14Z', '#492036');
  c.save();
  c.rotate(-0.1 * sail);
  c.scale(1 + 0.33 * sail, 1 - 0.35 * sail);
  path('M5 -3Q9 -1 9 7L16 12 26 6 28 4 31 5 28 7 30 8 25 9 17 17Q15 18 10 15L1 9Z', ink);
  c.restore();
  path('M-2 -1Q-5 -5 -4 -10Q-3 -17 4 -19Q13 -20 15 -11L16 -8 14 -7Q13 -2 10 0L6 2Z', ink);
  path('M-3 -12Q-9 -14 -12 -9Q-15 -4 -20 -6Q-16 -1 -11 -4L-5 -6Z', ink);
  path('M-4 -10Q-2 -19 6 -19Q14 -18 15 -11L11 -13 0 -13Z', '#452035');
  path('M-4 -14Q4 -24 12 -17L15 -12Q11 -19 -4 -14', P.gold);
  path('M8 -9L15 -10 12 -8Z', '#ffca79');
  path('M-6 -5Q3 -1 12 -4L11 1Q8 5 -4 3L-10 0Z', P.scarf);
  path('M-7 -4L6 -1 11 -2 5 1Z', '#ffb06d');
  path('M-12 12L0 16 -3 18 -15 15Z', '#a3353b');
  disc(-5, 16, 1.6, P.gold);
  c.restore();
  c.restore();
}
function motes() {
  for (let i = 0; i < 121; i++) {
    const z = hash(i + 41),
      x = mod(hash(i + 678) * W - clock * (13 + z * 54) - camera * (0.35 + z * 0.37), W);
    const y = mod(hash(i + 65) * H * 0.62 - (clock * 5 + wind * 26) * z, H * 0.62) + H * 0.26;
    c.globalAlpha = (0.4 + 0.28 * sin(clock * 1.5 + i)) * (0.6 + 0.4 * z) * (1 - 0.65 * smooth(y / H));
    if (i % 13 === 0) gleam(x, y, 3 + z * 3, P.sun);
    else line(x, y, x + z * (2 + wind * 14), y - z * (0.5 + wind * 4), P.sun, 0.55 + z);
  }
  c.globalAlpha = 1;
  if (storm > 0.01) {
    for (let i = 0; i < 5; i++) {
      const x = mod(clock * (75 + i * 9) + i * 568, W + 560) - 270,
        y = H * (0.17 + 0.067 * i) + 30 * sin(clock + i);
      c.save();
      c.translate(x, y);
      c.scale(0.66 + 0.16 * i, 0.78);
      c.globalAlpha = storm * 0.84;
      const u = sin(clock * 2 + i) * 32;
      path(
        'M-174 ' +
          u +
          ' Q-130 44 -62 0Q-26 -21 0 -4 Q15 -16 26 -11 Q16 -8 9 2 Q26 5 29 13 Q10 6 -1 3 Q-30 -16 -70 8Q-125 42 -174 ' +
          u,
        i % 2 ? '#ffa989' : '#fff4b5',
      );
      gleam(0, 0, 8, P.sun);
      c.restore();
    }
  }
}
function dust(dt) {
  const bank = rider.grind || sim - rider.boost < rider.boostSpan / 2;
  if (!rider.air && dt > 0 && sim - rider.crash > 0.38 && !(rider.rescue > sim)) {
    dustBudget += dt * (rider.grind ? 300 : bank ? 180 : 72);
    spray(
      floor(dustBudget),
      bank ? P.gold : '#ffba7d',
      bank ? 1.15 : 0.46,
      rider.grind ? 1 : bank ? 0.62 : 0.4,
    );
    dustBudget %= 1;
  }
  for (const p of particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 220 * dt;
    c.globalAlpha = p.opacity * clamp(1 - p.age / p.life);
    const x = p.x - camera,
      y = p.y + baseline;
    line(x, y, x + max(1, -p.vx * 0.054), y - p.vy * 0.023, p.color, p.size);
  }
  particles = particles.filter((p) => p.age < p.life);
  c.globalAlpha = 1;
}
function paint(dt) {
  title = sdk.state === 'ready';
  // Follow the arc partway across the frame, keeping both banks in view.
  const crossing = course.find((h) => h.long && sim > h.t - B && sim < h.end + B);
  const pan = crossing ? pulse(sim, crossing.t - B, crossing.end + B, B) : 0;
  const zoom = crossing ? mix(1, min(1, (W * 0.69) / (X(crossing.end) - X(crossing.t))), pan) : 1;
  px = W * (portrait ? 0.215 : 0.263);
  if (crossing)
    px +=
      pan *
      smooth((sim - crossing.t) / (crossing.end - crossing.t)) *
      min(W * 0.46, max(0, (X(crossing.right) - X(crossing.left)) * zoom - px + 155));
  camera = title ? 0 : X(rider.s) - px / zoom;
  c.save();
  const j = title ? 0 : clamp(1 - (sim - rider.crash) / 0.28);
  if (j) {
    rect(0, 0, W, H, P.foreground);
    c.translate(j * 7 * cos(sim * 67), j * 6 * sin(sim * 91));
  }
  light(sim);
  aurora(sim);
  sun();
  atmosphere(sim);
  landscape();
  motes();
  if (title) {
    const [x, y, theta] = titleDune();
    const shade = portrait
      ? c.createLinearGradient(0, 0, 0, H * 0.53)
      : c.createLinearGradient(0, 0, W * 0.61, 0);
    rect(0, 0, W, H, stops(shade, ['#20143172', '#36162f45', '#49163600']));
    surfer(x, y, theta, min(2.19, W / 643, H / 362), dt);
  } else {
    c.save();
    c.translate(0, baseline * (1 - zoom));
    c.scale(zoom, zoom);
    const screenWidth = W;
    W /= zoom;
    px /= zoom;
    terrain();
    dust(dt);
    surfer(px, baseline + rider.y - 2, rider.angle, 1.16, dt);
    if (flashes > 0) {
      glow(px, baseline + rider.y, 116, 'rgba(255,205,89,' + flashes * 0.27 + ')', '#ffa95800');
      flashes = max(0, flashes - dt * 3.7);
    }
    W = screenWidth;
    px *= zoom;
    c.restore();
    if (j) rect(0, 0, W, H, 'rgba(255,73,52,' + j * 0.21 + ')');
  }
  c.restore();
  const edge = stops(
    c.createRadialGradient(W / 2, H * 0.48, H * 0.18, W / 2, H * 0.48, Math.hypot(W, H) * 0.59),
    ['#120d1d00', '#120d1d05', '#0c082153'],
  );
  rect(0, 0, W, H, edge);
  rect(0, 0, W, H, texture);
  if (!title && !sdk.noText) {
    const l = 0.23 * W,
      y = H - 36,
      x = W * 0.5 - l * 0.5,
      u = x + l * clamp(sim / sdk.duration);
    line(x, y, x + l, y, '#fff2cc47', 1.2);
    line(x, y, u, y, P.gold, 1.4);
    gleam(u, y, 6, P.sun);
    for (const d of drops) disc(x + (l * d.t) / sdk.duration, y, 2, P.gold);
    if (sdk.state !== 'playing') rect(0, 0, W, H, '#140d29a6');
  }
}

// UI bindings
const startButton = $('ba-start-btn');
const zh = sdk.lang === 'zh';
const txt = (en, cn) => (zh ? cn : en);
const touch = navigator.maxTouchPoints > 0;
const routesUI = document.querySelectorAll('#route button');
function showRoute() {
  routesUI.forEach((button) =>
    button.setAttribute('aria-pressed', String(button.dataset.diff === sdk.difficulty)),
  );
  const best = sdk.getBestRecord();
  $('best').textContent =
    txt('Personal best  ·  ', '个人最佳　·　') +
    (best ? best.score.toLocaleString() + '  ' + best.grade : '—');
}
routesUI.forEach((button, i) => {
  if (zh) button.querySelector('span').textContent = ['标准', '大师', '超频'][i];
  button.onclick = () => {
    if (sdk.state !== 'ready') return;
    buildCourse(button.dataset.diff);
    reset();
    showRoute();
  };
});
if (zh) {
  document.documentElement.lang = 'zh';
  document.querySelector('#auto span').textContent = '自动游玩';
  $('route').ariaLabel = '难度';
  $('change').textContent = '更换难度';
  document
    .querySelectorAll('#results span')
    .forEach((node, i) => (node.textContent = ['评级', '最高倍率', '空翻', '滑过拱桥', '俯冲击碎'][i]));
  document
    .querySelectorAll('footer span')
    .forEach((node, i) => (node.textContent = ['轻点起跳', '长按空翻', '松开滑翔', 'S / ↓ / 右键俯冲'][i]));
}
if (touch) $('dive-hint').textContent = txt('Swipe down to dive', '下滑俯冲');
function showResults(finished) {
  // Make precision matter independently of surviving the three scarf knots.
  const accuracy = (100 * (0.6 * sdk.hits + 0.4 * stats.timed)) / course.length;
  const grade = sdk.computeGrade(accuracy, finished);
  const record =
    !assisted && sdk.score > 0 && sdk.saveRunRecord({ ...stats, grade, timingAccuracy: accuracy });
  $('grade').textContent = grade;
  $('peak').textContent = '×' + sdk.peakMultiplier;
  $('flips').textContent = stats.flips;
  $('grinds').textContent = stats.archGrinds;
  $('shatters').textContent = stats.diveShatters;
  const best = record?.best ?? sdk.getBestRecord();
  $('stats').textContent += assisted
    ? txt('  ·  Exhibition', '　·　演示局')
    : !record && !best
      ? ''
      : record?.isNewBest
        ? txt('  ·  New personal best', '　·　刷新个人最佳')
        : txt('  ·  Best ', '　·　最佳 ') + best.score.toLocaleString();
}
let uiState = '',
  input = null;
function syncUI() {
  const state = sdk.state;
  $('auto').setAttribute('aria-pressed', String(sdk.autoPlay));
  $('mute').setAttribute('aria-pressed', String(muted));
  $('mute').ariaLabel = muted ? txt('Unmute', '开启声音') : txt('Mute', '静音');
  $('pause').ariaLabel = state === 'paused' ? txt('Resume', '继续') : txt('Pause', '暂停');
  $('restart').ariaLabel = txt('Restart', '重新开始');
  if (state === uiState) return;
  uiState = state;
  document.body.dataset.state = state;
  const ready = state === 'ready',
    paused = state === 'paused',
    finished = state === 'finished';
  const heading = $('cover');
  if (ready) {
    showRoute();
    if (zh) {
      heading.children[0].textContent = manifest.titleZh.slice(0, 2);
      heading.children[1].textContent = manifest.titleZh.slice(2);
    }
  } else if (state !== 'playing') {
    $('message').textContent = paused
      ? txt('Paused', '暂停')
      : finished
        ? txt('Ride complete', '抵达云端')
        : txt('Wind lost', '风歇了');
  }
  $('eyebrow').textContent = ready
    ? txt('Rhythm sandboarding', '节奏滑沙')
    : txt(manifest.title, manifest.titleZh);
  const hint = {
    fall: txt(
      'Jump on the third gold stroke. Release at the top to glide.',
      '第三道金纹亮起时起跳，在最高点松开滑翔。',
    ),
    impact: txt('Release before landing to level the board.', '落地前松开，让滑板回正。'),
    spire: txt('Jump when all three gold strokes light up.', '三道金纹全亮时起跳。'),
    pillar: txt(
      'Dive as the cracked pillar reaches your board, or carry a boost through it.',
      '滑板接近裂柱时俯冲，或带着加速冲破它。',
    ),
  };
  $('hint').hidden = state !== 'failed';
  $('hint').textContent = hint[rider.failure] || '';
  $('stats').hidden = ready;
  $('stats').textContent = txt(
    sdk.hits + ' crossings  ·  ' + sdk.score.toLocaleString() + ' points',
    '越过 ' + sdk.hits + ' 道天险　·　' + sdk.score.toLocaleString() + ' 分',
  );
  $('results').hidden = !finished && state !== 'failed';
  if (!$('results').hidden) showResults(finished);
  startButton.querySelector('span').textContent = ready
    ? txt('Begin ride', '出发')
    : paused
      ? txt('Resume', '继续')
      : txt('Ride again', '再来一次');
  if (state !== 'playing') input = null;
}
function primary() {
  if (startButton.disabled) return;
  if (sdk.state === 'ready') sdk.start(sdk.songTime);
  else if (sdk.state === 'paused') sdk.resume();
  else if (sdk.state !== 'playing') sdk.restart();
}
function pause() {
  if (sdk.state === 'playing') sdk.pause();
  else if (sdk.state === 'paused') sdk.resume();
}
function press(key) {
  if (input !== null || sdk.autoPlay || sdk.state !== 'playing') return;
  input = key;
  launch();
}
function lift(key) {
  if (key === input) {
    input = null;
    release();
  }
}
function setAuto(v) {
  if (sdk.autoPlay !== Boolean(v)) {
    release();
    input = null;
    plan = null;
    sdk.autoPlay = Boolean(v);
    if (sdk.autoPlay && sdk.state !== 'ready') assisted = true;
  }
  syncUI();
}
startButton.onclick = primary;
$('change').onclick = () => {
  sdk.state = 'ready';
  sdk.seek(0);
  syncUI();
};
$('pause').onclick = pause;
$('restart').onclick = () => sdk.restart();
$('auto').onclick = () => setAuto(!sdk.autoPlay);
$('mute').onclick = () => {
  muted = !muted;
  if (sdk.analyser) {
    if (muted) sdk.analyser.disconnect();
    else sdk.analyser.connect(sdk.audioCtx.destination);
  }
  syncUI();
};
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || startButton.disabled) return;
  if (
    !['Space', 'KeyS', 'ArrowDown', 'ArrowUp', 'KeyW', 'KeyP', 'KeyR', 'Escape', 'KeyA', 'KeyM'].includes(
      e.code,
    )
  )
    return;
  e.preventDefault();
  if (e.repeat) return;
  switch (e.code) {
    case 'KeyS':
    case 'ArrowDown':
      if (!sdk.autoPlay && sdk.state === 'playing') dive();
      break;
    case 'Escape':
    case 'KeyP':
      pause();
      break;
    case 'KeyR':
      sdk.restart();
      break;
    case 'KeyA':
      setAuto(!sdk.autoPlay);
      break;
    case 'KeyM':
      $('mute').click();
      break;
    default:
      if (sdk.state === 'playing') press(e.code);
      else primary();
  }
});
window.addEventListener('keyup', (e) => lift(e.code));
let touchStart;
function rightDive(e) {
  if (e.button !== 2) return;
  e.preventDefault();
  if (!sdk.autoPlay && sdk.state === 'playing') dive();
}
// A second mouse button on an already held pointer only emits mousedown.
canvas.addEventListener('mousedown', rightDive);
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' && e.pointerId === input && e.clientY > touchStart + 38) dive();
});
canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 2) return rightDive(e);
  touchStart = e.clientY;
  if (!e.isPrimary || e.button !== 0) return;
  e.preventDefault();
  if (sdk.state === 'playing') {
    canvas.setPointerCapture(e.pointerId);
    press(e.pointerId);
  } else if (sdk.noText) primary();
});
for (const type of ['pointerup', 'lostpointercapture', 'pointercancel']) {
  canvas.addEventListener(type, (e) => lift(e.pointerId));
}
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sdk.pause();
});
window.addEventListener('blur', () => {
  if (input !== null) lift(input);
});

await loading;
buildCourse(sdk.difficulty);
reset();
const api = window.__BA_GAME__;
const getState = api.getState;
api.getState = () => ({
  ...getState(),
  ...stats,
  difficulty: sdk.difficulty,
  phase: sdk.getIntensityPhase().tier,
  riskMultiplier: sdk.riskMultiplier,
  peakMultiplier: sdk.peakMultiplier,
  diving: rider.dive,
  grinding: !!rider.grind,
  airborne: rider.air,
  hazards: course.length,
  landingWindow: windowSec,
});
api.setAutoPlay = setAuto;
sdk
  .on('start', (t) => {
    if (uiState !== 'paused' || abs(t - sim) > 0.01) reset(t);
    syncUI();
  })
  .on('pause', () => {
    if (input !== null) lift(input);
    syncUI();
  })
  .on('restart', () => {
    uiState = '';
    reset();
  })
  .on('seek', (t) => {
    input = null;
    reset(t);
  })
  .on('beat', (b) => {
    if (b.beatInBar === 0 && b.bar !== lastBar) {
      lastBar = b.bar;
      if (!rider.air) spray(8, P.gold, 0.48);
    }
  })
  .on('drop', (d) => {
    flashes = d.intensity;
    spray(36, P.gold, 1.6);
  });
startButton.disabled = false;
syncUI();
let previous = performance.now();
function frame(now) {
  const dt = clamp((now - previous) / 1000, 0, 0.08);
  previous = now;
  const active = sdk.state === 'playing';
  if (active || sdk.state === 'ready') clock += dt;
  if (active) {
    sdk.tick(dt);
    while (sim < sdk.songTime - 1e-7 && sdk.state === 'playing') step(min(STEP, sdk.songTime - sim));
    const score = String(sdk.score).padStart(6, '0');
    const combo =
      '×' + sdk.riskMultiplier + (sdk.combo > 1 ? '  ·  ' + sdk.combo + txt(' chain', ' 连击') : '');
    if ($('score').textContent !== score) $('score').textContent = score;
    if ($('combo').textContent !== combo) $('combo').textContent = combo;
    if (sdk.state !== uiState) syncUI();
  }
  paint(active || sdk.state === 'ready' ? dt : 0);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
