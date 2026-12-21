import * as THREE from '../../../vendor/three.module.js';
import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';

const readJson = (u) => fetch(u).then((r) => r.json());
const [manifest, analysis] = await Promise.all([
  readJson('../manifest.json'),
  readJson('../analysis.json'),
]);

const sdk = new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest });
await sdk.init();

const isZh = sdk.lang === 'zh';
const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const overlay = $('overlay');
const judgeEl = $('judgment');

if (isZh) {
  $('ov-title').textContent = manifest.titleZh || '跃迁回廊';
  $('ov-sub').textContent = manifest.taglineZh;
  $('ba-start-btn').textContent = '启动跃迁拦截';
  $('ov-controls').textContent = '← ↑ ↓ → / WASD 切换四象限 · Space 相位冲刺 · Shift 超频爆气 · Esc 暂停';
  $('hud-footer').textContent = '方向键/WASD 侧倾 · SPACE 穿障冲刺 · SHIFT 爆气';
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x0d152b, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0d152b, 0.015);

const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(0, 0.2, 6.2);

scene.add(new THREE.HemisphereLight(0x6bdcff, 0x1b2954, 1.85));
const keyLight = new THREE.PointLight(0x4df0ff, 7.5, 65);
keyLight.position.set(0, 1.5, 4);
scene.add(keyLight);
const coreLight = new THREE.PointLight(0xffb648, 6.5, 95);
coreLight.position.set(0, 0, -34);
scene.add(coreLight);

const TUNNEL_RADIUS = 4.6;
const shellMat = new THREE.MeshStandardMaterial({
  color: 0x1b2e5a,
  emissive: 0x0e1d3d,
  emissiveIntensity: 0.9,
  roughness: 0.45,
  metalness: 0.55,
  side: THREE.BackSide,
  flatShading: true,
});
const tunnelShell = new THREE.Mesh(new THREE.CylinderGeometry(TUNNEL_RADIUS + 0.45, TUNNEL_RADIUS + 0.45, 130, 6, 18, true), shellMat);
tunnelShell.rotation.x = Math.PI / 2;
tunnelShell.position.z = -56;
scene.add(tunnelShell);

const railMat = new THREE.MeshBasicMaterial({ color: 0x4df0ff, transparent: true, opacity: 0.65 });
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 125), railMat);
  rail.position.set(Math.cos(a) * (TUNNEL_RADIUS + 0.1), Math.sin(a) * (TUNNEL_RADIUS + 0.1), -55);
  scene.add(rail);
}

const horizonCore = new THREE.Mesh(
  new THREE.CircleGeometry(3.8, 24),
  new THREE.MeshBasicMaterial({ color: 0x3cd5ff, transparent: true, opacity: 0.45 })
);
horizonCore.position.set(0, 0, -92);
scene.add(horizonCore);
const RING_COUNT = 26;
const RING_SPACING = 3.8;
const rings = [];
const ringGeo = new THREE.TorusGeometry(TUNNEL_RADIUS, 0.08, 6, 6);
for (let i = 0; i < RING_COUNT; i++) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0x15254a,
    emissive: i % 2 === 0 ? 0x156588 : 0x203060,
    emissiveIntensity: 1.1,
    roughness: 0.3,
    metalness: 0.7,
  });
  const m = new THREE.Mesh(ringGeo, mat);
  m.position.z = -i * RING_SPACING;
  m.rotation.z = Math.PI / 6 + i * 0.04;
  scene.add(m);
  rings.push(m);
}

const starCount = 420;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const ang = Math.random() * Math.PI * 2;
  const r = TUNNEL_RADIUS * (0.45 + Math.random() * 0.85);
  starPos[i * 3] = Math.cos(ang) * r;
  starPos[i * 3 + 1] = Math.sin(ang) * r;
  starPos[i * 3 + 2] = -Math.random() * 110;
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({ color: 0x9deeff, size: 0.14, transparent: true, opacity: 0.82 });
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

const SECTOR_POS = [
  { x: -2.4, y: 0, roll: 0.65, name: 'LEFT' },
  { x: 0, y: 2.3, roll: 0, name: 'TOP' },
  { x: 2.4, y: 0, roll: -0.65, name: 'RIGHT' },
  { x: 0, y: -2.3, roll: Math.PI, name: 'BOTTOM' },
];

const shipGroup = new THREE.Group();
const hullMat = new THREE.MeshStandardMaterial({ color: 0xf4f6ff, emissive: 0x359ec2, emissiveIntensity: 0.95, metalness: 0.7, roughness: 0.2 });
const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 6), hullMat);
fuselage.rotation.x = -Math.PI / 2;
fuselage.scale.set(1.0, 1.0, 0.65);
shipGroup.add(fuselage);

const canopy = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.24, 1),
  new THREE.MeshStandardMaterial({ color: 0x4df0ff, emissive: 0x4df0ff, emissiveIntensity: 1.5, metalness: 0.3, roughness: 0.1 })
);
canopy.position.set(0, 0.12, -0.15);
canopy.scale.set(0.8, 0.55, 1.8);
shipGroup.add(canopy);

const wingMat = new THREE.MeshStandardMaterial({ color: 0x203b66, emissive: 0x4df0ff, emissiveIntensity: 0.85, metalness: 0.6, roughness: 0.3 });
for (const side of [-1, 1]) {
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.72), wingMat);
  wing.position.set(side * 0.62, -0.02, 0.32);
  wing.rotation.y = side * -0.42;
  wing.rotation.z = side * -0.14;
  shipGroup.add(wing);
  const thr = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 1.45, 8),
    new THREE.MeshBasicMaterial({ color: 0x4df0ff, transparent: true, opacity: 0.82 })
  );
  thr.rotation.x = Math.PI / 2;
  thr.position.set(side * 0.32, 0, 1.42);
  shipGroup.add(thr);
}
const feverWingDots = [];
for (let k = 0; k < 4; k++) {
  const seg = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.09, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: 0.25 })
  );
  seg.position.set((k < 2 ? -1 : 1) * (0.48 + (k % 2) * 0.34), 0.04, 0.36);
  shipGroup.add(seg);
  feverWingDots.push(seg);
}
const shieldGeo = new THREE.TorusGeometry(0.95, 0.04, 8, 28);
const shieldMat = new THREE.MeshBasicMaterial({ color: 0x4df0ff, transparent: true, opacity: 0.32 });
const shieldRing = new THREE.Mesh(shieldGeo, shieldMat);
shipGroup.add(shieldRing);
shipGroup.position.set(0, -2.3, 0);
scene.add(shipGroup);

const contactPlane = new THREE.Mesh(
  new THREE.TorusGeometry(TUNNEL_RADIUS * 0.92, 0.04, 8, 36),
  new THREE.MeshBasicMaterial({ color: 0x4df0ff, transparent: true, opacity: 0.42 })
);
contactPlane.position.z = 0;
scene.add(contactPlane);

const events = [];
const eventMeshes = new Map();
const gateGeo = new THREE.TorusGeometry(1.02, 0.14, 10, 6);
const barrierGeo = new THREE.TorusGeometry(TUNNEL_RADIUS * 0.72, 0.16, 8, 6);
const holdGeo = new THREE.BoxGeometry(0.42, 0.42, 6.2);

function buildEvents() {
  for (const m of eventMeshes.values()) scene.remove(m);
  eventMeshes.clear();
  events.length = 0;
  const beats = analysis.beats || [];
  let prev = 0;
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    if (b.t < 1.35 || b.t > sdk.duration - 0.8) continue;
    const isDrop = (analysis.sections || []).some((s) => s.label === 'drop' && b.t >= s.start && b.t <= s.end);
    if (!isDrop && sdk.difficulty === 'standard' && i % 2 === 1 && (b.strength || 0) < 0.78) continue;
    const isBarrier = b.beatInBar === 1 && (i % 8 === 0 || (isDrop && i % 4 === 0));
    const isHold = !isBarrier && i % 7 === 0 && i + 1 < beats.length;
    const sector = (prev + 1 + (Math.round(b.t * 10) % 3)) % 4;
    prev = sector;
    events.push({
      id: i,
      t: b.t,
      sector,
      kind: isBarrier ? 'barrier' : isHold ? 'hold' : 'gate',
      judged: false,
      hit: false,
      holdTicks: 0,
    });
  }
}

let currentSector = 3;
let dashFlash = 0;
let hitstop = 0;
let shake = 0;
let judgeTimer = 0;
let inDrop = false;
const particles = [];

function showJudge(text, color) {
  judgeEl.textContent = text;
  judgeEl.style.color = color;
  judgeEl.style.opacity = '1';
  judgeTimer = 0.42;
}

function spawnBurst(x, y, z, colorHex, count = 14) {
  const geo = new THREE.OctahedronGeometry(0.11, 0);
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, mat.clone());
    mesh.position.set(x, y, z);
    const a = Math.random() * Math.PI * 2;
    const sp = 2.5 + Math.random() * 5.5;
    scene.add(mesh);
    particles.push({ mesh, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (Math.random() - 0.3) * 8, life: 0.55 });
  }
}

function setSector(s) {
  currentSector = s;
  if (sdk.state === 'playing') {
    sdk.fx.playHit(0.2, 1.0 + s * 0.12);
    tryHitCurrentSector();
  }
}

function tryHitCurrentSector() {
  const scale = sdk.getDifficultyScale();
  const win = 0.175 * scale.windowScale;
  for (const ev of events) {
    if (ev.judged || ev.kind === 'barrier') continue;
    const d = Math.abs(ev.t - sdk.songTime);
    if (d <= win && ev.sector === currentSector) {
      resolveHit(ev, d <= 0.085);
      return true;
    }
  }
  return false;
}

function triggerPhaseDash() {
  dashFlash = 1.0;
  const scale = sdk.getDifficultyScale();
  const win = 0.19 * scale.windowScale;
  for (const ev of events) {
    if (ev.judged) continue;
    const d = Math.abs(ev.t - sdk.songTime);
    if (ev.kind === 'barrier' && d <= win) {
      resolveHit(ev, d <= 0.09);
      return;
    }
  }
  sdk.fx.playWhoosh?.() || sdk.fx.playHit(0.18, 1.5);
}

function resolveHit(ev, perfect) {
  ev.judged = true;
  ev.hit = true;
  const mult = Math.min(8, 1 + Math.floor(sdk.combo / 6) + (ev.kind === 'barrier' ? 1 : 0));
  sdk.setRiskMultiplier(mult);
  sdk.recordSuccess(ev.kind === 'barrier' ? 1400 : ev.kind === 'hold' ? 1250 : 1000, 2.5);
  sdk.fx.playHit(0.32, perfect ? 1.35 : 1.05);
  const pos = ev.kind === 'barrier' ? { x: 0, y: 0 } : SECTOR_POS[ev.sector];
  spawnBurst(pos.x, pos.y, 0, ev.kind === 'barrier' ? 0xffb648 : 0x4df0ff, 16);
  hitstop = 0.032;
  shake = Math.min(0.4, shake + 0.14);
  showJudge(ev.kind === 'barrier' ? 'PHASE BREAK' : perfect ? 'PERFECT' : 'LOCK', ev.kind === 'barrier' ? '#ffb648' : '#4df0ff');
  const mesh = eventMeshes.get(ev.id);
  if (mesh) { scene.remove(mesh); eventMeshes.delete(ev.id); }
}

sdk.on('drop', () => {
  inDrop = true;
  shake = 0.45;
  sdk.fx.playDrop?.();
  spawnBurst(0, 0, -6, 0xff4f6d, 28);
});
sdk.on('section', (sec) => { inDrop = sec.label === 'drop'; });
sdk.on('fever', ({ active }) => {
  if (active) {
    showJudge('HYPER FEVER ×2', '#ffb648');
    spawnBurst(shipGroup.position.x, shipGroup.position.y, 0, 0xffb648, 24);
  }
});

sdk.on('restart', () => { buildEvents(); inDrop = false; });
sdk.on('seek', (t) => {
  for (const m of eventMeshes.values()) scene.remove(m);
  eventMeshes.clear();
  for (const ev of events) { ev.judged = ev.t < t - 0.05; ev.hit = false; }
  inDrop = (analysis.sections || []).some((s) => s.label === 'drop' && t >= s.start && t <= s.end);
});

function startRun() {
  buildEvents();
  overlay.classList.add('hidden');
  inDrop = false;
  sdk.start(0);
}

$('ba-start-btn').addEventListener('click', startRun);
document.querySelectorAll('.diff-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    sdk.setDifficulty(btn.dataset.diff);
  });
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (sdk.state === 'ready' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); startRun(); return; }
  if (e.code === 'Escape') {
    if (sdk.state === 'playing') sdk.pause();
    else if (sdk.state === 'paused') sdk.resume();
    return;
  }
  if (e.code === 'KeyR' && (sdk.state === 'playing' || sdk.state === 'paused')) { sdk.restart(); return; }
  if (sdk.state !== 'playing') return;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') setSector(0);
  else if (e.code === 'ArrowUp' || e.code === 'KeyW') setSector(1);
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') setSector(2);
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') setSector(3);
  else if (e.code === 'Space') { e.preventDefault(); triggerPhaseDash(); }
  else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') sdk.triggerFever();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let lastTs = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  const audio = sdk.tick(rawDt);
  const dt = hitstop > 0 ? rawDt * 0.25 : rawDt;
  hitstop = Math.max(0, hitstop - rawDt);
  dashFlash = Math.max(0, dashFlash - rawDt * 3.5);
  shake = Math.max(0, shake - rawDt * 2.2);

  if (judgeTimer > 0) {
    judgeTimer -= rawDt;
    if (judgeTimer <= 0) judgeEl.style.opacity = '0';
  }

  const speedScale = sdk.getDifficultyScale().speedMult * (inDrop ? 1.42 : 1.0) * (sdk.feverActive ? 1.2 : 1.0);
  const travelSpeed = 38 * speedScale;

  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    r.position.z += travelSpeed * dt;
    r.rotation.z += dt * (inDrop ? 0.85 : 0.25) * (i % 2 === 0 ? 1 : -1);
    if (r.position.z > 8) r.position.z -= RING_COUNT * RING_SPACING;
    const pulse = 1 + audio.beatPulse * 0.08 + audio.sub * 0.06;
    r.scale.set(pulse, pulse, 1);
    r.material.emissive.setHex(sdk.feverActive ? 0xd49428 : inDrop ? 0x3b2c78 : i % 2 === 0 ? 0x133c59 : 0x162447);
    r.material.emissiveIntensity = (inDrop ? 0.85 : 0.45) + audio.rms * 0.75 + audio.beatPulse * 0.4;
  }
  horizonCore.material.color.setHex(sdk.feverActive ? 0xffb648 : inDrop ? 0xff9b3d : 0x3cd5ff);
  horizonCore.scale.setScalar(inDrop ? 1.8 + audio.beatPulse * 0.5 : 1.0 + audio.beatPulse * 0.2);

  const sp = stars.geometry.attributes.position.array;
  for (let i = 0; i < starCount; i++) {
    sp[i * 3 + 2] += travelSpeed * 1.35 * dt;
    if (sp[i * 3 + 2] > 6) sp[i * 3 + 2] = -110;
  }
  stars.geometry.attributes.position.needsUpdate = true;

  if (sdk.state === 'playing') {
    const leadSec = 2.4 / speedScale;
    const win = 0.165 * sdk.getDifficultyScale().windowScale;

    for (const ev of events) {
      const dtEv = ev.t - sdk.songTime;
      if (sdk.autoPlay && !ev.judged && dtEv <= 0.025 && dtEv >= -0.04) {
        if (ev.kind === 'barrier') triggerPhaseDash();
        else { currentSector = ev.sector; resolveHit(ev, true); }
        if (sdk.feverMeter >= 1 && !sdk.feverActive) sdk.triggerFever();
      }

      if (!ev.judged && dtEv <= win && dtEv >= -win * 0.8) {
        if (ev.kind !== 'barrier' && ev.sector === currentSector && Math.abs(dtEv) <= 0.065) {
          resolveHit(ev, true);
        }
      }

      if (!ev.judged && dtEv < -win) {
        ev.judged = true;
        sdk.recordMiss(ev.kind === 'barrier' ? 12 : 9);
        sdk.fx.playMiss?.();
        shake = Math.min(0.5, shake + 0.22);
        showJudge('MISS', '#ff4f6d');
        const mesh = eventMeshes.get(ev.id);
        if (mesh) { scene.remove(mesh); eventMeshes.delete(ev.id); }
      }

      if (!ev.judged && dtEv <= leadSec && dtEv >= -0.25) {
        let mesh = eventMeshes.get(ev.id);
        if (!mesh) {
          if (ev.kind === 'barrier') {
            mesh = new THREE.Group();
            const rim = new THREE.Mesh(barrierGeo, new THREE.MeshStandardMaterial({ color: 0xff4f6d, emissive: 0xff4f6d, emissiveIntensity: 1.8 }));
            mesh.add(rim);
            for (let b = 0; b < 3; b++) {
              const beam = new THREE.Mesh(new THREE.BoxGeometry(TUNNEL_RADIUS * 1.4, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: 0xff4f6d, transparent: true, opacity: 0.78 }));
              beam.rotation.z = (b / 3) * Math.PI;
              mesh.add(beam);
            }
          } else if (ev.kind === 'hold') {
            mesh = new THREE.Group();
            const rMat = new THREE.MeshStandardMaterial({ color: 0xffb648, emissive: 0xffb648, emissiveIntensity: 1.65 });
            for (const off of [-0.42, 0.42]) {
              const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 8.4), rMat);
              rail.position.set(off, 0, -4.2);
              mesh.add(rail);
            }
            const endCap = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.1, 8, 6), rMat);
            endCap.position.z = -8.4;
            mesh.add(endCap);
            mesh.add(new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.12, 8, 6), rMat));
          } else {
            mesh = new THREE.Mesh(gateGeo, new THREE.MeshStandardMaterial({ color: 0x4df0ff, emissive: 0x4df0ff, emissiveIntensity: 1.45 }));
          }
          scene.add(mesh);
          eventMeshes.set(ev.id, mesh);
        }
        const z = -dtEv * travelSpeed;
        if (ev.kind === 'barrier') {
          mesh.position.set(0, 0, z);
          mesh.rotation.z += dt * 1.4;
        } else {
          const p = SECTOR_POS[ev.sector];
          mesh.position.set(p.x, p.y, z);
          mesh.rotation.z += dt * 2.2;
        }
      }
    }

    if (sdk.health <= 0) {
      sdk.state = 'failed';
      sdk.pause();
    }
    if (sdk.state === 'finished' || sdk.state === 'failed') {
      const rec = sdk.saveRunRecord();
      $('ov-title').textContent = sdk.state === 'finished' ? `GRADE ${rec.current?.grade || sdk.computeGrade()}` : 'HULL BREACHED';
      $('ov-sub').textContent = `SCORE ${sdk.score.toLocaleString()} · MAX COMBO ${sdk.maxCombo} · ACC ${sdk.getAccuracy()}%`;
      $('ba-start-btn').textContent = isZh ? '再次出击' : 'PLAY AGAIN';
      overlay.classList.remove('hidden');
    }
  }

  const target = SECTOR_POS[currentSector];
  shipGroup.position.x += (target.x - shipGroup.position.x) * Math.min(1, dt * 16);
  shipGroup.position.y += (target.y - shipGroup.position.y) * Math.min(1, dt * 16);
  shipGroup.rotation.z += (target.roll - shipGroup.rotation.z) * Math.min(1, dt * 12);
  shieldMat.opacity = 0.25 + dashFlash * 0.75 + (sdk.feverActive ? 0.45 : 0);
  shieldMat.color.setHex(sdk.feverActive ? 0xffb648 : dashFlash > 0.1 ? 0xffffff : 0x4df0ff);
  wingMat.emissive.setHex(sdk.feverActive ? 0xffb648 : 0x4df0ff);
  for (let k = 0; k < feverWingDots.length; k++) {
    const lit = sdk.feverActive || sdk.feverMeter >= (k + 1) * 0.25;
    feverWingDots[k].material.opacity = lit ? 0.98 : 0.18;
    feverWingDots[k].material.color.setHex(sdk.feverActive ? 0xffffff : 0xffb648);
  }

  const targetFov = (inDrop ? 76 : 64) + (sdk.feverActive ? 6 : 0) + audio.beatPulse * 4.5;
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 9);
  camera.updateProjectionMatrix();
  camera.position.x = shipGroup.position.x * 0.28 + (Math.random() - 0.5) * shake;
  camera.position.y = shipGroup.position.y * 0.28 + 0.2 + (Math.random() - 0.5) * shake;
  camera.lookAt(0, 0, -24);

  keyLight.intensity = 4.2 + audio.beatPulse * 4.5 + audio.sub * 2.2;
  keyLight.color.setHex(sdk.feverActive ? 0xffb648 : inDrop ? 0xff4f6d : 0x4df0ff);

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= rawDt;
    p.mesh.position.x += p.vx * rawDt;
    p.mesh.position.y += p.vy * rawDt;
    p.mesh.position.z += p.vz * rawDt;
    p.mesh.material.opacity = Math.max(0, p.life / 0.55);
    if (p.life <= 0) {
      scene.remove(p.mesh);
      particles.splice(i, 1);
    }
  }

  $('hud-score').textContent = String(Math.round(sdk.score)).padStart(6, '0');
  $('hud-combo').textContent = `COMBO ${sdk.combo} · ×${sdk.riskMultiplier} · ACC ${sdk.getAccuracy()}%`;
  $('hud-phase').textContent = `PHASE ${sdk.getIntensityPhase().tier} · ${Math.round(sdk.bpm)} BPM${inDrop ? ' · DROP' : ''}${sdk.feverActive ? ' · FEVER' : ''}`;
  $('hp-fill').style.width = `${Math.max(0, sdk.health)}%`;
  $('fever-fill').style.width = `${Math.round(sdk.feverMeter * 100)}%`;

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
