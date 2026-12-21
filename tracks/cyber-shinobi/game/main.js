import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';

const $ = id => document.getElementById(id);
const read = async path => {
  const response = await fetch('../' + path + '.json');
  if (!response.ok) throw Error(path + ' unavailable');
  return response.json();
};
const [manifest, analysis, blueprint] = await Promise.all([
  read('manifest'), read('analysis'), read('design/blueprint').catch(() => null)
]);
const sdk = new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest });
const { beats, drops, sections, meta } = analysis;
const { canvas: black, ink, hazard: red, player: cyan, muted, surface } = blueprint?.palette || manifest.palette;
const apiReady = sdk.init();
// A delayed animation frame can cover several contacts. Resolve them all,
// but play only the current contact's Foley when returning from another tab.
const fx = Object.fromEntries(['playDrum','playSlash','playWhoosh','playChime','playDamage'].map(name =>
  [name,(...args)=>{ if (!run?.catchingUp) sdk.fx[name](...args); }]));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - Math.pow(1 - clamp(t), 3);
const smooth = t => { const u=clamp(t); return u*u*(3-2*u); };
const fmt = n => Math.round(n).toLocaleString('en-US');
const point = (x, y) => ({ x, y });
const along = (a, b, t) => point(mix(a.x,b.x,t), mix(a.y,b.y,t));
const atX = (line, x) => along(line.a, line.b, (x-line.a.x)/(line.b.x-line.a.x));
const indexAt = time => {
  let lo = 0, hi = beats.length-1;
  while (lo+1 < hi) {
    const mid = (lo+hi) >> 1;
    if (beats[mid].t <= time) lo = mid;
    else hi = mid;
  }
  return lo + (time-beats[lo].t)/(beats[hi].t-beats[lo].t);
};
const nearest = time => clamp(Math.round(indexAt(time)),0,beats.length-1);
const verse = sections.find(s => s.label === 'verse').start;
const build = sections.find(s => s.label === 'build').start;
const summit = sections.at(-1).start;
const breaks = sections.filter(s=>s.label==='drop').map(({start,end})=>({
  n:nearest(start), end:indexAt(end)
}));
const finale = beats.findLastIndex(b => b.beatInBar === 0);
const phaseNames = ['Opening', 'Ascent', 'Overdrive', 'Summit'];
const tierAt = t => 1 + [.22,.48,.78].filter(p => t >= meta.duration * p).length;

// Four characters correspond to the actual downbeat and its three successors.
// d dive, m pair, w swarm, g glass, b sealed bridge, l laser, p spanning pulse,
// j summit jaw, x return stroke. Dots are breathing space.
function compose() {
  const notes = [];
  const hard = sdk.difficulty !== 'standard', fast = sdk.difficulty === 'overclock';
  const downbeats = beats.map((b,i) => ({...b,i})).filter(b => b.beatInBar === 0);
  for (const {i,bar,t} of downbeats) {
    const tier = tierAt(t), firstDrop = nearest(drops[0].t), secondDrop = nearest(drops[1].t);
    let phrase;
    if (i === finale) phrase = 'w...';
    else if (i >= nearest(summit)) phrase = ['jmd.','mbjx','wj.p','dbjx','j.md','mgjx','wjp.','dbjx','jm.p'][bar-40];
    else if (tier === 4) phrase = 'wbpx';
    else if (i >= secondDrop) phrase = ['dbpx','w..l','mgx.','wbpx','w.ld','dbpx','w.p.'][(i-secondDrop)/4];
    else if (i >= nearest(build)) phrase = ['dgx.','ml..','dbpx','m..l','dgx.','w.p.','mbx.','l.d.'][(i-nearest(build))/4];
    else if (i >= nearest(verse)) phrase = ['dgx.','l...','dbx.','m.l.','dgx.','p...','mbx.','l.d.'][(i-nearest(verse))/4];
    else if (tier >= 2) phrase = ['l.d.','d.l.','m...','p.d.','l.m.'][(i-47)/4];
    else if (i >= firstDrop) phrase = i === firstDrop ? 'm.d.' : 'd.d.';
    else phrase = bar < 5 ? 'd...' : 'd.d.';
    const cells = [...phrase];
    if (hard && i < finale) {
      const free = [2,3,1].find(j => cells[j] === '.' && cells[j+1] !== 'x');
      if (free) cells[free] = 'd';
      if (fast) {
        const slot = [1,3,2].find(j => cells[j] === '.');
        if (slot) cells[slot] = tier === 1 ? 'd' : 'l';
      }
    }
    cells.forEach((kind,j) => {
      if (kind === '.') return;
      const n = i+j;
      const type = 'dmwx'.includes(kind) ? 'cut' : 'gb'.includes(kind) ? 'slam' : 'guard';
      notes.push({ n, t:beats[n].t, kind, type, tier:tierAt(beats[n].t),
        lead:fast ? 1 : 2, count:kind==='w' ? 5 : kind==='m' ? 2 : type==='cut' ? 1 : 0,
        sealed:'bpj'.includes(kind), jaw:kind==='j', done:false, lock:null, cleared:false });
    });
  }
  return notes;
}

const rest = 442;
let run, chart = [], win, speed, bNow = 0, audio = {}, view = 'title';
function reset(t = 0, practice = false) {
  const scale = sdk.getDifficultyScale();
  speed = scale.speedMult;
  win = .14 * scale.windowScale;
  chart = compose();
  bNow = indexAt(t);
  for (const e of chart) if (e.t < t - win) e.done = true;
  run = {
    side:0, cut:null, escorts:[], focus:0, lastFocus:-9, lastMove:-9, stance:null,
    chrono:-10, recoil:-10, safe:-10, jaws:[-10,-10], flash:[], debris:[], sunCut:null,
    assisted:sdk.autoPlay, practice, strikes:0, crosses:0, xKills:0, longest:0, powers:0,
    guards:0, slams:0, perfect:0, cleared:0, end:false, stop:-10
  };
  sdk.setRiskMultiplier(1);
  sdk.dropPulse = sdk.beatPulse = 0;
}
const hot = b => b < run.chrono+4;
const onBeat = (e,t) => Math.abs(e.t-t) <= win;
const action = e => e.type === 'cut' ? (run.side ? 'left' : 'right') : e.type;
function feet(b) {
  const s = run.stance;
  if (!s) return point(run.side, rest);
  const settle = s.low ? ease((b-s.until)/.7) : ease((b-s.at)/.92);
  return point(run.side, mix(s.y, rest, settle));
}
function scar(b) {
  const c = run.cut;
  if (!c || b-c.at >= 4) return null;
  const age = Math.max(0,b-c.at);
  const dy = (rest-c.b.y)*ease(age/.92) + age*19;
  return { a:point(c.a.x,c.a.y+dy), b:point(c.b.x,c.b.y+dy) };
}
function blade(b,side = run.side) {
  const a = feet(b), target = 1-side;
  return {a:point(side,a.y), b:point(target,rest-144-(run.jaws[target]>b ? 72 : 0))};
}
function crossing(l,r) {
  const d0 = atX(l,0).y-atX(r,0).y, d1 = atX(l,1).y-atX(r,1).y;
  if (d0*d1 >= 0) return null;
  return atX(l,d0/(d0-d1));
}
function active(b) { return chart.filter(e => !e.done && !e.cleared && b >= e.n-e.lead); }
function expectedSide(e) {
  if (e.lock !== null) return e.lock;
  let side = run.side;
  for (const prev of chart) {
    if (prev.n >= e.n) break;
    if (!prev.done && prev.type === 'cut' && !prev.cleared) side = 1-side;
  }
  return side;
}
// Positions are normalized across the shaft. The tip settles at the runner's
// edge, with the remaining sentinels spaced along the actual cutting segment.
function drones(e,b) {
  if (e.cleared || !e.count) return [];
  const side = expectedSide(e), l = blade(b,side);
  const distance = clamp((e.n-b)/e.lead);
  return Array.from({length:e.count},(_,j) => {
    const x = e.count === 1 ? .031 : .036+j*.82/(e.count-1);
    const p = along(l.a,l.b,x+(.76-x*.77)*distance*speed);
    p.y -= 178 * distance**1.75 * speed + (j%2)*distance*76;
    return p;
  });
}
function flash(type,points,color,duration=.24,detail) {
  if (run.catchingUp) return;
  run.flash.push({type,points,color,start:sdk.songTime,duration,detail});
}
// Keep the two cut faces attached to the actual blade, even on narrow screens.
function bisect(p,r,a,b,tilt) {
  flash('split',[p],red,.34,{r,tilt,dx:b.x-a.x,dy:b.y-a.y});
}
function spray(p,color,amount=10,angle=0) {
  if (run.catchingUp) return;
  for (let i=0; i<amount; i++) {
    const a = angle + (i%2 ? Math.PI : 0) + (Math.random()-.5)*1.65;
    const v = 85+Math.random()*310;
    run.debris.push({p,color, vx:Math.cos(a)*v,vy:Math.sin(a)*v, spin:Math.random()*10-5,
      size:amount>5 && i<2 ? 13 : 2+Math.random()*5, at:sdk.songTime, life:.23+Math.random()*.32});
  }
}
function reward(points) { sdk.recordSuccess(points,0); }
function charge(n,delta) {
  if (hot(n) || run.lastFocus === n || Math.abs(delta) > win*.5) return;
  run.lastFocus=n;
  run.perfect++;
  run.focus=Math.min(3,run.focus+1);
  sdk.setRiskMultiplier([1,2,4,4][run.focus]);
  if (run.focus===3) fx.playChime(2,.035);
}
function overdrive(n) {
  if (run.focus < 3 || hot(n)) return;
  run.chrono = n;
  run.powers++;
  run.focus = 0;
  sdk.setRiskMultiplier(8);
  const targets = [];
  for (const e of active(n)) {
    if (!e.count) continue;
    targets.push(...drones(e,n));
    e.cleared = true;
    e.done = true;
    run.cleared++;
  }
  const old = scar(n);
  const threaded=old ? run.escorts.map(x=>atX(old,x)) : [];
  targets.push(...threaded);
  run.escorts = [];
  targets.sort((p,q) => run.side ? q.x-p.x : p.x-q.x);
  const path=[feet(n), ...targets,blade(n).b];
  targets.forEach((p,i)=>{
    reward(100);
    const escort=threaded.includes(p);
    bisect(p,escort ? 13 : droneSize(),path[i],path[i+2],escort ? -.25 : tiltAt(p,n));
  });
  run.longest = Math.max(run.longest,targets.length);
  flash('chrono',path,cyan,.51);
  fx.playDrum(58,.22);
  fx.playSlash(.19);
}
function slash(e,n,b,timed) {
  const l = blade(b), old = scar(b);
  if (timed && breaks.some(d=>d.n===n)) run.sunCut={n,slope:(l.b.y-l.a.y)/(l.b.x-l.a.x)};
  const cross = timed && old && crossing(old,l);
  let kills = 0;
  if (e?.type === 'cut' && !e.cleared) {
    for (const p of drones(e,b)) {
      if (p.x < 0 || p.x > 1 || Math.abs(atX(l,p.x).y-p.y) > 22) continue;
      reward(100);
      kills++;
      bisect(p,droneSize(),l.a,l.b,tiltAt(p,b));
      spray(p,red,5,run.side ? 1.95 : 1.18);
      if (Math.abs(l.a.x-p.x)<.065) run.stop = sdk.songTime+.04;
    }
  }
  if (cross) {
    for (const x of run.escorts) {
      reward(100);
      run.xKills++;
      bisect(atX(old,x),13,old.a,old.b,-.25);
    }
    run.crosses++;
    reward(250);
    flash('cross',[old.a,old.b,cross],cyan,.32);
    const current=run;
    if(!run.catchingUp) setTimeout(() => { if(run===current && sdk.state==='playing') fx.playSlash(.105); },40);
  }
  run.escorts=[];
  run.cut = timed ? {...l,at:b,start:sdk.songTime} : null;
  run.side = l.b.x;
  run.stance = {at:b,y:l.b.y};
  run.strikes++;
  flash('cut',[l.a,l.b],timed ? cyan : muted,cross ? .32 : .2);
  if (!hot(n)) fx.playWhoosh(.10,.12);
  if (kills || cross) fx.playSlash(.14);
  if (kills && !cross) spray(l.b,cyan,5,1.5);
  return kills>0 || !!cross;
}
function slam(e,n) {
  const a=feet(n), old=scar(n);
  const y=old ? atX(old,run.side).y+116 : rest+120;
  run.stance = {at:n,y:Math.min(y,645),low:true,until:n+1.1};
  run.slams++;
  if (old) run.escorts=e.tier>=3 ? [.23,.5,.77] : [.34,.66];
  flash('cut',[a,feet(n)],cyan);
  for (let j=0;j<6;j++) spray(point(j/5,a.y+28),j%2 ? ink : red,5,-1.5);
  reward(125);
  fx.playDrum(76,.21);
  fx.playChime(5,.05);
}
function muzzle(e,b) {
  const side = expectedSide(e);
  return point(1-side, e.sealed ? feet(b).y : 194+(e.n%3)*28);
}
function deflect(e,n) {
  const a = feet(n), gun = muzzle(e,n);
  if (run.stance?.low && run.stance.until>=n-.1) run.stance.until=n+1.1;
  if (e.jaw) run.jaws[gun.x]=n+4;
  run.guards++;
  reward(200);
  flash('guard',[a,gun],cyan,.3);
  spray(gun,red,17,1.1);
  spray(a,cyan,10,1.5);
  fx.playSlash(.09);
  fx.playChime(3,.07);
}
function act(key,t) {
  if (run.end) return;
  const n=nearest(t), delta=t-beats[n].t, timed=Math.abs(delta)<=win;
  if (key==='power') { if (timed) overdrive(n); return; }
  if (run.lastMove>=n) return;
  const move=key==='left'||key==='right';
  if (move && (key==='right')===Boolean(run.side)) return;
  const e=timed && chart.find(v=>v.n===n&&!v.done);
  if (!move && (!e || e.type!==key || (!e.sealed && expectedSide(e)!==run.side))) return;
  if (timed && !hot(n) && sdk.riskMultiplier===8) sdk.setRiskMultiplier(1);
  run.lastMove = timed ? n : Math.ceil(indexAt(t));
  const b=timed ? n : indexAt(t);
  if (e && e.lock===null) e.lock=run.side;
  let hit;
  if (move) hit=slash(e,n,b,timed);
  else {
    if (key==='guard') deflect(e,n);
    else slam(e,n);
    hit=true;
  }
  if (hit) charge(n,delta);
  if (e && e.type===(move?'cut':key) && hit) {
    e.done=true;
    run.cleared++;
  }
}
function damage(e) {
  const p=feet(e.n);
  if (e.type==='guard') flash('guard',[muzzle(e,e.n),p],red);
  spray(p,red,22,1.5);
  sdk.recordMiss(20);
  fx.playDamage(.15);
  run.recoil=sdk.songTime;
  run.safe=e.n+1;
  run.focus=0;
  run.chrono=-10;
  run.cut=run.stance=null;
  run.escorts=[];
  sdk.setRiskMultiplier(1);
  if (sdk.health<=0) finish(false);
}
function advance(t) {
  bNow=indexAt(t);
  if (sdk.autoPlay) run.assisted=true;
  for (const e of chart) {
    if (e.done) continue;
    if (e.n-bNow>e.lead) break;
    if (e.lock===null && bNow>=e.n-.53) e.lock=run.side;
    if (t<e.t) continue;
    run.catchingUp=t-e.t>.25;
    if (!hot(e.n) && sdk.riskMultiplier===8) sdk.setRiskMultiplier(1);
    if (sdk.autoPlay && !e.tried) {
      e.tried=true;
      const key=action(e);
      // Bank for a flock or a dense upcoming bar. The motion is still
      // performed after a Chrono-Cut so the next notch stays reachable.
      if (run.focus===3 && (e.count>=2 || (e.kind!=='x' && !run.escorts.length &&
          e.n-run.lastFocus>=3 && !chart.some(q=>q.n>e.n && q.n<=e.n+3 && q.kind==='w'))))
        act('power',e.t);
      act(key,e.t);
    }
    if (!e.done && t>e.t+win) {
      e.done=true;
      if (e.n>run.safe && (e.sealed || e.lock===run.side)) damage(e);
      if (run.end) break;
    }
  }
  run.catchingUp=false;
  if (!hot(bNow) && sdk.riskMultiplier===8) sdk.setRiskMultiplier(1);
  if (!scar(bNow)) run.escorts=[];
}

// Paint in an 800-unit vertical space. Gameplay x is always wall-relative,
// so a viewport change cannot move a sentinel off its blade.
const field=$('field'), g=field.getContext('2d',{alpha:false});
let width, unit, pixel, shaft, left, right, sky, chronoRail;
const X = x => left+shaft*x;
const put = (x,y,w,h,color) => {g.fillStyle=color;g.fillRect(x,y,w,h);};
function poly(color,...v) {
  g.beginPath();g.moveTo(v[0],v[1]);
  for(let i=2;i<v.length;i+=2) g.lineTo(v[i],v[i+1]);
  g.closePath();g.fillStyle=color;g.fill();
}
function line(color,w,...v) {
  g.beginPath();g.moveTo(v[0],v[1]);
  for(let i=2;i<v.length;i+=2) g.lineTo(v[i],v[i+1]);
  g.strokeStyle=color;g.lineWidth=w;g.stroke();
}
function disc(x,y,r,color) {
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
function glow(x,y,r,color) {
  const fill=g.createRadialGradient(x,y,0,x,y,r);
  fill.addColorStop(0,color);fill.addColorStop(1,color.slice(0,7)+'00');
  put(x-r,y-r,r*2,r*2,fill);
}
function resize() {
  pixel=Math.min(2.5,devicePixelRatio||1);
  unit=innerHeight/800;
  width=innerWidth/unit;
  field.width=Math.round(innerWidth*pixel);
  field.height=Math.round(innerHeight*pixel);
  g.setTransform(pixel*unit,0,0,pixel*unit,0,0);
  sky=g.createLinearGradient(0,0,0,800);
  sky.addColorStop(0,'#10121c');sky.addColorStop(.55,'#393746');sky.addColorStop(1,'#151822');
  chronoRail=g.createLinearGradient(0,0,0,800);
  chronoRail.addColorStop(.09,cyan+'00');chronoRail.addColorStop(.27,cyan);
  chronoRail.addColorStop(.79,cyan);chronoRail.addColorStop(.97,cyan+'00');
  const paper=$('paper'), c=paper.getContext('2d');
  paper.width=innerWidth;paper.height=innerHeight;
  const noise=c.createImageData(innerWidth,innerHeight);
  for(let i=0;i<noise.data.length;i+=4) noise.data[i+3]=Math.random()*106;
  // White flecks are printed once, never re-randomized during play.
  const pixels=new Uint32Array(noise.data.buffer);
  for(let i=0;i<pixels.length;i++) pixels[i]|=0xffffff;
  c.putImageData(noise,0,0);
}
const hash = n => { const f=Math.sin(n*78.233+12.83)*43758.5453; return f-Math.floor(f); };
// Drive the aperture from the song, including practice seeks into a drop.
// Chrono freezes the skyline, but never delays the downbeat.
function aperture(b) {
  const d=breaks.find(d=>b>=d.n && b<d.end);
  if (!d) return {open:0,slope:0};
  const open=ease((b-d.n)/.85)*smooth((d.end-b)/2);
  if(run.sunCut?.n!==d.n) run.sunCut={n:d.n,slope:run.side ? 144 : -144};
  return {open,slope:run.sunCut.slope};
}
function sun(mid,cy,r,tier,{open,slope}) {
  glow(mid,cy,r*2.1,open ? '#ff2e6324' : '#ff2e631c');
  const angle=Math.atan(slope/shaft);
  const fill=g.createLinearGradient(0,-r,0,r);
  fill.addColorStop(0,['#b43350','#cd354f','#df3055','#f43256'][tier-1]);
  fill.addColorStop(1,'#932540');
  for(const sign of open ? [-1,1] : [0]) {
    g.save();g.translate(mid,cy);
    g.rotate(angle);
    g.translate(sign*Math.sign(slope)*r*.27*open,sign*r*.145*open);
    if(sign) {
      g.beginPath();g.rect(-r,0,2*r,sign*r);g.clip();
    }
    g.rotate(-angle);
    disc(0,0,r,fill);g.clip();
    if(open) {
      g.globalAlpha=open;
      put(-r,-r,2*r,2*r,'#ff244a99');
      g.globalAlpha=1;
    }
    for(let i=0;i<14;i++) put(-r,r*(.12+.073*i),r*2,1+i*.6,'#242330');
    for(let i=0;i<4;i++) put(i%2?-r:r*.45,(hash(i+1)-.5)*r*1.6,r*.55,2,'#242330');
    if(sign) {
      g.rotate(angle);
      put(-r,0,2*r,sign*5,'#830e33');
      put(-r,0,2*r,sign*2,sign<0 ? '#ff99a1' : '#ff5871');
    }
    g.restore();
  }
}
function city(b,tier,pulse,split) {
  put(0,0,width,800,sky);
  const mid=width/2, radius=Math.min(shaft*.31,153+split.open*29)+pulse*3;
  const cy=mix(Math.max(222,216+24*Math.sin(b*.038)),width<800 ? 302 : 292,split.open);
  sun(mid,cy,radius,tier,split);
  for(let k=0;k<3;k++) {
    const step=[43,64,87][k];
    const shift = 95*Math.sin(b*.019*(k+1)) + b*.47 + split.open*(112-k*26);
    for(let i=-12;i<=12;i++) {
      const x=mid+i*step+(k===1 ? -30 : 5), h=hash(i+23*k);
      const y=305+k*104+shift-105*h-155*Math.pow(Math.abs(x-mid)/(shaft*.66),1.55);
      if(x+step<left-40 || x>right+40) continue;
      const col=['#30303e','#232633','#191d29'][k];
      const w=(.45+.6*hash(i+9))*step;
      put(x,y,w,1200,col);
      put(x+6,y-14,w*.38,16,col);
      put(x+9,y-54*h,1.6,58*h,col);
      if(h>.72) put(x+8,y-54*h,3,3,red);
      put(x+w-6,y+2,4,340,'#ffffff08');
      for(let j=0;j<7;j++) if(hash(j+i)>.4)
        put(x+5,y+j*17+8,w*.29,2,j===2&&h>.85 ? '#ae344d':'#444453');
    }
  }
  for(let i=0;i<50;i++) {
    const x=left+hash(i+27)*shaft,y=(hash(i)*800+b*(6+i%9))%800;
    put(x,y,1.4,2+i%6,i%5===0 ? '#ff537b9e':'#e1e4fa40');
  }
}
function wall(side,b,tier) {
  const span=left+80;
  g.save();g.translate(X(side),0);g.scale(side ? -1:1,1);
  put(-span,-30,span-12,880,'#11141d');
  for (let i=-2;i<6;i++) {
    const offset=b*36+side*106;
    const y=i*214+offset%214;
    const block=i-Math.floor(offset/214),wide=hash(block+side*14)>.45;
    const x=wide ? -4:-17;
    poly(wide?'#232733':'#1b1e29',-span,y,x-26,y,x,y+26,x,y+183,x-30,y+213,-span,y+213);
    poly('#10131c',-span,y+9,x-104,y+9,x-51,y+60,x-51,y+151,x-105,y+204,-span,y+204);
    poly('#151822',-span,y+18,x-110,y+18,x-83,y+45,x-83,y+170,x-110,y+197,-span,y+197);
    line('#414655',1,x-89,y+1,x-29,y+62,x-29,y+155,x-83,y+210);
    line('#393e4c',2,x-26,y+2,x-2,y+27,x-2,y+181);
    put(x-13,y+58,3,86,'#0b0e15');
    put(x-13,y+58,3,wide?41:17,wide?'#626978':'#454957');
    for(let j=0;j<6;j++) poly('#343846',x-70-j*9,y+15,x-66-j*9,y+15,x-58-j*9,y+23,x-62-j*9,y+23);
    for(let j=0;j<3;j++) put(x-112,y+129+j*6,19,2,wide?'#323744':'#77283f');
    if (wide) put(x-22,y+37,10,3,red);
  }
  put(-span,-20,span-180,850,'#0d1017');
  line('#353946',1,-180,0,-180,800);
  if (tier===4 && sdk.songTime>=summit-.01) {
    const open = run.jaws[side]>bNow;
    g.translate(open?-76:0,0);
    for(const dir of [-1,1]) {
      const y=199+dir*(open?83:21);
      poly('#11151e',-150,y-54*dir,-23,y-54*dir,43,y,20,y+dir*25,-150,y+dir*25);
      poly(open?cyan:red,-62,y-6*dir,30,y-6*dir,44,y,-68,y);
      for(let j=0;j<4;j++) put(-32-j*12,y+dir*6,6,dir*10,'#353946');
    }
  }
  g.restore();
}
function diamond(x,y,r,color) { poly(color,x,y-r,x+r,y,x,y+r,x-r,y); }
function player(b,pulse) {
  const p=feet(b), x=X(p.x), y=p.y, dir=run.side?-1:1;
  const hurt=sdk.songTime-run.recoil<.23;
  const c=hurt?red:cyan;
  const dash=run.flash.findLast(f=>f.type==='cut');
  let px=x,py=y,stretch=0;
  if (dash) {
    const held = run.stop>dash.start ? .04 : 0;
    const age=sdk.songTime-dash.start-held;
    const t=ease(age/.105);
    const q=along(...dash.points,t);
    px=X(q.x);py=mix(q.y,y,smooth((age-.105)/.055));stretch=1-t;
  }
  g.save();g.translate(px,py);g.scale(dir,1);
  const size=width<650 ? 17:21;
  glow(0,0,110+pulse*21,c+'35');
  for (let k=0;k<(hot(b)?3:1);k++) {
    const s=6+k*8;
    poly(c+(k?'95':'ab'),-5,8,s+4,8,s+Math.sin(b*2+k)*7,49,s*1.2,118+12*pulse,s-9,54);
  }
  for(let i=0;i<5;i++) {
    const a=-1.2+i*.6,r=size+11+pulse*4;
    g.save();g.rotate(a);
    poly(i<sdk.health/20?c:'#454651',r,-6,r+8,0,r,6,r-3,0);
    g.restore();
  }
  g.scale(1+stretch*1.25,1-stretch*.4);
  diamond(0,0,size+4,black);
  diamond(0,0,size,c);
  poly('#0d2228',-size*.58,-3,size*.84,-6,1,9,-3,2);
  poly(ink,-3,-1,size+11,-8,3,2);
  g.restore();
  g.save();g.translate(x,y+18);g.scale(dir,1);
  for(let i=0;i<3;i++) {
    const v=i*12;
    poly(hot(b)?ink:run.focus>i?cyan:'#515969',-39,8+v,-18,v,-18,7+v,-39,15+v);
  }
  g.restore();
}
const droneSize=()=>width<650 ? 14 : 18;
const tiltAt=(p,b)=>Math.sin(b*2+p.x)*.14;
function droneBody(r) {
  put(-r-3,-r-3,2*r+6,2*r+6,black);
  put(-r,-r,2*r,2*r,red);
  poly(black,-r*.7,-r*.3,r*.65,-r*.3,0,r*.52);
  line(ink,2,-r*.4,-r*.14,r*.4,-r*.14);
  poly(black,-r*.88,r+2,r*.88,r+2,0,r+17);
  poly(red,-r*.6,r+4,r*.6,r+4,0,r+13);
  line(ink,2,-r*.6,r+4,0,r+13,r*.6,r+4);
}
function sentinel(p,r,tilt) {
  g.save();g.translate(X(p.x),p.y);g.rotate(tilt);
  droneBody(r);
  g.restore();
}
function sight(w,...coords) {
  line(black,w+3.5,...coords);
  line(red,w,...coords);
}
function drawThreat(e,b) {
  const side=expectedSide(e), target=feet(b);
  const until=e.n-b, flash=until<=0, v=clamp(until/e.lead);
  const x=X(side), y=target.y, direction=side ? -1:1;
  const size=droneSize();
  g.save();
  g.globalAlpha=1-.12*smooth(until-1);
  g.setLineDash(flash?[]:[9,8]);
  if(e.type==='cut') {
    const flock=drones(e,b);
    sight(flash?4:2.5,x,y,X(flock[0].x),flock[0].y);
    g.setLineDash([]);
    for (const p of flock) {
      line('#ff2e6377',2,X(p.x),p.y,X(p.x)+direction*19,p.y-44);
      sentinel(p,size,tiltAt(p,b));
    }
  } else if(e.type==='guard') {
    const gun=muzzle(e,b), u=X(gun.x), z=gun.y;
    sight(flash?9:2.5,u,z,x,y);
    if (flash) line(ink,2,u,z,x,y);
    g.setLineDash([]);
    g.translate(u,z);g.scale(-direction,1);
    const d=6+v*32*speed;
    for (const sign of [-1,1]) {
      poly(red,-24,sign*(d+23),10,sign*(d+23),34,sign*d,-24,sign*d);
      put(-16,sign*(d+7),21,sign*5,black);
    }
    diamond(0,0,9,ink);
    if(e.sealed) put(shaft-5,-43,9,86,red);
  } else {
    const L=e.sealed ? left : x, R=e.sealed ? right : x+direction*shaft*.55;
    const z=y+26+v*144*speed;
    sight(2,L,y+26,R,y+26);
    g.setLineDash([]);
    poly('#ff2e6344',L,z,R,z,R,z+26,L,z+26);
    line(ink,3,L,z,R,z);
    line(red,5,L,z+26,R,z+26);
    const steps=Math.max(3,Math.round(Math.abs(R-L)/40));
    for(let i=0;i<steps;i++){
      const a=mix(L,R,i/steps),d=(R-L)/steps;
      poly(red,a,z+25,a+d*.45,z+6,a+d*.9,z+25);
      line('#ffeeeecc',1.5,a,z,a+d*.32,z+8,a+d*.15,z+16,a+d*.42,z+25);
    }
    for(let j=0;j<2;j++)
      line(ink,4,width/2-13,z-53+j*13,width/2,z-40+j*13,width/2+13,z-53+j*13);
  }
  g.restore();
}
function storedBlade(a,b,opacity) {
  const x=X(a.x), u=X(b.x);
  g.save();g.globalAlpha=opacity;
  line(black,6,x,a.y,u,b.y);
  line(cyan,3.6,x,a.y,u,b.y);
  line(ink,1.35,x,a.y,u,b.y);
  for(const p of [a,b]) {
    diamond(X(p.x),p.y,13,black);
    diamond(X(p.x),p.y,10,cyan);
    diamond(X(p.x),p.y,6,black);
  }
  g.restore();
}
function splitDrone(p,{dx,dy,tilt,r},k) {
  const angle=Math.atan2(dy,dx*shaft);
  for(const side of [-1,1]) {
    g.save();g.translate(X(p.x),p.y+27*k*k);g.rotate(angle);
    g.translate(side*k*12,side*(3+ease(k)*29));
    g.rotate(side*k*.55);
    g.beginPath();g.rect(-3*r,0,6*r,side*3*r);g.clip();
    g.rotate(tilt-angle);droneBody(r);
    g.rotate(angle-tilt);put(-r,0,2*r,side*2,ink);
    g.restore();
  }
}
function spark(p,k) {
  const s=1-smooth(k);
  g.save();g.translate(X(p.x),p.y);g.scale(s,s);
  glow(0,0,72,'#22e4d6aa');
  poly(cyan,-57,3,-8,-5,10,-57,8,-5,57,-3,8,5,-10,57,-8,5);
  poly(ink,-48,2,-5,-4,8,-49,5,-4,48,-2,5,4,-8,49,-5,4);
  g.restore();
}
function effects(t) {
  run.flash=run.flash.filter(f => t-f.start<f.duration);
  const cross=run.flash.find(f=>f.type==='cross');
  if(cross) storedBlade(cross.points[0],cross.points[1],1-smooth(((t-cross.start)/cross.duration-.5)*2));
  for(const f of run.flash) {
    if(f.type==='cross') continue;
    const k=clamp((t-f.start)/f.duration);
    if(f.type==='split') {
      g.save();g.globalAlpha=1-smooth((k-.55)/.45);
      splitDrone(f.points[0],f.detail,k);
      g.restore();
      continue;
    }
    const v=f.points.flatMap(p=>[X(p.x),p.y]);
    g.save();g.globalAlpha=1-k;
    g.lineJoin='bevel';
    const power=f.type==='chrono';
    if(!cross) line(f.color+'38',(1-k)*(power?44:23),...v);
    line(f.color,(1-k)*(power?16:9)+2,...v);
    line(ink,(1-k)*3+1,...v);
    if(f.type==='guard'){
      const p=along(...f.points,ease(k*1.6));
      diamond(X(p.x),p.y,21,ink);
    }
    g.restore();
  }
  if(cross) spark(cross.points[2],(t-cross.start)/cross.duration);
  run.debris=run.debris.filter(d=>t-d.at<d.life);
  for(const d of run.debris) {
    const age=Math.max(0,t-d.at-.04);
    g.save();g.translate(X(d.p.x)+age*d.vx,d.p.y+age*d.vy+age*age*400);
    g.rotate(age*d.spin*2);g.globalAlpha=clamp(1-age/d.life);
    const s=d.size;
    if(s===13) poly(d.color,-s,-s,s,-s,-s,s);
    else put(-s/2,-s/2,s,s,d.color);
    g.restore();
  }
}
function stage() {
  const {progress,tier}=sdk.getIntensityPhase(), t=sdk.songTime;
  const b=bNow, pulse=sdk.beatPulse+.15*(audio.sub||0);
  // Hold architecture for one beat. Audio, lasers, input and the clock run on.
  const age=b-run.chrono;
  const scroll=b-(age<1 ? clamp(age) : 1-smooth((age-1)/1.35));
  const ramp=d=>smooth((t-d.preBuildStart)/(d.t-d.preBuildStart));
  const split=aperture(b);
  const span=.47+.055*ramp(drops[0])-.065*ramp(drops[1])+.065*smooth((t-meta.duration*.78)/.6);
  const wide=smooth((width-650)/450);
  const base=mix(.71,span,wide);
  shaft=Math.min(810+split.open*90,width*(base+split.open*mix(.065,.105,wide)));
  left=(width-shaft)/2;right=width-left;
  const hurt=clamp(1-(t-run.recoil)/.29);
  g.save();
  g.translate(hurt*Math.sin(t*110)*10,hurt*4);
  city(scroll,tier,pulse,split);
  wall(0,scroll,tier);wall(1,scroll,tier);
  if (hot(b)) {
    g.save();g.globalAlpha=smooth((4-age)/.55);
    put(left,0,shaft,800,'#22e4d60f');
    for(const x of [left,right]) put(x-2,0,4,800,chronoRail);
    g.restore();
  }
  const old=scar(b);
  if(old) {
    // Let the new cut detach from the strike after the intersection fades.
    const cut=run.cut, elapsed=t-cut.start;
    const delay=run.flash.some(f=>f.type==='cross') ? .19 : .08;
    const drift=smooth((elapsed-delay)/.13);
    storedBlade(along(cut.a,old.a,drift),along(cut.b,old.b,drift),
      smooth((elapsed-delay)/.08)*smooth(4-(b-cut.at)));
    for(const x of run.escorts) sentinel(atX(old,x),13,-.25);
  }
  const aim=blade(b),end=X(aim.b.x),z=aim.b.y,dir=run.side?1:-1;
  g.save();g.translate(end,z);g.scale(dir,1);
  poly('#313744',-18,0,32,0,32,34,0,34);
  put(-20,0,52,4,cyan);
  poly(cyan,-13,-12,-30,0,-13,12,-19,0);
  line(ink,2,-8-pulse*10,0,15,0);
  g.restore();
  for(const e of active(b).reverse()) drawThreat(e,b);
  effects(t);
  if(t>beats[finale].t+.11 && sdk.health>0) {
    const a=clamp((t-beats[finale].t-.11)/1.06);
    const slit=shaft*a*.55;
    put(width/2-slit,0,slit*2,800,'#f4f1ea');
    g.translate((.5-run.side)*shaft*ease(a),-a*a*690);
  }
  player(b,pulse);
  g.restore();
  if(hurt) {
    g.globalAlpha=hurt*.21;put(0,0,width,800,red);g.globalAlpha=1;
  }
  // Beat and phase marks remain available without type.
  const phaseX=width/2-44;
  g.save();
  if(width<800) g.translate(0,26);
  for(let i=0;i<4;i++) {
    const x=phaseX+i*23;
    poly(tier>i?cyan:'#505461',x,49,x+6,40,x+22,40,x+16,49);
    if(i===beats[Math.max(0,Math.floor(b))]?.beatInBar) put(x,54,16,2+pulse*2,ink);
  }
  g.restore();
  put(0,797,width,3,'#2b303b');put(0,797,width*progress,3,cyan);
}

const levels=[...document.querySelectorAll('[data-level]')];
const pads=[...document.querySelectorAll('[data-key]')];
const label=(id,value)=>{ if($(id).textContent!==value) $(id).textContent=value; };
function difficulty(id) {
  const selected=sdk.setDifficulty(id);
  for(const btn of levels) btn.setAttribute('aria-pressed',String(btn.dataset.level===selected));
  const best=sdk.getBestRecord();
  label('best','Best  '+(best?fmt(best.score):'—'));
}
function show(next) {
  view=next;
  const title=next==='title'||next==='help';
  $('cover').hidden=!title;
  document.querySelector('footer').hidden=!title;
  $('shade').hidden=next==='title'||next==='game';
  $('scoreboard').hidden=$('pause').hidden=$('restart').hidden=title;
  $('pads').hidden=next!=='game';
  $('cue').hidden=next!=='game';
  if(next==='game'||next==='title') document.activeElement?.blur();
  else $('primary').focus();
}
function auto(value) {
  sdk.autoPlay=!!value;
  $('auto').setAttribute('aria-pressed',String(sdk.autoPlay));
  if(run && sdk.state!=='ready' && sdk.autoPlay) run.assisted=true;
}
function hud() {
  const {tier}=sdk.getIntensityPhase();
  label('phase','0'+tier+'  /  '+phaseNames[tier-1]);
  label('score',fmt(sdk.score));
  label('chain','×'+sdk.riskMultiplier+'  ·  '+sdk.combo+' chain');
  const e=active(bNow)[0], key=e && action(e);
  const names={left:'A  ·  Slash left',right:'D  ·  Slash right',slam:'S  ·  Break glass',guard:'W  ·  Deflect'};
  label('cue',key ? names[key] : run.focus===3 ? 'E  ·  Chrono-cut ready' : '');
  for (const pad of pads) {
    pad.classList.toggle('next',key===pad.dataset.key);
  }
  const power=$('power'), spent=hot(bNow), ready=run.focus===3;
  power.classList.toggle('charged',ready);
  power.classList.toggle('spent',spent);
  power.style.setProperty('--charge',spent ? clamp((run.chrono+4-bNow)/4) : run.focus/3);
  label('powerLabel',spent ? '×8' : ready ? 'E · ×8' : 'Chrono');
}
function panel(kicker,headline,button,rows) {
  label('kicker',kicker);label('headline',headline);label('primary',button);
  $('detail').innerHTML=rows.map(([name,value])=>
    '<div class="row ba-text-hud">'+name+'<b class="ba-text-hud">'+value+'</b></div>').join('');
}
function finish(survived) {
  if(run.end) return;
  run.end=true;
  sdk.pause();
  sdk.state=survived?'finished':'failed';
  // A safe escape preserves life but cannot inflate a grade.
  const coverage=100*run.cleared/chart.length;
  const grade=sdk.computeGrade(Math.min(coverage,sdk.getAccuracy()),survived);
  const eligible=!run.assisted&&!run.practice;
  const record=eligible ? sdk.saveRunRecord({grade,xKills:run.xKills,longestChrono:run.longest,coverage})
    : {best:sdk.getBestRecord()};
  const title=survived?'Summit reached':'Ascent failed';
  panel(sdk.difficulty+'  /  '+(run.practice?'Practice':run.assisted?'Auto-play':record.isNewBest?'New personal best':'Run record'),
    title,'Run again',[
      ['Grade',grade],['Score',fmt(sdk.score)],['Personal best',record.best?fmt(record.best.score):'—'],
      ['Peak multiplier','×'+sdk.peakMultiplier],['Max combo',fmt(sdk.maxCombo)],
      ['X kills',String(run.xKills)],['Longest Chrono-cut',run.longest+' drones'],
      ['Deflections  /  Slams',run.guards+'  /  '+run.slams]
    ]);
  $('detail').querySelector('b').id='rank';
  $('home').hidden=false;
  show('result');
}
function guide() {
  const title=sdk.state==='ready';
  if(!title && sdk.state==='playing') sdk.pause();
  panel('Scissor Rise  /  '+sdk.difficulty,title?'How to play':'Paused',title?'Got it':'Resume',[]);
  const rules=[
    ['A / D   ·   Blink-slash','Cut toward the opposite wall as the drone reaches you. An early jump can dodge a hit, but scores nothing.'],
    ['S   ·   Slam','Break the rising glass to drop below your last cut. Slash back through it to catch the entire row in an X.'],
    ['W / Space   ·   Deflect','Return a laser when its dashed sight turns solid. A reflection holds the low notch for one more beat.'],
    ['E / Shift   ·   Chrono-cut','Three precise hits fill the blade marks. Spend them on a beat to slice the swarm and score ×8 for four beats. You can still be hit.']
  ];
  $('detail').innerHTML=rules.map(([name,line])=>'<strong class="ba-text-hud">'+name+'</strong><p class="ba-text-hud">'+line+'</p>').join('');
  $('home').hidden=title;
  show(title?'help':'pause');
}
function primary() {
  if(view==='help') show('title');
  else if(view==='pause') sdk.resume();
  else if(view==='result') sdk.restart();
}
function titleScreen() {
  sdk.pause();sdk.state='ready';sdk.songTime=0;
  difficulty(sdk.difficulty);
  show('title');
}
function togglePause() {
  if(view==='help'||view==='pause') primary();
  else if(sdk.state==='playing') sdk.pause();
}
function press(key) {
  if(!sdk.autoPlay && sdk.state==='playing') {
    // Use the audio clock at input time even between animation frames.
    const t=sdk.useSyntheticClock ? performance.now()/1000-sdk.fallbackStart :
      sdk.audioCtx.currentTime-sdk.startCtxTime;
    advance(t);
    act(key,t);
  }
}
const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyS:'slam',ArrowDown:'slam',
  Space:'guard',KeyW:'guard',ArrowUp:'guard',KeyE:'power',ShiftLeft:'power',ShiftRight:'power'};
for(const btn of levels) btn.onclick=()=>difficulty(btn.dataset.level);
for(const pad of pads) pad.onpointerdown=e=>{ e.preventDefault();press(pad.dataset.key); };
field.onpointerdown=e=>{
  if(view!=='game') return;
  const x=e.clientX/innerWidth;
  press(x<.35?'left':x>.65?'right':e.clientY>innerHeight*.6?'slam':'guard');
};
$('auto').onclick=()=>auto(!sdk.autoPlay);
$('guide').onclick=guide;
$('pause').onclick=togglePause;
$('restart').onclick=()=>sdk.restart();
$('primary').onclick=primary;
$('home').onclick=titleScreen;
$('ba-start-btn').onclick=()=>sdk.start();
$('tempo').textContent=meta.bpm+' BPM';
$('length').textContent=String(Math.floor(meta.duration/60)).padStart(2,'0')+':'+String(Math.round(meta.duration%60)).padStart(2,'0');
$('key').textContent=meta.key;
difficulty(sdk.difficulty);auto(sdk.autoPlay);
resize();
window.addEventListener('resize',()=>{resize();if(view!=='title' && run) stage();});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && !sdk.autoPlay && sdk.state==='playing') sdk.pause();
});
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||sdk.state==='loading') return;
  const k=e.code;
  if(!keys[k]&&!['KeyR','Escape','KeyP'].includes(k)) return;
  e.preventDefault();
  if(e.repeat) return;
  if(k==='KeyR') sdk.restart();
  else if(k==='Escape'||k==='KeyP') togglePause();
  else if(view==='title' && k==='Space') sdk.start();
  else if(view!=='game' && k==='Space') primary();
  else if(view==='title' && ['ArrowRight','ArrowLeft'].includes(k)) {
    const pos=levels.findIndex(v=>v.dataset.level===sdk.difficulty);
    difficulty(levels[(pos+(k==='ArrowRight'?1:2))%3].dataset.level);
  } else if(keys[k]) press(keys[k]);
});
sdk.on('start',t=>{
  if(!run||run.end||t===0) reset(t,t>0);
  show('game');
});
sdk.on('pause',()=>{if(!run.end) guide();});
sdk.on('seek',t=>{
  reset(t,true);
  if(sdk.state==='paused') {stage();hud();}
});
await apiReady;
const api=window.__BA_GAME__, baseState=api.getState;
api.setAutoPlay=auto;
api.getState=()=>({...baseState(),difficulty:sdk.difficulty,phase:sdk.getIntensityPhase().tier,
  riskMultiplier:sdk.riskMultiplier,peakMultiplier:sdk.peakMultiplier,focus:run?.focus??0,
  side:run?.side?'right':'left',slashes:run?.strikes??0,deflects:run?.guards??0,
  slams:run?.slams??0,xKills:run?.xKills??0,chronoCuts:run?.powers??0,longestChrono:run?.longest??0});
// A nonzero API start is a practice seek. Keep the SDK's two event cursors in sync.
api.start=async(t=0)=>{await sdk.start();if(t>0) sdk.seek(t);};
label('startLabel','Start run');
$('ba-start-btn').disabled=false;
let last=performance.now();
function frame(now) {
  audio=sdk.tick(Math.min(.1,(now-last)/1000));
  last=now;
  if(sdk.state==='playing') {
    advance(sdk.songTime);
    hud();
    stage();
  } else if(sdk.state==='finished' && !run.end) {
    // The SDK can finish while requestAnimationFrame is suspended.
    advance(sdk.duration);
    if(!run.end) finish(true);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
