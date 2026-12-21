// Integer lattice vertices. A source is indexed by its cell's top left vertex.
export const X = p => p & 31, Y = p => p >> 5, at = (x,y) => x + 32*y;
export const directions = [1,32,-1,-32];
export const inside = p => X(p) <= 16 && Y(p) >= 0 && Y(p) <= 10;
const distance = (a,b) => Math.abs(X(a)-X(b)) + Math.abs(Y(a)-Y(b));
const corners = p => [p,p+1,p+33,p+32];
export const guide = [1,1,1,32,32,-1,-1,-1,0];
export const start = at(13,3);
export const levels = {
  standard: {cap:3, speed:3, window:.125},
  master: {cap:4, speed:2, window:.110},
  overclock: {cap:5, speed:1, window:.098}
};
export const risk = area => area >= 20 ? 8 : area >= 12 ? 4 : area >= 6 ? 2 : 1;
export function seam(path) {
  const a = path[0], b = path.at(-1), len = distance(a,b);
  if (path.length < 4 || len > 5 || !len || (X(a)!==X(b) && Y(a)!==Y(b))) return null;
  for (let i=1;i<len;i++) if(path.includes(b+i*(a-b)/len)) return null;
  // Green's theorem, integrating x dy along the actual orthogonal boundary.
  let area = 0, prev = b;
  for (const p of path) { area += X(p)*(Y(p)-Y(prev)); prev = p; }
  return area ? {area:Math.abs(area), len} : null;
}
function encloses(path,cell) {
  let prev = path.at(-1), within = false;
  for (const p of path) {
    if ((Y(p)>Y(cell)) !== (Y(prev)>Y(cell)) && X(p)>X(cell)) within = !within;
    prev = p;
  }
  return within;
}
function rim(p,r) {
  const points = [];
  for (let y=Y(p)-r;y<=Y(p)+1+r;y++) for(let x=X(p)-r;x<=X(p)+1+r;x++) {
    if (x>=0 && x<=16 && y>=0 && y<=10 &&
        (x===X(p)-r || x===X(p)+1+r || y===Y(p)-r || y===Y(p)+1+r)) points.push(at(x,y));
  }
  return points;
}
const line = (row,k) => Array.from({length:row?17:11},(_,i)=>row?at(i,k):at(k,i));
const districts = [[10,5],[5,3],[3,7],[11,2],[7,6],[2,2],[13,7],[6,1],[9,8],[4,5],[13,4],[8,3]];
const canStep = (path,dir,d) => d!==-dir && inside(path.at(-1)+d) && !path.includes(path.at(-1)+d);
const nextTrail = (path,d) => [...path.slice(-16),path.at(-1)+d];

export class Drawing {
  constructor(sdk, feedback, index=0) {
    this.sdk=sdk;
    this.feedback=feedback;
    this.level=levels[sdk.difficulty];
    this.index=index;
    this.path=[start]; this.dir=1;
    this.clock=0; this.freeze=0; this.charge=0; this.guard=0;
    this.erased=0; this.largest=0; this.casts=0; this.district=0;
    this.sources=[]; this.caps=[at(15,4)]; this.plan=[];
    this.add('wave',at(14,3),10);
    this.phase=1;
    this.prepare();
  }
  get head(){return this.path.at(-1)}
  get beat(){return this.sdk.analysis.beats[this.index]}
  get frozen(){return this.freeze>0}
  add(kind,p,delay=2) {
    this.sources.push({kind,p,due:this.clock+delay,r:0});
  }
  free(p) {
    return !this.sources.some(s=>s.p===p) && !this.caps.includes(p)
      && !corners(p).some(v=>this.path.includes(v));
  }
  vacant() {
    for(let i=0;i<districts.length;i++) {
      const p=at(...districts[this.district++ % districts.length]);
      if(this.free(p)) return p;
    }
    for (let i=0;i<160;i++) {
      const p=at(i%16,Math.floor(i/16));
      if(this.free(p)) return p;
    }
  }
  populate() {
    const {sections,drops}=this.sdk.analysis, t=this.beat.t+.001, n=this.index+1;
    if(n<=9 || n>=129) return;
    if(n===10 && this.erased && this.free(at(10,5)) && this.free(at(11,6))) {
      this.add('wave',at(10,5),9);
      this.caps.push(at(11,6));
      this.district=1;
    }
    if(t>=sections[1].start && !this.bridge) {
      this.bridge=true;
      const p=at(14,6);
      this.caps.push(this.free(p)?p:this.vacant());
    }
    if(this.phase===4 && !this.finale) {
      this.finale=true;
      // Retire spent emitters to make room for the paired final assembly.
      this.sources=this.sources.filter(s=>s.kind==='divider');
      const mid=[at(7,4),at(8,6),at(5,2),at(11,7)].find(p=>[-2,0,1,3].every(d=>this.free(p+d)));
      if(mid) this.caps.push(mid,mid+1);
      this.add('wave',mid?mid-2:this.vacant(),2);
      this.add('wave',mid?mid+3:this.vacant(),4);
    }
    const cap=Math.min(this.level.cap, (this.phase===1?1:this.phase===2?2:3)+
      (n>18?this.level.cap-3:0));
    const requireSource = kind => {
      if(this.sources.some(s=>s.kind===kind)) return;
      if(this.sources.length>=cap) {
        const spare=this.sources.find(s=>s.kind==='wave' && this.sources.filter(f=>f.kind==='wave').length>1);
        if(!spare) return;
        this.sources.splice(this.sources.indexOf(spare),1);
      }
      this.add(kind,this.vacant());
    };
    if(t>=drops[0].preBuildStart && this.phase>=2 && (this.phase<4 || t>=sections[7].start)) requireSource('jaw');
    if(t>=sections[4].start && this.phase>=3) requireSource('divider');
    while(this.sources.length<cap) this.add('wave',this.vacant(),3+this.sources.length*2);
    if(this.caps.length<2 && n>19 && this.beat.beatInBar===0) this.caps.push(this.vacant());
  }
  prepare() {
    this.attacks=[];
    if(!this.beat) return;
    const {sections,drops}=this.sdk.analysis, t=this.beat.t+.001;
    // Announce the next act on its pickup, even when a late frame spans two beats.
    const {tier}=this.sdk.getIntensityPhase();
    const pickup=[30,65,106].filter(i=>this.index>=i).length+1;
    this.phase=Math.abs(this.sdk.songTime-this.beat.t)<.75?Math.max(tier,pickup):pickup;
    if(!this.frozen) this.populate();
    const now=this.clock+1;
    const emit=(s,points,eta,extra={})=>this.attacks.push({s,points,eta,...extra});
    for(const s of this.sources) {
      if(s.kind==='wave') {
        if(s.due-now<=1) emit(s,rim(s.p,s.r),s.due-now,{r:s.r});
      } else if(s.kind==='divider') {
        if(this.index>=128 && s.target==null) continue;
        if(s.target==null) {
          const steps=directions.map(d=>s.p+d).filter(p=>inside(p)&&X(p)<16&&Y(p)<10 &&
            !this.caps.includes(p) && !this.sources.some(f=>f.p===p));
          const dist=p=>Math.abs(X(p)+.5-X(this.head))+Math.abs(Y(p)+.5-Y(this.head));
          s.target=steps.sort((a,b)=>dist(a)-dist(b))[0]??s.p;
        }
        emit(s,corners(s.target),s.due-now,{target:s.target});
      } else {
        // Aim a ruler two beats early. A suspended ruler keeps its exact mark.
        if(!s.mark && !this.frozen && this.index<128) {
          for(let ahead=0;ahead<=2;ahead++) {
            const b=this.sdk.analysis.beats[this.index+ahead];
            if(!b || b.t+.001<drops[0].t || this.index+ahead>=128) continue;
            const cross=b.t+.001>=drops[1].preBuildStart && b.t<drops[1].t;
            const outro=b.t+.001>=sections[7].start;
            const thin=b.t+.001>=sections[6].start && !outro;
            const fork=this.sources.find(f=>f.kind==='divider');
            const stagger=b.t+.001>=drops[1].t && !thin && fork;
            const strike=stagger ? now+ahead===fork.due+1 && (outro || b.beatInBar<2)
              : b.beatInBar===0 && (!thin || b.bar%2===0);
            if(!strike && !(cross && b.beatInBar===2)) continue;
            const row=b.t+.001<sections[3].start || b.bar%2===0;
            s.mark={due:now+ahead, axes:cross||outro?[true,false]:[row],aim:this.head};
            break;
          }
        }
        if(s.mark) for(const row of s.mark.axes) {
          const k=row?Y(s.mark.aim):X(s.mark.aim);
          emit(s,line(row,k),s.mark.due-now,{row,k});
        }
      }
    }
    // Before committing ink, cut a visible gap if the new rim would box in the nib.
    const legal=directions.filter(d=>canStep(this.path,this.dir,d)).map(d=>this.head+d);
    if(seam(this.path)) legal.push(this.head);
    if(legal.length && legal.every(p=>this.attacks.some(a=>a.eta===0 && a.points.includes(p)))) {
      for(const a of this.attacks) if(!a.eta) a.points=a.points.filter(p=>p!==legal[0]);
    }
  }
  advance() {
    this.clock++;
    for(const s of this.sources) {
      if(s.kind==='jaw') {
        if(s.mark?.due===this.clock) s.mark=null;
      } else if(s.due===this.clock) {
        if(s.kind==='wave') {
          s.r++; s.due+=this.level.speed;
          if(!rim(s.p,s.r).length) {s.r=0; s.due=this.index>=127?Infinity:s.due+3;}
        } else {
          if(s.target!=null) s.p=s.target;
          s.target=null; s.due+=2;
        }
      }
    }
  }
  seal(shape) {
    const captured=this.sources.filter(s=>encloses(this.path,s.p));
    const caps=this.caps.filter(p=>encloses(this.path,p));
    this.sources=this.sources.filter(s=>!captured.includes(s));
    this.caps=this.caps.filter(p=>!caps.includes(p));
    const n=captured.length, area=shape.area, prev=this.sdk.score;
    if(n) {
      this.erased+=n;
      this.largest=Math.max(this.largest,area);
      this.sdk.setRiskMultiplier(risk(area));
      this.sdk.recordSuccess(100*n+25*area*(this.frozen?2:1),0);
    }
    if(!this.frozen) this.charge=Math.min(2,this.charge+caps.length);
    this.feedback('seal',{path:this.path,area,n,caps:this.frozen?0:caps.length,points:this.sdk.score-prev});
    this.sdk.setRiskMultiplier(1);
    this.path=[this.head];
    this.plan=[];
  }
  tear(p,live) {
    this.sdk.recordMiss(25); this.sdk.setRiskMultiplier(1);
    this.feedback('tear',{p:this.head,trail:this.path});
    this.charge=0; this.guard=1; this.plan=[];
    const safe=[];
    for(let y=0;y<=10;y++) for(let x=0;x<=16;x++) {
      const v=at(x,y);
      if(!live.some(a=>a.points.includes(v))) safe.push(v);
    }
    const atRest=safe.sort((a,b)=>distance(p,a)-distance(p,b))[0]??start;
    this.path=[atRest];
    const center=at(8,5);
    this.dir=directions.filter(d=>inside(atRest+d)).sort((a,b)=>distance(atRest+a,center)-distance(atRest+b,center))[0];
  }
  step(input) {
    if(!this.beat) return;
    if(input.skill && this.charge===2 && !this.frozen) {
      this.charge=0; this.freeze=8; this.casts++; this.feedback('cast',{p:this.head});
    }
    const shape=input.snap && input.timed && seam(this.path);
    let crash=false, last=this.head, d=this.dir;
    if(shape) this.seal(shape);
    else {
      if(input.snap) {
        this.sdk.recordMiss(0); this.sdk.setRiskMultiplier(1);
        this.feedback('slip',{p:last});
      } else if(input.dir && input.dir!==-this.dir) d=input.dir;
      crash=!canStep(this.path,this.dir,d);
      if(!crash) {
        this.path=nextTrail(this.path,d);
        this.dir=d;
      }
    }
    const live=this.frozen?[]:this.attacks.filter(a=>!a.eta && this.sources.includes(a.s));
    if(live.length) this.feedback('strike',{live});
    if(crash || (!this.guard && live.some(a=>a.points.includes(this.head)))) this.tear(this.head,live);
    else {
      if(!shape) this.feedback('move',{last,d,slide:this.path.length===17});
      if(this.guard) this.guard--;
    }
    if(this.frozen) this.freeze--;
    else this.advance();
    this.index++;
    this.prepare();
  }
}

// Look ahead to plausible seals. Forecast wave positions exactly, but re-plan
// when a newly aimed ruler or a walking divider interrupts the chosen line.
export function pilot(g) {
  if(g.index<9 && g.path[0]===start && g.path.length===g.index+1 &&
     g.path.every((p,i)=>!i || p===g.path[i-1]+guide[i-1])) {
    const dir=guide[g.index];
    return {dir,snap:!dir,timed:true};
  }
  const shape=seam(g.path);
  const valuable=shape && (g.sources.some(s=>encloses(g.path,s.p)) ||
    (!g.frozen && g.charge<2 && g.caps.some(p=>encloses(g.path,p))));
  const skill=g.charge===2 && (valuable || (g.index>=40 && g.path.length>=11 && g.plan.length<=5) || g.index>125);
  const safe=(d)=>canStep(g.path,g.dir,d) && (skill || g.frozen || g.guard ||
    !g.attacks.some(a=>!a.eta && a.points.includes(g.head+d)));
  if(skill || (g.plan.length && !safe(g.plan[0]))) g.plan=[];
  const sealSafe=skill || g.frozen || g.guard || !g.attacks.some(a=>!a.eta && a.points.includes(g.head) && !encloses(g.path,a.s.p));
  if(valuable && sealSafe && (!g.plan.length || skill)) return {snap:true,timed:true,skill};
  if(!g.plan.length) {
    const danger=Array.from({length:18},()=>new Set());
    const delay=skill?8:g.freeze;
    for(const a of g.attacks) if(a.eta>=0) for(const p of a.points) danger[a.eta+delay].add(p);
    for(const s of g.sources) if(s.kind==='wave') {
      let r=s.r+1;
      for(let i=s.due-g.clock-1+delay+g.level.speed;i<18;i+=g.level.speed) {
        for(const p of rim(s.p,r++)) danger[i].add(p);
      }
    }
    const targets=g.sources.map(s=>s.p);
    if(!g.frozen && !skill && g.charge<2) targets.push(...g.caps);
    let beam=[{path:g.path,dir:g.dir,moves:[],turns:0}], best=-Infinity, fallback;
    for(let i=0;i<Math.min(17,136-g.index);i++) {
      const next=[],seen=new Set();
      for(const b of beam) for(const d of directions) {
        const p=b.path.at(-1)+d;
        if(!canStep(b.path,b.dir,d) || danger[i].has(p)) continue;
        const path=nextTrail(b.path,d), turns=b.turns+Number(d!==b.dir);
        const moves=[...b.moves,d], shape=seam(path);
        if(shape && g.index+i+1<136) {
          const count=g.sources.filter(s=>encloses(path,s.p)).length;
          const cap=g.caps.filter(c=>encloses(path,c)).length;
          if(count || cap && delay<=i+1 && g.charge<2) {
            const value=(count?35+12*count+shape.area*1.9+4*risk(shape.area):0)
              +(delay<=i+1 && g.charge<2?cap*23:0)-2.3*i-turns;
            if(value>best) { best=value; g.plan=moves; }
          }
        }
        const near=Math.min(...targets.map(t=>distance(t,p)),12);
        const tail=path[0], alignment=Math.min(Math.abs(X(p)-X(tail)),Math.abs(Y(p)-Y(tail)));
        const rank=turns*1.1+near*.85+alignment*.7+Math.max(0,distance(p,tail)-5)*.45;
        const key=[p,d,tail,turns,path[Math.floor(path.length/2)]].join();
        if(!seen.has(key)) { next.push({path,dir:d,moves,turns,rank}); seen.add(key); }
      }
      if(!next.length) break;
      beam=next.sort((a,b)=>a.rank-b.rank).slice(0,76);
      fallback=beam[0].moves[0];
    }
    if(!g.plan.length && shape && !g.attacks.some(a=>!a.eta && a.points.includes(g.head))) return {snap:true,timed:true,skill};
    if(!g.plan.length) g.plan=[fallback || directions.find(safe) || g.dir];
  }
  return {dir:g.plan.shift(),skill};
}
