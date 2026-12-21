import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';

const $ = (id) => document.getElementById(id);
const { PI, sin, cos, abs, min, max, exp, floor, hypot, atan2 } = Math;
const TAU = 2 * PI,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const delta = (a, b) => atan2(sin(a - b), cos(a - b));
const distance = (a, b) => abs(delta(a, b));
const polar = (a, r) => [r * cos(a), r * sin(a)];
const rand = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const clock = (t) => Math.floor(t / 60) + ':' + String(floor(t % 60)).padStart(2, '0');

// Hand-cut, forward-raked lettering. Shared cut lines run through adjacent glyphs.
function wordmark() {
  const letters = {
    V: 'M0 0H27L40 86 53 0H80L57 124H23Z',
    O: 'M0 15L15 0H65L80 15V109L65 124H15L0 109ZM28 24V100H52V24Z',
    R: 'M0 0H65L80 15V60L66 74 82 124H52L39 78H28V124H0ZM28 24V54H52V24Z',
    T: 'M0 0H80V26H54V124H26V26H0Z',
    E: 'M0 0H78V24H28V49H70V73H28V100H78V124H0Z',
    X: 'M0 0H30L40 36 52 0H81L57 61 82 124H51L40 86 28 124H-1L23 62Z',
    B: 'M0 0H65L80 15V50L69 61 80 72V109L65 124H0ZM28 24V50H52V24ZM28 73V100H52V73Z',
    A: 'M-2 124L20 0H60L82 124H54L51 100H29L26 124ZM32 77H48L40 25Z',
    K: 'M0 0H28V45L50 0H81L51 57 82 124H51L32 80 28 88V124H0Z',
  };
  const word = (w, y) =>
    '<g transform="translate(17 ' +
    y +
    ') skewX(-7) scale(' +
    566 / (w.length * 87 - 7) +
    ' 1)">' +
    [...w].map((c, i) => '<path transform="translate(' + i * 87 + ' 0)" d="' + letters[c] + '"/>').join('') +
    '</g>';
  const rng = rand(19);
  let dust = '';
  for (let i = 0; i < 2500; i++)
    dust +=
      'M' +
      ((rng() * 600) | 0) +
      ' ' +
      ((rng() * 264) | 0) +
      'l' +
      (rng() * 3).toFixed(1) +
      ' -0.6v' +
      (rng() * 1.4).toFixed(1) +
      'z';
  $('mark').innerHTML =
    '<defs><mask id="chips"><rect width="600" height="264" fill="white"/><path d="' +
    dust +
    '" opacity=".48"/><path d="M-2 118L227 66 47 112ZM605 159L375 213 554 166Z"/></mask></defs><g mask="url(#chips)" fill="#ece6db" fill-rule="evenodd">' +
    word('VORTEX', 2) +
    word('BREAKER', 136) +
    '</g>';
}
wordmark();
const canvas = $('world'),
  ctx = canvas.getContext('2d', { alpha: false });
const [manifest, analysis, blueprint] = await Promise.all(
  ['manifest', 'analysis', 'design/blueprint'].map(async (n) => (await fetch('../' + n + '.json')).json()),
);
const { boneChalk: bone, moltenGold: gold, crimsonCore: red, obsidian: ink } = blueprint.palette;
const sdk = new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest });
const { beats, sections, drops, onsets } = analysis,
  beat = sdk.beatInterval;
const init = sdk.init();
let W, H, dpr, sky, hole, portrait;
function surface(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function polygon(g, points, color, edge, width = 1) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke();
  }
}
function line(g, points, color, width = 1) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
function arc(g, r, a, b, color, width = 1) {
  g.beginPath();
  g.arc(0, 0, r, a, b);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
function glow(g, x, y, r, color) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'transparent');
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
function local(a, r, fn) {
  ctx.save();
  ctx.rotate(a);
  ctx.translate(r, 0);
  fn(ctx);
  ctx.restore();
}

// Bake a turbulent accretion flow once. Inverse-map each pixel through two
// bent discs, one skimming the near horizon and one curling behind the void.
function accretion() {
  const rng = rand(271),
    field = Float32Array.from({ length: 65536 }, () => rng());
  function noise(x, y) {
    const i = floor(x),
      j = floor(y),
      a = i & 255,
      b = (i + 1) & 255,
      c = (j & 255) << 8,
      d = ((j + 1) & 255) << 8;
    x -= i;
    y -= j;
    x *= x * (3 - 2 * x);
    y *= y * (3 - 2 * y);
    return (
      (1 - y) * (field[a + c] * (1 - x) + field[b + c] * x) + y * (field[a + d] * (1 - x) + field[b + d] * x)
    );
  }
  function stream(u, v) {
    return (
      noise(u, v) * 0.46 + noise(u * 2, v * 3) * 0.26 + noise(u * 5, v * 9) * 0.18 + noise(u * 12, v * 24) * 0.1
    );
  }
  const R = 320,
    w = R * 8,
    h = R * 5,
    c = surface(w, h),
    g = c.getContext('2d'),
    buf = g.createImageData(w, h);
  for (let j = 0, k = 0; j < h; j++)
    for (let i = 0; i < w; i++, k += 4) {
      const x = (i - w / 2) / R,
        y = (j - h / 2) / R,
        r = hypot(x, y),
        a = atan2(y, x);
      const d = r - 1,
        grain = rng() - 0.5;
      const warp = noise(x * 3, y * 3) * 0.045 + noise(x * 12, y * 12) * 0.009;
      const u = 3 * a + Math.log(r + 0.1) * 8,
        v = d * 16 + warp * 6;
      const n = stream(u, v),
        m = stream(u * 0.5, v * 0.28);
      const ring = abs(d - 0.006 * (n - 0.5));
      const halo = exp(-ring * 3.1) * (0.16 + m * m * 0.75);
      const filaments = max(0, n - 0.28) ** 2 * 6 * exp(-max(0, d) * 2.2);
      let light = halo + filaments + (0.65 + n) * exp(-ring * 17) + 1.85 * exp(-ring * 116);
      light *= 0.72 - (0.28 * x) / (r + 0.05) - (0.22 * y) / (r + 0.05);
      if (d < 0) light *= exp(d * 82);
      // A ribbon of foreground plasma bends down towards the observer.
      const bend = 0.31 / (1 + x * x * 0.79),
        z = y - bend,
        t = abs(z);
      const sat = stream(1.3 * x + z * 3, 24 * z + warp * 4);
      const gap = clamp((r - 0.83) * 5.9);
      const dust = exp(-t * 3.5) * (0.14 + 1.1 * sat * sat) + exp(-t * 17) * (0.45 + sat);
      const ribbon = (dust + 1.52 * exp(-t * 106)) * (0.32 + sat * 1.14) * exp(-abs(x) * 0.31);
      light += ribbon * (0.1 + 0.95 * gap);
      light += 0.14 * max(0, m - 0.3) * exp(-abs(d) * 1.3);
      light *= clamp((4 - abs(x)) * 0.9) * clamp((2.5 - abs(y)) * 1.6);
      light *= 1 + grain * 0.23;
      const l = light;
      buf.data[k] = min(255, 278 * l);
      buf.data[k + 1] = min(255, 122 * l ** 1.24);
      buf.data[k + 2] = min(249, 42 * l ** 1.85);
      buf.data[k + 3] = 255;
    }
  g.putImageData(buf, 0, 0);
  g.translate(w / 2, h / 2);
  g.scale(R, R);
  for (let i = 0; i < 1600; i++) {
    const a = rng() * TAU,
      r = 1 + rng() ** 2 * 1.25;
    arc(
      g,
      r,
      a,
      a + 0.004 + rng() ** 3 * 0.63,
      'rgba(255,175,73,' + (rng() * 0.45) / r ** 5 + ')',
      0.001 + rng() * 0.003,
    );
  }
  return c;
}

// Fractured basalt with individual planes, light-facing bevels and hairline veins.
function rock(g, x, y, size, rot, seed, hot = false) {
  const rng = rand(seed),
    pts = [];
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(size, size * (0.34 + 0.51 * rng()));
  for (let i = 0; i < 7; i++) pts.push(polar(((i + rng() * 0.6) * TAU) / 7, 0.61 + 0.54 * rng()));
  polygon(g, pts, '#08080b');
  const focus = [rng() - 0.55, rng() - 0.5];
  for (let i = 0; i < 7; i++) {
    const a = pts[i],
      b = pts[(i + 1) % 7],
      l = clamp(-sin(rot + (i * TAU) / 7 + 1)) * 0.65 + rng() * 0.35;
    const n = floor(7 + 45 * l * l);
    polygon(g, [a, b, focus], 'rgb(' + n + ',' + (n - 1) + ',' + (n + 3) + ')');
    if (l > 0.5) line(g, [a, b], hot ? '#ffa540' : '#9c908274', min(0.045, 1.5 / size));
    if (size > 25) {
      for (let q = 0; q < 6; q++) {
        const f = rng(),
          u = a[0] * f + b[0] * (1 - f),
          v = a[1] * f + b[1] * (1 - f);
        line(
          g,
          [
            [u, v],
            [(u + focus[0]) / 2, (v + focus[1]) / 2],
          ],
          '#08080a55',
          0.006,
        );
      }
    }
  }
  if (hot && size > 13) line(g, [pts[4], [-0.2, -0.28], [0.06, -0.3], focus, pts[1]], '#fc8c28', 0.015);
  g.restore();
}
function resize() {
  W = innerWidth;
  H = innerHeight;
  dpr = min(devicePixelRatio || 1, 2);
  portrait = W / H <= 0.8;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  sky = surface(canvas.width, canvas.height);
  const g = sky.getContext('2d'),
    rng = rand(982);
  g.scale(dpr, dpr);
  g.fillStyle = ink;
  g.fillRect(0, 0, W, H);
  glow(g, W * 0.57, H * 0.45, W * 0.63, '#353037');
  for (let i = 0; i < 400; i++)
    glow(g, rng() * W, rng() * H, 10 + rng() * W * 0.13, rng() > 0.56 ? '#7367620e' : '#07070936');
  for (let i = 0; i < (W * H) / 390; i++) {
    g.fillStyle = rng() < 0.15 ? '#fa922c' : '#ebe3d5';
    g.globalAlpha = 0.1 + rng() * 0.7;
    const s = 0.25 + rng() ** 6 * 1.5;
    g.fillRect(rng() * W, rng() * H, s, s);
  }
  g.globalAlpha = 1;
  for (let i = 0; i < (W * H) / 5; i++) {
    g.fillStyle = i % 2 ? '#ffffff0b' : '#0000001c';
    g.fillRect(rng() * W, rng() * H, 1, 1);
  }
}
resize();
addEventListener('resize', resize);
hole = accretion();
function vortex(x, y, r, tilt, power) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = power;
  ctx.drawImage(hole, -4 * r, -2.5 * r, 8 * r, 5 * r);
  ctx.restore();
}
function ship(g, boost = 1) {
  // Local nose points up. Split white armour sits above two recessed thrusters.
  const rng = rand(903);
  for (const sign of [-1, 1]) {
    g.save();
    g.scale(sign, 1);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 50; i++) {
      const x = 11 + rng() * 5,
        y = 24 + boost * (25 + rng() ** 2 * 120);
      line(
        g,
        [
          [x, 20],
          [x + 0.003 * (y - 20) ** 2, y],
        ],
        i % 3 ? '#ff741c27' : '#ffc05b33',
        rng() * 2,
      );
    }
    glow(g, 13, 30, 29, '#f66a17');
    g.globalCompositeOperation = 'source-over';
    polygon(
      g,
      [
        [0, -44],
        [7, -24],
        [8, -5],
        [14, -14],
        [16, 0],
        [34, 28],
        [17, 20],
        [13, 29],
        [5, 23],
        [0, 29],
      ],
      '#111016',
      '#f5e5ca',
      1,
    );
    polygon(
      g,
      [
        [0, -46],
        [6, -22],
        [5, 13],
        [0, 23],
      ],
      sign < 0 ? '#fff4df' : '#afa797',
    );
    polygon(
      g,
      [
        [6, 2],
        [14, -15],
        [14, 12],
        [8, 22],
      ],
      '#ece6db',
    );
    polygon(
      g,
      [
        [16, 2],
        [34, 28],
        [19, 18],
        [15, 12],
      ],
      '#f5ebd9',
    );
    polygon(
      g,
      [
        [11, 0],
        [13, -7],
        [13, 10],
        [11, 14],
      ],
      '#5a5147',
    );
    polygon(
      g,
      [
        [9, 20],
        [16, 16],
        [17, 22],
        [10, 25],
      ],
      gold,
    );
    line(
      g,
      [
        [10, 25],
        [16, 22],
      ],
      '#fff8d7',
      2,
    );
    g.restore();
  }
  polygon(
    g,
    [
      [0, -27],
      [4, -9],
      [0, -3],
      [-4, -9],
    ],
    '#16161c',
  );
  polygon(
    g,
    [
      [0, -23],
      [2, -10],
      [0, -8],
      [-2, -10],
    ],
    gold,
  );
}
const debris = Array.from({ length: 375 }, (_, i) => {
  const rng = rand(9831 + i * 9605);
  return {
    a: rng() * TAU,
    r: 1.15 + rng() ** 1.4 * 2.8,
    s: 0.004 + rng() ** 5 * 0.085,
    v: rng(),
    seed: i * 471,
  };
});
function poster(t) {
  const x = W * (portrait ? 0.57 : 0.724),
    y = H * (portrait ? 0.257 : 0.466);
  const r = portrait ? min(W * 0.255, H * 0.148) : min(W * 0.163, H * 0.288);
  ctx.drawImage(sky, 0, 0, W, H);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.995, 0, TAU);
  ctx.fillStyle = '#030304';
  ctx.fill();
  vortex(x, y, r * (1 + 0.009 * sin(t * 0.72)), -0.36 + 0.012 * sin(t * 0.31), 1);
  ctx.save();
  ctx.translate(x, y);
  const rng = rand(55);
  for (let i = 0; i < 530; i++) {
    const a = rng() * TAU + t * 0.045,
      d = (1 + rng() ** 1.5 * 2.8) * r,
      s = rng() ** 4;
    line(
      ctx,
      [polar(a, d), polar(a + 0.002 + s * 0.044, d + s * 3)],
      i % 3 ? '#f7932969' : '#ffb251bc',
      0.4 + s * 1.5,
    );
  }
  for (const p of debris) {
    const a = p.a + (t * 0.064) / p.r;
    rock(ctx, ...polar(a, r * p.r), r * p.s, a + p.v * 9 + t * 0.05, p.seed, p.v > 0.68);
  }
  for (const [a, d, s, b] of [
    [-2.19, 1.75, 0.33, 5.9],
    [-0.84, 1.92, 0.45, 2.6],
    [0.18, 2.16, 0.48, 1.45],
    [0.96, 2.25, 0.58, 0.1],
    [2.1, 1.96, 0.23, -0.3],
    [3.3, 1.63, 0.16, 1.4],
  ]) {
    rock(ctx, ...polar(a + sin(t * 0.11) * 0.04, r * d), s * r, b + 0.035 * sin(t * 0.5), floor(d * 458), true);
  }
  // Thin broken trajectory marks behind the ship.
  for (let i = 0; i < 4; i++)
    arc(
      ctx,
      r * (1.44 + i * 0.024),
      0.26 + i * 0.2,
      1.46 + i * 0.16,
      i === 0 ? '#ffbd6899' : '#f2c18a35',
      0.75,
    );
  const a = 0.944 + 0.065 * sin(t * 0.55);
  local(a, 1.44 * r, (g) => {
    g.rotate(-0.14);
    g.scale(r * 0.007, r * 0.007);
    ship(g, 1 + 0.12 * sin(t * 9));
  });
  ctx.restore();
}

function attract(now) {
  if (sdk.state !== 'loading' && sdk.state !== 'ready') return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  poster(now / 1000);
  requestAnimationFrame(attract);
}
requestAnimationFrame(attract);
await init;

const HOME = PI / 2,
  MAX_V = PI / (2 * beat),
  rail = 272;
const tiers = ['standard', 'master', 'overclock'];
const nearest = (t) => {
  let lo = 0,
    hi = beats.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (t > (beats[mid].t + beats[mid + 1].t) / 2) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};
const timeAt = (i) =>
  beats[i]?.t ?? (i < 0 ? beats[0].t + i * beat : beats.at(-1).t + (i - beats.length + 1) * beat);
function pulseIndex(t) {
  let i = nearest(t);
  if (timeAt(i) > t) i--;
  return i + (t - timeAt(i)) / (timeAt(i + 1) - timeAt(i));
}
const downbeats = beats.map((b, i) => (b.beatInBar === 0 ? i : -1)).filter((i) => i >= 0);
const strong = new Set(onsets.filter((o) => o.strength >= 0.54).map((o) => nearest(o.snappedT)));
const [split, reverse] = drops.map((d) => d.t),
  recovery = sections[4].start;
let s,
  scale,
  level,
  shotWindow,
  parryWindow,
  events,
  held = new Set(),
  aim = null,
  assisted = false;
let message = '',
  until = 0,
  mode = 'title',
  muted = false;
function notice(text, duration = 0.8) {
  message = text;
  until = s.t + duration;
}

// Attack times are indexes into the original grid, including its tempo changes.
// Lock the occupied arc at warning time, never chase the pilot after that.
function chart(from) {
  const list = [];
  function add(i, kind, offset = 0) {
    if (!beats[i] || i >= 203 || timeAt(i) < from) return;
    if (list.some((e) => e.i === i && e.kind === kind)) return;
    const lead = kind === 'flare' ? 3 : 2;
    if (from > 0 && timeAt(i - 2) < from) return;
    list.push({
      i,
      kind,
      offset,
      at: timeAt(i),
      start: max(from, timeAt(i - lead)),
      dir: beats[i].bar % 2 ? 1 : -1,
    });
  }
  // Reserve the two accented sub hits before filling the surrounding bars.
  add(165, 'spear');
  add(166, 'fall', -0.74);
  for (const i of downbeats) {
    const { bar, t } = beats[i],
      phase = t / sdk.duration;
    if (bar === 0) {
      add(i + 1, 'fall');
      continue;
    }
    if (timeAt(i + 1) < 0.22 * sdk.duration) {
      if (bar % 2 || level > 0) add(i + 1, 'fall');
      if (level === 2 && bar % 2 === 0) add(i + 3, 'fall', 0.24);
    } else {
      const late = phase >= 0.48,
        final = phase >= 0.78;
      const calm = t >= recovery - 0.01 && t < recovery + 3;
      if (bar % 2 === 0 || level || final) add(i + 1, 'flare');
      if (bar % 2 === 1 || level || (late && !calm)) add(i + 3, 'fall');
      if (t >= sections[2].start && (bar % 2 === 0 || late || level)) add(i, 'spear');
      if (level === 2 && !late && t >= sections[2].start && bar % 2 === 0) add(i + 2, 'spear', 0.47);
      if (late && !calm && (bar % 3 === 0 || final || level)) add(i + 2, 'spear', bar % 2 ? -0.52 : 0.52);
      if (final && bar % 2 && level) add(i + 3, 'spear', 1.35);
    }
  }
  add(67, 'spear');
  if (level === 2)
    for (const i of strong) if (i >= 67 && i % 4 === 0) add(i, 'spear', i % 8 === 0 ? 0.36 : -0.36);
  if (from > 0 && from < timeAt(199)) {
    const i = beats.findIndex((b) => b.t >= from) + 2;
    if (!list.some((e) => e.kind === 'fall' && e.at <= from + 2.25)) add(i, 'fall');
  }
  return list.sort((a, b) => a.start - b.start);
}
function setup(t = 0) {
  scale = sdk.getDifficultyScale();
  level = tiers.indexOf(scale.id);
  shotWindow = [0.12, 0.106, 0.094][level];
  parryWindow = [0.09, 0.079, 0.07][level];
  s = {
    t,
    a: HOME,
    v: 0,
    side: 1,
    lastFlip: -9,
    lock: -1,
    barrel: null,
    cracks: 0,
    axis: HOME,
    jawBase: HOME,
    transition: 0,
    offset: 0,
    spent: -1,
    jams: 0,
    jam: -1,
    immune: -1,
    hit: -9,
    shot: -9,
    blast: -9,
    freeze: -9,
    parries: 0,
    novas: 0,
    fragments: 0,
    broken: 0,
    dual: 0,
    aligned: 0,
    hazards: [],
    chips: [],
    beams: [],
    trail: [],
    next: beats.findIndex((b) => b.t >= t),
    cursor: 0,
    field: [],
    phase: sdk.getIntensityPhase().tier,
  };
  if (s.next < 0) s.next = beats.length;
  events = chart(t);
  held.clear();
  aim = null;
  until = 0;
  message = '';
  sdk.setRiskMultiplier(1);
  for (let j = 0; j < 4 + s.phase * 2; j++) fragment(j);
}
function fragment(n) {
  const rng = rand(571 + n * 863);
  s.field.push({
    a: rng() * TAU,
    r: 173 + rng() * 54,
    size: 4 + rng() * 10,
    v: (rng() - 0.5) * 1.4,
    seed: n * 655,
  });
}
function emit(a, r, color, count, force = 1, delay = 0) {
  const [x, y] = polar(a, r);
  for (let i = 0; i < count; i++) {
    const v = force * (40 + Math.random() * 230),
      b = a + (Math.random() - 0.5) * 4.6;
    s.chips.push({
      x,
      y,
      vx: v * cos(b),
      vy: v * sin(b),
      color,
      start: s.t + delay,
      life: 0.16 + Math.random() * 0.45,
    });
  }
}
function damage() {
  if (s.immune > s.t) return;
  sdk.recordMiss(15);
  sdk.setRiskMultiplier(1);
  s.hit = s.t;
  s.immune = s.t + beat;
  s.cracks = 0;
  s.barrel = null;
  emit(s.a, rail, bone, 22);
  emit(s.a, rail, red, 36);
  sdk.fx.playDamage(0.2);
  notice('HULL −15', 0.55);
}
function parry(h) {
  if (h.done) return;
  h.done = true;
  s.parries++;
  s.barrel = { a: s.a, side: -s.side, end: timeAt(nearest(s.t) + 4), start: s.t };
  sdk.setRiskMultiplier(sdk.riskMultiplier * 2);
  sdk.fx.playSlash(0.14);
  sdk.fx.playDrum(156, 0.12);
  emit(s.a, rail, gold, 40);
  notice('PARRY  /  TWIN FIRE', 0.72);
}
function flip() {
  if (s.t < s.lock) return;
  s.side *= -1;
  s.lastFlip = s.t;
  s.lock = s.t + beat;
  sdk.fx.playWhoosh(0.1, 0.12);
  emit(s.a, rail, bone, 12, 0.52);
  for (const h of s.hazards) if (h.pending && s.t - h.pending <= parryWindow && !h.done) parry(h);
}
function target() {
  return s.cracks === 1 ? s.axis + PI : s.axis;
}
function jaws(t) {
  const idx = pulseIndex(t),
    shift = idx - 3;
  const angle = ((t >= reverse ? 320 - shift : shift) * PI) / 4;
  const base = s.jawBase + s.offset * (1 - clamp((t - s.transition) / 0.68)) ** 2;
  const squeeze = max(
    ...drops.map((d) =>
      t >= d.preBuildStart && t < d.t ? (t - d.preBuildStart) / (d.t - d.preBuildStart) : 0,
    ),
  );
  const gap =
    (t < timeAt(3) ? clamp((t - timeAt(2)) / 0.37, 0.08, 1) : 1) *
    (0.68 - 0.057 * s.phase - 0.029 * level) *
    (1 - squeeze * 0.54);
  const open = t >= timeAt(199) - 0.1;
  const layers = [{ a: base + (open ? 0 : angle), w: open ? 1.2 : gap, r: 146 }];
  if ((t >= split && t < recovery) || t >= reverse)
    layers.push({ a: base + (open ? 0 : -angle), w: open ? 1.16 : gap + 0.17, r: 104 });
  return layers;
}
const through = (a, j) => abs(Math.asin(sin(a - j.a))) <= j.w;
function sight(a, t) {
  const threat = s.hazards.find((h) => !h.done && h.kind === 'spear' && distance(a, h.a) < 0.164);
  if (threat) return { a, value: 75, threat, r: spearR(threat) };
  for (const j of jaws(t)) if (!through(a, j)) return { a, value: 0, r: j.r + 12 };
  const aligned = s.cracks < 3 && (!s.cracks || distance(a, target()) <= PI / 10);
  return { a, value: aligned ? 150 : 50, r: 71 };
}
function shoot() {
  const i = nearest(s.t);
  if (i <= s.spent || i === s.jam) return;
  s.spent = i;
  s.shot = s.t;
  const volley = [sight(s.a, s.t)];
  if (s.barrel) {
    volley.push(sight(s.barrel.a, s.t));
    s.dual++;
    emit(s.barrel.a, rail, gold, 18, 0.68);
    s.barrel = null;
  }
  const best = volley.reduce((a, b) => (a.value >= b.value ? a : b));
  const off = abs(timeAt(i) - s.t) > shotWindow;
  for (const ray of volley) {
    s.beams.push({ ...ray, t: s.t, off });
    emit(ray.a, ray.r, off ? red : ray.value ? gold : bone, ray.value ? 22 : 8, 1, 0.05);
    if (!off && ray.threat) ray.threat.done = true;
  }
  sdk.fx.playDrum(88, 0.19);
  sdk.fx.playSlash(0.1);
  if (off || !best.value) {
    s.jams++;
    s.jam = i + 1;
    sdk.setRiskMultiplier(sdk.riskMultiplier / 2);
    notice(off ? 'OFF BEAT  /  JAM' : 'BLOCKED  /  JAM', 0.51);
    return;
  }
  sdk.recordSuccess(best.value, 0);
  if (best.threat) {
    s.broken++;
    sdk.fx.playSlash(0.14);
    return;
  }
  s.freeze = s.t;
  if (best.value === 150) {
    if (!s.cracks) {
      s.axis = best.a;
      s.offset = Math.asin(sin(s.jawBase - s.axis));
      s.jawBase = s.axis;
      s.transition = s.t;
    }
    s.cracks++;
    s.aligned++;
    sdk.fx.playChime(2 * s.cracks, 0.095);
    notice(s.cracks === 3 ? 'NOVA READY' : 'STRIKE THE GOLD TIP', 0.68);
  }
}
function nova() {
  if (s.cracks !== 3) return;
  const n = s.field.length;
  for (const f of s.field) emit(f.a + f.v * s.t, f.r, gold, 10, 1.6, 0.05);
  for (const h of s.hazards) if (h.kind === 'flare') h.done = true;
  sdk.recordSuccess(400 + 100 * n, 0);
  s.fragments = max(s.fragments, n);
  s.novas++;
  s.blast = s.t;
  s.cracks = 0;
  s.field = [];
  sdk.setRiskMultiplier(1);
  sdk.fx.playDrum(52, 0.28);
  sdk.fx.playSlash(0.22);
  notice('NOVA  /  ' + n + ' SHATTERED');
}
function startHazard(e) {
  const a = s.a + e.offset;
  s.hazards.push({
    ...e,
    a,
    side: s.side,
    width: 0.27 + 0.036 * s.phase + 0.02 * level,
    speed: (1.95 + 0.21 * s.phase) * scale.speedMult,
    prev: null,
  });
}
const front = (h) => h.a + h.dir * h.speed * (s.t - h.at);
const spearR = (h) => 80 + 200 * clamp(1 - ((h.at - s.t) * scale.speedMult) / (h.at - h.start)) ** 1.75;
function hazards() {
  for (const h of s.hazards) {
    if (h.done) continue;
    if (h.kind === 'flare') {
      const d = delta(s.a, front(h));
      const crossed = h.prev !== null && abs(d - h.prev) < PI && d * h.prev <= 0;
      h.prev = d;
      if (crossed && !h.pending) {
        if (s.side !== h.side && s.t - s.lastFlip <= parryWindow) parry(h);
        else if (s.side === h.side) h.pending = s.t;
        else h.done = true;
      }
      if (h.pending && s.t - h.pending > parryWindow) {
        damage();
        h.done = true;
      }
      if (s.t > h.at + 0.85) h.done = true;
    } else if (s.t >= h.at) {
      const fall = h.kind === 'fall';
      if (distance(h.a, s.a) < (fall ? h.width : 0.155)) damage();
      emit(h.a, rail, red, fall ? 24 : 10);
      h.done = true;
      if (fall) s.scorch = { a: h.a, t: s.t, w: h.width };
    }
  }
  s.hazards = s.hazards.filter((h) => !h.done);
}
function steer(goal) {
  const d = delta(goal, s.a);
  if (abs(d) < 0.02 && abs(s.v) < 0.3) return 0;
  return Math.sign(d - (s.v * abs(s.v)) / 66);
}
function pilot() {
  // Predict the braking position and divert just far enough to clear a locked sector.
  let goal = s.cracks && s.cracks < 3 ? target() : jaws(timeAt(s.next))[0].a;
  if ((!s.cracks || s.cracks === 3) && distance(goal, s.a) > PI / 2) goal += PI;
  for (const h of s.hazards) {
    if (h.kind === 'flare') {
      if (h.pending && s.side === h.side) flip();
      continue;
    }
    const safe = h.kind === 'fall' ? h.width + 0.16 : 0.31,
      dt = h.at - s.t;
    if (dt > 0.48 || dt < 0) continue;
    const side = Math.sign(delta(s.a, h.a)) || Math.sign(s.v) || 1;
    if (distance(h.a, goal) < safe || (distance(s.a, h.a) < safe && dt < 0.29))
      goal = h.a + side * (safe + 0.14);
  }
  return steer(goal);
}
function strikeBeat(i) {
  const b = beats[i];
  emit(s.a, rail, gold, b.beatInBar === 0 ? 9 : 4, 0.55);
  if (b.beatInBar === 0 && s.field.length < 5 + s.phase * 3)
    for (let j = 0; j < s.phase + 1; j++) fragment(10 * i + j);
  if (i === 204) emit(s.a, rail, bone, 80, 2);
  if (!sdk.autoPlay || i < 3) return;
  const one = sight(s.a, s.t),
    two = s.barrel && sight(s.barrel.a, s.t);
  if (one.value || two?.value) shoot();
  if (
    s.cracks === 3 &&
    (s.t < 16 ||
      sdk.riskMultiplier === 8 ||
      s.t > 73 ||
      (s.t > 44 && sdk.riskMultiplier >= 4 && s.field.length >= 12))
  )
    nova();
}
function simulate(t) {
  // Fixed clock keeps steering and collisions consistent across refresh rates.
  const dt = 1 / 120;
  while (t - s.t >= dt - 1e-8 && sdk.health > 0) {
    s.t += dt;
    while (events[s.cursor]?.start <= s.t) startHazard(events[s.cursor++]);
    if (s.barrel && s.t > s.barrel.end) s.barrel = null;
    const dir = sdk.autoPlay
      ? pilot()
      : aim !== null
        ? steer(aim)
        : Number(held.has('right')) - Number(held.has('left'));
    if (dir) s.v = clamp(s.v + dir * (s.v * dir < 0 ? 33 : 22) * dt, -MAX_V, MAX_V);
    else s.v *= exp(-2.55 * dt);
    s.a += s.v * dt;
    while (beats[s.next]?.t <= s.t) strikeBeat(s.next++);
    hazards();
  }
}

// Arena coordinates stay in rail units so fingers, sights and hit tests agree.
function layout() {
  return { x: W / 2, y: H * (portrait ? 0.477 : 0.49), z: min(W / 720, H / 795) };
}
function jaw(j, pulse, blast) {
  const count = j.r > 120 ? 9 : 7;
  const span = (PI - 2 * j.w) / count;
  for (let side = 0; side < 2; side++)
    for (let i = 0; i < count; i++) {
      const a = j.a + side * PI + j.w + span * (i + 0.5);
      const rng = rand(i * 377 + side * 73 + floor(j.r));
      const r = j.r + blast * (18 + rng() * 36) - pulse * 3;
      const w = r * Math.tan(span * 0.47),
        h = 13 + rng() * 10;
      local(a, r, (g) => {
        const points = [
          [-13, -w * 0.87],
          [h - 5, -w],
          [h + 4, -w * 0.44],
          [h, w * 0.72],
          [h - 9, w],
          [-12, w * 0.9],
          [-17, w * 0.2],
        ];
        polygon(g, points, '#17161b', '#08080a', 2);
        polygon(g, [points[0], points[1], points[2], [-5, w * 0.21]], '#37343a');
        polygon(g, [points[2], points[3], points[4], [-5, w * 0.21]], '#222126');
        line(g, [points[1], points[2], points[3]], '#a59c8e', 1.3);
        line(g, [points[5], points[6], points[0]], '#f08b29', 2);
        if (i === 0 || i === count - 1) {
          const sign = i === 0 ? -1 : 1;
          line(
            g,
            [
              [-12, sign * w * 0.83],
              [h - 5, sign * w * 0.92],
            ],
            '#ffb145',
            3.6,
          );
        }
        if (s.phase >= 3 || i % 3 === 0)
          line(
            g,
            [
              [h, -w * 0.52],
              [4, w * 0.04],
              [5, w * 0.35],
              [-13, w * 0.62],
            ],
            s.phase >= 3 ? '#ff922b' : '#71615b',
            1.4,
          );
      });
    }
}
function drawThreat(h) {
  const p = clamp((s.t - h.start) / (h.at - h.start)) ** scale.speedMult,
    a = h.a;
  if (h.kind === 'flare') {
    const angle = front(h),
      r = rail + 17 * h.side;
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(1, h.dir);
    for (let i = 0; i < 28; i++) {
      ctx.globalAlpha = (1 - i / 28) ** 1.5;
      const b = -i * 0.043;
      arc(ctx, r, b - 0.046, b, red, 18 - i * 0.5);
      arc(ctx, r + 4, b - 0.046, b, '#ff7452', 2);
      if (i % 3 === 0) polygon(ctx, [polar(b, r + 10), polar(b - 0.12, r + 21), polar(b - 0.07, r)], '#f24038');
    }
    ctx.globalAlpha = 1;
    glow(ctx, r, 0, 46, '#ff2535a0');
    polygon(
      ctx,
      [
        [r - 14, -8],
        [r, -3],
        [r + 17, -11],
        [r + 1, 16],
      ],
      '#ff423d',
      '#ffd3ad',
      2,
    );
    ctx.restore();
    return;
  }
  local(a, 0, (g) => {
    if (h.kind === 'fall') {
      const w = h.width;
      arc(g, rail, -w, w, '#df293534', 65);
      for (const sign of [-1, 1]) {
        const r = rail + sign * (56 - 30 * p);
        arc(g, r, -w, w, red, 3.5);
        for (let i = 0; i < 10; i++) {
          const b = -w + (i * w) / 5;
          polygon(
            g,
            [polar(b, r), polar(b + w / 10, r - sign * (10 + 13 * p)), polar(b + w / 5, r)],
            p > 0.76 ? '#ff4641' : red,
          );
        }
      }
      arc(g, rail, -w, -w + 2 * w * p, '#ff7060', 4);
    } else {
      const r = spearR(h);
      g.setLineDash([9, 5]);
      line(
        g,
        [
          [92, 0],
          [301, 0],
        ],
        '#fa3a42',
        2,
      );
      g.setLineDash([]);
      line(
        g,
        [
          [300, -12],
          [312, 0],
          [300, 12],
        ],
        red,
        3,
      );
      glow(g, r, 0, 39, '#df29358c');
      polygon(
        g,
        [
          [r + 16, 0],
          [r - 27, -12],
          [r - 16, 0],
          [r - 27, 12],
        ],
        '#a01323',
        '#ff544a',
        2,
      );
      line(
        g,
        [
          [r - 16, 0],
          [r + 16, 0],
        ],
        '#ffdaac',
        3,
      );
    }
  });
}
function gun(a, side, parked, pulse) {
  const recoil = max(0, 1 - (s.t - s.shot) * 7);
  const crossing = parked ? 1 : clamp((s.t - s.lastFlip) / 0.1);
  const launch = parked ? 0 : clamp((s.t - timeAt(204)) / 0.075);
  const r = rail + side * 17 * (2 * crossing - 1) + launch * 135 + max(0, 1 - s.t / timeAt(0)) ** 3 * 95;
  const ray = sight(a, s.t),
    jam = s.jam === nearest(s.t);
  const color = jam ? red : ray.value ? '#ffb23f' : bone;
  local(a, 0, (g) => {
    g.globalAlpha = parked ? 0.62 : 1;
    g.setLineDash([4, 6]);
    line(
      g,
      [
        [r - 19, 0],
        [ray.r, 0],
      ],
      color,
      ray.value ? 2.4 : 1.4,
    );
    g.setLineDash([]);
    const b = 6 + (1 - pulse) * 8;
    for (const sign of [-1, 1])
      line(
        g,
        [
          [ray.r + 7, sign * b],
          [ray.r, sign * b],
          [ray.r, sign * (b - 5)],
        ],
        color,
        2.5,
      );
    g.translate(r + recoil * 8, 0);
    glow(g, 0, 0, 44, parked ? '#ff9c3299' : '#ff9c3266');
    if (parked) {
      polygon(
        g,
        [
          [-23, 0],
          [3, -11],
          [10, -7],
          [10, 7],
          [3, 11],
        ],
        '#16161c',
        gold,
        3,
      );
      arc(g, 17, 0, TAU * clamp((s.barrel.end - s.t) / (s.barrel.end - s.barrel.start)), gold, 2);
      return;
    }
    g.scale(1 - 0.13 * recoil, 1 + 0.12 * recoil);
    for (const sign of [-1, 1]) {
      g.save();
      g.scale(1, sign);
      polygon(
        g,
        [
          [-17, 3],
          [-8, 14],
          [15, 31],
          [8, 14],
          [15, 6],
          [8, 0],
        ],
        bone,
        ink,
        2,
      );
      polygon(
        g,
        [
          [-8, 6],
          [6, 18],
          [3, 8],
        ],
        '#68646a',
      );
      line(
        g,
        [
          [7, 13],
          [16, 21],
        ],
        gold,
        3,
      );
      g.restore();
    }
    polygon(
      g,
      [
        [-34, 0],
        [-7, -8],
        [10, -6],
        [17, 0],
        [10, 6],
        [-7, 8],
      ],
      bone,
      ink,
      2,
    );
    polygon(
      g,
      [
        [-21, 0],
        [5, -4],
        [11, 0],
        [5, 4],
      ],
      '#1d1b1e',
    );
    line(
      g,
      [
        [-8, 0],
        [6, 0],
      ],
      gold,
      3,
    );
    line(
      g,
      [
        [side * 12, -19],
        [side * 23, -13],
        [side * 23, 12],
      ],
      gold,
      3,
    );
  });
}
function indicators(t) {
  // Chipped health bar and four risk apertures below the rail.
  for (let i = 0; i < 7; i++) {
    const a = PI / 2 + 0.39 - 0.059 * i;
    arc(ctx, 330, a - 0.025, a + 0.025, i < Math.ceil(sdk.health / 15) ? bone : '#453b3a', 7);
  }
  for (let i = 0; i < 4; i++) {
    const a = PI / 2 - 0.065 - 0.092 * i;
    arc(ctx, 330, a - 0.039, a + 0.039, 2 ** i <= sdk.riskMultiplier ? gold : '#4b4038', 8);
  }
  for (let i = 0; i < 4; i++) {
    const a = -PI / 2 - 0.255 + i * 0.17;
    arc(ctx, 330, a - 0.072, a + 0.072, i < s.phase ? gold : '#514c4b', 4);
  }
  arc(ctx, 313, -PI / 2, PI * 1.5, '#d6c5ad30', 1.2);
  arc(ctx, 313, -PI / 2, -PI / 2 + TAU * clamp(t / sdk.duration), gold, 2);
}
function render(audio) {
  const t = s.t,
    { x, y, z } = layout();
  const pulse = sdk.beatPulse,
    drop = sdk.dropPulse,
    sub = audio.sub;
  const blast = clamp(1 - (t - s.blast) * 1.8),
    hurt = clamp(1 - (t - s.hit) * 3.6),
    fire = clamp(1 - (t - s.shot) * 8);
  const kick = 2.5 * pulse * sub + drop * 6 + hurt * 9 + blast * 8 + fire * 2;
  const heavy = (t >= split && t < recovery) || t >= reverse;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.drawImage(sky, 0, 0, W, H);
  const r = z * (heavy ? 156 : 99) * (1 + 0.035 * pulse + drop * 0.42 + blast * 0.38);
  vortex(x, y, r, -0.43 + 0.18 * sin(0.28 * t), heavy ? 0.65 : 0.43);
  ctx.save();
  ctx.translate(x + kick * z * cos(t * 111), y + kick * z * sin(t * 135));
  ctx.scale(z, z);
  // Orbital debris beyond the track shears in the opposite direction on the final drop.
  const flow = t <= reverse ? t : 2 * reverse - t;
  for (const p of debris) {
    if (p.v < 0.36) continue;
    const a = p.a + (flow * 0.067) / p.r,
      d = 278 + p.r * 112 - pulse * 6 + drop * 41;
    if (p.v > 0.69) rock(ctx, ...polar(a, d), p.s * 375, a + p.v + t * 0.14, p.seed, p.v > 0.93);
    else line(ctx, [polar(a, d), polar(a + 0.006 + 0.021 * sub, d)], '#ff9e3980', 1);
  }
  for (let j = 0; j < 10; j++) {
    const a = (j * PI) / 5 + 0.17 + sin(j * 9) * 0.24 + flow * 0.011;
    const d = 500 + cos(j * 26) * 67 - 10 * pulse - 55 * drop;
    rock(ctx, ...polar(a, d), 98 + 37 * sin(j * 17), a + 1.27, 1002 * j + 2, j % 3 !== 2);
  }
  if (heavy) {
    for (let i = 0; i < 92; i++) {
      const a = i * 2.4 + t * 0.063,
        r = 335 + ((i * 38 + t * 85) % 370);
      line(ctx, [polar(a, r), polar(a - 0.02, r + 20 + sub * 42)], '#fd752b59', 1.4);
    }
  }
  glow(ctx, 0, 0, 370, '#08080a');
  arc(ctx, rail, 0, TAU, '#100f13', 52);
  for (const side of [-1, 1]) {
    arc(ctx, rail + side * 19, 0, TAU, side === s.side ? '#e9dfcbd9' : '#9e96938c', side === s.side ? 2 : 1.3);
    arc(ctx, rail + side * 24, 0, TAU, '#8376688c', 1);
  }
  for (let i = 0; i < 120; i++) {
    const a = (i * PI) / 60;
    line(ctx, [polar(a, 267), polar(a, i % 5 ? 274 : 281)], i % 5 ? '#474348' : '#e3d7c3', i % 5 ? 1 : 2.4);
  }
  if (s.scorch && t - s.scorch.t < 0.28) {
    const { a, w } = s.scorch;
    ctx.globalAlpha = 1 - (t - s.scorch.t) / 0.28;
    arc(ctx, rail, a - w, a + w, '#ff3435', 42);
    ctx.globalAlpha = 1;
  }
  if (t >= sections[1].start && s.phase === 1) {
    for (let i = 0; i < 16; i++) {
      const a = t * 1.84 + i * 0.035;
      polygon(ctx, [polar(a, 289), polar(a + 0.05, 302), polar(a + 0.035, 289)], '#df29358a');
    }
  }
  indicators(t);
  for (const f of s.field) rock(ctx, ...polar(f.a + t * f.v, f.r), f.size, f.a + t, f.seed, true);
  const frozen = t - s.freeze < 0.05 ? s.freeze : t;
  for (const j of jaws(frozen)) jaw(j, pulse, blast + drop * 0.6);
  ctx.beginPath();
  ctx.arc(0, 0, 70, 0, TAU);
  ctx.fillStyle = '#030305';
  ctx.fill();
  vortex(0, 0, 69 + pulse * 2, -0.32 + 0.09 * cos(t), 0.94);
  if (s.cracks) {
    local(s.axis, 0, (g) => {
      const crack = [
        [70, 0],
        [46, -7],
        [31, 4],
        [21, 1],
        [4, 10],
        [-6, -3],
        [-24, 4],
        [-44, -5],
        [-70, 0],
      ];
      line(g, crack, '#ff952937', 1.6);
      line(g, crack.slice(0, s.cracks * 3), gold, 3);
      if (s.cracks === 3) {
        line(g, crack, '#ffe5a1', 5);
        glow(g, 0, 0, 85, '#ffaf4366');
      }
    });
    if (s.cracks < 3)
      local(target(), 0, (g) => {
        glow(g, 85, 0, 41, '#ff941bca');
        polygon(
          g,
          [
            [68, 0],
            [97, -9],
            [90, 0],
            [97, 9],
          ],
          '#ffce71',
        );
        line(
          g,
          [
            [193, -15],
            [176, 0],
            [193, 15],
          ],
          gold,
          4,
        );
        arc(g, 231, -PI / 10, PI / 10, gold, 3);
      });
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 16;
    polygon(
      ctx,
      [
        [x - 5, 8],
        [x + 1, -8],
        [x + 6, -8],
        [x, 8],
      ],
      i < s.cracks ? gold : '#4b4543',
      i < s.cracks ? '#fff0b8' : '#776b5f',
    );
  }
  for (const h of s.hazards) drawThreat(h);
  s.trail = s.trail.filter((p) => t - p.t < 0.27);
  if (t - s.blast > 0.05) s.trail.push({ a: s.a, r: rail + s.side * 17, t });
  for (const p of s.trail) {
    ctx.globalAlpha = 0.53 * (1 - (t - p.t) / 0.27);
    arc(ctx, p.r, p.a - 0.04, p.a + 0.04, gold, 7);
  }
  ctx.globalAlpha = 1;
  if (s.barrel) gun(s.barrel.a, s.barrel.side, true, pulse);
  gun(s.a, s.side, false, pulse);
  s.beams = s.beams.filter((b) => t - b.t < 0.16);
  for (const b of s.beams) {
    ctx.globalAlpha = 1 - (t - b.t) / 0.16;
    line(ctx, [polar(b.a, b.r), polar(b.a, 250)], b.off ? red : gold, 10);
    line(ctx, [polar(b.a, b.r), polar(b.a, 250)], bone, 3);
    glow(ctx, ...polar(b.a, b.r), 46, '#ffb532');
  }
  ctx.globalAlpha = 1;
  s.chips = s.chips.filter((p) => t - p.start < p.life);
  for (const p of s.chips) {
    const dt = t - p.start;
    if (dt < 0) continue;
    const x = p.x + p.vx * dt,
      y = p.y + p.vy * dt;
    ctx.globalAlpha = 1 - dt / p.life;
    line(
      ctx,
      [
        [x, y],
        [x + p.vx * 0.037, y + p.vy * 0.037],
      ],
      p.color,
      2.1,
    );
  }
  ctx.globalAlpha = 1;
  if (blast && t - s.blast > 0.05) {
    arc(ctx, 70 + (1 - blast) * 470, 0, TAU, '#ffd798', blast * 9);
    glow(ctx, 0, 0, 410, 'rgba(255,164,50,' + blast * 0.47 + ')');
  }
  if (hurt) glow(ctx, ...polar(s.a, rail), 190, 'rgba(223,41,53,' + hurt * 0.62 + ')');
  ctx.restore();
}

const api = window.__BA_GAME__,
  originalState = api.getState;
api.getState = () => ({
  ...originalState(),
  difficulty: sdk.difficulty,
  riskMultiplier: sdk.riskMultiplier,
  peakMultiplier: sdk.peakMultiplier,
  phase: sdk.getIntensityPhase().tier,
  cracks: s?.cracks || 0,
  parries: s?.parries || 0,
  novas: s?.novas || 0,
  twinShots: s?.dual || 0,
  bestNova: s?.fragments || 0,
  polarity: s?.side || 1,
  angle: s?.a ?? HOME,
  barrel: !!s?.barrel,
  assisted,
});
function setAuto(value) {
  sdk.autoPlay = !!value;
  if (mode === 'playing' || mode === 'pause') assisted ||= sdk.autoPlay;
  $('auto').setAttribute('aria-pressed', String(sdk.autoPlay));
  held.clear();
  aim = null;
}
api.setAutoPlay = setAuto;
function difficulty(value) {
  sdk.setDifficulty(value);
  for (const b of document.querySelectorAll('[data-diff]'))
    b.setAttribute('aria-pressed', String(b.dataset.diff === sdk.difficulty));
  const best = sdk.getBestRecord();
  $('best').innerHTML = 'BEST <b>' + (best ? fmt(best.score) : '—') + '</b>';
}
for (const b of document.querySelectorAll('[data-diff]')) b.onclick = () => difficulty(b.dataset.diff);
function hud() {
  $('points').textContent = String(sdk.score).padStart(6, '0');
  $('chain').textContent = sdk.combo + ' COMBO';
  $('phase').textContent = ['', 'I  /  OPENING', 'II  /  SURGE', 'III  /  BREACH', 'IV  /  COLLAPSE'][s.phase];
  $('risk').textContent = '×' + sdk.riskMultiplier;
  $('charge').textContent = s.cracks === 3 ? 'NOVA READY' : s.cracks + ' / 3 CRACKS';
  $('clock').textContent = clock(min(s.t, sdk.duration)) + '  /  ' + clock(sdk.duration);
  $('hint').textContent =
    s.t < until
      ? message
      : s.cracks === 3
        ? 'NOVA READY'
        : s.t < 3.6
          ? 'ORBIT CLEAR OF RED'
          : s.t < 7
            ? 'FIRE THROUGH GOLD GAPS'
            : '';
  document.querySelector('[data-act=nova]').classList.toggle('lit', s.cracks === 3);
}
function showPlay() {
  mode = 'playing';
  $('menu').hidden = $('veil').hidden = true;
  $('hud').hidden = $('pause').hidden = $('restart').hidden = false;
  document.body.classList.add('active');
  hud();
}
function home() {
  if (sdk.state === 'playing') sdk.pause();
  mode = 'title';
  sdk.state = 'ready';
  sdk.songTime = 0;
  $('veil').hidden = $('hud').hidden = $('pause').hidden = $('restart').hidden = true;
  $('menu').hidden = false;
  document.body.classList.remove('active');
  difficulty(sdk.difficulty);
  requestAnimationFrame(attract);
}
function panel(label, title, rows, cta, action, alt, back) {
  $('eyebrow').textContent = label;
  $('title').textContent = title;
  $('details').innerHTML = rows
    .map(([k, v]) => '<div class="row ba-text-hud"><b>' + k + '</b>' + v + '</div>')
    .join('');
  $('next').textContent = cta;
  $('next').onclick = action;
  $('alt').hidden = !alt;
  $('alt').textContent = alt;
  $('alt').onclick = back;
  $('veil').hidden = false;
  $('panel').scrollTop = 0;
  $('next').focus({ preventScroll: true });
}
const instructions = [
  ['A / D', 'Orbit in either direction. Countersteer to brake. Escape the red teeth on both rails.'],
  [
    'SPACE',
    'Fire on the beat when your sight turns gold. Alternate ends of the same fault three times. Shoot red spears before they reach you.',
  ],
  [
    'S / ↓',
    'Switch rails to dodge a flare. Flip at its leading edge to double risk and leave a second gun for four beats. Your next shot fires both.',
  ],
  [
    'E / SHIFT',
    'Spend three cracks on a Nova. More debris means more points. A collision costs all cracks and risk.',
  ],
  ['P / R', 'Pause or restart. Drag around the rail to steer, click to fire, or use the touch controls.'],
];
function guide() {
  mode = 'help';
  panel('VORTEX BREAKER', 'HOW TO PLAY', instructions, 'GOT IT', () => {
    mode = 'title';
    $('veil').hidden = true;
    $('ba-start-btn').focus();
  });
}
function pauseMenu() {
  mode = 'pause';
  held.clear();
  aim = null;
  panel(
    sdk.difficulty.toUpperCase() + '   /   ' + clock(s.t),
    'PAUSED',
    [['SCORE', '<strong>' + fmt(sdk.score) + '</strong>'], ...instructions.slice(0, 4)],
    'RESUME',
    () => sdk.resume(),
    'End run & return',
    home,
  );
}
function finish() {
  if (mode === 'result') return;
  mode = 'result';
  if (sdk.state === 'playing') sdk.pause();
  sdk.state = sdk.health <= 0 ? 'failed' : 'finished';
  // A run needs both accuracy and actual fault work to earn a high grade.
  const precision = sdk.hits / max(1, sdk.hits + sdk.misses + s.jams);
  const mastery = min(1, (s.aligned + 2 * s.novas + s.parries) / 24);
  const grade = sdk.computeGrade(100 * precision * (0.6 + 0.4 * mastery), sdk.health > 0);
  const result = assisted
    ? { best: sdk.getBestRecord() }
    : sdk.saveRunRecord({
        grade,
        parries: s.parries,
        novas: s.novas,
        bestNova: s.fragments,
        twinShots: s.dual,
        spears: s.broken,
      });
  const stats = [
    ['SCORE', fmt(sdk.score)],
    ['PERSONAL BEST', result.best ? fmt(result.best.score) : '—'],
    ['PEAK RISK', '×' + sdk.peakMultiplier],
    ['MAX COMBO', sdk.maxCombo],
    ['CLEAN PARRIES', s.parries],
    ['TWIN SHOTS', s.dual],
    ['NOVAS', s.novas],
    ['MOST FRAGMENTS', s.fragments],
  ];
  panel(
    sdk.difficulty.toUpperCase() +
      '  /  ' +
      (assisted ? 'PRACTICE' : result.isNewBest ? 'NEW PERSONAL BEST' : 'RUN REPORT'),
    (sdk.health ? 'SURVIVED' : 'HULL BROKEN') + '  /  ' + grade,
    stats.map(([k, v]) => [k, '<strong>' + v + '</strong>']),
    'RETRY',
    () => sdk.restart(),
    'Return to title',
    home,
  );
}
function togglePause() {
  if (mode === 'help') $('next').click();
  else if (mode === 'pause') sdk.resume();
  else if (mode === 'playing') sdk.pause();
}
function begin() {
  if (mode === 'title' || mode === 'result') sdk.restart();
  else if (mode === 'pause' || mode === 'help') $('next').click();
  else action('fire');
}
function action(key) {
  if (mode !== 'playing' || sdk.autoPlay) return;
  // Read the audio clock at the input edge, even in between animation frames.
  const now = sdk.useSyntheticClock
    ? performance.now() / 1000 - sdk.fallbackStart
    : sdk.audioCtx.currentTime - sdk.startCtxTime;
  simulate(min(now, sdk.duration));
  if (!sdk.health) return;
  if (key === 'left' || key === 'right') {
    held.add(key);
    aim = null;
  } else if (key === 'flip') flip();
  else if (key === 'nova') nova();
  else if (key === 'fire') shoot();
}
$('auto').onclick = () => setAuto(!sdk.autoPlay);
$('pause').onclick = togglePause;
$('restart').onclick = () => sdk.restart();
$('help').onclick = guide;
$('ba-start-btn').onclick = begin;
$('mute').onclick = () => {
  muted = !muted;
  if (sdk.analyser) {
    if (muted) sdk.analyser.disconnect();
    else sdk.analyser.connect(sdk.audioCtx.destination);
    sdk.fx.ctx = muted ? null : sdk.audioCtx;
  }
  $('mute').setAttribute('aria-pressed', String(muted));
  $('mute').setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
};
const keys = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyS: 'flip',
  ArrowDown: 'flip',
  KeyE: 'nova',
  ShiftLeft: 'nova',
  ShiftRight: 'nova',
};
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.code;
  if (!keys[k] && !['KeyR', 'Space', 'KeyP', 'Escape'].includes(k)) return;
  e.preventDefault();
  if (e.repeat) return;
  if (k === 'Space') begin();
  else if (k === 'KeyP' || k === 'Escape') togglePause();
  else if (k === 'KeyR') sdk.restart();
  else if (mode === 'title' && ['left', 'right'].includes(keys[k]))
    difficulty(tiers[(tiers.indexOf(sdk.difficulty) + (keys[k] === 'left' ? 2 : 1)) % 3]);
  else action(keys[k]);
});
addEventListener('keyup', (e) => held.delete(keys[e.code]));
addEventListener('blur', () => {
  held.clear();
  aim = null;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'playing') sdk.pause();
});
for (const b of document.querySelectorAll('[data-act]')) {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    action(b.dataset.act);
  };
  b.onlostpointercapture = () => held.delete(b.dataset.act);
}
let drag;
function pointer(e) {
  const { x, y } = layout();
  return atan2(e.clientY - y, e.clientX - x);
}
canvas.onpointerdown = (e) => {
  if (mode !== 'playing' || sdk.autoPlay) return;
  if (e.button === 2) {
    action('flip');
    return;
  }
  if (e.button === 1) {
    action('nova');
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
};
canvas.onpointermove = (e) => {
  if (drag?.id === e.pointerId && hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) aim = pointer(e);
};
canvas.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  if (aim === null) action('fire');
  drag = null;
  aim = null;
};
canvas.onpointercancel = () => {
  drag = null;
  aim = null;
};
canvas.oncontextmenu = (e) => e.preventDefault();

sdk.on('start', (t) => {
  if (!t || !s || mode === 'result' || mode === 'title' || mode === 'help') {
    assisted = !!t || sdk.autoPlay;
    setup(t);
  }
  showPlay();
});
sdk.on('pause', () => {
  if (mode === 'playing') pauseMenu();
});
sdk.on('seek', (t) => {
  assisted = true;
  setup(t);
  if (mode === 'pause') pauseMenu();
});
sdk.on('drop', (d) => {
  if (s) for (let j = 0; j < 24; j++) emit((j * TAU) / 24, 145, gold, 5, d.intensity * 1.6);
});
sdk.on('section', (sec) => {
  if (sec.id === 1) notice('FLIP THROUGH FLARES', 1.5);
  if (sec.id === 2) notice('SHOOT THE SPEARS', 1.5);
  if (sec.id === 3) notice('TWIN SHIELDS', 1.2);
  if (sec.id === 5) notice('REVERSE ORBIT', 1.2);
});
let prev = performance.now();
function frame(now) {
  const dt = clamp((now - prev) / 1000, 0, 0.15);
  prev = now;
  if (mode === 'playing') {
    const audio = sdk.tick(dt);
    s.phase = sdk.getIntensityPhase().tier;
    simulate(min(sdk.duration, sdk.songTime));
    render(audio);
    hud();
    if (!sdk.health || sdk.state === 'finished' || sdk.songTime >= sdk.duration) finish();
  } else if (mode === 'pause' && sdk.noText) render(sdk.getAudioState());
  requestAnimationFrame(frame);
}
for (const text of document.querySelectorAll(
  'button,a,kbd,h1,h2,.selection,.track,.readout,#clock,#hint,#eyebrow,#details',
))
  text.classList.add('ba-text-hud');
difficulty(sdk.difficulty);
setAuto(sdk.autoPlay);
$('ba-start-btn').disabled = false;
requestAnimationFrame(frame);
