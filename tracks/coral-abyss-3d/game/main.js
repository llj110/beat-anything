import * as THREE from '../../../vendor/three.module.js';
import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';

const readJson = (u) => fetch(u).then((r) => r.json());
const [manifest, analysis] = await Promise.all([readJson('../manifest.json'), readJson('../analysis.json')]);
const sdk = new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest });
await sdk.init();

const isZh = sdk.lang === 'zh';
const $ = (id) => document.getElementById(id);
if (isZh) {
  $('ov-title').textContent = manifest.titleZh;
  $('ov-sub').textContent = manifest.taglineZh;
  $('ba-start-btn').textContent = '潜入发光珊瑚峡谷';
  $('hud-foot').textContent = '方向键/WASD 洋流滑翔 · SPACE 声呐破雷 · SHIFT 极光绽放';
}

const renderer = new THREE.WebGLRenderer({ canvas: $('stage'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x061821, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x061821, 0.024);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 160);
camera.position.set(0, 1.4, 7.2);

scene.add(new THREE.AmbientLight(0x1f6270, 1.5));
const sunLight = new THREE.DirectionalLight(0x6cf6d8, 2.2);
sunLight.position.set(4, 14, 6);
scene.add(sunLight);
const reefLight = new THREE.PointLight(0x2be4a7, 4.5, 50);
reefLight.position.set(0, 2, 2);
scene.add(reefLight);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(50, 160, 22, 40),
  new THREE.MeshStandardMaterial({ color: 0x0a2b36, emissive: 0x062028, roughness: 0.75, wireframe: false })
);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, -4.4, -55);
scene.add(floor);

const pillars = [];
const trunkGeo = new THREE.CylinderGeometry(0.18, 0.52, 6.2, 7);
const branchGeo = new THREE.CylinderGeometry(0.08, 0.22, 3.2, 6);
for (let i = 0; i < 28; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const g = new THREE.Group();
  const cMat = new THREE.MeshStandardMaterial({
    color: i % 3 === 0 ? 0x124d58 : 0x1c3a5c,
    emissive: i % 3 === 0 ? 0x126658 : 0x26266b,
    emissiveIntensity: 0.65,
    roughness: 0.45,
  });
  const trunk = new THREE.Mesh(trunkGeo, cMat);
  trunk.position.y = -1.3;
  g.add(trunk);
  for (const bAng of [-0.55, 0.48]) {
    const br = new THREE.Mesh(branchGeo, cMat);
    br.position.set(bAng * 1.1, 1.3, 0);
    br.rotation.z = -bAng;
    g.add(br);
    const tip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x2be4a7 : 0x9b6bff })
    );
    tip.position.set(bAng * 2.2, 2.7, 0);
    g.add(tip);
  }
  g.position.set(side * (6.2 + (i % 3) * 1.2), -0.8, -i * 4.2);
  scene.add(g);
  pillars.push({ group: g, mat: cMat });
}

const auroraCurtains = [];
for (let i = 0; i < 6; i++) {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 9),
    new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x2be4a7 : 0x9d5cff,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
    })
  );
  plane.position.set((i - 2.5) * 4.2, 7.2, -22 - i * 11);
  plane.rotation.y = (i % 2 === 0 ? 0.25 : -0.25);
  scene.add(plane);
  auroraCurtains.push(plane);
}

const jellies = [];
const jellyGeo = new THREE.SphereGeometry(0.72, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
for (let i = 0; i < 14; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const m = new THREE.Mesh(
    jellyGeo,
    new THREE.MeshStandardMaterial({
      color: 0xc2fff0,
      emissive: i % 2 === 0 ? 0x2be4a7 : 0xa366ff,
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  m.position.set(side * (5.8 + Math.random() * 4.5), 4.6 + Math.random() * 2.2, -i * 7.5 - 8);
  scene.add(m);
  jellies.push(m);
}

const manta = new THREE.Group();
const bodyMat = new THREE.MeshStandardMaterial({ color: 0xeafdf8, emissive: 0x2be4a7, emissiveIntensity: 1.0, roughness: 0.22 });
const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 1), bodyMat);
body.scale.set(1.5, 0.28, 1.5);
manta.add(body);
for (const side of [-1, 1]) {
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.45, 4), bodyMat);
  fin.rotation.z = side * (Math.PI / 2 - 0.16);
  fin.rotation.y = side * -0.28;
  fin.scale.set(0.32, 1.0, 0.78);
  fin.position.set(side * 0.92, 0.04, 0.15);
  manta.add(fin);
}
const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 2.2, 6), new THREE.MeshBasicMaterial({ color: 0x7efbe0 }));
tail.rotation.x = Math.PI / 2;
tail.position.z = 1.65;
manta.add(tail);
const sonarMesh = new THREE.Mesh(
  new THREE.TorusGeometry(0.95, 0.06, 8, 32),
  new THREE.MeshBasicMaterial({ color: 0x2be4a7, transparent: true, opacity: 0 })
);
manta.add(sonarMesh);
scene.add(manta);

const SLOTS = [
  { x: -2.4, y: -1.1 },
  { x: -2.4, y: 1.45 },
  { x: 2.4, y: 1.45 },
  { x: 2.4, y: -1.1 },
];

const ringGeo = new THREE.TorusGeometry(1.12, 0.13, 10, 12);
const mineGeo = new THREE.DodecahedronGeometry(0.75, 0);
const events = [];
const meshes = new Map();
const bubbles = [];

function buildEvents() {
  for (const m of meshes.values()) scene.remove(m);
  meshes.clear();
  events.length = 0;
  const beats = analysis.beats || [];
  let prev = 0;
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    if (b.t < 1.3 || b.t > sdk.duration - 0.8) continue;
    const isMine = b.beatInBar === 1 && i % 4 === 0;
    const slot = (prev + 1 + (i % 3)) % 4;
    prev = slot;
    events.push({ id: i, t: b.t, slot, kind: isMine ? 'mine' : 'ring', judged: false });
  }
}

let curSlot = 0;
let sonarAnim = 0;
let shake = 0;
let inDrop = false;
let judgeTimer = 0;

function showJudge(txt, col) {
  const el = $('judge');
  el.textContent = txt;
  el.style.color = col;
  el.style.opacity = '1';
  judgeTimer = 0.42;
}

function spawnBubbles(x, y, z, hex, n = 12) {
  const geo = new THREE.SphereGeometry(0.1, 8, 8);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.9 }));
    m.position.set(x, y, z);
    scene.add(m);
    bubbles.push({ m, vx: (Math.random() - 0.5) * 5, vy: 1.5 + Math.random() * 4, vz: (Math.random() - 0.5) * 4, life: 0.65 });
  }
}

function resolveHit(ev, perfect) {
  ev.judged = true;
  sdk.setRiskMultiplier(Math.min(8, 1 + Math.floor(sdk.combo / 5)));
  sdk.recordSuccess(ev.kind === 'mine' ? 1350 : 1000, 2.5);
  sdk.fx.playHit(0.28, ev.kind === 'mine' ? 1.45 : perfect ? 1.25 : 1.0);
  const p = SLOTS[ev.slot];
  spawnBubbles(p.x, p.y, 0, ev.kind === 'mine' ? 0xffb554 : 0x2be4a7, 14);
  showJudge(ev.kind === 'mine' ? 'SONAR SHATTER' : perfect ? 'RESONANT' : 'GLIDE', ev.kind === 'mine' ? '#ffb554' : '#2be4a7');
  const mesh = meshes.get(ev.id);
  if (mesh) { scene.remove(mesh); meshes.delete(ev.id); }
}

function fireSonar() {
  sonarAnim = 1.0;
  const win = 0.2 * sdk.getDifficultyScale().windowScale;
  for (const ev of events) {
    if (!ev.judged && ev.kind === 'mine' && Math.abs(ev.t - sdk.songTime) <= win) {
      resolveHit(ev, Math.abs(ev.t - sdk.songTime) <= 0.09);
      return;
    }
  }
  sdk.fx.playHit(0.15, 0.72);
}

function moveSlot(nextSlot) {
  curSlot = nextSlot;
  if (sdk.state === 'playing') {
    const win = 0.18 * sdk.getDifficultyScale().windowScale;
    for (const ev of events) {
      if (!ev.judged && ev.kind === 'ring' && ev.slot === curSlot && Math.abs(ev.t - sdk.songTime) <= win) {
        resolveHit(ev, Math.abs(ev.t - sdk.songTime) <= 0.085);
        break;
      }
    }
  }
}

sdk.on('drop', () => { inDrop = true; shake = 0.35; sdk.fx.playDrop?.(); });
sdk.on('section', (s) => { inDrop = s.label === 'drop'; });
sdk.on('fever', ({ active }) => { if (active) showJudge('ABYSSAL BLOOM ×2', '#ffb554'); });

sdk.on('restart', () => { buildEvents(); inDrop = false; });
sdk.on('seek', (t) => {
  for (const m of meshes.values()) scene.remove(m);
  meshes.clear();
  for (const ev of events) ev.judged = ev.t < t - 0.05;
  inDrop = (analysis.sections || []).some((s) => s.label === 'drop' && t >= s.start && t <= s.end);
});

function startRun() {
  buildEvents();
  $('overlay').classList.add('hidden');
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
  if (e.code === 'Escape') { sdk.state === 'playing' ? sdk.pause() : sdk.resume(); return; }
  if (e.code === 'KeyR' && (sdk.state === 'playing' || sdk.state === 'paused')) { sdk.restart(); return; }
  if (sdk.state !== 'playing') return;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') moveSlot(curSlot === 2 ? 1 : 0);
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') moveSlot(curSlot === 1 ? 2 : 3);
  else if (e.code === 'ArrowUp' || e.code === 'KeyW') moveSlot(curSlot === 3 ? 2 : 1);
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') moveSlot(curSlot === 2 ? 3 : 0);
  else if (e.code === 'Space') { e.preventDefault(); fireSonar(); }
  else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') sdk.triggerFever();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let lastTs = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  const audio = sdk.tick(dt);
  sonarAnim = Math.max(0, sonarAnim - dt * 2.8);
  shake = Math.max(0, shake - dt * 2.0);
  if (judgeTimer > 0) { judgeTimer -= dt; if (judgeTimer <= 0) $('judge').style.opacity = '0'; }

  const speed = 26 * sdk.getDifficultyScale().speedMult * (inDrop ? 1.35 : 1.0);
  for (const p of pillars) {
    p.group.position.z += speed * dt;
    if (p.group.position.z > 8) p.group.position.z -= 28 * 4.2;
    p.mat.emissive.setHex(inDrop ? 0x482280 : 0x126658);
    p.mat.emissiveIntensity = 0.55 + audio.sub * 1.1 + (inDrop ? 0.9 : 0);
  }
  for (let i = 0; i < auroraCurtains.length; i++) {
    auroraCurtains[i].material.opacity = inDrop ? 0.32 + audio.beatPulse * 0.2 : 0.05;
    auroraCurtains[i].position.y = 6.8 + Math.sin(now * 0.002 + i) * 0.6;
  }
  scene.fog.color.setHex(inDrop ? 0x160f30 : 0x061821);
  renderer.setClearColor(inDrop ? 0x160f30 : 0x061821, 1);
  for (let i = 0; i < jellies.length; i++) {
    const j = jellies[i];
    j.position.z += speed * 0.65 * dt;
    j.position.y += Math.sin(now * 0.002 + i) * 0.006;
    if (j.position.z > 6) j.position.z -= 16 * 7.5;
  }

  if (sdk.state === 'playing') {
    const win = 0.17 * sdk.getDifficultyScale().windowScale;
    for (const ev of events) {
      const dtEv = ev.t - sdk.songTime;
      if (sdk.autoPlay && !ev.judged && dtEv <= 0.025 && dtEv >= -0.04) {
        curSlot = ev.slot;
        if (ev.kind === 'mine') fireSonar();
        else resolveHit(ev, true);
        if (sdk.feverMeter >= 1 && !sdk.feverActive) sdk.triggerFever();
      }
      if (!ev.judged && ev.kind === 'ring' && ev.slot === curSlot && Math.abs(dtEv) <= 0.07) {
        resolveHit(ev, true);
      }
      if (!ev.judged && dtEv < -win) {
        ev.judged = true;
        sdk.recordMiss(9);
        sdk.fx.playMiss?.();
        shake = Math.min(0.35, shake + 0.16);
        showJudge('MISS', '#ff4d6d');
        const mesh = meshes.get(ev.id);
        if (mesh) { scene.remove(mesh); meshes.delete(ev.id); }
      }
      if (!ev.judged && dtEv <= 3.0 && dtEv >= -0.25) {
        let mesh = meshes.get(ev.id);
        if (!mesh) {
          if (ev.kind === 'mine') {
            mesh = new THREE.Group();
            const coreM = new THREE.Mesh(mineGeo, new THREE.MeshStandardMaterial({ color: 0xff4d6d, emissive: 0xff4d6d, emissiveIntensity: 1.6 }));
            mesh.add(coreM);
            const spineGeo = new THREE.ConeGeometry(0.14, 1.35, 4);
            const spineMat = new THREE.MeshBasicMaterial({ color: 0xffb554 });
            for (let s = 0; s < 6; s++) {
              const sp = new THREE.Mesh(spineGeo, spineMat);
              sp.rotation.z = (s / 6) * Math.PI * 2;
              sp.rotation.x = s % 2 === 0 ? 0.5 : -0.5;
              mesh.add(sp);
            }
            mesh.add(new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.05, 8, 20), new THREE.MeshBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0.78 })));
          } else {
            mesh = new THREE.Group();
            mesh.add(new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ color: 0x2be4a7, emissive: 0x2be4a7, emissiveIntensity: 1.4 })));
            mesh.add(new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.045, 6, 8), new THREE.MeshBasicMaterial({ color: 0xffb554, transparent: true, opacity: 0.82 })));
          }
          scene.add(mesh);
          meshes.set(ev.id, mesh);
        }
        const p = SLOTS[ev.slot];
        mesh.position.set(p.x, p.y, -dtEv * speed);
        mesh.rotation.z += dt * (ev.kind === 'mine' ? 2.4 : 1.0);
        mesh.rotation.x += dt * (ev.kind === 'mine' ? 1.8 : 0.2);
      }
    }
    if (sdk.health <= 0) { sdk.state = 'failed'; sdk.pause(); }
    if (sdk.state === 'finished' || sdk.state === 'failed') {
      const rec = sdk.saveRunRecord();
      $('ov-title').textContent = sdk.state === 'finished' ? `GRADE ${rec.current?.grade || sdk.computeGrade()}` : 'CORAL FADED';
      $('ov-sub').textContent = `SCORE ${sdk.score.toLocaleString()} · MAX COMBO ${sdk.maxCombo} · ACC ${sdk.getAccuracy()}%`;
      $('ba-start-btn').textContent = isZh ? '再次潜行' : 'DIVE AGAIN';
      $('overlay').classList.remove('hidden');
    }
  }

  const tgt = SLOTS[curSlot];
  manta.position.x += (tgt.x - manta.position.x) * Math.min(1, dt * 11);
  manta.position.y += (tgt.y - manta.position.y) * Math.min(1, dt * 11);
  manta.rotation.z = -(tgt.x - manta.position.x) * 0.22;
  manta.rotation.x = (tgt.y - manta.position.y) * 0.16;
  sonarMesh.scale.setScalar(1 + (1 - sonarAnim) * 4.2);
  sonarMesh.material.opacity = sonarAnim * 0.85;
  bodyMat.emissive.setHex(sdk.feverActive ? 0xffb554 : 0x2be4a7);

  reefLight.color.setHex(sdk.feverActive ? 0xffb554 : inDrop ? 0x62f5c8 : 0x2be4a7);
  reefLight.intensity = 4.2 + audio.beatPulse * 3.8;
  camera.position.x = manta.position.x * 0.22 + (Math.random() - 0.5) * shake;
  camera.position.y = 1.4 + manta.position.y * 0.18 + (Math.random() - 0.5) * shake;
  camera.lookAt(0, 0.2, -22);

  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.life -= dt;
    b.m.position.x += b.vx * dt;
    b.m.position.y += b.vy * dt;
    b.m.position.z += b.vz * dt;
    b.m.material.opacity = Math.max(0, b.life / 0.65);
    if (b.life <= 0) { scene.remove(b.m); bubbles.splice(i, 1); }
  }

  $('hud-score').textContent = String(Math.round(sdk.score)).padStart(6, '0');
  $('hud-combo').textContent = `COMBO ${sdk.combo} · ×${sdk.riskMultiplier} · ACC ${sdk.getAccuracy()}%`;
  $('hud-phase').textContent = `PHASE ${sdk.getIntensityPhase().tier} · ${Math.round(sdk.bpm)} BPM${inDrop ? ' · BLOOM DROP' : ''}`;
  $('hp').style.width = `${Math.max(0, sdk.health)}%`;
  $('fv').style.width = `${Math.round(sdk.feverMeter * 100)}%`;

  renderer.render(scene, camera);
}

requestAnimationFrame(loop);
