// Distances are drawing units, angles are clockwise degrees, time is measured beats.
export const radii = [155, 211, 267];
export const speeds = [30, 22.5, 18];
export const rad = Math.PI / 180;
export const point = (a, r) => [Math.cos(a * rad) * r, Math.sin(a * rad) * r];
export const clamp = (x, lo=0, hi=1) => Math.max(lo, Math.min(hi,x));
export const delta = (a,b) => ((a-b+540)%360+360)%360-180;
const ease = t => t*t*(3-2*t);
const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
function segmentDistance(p,a,b){
  const x=b[0]-a[0], y=b[1]-a[1];
  const t=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1));
  return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-y*t);
}
export function beatAt(beats,t){
  let l=0,h=beats.length-1;
  while(h-l>1){const m=(l+h)>>1;if(beats[m].t<=t) l=m;else h=m;}
  return l+(t-beats[l].t)/(beats[h].t-beats[l].t);
}
export function speed(lane,b){return speeds[lane]*(b>=118?1.25:1)}
export function gap(e,b){
  const offset=e.moving?(e.lane===2?-1:1)*56:0;
  return radii[e.lane]+offset*ease(clamp((e.at-b-1.03)/.92));
}
export function angleOf(e,b){return e.angle+(e.at-b)*e.travel}

// The controller and the pilot evaluate identical, time-dependent geometry.
function contactAt(e,b,a,r){
  if(e.kind==='flare')return b>=e.at&&b<e.at+2&&Math.abs(r-radii[e.lane])<23;
  const q=angleOf(e,b);
  if(e.kind==='spoke')return Math.abs(delta(a,q))*rad*r<12&&Math.abs(r-gap(e,b))>20;
  return dist(point(a,r),point(q,radii[e.lane]))<19;
}

// A playable reference course. Each digit is a ring after that beat's input.
// Patterns are timed from bar downbeats, including the shortened pickup bar.
export function compose(analysis,scale){
  const {beats,sections,drops}=analysis;
  const nearest=t=>Math.round(beatAt(beats,t));
  const drop=nearest(drops[0].t),twins=nearest(sections[2].start);
  const verse=nearest(sections[3].start), storm=nearest(analysis.meta.duration*.78);
  const phrases=[
    '12211221','10011001','12211001', '10011221','12211001','10011001','12211221',
    '12211001','10011221','12211001','10011221','12211221','10011001','12211001',
    '10011221','12211001','10011001','12211221'
  ];
  const course=Array.from('1110001121'+phrases.join(''),Number);
  // Some phrases hold the outside ring over the bar line, then require
  // two consecutive shifts. The downbeat lock uses the arrival lane.
  for(const i of [34,42,58,66,90,114,122,138])course[i-1]=course[i-2];
  for(const i of [82,98,122,130,138])course[i+3]=course[i+1];
  const path=[-137];
  for(let i=0;i<course.length;i++)path.push(path[i]+speed(course[i],i));
  const heading=b=>{const i=Math.floor(b);return i<0?path[0]+22.5*b:path[i]+(b-i)*speed(course[i],i)};
  const events=[];
  function put(kind,at,lane,travel=0,extra={}){
    const advance=kind==='flare'?2:kind==='mine'?2.35:2.05;
    events.push({kind,at,lane,travel:travel*scale.speedMult,show:at-advance,
      angle:heading(at),...extra});
  }
  const mine=(at,lane)=>put('mine',at,lane,11);
  const spoke=at=>put('spoke',at,course[at-1],18,{moving:at>=storm});
  const relay=(at,pair=false)=>put('relay',at,course[at-1],0,{pair});
  mine(4,1);mine(7,0);mine(8.7,1);mine(10,2);
  for(let start=10;start<=146;start+=8){
    const a=course[start+1], c=course[start+5];
    const late=start>=twins, quiet=start>=verse && start<storm-4;
    const bar=beats[start].bar, hold=course[start+3]===a;
    if(start>10 && (start<drop||quiet||start===146))mine(start,course[start-1]===1?course[start-2]:1);
    if(course[start-1]!==1)mine(start+.76,course[start-1]);
    if(hold)mine(start+4.75,a);
    relay(start,late);
    if(late) relay(start+2,true);
    if(start>=146){mine(148,1);mine(149.65,2);break}
    relay(start+4);
    if(start>=drop && !quiet)spoke(start);
    if(start>=drop && (bar%4===0 || late) && !quiet) spoke(start+2);
    else mine(start+2,1);
    mine(start+4,hold?2-a:a);
    // This fast mine trails the pivot. A shift clears it without spending charge,
    // while the swept line from the captured satellite can intersect it.
    put('mine',start+5.38,1,54,{sweep:true});
    if(start>=drop && (!quiet || bar%4===0))spoke(start+6);
    if(start>=storm-4 || scale.id!=='standard')mine(start+6,2-c);
    if(scale.id==='overclock')mine(start+3.7,hold?1:2-a);
    if(start>=storm-4 && scale.id!=='standard')mine(start+2,2-a);
    if(start>=74){
      put('flare',start+1.5,hold?1:2-a);
      if(start>=storm-4){
        put('flare',start+5.5,2-c);
        mine(start+2,1);mine(start+6,1);
      }
    }
  }
  events.sort((a,b)=>a.show-b.show);
  return {events,course,heading,storm};
}

export class Flight {
  constructor(sdk, signal){
    this.sdk=sdk;
    this.signal=signal;
    this.beats=sdk.analysis.beats;
    this.scale=sdk.getDifficultyScale();
    this.window=Math.round(120*this.scale.windowScale)/1000;
    this.chart=compose(sdk.analysis,this.scale);
    this.reset(0);
  }
  reset(time){
    this.b=beatAt(this.beats,time);
    const i=Math.max(0,Math.floor(this.b));
    this.lane=this.chart.course[i];
    this.angle=this.chart.heading(this.b);
    this.radius=radii[this.lane];
    this.events=this.chart.events.map(e=>({...e,done:e.at+(e.kind==='flare'?2:.25)<this.b}));
    this.pin=null;this.charge=0;this.chords=[];this.trail=[];
    this.stats={locks:0,cuts:0,links:0,bursts:0,cleared:0,passes:0,dry:0};
    this.lastShift=this.lastShot=this.lastEmp=this.jam=this.immunity=this.sweep=-100;
    this.decay=this.b+8;this.move=null;this.next=Math.ceil(this.b);
    this.assisted=this.sdk.autoPlay||time>0;
    this.active=this.events.filter(e=>!e.done&&e.show<=this.b);
  }
  get nib(){return point(this.angle,this.radius)}
  tier(step){this.sdk.setRiskMultiplier(2**clamp(Math.log2(this.sdk.riskMultiplier)+step,0,3))}
  score(points){this.sdk.recordSuccess(points,0)}
  fire(i,onBeat=true){
    if(i===this.lastShot||i<=this.jam)return;
    this.lastShot=i;
    const e=onBeat&&this.active.find(e=>e.kind==='relay'&&!e.done&&e.at===i&&e.lane===this.lane&&
      Math.abs(delta(this.angle,e.angle))<=6 && Math.abs(radii[e.lane]-this.radius)<14);
    if(!e){
      this.pin=null;this.jam=i+1;this.tier(-1);this.stats.dry++;
      this.signal('dry',this.nib);return;
    }
    e.done=true;
    this.charge=Math.min(3,this.charge+1);
    this.tier(1);this.decay=i+8;this.stats.locks++;
    this.score(200);
    const spot=point(e.angle,radii[e.lane]);
    if(this.pin && i<=this.pin.beat+2){
      this.chords.push({a:this.pin.xy,b:spot,at:this.b});
      this.pin=null;this.stats.links++;this.score(400);this.signal('link',spot);
    }else{
      this.pin={xy:spot,beat:i};this.signal('pin',spot);
    }
  }
  shift(dir,i){
    const lane=clamp(this.lane+dir,0,2);
    if(this.lastShift===i||lane===this.lane)return;
    this.lastShift=i;this.move={start:this.b,from:this.radius};
    this.lane=lane;
    if(this.pin)this.sweep=this.b+.99;
    this.signal(dir===1?'out':'in',this.nib);
  }
  emp(i){
    if(this.charge!==3||this.lastEmp===i)return;
    this.charge=0;this.tier(-1);this.lastEmp=i;this.stats.bursts++;
    for(const e of this.active)if(e.kind==='mine'&&!e.done&&Math.abs(delta(angleOf(e,this.b),this.angle))<=60){
      e.done=true;this.score(25);this.stats.cleared++;
      this.signal('shatter',point(angleOf(e,this.b),radii[e.lane]));
    }
    this.signal('emp',this.nib);
  }
  input(actions,time){
    const i=Math.round(beatAt(this.beats,time));
    if(!this.beats[i]||this.sdk.autoPlay||this.sdk.state!=='playing'||i>=150)return;
    if(Math.abs(this.beats[i].t-time)>this.window){
      if(actions.has('fire'))this.fire(i,false);
      else this.signal('off',this.nib);
      return;
    }
    if(actions.has('fire'))this.fire(i);
    if(actions.has('emp'))this.emp(i);
    if(actions.has('out')!==actions.has('in'))this.shift(actions.has('out')?1:-1,i);
  }
  pilot(i){
    // Intercept visible satellites, keep the pin for a twin, and spend a
    // full hinge only when a mine actually lies in the forward sector.
    if(this.active.some(e=>!e.done&&e.kind==='relay'&&e.at===i&&e.lane===this.lane&&Math.abs(delta(this.angle,e.angle))<=6))this.fire(i);
    if(this.charge===3 && !this.pin && this.active.some(e=>!e.done&&e.kind==='mine'&&Math.abs(delta(angleOf(e,i),this.angle))<=60))this.emp(i);
    // Recover after a mid-flight handoff. Test a beat of swept movement on
    // each reachable ring and prefer the composed route when it is clear.
    let best=-Infinity, direction=0;
    for(const dir of [0,-1,1]){
      const lane=this.lane+dir;
      if(lane<0||lane>2)continue;
      let value=-10*Math.abs(lane-this.chart.course[i]);
      for(const e of this.active){
        if(e.done)continue;
        if(e.kind==='relay'){
          if(e.at===i+1&&e.lane===lane&&Math.abs(delta(this.angle+speed(lane,i),e.angle))<=6)value+=6;
          continue;
        }
        for(let n=1;n<=32;n++){
          const t=n/32, r=this.radius+(radii[lane]-this.radius)*ease(clamp(t/.265));
          const a=this.angle+speed(lane,i)*t;
          if(contactAt(e,i+t,a,r)){value-=100;break}
        }
      }
      if(value>best){best=value;direction=dir}
    }
    if(direction)this.shift(direction,i);
  }
  hit(e){
    if(this.b<this.immunity)return;
    this.sdk.recordMiss(20);this.sdk.setRiskMultiplier(1);
    this.pin=null;this.immunity=this.b+1;
    this.signal('hit',this.nib,e.kind);
  }
  contact(){
    const p=this.nib;
    for(const e of this.active){
      if(e.done)continue;
      const age=this.b-e.at;
      if(e.kind==='relay'){if(age>.26)e.done=true;continue}
      const r=radii[e.lane], a=angleOf(e,this.b), q=point(a,r);
      if(e.kind==='mine'&&this.pin&&this.b<this.sweep&&
        segmentDistance(q,this.pin.xy,p)<12 && dist(q,p)>19){
        e.done=true;this.score(100);this.stats.cuts++;this.pin=null;this.signal('cut',q);continue;
      }
      const passed=e.kind==='flare'?age>=2:this.angle-a>(e.sweep?65:10)||age>2.5;
      if(contactAt(e,this.b,this.angle,this.radius)){
        if(!e.struck){this.hit(e);e.struck=true}
        if(e.kind!=='flare')e.done=true;
      }else if(passed){
        e.done=true;
        if(!e.struck && (e.kind==='flare'||this.angle>=a)){
          this.stats.passes++;this.score(25);this.signal('pass',p);
        }
      }
      if(!this.sdk.health)break;
    }
  }
  advance(time){
    const end=Math.min(150,beatAt(this.beats,time));
    if(this.sdk.autoPlay)this.assisted=true;
    // Bound relative motion to well under one nib width even on a missed frame.
    while(this.b<end-1e-8 && this.sdk.health>0){
      const b=Math.min(this.b+1/96,end,this.next);
      this.angle+=(b-this.b)*speed(this.lane,this.b);
      this.b=b;
      if(this.move){
        const t=clamp((b-this.move.start)/.265);
        this.radius=this.move.from+(radii[this.lane]-this.move.from)*ease(t);
        if(t===1)this.move=null;
      }
      if(this.pin && b>this.pin.beat+2.25)this.pin=null;
      if(b>=this.decay){this.tier(-1);this.decay+=8}
      this.active=this.active.filter(e=>!e.done);
      while(this.events.length&&this.events[0].show<=b+1e-8){
        const e=this.events.shift();
        if(e.done||this.active.includes(e))continue;
        // Commit world coordinates at first sight. Alternate paths retain
        // their angular lead until the next object is drafted.
        e.angle+=this.angle-this.chart.heading(b);
        this.active.push(e);
      }
      if(b===this.next){
        if(this.sdk.autoPlay&&b<150)this.pilot(b);
        this.next++;
      }
      this.contact();
      if(!this.trail.length||b-this.trail.at(-1).b>.027)this.trail.push({b,p:this.nib});
      while(this.trail.length && b-this.trail[0].b>2.15)this.trail.shift();
    }
  }
}
