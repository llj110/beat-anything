import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';

const $ = id => document.getElementById(id);
const read = async file => (await fetch('../' + file + '.json')).json();
const [manifest, analysis, blueprint] = await Promise.all([
  read('manifest'), read('analysis'), read('design/blueprint')
]);
const sdk = new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest });
const { beats, sections, drops } = analysis;
const { gold, foreground: black, scarf: red, sun: ivory } = blueprint.palette;
const beat = i => beats[i]?.t ?? analysis.meta.duration;
const interval = sdk.beatInterval;
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const mix = (a,b,t) => a + (b-a)*t;
const smooth = x => (x = clamp(x), x*x*(3-2*x));
const {sin, cos, PI, abs, floor, min, max, pow} = Math;
const tau = 2*PI;
const mod = (n,d) => ((n%d)+d)%d;
const rand = i => mod(sin(i*127.17+91.73)*43758.545,1);
const fmt = n => n.toLocaleString('en-US');
const canvas = $('world'), c = canvas.getContext('2d', {alpha:false});
const H = 800;
let W, dpr, portrait, unit, px, speed, windowSec, phase, state, course, clock, last,
    demo, panel, t = 0, ambient = 0, intro = true, terrain, fx = [], cloth = [];
const actions = [...document.querySelectorAll('[data-act]')];
const tiers = [...document.querySelectorAll('[data-diff]')];
const fxSound = sdk.fx;
const playing = () => sdk.state === 'playing';
const active = () => playing() && !panel;
function resize(){
  const oldUnit=unit;
  dpr = min(2,window.devicePixelRatio || 1);
  W = H * innerWidth / innerHeight;
  portrait = W <= H;
  canvas.width = Math.round(innerWidth*dpr);
  canvas.height = Math.round(innerHeight*dpr);
  c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  unit = clamp(W/1250,.42,1.22);
  px = W*(portrait?.33:.315);
  speed = W*.309*sdk.getDifficultyScale().speedMult;
  cloth = [];
  if(state && oldUnit){
    for(const prop of ['alt','vy','gravity'])state[prop]*=unit/oldUnit;
    paint(0);
  }
}
window.addEventListener('resize',resize);

// Distances and collision shapes are defined in seconds of travel. The visual
// footprint and the swept test therefore agree across aspect ratios and speeds.
function buildCourse(){
  const {speedMult,windowScale,scoreMult} = sdk.getDifficultyScale();
  speed = W*.309*speedMult;
  windowSec = .1*windowScale;
  const bars = beats.flatMap((b,i) => b.beatInBar === 0 ? [i] : []);
  const events = [];
  const add = (i,kind,loaded=false) => {
    const start = beat(i), end = beat(i+2);
    const bridge = kind === 'anchor';
    const center = bridge ? (start+end)/2 : beat(i+1);
    const elite = start>=sections[5].start;
    const width = bridge ? (end-start)/2-(elite?.169:.183) : loaded?.104:.092;
    const bite = (elite?.204:.31)/Math.sqrt(speedMult);
    events.push({i,kind,start,end,center,width,loaded,lead:beat(i-4),
      near:center-width,far:center+width,elite,bite});
  };
  // Each row is a phrase of four bars. Capitals pair the crossing with a jaw.
  // Additional bars enter on Master and Overclock without moving the downbeats.
  const patterns = [
    ['.t.t','..t.','....'], ['.t.t','..t.','t...'],
    ['a.t.','...a','.t..'], ['t.a.','.a..','...t'],
    ['.T.a','..t.','a...'], ['A.t.','.t..','...a'],
    ['a.T.','...a','.t..'], ['A.T.','.t..','...a'],
    ['T.A.','.a..','...t'], ['A.T.','.t..','...a'],
    ['A.T.','.t..','...a'], ['T.A.','.a..','...t'],
    ['a.T.','.t..','....']
  ];
  patterns.forEach((rows,p) => {
    for(let j=0;j<4;j++){
      const k = rows.slice(0,scoreMult*2-1).map(s=>s[j]).find(x=>x!=='.');
      if(!k) continue;
      const i = bars[p*4+j], loaded = k===k.toUpperCase();
      // Leave a beat for the mast to unfold or the hull to settle after a tether.
      const afterTether=events.at(-1)?.loaded && events.at(-1).i===i-2;
      if(loaded) add(i,'fire');
      add(i+(loaded?2:afterTether?1:0),k.toLowerCase()==='t'?'tack':'anchor',loaded);
    }
  });
  // A descending bridge follows the first drop, even on Standard.
  // Stagger the next breach so that the anchor has a full beat to come up.
  if(scoreMult===1) add(133,'anchor');
  course = events.sort((a,b)=>a.start-b.start);
  terrain = [...new Set([...sections.map(s=>s.start),...bars.filter((_,i)=>i%4===0).map(beat),sdk.duration])]
    .sort((a,b)=>a-b).filter((x,i,arr)=>!i||x-arr[i-1]>.2);
}
function ground(s){
  let k = terrain.findIndex(x=>x>s);
  if(k<0) k=terrain.length-1;
  k = max(1,k);
  const y = i => 598+32*cos(i*2.38);
  return mix(y(k-1),y(k),smooth((s-terrain[k-1])/(terrain[k]-terrain[k-1])))+
    16*sin(s*2.14)+8*sin(s*3.86+.3);
}
const stern = () => .074/sdk.getDifficultyScale().speedMult;
const travel = () => t+state.offset;
const sea = () => ground(travel());
const surge = () => t<state.sun;
const tension = () => state.rope?smooth((t-state.rope.start)/(state.rope.end-state.rope.start)):0;
const height = () => sea()-state.alt;
const hullX = () => px+state.offset*speed;

function reset(at=0,practice=false){
  buildCourse();
  t = last = at;
  phase = sdk.getIntensityPhase().tier;
  demo = practice || sdk.autoPlay;
  fx = []; cloth = [];
  state = {
    alt:0, vy:0, gravity:0, folded:0, anchor:false, offset:0, kick:0,
    sun:-1, wind:0, ready:at, recoil:-1, land:-1, hurt:-1, chain:0, longest:0,
    vaults:0, drifts:0, shots:0, surges:0, drag:0, usedAuto:sdk.autoPlay
  };
  for(const e of course) if(e.start<at-.04) e.done=e.skipped=true;
  sdk.setRiskMultiplier(1);
  sdk.beatPulse = sdk.dropPulse = 0;
  $('cue').textContent='';
}
function loseLine(){
  state.chain=0; state.rope=null; sdk.setRiskMultiplier(1);
}
function impact(e){
  if(e) e.done=true;
  if(t-state.hurt<interval) return;
  sdk.recordMiss(20);
  state.hurt=t; state.wind=0; state.sun=-1; state.flight=null;
  loseLine();
  scatter(hullX(),height()-18*unit,34,red,1.4);
  fxSound.playDamage(.092); fxSound.playDrum(58,.07);
  if(!sdk.health) { sdk.pause(); sdk.state='failed'; finish(false); }
}
function award(e,precise){
  if(!e || e.done) return;
  e.done=true;
  const special=e.tether && precise;
  if(special) state[e.kind==='tack'?'vaults':'drifts']++;
  sdk.recordSuccess((special?400:100)*(surge()?2:1),0);
  if(precise){
    state.wind=min(4,state.wind+(special?2:1));
    fxSound.playChime(special?4:state.wind-1,.046);
    scatter(hullX(),height(),special?40:18,gold,special?1.6:1);
  }
}
function pull(e){
  if(!state.rope || state.rope.i+2!==e.i) return 0;
  const load=tension();
  e.tether=load>.72;
  state.rope=null;
  return load;
}
function tack(){
  if(state.alt>1 || state.anchor || state.folded>.35) return;
  const e=course.find(e=>!e.done && !e.used && e.kind==='tack' &&
    abs(e.start-t)<(surge()?.31:.215)*sdk.getDifficultyScale().windowScale);
  if(!e){
    // A short updraft at the jaw gives up the stagger for an evasive leap.
    const jaw=course.find(j=>j.kind==='fire' && !j.done && !j.dodged &&
      t>=j.start-.14 && t<j.start+windowSec);
    if(!jaw)return;
    jaw.dodged=true;
    state.alt=1; state.vy=856*unit; state.gravity=3300*unit;
    fxSound.playWhoosh(.065,.16);scatter(hullX(),sea(),15,gold,1);
    return;
  }
  e.used=true; state.flight=e;
  const load=pull(e);
  const accuracy=clamp(1-abs(t-e.start)/.23);
  const lift=(100+33*accuracy+69*load+(surge()?26:0))*unit;
  const span=(e.end-e.start)+.24*(e.start-t)+.038*(1-accuracy);
  const slope=(ground(t+.04)-ground(t-.04))/.08;
  state.vy=4*lift/span-slope*.33;
  state.gravity=8*lift/(span*span);
  state.alt=1;
  fxSound.playWhoosh(.065,.18); fxSound.playDrum(106,.04);
  scatter(hullX(),sea(),24,gold,1.3);
}
function anchor(on){
  if(!playing() && !on){state.anchor=false;return;}
  if(on===state.anchor) return;
  state.anchor=on;
  if(on){
    state.drag=t;
    fxSound.playWhoosh(.056,.28);
    const e=course.find(e=>!e.done && e.kind==='anchor' && abs(t-e.start)<.22);
    if(e) {e.engaged=true;pull(e);}
  } else {
    const e=course.find(e=>e.cleared && !e.done && e.kind==='anchor');
    if(e && e.engaged) {
      const good=abs(t-e.end)<=windowSec;
      award(e,good);
      state.kick=good?(e.tether?.14:.08):.03;
      scatter(hullX(),sea(),14,gold,1.1);
    }
    fxSound.playDrum(91,.045);
  }
}
function fire(){
  if(t<state.ready || state.rope || state.shot) return;
  const e=course.find(e=>e.kind==='fire' && !e.done && abs(e.start-t)<.8);
  state.ready=e && abs(e.start-t)<windowSec ? e.end : t+2*interval;
  state.shot={at:t,e,x:hullX()-30*unit,y:height()-30*unit};
  fxSound.playWhoosh(.06,.11); fxSound.playSlash(.026);
}
function contact(){
  const {e,at}=state.shot;
  state.shot=null;
  if(!e || e.done || abs(at-e.start)>windowSec || state.folded>.6){
    loseLine();fxSound.playDrum(145,.03);
    scatter(jawX(e),jawY(e),10,ivory,.5);return;
  }
  e.done=e.hit=true;state.rope=e;state.recoil=t;state.shots++;
  state.longest=max(state.longest,++state.chain);
  sdk.setRiskMultiplier(2**min(3,state.chain));
  sdk.recordSuccess(250,0);
  scatter(jawX(e),jawY(e),36,gold,1.65);
  fxSound.playChime(2,.07);
}
function unleash(){
  if(state.wind!==4 || surge()) return;
  const i=beats.findIndex(b=>b.t>=t-.04);
  state.wind=0;state.sun=beat(i+8);state.surges++;state.chimes=2;
  scatter(hullX(),height()-40*unit,48,gold,1.7);
  fxSound.playWhoosh(.105,.57);fxSound.playChime(2,.065);
}
function action(key){
  if(!active()||sdk.autoPlay) return;
  if(key==='tack') tack();
  if(key==='anchor') anchor(true);
  if(key==='fire') fire();
  if(key==='surge') unleash();
}
function pilot(){
  if(!sdk.autoPlay) return;
  demo=true;
  if(state.anchor && !course.some(e=>e.kind==='anchor'&&!e.done&&t>=e.start-.015&&t<e.end)) anchor(false);
  for(const e of course){
    if(e.done || e.start>t+.004 || t>e.start+.09) continue;
    if(e.kind==='fire') fire();
    else {
      if(state.wind===4) unleash();
      if(e.kind==='tack') tack(); else anchor(true);
    }
  }
}
function step(dt){
  pilot();
  const s=state;
  s.folded=clamp(s.folded+(s.anchor?1:-1)*dt*14);
  const brake=s.anchor?max(0,t-s.drag-(.74-.04*phase)):0;
  s.kick*=Math.exp(-dt*6);
  s.offset=mix(s.offset,s.kick-min(.21,brake*.25),1-Math.exp(-dt*7));
  if(brake>1.02){
    s.drag=t;impact(); if(!playing())return;
  }
  if(s.shot && t-s.shot.at>=.087) contact();
  if(s.rope && t>s.rope.end+.14) s.rope=null;
  if(s.alt>0){
    const floorDelta=ground(travel())-ground(travel()-dt);
    s.alt+=s.vy*dt-s.gravity*dt*dt/2+floorDelta;
    s.vy-=dt*(s.gravity+(s.anchor?3400*unit:0));
    if(s.alt<=0){
      s.alt=s.vy=0;s.land=t;
      fxSound.playDrum(78,.06);
      scatter(hullX(),sea(),24,gold,1);
      if(s.flight?.cleared) award(s.flight,abs(t-s.flight.end)<=windowSec);
      s.flight=null;
    }
  }
  for(const e of course){
    if(e.done||t<e.lead) continue;
    if(e.kind==='fire'){
      if(!e.warn && t>=e.start-interval){e.warn=true;fxSound.playDrum(58,.085);}
      if(t>=e.start+e.bite){
        loseLine();e.done=true;
        if(s.alt<(e.elite?92:78)*unit) impact(e);
      }
    } else {
      const pos=travel(),r=stern();
      if(pos+r<e.near) continue;
      const high=e.kind==='tack';
      if(pos-r<=e.far){
        const clearance=high?s.alt/unit-53:54-(s.alt/unit+98-65*s.folded+(surge()?17*(1-s.folded):0));
        if(clearance<0) impact(e);
        else if(!high && s.anchor && t-s.drag<.62) e.engaged=true;
      } else {
        e.cleared=true;
        if(high && !s.alt) award(e,false);
        if(!high && !s.anchor) {
          if(e.engaged) award(e,false);
          else e.done=true;
        }
        if(!high && t>e.end+.25)e.done=true;
      }
    }
    if(!playing())return;
  }
}
function advance(now){
  phase=sdk.getIntensityPhase().tier;
  if(state.usedAuto!==sdk.autoPlay){
    if(state.usedAuto && state.anchor) anchor(false);
    state.usedAuto=sdk.autoPlay;
  }
  // Small swept steps catch stone contacts even when a frame misses a beat.
  while(last<now && playing()){
    const dt=min(1/180,now-last);
    last+=dt;t=last;step(dt);
  }
}
sdk.on('beat',b=>{
  if(state.rope && b.t===beat(state.rope.i+1)) fxSound.playChime(3,.045);
  if(state.chimes && surge()) fxSound.playChime(5-state.chimes--,.043);
  if(!state.alt) scatter(hullX()-12*unit,sea(),floor(4+9*b.strength),gold,.65);
});
sdk.on('drop',()=>{fxSound.playDrum(50,.09);scatter(px,sea(),56,ivory,2.5);});

// A small vocabulary of cuts and washes for the moving landscape.
function fill(color){c.fillStyle=color;c.fill();}
function stroke(color,width=1){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function line(x,y,x1,y1,color,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);stroke(color,width);
}
function disc(x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);fill(color);
}
function shape(d,color,edge,w=1){
  const p=new Path2D(d);
  if(color){c.fillStyle=color;c.fill(p);}
  if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p);}
}
function stops(g,colors){
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function wash(y,h,...colors){return stops(c.createLinearGradient(0,y,0,h),colors);}
function glow(x,y,r,...colors){
  box(x-r,y-r,2*r,2*r,stops(c.createRadialGradient(x,y,0,x,y,r),colors));
}
function diamond(x,y,w,h,color){
  c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h);c.lineTo(x-w,y);c.closePath();fill(color);
}
const grain=document.createElement('canvas');
grain.width=grain.height=180;
const gc=grain.getContext('2d'),noise=gc.createImageData(180,180);
for(let i=0;i<noise.data.length;i+=4){
  noise.data[i]=noise.data[i+1]=noise.data[i+2]=Math.random()*255;
  noise.data[i+3]=13;
}
gc.putImageData(noise,0,0);
const paper=c.createPattern(grain,'repeat');
const skies=[
  ['#211e43','#64385f','#c75b64','#ffac6e','#ffd68c'],
  ['#281c41','#733054','#e76642','#ffab5b','#ffcf83'],
  ['#100f32','#292455','#573c73','#b25c79','#ffaf81'],
  ['#0d1031','#292458','#594477','#ea7978','#ffc08a']
];
function tint(a,b,v){
  const rgb=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));
  const A=rgb(a),B=rgb(b);
  return '#'+A.map((n,i)=>Math.round(mix(n,B[i],v)).toString(16).padStart(2,'0')).join('');
}
function orb(x,y,r,night){
  glow(x,y,r*2.9,'#ffda86bb','#ff9c563d','#ffad6000');
  c.save();c.translate(x,y);
  for(const [size,alpha] of [[1.058,.46],[1.1,.22],[1.38,.29]]){
    c.beginPath();c.arc(0,0,r*size,0,tau);stroke('rgba(255,224,160,'+alpha+')',.88);
  }
  for(let i=0;i<64;i++){
    const a=i*tau/64+ambient*.005;
    const len=i%8===0?12:i%4===0?6:2;
    line(r*1.1*cos(a),r*1.1*sin(a),(r*1.1+len)*cos(a),(r*1.1+len)*sin(a),'#ffda9388',.85);
    if(i%8===0)diamond(r*1.38*cos(a),r*1.38*sin(a),2.4,4.6,'#ffe0a3cb');
  }
  disc(0,0,r,wash(-r,r,night?'#fff9eb':'#fffde8',night?'#ffe2cd':'#ffecb5',night?'#ffbea3':'#ffcd7e'));
  if(night){
    c.globalAlpha=.1;
    for(let i=0;i<25;i++)disc(r*.73*sin(i)*rand(i),r*.72*cos(i*3)*rand(i+4),r*.18*rand(i+8),'#ca6683');
  }
  c.restore();
}
function sky(scroll){
  const amber=smooth((t-sections[1].start+2)/4);
  const night=smooth((t-sections[3].start+2)/6);
  const drop=smooth((t-drops[0].t+.15)/.8)*(1-smooth((t-sections[6].start)/3));
  const colors=skies[0].map((color,i)=>tint(tint(color,skies[1][i],amber),tint(skies[2][i],skies[3][i],drop),night));
  box(0,0,W,H,wash(0,562,...colors));
  const x=W*(portrait?.718:.733)-.025*scroll;
  const eclipse=smooth((t-sections[3].start)/(drops[0].t-sections[3].start))*
    (1-smooth((t-drops[0].t)/6));
  const y=intro?(portrait?462:328):320+amber*87-night*153+22*sin(t*.23)+eclipse*166;
  const r=intro?min(164,W*.229):min(135+64*eclipse,W*.208);
  const sx=intro?x:mix(W*.68+W*.107*cos(scroll*.025/W*3.6),px-172*unit,eclipse);
  glow(sx,y+42,r*3.6,'#ffb453cf','#f6735455','#ee536000');
  for(let i=0;i<W/5;i++){
    const xx=mod(rand(i)*W-scroll*.01,W),yy=rand(i+656)*377;
    const a=(1-yy/405)*(.6+.33*sin(ambient*1.1+i));
    c.globalAlpha=a;
    if(i%19===0){diamond(xx,yy,1.1,4,ivory);diamond(xx,yy,3,.8,ivory);}
    else disc(xx,yy,.35+rand(i+43)*1.1,ivory);
  }
  c.globalAlpha=1;
  if(drop){
    c.save();
    c.globalCompositeOperation='lighter';
    for(let j=0;j<3;j++){
      c.beginPath();
      for(let q=-4;q<W+10;q+=6){
        const yy=187+sin(q*.006+t+j*.49)*50+sin(q*.009-t*.67)*36+j*30;
        if(q===-4)c.moveTo(q,yy);else c.lineTo(q,yy);
      }
      stroke('#ffd9a849',1.2);
      c.lineTo(W,-4);c.lineTo(0,-4);
      c.globalAlpha=drop*(.58+sdk.beatPulse*.18);
      fill(wash(10,295,'#604fe000',j===1?'#ec7d963a':'#ffac7922','#ffbd7709'));
    }
    c.restore();
  }
  orb(sx,y,r*(1+sdk.beatPulse*.01),night>.55);
  // Long dry-brush banks cross the lower part of the disk.
  for(let i=0;i<39;i++){
    const xx=mod(rand(i+77)*(W+510)-scroll*.039-ambient*(1+i%4),W+510)-255;
    const yy=160+rand(i+116)*307+(intro&&portrait?95:0);
    const len=(75+rand(i)*335)*min(1,W/900);
    const h=1+rand(i+49)*9;
    c.beginPath();c.moveTo(xx-len*.5,yy);
    c.bezierCurveTo(xx-len*.14,yy-1,xx-len*.16,yy-h,xx,yy-h*.67);
    c.quadraticCurveTo(xx+len*.08,yy-h*.2,xx+len*.5,yy+h*.11);
    c.lineTo(xx+len*.08,yy+h*.19);
    fill(i%3===0?'#91315026':'#ffe0a84b');
  }
  // A flock crossing the sun makes its scale visible.
  for(let i=0;i<9;i++){
    const xx=sx+r*(.35+i*.093)+sin(ambient*.17)*30, yy=y-r*.42-sin(i*.72)*10+i*2.2;
    const k=2+rand(i+119)*4;
    const flap=sin(ambient*3+i)*k*.38;
    c.beginPath();c.moveTo(xx-k,yy-flap-1);c.quadraticCurveTo(xx-2,yy-2,xx,yy+1);
    c.quadraticCurveTo(xx+2,yy-3,xx+k,yy-flap-2);stroke('#652e49',1.1);
  }
}
function tower(x,y,s,color,flag=false){
  c.save();c.translate(x,y);c.scale(s,s);
  shape('M-21 0L-18 -26H-12L-9 -93H-14V-99H-10V-111Q-9 -120 0 -133Q9 -120 10 -111V-99H14V-93H9L12 -26H18L21 0Z',color);
  line(0,-131,0,-154,color,1.8);
  diamond(0,-142,2.6,5.6,color);
  box(-14,-104,28,2,color);
  box(-6,-88,1.6,36,'#ffc5786e');box(3,-88,1.6,36,'#ffc57855');
  if(flag){
    c.beginPath();c.moveTo(0,-150);c.bezierCurveTo(-20,-157,-25,-137,-61,-146+sin(ambient*3)*4);
    c.quadraticCurveTo(-24,-131,0,-142);fill('#9f3348');
  }
  c.restore();
}
function arcade(x,y,s,n,color){
  c.save();c.translate(x,y);c.scale(s,s);
  for(let i=0;i<n;i++){
    c.save();c.translate(i*80,0);
    shape('M0 109V0H80V109H72L70 62Q70 30 40 17Q10 30 10 62L8 109Z',color);
    box(-1,-4,82,3,color);box(-11,49,22,5,color);
    box(-12,-10,24,7,color);
    box(-5,-17,10,9,color);
    line(12,2,65,2,'#ffbf7759',1.5);
    c.restore();
  }
  c.restore();
}
function city(scroll){
  const y=portrait&&intro?565:490;
  for(let i=0;i<36;i++){
    const x=mod(i*89-scroll*.08,W+220)-110;
    const h=(rand(i+101)*67+22)*(intro && x<W*.50?.69:1);
    const color=i%2?'#c16159':'#b35655';
    box(x-23,y-h*.36,46,98,color);
    if(i%3!==0) tower(x,y,h/135,color);
    else disc(x,y-h*.36,19,color);
  }
  // The terraced citadel, a broken aqueduct, and its twin watchtowers.
  const base=intro?W*.933:mod(W*.96-scroll*.18,W+640)-60;
  const size=clamp(W/1350,.54,1.3);
  const a='#743750',b='#542949';
  c.save();c.translate(base,y+9);c.scale(size,size);
  arcade(-320,-69,.83,5,a);
  tower(-303,-63,.56,a);tower(-212,-60,.42,a);
  for(let i=0;i<8;i++){
    const h=46+rand(i+9)*73;
    box(i*23-54,-h,30,h+65,a);
    disc(i*23-40,-h,14,a);
  }
  shape('M-90 20L-75 -84H-53V-109H-31V-140H34V-113H62L77 -80L108 -67L136 45Z',b);
  shape('M-34 -138Q-45 -166 -12 -182L0 -201L10 -184Q42 -166 34 -138Z',b);
  tower(0,-99,.85,b);tower(-58,-68,.97,b,true);tower(53,-60,1.34,b,true);
  tower(93,-45,.86,b);tower(-92,-18,.64,b);
  for(let i=0;i<12;i++)box(-28+i%6*11,-122+floor(i/6)*26,2.8,10,'#ffb57291');
  c.restore();
}
function ridge(fn,color,edge,depth=0){
  c.beginPath();c.moveTo(-6,H+6);
  for(let x=-6;x<=W+8;x+=6)c.lineTo(x,fn(x));
  c.lineTo(W+8,H+6);c.closePath();fill(color);
  if(edge) stroke(edge,depth);
}
function desert(scroll){
  const night=smooth((t-32)/9), offset=intro&&portrait?94:0;
  const layer=(base,k,amp,f) => x=>offset+base+amp*(sin((x+scroll*k)*f)+.4*sin((x+scroll*k)*f*1.7+.7));
  const far=layer(453,.08,27,.008);
  ridge(x=>far(x)+sin(x*.087+scroll*.00696)*2+sin(x*.027+scroll*.00216)*7,
    tint('#db755f','#754368',night));
  city(scroll);
  const middle=layer(492,.18,27,.009);
  ridge(middle,wash(420,581,tint('#ac4454','#4a2d55',night),'#fa9460'));
  if(!intro && t>=sections[2].start-1) spine();
  const dune=layer(525,.42,36,.0062);
  ridge(dune,wash(467,629,tint('#e56a50','#883e65',night),tint('#90304b','#442044',night)),'#ffc070c9',1.4);
  ridge(x=>dune(x)+3+21*(1+sin((x+scroll*.42)*.012)),wash(486,635,'#6d254846','#61203fbb'));
  const front=layer(571,.68,31,.0095);
  ridge(front,wash(521,660,tint('#8a3450','#482144',night),'#351834'),'#ee835e',1);
  for(let j=0;j<7;j++){
    const x=mod(j*347-scroll*.68,W+250)-125;
    if(intro && x>W*.51&&x<W*.91)continue;
    const q=front(x)+12;
    c.save();c.translate(x,q);c.rotate(.15*sin(j*32));
    const h=24+rand(j+12)*68;
    shape('M-10 0 L-8 -'+h+' l5 3 3 -7 6 3 4 '+(h+1)+'Z','#502040');
    box(-11,-h+8,22,3,'#59213f');line(-7,-h+12,-8,-8,'#df795b',1);c.restore();
  }
}
function slope(x){
  if(intro){
    const u=x/W, a=portrait?646:594;
    return a+(portrait?.48:1)*(67*sin((u-.708)*-6.1)+52*sin((u-.708)*-2.6)+37*sin((u-.708)*9.7));
  }
  return ground(t+(x-px)/speed);
}
function sand(){
  ridge(slope,wash(530,770,'#341933','#180f25',black),'#ffbd72',2);
  ridge(x=>slope(x)+5+6*(1+sin(x*.016+t*speed*.016)),wash(560,788,'#27142a',black));
  for(let j=0;j<42;j++){
    const xx=mod(rand(j+71)*(W+215)-t*speed,W+215)-115, w=16+rand(j)*124;
    const d=pow(rand(j+40),2)*91+3;
    c.beginPath();c.moveTo(xx,slope(xx)+d);
    for(let i=1;i<=6;i++)c.lineTo(xx+i*w/6,slope(xx+i*w/6)+d+i*.46);
    c.quadraticCurveTo(xx+w*.5,slope(xx+w*.5)+d+rand(j+2)*4,xx,slope(xx)+d);
    fill(d<12?'#f8a35977':'#95506138');
  }
  for(let j=0;j<126;j++){
    const x=mod(rand(j*2)*W-t*speed,W),y=slope(x);
    const size=rand(j+125)*4;
    if(intro&&x>W*.6&&x<W*.82)continue;
    diamond(x,y+2,size*1.8,size*1.63,black);
  }
  box(0,677,W,123,wash(677,800,'#120d1d00','#120d1df0'));
}

function scatter(x,y,n,col,force){
  for(let i=0;i<n;i++){
    const a=Math.random()*3.4+.14,v=(45+Math.random()*232)*force*unit;
    fx.push({x,y,vx:-speed*.43-v*sin(a),vy:v*cos(a)*.53-v*.57,
      age:0,life:.18+Math.random()*.55,size:Math.random()*2.7+.5,col});
  }
}
function particles(dt){
  for(const p of fx){
    p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=420*dt;
    c.globalAlpha=clamp(1-p.age/p.life);
    line(p.x,p.y,p.x-p.vx*.018,p.y-p.vy*.018,p.col,p.size);
  }
  fx=fx.filter(p=>p.age<p.life);
  c.globalAlpha=1;
}
function wind(scroll){
  const still=t>=drops[0].preBuildStart && t<drops[0].t;
  const drift=still?drops[0].preBuildStart*speed:scroll;
  for(let j=0;j<144;j++){
    const x=mod(rand(j)*W-drift*(.12+.01*(j%12))-ambient*(intro?6:0),W);
    const y=298+rand(j+1)*354+8*sin(ambient+j);
    c.globalAlpha=.26+.55*rand(j+33);
    line(x,y,x+(j%6===0?13:2),y-.42,ivory,.6+rand(j+29));
  }
  c.globalAlpha=1;
}
// Constrained ribbon in the helmsman's local frame, with an animated free end.
function ribbon(dt,fold,up){
  const count=22;
  if(!cloth.length){
    for(let i=0;i<count;i++)cloth.push({x:-21-i*5,y:-39-i*.7,oldX:-21-i*5,oldY:-39-i*.7});
  }
  const q=clamp(dt*60,0,2);
  const root=cloth[0];
  root.y=-39+fold*14;
  for(let i=1;i<count;i++){
    const p=cloth[i],x=p.x,y=p.y;
    const wave=sin(ambient*4-i*.46);
    p.x+=(x-p.oldX)*.77+q*(-2.25+fold*4.1);
    p.y+=(y-p.oldY)*.72+q*(wave*1.19-.27-up*1.58-fold*.82);
    p.oldX=x;p.oldY=y;
  }
  for(let j=0;j<6;j++)for(let i=1;i<count;i++){
    const p=cloth[i-1],n=cloth[i],dx=n.x-p.x,dy=n.y-p.y;
    const a=1-4.35/(Math.hypot(dx,dy)||1);
    if(i>1){p.x+=dx*a*.5;p.y+=dy*a*.5;}
    n.x-=dx*a*(i===1?1:.5);n.y-=dy*a*(i===1?1:.5);
  }
  c.beginPath();c.moveTo(root.x,root.y);
  cloth.forEach((p,i)=>c.lineTo(p.x,p.y-(1-i/count)*2.3));
  for(let i=count-1;i>=0;i--)c.lineTo(cloth[i].x,cloth[i].y+(1-i/count)*2.2);
  fill('#ff403d');
}
function skiff(dt){
  const x=intro?W*(portrait?.699:.712):hullX();
  const y=intro?slope(x):height();
  const scale=intro?min(1.94,W*.00335):unit;
  const fold=state.folded, pop=clamp(1-(t-state.land)*6), recoil=t-state.recoil<.055;
  const lift=course.find(e=>!e.done && e.kind==='tack' && abs(t-e.start)<.46);
  const up=lift?clamp(1-abs(t-lift.start)*2.3):0;
  const tilt=intro?-.08:state.alt?clamp(-state.vy*.00029,-.32,.32):Math.atan((slope(x+12)-slope(x-12))/24);
  c.save();c.translate(x,y+2);c.scale(scale,scale);
  c.rotate(tilt-.13*tension()+(recoil?.09:0));
  c.scale(1+.09*pop,1-.15*pop);
  if(surge())glow(2,-47,112,'#ffdd78b0','#fba82944','#ffcf6700');
  for(let i=0;i<(intro?104:32);i++){
    const p=mod(rand(i+3)+ambient*(.38+.37*rand(i+55)),1);
    const a=-32-p*(intro?156:99),h=-3-(9+rand(i)*23)*sin(p*PI)+p*14;
    c.globalAlpha=(1-p)*.94;
    line(a,h,a+rand(i+57)*14,h+.9,gold,rand(i)*1.27+.22);
  }
  c.globalAlpha=1;
  // A lateen sail cut into four gores, a brass sun and a trailing pennant.
  c.save();c.translate(0,-14);
  c.scale(1+sin(ambient*3)*.022+sdk.beatPulse*.045,1-fold*.83);
  if(surge()){
    shape('M-10 -111 Q-57 -80 -54 -25 L-13 -32Z',wash(-120,-20,ivory,gold,'#ef8232'),ivory,1);
  }
  line(-37,0,-11,-104,black,.74);line(51,-4,-11,-104,black,.74);
  shape('M-12 -108L3 0H-1Z',black);
  shape('M-10 -103 Q33 -86 47 -23 Q11 -25 1 -7 Q6 -54 -10 -103Z',
    wash(-108,-9,'#b71537','#ff453d','#ce1832'),'#781937',.72);
  shape('M-10 -103Q22 -82 36 -25L47 -23Q33 -86 -10 -103Z','#ff754949');
  shape('M-8 -95Q9 -49 2 -13L12 -22Q15 -54 -8 -95Z','#8a123541');
  shape('M-7 -99Q31 -77 43 -27 Q15 -29 4 -15',null,'#ffc16b',.8);
  for(let j=0;j<4;j++){
    const yp=-80+16*j;
    c.beginPath();c.moveTo(-4+j*1.7,yp+4);
    c.quadraticCurveTo(9+j*4,yp-4,14+8.6*j,yp+1);
    stroke(j<state.wind?ivory:'#9f18335c',j<state.wind?2.7:.68);
  }
  c.save();c.translate(17,-47);c.rotate(-.25);
  diamond(0,0,3.1,16.5,gold);diamond(0,0,11,2.5,gold);
  disc(0,0,7.2,gold);disc(0,0,5.5,'#d03132');diamond(0,0,3,5.2,gold);
  c.restore();
  if(!intro){
    for(let j=0;j<sdk.misses && j<5;j++){
      const yp=-29-j*10,xp=46-j*4.7;
      shape('M'+xp+' '+yp+'l-16 -5 13 1 4 -2Z','#572032');
    }
  }
  for(let j=0;j<=Math.log2(sdk.riskMultiplier);j++)line(-2-j*.43,-20-j*4,2-j*.43,-20-j*4,gold,2);
  const wave=sin(ambient*4)*3;
  shape('M-11 -105Q-27 -111 -38 '+(-103+wave)+'T-74 -104Q-53 '+(-94+wave)+' -35 -98T-11 -100Z','#e92c37');
  line(-11,-109,-10,-99,black,1.3);diamond(-11,-110,1.7,3.4,gold);
  c.restore();
  // Cloak, head wrap, steering arm and rudder.
  ribbon(dt,fold,up);
  c.save();c.translate(-21,-14);c.scale(1,1-fold*.54);
  shape('M-17 0L-6 -12 -4 -22 4 -25 10 -15 5 -10 10 1Z',black);
  disc(0,-27,5.1,black);shape('M-5 -28L5 -30 7 -26 3 -25Z',black);
  line(1,-23,14,-14,black,3.4);line(12,-15,22,-17,black,2.7);
  line(-3,-22,5,-23,red,1.3);c.restore();
  shape('M-50 -23Q-11 -8 36 -17L62 -30Q50 -4 21 -1L-25 0Q-39 -4 -50 -23Z',black);
  shape('M-44 -19Q7 -4 55 -24Q14 -3 -33 -14Z',gold);
  line(-50,-23,-32,-25,black,2);line(-5,-4,39,-9,'#702e3c',1.5);
  diamond(39,-14,3,2.1,gold);
  if(fold>.2){line(-39,-11,-68,1,gold,1.4);shape('M-76 0L-68 -5 -61 1Z',gold);}
  c.restore();
}
function spine(){
  const humps=3, size=min(1,W/1024);
  const move=mod((t-sections[2].start)*121,W+700);
  const x=move-195, y=508;
  for(let i=0;i<humps;i++){
    c.save();c.translate(x-i*214*size,y+sin(t*3-i)*13);c.scale(size,size);
    shape('M-152 40Q-30 -111 167 30L177 120H-170Z','#56243f');
    for(let j=-4;j<=4;j++){
      const q=j*23,v=-35+q*q*.003;
      shape('M'+q+' '+v+'l-15 -21 28 12 7 17Z','#56243f');
      diamond(q+4,v+5,2,3,gold);
    }
    c.restore();
  }
}
function jawX(e){
  if(!e)return px-160*unit;
  const d=t-e.start;
  return px-unit*(104+(1-smooth((d+1.5)/1.5))*285+(e.hit?max(0,d)*125:-smooth(d/e.bite)*87));
}
function jawY(e){
  if(!e)return sea()-42*unit;
  const d=t-e.start;
  return sea()+unit*(68-138*smooth((d+1.29)/1.18)+(e.hit?105*smooth(d/.82):99*smooth((d-.29)/.64)));
}
function leviathan(){
  const e=course.find(e=>e.kind==='fire' && !e.skipped && t>=e.lead && t<e.start+1.04);
  if(!e)return;
  const d=t-e.start,x=jawX(e),y=jawY(e);
  const open=e.hit?.55:1-smooth(abs(d)*(e.elite?6.4:3.3));
  c.save();c.translate(x,y);c.scale(unit,unit);
  if(t-state.recoil<.055)c.rotate(-.14);
  const glowJaw=abs(d)<windowSec || e.hit;
  if(e.elite && d<-.1 && d>-interval){
    // The armoured feint precedes the true gold seam by one measured beat.
    c.translate(0,-32*sin(PI*(-d-.1)/(interval-.1)));
  }
  if(glowJaw)glow(-42,-25,205,'#ffd172ad','#f5a15b50','#fc965800');
  for(let j=0;j<10;j++){
    const a=-j*36-48,b=-67+sin(j*.6+t*2)*12+j*j*2.9;
    shape('M'+a+' '+b+'l-60 -56 24 62 44 27Z','#311835','#ee905f',1.2);
  }
  shape('M-510 165Q-322 -73 -149 -85Q-51 -104 4 -24L0 -9Q-72 -27 -126 13Q-46 18 -4 8Q-9 96 -177 120L-480 188Z',
    wash(-94,116,'#4d2546','#21142e',black),'#ffb065',1.9);
  c.save();c.translate(-116,6);c.rotate(-open*.48);c.translate(116,-6);
  shape('M-200 -29Q-130 -106 -39 -70Q-4 -54 4 -12L-118 8Z','#28162e');
  for(let j=0;j<9;j++){
    const q=-109+j*12;
    shape('M'+q+' '+(-10-j*.72)+'l11 -1 -4 '+(12+rand(j)*13)+'Z','#efb070');
  }
  shape('M-144 0Q-69 -20 4 -15',null,glowJaw?'#fff7bb':'#c9724a',glowJaw?5:2);
  if(e.elite){
    shape('M-197 -84L-122 -105 -77 -85 -37 -85 0 -55 13 -24 -81 -60 -118 -54Z',
      '#40203e','#eea35d',2);
    for(let j=0;j<4;j++)diamond(-128+j*28,-81+j*7,5,8,'#ffb259');
  }
  shape('M-138 -52Q-82 -58 -62 -43Q-90 -17 -138 -52Z',black,'#ac5452',2);
  diamond(-91,-43,14,6,gold);diamond(-90,-43,2,6,black);c.restore();
  for(let i=0;i<6;i++){
    const q=-147-i*34;
    c.beginPath();c.moveTo(q,-68+i*9);c.quadraticCurveTo(q+53,1,q-26,94);stroke('#783951',4);
    diamond(q+10,-27+i*10,4,8,'#ed9459');
  }
  shape('M-112 18Q-52 14 -1 3L-16 27Q-39 40 -99 44Z','#391b36','#b45c47',1.2);
  if(glowJaw){shape('M-96 18Q-44 16 0 2',null,gold,5);diamond(-5,3,7,17,ivory);}
  c.restore();
}
function lineOfFire(){
  const {shot,rope}=state;
  if(!shot && !rope)return;
  const q=shot?clamp((t-shot.at)/.087):1,e=shot?shot.e:rope;
  const x=hullX()-34*unit,y=height()-16*unit;
  const X=mix(shot?.x??x,jawX(e),q),Y=mix(shot?.y??y,jawY(e),q)-sin(q*PI)*21*unit;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+X)/2,(y+Y)/2+unit*(1-tension())*64,X,Y);
  stroke('#411d34',3.8*unit);stroke(gold,2*unit);
  diamond(X,Y,11*unit,3.7*unit,ivory);
}

function crossing(e){
  const x=px+(e.center-t)*speed, y=ground(e.center), half=speed*e.width;
  if(e.skipped || x+half<-35 || x-half>W+100 || t<e.lead)return;
  c.save();c.translate(x,y);
  if(e.kind==='tack'){
    c.scale(half/48,unit);
    shape('M-48 47V-25L-39 -46 -30 -39 -17 -57 -4 -47 8 -51 15 -40 34 -54 47 -31 48 47 25 46V-4Q0 -50 -25 -5V46Z',
      wash(-55,10,'#713145','#31172e',black),'#ffad5c',1.7);
    shape('M-48 -25L-39 -46 -30 -39 -17 -57 -4 -47 8 -51 15 -40 34 -54 47 -31L31 -41 16 -29 -12 -39 -38 -29Z','#ff984c');
    shape('M-41 -9L-32 -31 -23 -24M5 -48L-1 -35 10 -26M33 -43L29 -32 38 -12',null,'#b65a47',2);
    c.restore();
    if(!e.used && !e.done){
      const start=px+(e.start-t)*speed;
      const hot=abs(t-e.start)<windowSec;
      c.save();c.translate(start,ground(e.start));c.scale(unit,unit);
      glow(0,-49,89,hot?'#fff8b7ba':'#ffcb725d','#f7ae5300');
      for(let j=0;j<6;j++){
        const q=j*12;
        c.beginPath();c.moveTo(-64-q,-8+j*2);c.quadraticCurveTo(-8,-11,6+q,-106-6*sin(j+ambient*4));
        stroke(j%2===0?ivory:gold,hot?3:1.55);
      }
      for(let j=0;j<13;j++){
        const q=mod(ambient*1.41+rand(j),1);
        diamond((rand(j+21)-.5)*79+q*53,-q*125,1.6,3.6,gold);
      }
      shape('M-14 -119L0 -135 14 -119M-10 -107L0 -118 10 -107',null,ivory,3.6);
      c.restore();
    }
    return;
  }
  const u=unit, w=2*half;
  // Machinery follows the terrain so the underside keeps a constant clearance.
  const dy=ground(e.far)-ground(e.near);
  c.translate(-half,ground(e.near)-y);
  c.transform(1,dy/w,0,1,0,0);
  c.scale(w/240,u);
  box(0,-90,240,36,'#29162e');
  arcade(0,-183,1,3,'#361c35');
  box(-4,-99,248,9,'#52253c');box(0,-60,240,5,'#eb9752');
  box(4,-192,232,3,'#ffbd72');
  for(let i=0;i<=3;i++){
    const q=i*80;
    box(q-7,-112,14,49,'#21142b');
    diamond(q,-80,4,8,gold);
    if(i!==3)for(let k=0;k<3;k++)diamond(q+20+k*20,-68,1.8,3.2,'#be644a');
  }
  tower(25,-181,.45,'#361c35',true);tower(202,-181,.67,'#361c35');
  shape('M-24 -81L-12 -68 0 -81M-24 -69L-12 -56 0 -69',null,ivory,3);
  c.restore();
}
function instruments(){
  const r=clamp(W/1350,.59,1.4),x=W*.04;
  c.save();c.translate(x,portrait?161:147);c.scale(r,r);
  for(let i=0;i<5;i++){
    const a=i*24;
    shape('M'+a+' 0h20l-4 6h-20Z',sdk.health>i*20?'#ff7563':'#34223b','#ffb082',.75);
  }
  for(let i=0;i<4;i++){
    const a=i*20+3;
    diamond(a,23,6,6,state.wind>i || surge()?gold:'#ffdc962b');stroke(gold,.95);
  }
  if(surge())box(0,35,120*clamp((state.sun-t)/(8*interval)),2,gold);
  c.restore();
  const y=portrait?686:706,a=W*.04,w=W*.92;
  line(a,y,a+w,y,'#efd4b040',1);line(a,y,a+w*t/sdk.duration,y,gold,1.4);
  [0,.22,.48,.78,1].forEach((v,i)=>diamond(a+w*v,y,3,4,i<phase?gold:'#a58277'));
  diamond(a+w*clamp(t/sdk.duration),y,4+sdk.beatPulse*2,7+sdk.beatPulse*3,ivory);
  for(let j=0;j<4;j++)diamond(W/2+(j-1.5)*17,portrait?94:57,4,6,j<phase?gold:'#ffefc849');
}
function paint(dt){
  c.save();
  if(!intro && t-state.hurt<.24){
    const shake=6*(1-(t-state.hurt)/.24);
    c.translate(sin(t*142)*shake,cos(t*132)*shake);
  }
  const scroll=intro?ambient*3:speed*t;
  sky(scroll);desert(scroll);
  if(!intro){
    leviathan();
    for(const e of course) if(e.kind!=='fire') crossing(e);
  }
  wind(scroll);sand();
  if(intro){
    const shade=stops(c.createLinearGradient(0,0,W*.68,0),['#180e28c7','#23132c9f','#25132a00']);
    box(0,0,W,H,shade);
    if(portrait)box(0,0,W,480,wash(0,480,'#110f2844','#21132b8c','#21132b00'));
  }
  skiff(dt);
  if(!intro){
    lineOfFire();particles(dt);
    const hit=clamp(1-(t-state.hurt)*3.9);
    if(hit>0)box(-8,-8,W+16,H+16,'rgba(255,70,49,'+hit*.32+')');
    if(sdk.dropPulse)box(0,0,W,H,'rgba(255,216,143,'+sdk.dropPulse*.25+')');
  }
  c.restore();
  box(0,0,W,H,paper);
  if(!intro) instruments();
}

// Run lifecycle. Practice seeks and any run using the pilot are never ranked.
function syncUI(){
  $('cover').hidden=!intro || !!panel;
  $('scoreboard').hidden=intro||!!panel;
  $('panel').hidden=$('veil').hidden=!panel;
  $('pause').hidden=$('restart').hidden=intro || !!panel;
  $('guide').hidden=!!panel;
  $('auto').setAttribute('aria-pressed',String(sdk.autoPlay));
  $('auto').hidden=!!panel && panel!=='pause';
  $('instructions').hidden=panel!=='help';
  $('stats').hidden=panel!=='end';
  $('home').hidden=intro;
  for(const btn of tiers)btn.setAttribute('aria-pressed',String(btn.dataset.diff===sdk.difficulty));
  const best=sdk.getBestRecord();
  $('bestNum').textContent=best?fmt(best.score):'—';
  if(panel || intro){
    $('cue').textContent='';
    for(const btn of actions){
      btn.classList.toggle('held',false);btn.classList.toggle('charged',false);
    }
  }
}
function show(kind,kicker,heading,button,note=''){
  panel=kind;
  $('kicker').textContent=kicker;
  $('heading').textContent=heading;
  $('primary').textContent=button;
  $('note').textContent=note;
  syncUI();
}
function finish(survived){
  const grade=sdk.computeGrade(sdk.getAccuracy(),survived);
  const result=demo?{best:sdk.getBestRecord()}:sdk.saveRunRecord({grade,longestStagger:state.longest,
    tetherVaults:state.vaults,tetherDrifts:state.drifts,sunSurges:state.surges});
  const rows=[['Score',fmt(sdk.score)],['Personal best',fmt(result.best?.score??0)],['Grade',grade],
    ['Peak risk','×'+sdk.peakMultiplier],['Max combo',sdk.maxCombo],['Stagger chain',state.longest]];
  $('stats').replaceChildren(...rows.map(([label,val])=>{
    const el=document.createElement('div'),b=document.createElement('b');
    b.textContent=val;el.append(b,label);return el;
  }));
  show('end',sdk.difficulty+'  ·  '+(demo?'Unranked':result.isNewBest?'New personal best':'Voyage log'),
    survived?'Landfall':'Lost to the sands','Sail again',
    state.shots+' strikes  ·  '+state.vaults+' tether vaults  ·  '+state.drifts+' tether drifts  ·  '+state.surges+' sun-surges');
}
function title(){
  sdk.pause();sdk.state='ready';sdk.songTime=sdk.pauseSongTime=0;
  intro=true;panel=null;reset();syncUI();
}
function togglePause(){
  if(panel==='help' && intro){panel=null;syncUI();}
  else if(sdk.state==='paused') sdk.resume();
  else if(playing())sdk.pause();
}
function help(){
  if(playing())sdk.pause();
  show('help','Desert caravan','How to sail',intro?'Back':'Resume');
}
function setAuto(v){
  sdk.autoPlay=!!v;
  if(!intro && sdk.autoPlay)demo=true;
  syncUI();
}
function hud(){
  $('score').textContent=String(sdk.score).padStart(6,'0');
  $('risk').textContent='×'+sdk.riskMultiplier;
  $('combo').textContent=sdk.combo>1?sdk.combo+' chain':'';
  const next=course.find(e=>!e.done && !e.used && e.start>t-.2 && t>=e.lead);
  let cue='';
  if(state.anchor)cue='Release at the last pier';
  else if(next)cue=next.kind==='fire'?'Harpoon on gold':next.kind==='tack'?'Tack into the wind':'Hold anchor';
  else if(state.wind===4 && !surge())cue='Sun-surge ready';
  $('cue').textContent=cue;
  actions[1].classList.toggle('held',state.anchor);
  actions[3].classList.toggle('charged',state.wind===4||surge());
}
sdk.on('start',at=>{
  if(at===0||intro||panel==='end')reset(at,at>0);
  intro=false;panel=null;syncUI();
});
sdk.on('pause',()=>show('pause','Desert caravan','Paused','Resume'));
sdk.on('seek',at=>{reset(at,true);syncUI();});
sdk.on('restart',()=>reset());
function frame(now){
  const dt=min(.08,(now-clock)/1000);
  clock=now;
  if(intro||playing()){
    ambient+=dt;
    sdk.tick(dt);
    if(playing()){
      advance(sdk.songTime);
      if(active())hud();
    } else if(sdk.state==='finished')finish(true);
    paint(dt);
  }
  requestAnimationFrame(frame);
}
resize();reset();paint(0);
await sdk.init();
sdk.setDifficulty(sdk.difficulty);
const api=window.__BA_GAME__, snapshot=api.getState;
api.setAutoPlay=setAuto;
api.getState=()=>({...snapshot(),riskMultiplier:sdk.riskMultiplier,peakMultiplier:sdk.peakMultiplier,
  difficulty:sdk.difficulty,wind:state.wind,surge:surge(),phase,staggers:state.shots,
  longestStagger:state.longest,vaults:state.vaults,drifts:state.drifts,surges:state.surges});
$('ba-start-btn').disabled=false;
$('ba-start-btn').onclick=()=>sdk.start();
$('auto').onclick=()=>setAuto(!sdk.autoPlay);
$('guide').onclick=help;
$('primary').onclick=()=>panel==='end'?sdk.restart():togglePause();
$('home').onclick=title;
$('pause').onclick=togglePause;
$('restart').onclick=()=>sdk.restart();
for(const btn of tiers)btn.onclick=()=>{
  sdk.setDifficulty(btn.dataset.diff);reset();syncUI();
};
for(const btn of actions){
  btn.onpointerdown=e=>{
    if(!active())return;
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);action(btn.dataset.act);
  };
  btn.onlostpointercapture=()=>{
    if(btn.dataset.act==='anchor'&&!sdk.autoPlay)anchor(false);
  };
  btn.onclick=e=>{
    if(intro&&!panel)help();
    else if(e.detail===0)action(btn.dataset.act);
  };
}
canvas.onpointerdown=e=>{if(e.button===0)action('fire');};
const keys={Space:'tack',KeyW:'tack',ArrowUp:'tack',KeyS:'anchor',ArrowDown:'anchor',
  KeyD:'fire',ArrowRight:'fire',ShiftLeft:'surge',ShiftRight:'surge',KeyE:'surge'};
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.code;
  if(!keys[k]&&!['KeyP','Escape','KeyR'].includes(k))return;
  e.preventDefault();if(e.repeat)return;
  if(k==='KeyR')sdk.restart();
  else if(k==='KeyP'||k==='Escape')togglePause();
  else if(k==='Space'&&panel)$('primary').click();
  else if(k==='Space'&&intro)sdk.start();
  else action(keys[k]);
});
window.addEventListener('keyup',e=>{
  if(keys[e.code]==='anchor'&&!sdk.autoPlay)anchor(false);
});
window.addEventListener('blur',()=>{
  if(active()&&!sdk.autoPlay){sdk.pause();anchor(false);}
});
syncUI();clock=performance.now();requestAnimationFrame(frame);
