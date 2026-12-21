import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Duel } from './duel.js';
import { Painting } from './painting.js';
import { dot, line, raider, warlord } from './figures.js';

const unit = x => Math.max(0, Math.min(1, x));
function smooth(x) {
  const u = unit(x);
  return u*u*(3-2*u);
}

// All paths are in the same brush units as the ronin. Only the weapon
// about to land gets full pigment during overlapping pickups.
const paths = new Map();
function brush(g, color, d, rim) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  const path = paths.get(d);
  if (rim) {
    g.lineWidth = 3;
    g.strokeStyle = rim;
    g.stroke(path);
  }
  g.fillStyle = color;
  g.fill(path);
}

function flight(g, p, edge, progress) {
  for (const side of [-1,1]) {
    g.save();
    g.scale(1,side);
    brush(g,edge+'59','M-34 2 Q-112 8 -235 4 L-111 3Z');
    brush(g,p.body,'M-93 0 L-114 -12 -138 -11 -127 -4 -144 -4 -142 0Z');
    // A severed leaf peels away on the wind.
    const f = unit((progress-.32)/.39);
    if (f>0 && f<1) {
      g.save();
      g.globalAlpha *= Math.sin(f*Math.PI);
      dot(g,p.body,-46-f*157,8+f*37,11,3,f*4);
      g.restore();
    }
    g.restore();
  }
  line(g,p.body,5,-136,0,-24,0);
  line(g,edge,2,-119,0,-25,0);
  brush(g,edge,'M0 0 L-47 -17 -37 -5 -54 -4 -54 4 -37 5 -47 17Z',p.light);
}

function splitHead(g, age) {
  const u = unit(age/.29);
  g.globalAlpha *= 1-smooth((u-.36)/.64);
  for (const side of [-1,1]) {
    g.save();
    g.translate(-8-u*(side>0?49:84),side*(9+u*54)+47*u*u);
    g.scale(1,side);
    g.rotate(-.16-u*1.46);
    brush(g,'#181511','M0 0 L-44 17 -35 5 -44 4 -30 0 -22 3Z','#bba681');
    g.restore();
  }
}

// Feet extend independently of the wing sweep. The mask, pinions and
// hooked claws remain legible in silhouette against either face of the sun.
function dive(g,p,edge,fold,grip) {
  for (const s of [-1,1]) {
    g.save();
    g.scale(s,1);
    g.save();
    g.rotate(s===1 ? -.18 : .08);
    brush(g,p.body+'88','M12 -32 Q47 -98 15 -241 Q66 -87 28 -23Z');
    brush(g,p.fold,'M24 -56 Q63 -139 38 -201 Q69 -132 24 -56Z');
    g.restore();
    g.save();
    g.translate(14,-7);
    g.rotate(-.82*fold+(s===1?-.27:.14));
    g.scale((1-.28*fold)*(s===1?1.13:.87),1-.08*fold);
    brush(g,p.body,'M-8 6 Q16 -55 83 -36 L156 -73 Q141 -24 84 -4 L30 25Z');
    for (let j=0;j<7;j++) {
      g.save();
      g.translate(38-j*4,-27+j*7);
      g.rotate(j*.115+.06*(j%2));
      g.scale(1-j*.075-.09*(j%2),1);
      brush(g,p.body,'M-12 4 Q39 -3 122 -45 Q99 -16 58 -5 L76 -7 Q51 6 0 14Z');
      brush(g,p.fold,'M0 6 Q40 2 95 -28 Q47 4 0 9Z');
      g.restore();
    }
    g.restore();
    brush(g,p.body,'M0 -58 L12 -72 9 -60 31 -80 23 -44 40 -29 27 17 11 32 0 24Z');
    brush(g,p.fold,'M4 -34 L21 -52 12 -25 30 -30 20 -3Z');
    g.save();
    g.translate(13,s===1?0:14);
    g.rotate(-.87*(1-grip));
    g.scale(1,.45+.55*grip);
    brush(g,p.body,'M-9 -9 L12 -14 19 14 12 11 19 33 2 37 -4 14Z');
    brush(g,edge,'M0 25 L17 22 Q32 34 24 53 L17 39 Q18 56 8 62 Q13 49 6 40 L-5 54 -4 36Z',p.light);
    g.restore();
    brush(g,p.body,'M0 -21 L36 -34 29 0 17 18 0 26Z');
    brush(g,p.light,'M0 -6 L30 -18 20 2 7 7Z');
    brush(g,edge,'M6 0 L23 -10 16 0Z');
    brush(g,p.fold,'M0 1 L10 8 0 34Z');
    g.restore();
  }
}

const stopTime = .055, contactHold = .035, reach = 191;
// Intersections with the blade in its horizontal and raised guards.
function contact(dir, face) {
  return dir ? [dir*reach,-104] : [face*78,-273];
}

class DuelPainting extends Painting {
  render(t) {
    // The song keeps running through hitstop. Keep the judged note in
    // focus for its contact frame, even on an early cut or a spoiled press.
    const next=this.duel.next;
    const struck=this.events.at(-1)?.note;
    this.clock=t;
    this.focus=struck && t<struck.t+contactHold ? struck : next;
    this.bead=null;
    // Turn to meet a side attack only after the follow-through.
    if (next?.dir && t>=next.enter && this.duel.wet && this.last && t-this.last.time>=.32) {
      this.face=next.dir;
    }
    super.render(t);
    if (!this.stamp.hidden && this.last?.note.kind==='tengu') {
      this.stamp.style.left=this.w/2-this.last.face*150*this.scale+'px';
    } else if (!this.stamp.hidden && this.last?.target) {
      this.stamp.style.left=this.w/2-this.last.dir*Math.min(this.w*.36,420*this.scale)+'px';
    }
  }

  reset() {
    super.reset();
    this.tip=this.tail=null;
    this.flare=null;
    this.wave=null;
    this.returns=[];
  }

  effect(e) {
    super.effect(e);
    if (e.type==='cue') return;
    if (e.type==='surge') this.wave=e;
    this.tail=e.from!=null ? this.tip : null;
    this.tip=null;
    if (e.type!=='cut') return;
    this.face=e.face=e.note.guard;
    if (e.deflect) this.returns.push(e);
    if (e.complete) {
      this.flare={time:e.time,gold:e.gold,mark:this.sdk.health/20-1};
      if (e.gold) $('#risk').animate([
        {color:'#9d510b',backgroundColor:'#ffd469',boxShadow:'0 0 12px 5px #edb23c'},
        {backgroundColor:'transparent',boxShadow:'0 0 0 0 transparent'}
      ],{duration:480,easing:'ease-out'});
    }
  }

  // Only the leading weapon leaves a filament. Paint its two ends over
  // the cast so neither a raised sword nor an impact flash hides contact.
  streak(x,y,tx,ty,red) {
    this.bead=[x,y];
    if (this.clock>=this.focus.t) return;
    const g=this.g;
    g.save();
    g.translate(x,y);
    g.rotate(Math.atan2(ty-y,tx-x));
    g.scale(Math.hypot(tx-x,ty-y),1);
    brush(g,red+'bb','M0 -2.6 Q.42 -1 1 0 L0 1.8Z');
    g.restore();
  }

  timing(p) {
    const n=this.focus;
    if (!n || this.clock<n.enter) return;
    const age=this.clock-n.t;
    if (age>=contactHold || (!this.bead && age<0)) return;
    const g=this.g, [tx,ty]=contact(n.dir,n.guard);
    const [x,y]=age>=0 ? [tx,ty] : this.bead;
    const k=Math.max(1,.63/this.scale);
    g.save();
    g.translate(tx,ty);
    g.rotate((n.dir-1)*Math.PI/2);
    g.scale(k,k);
    brush(g,p.body,'M5 -19 L-3 -2 -1 -3 -4 0 6 18 3 9 10 16 2 0 9 -16 4 -10Z',p.light);
    line(g,p.body,1.2,1,-16,-6,0,1,14);
    g.restore();
    g.save();
    g.translate(x,y);
    g.scale(k,k);
    dot(g,'#7d1b10',0,0,9);
    dot(g,'#fff3d3',0,0,8);
    dot(g,'#f33112',0,0,6.5);
    dot(g,'#ffdd9c',-1.8,-2.4,2.5,1.6,-.55);
    g.restore();
  }

  threat(n,t,p,impact,age=0) {
    const {g,duel,scale}=this;
    const active=!impact && n===this.focus;
    if (impact && n===this.focus && this.clock<n.t) return;
    if (active) t=this.clock;
    const away=unit(age/.32);
    const through=impact==='wound' ? 1 : impact || duel.pending ? 0 : unit((t-n.t)/duel.window)**2;
    const range=this.w/(2*scale);
    const u=unit((t-n.enter)/(n.t-n.enter));
    const face=n.guard;
    const [tx,ty]=contact(n.dir,face);
    const edge=p.red;
    g.save();
    g.lineJoin='round';
    g.globalAlpha=impact ? 1-smooth(away) : (n.follow ? 1 : smooth((t-n.enter)/.12))*(active?1:.69);
    if (n.kind==='tengu') {
      // The shadow appears off-axis. A false dive folds back for a breath
      // before the talons commit. Rotate around the extended leading claw.
      const bank=n.feint ? -face : face;
      const plunge=n.feint ? .55*smooth(u/.38)-.32*smooth((u-.38)/.24)+.77*smooth((u-.62)/.38) : u**1.85;
      const size=.8+.2*plunge;
      const x=tx+bank*(1-plunge)*Math.min(225,range*.42)+away*102;
      const y=ty+(this.h*.26/scale-this.base/scale-ty)*(1-plunge)+through*90-away*132;
      if (active) this.streak(x,y,tx,ty,edge);
      g.translate(x,y);
      g.scale(bank*size,size);
      g.rotate(.68-.31*plunge+away*1.5);
      g.translate(21,-76);
      dive(g,p,edge,smooth(u)*(1-away),1-away);
    } else if (n.kind==='arrow') {
      const left=1-u**1.5;
      const x=tx+n.dir*((range-268)*left-through*120), y=ty-left*54;
      if (active) this.streak(x,y,tx,ty,edge);
      g.translate(x,y);
      g.scale(-n.dir,1);
      g.rotate(.11);
      if (impact) splitHead(g,age);
      else flight(g,p,edge,u);
    } else {
      const oni=n.kind==='oni', boss=n.kind==='phantom';
      const armored=(oni && !duel.broken.has(n)) || boss;
      const size=boss?1.29:oni?1.19:1;
      const run=unit(u/.68);
      const lunge=n.follow ? 1-Math.sin(Math.PI*u)**.72 : unit((u-.6)/.4);
      const stride=n.follow ? .55+.45*lunge : .55*(1-(1-run)**1.25)+.45*lunge**1.62;
      const travel=Math.max(92,range-330*size-100);
      const sy=size*(.94-lunge*.025);
      const bob=Math.cos(stride*38)*3+lunge*(112+ty/sy-3*Math.cos(38));
      const angle=(lunge-1)*.7;
      const sx=size*(1+lunge*.065);
      const tipX=sx*(8+161*Math.cos(angle)+6*Math.sin(angle));
      const tipY=sy*(-106+bob+161*Math.sin(angle)-6*Math.cos(angle));
      const retreat=n.follow ? 120*Math.sin(Math.PI*u)**.65 : travel*(1-stride);
      const distance=reach+169*1.065*size+retreat-through*124+away*154;
      if (n.dir) {
        const x=n.dir*distance, y=-away*70;
        if (active) this.streak(x-n.dir*tipX,y+tipY,tx,ty,edge);
        g.translate(x,y);
        g.scale(-n.dir,1);
        g.rotate(-away*.67);
      } else {
        // The Phantom dives from high guard, pivoting about the sword tip.
        const x=tx+face*150*(1-u), y=ty-(1-u)*185+through*90-away*110;
        if (active) this.streak(x,y,tx,ty,edge);
        g.translate(x,y);
        g.scale(-face,1);
        g.rotate(1.23+away);
        g.translate(-tipX,-tipY);
      }
      g.scale(sx,sy);
      raider(g,p,t,stride,lunge,bob);
      g.translate(0,bob);
      if (oni || boss) warlord(g,p,t,armored,boss);
      g.translate(8,-106);
      g.rotate(angle);
      brush(g,edge,'M45 5 Q123 7 161 -6 Q139 11 95 12 L45 12Z');
    }
    g.restore();
  }

  // Run inside the katana transform before the steel is painted. The
  // previous wet tip is the dry end, the moving blade is the only bright end.
  ribbon(g,world,t) {
    const local=world.inverse().multiply(g.getTransform());
    const tip=local.transformPoint({x:145,y:-14});
    // Turning to face the next attack must not drag the spent end across it.
    if (this.duel.wet && this.face===this.last.face) this.tip=tip;
    const age=t-this.last.time;
    if (!this.tail || age>=.21) return;
    const {x,y}=this.tail;
    const low=y>-200 && tip.y>-200;
    const cx=low ? 0 : (x+tip.x)*.5+Math.sign(x+tip.x)*76;
    const cy=low ? 12 : Math.min(y,tip.y)-38;
    g.save();
    g.setTransform(world);
    g.globalAlpha=.9*(1-smooth((age-stopTime)/.155));
    const dx=tip.x-cx,dy=tip.y-cy;
    const length=Math.max(1,Math.hypot(dx,dy));
    for (const [width,color] of [[9,'#c48626'],[5,'#ffcf61'],[1.6,'#fff4bf']]) {
      g.beginPath();
      g.moveTo(x,y);
      g.quadraticCurveTo(cx,cy,tip.x,tip.y);
      const w=width/length;
      g.lineTo(tip.x-dy*w,tip.y+dx*w);
      g.quadraticCurveTo(cx,cy,x,y);
      g.fillStyle=color;
      g.fill();
    }
    g.restore();
  }

  margins(t,p,pulse) {
    super.margins(t,p,pulse);
    if (!this.flare) return;
    const u=unit((t-this.flare.time)/.47);
    if (u>=1) return;
    const {g,flare}=this, {x,y,r}=this.seal();
    g.save();
    g.translate(x,y);
    g.scale(r/25,r/25);
    // Gild the restored slash, or sweep across all five for a full-health bonus.
    for (let j=0;j<5;j++) {
      if (!flare.gold && j!==flare.mark) continue;
      const f=flare.gold ? (u-j*.075)/.7 : u;
      if (f<0 || f>=1) continue;
      g.save();
      g.translate(j*24-158,0);
      g.globalAlpha=1-smooth((f-.34)/.66);
      g.shadowColor='#ffa718';
      g.shadowBlur=9;
      g.rotate(.28);
      brush(g,'#ffce51','M-10 16 L4 -19 5 -14 12 -17 0 13 -1 9Z','#9d5a12');
      line(g,'#fff6c7',2,-6,12,7,-15);
      for (let i=0;i<5;i++) {
        g.rotate(2.4);
        dot(g,i%2?'#a36711':'#ffcb49',11+f*(19+i*3),0,5*(1-f),2,.4);
      }
      g.restore();
    }
    g.restore();
  }

  accents(t,p) {
    const {g}=this;
    this.returns=this.returns.filter(e=>t-e.time<.52);
    for (const e of this.returns) {
      if (this.clock<e.note.t) continue;
      const age=Math.max(0,t-Math.max(e.time,e.note.t));
      const range=this.w/(2*this.scale);
      const f=unit((age-.035)/.37);
      const distance=-reach+(range+320)*f;
      const strike=.035+.37*(2*reach+180+Math.max(92,range-430)*.55)/(range+320);
      if (e.target) {
        g.save();
        const hit=unit((age-strike)/.19);
        g.translate(-e.dir*hit*128,-hit*67);
        this.threat(e.target,e.time+Math.min(age,strike),p,'pierced',hit*.32);
        g.restore();
      }
      g.save();
      g.scale(-e.dir,1);
      g.translate(distance,contact(e.dir,e.face)[1]-14*Math.sin(f*Math.PI));
      g.globalAlpha=1-smooth((age-.32)/.16);
      brush(g,'#ef822e99','M0 0Q-77 -10 -350 3Q-81 3 0 6Z');
      line(g,'#ffd565',2,-245,2,0,0);
      flight(g,p,p.red,1);
      g.restore();
    }
    if (this.wave && t-this.wave.time<.71) {
      const u=unit((t-this.wave.time)/.71);
      // Carry the displaced cast out on the leading edge of the wash.
      if (u<.39) for (const n of this.wave.targets) {
        g.save();
        g.translate(n.dir*u*430,-u*220);
        this.threat(n,this.wave.time,p,'swept',u*.82);
        g.restore();
      }
      const radius=72+(this.w/this.scale*.64)*(1-(1-u)**2);
      g.save();
      g.translate(0,-100);
      g.globalAlpha=1-smooth((u-.48)/.52);
      // Split the sweeping crescent into uneven bristles. Both tips
      // taper to nothing as the sword accelerates out of the drawing.
      g.rotate(-.16);
      for (let j=0;j<12;j++) {
        const wide=j===0?24:j===1?11:j===2?4:1.8;
        const offset=j<3 ? j*3 : Math.sin(j*19)*24;
        g.fillStyle=j===0?p.body:j===1?p.red:j===2?'#fff2b5':j%2?p.gold:p.body;
        g.beginPath();
        for (let i=0;i<=144;i++) {
          const f=Math.min(i,144-i)/72;
          const a=Math.PI*(.99+u*.4+.015*j+f*(1.76-.025*j));
          const width=wide*Math.sin(Math.PI*f)**.8;
          const dr=offset+(i<72?width:-width)+1.7*Math.sin(i*13+j);
          g.lineTo((radius+dr)*Math.cos(a),(88+u*193+dr)*Math.sin(a));
        }
        g.fill();
      }
      for (let i=0;i<60;i++) {
        const a=i*2.39;
        dot(g,i%3?p.body:p.gold,Math.cos(a)*(radius+62*Math.sin(i)),Math.sin(a)*(98+u*213)-30,3+i%8,1.8,a);
      }
      g.restore();
    }
    if (this.focus && this.focus!==this.duel.next && this.clock<this.focus.t)
      this.threat(this.focus,this.clock,p);
    this.timing(p);
  }

  landscape(t,wind,shade,p,pulse) {
    super.landscape(t,wind,shade,p,pulse);
    const {g,last:e}=this;
    if (e?.type!=='cut' || !(shade>.5 || e.complete)) return;
    const age=unit((t-e.time-stopTime)/.24);
    if (age>=1) return;
    const [x,y]=contact(e.dir,e.face);
    g.save();
    g.translate(this.w/2+x*this.scale,this.base+y*this.scale);
    g.scale(this.scale*(e.dir||e.face),this.scale);
    g.globalAlpha=.55*(1-age)**2;
    // Short, unequal branches, hairline at both ends, beneath the cast.
    for (const side of [-1,1]) {
      g.save();
      g.scale(side*(side===1?1:.56),side===1?1:.63);
      brush(g,'#d3953e','M0 0 L35 -33 58 -36 84 -70 107 -74 157 -112 109 -71 86 -66 60 -32 36 -31Z');
      line(g,'#a34a25',1.3,83,-68,90,-91,111,-120);
      g.restore();
    }
    g.restore();
  }

  slash(e,age,p,storm) {
    if (age>.32 || this.clock<e.note.t) return;
    if (e.type==='wound') {
      const g=this.g;
      g.save();
      g.globalAlpha=1-age/.32;
      for (let j=1;j<39;j++) {
        const r=(.17+age*3)*(39+j*4);
        dot(g,p.red,Math.cos(j*13)*r,-104+Math.sin(j*13)*r*.53,j%7+2,1.7,j*13);
      }
      g.restore();
      return;
    }
    const g=this.g;
    const [x,y]=contact(e.dir,e.face);
    const ink=storm || e.complete ? '#bd8940' : p.body;
    g.save();
    g.translate(x,y);
    g.scale(e.dir||e.face,1);
    if (age<.3) {
      const u=age/.3;
      g.save();
      g.rotate((e.dir?0:-1.21)-u*.38);
      g.globalAlpha=.68*(1-u)**2;
      if (e.from===null) {
        brush(g,ink,'M-38 107 Q53 18 -11 -100 Q66 9 -38 107Z');
      } else {
        // Linked cuts carry a longer dry-brush return toward the old guard.
        g.scale(1,e.from===0?-1:1);
        brush(g,ink,'M-156 135 Q61 88 -11 -100 Q73 91 -156 135Z');
        brush(g,ink,'M-88 120 Q42 64 18 -23 Q49 63 -88 120Z');
      }
      line(g,ink,1.5,-12,86,12,46,19,22,20,-2,14,-38);
      g.restore();
    }
    const flight=unit(age/.3);
    if (e.clash) {
      g.save();
      g.globalAlpha=1-smooth(age/.28);
      for (let j=0;j<24;j++) {
        g.rotate(2.39);
        const d=15+age*(210+(j%6)*85);
        line(g,j%3?'#ffb332':'#fff4c5',2.8,d,0,d+22,1);
        if (j%4===0) line(g,p.red,7,d+5,-3,d+17,3);
      }
      g.restore();
    }
    const fade=(e===this.last ? 1 : .12)*(1-unit(age/.21));
    for (let i=0;i<29;i++) {
      const a=i*2.4+e.note.t;
      const r=(23+91*Math.sin(i*42)**4)*(.12+.88*flight);
      const sz=1.1+3.6*Math.sin(i*13)**6;
      g.globalAlpha=fade*(.78-.48*flight);
      dot(g,ink,r*(Math.cos(a)+.3),r*(Math.sin(a)-.5)+flight**2*25,sz*1.65,sz*.55,a);
    }
    if (e===this.last && age<.065) {
      const k=1-smooth(age/.065);
      g.globalAlpha=k;
      g.scale(.55+.45*k,.55+.45*k);
      g.rotate(-.24);
      brush(g,'#ffcc58','M-38 0 L-5 -4 0 -30 4 -4 40 0 4 4 0 30 -4 4Z');
      dot(g,'#fff5c5',0,0,8,6);
    }
    g.restore();
  }
}

const $ = selector => document.querySelector(selector);
const startButton = $('#ba-start-btn');
const valley = new Image();
valley.src = 'valley.png';
const read = async path => {
  const response = await fetch(path);
  if (!response.ok) throw Error(path);
  return response.json();
};

async function boot() {
  const [manifest,analysis,design] = await Promise.all([
    read('../manifest.json'), read('../analysis.json'),
    read('../design/blueprint.json').catch(()=>null), valley.decode()
  ]);
  const sdk = new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest });
  await sdk.init();
  const api = window.__BA_GAME__;
  const zh = sdk.lang === 'zh';
  const tr = (en,cn) => zh ? cn : en;
  const field = $('#field'), veil = $('#veil'), pause = $('#pause');
  let help = false, sound = true, pat = null, whistle = null;
  let previousState = '', busy = false;

  // A band-limited hiss climbs to the arrowhead. Keep its source so a
  // successful interception or a transport change really cuts the sound.
  function hush() {
    whistle?.stop();
    whistle = null;
    pat = null;
  }
  function rustle(length,from,to,volume,q=1) {
    const c = sdk.audioCtx;
    if (c?.state !== 'running' || !sdk.fx.noiseBuffer) return null;
    const t = c.currentTime, src = c.createBufferSource();
    src.buffer = sdk.fx.noiseBuffer;
    src.loop = true;
    const f = c.createBiquadFilter(), level = c.createGain();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(from,t);
    f.frequency.exponentialRampToValueAtTime(to,t+length);
    f.Q.value = q;
    level.gain.setValueAtTime(.001,t);
    level.gain.linearRampToValueAtTime(volume,t+length*(q>3?.85:.18));
    level.gain.exponentialRampToValueAtTime(.001,t+length);
    src.connect(f).connect(level).connect(c.destination);
    src.start(t); src.stop(t+length+.01);
    return src;
  }
  function feedback(e) {
    art.effect(e);
    if (!sound) return;
    const fx = sdk.fx;
    if (e.type === 'cue') {
      if (e.note.kind === 'arrow') {
        whistle = rustle(Math.max(.05,e.note.t-e.time+.09),690,3350,.135,11);
      } else if (e.note.kind === 'tengu') {
        fx.playWhoosh(.13,.32);
        rustle(.12,1600,330,.08);
      } else rustle(.17,740,230,.09);
      return;
    }
    if (e.type === 'air') return fx.playWhoosh(.115,.18);
    hush();
    if (e.type === 'wound') {
      fx.playDamage(.17);
      rustle(.24,2150,280,.16);
      return;
    }
    if (e.type==='surge') {
      fx.playDrum(56,.27);
      fx.playWhoosh(.24,.58);
      fx.playChime(5,.12);
      return;
    }
    if (e.clash) {
      rustle(.19,5400,1300,.18,5);
      fx.playChime(6,.135);
    }
    if (e.deflect) fx.playWhoosh(.17,.28);
    fx.playDrum(e.complete || !e.dir ? 72 : 90, .19);
    fx.playSlash(.14);
    pat = e.time+stopTime;
    if (e.complete) fx.playChime(e.gold ? 4 : 2,.08);
  }
  const duel = new Duel(sdk,feedback);
  const art = new DuelPainting(field,valley,duel,$('#stamp'),$('#combo'));
  const levels = [...document.querySelectorAll('#levels button')];
  let practice=false, result=null;
  function choose(id) {
    if (sdk.state!=='ready') return;
    duel.configure(id);
    for (const button of levels) button.setAttribute('aria-pressed',button.dataset.diff===sdk.difficulty);
    const pb=sdk.getBestRecord();
    $('#best b').textContent=pb ? pb.score.toLocaleString()+'  ·  '+pb.grade : '—';
  }
  for (const button of levels) button.onclick=()=>choose(button.dataset.diff);
  choose(sdk.difficulty);
  const pointers = new Map();
  function dropGrip() {
    pointers.clear();
    duel.releaseAll();
  }
  function reset(time) {
    hush();
    dropGrip();
    duel.reset(time);
    practice=!!time || sdk.autoPlay;
    result=null;
    art.reset();
    sdk.beatPulse = sdk.dropPulse = 0;
    help = false;
  }
  sdk.on('start', time => {
    if (previousState !== 'paused' || !time) reset(time);
    if (time>0 && previousState!=='paused') {
      const next = events => {
        const index = events.findIndex(e=>e.t>=time);
        return index<0 ? events.length : index;
      };
      sdk.nextBeatIdx=next(analysis.beats);
      sdk.nextDropIdx=next(analysis.drops);
    }
    sync();
  });
  sdk.on('pause', () => { hush();dropGrip();sync(); });
  sdk.on('seek', time => {
    reset(time);
    sdk.combo = 0;
    if (sdk.state==='failed' || sdk.state==='finished') {
      sdk.state='paused';
      sdk.health=100;
    }
    sync();
  });
  sdk.on('restart', () => reset(0));
  const rawState = api.getState;
  api.getState = () => ({...rawState(), strokes:duel.strokes, difficulty:sdk.difficulty,
    phase:sdk.getIntensityPhase().tier, riskMultiplier:sdk.riskMultiplier, peakMultiplier:sdk.peakMultiplier,
    charge:duel.charge, surges:duel.surges, swept:duel.swept, perfectPct:duel.perfectPct,
    deflectKills:duel.deflectKills, armorBreaks:duel.armorBreaks, grade:result?.grade,
    counts:{PERFECT:duel.clean,GREAT:sdk.hits-duel.clean,GOOD:0,MISS:sdk.misses}});
  api.setAutoPlay = enabled => {
    dropGrip();
    sdk.autoPlay = !!enabled;
    if (sdk.autoPlay && sdk.state!=='ready') practice=true;
    $('#auto').setAttribute('aria-pressed',sdk.autoPlay);
  };
  api.setAutoPlay(sdk.autoPlay);

  if (zh) {
    document.documentElement.lang='zh';
    document.title=manifest.titleZh;
    $('h1').textContent=manifest.titleZh;
    $('.eyebrow').textContent=manifest.genreZh;
    $('#guide span').textContent='出刀要诀';
    $('#ba-start-btn span').textContent='开战';
    $('#auto span').textContent='自动演奏';
    document.querySelectorAll('#directions span').forEach((el,i)=>el.textContent=['左斩','上挑','右斩','居合月涌'][i]);
    $('#best span').textContent='个人最佳';
    $('#levels').setAttribute('aria-label','难度');
    levels.forEach((el,i)=>el.querySelector('span').textContent=['标准','大师','超频'][i]);
    $('#title-return').textContent='更改难度';
    document.querySelectorAll('#results label').forEach((el,i)=>el.textContent=['完美率','反射击杀','破甲','最高倍率'][i]);
  }
  $('#tag').textContent=(design||manifest)[tr('tagline','taglineZh')];
  function finish() {
    // Only a continuous manual run is eligible, even after toggling Auto off.
    const grade=sdk.computeGrade(sdk.getAccuracy(),sdk.health>0);
    result={grade,perfectPct:duel.perfectPct,deflectKills:duel.deflectKills,
      armorBreaks:duel.armorBreaks,peakMultiplier:sdk.peakMultiplier,strokes:duel.strokes,
      surges:duel.surges,swept:duel.swept};
    if (!practice && sdk.score>0) result.isNewBest=sdk.saveRunRecord(result).isNewBest;
    $('#rank').textContent=tr('Rank ','评级 ')+grade;
    const values=[result.perfectPct+'%',result.deflectKills,result.armorBreaks,'×'+result.peakMultiplier];
    document.querySelectorAll('#results strong').forEach((el,i)=>el.textContent=values[i]);
  }
  function sync() {
    const state = previousState = sdk.state;
    const ready = state === 'ready', paused = state === 'paused';
    const ended = state === 'finished' || state === 'failed';
    document.body.dataset.state = state;
    $('#cover').hidden = !ready;
    $('#opening').hidden = !ready || help;
    $('#restart').hidden = ready;
    $('#tally').hidden=ready || ended || paused;
    $('#title-return').hidden=!(ended || paused);
    $('#results').hidden=$('#rank').hidden=!ended;
    if (ended && !result) finish();
    pause.hidden = ready || ended;
    pause.setAttribute('aria-label',paused ? 'Resume':'Pause');
    pause.title = paused ? tr('Resume (P)','继续 (P)') : tr('Pause (P)','暂停 (P)');
    veil.hidden = !help && !paused && !ended;
    if (veil.hidden) return;
    $('#directions').hidden = ended;
    $('h2').textContent = help ? tr('How to play','出刀要诀') : paused ? tr('Duel paused','暂歇')
      : state==='failed' ? tr('The scroll tears','断卷') : tr('The ink settles','收笔');
    $('#rule').textContent = ended
      ? tr(`${sdk.hits} cuts  ·  ${duel.strokes} full strokes  ·  ${sdk.score.toLocaleString()} points`,
           `命中 ${sdk.hits} 刀　连笔 ${duel.strokes} 次　得分 ${sdk.score.toLocaleString()}`)
      : tr('Cut as the red streak closes. Tap left, centre or right on touch. Strike an Oni twice on successive beats. A Perfect arrow (±45 ms) returns for triple points and pierces an opposite raider.',
           '朱线收尽时迎击。触屏点左、中、右分别左斩、上挑、右斩。鬼武士须连斩两拍。完美挡箭（±45 毫秒）可反射贯穿对侧敌人，得三倍分。');
    $('#link').textContent = ended
      ? tr(`Best combo ${sdk.maxCombo}  ·  Accuracy ${sdk.getAccuracy()}%`,`最高连击 ${sdk.maxCombo}　命中率 ${sdk.getAccuracy()}%`)
      : tr('Hold each cut until you press the next direction. Link all three to restore a mark or earn gold at full health. Lift and tap again to repeat a side.',
           '按住上一键，按下新键再松手。三向连成一笔可补回一道血墨，满血时得金印加分。同侧须松开重按。');
    $('#arts').textContent=ended
      ? practice ? tr('Practice · Record unchanged','演练 · 不计入纪录') : result.isNewBest ? tr('New personal best','刷新个人最佳') : ''
      : tr('Perfect cuts and strokes fill the four petals. Tap the seal or press S, ↓ or Shift to sweep the field and double your multiplier up to ×8. A wound resets it.',
           '完美出刀与连笔积蓄花瓣。四瓣满时点印，或按 S、↓、Shift 发动居合月涌，清场并翻倍至最高八倍。受伤后倍率归一。');
    $('#continue').textContent = help ? tr('Back to title','返回题画') : paused ? tr('Resume','继续') : tr('Duel again','再战');
  }
  async function begin(restart=false) {
    if (busy) return;
    busy=true;
    try {
      if (restart) await sdk.restart();
      else if (sdk.state==='paused') await sdk.resume();
      else await sdk.start(sdk.state==='ready' ? sdk.songTime : 0);
    } finally { busy=false; }
  }
  function togglePause() {
    if (help) { help=false;sync(); }
    else if (sdk.state==='playing') sdk.pause();
    else if (sdk.state==='paused') begin();
  }
  $('#guide').onclick=()=>{ help=true;sync();$('#continue').focus({preventScroll:true}); };
  $('#continue').onclick=()=>help ? togglePause() : begin();
  $('#auto').onclick=()=>api.setAutoPlay(!sdk.autoPlay);
  $('#restart').onclick=()=>begin(true);
  $('#title-return').onclick=()=>{
    if (sdk.state==='playing') sdk.pause();
    sdk.state='ready';
    sdk.songTime=sdk.pauseSongTime=0;
    reset(0);
    choose(sdk.difficulty);
    sync();
  };
  pause.onclick=togglePause;
  startButton.onclick=()=>begin();
  $('#audio').onclick=()=>{
    sound=!sound;
    $('#audio').setAttribute('aria-pressed',sound);
    $('#audio').title=sound ? tr('Mute','静音') : tr('Unmute','开启声音');
    if (!sdk.analyser) return;
    if (sound) sdk.analyser.connect(sdk.audioCtx.destination);
    else { hush();sdk.analyser.disconnect(); }
  };

  // Sample the same transport as tick(), without quantising key-downs to frames.
  function now() {
    return !sdk.useSyntheticClock && sdk.audioCtx?.state==='running'
      ? sdk.audioCtx.currentTime-sdk.startCtxTime : performance.now()/1000-sdk.fallbackStart;
  }
  function strike(key,dir) {
    if (sdk.state!=='playing' || sdk.autoPlay) return;
    const t=now();
    duel.update(t);
    if (dir==='surge') duel.surge(t);
    else if (sdk.state==='playing') duel.press(key,dir,t);
  }
  const keys = { KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1,KeyW:0,ArrowUp:0,Space:0,KeyS:"surge",ArrowDown:"surge",ShiftLeft:"surge",ShiftRight:"surge" };
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey || !(e.code in keys || ['KeyP','Escape','KeyR'].includes(e.code)))return;
    if (e.code==='Space' && sdk.state!=='playing' && e.target?.closest?.('button')) return;
    e.preventDefault();
    if(e.repeat)return;
    if(e.code==='Escape'||e.code==='KeyP')return togglePause();
    if(e.code==='KeyR')return begin(true);
    if(e.code==='Space' && sdk.state!=='playing')return help ? togglePause() : begin();
    strike(e.code,keys[e.code]);
  });
  window.addEventListener('keyup',e=>duel.lift(e.code));
  const zone = e => {
    const {x,y,r}=art.seal();
    if (Math.hypot(e.clientX-x,e.clientY-y)<Math.max(24,r*1.25)) return 'surge';
    return e.clientX<innerWidth/3 ? -1 : e.clientX>innerWidth*2/3 ? 1 : 0;
  };
  field.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse' || sdk.state!=='playing' || e.button!==0 || sdk.autoPlay)return;
    e.preventDefault();
    field.setPointerCapture(e.pointerId);
    const key='p'+e.pointerId;
    pointers.set(e.pointerId,key);
    strike(key,zone(e));
  });
  // A mouse only emits pointerdown for its first depressed button. Use
  // individual mouse events so either button can hand off to the other.
  field.addEventListener('mousedown',e=>{
    if((e.button!==0 && e.button!==2) || sdk.state!=='playing' || sdk.autoPlay)return;
    e.preventDefault();
    strike('mouse'+e.button,zone(e));
  });
  window.addEventListener('mouseup',e=>duel.lift('mouse'+e.button));
  field.oncontextmenu=e=>e.preventDefault();
  function release(e) {
    duel.lift(pointers.get(e.pointerId));
    pointers.delete(e.pointerId);
  }
  field.onpointerup=field.onpointercancel=field.onlostpointercapture=release;
  window.addEventListener('blur',dropGrip);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && sdk.state==='playing')sdk.pause();
  });
  window.addEventListener('resize',()=>art.resize());
  startButton.disabled=false;
  sync();
  let last=performance.now();
  function frame(ms) {
    sdk.tick(Math.min(.1,(ms-last)/1000));
    last=ms;
    if(sdk.state==='playing'){
      duel.update(sdk.songTime);
      if(pat!==null && sdk.songTime>=pat) {
        rustle(.054,1250,320,.11);
        pat=null;
      }
    }
    if(previousState!==sdk.state)sync();
    if (sdk.state==='playing') {
      const score=sdk.score.toLocaleString();
      if ($('#score').textContent!==score) $('#score').textContent=score;
      const risk='×'+sdk.riskMultiplier;
      if ($('#risk').textContent!==risk) $('#risk').textContent=risk;
    }
    art.render(sdk.state==='ready'?ms/1000:sdk.songTime);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
boot().catch(err=>{
  console.error(err);
  $('#tag').textContent='Could not load the scroll. Open the game from BeatHub and reload.';
});
