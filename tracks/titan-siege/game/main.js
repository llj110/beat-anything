import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { createWorld, drawTitle } from './world.js';

const $ = id => document.getElementById(id);
const read = async file => {
  const response = await fetch('../' + file + '.json');
  if (!response.ok) throw Error(file + ' unavailable');
  return response.json();
};
const [manifest, analysis, blueprint] = await Promise.all([
  read('manifest'), read('analysis'), read('design/blueprint').catch(() => null)
]);
const sdk = new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest });
const world = createWorld($('world'), blueprint?.palette || manifest.palette, analysis);
drawTitle($('wordmark'));
await sdk.init();

const api = window.__BA_GAME__;
const state = api.getState;
const tiers = [...document.querySelectorAll('[data-tier]')];
const pads = [...document.querySelectorAll('[data-action]')];
const held = new Map();
const labels = ['I · The Footfall', 'II · The Furrow', 'III · The Hinge', 'IV · The Last Rank'];
const fmt = value => value.toLocaleString('en-US');
const { beats, onsets } = analysis;
const finale = onsets.at(-1).t;
const beat = i => beats[i].t;
const furrowStart = beat(18), bridge = analysis.sections[2].start;
const isPlough = e => e.kind==='front' && e.t>=furrowStart && e.t<bridge;
const nearestOnset = time => onsets.reduce((a,b) => Math.abs(a.t-time) < Math.abs(b.t-time) ? a : b).t;
const spacing = t => {
  const next = beats.findIndex(b => b.t > t);
  return next > 0 ? beat(next) - beat(next-1) : sdk.beatInterval;
};

// Indices are measured beats, including the two-beat pickup. Subdivisions follow
// the recorded orchestra's attacks instead of an interpolated BPM grid.
function scoreForTier(scale) {
  const contacts = [];
  function add(kind, t, extra = false) {
    const lead = {heel:1.45, front:1.26, block:1.35, open:.62}[kind];
    contacts.push({kind, t, extra, lead:lead / scale.speedMult, done:false});
  }
  const part = (kind, indices) => indices.forEach(i => add(kind, beat(i)));
  part('heel', [3,6,9,12,15,18,26,37,43,46,54,58,64,67,71,77]);
  part('front',[20,23,28,31,42,48,52,57,61,66,69,73]);
  part('block',[35,40,45,51,55,60,63,70,75]);
  part('open',[4,10,16,21,24,29,32,38,41,44,47,49,53,56,59,62,65,68,72,74,76]);
  for (const t of [25.124,36.1535,42.5,49.7371]) add('open',nearestOnset(t));
  add('open',finale);
  if (scale.scoreMult > 1) {
    for (const i of [22,25,30,33,39,50,56,59,65,72,76]) add('front',beat(i),true);
  }
  if (scale.id === 'overclock') {
    for (const t of [5.4567,9.6827,15.302,17.8794,20.9212,22.8949,27.9568,
      30.7432,32.8562,34.3655,38.4755,41.7727,45.5111,47.6241,50.9214,51.8502]) {
      add('front',nearestOnset(t),true);
    }
    for (const t of [25.124,28.63,36.386,49.74,53.16]) add('block',nearestOnset(t),true);
  }
  return contacts.sort((a,b) => a.t-b.t);
}

let g, scale, events, win, perfect, assisted, ending = false;
let silent = false;
function reset() {
  scale = sdk.getDifficultyScale();
  events = scoreForTier(scale);
  win = .15 * scale.windowScale;
  perfect = .065 * scale.windowScale;
  held.clear();
  // Split only the artwork. Both render passes reference the same contacts
  // that the pilot, input handler and collision loop read from events.
  g = {
    events:events.filter(e=>!isPlough(e)), win, scale, finale, echoes:0, chain:0, teeth:12, anchor:0, links:0,
    volleys:0, catches:0, clears:0, landed:0, killed:false, passed:0, badThrows:0,
    jump:null, guard:-5, hurt:-5, fire:-5, recoil:-5, lock:0, impact:-5, broken:-5,
    shake:0, clock:0, shots:[], specials:[], fx:[], phase:1, bar:0, pulse:0, cut:0,
    ploughs:events.filter(isPlough)
  };
  ending = false;
  assisted = sdk.autoPlay;
  world.reset();
}
function sound(name,...args) { if (!silent) sdk.fx[name](...args); }
function burst(where,color,n,power=1) { if (!silent) world.burst(where,color,n,power); }
function dropChain() { g.chain=0; sdk.setRiskMultiplier(1); }
function reward(base) {
  sdk.setRiskMultiplier(Math.min(8,2 ** Math.max(0,g.chain-1)));
  sdk.recordSuccess(base,0);
}

function height(t) {
  if (!g.jump) return 0;
  const { start, duration, release } = g.jump;
  const f = (t-start+Math.max(0,t-release))/duration;
  return f<=0 || f>=1 ? 0 : 4*f*(1-f);
}
function vault(t,hold=true) {
  if (height(t)>0 || g.jump?.start===t || g.pending) return;
  g.jump={start:t, duration:spacing(t), release:hold ? Infinity : t};
  burst('feet','dust',10);
  sound('playWhoosh',.1,.16);
}
function catchBlow(e,t) {
  const clean = Math.abs(e.guard-e.t)<=perfect;
  g.guard=t;
  g.recoil=t;
  if (clean) {
    g.echoes=Math.min(3,g.echoes+1);
    g.catches++;
    sound('playSlash',.12);
  }
  burst('shield',clean?'gold':'chalk',clean?34:14);
  reward(clean?125:50);
}
function wound(t) {
  g.hurt=t;
  g.shake=15;
  g.impact=t;
  g.echoes=Math.max(0,g.echoes-1);
  dropChain();
  sdk.recordMiss(15);
  burst('shield','red',38,1.4);
  burst('feet','chalk',19);
  sound('playDamage',.18);
  if (!sdk.health) {
    sdk.pause();
    sdk.state='failed';
    finish();
  }
}
function strike(e,volley,t) {
  e.done=true;
  const jaw=height(t)>.31 ? -1 : 1;
  const linked=!volley && g.anchor===-jaw;
  const facing=g.teeth%4 || 4;
  if (e.t===finale && !g.teeth) g.killed=true;
  g.fire=t;
  g.landed++;
  const shot={t,opening:e.t,jaw,volley,linked,h:height(t),before:sdk.riskMultiplier};
  (volley || linked ? g.specials : g.shots).push(shot);
  if (volley) {
    reward(900);
    g.volleys++;
    g.echoes=0;
    dropChain();
    sound('playDrum',48,.26);
    g.fx.push({t:t+.045,name:'playSlash',args:[.15]}, {t:t+.09,name:'playSlash',args:[.15]});
  } else {
    g.chain++;
    if (linked) g.links++;
    reward(linked?500:300);
  }
  shot.after=sdk.riskMultiplier;
  const loss=Math.min(facing,volley?4:linked?2:1);
  const broken=g.teeth>0 && loss===facing;
  g.teeth=Math.max(0,g.teeth-loss);
  g.anchor=volley||broken ? 0 : jaw;
  sound('playSlash',.15);
  g.fx.push({t:t+.12,name:'playChime',args:[linked?3:1,.08],impact:true,broken,volley});
}
function action(kind,t) {
  if (t>finale+win || ending) return;
  if (kind==='jump') return vault(t);
  if (kind==='guard') {
    if (height(t)>0 || g.jump?.start===t || g.pending || t-g.guard<win) return;
    g.guard=t;
    const e=events.find(e=>!e.done && ['heel','front'].includes(e.kind) && Math.abs(t-e.t)<=win);
    if (e) { e.guard=t; g.pending=e; }
    else sound('playWhoosh',.06,.1);
    return;
  }
  const volley=kind==='volley';
  if (t<g.lock || (volley && g.echoes!==3)) return;
  const e=events.find(e=>e.kind==='open' && Math.abs(t-e.t)<=win);
  if (e?.done) return;
  if (e) strike(e,volley,t);
  else {
    g.fire=t;
    g.badThrows++;
    g.lock=t+spacing(t)*.5;
    dropChain();
    sound('playWhoosh',.09,.19);
    burst('shield','dust',7);
  }
}

// Plan jumps ahead of the contact. A short arc clears the first stone
// when a counter-wave needs planted feet. Long arcs cover staggered pairs.
function pilot(t) {
  for (const e of events) {
    if (e.done || e.t<t-.04 || e.t>t+.3) continue;
    const dt=e.t-t;
    if (e.kind==='block' && dt<=.155 && !e.launched) {
      e.launched=true;
      const brace=events.some(a=>['heel','front'].includes(a.kind) && a.t>e.t && a.t<e.t+.59);
      if (!height(t)) vault(t,!brace);
    }
    if (e.kind==='open' && dt<=.26 && dt>.2 && g.anchor===1 && !height(t)) {
      const conflict=events.some(a=>a.kind!=='open' && a.t>=t-.05 && a.t<t+.75);
      if (!conflict) vault(t);
    }
    if (dt>0) continue;
    if (e.kind==='open') {
      const spend=g.echoes===3 && ((g.landed>=4 && !g.volleys) || e.t===finale);
      action(spend?'volley':'throw',t);
    } else if (e.kind!=='block' && e.guard==null) action('guard',t);
  }
}
function step(t) {
  if (ending) return;
  if (sdk.autoPlay) { assisted=true; pilot(t); }
  for (const e of events) {
    if (e.done || e.t>t) continue;
    if (e.kind==='open') {
      if (t>e.t+win) { e.done=true; g.passed++; dropChain(); }
      continue;
    }
    if (!e.struck) {
      e.struck=true;
      g.impact=t;
      g.shake=e.kind==='heel'?11:6;
      sound('playDrum',e.kind==='heel'?58:78,e.kind==='heel'?.23:.14);
      burst('ground',e.kind==='block'?'dust':'red',23);
    }
    if (e.kind==='block') {
      e.done=true;
      if (height(e.t)>.23) { g.clears++; reward(50); burst('feet','gold',12); }
      else wound(t);
    } else if (e.guard!=null) {
      e.done=true;
      g.pending=null;
      catchBlow(e,t);
    } else if (t>e.t+win) {
      e.done=true;
      wound(t);
    }
    if (ending) return;
  }
  g.fx=g.fx.filter(f=>{
    if (f.t>t) return true;
    if (f.impact) {
      g.impact=t;
      g.shake=f.broken || f.volley ? 14:6;
      if (f.broken) g.broken=t;
      burst('jaw','gold',f.broken?58:24,1.3);
      if (f.broken) burst('jaw','rock',24,1.8);
    }
    sound(f.name,...f.args);
    return false;
  });
  g.shots=g.shots.filter(s=>t-s.t<.58);
  if (g.specials.length) g.specials=g.specials.filter(s=>t-s.t<.55);
}
function advance(t) {
  // Substep AI and collisions even on slow devices. Animation hitstop never
  // delays the clock or changes the acceptance window.
  while (!ending && t-g.clock>1/120) step(g.clock+=1/120);
  if (!ending) step(t);
  g.clock=t;
  g.phase=sdk.getIntensityPhase().tier;
  g.cut=sdk.getCurrentSection().id;
  g.h=height(t);
}
function setText(el,value) { if (el.textContent!==value) el.textContent=value; }
function hud(t) {
  setText($('score'),String(sdk.score).padStart(7,'0'));
  setText($('risk'),'×'+sdk.riskMultiplier);
  setText($('combo'),sdk.combo+' combo');
  const age=t-(g.specials.at(-1)?.t??-1);
  const flash=Math.max(0,1-age/.28);
  $('risk').style.color=flash?'#fff1c4':'';
  $('risk').style.transform=flash?'scale('+(1+.22*flash**2)+')':'';
  setText($('act'),labels[g.phase-1]);
  const canThrow=t>=g.lock && events.some(e=>!e.done && e.kind==='open' && Math.abs(e.t-t)<=win);
  for (const pad of pads) {
    const kind=pad.dataset.action;
    pad.classList.toggle('charged',kind==='volley' && g.echoes===3);
    const lit=kind==='volley' ? g.echoes===3 && canThrow : kind==='throw' ? canThrow : events.some(e=>
      !e.done && e.t-t<(e.kind==='block'?.32:win) && e.t>=t-win &&
      kind===({block:'jump',heel:'guard',front:'guard'})[e.kind]);
    pad.classList.toggle('lit',Boolean(lit));
  }
  $('pad').hidden=t>finale+win || sdk.state!=='playing';
}
function show(mode) {
  const home=mode==='ready', play=mode==='playing', pause=mode==='paused';
  $('home').hidden=$('help').parentElement.hidden=!home;
  $('result').hidden=!ending;
  $('status').hidden=$('pad').hidden=!play;
  $('pause').hidden=!play&&!pause;
  $('restart').hidden=home;
  $('shade').hidden=!pause;
  $('quit').hidden=!pause;
  $('heading').textContent=pause?'Siege paused':'How to play';
  $('dismiss').textContent=pause?'Resume':'Back';
}
function finish() {
  if (ending) return;
  ending=true;
  const fallen=sdk.health<=0;
  const fate=fallen?'The pass fell':g.killed?'Titan slain':'The line held';
  const total=events.length+g.badThrows;
  const grade=sdk.computeGrade(100*sdk.hits/total,!fallen);
  const result=assisted ? {best:sdk.getBestRecord()} : sdk.saveRunRecord({
    grade,fate,linkedBreaks:g.links,perfectCatches:g.catches,volleys:g.volleys,clearances:g.clears
  });
  $('rank').textContent=scale.id+'  /  '+(assisted?'Exhibition':result.isNewBest?'New best':'Siege report');
  $('fate').textContent=fate;
  const metrics={'Score':fmt(sdk.score),'Personal best':result.best?fmt(result.best.score):'—',
    'Grade':grade,'Peak multiplier':'×'+sdk.peakMultiplier,'Max combo':sdk.maxCombo,
    'Linked breaks':g.links,'Perfect catches':g.catches,'Volleys':g.volleys};
  $('summary').replaceChildren(...Object.entries(metrics).map(([label,value])=>{
    const cell=document.createElement('div'),number=document.createElement('b');
    number.textContent=value;
    cell.append(label,number);
    return cell;
  }));
  show(sdk.state);
}
function choose(tier) {
  sdk.setDifficulty(tier);
  for (const b of tiers) b.setAttribute('aria-pressed',b.dataset.tier===sdk.difficulty);
  const best=sdk.getBestRecord();
  $('best').textContent='Best  '+(best?fmt(best.score):'—');
}
function title() {
  sdk.pause();
  sdk.state='ready';
  sdk.songTime=0;
  sdk.health=100;
  choose(sdk.difficulty);
  reset();
  show('ready');
}
function togglePause() {
  if (sdk.state==='playing') sdk.pause();
  else if (sdk.state==='paused') sdk.resume();
}
function setAutoPlay(v) {
  sdk.autoPlay=Boolean(v);
  if (v && sdk.state!=='ready') assisted=true;
  $('auto').setAttribute('aria-pressed',sdk.autoPlay);
}
function release(code) {
  const kind=held.get(code);
  held.delete(code);
  if (kind==='jump' && g.jump && ![...held.values()].includes(kind)) {
    g.jump.release=Math.max(g.jump.start,Math.min(g.jump.release,inputTime()));
  }
}
function inputTime() {
  if (sdk.state!=='playing') return sdk.songTime;
  return sdk.useSyntheticClock ? performance.now()/1000-sdk.fallbackStart : sdk.audioCtx.currentTime-sdk.startCtxTime;
}
function press(code,kind) {
  if (!kind || sdk.state!=='playing' || sdk.autoPlay || held.has(code)) return;
  const already=[...held.values()].includes(kind);
  held.set(code,kind);
  if (already) return;
  advance(Math.max(inputTime(),g.clock));
  action(kind,g.clock);
}
const keymap={KeyA:'guard',KeyS:'guard',ArrowLeft:'guard',ArrowDown:'guard',
  KeyW:'jump',ArrowUp:'jump',Space:'jump',KeyD:'throw',ArrowRight:'throw',KeyE:'volley',ShiftLeft:'volley',ShiftRight:'volley'};
window.addEventListener('keydown',e=>{
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  const code=e.code;
  if (keymap[code]) e.preventDefault();
  if (code==='KeyR') return void sdk.restart();
  if (!$('shade').hidden) {
    if (['Escape','KeyP','Space'].includes(code)) $('dismiss').click();
    return;
  }
  if (code==='Escape'||code==='KeyP') togglePause();
  else if (code==='Space' && (sdk.state==='ready'||ending)) sdk.restart();
  else press(code,keymap[code]);
});
window.addEventListener('keyup',e=>release(e.code));
window.addEventListener('blur',()=>{ for (const code of held.keys()) release(code); });
for (const b of [...pads,$('world')]) {
  b.addEventListener('pointerdown',e=>{
    if (e.button!==0) return;
    b.setPointerCapture(e.pointerId);
    press(e.pointerId,b.dataset.action||'throw');
  });
  b.addEventListener('lostpointercapture',e=>release(e.pointerId));
}
for (const b of tiers) b.onclick=()=>choose(b.dataset.tier);
$('auto').onclick=()=>setAutoPlay(!sdk.autoPlay);
$('pause').onclick=togglePause;
$('menu').onclick=$('quit').onclick=title;
$('help').onclick=()=>{ $('shade').hidden=false; $('dismiss').focus(); };
$('dismiss').onclick=()=>{ if (sdk.state==='paused') sdk.resume(); else $('shade').hidden=true; };
$('again').onclick=$('restart').onclick=$('ba-start-btn').onclick=()=>sdk.restart();
$('ba-start-btn').disabled=false;

sdk.on('beat',b=>{
  g.bar=b.bar;
  g.pulse=b.beatInBar===0?1:.45+.4*b.strength;
  if (b.t<finale) burst('shield','gold',b.beatInBar===0?6:2,.34);
  else if (g.killed) burst('jaw','rock',14,2);
});
sdk.on('drop',d=>{ g.drop=d.t; burst('sky','gold',55,1.8); });
sdk.on('start',t=>{
  if (t===0) reset();
  show('playing');
});
sdk.on('pause',()=>{ for (const code of held.keys()) release(code); show('paused'); });
sdk.on('seek',t=>{
  reset();
  sdk.score=sdk.hits=sdk.misses=sdk.combo=sdk.maxCombo=0;
  sdk.health=100;
  sdk.riskMultiplier=sdk.peakMultiplier=1;
  assisted=true;
  // Rebuild exhibition armor and echoes without replaying the sound effects.
  silent=true;
  if (sdk.autoPlay) advance(t);
  else { for (const e of events) e.done=e.t<t; g.clock=t; advance(t); }
  silent=false;
  g.bar=beats.findLast(b=>b.t<=t)?.bar||0;
  g.drop=analysis.drops.findLast(d=>d.t<=t)?.t;
  show(sdk.state);
});
api.setAutoPlay=setAutoPlay;
api.getState=()=>({...state(),difficulty:sdk.difficulty,phase:g.phase,echoes:g.echoes,teeth:g.teeth,
  linkedBreaks:g.links,volleys:g.volleys,clears:g.clears,peakMultiplier:sdk.peakMultiplier,
  multiplier:sdk.riskMultiplier,killed:g.killed,assisted});
const start=sdk.start.bind(sdk);
api.start=async(t=0)=>{ await start(0); if (t) sdk.seek(t); };
setAutoPlay(sdk.autoPlay);
title();
// The foreground pass shares the world's 1600 × 900 stage. All motion is
// sampled from song time, including the scars left by earlier attacks.
function createSiegePass(screen) {
  const c=screen.getContext('2d');
  const {sin,cos,PI}=Math;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const gold='#ffbb56', chalk='#fff2c4', coal='#100e12', red='#fc343f';
  const hero=352, floor=700;
  function path(p) {
    c.beginPath(); c.moveTo(p[0],p[1]);
    for (let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
  }
  function fill(color,...p) {
    path(p); c.closePath(); c.fillStyle=color; c.fill();
  }
  function line(color,width,...p) {
    path(p); c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  function halo(x,y,r,color) {
    const light=c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color); light.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=light; c.fillRect(x-r,y-r,2*r,2*r);
  }

  function blockFlight(e,t) {
    // The first block hangs motionless until the sub accent at the bridge.
    const lead=e.t===beat(35)?e.t-bridge:e.lead;
    return clamp(1-(e.t-t)/lead);
  }

  // Keep the solar cuts behind the heel and the basalt block. The masks
  // use the same rise, release and travel curves as the world silhouettes.
  function protectHazards(t) {
    for (const e of events) {
      const dt=e.t-t;
      if (dt>e.lead || dt<-.29 || (e.kind!=='heel' && e.kind!=='block')) continue;
      const p=clamp(1-dt/e.lead);
      if (e.kind==='heel') {
        const x=hero+20+645*(1-ease(p*1.45));
        const y=floor-487*ease(p*2.15)*(1-ease((p-.79)/.21))-115*ease(-dt/.27);
        path([x-115,y-420,x-86,y-158,x-90,y-137,x-112,y-110,x-109,y-99,
          x-141,y-77,x-157,y-21,x-140,y+2,x+144,y+2,x+137,y-49,x+121,y-59,
          x+133,y-76,x+111,y-190,x+98,y-189,x+65,y-489]);
      } else {
        const f=blockFlight(e,t);
        const x=hero+(1-f)*839, y=floor-38-385*(1-ease(f/.68))-Math.abs(sin(p*27))*7;
        c.beginPath(); c.arc(x,y,51,0,2*PI);
      }
      c.closePath(); c.rect(-800,-600,3200,2100); c.clip('evenodd');
    }
  }

  // The four cuts stay in the solar disk after the hand withdraws.
  function rake(t,alpha) {
    const cut=ease((t-furrowStart+.42)/.64);
    c.save();
    c.globalAlpha=alpha;
    c.globalCompositeOperation='multiply';
    halo(770,375,498,'#ff552b');
    c.globalCompositeOperation='darken';
    protectHazards(t);
    c.translate(805+9*sin(g.deathTime*.15),445);
    c.beginPath(); c.arc(0,0,311,0,2*PI); c.clip();
    c.rotate(.58);
    for (let i=0;i<4;i++) {
      c.save();
      c.translate(-162+i*78,-334);
      const l=(590+sin(i*1.8)*96)*cut;
      c.scale([.82,1.17,1,.66][i],l/620);
      fill('#502027',-8,-30,23,12,12,161,21,124,12,290,18,272,3,436,
        6,420,-20,620,-18,458,-26,486,-15,275,-26,312,-10,78);
      fill('#28181c',-7,-10,11,0,-3,245,5,231,-15,515,-10,235,-17,247);
      fill('#ae3829',24,65,33,16,15,353,13,301);
      for (let j=0;j<9;j++) {
        const x=22+sin(4*i+j*3)*12, y=40+j*56+sin(i+j*7)*27;
        fill('#642629',x,y,x+4+j%3,y-13,x+3,y+11);
      }
      c.restore();
    }
    c.restore();
  }

  // Leave a broken lip below the playable floor. Its warm, low embers
  // sit below the clean crimson leading edge of a live attack.
  function trench(t,alpha,edge,pulse) {
    c.save();
    c.globalAlpha=alpha;
    c.translate(0,floor);
    path([edge,-250,1650,-250,1650,270,edge+250,270,edge,10]); c.clip();
    c.save(); c.scale(1,.42);
    c.globalAlpha*=ease((620-edge)/165);
    halo(826,36,230,'#f44c1b45');
    c.restore();
    const seam=[414,3,525,8,571,0,685,14,723,9,806,25,932,8,975,14,
      1072,2,1150,7,1363,-12,1470,-15,1628,-29];
    line('#61201c',14,...seam);
    line('#d74c23',4+pulse*2,...seam);
    line('#ffaf55',1.6,...seam);
    for (let i=0;i<seam.length-2;i+=2) {
      const x=seam[i], y=seam[i+1], w=seam[i+2]-x, end=seam[i+3];
      const d=16+10*sin(i*7)+.13*w;
      fill('#0c0b0e',x,y+2,x+w*.64,end+5,x+w,end+7,x+w*.7,end+d,x-12,y+d);
      fill('#391b1a',x,y+1,x+w*.64,end+5,x+w*.28,y+d*.37);
      fill('#191417',x+5,y-4,x+w*.27,y-d*.61,x+w*.82,end-9,x+w,end-3);
      line('#85462d',1.4,x+5,y-4,x+w*.27,y-d*.61,x+w*.82,end-9);
      if (i%6!==0) line('#ab4326',1.8,x,y+1,x-w*.29,y+d*.57,x-w*.14,y+d*.76,x-w*.58,y+d*1.7);
      const f=(t*.67+i*.618)%1;
      c.globalAlpha=alpha*(1-f);
      fill('#ff9f47',x,y-18-f*81,x+4,y-17-f*81,x+9,y-28-f*81);
      c.globalAlpha=alpha;
    }
    c.restore();
  }

  // A foreshortened gauntlet rakes down from the shoulder. Four separate
  // knuckles meet the ledge, with the thumb folded across their top edge.
  function gauntlet(x,y,tilt,heat) {
    c.save(); c.translate(x,y); c.rotate(tilt);
    fill('#110f13',-152,-66,-106,-179,40,-230,154,-163,235,-78,462,-61,665,-121,595,-30,166,-6,-96,-4);
    fill('#2b2223',52,-217,154,-163,235,-78,177,-94,104,-91);
    fill('#211b1e',151,-93,240,-71,451,-58,597,-99,446,-35,204,-24);
    line('#997048',2,-153,-66,-106,-179,40,-230,154,-163,235,-78,462,-61,665,-121);
    line('#654931',2,160,-120,210,-70,326,-54,429,-47);
    line('#583f30',1.6,177,-45,359,-34,486,-51);
    for (let i=3;i>=0;i--) {
      const a=i*78-177, b=-[0,11,6,18][i];
      c.save(); c.translate(a,b); c.transform(1,0,-.12,1,0,0);
      fill('#0a090c',-3,-43,6,-140,36,-173,85,-145,91,-41,65,2,21,0);
      fill('#34292a',-3,-49,6,-140,36,-173,75,-149,52,-136,23,-64);
      fill('#1e1b20',23,-64,52,-136,75,-149,80,-73,48,-42);
      fill('#4d2424',10,-45,48,-37,79,-66,69,-25,52,-7,22,-10);
      fill(coal,10,-45,48,-37,79,-66,63,-35,44,-21);
      line('#ce8550',2,-3,-49,6,-140,36,-173,75,-149);
      line('#92503b',1.6,13,-115,41,-93,70,-101);
      c.globalAlpha=.32+.68*heat;
      line('#fc5739',3,1,-47,23,-55,47,-36,78,-64);
      line(red,4,15,-18,21,-4,62,-4,74,-26);
      c.globalAlpha=heat;
      halo(40,-5,76,'#f7241980');
      c.restore();
    }
    fill('#181419',-131,-153,-89,-214,12,-242,123,-209,87,-179,-22,-183,-72,-142);
    fill('#3a2b2a',-131,-153,-89,-214,12,-242,73,-224,-61,-197);
    line('#f0a754',2,-131,-153,-89,-214,12,-242,123,-209);
    line('#ea7542',2,-71,-143,-23,-182,21,-183);
    c.restore();
  }

  function crest(e,t) {
    const p=clamp(1-(e.t-t)/e.lead);
    const x=hero+32+(1-p)*(e.extra?375:455);
    const fade=ease((t-e.t+e.lead)/.12)*(1-ease((t-e.t)/.21));
    c.save(); c.globalAlpha=fade;
    c.translate(x,floor); c.scale(1,(.7+.3*p)*(1-.85*ease((t-e.t)/.19)));
    halo(37,-68,170,'#e01423a8');
    for (let i=4;i>=0;i--) {
      const a=i*51, h=195-i*32+9*sin(t*17+i);
      fill('#770e1d',a,0,a+6,-h*.54,a+46,-h,a+39,-h*.35,a+96,-7,a+134,5);
      fill('#210f16',a+13,0,a+22,-h*.48,a+41,-h*.77,a+42,-h*.31,a+89,2);
      fill('#fe2232',a-3,2,a+4,-h*.51,a+46,-h,a+20,-h*.49);
      line(i?'#ff4e44':'#ffcab0',i?2:4,a-2,0,a+6,-h*.52,a+46,-h);
      const f=(t*3+i*.37)%1;
      fill('#e7292e',a+44,-h-14*f,a+54,-h-33*f,a+51,-h-9*f);
    }
    c.restore();
  }

  function furrow(t,pulse) {
    const enter=ease((t-furrowStart+.6)/.52);
    const alpha=enter*(1-ease((t-sdk.duration*.48)/.85));
    if (!alpha) return;
    rake(t,alpha);
    const waves=g.ploughs.filter(e=>t>=e.t-e.lead && t<e.t+.21);
    const active=waves.at(-1);
    const pull=active?clamp(1-(active.t-t)/active.lead):0;
    const land=ease((t-furrowStart+.51)/.51);
    const withdraw=ease((t-bridge+.96)/.95);
    const drag=ease(pull*2.6)*(1-ease((pull-.43)/.57));
    const x=813+990*(1-enter)-96*drag+1050*withdraw;
    const y=floor-385*(1-land)-94*withdraw+5*pulse;
    const edge=415+423*(1-clamp((t-furrowStart)/(beat(20)-furrowStart)));
    trench(t,alpha*land,edge,pulse);
    const strike=1-ease((t-furrowStart)/.42);
    if (withdraw<1) gauntlet(x,y,.32*(1-land)+.035*drag,Math.max(strike,drag));
    for (const e of waves) crest(e,t);
  }

  function skid(e,t) {
    const dt=e.t-t;
    if (dt<=0 || dt>e.lead) return;
    const x=hero+(1-blockFlight(e,t))*839;
    const run=x-hero-37;
    if (run<=0) return;
    c.save(); c.translate(x,floor);
    c.globalAlpha=ease((e.lead-dt)/.13)*ease(run/70);
    fill('#ee2734',-run,0,3,-6,44,1,3,4);
    // Left-facing flints shrink toward the vault point. The heel keeps
    // its existing downward chevrons and never gets this horizontal cue.
    for (let d=58+(t*124)%64;d<run;d+=64) {
      const k=(1-.55*d/run)*ease((run-d)/36)*ease((d-58)/25);
      c.save(); c.translate(-d,-14); c.scale(k,k);
      fill(coal,-28,0,14,-19,8,-2,20,9,-4,10);
      fill('#ff3945',-28,0,14,-19,1,-2,20,9,-3,6);
      fill('#ffc2a1',-28,0,5,-12,-6,-2);
      c.restore();
    }
    c.restore();
  }

  function shaft(x,y,angle,length=153) {
    c.save(); c.translate(x,y); c.rotate(angle);
    line(coal,6,-length,0,-4,0);
    line(gold,3,-length,0,-6,0);
    line(chalk,1.3,-length,-1,-7,-1);
    fill(chalk,-27,-6,4,0,-27,6,-20,0);
    fill('#ef9127',-27,6,4,0,-20,0);
    for (let i=0;i<3;i++) line(gold,2,-32-5*i,-4,-36-5*i,4);
    c.restore();
  }
  function bridgeShafts(x,y,age) {
    const path=[];
    for (let i=0;i<=10;i++) {
      const k=sin(i*PI/10);
      path.push(x+k*(12*sin(i*8+age*46)+7*sin(i*4-age*31)),y-52+i*10.4);
    }
    line('#ffad2e66',11,...path); line(chalk,3.5,...path);
    for (const j of [-1,1]) {
      halo(x,y+j*52,38,'#ffae2abd');
      fill(chalk,x-16,y+j*52,x,y+j*52-5,x+16,y+j*52,x,y+j*52+5);
    }
  }
  function special(s,t,tx,ty) {
    const age=t-s.t;
    if (age<0) return;
    c.save();
    c.globalAlpha=1-ease((age-.23)/.29);
    if (s.linked) shaft(tx-11,ty-35*s.jaw,s.jaw*.158);
    for (let i=0;i<(s.volley?3:1);i++) {
      const local=age-i*.045;
      const x=s.volley?hero-67-i*49:hero+40;
      const y=s.volley?floor-33:floor-89-s.h*151;
      const j=s.volley?1-i:s.jaw;
      const targetX=tx-11, targetY=ty+j*35;
      if (s.volley && local<.23) {
        c.save(); c.translate(x,y); c.rotate(-.14);
        c.globalAlpha*=1-ease(local/.23);
        halo(0,0,59,'#ffae2787');
        c.beginPath(); c.ellipse(0,0,19,30,0,0,2*PI);
        c.strokeStyle=gold; c.lineWidth=3; c.stroke();
        line(chalk,2,-10,7,0,-14,10,7,0,1,-10,7);
        c.restore();
      }
      const p=clamp(local/.12);
      const apex=s.volley?130+65*i:22;
      const startX=s.volley?x+12:x, startY=s.volley?floor-116:y;
      const dx=targetX-startX, dy=targetY-startY;
      const arc=f=>startY+dy*f-4*apex*f*(1-f);
      const px=startX+dx*p, py=arc(p);
      // Each standing spear peels out of its own shield. Hold the fan
      // briefly in the air as a tapering wake after the points land.
      const trail=[];
      const tail=clamp((local-.085)/.24);
      for (let n=0;n<=16;n++) {
        const f=tail+(p-tail)*n/16;
        trail.push(startX+dx*f,arc(f));
      }
      line('#ffab3259',8,...trail); line(chalk,2,...trail);
      const angle=Math.atan2(dy-4*apex*(1-2*p),dx);
      const rest=s.volley?.13*i:-j*.158;
      const tilt=angle+(rest-angle)*ease((local-.097)/.05);
      const launch=s.volley?ease(local/.035):1;
      halo(px,py,56,'#ffb72cba');
      shaft(px,py,-1.15+(tilt+1.15)*launch,124+29*launch);
    }
    if (s.linked && age>=.12) bridgeShafts(tx-114,ty,age);
    c.restore();

    // The underlying gauge has already switched to the awarded value.
    // Cast the spent metal down, or temper each newly earned barb in gold.
    c.save(); c.translate(hero-109,floor+64);
    const f=clamp(age/.4);
    c.globalAlpha=1-ease(f);
    if (s.volley) {
      for (let i=1;i<s.before;i++) {
        const x=i*21-29*f, y=9+55*f*f-13*f*sin(i*4);
        fill(gold,x,y,x+10,y+6+7*f,x+3,y+4+10*f);
      }
    }
    const start=s.volley?0:s.before===s.after?0:s.before;
    for (let i=start;i<s.after;i++) {
      const x=i*21;
      halo(x+6,3,24,'#ffb33988');
      fill(chalk,x,0,x+19,0,x+6,8,x+2,8,x+5,4,x-2,4);
      if (s.linked) fill(gold,x+10,-2,x+17+4*f,-5-16*f,x+14,-2);
    }
    c.restore();
  }

  return function paint(t,audio) {
    const w=innerWidth,h=innerHeight,portrait=w<=h;
    const u=portrait?Math.min(w/1410,h/1040):Math.min(w/1550,h/855);
    const time=g.deathTime, pulse=audio.beatPulse*g.pulse;
    const shake=g.shake*clamp(1-(t-g.impact)/.36)**2;
    const pose=t-g.impact<.05 && sdk.state==='playing'?g.impact:t;
    c.save();
    c.translate(w*.5-(portrait?801:800)*u,h*(portrait?.47:.5)-(portrait?420:450)*u);
    c.scale(u,u);
    c.translate(.89*shake*sin(time*99),shake*(.27*cos(time*103)+.52*sin(time*80))+pulse*(1+2*audio.sub));
    furrow(pose,pulse);
    for (const e of events) if (e.kind==='block') skid(e,pose);
    if (g.specials.length) {
      const turn=ease((pose-analysis.sections[3].start)/1.1);
      const tx=1148-38*turn+9*clamp(1-(pose-g.impact)/.34);
      const ty=514+5*sin(time*1.55)+audio.beatPulse*3;
      for (const s of g.specials) special(s,t,tx,ty-13*(1-ease((pose-s.opening-win)/.21)));
    }
    c.restore();
  };
}

const paintSiege=createSiegePass($('world'));
window.addEventListener('resize',()=>{ g.painted=null; });
let previous=performance.now();
function frame(now) {
  const dt=Math.min(.1,(now-previous)/1000);
  previous=now;
  const audio=sdk.tick(dt);
  const t=sdk.songTime;
  if (sdk.state==='playing') { advance(t); hud(t); }
  if (sdk.state==='finished') finish();
  // world.paint caches the paused frame. Composite the ink only once too.
  if (sdk.state!=='paused' || g.painted!==t) {
    world.paint(g,sdk,audio,dt,now/1000);
    if (sdk.state==='playing' || sdk.state==='paused') paintSiege(t,audio);
    g.painted=t;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
