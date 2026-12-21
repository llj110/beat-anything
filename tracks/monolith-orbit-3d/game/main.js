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
  $('ba-start-btn').textContent = '启动星环防线';
  $('hud-foot').textContent = '方向键/WASD 切换四象限盾 · SPACE 弹反陨星 · SHIFT 日食爆气';
}

const renderer = new THREE.WebGLRenderer({ canvas: $('stage'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x0c0c10, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0c0c10, 0.015);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 160);
camera.position.set(0, 12.2, 13.4);
camera.lookAt(0, 0, 0);

scene.add(new THREE.HemisphereLight(0xf2e4cc, 0x261a12, 1.55));
const moltenLight = new THREE.PointLight(0xf0942e, 10.5, 68);
moltenLight.position.set(0, 4.5, 0);
scene.add(moltenLight);
const rimLight = new THREE.DirectionalLight(0xece6db, 2.8);
rimLight.position.set(-8, 16, 12);
scene.add(rimLight);

const magmaSea = new THREE.Mesh(
  new THREE.PlaneGeometry(76, 76, 20, 20),
  new THREE.MeshStandardMaterial({ color: 0x121218, emissive: 0x1e130c, emissiveIntensity: 0.55, roughness: 0.72, metalness: 0.5 })
);
magmaSea.rotation.x = -Math.PI / 2;
magmaSea.position.y = -3.4;
scene.add(magmaSea);

const magmaGrid = new THREE.GridHelper(64, 24, 0xf0942e, 0x3b2a1c);
magmaGrid.position.y = -3.32;
scene.add(magmaGrid);

const haloDisc = new THREE.Mesh(
  new THREE.RingGeometry(4.35, 5.4, 48),
  new THREE.MeshBasicMaterial({ color: 0xf0942e, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
);
haloDisc.rotation.x = -Math.PI / 2;
haloDisc.position.y = -0.25;
scene.add(haloDisc);

const emberRing = new THREE.Mesh(
  new THREE.TorusGeometry(6.8, 0.14, 10, 48),
  new THREE.MeshBasicMaterial({ color: 0xf0942e, transparent: true, opacity: 0.12 })
);
emberRing.rotation.x = Math.PI / 2;
emberRing.position.y = -0.35;
scene.add(emberRing);

const ORBIT_R = 4.2;
const coreMat = new THREE.MeshStandardMaterial({ color: 0x241d15, emissive: 0xf0942e, emissiveIntensity: 1.25, metalness: 0.75, roughness: 0.25, flatShading: true });
const planet = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 1), coreMat);
scene.add(planet);

const corePlates = [];
const plateGeo = new THREE.BoxGeometry(1.05, 1.05, 0.36);
const plateMat = new THREE.MeshStandardMaterial({ color: 0x1e1e26, emissive: 0xf0942e, emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.3 });
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2;
  const pl = new THREE.Mesh(plateGeo, plateMat);
  scene.add(pl);
  corePlates.push({ mesh: pl, baseA: a });
}

const outerRing = new THREE.Mesh(
  new THREE.TorusGeometry(ORBIT_R, 0.09, 10, 48),
  new THREE.MeshStandardMaterial({ color: 0x262630, emissive: 0xf0942e, emissiveIntensity: 0.85 })
);
outerRing.rotation.x = Math.PI / 2;
scene.add(outerRing);

const slabs = [];
const slabGeo = new THREE.BoxGeometry(0.6, 2.2, 0.6);
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  const s = new THREE.Mesh(slabGeo, new THREE.MeshStandardMaterial({ color: 0x16161c, emissive: 0x3b2415, emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.4 }));
  s.position.set(Math.cos(a) * 10.5, -1.2 + (i % 3) * 0.9, Math.sin(a) * 10.5);
  scene.add(s);
  slabs.push({ mesh: s, baseA: a });
}

const shieldGroup = new THREE.Group();
const shieldArcMat = new THREE.MeshStandardMaterial({ color: 0xece6db, emissive: 0xf0942e, emissiveIntensity: 1.45, metalness: 0.6, roughness: 0.2 });
const shieldArc = new THREE.Mesh(new THREE.TorusGeometry(ORBIT_R, 0.22, 10, 22, Math.PI * 0.46), shieldArcMat);
shieldArc.rotation.x = Math.PI / 2;
shieldArc.rotation.z = -Math.PI * 0.23;
shieldGroup.add(shieldArc);
scene.add(shieldGroup);

const parryWave = new THREE.Mesh(
  new THREE.TorusGeometry(ORBIT_R, 0.1, 8, 40),
  new THREE.MeshBasicMaterial({ color: 0xece6db, transparent: true, opacity: 0 })
);
parryWave.rotation.x = Math.PI / 2;
scene.add(parryWave);

// 0: East (+X), 1: North (-Z), 2: West (-X), 3: South (+Z)
const DIRS = [
  { angle: 0, dx: 1, dz: 0 },
  { angle: -Math.PI / 2, dx: 0, dz: -1 },
  { angle: Math.PI, dx: -1, dz: 0 },
  { angle: Math.PI / 2, dx: 0, dz: 1 },
];

const lanceGeo = new THREE.ConeGeometry(0.42, 1.9, 5);
const meteorGeo = new THREE.OctahedronGeometry(0.82, 0);
const events = [];
const meshes = new Map();
const sparks = [];

function buildEvents() {
  for (const m of meshes.values()) scene.remove(m);
  meshes.clear();
  events.length = 0;
  const beats = analysis.beats || [];
  let prev = 0;
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    if (b.t < 1.35 || b.t > sdk.duration - 0.8) continue;
    const isMeteor = b.beatInBar === 1 && i % 4 === 0;
    const dir = (prev + 1 + (i % 3)) % 4;
    prev = dir;
    events.push({ id: i, t: b.t, dir, kind: isMeteor ? 'meteor' : 'lance', judged: false });
  }
}

let curDir = 0;
let curAngle = 0;
let parryFlash = 0;
let shake = 0;
let inDrop = false;
let judgeTimer = 0;

function showJudge(txt, col) {
  const el = $('judge');
  el.textContent = txt;
  el.style.color = col;
  el.style.opacity = '1';
  judgeTimer = 0.4;
}

function spawnSparks(x, z, hex, n = 16) {
  const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 1 }));
    m.position.set(x, 0.2, z);
    scene.add(m);
    const a = Math.random() * Math.PI * 2;
    const s = 3 + Math.random() * 6;
    sparks.push({ m, vx: Math.cos(a) * s, vy: 2 + Math.random() * 4, vz: Math.sin(a) * s, life: 0.5 });
  }
}

function resolveHit(ev, perfect) {
  ev.judged = true;
  sdk.setRiskMultiplier(Math.min(8, 1 + Math.floor(sdk.combo / 5)));
  sdk.recordSuccess(ev.kind === 'meteor' ? 1450 : 1000, 2.5);
  sdk.fx.playHit(0.32, ev.kind === 'meteor' ? 0.72 : perfect ? 1.25 : 1.0);
  const d = DIRS[ev.dir];
  spawnSparks(d.dx * ORBIT_R, d.dz * ORBIT_R, ev.kind === 'meteor' ? 0xece6db : 0xf0942e, 18);
  shake = Math.min(0.45, shake + (ev.kind === 'meteor' ? 0.24 : 0.12));
  showJudge(ev.kind === 'meteor' ? 'ECLIPSE PARRY' : perfect ? 'FORGED' : 'DEFLECT', ev.kind === 'meteor' ? '#ece6db' : '#f0942e');
  const mesh = meshes.get(ev.id);
  if (mesh) { scene.remove(mesh); meshes.delete(ev.id); }
}

function setDir(d) {
  curDir = d;
  if (sdk.state === 'playing') {
    const win = 0.175 * sdk.getDifficultyScale().windowScale;
    for (const ev of events) {
      if (!ev.judged && ev.kind === 'lance' && ev.dir === curDir && Math.abs(ev.t - sdk.songTime) <= win) {
        resolveHit(ev, Math.abs(ev.t - sdk.songTime) <= 0.085);
        break;
      }
    }
  }
}

function triggerParry() {
  parryFlash = 1.0;
  const win = 0.2 * sdk.getDifficultyScale().windowScale;
  for (const ev of events) {
    if (!ev.judged && ev.kind === 'meteor' && Math.abs(ev.t - sdk.songTime) <= win) {
      resolveHit(ev, Math.abs(ev.t - sdk.songTime) <= 0.09);
      return;
    }
  }
  sdk.fx.playHit(0.18, 0.65);
}

sdk.on('drop', () => { inDrop = true; shake = 0.5; sdk.fx.playDrop?.(); });
sdk.on('section', (s) => { inDrop = s.label === 'drop'; });
sdk.on('fever', ({ active }) => { if (active) showJudge('SOLAR ECLIPSE ×2', '#f0942e'); });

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
  if (e.code === 'ArrowRight' || e.code === 'KeyD') setDir(0);
  else if (e.code === 'ArrowUp' || e.code === 'KeyW') setDir(1);
  else if (e.code === 'ArrowLeft' || e.code === 'KeyA') setDir(2);
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') setDir(3);
  else if (e.code === 'Space') { e.preventDefault(); triggerParry(); }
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
  parryFlash = Math.max(0, parryFlash - dt * 3.4);
  shake = Math.max(0, shake - dt * 2.4);
  if (judgeTimer > 0) { judgeTimer -= dt; if (judgeTimer <= 0) $('judge').style.opacity = '0'; }

  planet.rotation.y += dt * (inDrop ? 1.15 : 0.42);
  planet.rotation.x += dt * 0.18;
  const pScale = 1 + audio.beatPulse * 0.1 + audio.sub * 0.08;
  planet.scale.setScalar(pScale);
  coreMat.emissive.setHex(sdk.feverActive ? 0xfff3d6 : inDrop ? 0xffc65c : 0xf0942e);
  coreMat.emissiveIntensity = 0.95 + audio.rms * 1.4 + (inDrop ? 1.3 : 0);

  const plateR = inDrop ? 2.85 + audio.beatPulse * 0.35 : 1.92;
  for (let i = 0; i < corePlates.length; i++) {
    const cp = corePlates[i];
    cp.baseA += dt * (inDrop ? 0.95 : 0.24);
    cp.mesh.position.set(Math.cos(cp.baseA) * plateR, inDrop ? Math.sin(now * 0.004 + i) * 0.65 : 0, Math.sin(cp.baseA) * plateR);
    cp.mesh.lookAt(0, 0, 0);
  }
  emberRing.material.opacity = inDrop ? 0.72 + audio.beatPulse * 0.25 : 0.12;
  emberRing.scale.setScalar(inDrop ? 1 + audio.beatPulse * 0.16 : 0.92);

  for (const s of slabs) {
    s.baseA += dt * (inDrop ? 0.45 : 0.14);
    s.mesh.position.x = Math.cos(s.baseA) * 10.5;
    s.mesh.position.z = Math.sin(s.baseA) * 10.5;
    s.mesh.rotation.y = -s.baseA;
  }

  const targetA = -DIRS[curDir].angle;
  let diffA = targetA - curAngle;
  while (diffA > Math.PI) diffA -= Math.PI * 2;
  while (diffA < -Math.PI) diffA += Math.PI * 2;
  curAngle += diffA * Math.min(1, dt * 18);
  shieldGroup.rotation.y = curAngle;

  parryWave.scale.setScalar(1 + (1 - parryFlash) * 1.45);
  parryWave.material.opacity = parryFlash * 0.85;

  const approachSpeed = 10.5 * sdk.getDifficultyScale().speedMult * (inDrop ? 1.25 : 1.0);
  if (sdk.state === 'playing') {
    const win = 0.17 * sdk.getDifficultyScale().windowScale;
    for (const ev of events) {
      const dtEv = ev.t - sdk.songTime;
      if (sdk.autoPlay && !ev.judged && dtEv <= 0.025 && dtEv >= -0.04) {
        curDir = ev.dir;
        if (ev.kind === 'meteor') triggerParry();
        else resolveHit(ev, true);
        if (sdk.feverMeter >= 1 && !sdk.feverActive) sdk.triggerFever();
      }
      if (!ev.judged && ev.kind === 'lance' && ev.dir === curDir && Math.abs(dtEv) <= 0.07) {
        resolveHit(ev, true);
      }
      if (!ev.judged && dtEv < -win) {
        ev.judged = true;
        sdk.recordMiss(ev.kind === 'meteor' ? 12 : 9);
        sdk.fx.playMiss?.();
        shake = Math.min(0.5, shake + 0.22);
        showJudge('BREACH', '#df2935');
        const mesh = meshes.get(ev.id);
        if (mesh) { scene.remove(mesh); meshes.delete(ev.id); }
      }
      if (!ev.judged && dtEv <= 2.2 && dtEv >= -0.25) {
        let mesh = meshes.get(ev.id);
        if (!mesh) {
          if (ev.kind === 'meteor') {
            mesh = new THREE.Group();
            mesh.add(new THREE.Mesh(meteorGeo, new THREE.MeshStandardMaterial({ color: 0xece6db, emissive: 0xdf2935, emissiveIntensity: 1.65 })));
            mesh.add(new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 8, 20), new THREE.MeshBasicMaterial({ color: 0xece6db, transparent: true, opacity: 0.88 })));
          } else {
            mesh = new THREE.Mesh(lanceGeo, new THREE.MeshStandardMaterial({ color: 0xdf2935, emissive: 0xdf2935, emissiveIntensity: 1.55 }));
          }
          scene.add(mesh);
          meshes.set(ev.id, mesh);
        }
        const d = DIRS[ev.dir];
        const dist = ORBIT_R + Math.max(0, dtEv) * approachSpeed;
        mesh.position.set(d.dx * dist, 0, d.dz * dist);
        if (ev.kind === 'lance') {
          mesh.rotation.set(0, 0, 0);
          mesh.lookAt(0, 0, 0);
          mesh.rotateX(Math.PI / 2);
        } else {
          mesh.rotation.x += dt * 3;
          mesh.rotation.y += dt * 2.5;
        }
      }
    }
    if (sdk.health <= 0) { sdk.state = 'failed'; sdk.pause(); }
    if (sdk.state === 'finished' || sdk.state === 'failed') {
      const rec = sdk.saveRunRecord();
      $('ov-title').textContent = sdk.state === 'finished' ? `GRADE ${rec.current?.grade || sdk.computeGrade()}` : 'CITADEL SHATTERED';
      $('ov-sub').textContent = `SCORE ${sdk.score.toLocaleString()} · MAX COMBO ${sdk.maxCombo} · ACC ${sdk.getAccuracy()}%`;
      $('ba-start-btn').textContent = isZh ? '重铸星环' : 'REFORGE ORBIT';
      $('overlay').classList.remove('hidden');
    }
  }

  moltenLight.intensity = 5.0 + audio.beatPulse * 5.0;
  moltenLight.color.setHex(sdk.feverActive ? 0xece6db : inDrop ? 0xdf2935 : 0xf0942e);
  const camAng = inDrop ? Math.sin(now * 0.0008) * 0.25 : Math.sin(now * 0.0003) * 0.08;
  camera.position.set(Math.sin(camAng) * 14 + (Math.random() - 0.5) * shake, 12.2 + (Math.random() - 0.5) * shake, Math.cos(camAng) * 13.4);
  camera.lookAt(0, 0, 0);

  for (let i = sparks.length - 1; i >= 0; i--) {
    const sp = sparks[i];
    sp.life -= dt;
    sp.m.position.x += sp.vx * dt;
    sp.m.position.y += sp.vy * dt;
    sp.m.position.z += sp.vz * dt;
    sp.vy -= 9 * dt;
    sp.m.material.opacity = Math.max(0, sp.life / 0.5);
    if (sp.life <= 0) { scene.remove(sp.m); sparks.splice(i, 1); }
  }

  $('hud-score').textContent = String(Math.round(sdk.score)).padStart(6, '0');
  $('hud-combo').textContent = `COMBO ${sdk.combo} · ×${sdk.riskMultiplier} · ACC ${sdk.getAccuracy()}%`;
  $('hud-phase').textContent = `PHASE ${sdk.getIntensityPhase().tier} · ${Math.round(sdk.bpm)} BPM${inDrop ? ' · ECLIPSE DROP' : ''}`;
  $('hp').style.width = `${Math.max(0, sdk.health)}%`;
  $('fv').style.width = `${Math.round(sdk.feverMeter * 100)}%`;

  renderer.render(scene, camera);
}

requestAnimationFrame(loop);
