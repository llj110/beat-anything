// Continuous beat coordinates keep the length of a wing stroke tied to the
// recording, even where the performance accelerates before the storm.
export function scoreMap(analysis, level) {
  const beats = analysis.beats, end = beats.length - 1;
  const time = b => {
    const i = Math.min(end - 1, Math.max(0, Math.floor(b)));
    return beats[i].t + (b-i)*(beats[i+1].t-beats[i].t);
  };
  function beat(t) {
    let i=0, j=end;
    while (j-i>1) {
      const k=(i+j)>>1;
      if (beats[k].t>t) j=k;
      else i=k;
    }
    return i+(t-beats[i].t)/(beats[j].t-beats[i].t);
  }
  const objects=[];
  const add=(kind,b,y,extra={})=>objects.push({kind,b,t:time(b),y,...extra});
  const H=283,M=395,L=507;
  const hoops=(y,...at)=>at.forEach(i=>add('hoop',i,y));
  const eaves=(kind,y,...at)=>at.forEach(i=>add(kind,i,y));
  const pair=(i,parry=false)=>{
    hoops(H,i);
    add('cloud',i+2,H+150,{fold:i+1,gust:i+3});
    if(parry) add('blade',i+3.36,560,{parry:true});
  };
  hoops(M,4,8,16);
  hoops(H,12,20);
  eaves('roof',512,17,24,32);
  eaves('rafter',209,22,30);
  add('cloud',26,M+130,{fold:25,gust:26.38,low:true});
  hoops(L,29);
  // Build, drop and outro phrases land on measured downbeats.
  const bars=beats.map((v,i)=>v.beatInBar===0?i:null).filter(i=>i!==null);
  for(const bar of [8,10,12,14,16,18,21,23]) pair(bars[bar],bar===16||bar===18||bar===23);
  hoops(M,38,46,54,62,70,78,90,98);
  eaves('roof',473,34,40,48,50,56,58,64,66,72,74,80,86,92,94,100);
  eaves('rafter',238,36.55,44.55,52.45,55,60.45,63,68.48,76.5,88.5,96.5);
  hoops(H,53,61,69,77,89,97,101);
  for(const i of [71,79,91,94.55,99]) add('blade',i,315);
  // After one quiet bar the two long dives cut through staggered seams.
  // The second bank is flanked by a high cut and a low counterstroke.
  for(const i of [87,95])add('cloud',i+.64,548,{bank:true});
  add('blade',88.36,560,{parry:true});
  eaves('rafter',182,85.55,92.38,100.4);
  eaves('roof',508,90.73,98.73);
  if(level>=1){
    eaves('roof',448,89.42,97.42);
    add('blade',86.55,293);
    eaves('roof',535,6,14,19,31,37,45);
    eaves('roof',602,28,51.4,59.4,67.4,75.4,87.4,95.4);
    eaves('rafter',205,10,18,23,27,39,47,57,65,73,85,93);
    hoops(M,7,15,23);
  }
  if(level===2){
    eaves('rafter',209,90.54,98.54);
    add('blade',96.85,393,{parry:true});
    hoops(H,11,19,40,48,56,64,72,80,92,100);
    eaves('rafter',212,5,13,21,29,35,43,51,59,67,75,87,95);
    for(const i of [36.28,44.28,52.28,60.28,88.28]) add('blade',i,560,{parry:true});
    for(const i of [39,47,55.55,63.55]) add('blade',i,283);
  }
  return {objects:objects.sort((a,b)=>a.b-b.b),time,beat};
}

const lift=112;
const ease=u=>1-(1-u)**2;
export class Flight {
  constructor(sdk,emit=()=>{}){
    this.sdk=sdk;
    this.emit=emit;
    this.level=['standard','master','overclock'].indexOf(sdk.difficulty);
    this.window=[.125,.110,.098][this.level];
    this.scroll=275*sdk.getDifficultyScale().speedMult;
    Object.assign(this,scoreMap(sdk.analysis,this.level));
    this.b=0;
    this.y=283;
    this.flapped=-10;
    this.invulnerable=-1;
    this.boostEnd=-1;
    this.streak={centres:0,pierces:0,gusts:0,parries:0,cranes:0};
    this.missedHoops=0;
    this.flock=0;
    this.nextAI=0;
    this.aiPlan=this.plan();
    this.trail=[];
    this.adapting=false;
  }

  // Aim a half-beat ahead. Drop a stroke to descend one step, or insert
  // a second stroke between beats to climb. Cloud exits use a full beat.
  plan(){
    const actions=new Map();
    for(let i=1;i<=102;i++) actions.set(i,'flap');
    for(const i of [9,18,30,31,39,47,55,63,71,79,91,99]) actions.set(i+.5,'flap');
    for(const i of [14,22,38,46,54,62,70,78,90,98]) actions.delete(i);
    actions.set(25,'fold');
    actions.set(26.12,'release');
    actions.delete(26);
    actions.set(26.13,'flap');
    for(const o of this.objects.filter(o=>o.kind==='cloud'&&!o.low&&!o.bank)){
      actions.set(o.fold,'fold');
      actions.delete(o.b);
      actions.set(o.gust,'gust');
    }
    // Half-beat decision points also let the pilot take over a low glide.
    for(let i=.5;i<102;i+=.5)if(!actions.has(i))actions.set(i,null);
    return [...actions].sort((a,b)=>a[0]-b[0]);
  }
  pilot(action){
    if(!this.adapting){
      if(action)this.act(action);
      return;
    }
    // Estimate the next opening from the current altitude, remaining
    // upstroke and scheduled wing beats. Adjust by one stroke at a time.
    if(this.returning)return;
    if(this.folded){
      if(action==='release'||action==='gust')this.act(action);
      else if(this.y>590)this.act('gust');
      return;
    }
    if(action==='fold'&&this.y<445){
      this.act('fold');
      return;
    }
    const target=this.objects.find(o=>!o.done&&o.kind==='hoop'&&o.b>=this.b);
    if(!target||target.b-this.b>5){
      if(this.y>380)this.act('flap');
      return;
    }
    const span=target.b-this.b;
    let predicted=this.y+lift*span-22;
    for(let i=this.nextAI;i<this.aiPlan.length;i++){
      const [when,move]=this.aiPlan[i];
      if(when>=target.b)break;
      if(move==='flap')predicted-=lift;
      if(move==='fold'){
        if(action==='flap'&&this.y>285)this.act('flap');
        return;
      }
    }
    if((!span&&this.y>target.y-36)||predicted-target.y>lift/2||this.y>550)this.act('flap');
  }
  clear(){
    this.sdk.setRiskMultiplier(1);
    this.boostEnd=-1;
    this.flock=0;
  }
  hit(points,symbol,y=this.y){
    if(this.sdk.riskMultiplier===8){
      points=200;
      this.streak.cranes++;
      this.flock++;
    }
    this.sdk.recordSuccess(points,0);
    this.emit('hit',{y,symbol});
  }
  hurt(){
    if(this.b<this.invulnerable) return;
    this.invulnerable=this.b+1;
    this.sdk.recordMiss(20);
    this.adapting=true;
    this.clear();
    this.folded=false;
    this.returning=false;
    this.flapped=-10;
    this.emit('damage',{y:this.y});
    this.y=Math.min(475,Math.max(205,this.y));
  }
  onBeat(){
    return Math.abs(this.time(this.b)-this.time(Math.round(this.b)))<=this.window;
  }
  act(action){
    if(action==='release'){
      if(this.folded){
        this.folded=false;
        if(this.sdk.riskMultiplier<8) this.clear();
      }
      return;
    }
    if(this.returning) return;
    if(action==='flap'&&!this.folded&&this.b-this.flapped>=.5-1e-6){
      this.flapped=this.b;
      this.y-=22;
      // Wind at the centre of a hoop gently draws in a nearby wing.
      const gate=this.objects.find(o=>o.kind==='hoop'&&!o.done&&Math.abs(o.t-this.time(this.b))<=this.window);
      if(gate && Math.abs(gate.y-this.y)<65) this.y+=(gate.y-this.y)*.48;
      this.emit('flap',{y:this.y});
    }else if(action==='fold'&&!this.folded){
      this.folded=true;
      this.origin=this.y;
      this.foldAt=this.b;
      this.flapped=-10;
      this.emit('fold',{y:this.y});
    }else if(action==='gust'&&this.folded&&this.b-this.foldAt>=.5){
      this.folded=false;
      this.returning=true;
      this.gustAt=this.b;
      this.bottom=this.y;
      const knot=this.sdk.riskMultiplier===4 && this.onBeat();
      if(knot){
        this.sdk.setRiskMultiplier(8);
        this.boostEnd=this.b+4;
        this.streak.gusts++;
        this.hit(200,'雷');
      }else if(this.sdk.riskMultiplier<8) this.clear();
      this.emit('gust',{y:this.y,knot});
    }
  }
  advance(t){
    const target=this.beat(t);
    while(this.b<target-1e-8 && this.sdk.health>0){
      let b=Math.min(target,this.b+1/120);
      const next=this.aiPlan[this.nextAI];
      if(next && next[0]<=b+1e-8) b=next[0];
      const old=this.y,dt=b-this.b;
      if(this.returning){
        const u=Math.min(1,b-this.gustAt);
        this.y=this.bottom+(this.origin-this.bottom)*ease(u);
        if(u>=1-1e-8) this.returning=false;
      }else if(this.folded) this.y+=150*dt;
      else {
        const wing=v=>ease(Math.min(1,(v-this.flapped)/.5));
        this.y+=lift*dt-(lift-22)*(wing(b)-wing(this.b));
      }
      this.b=b;
      if(b>=this.boostEnd && this.sdk.riskMultiplier===8) this.clear();
      if(next&&next[0]<=b+1e-8){
        this.nextAI++;
        if(this.sdk.autoPlay)this.pilot(next[1]);
      }
      if(this.y>=644 || this.y<74) this.hurt();
      this.collide(old);
      if(!this.trail.length||this.b-this.trail.at(-1).b>=.023){
        this.trail.push({b,y:this.y,gust:this.returning});
        if(this.trail.length>105) this.trail.shift();
      }
    }
  }
  collide(old){
    const b=this.b, s=this.sdk;
    for(const o of this.objects){
      if(o.done) continue;
      if(o.b>b+.45) break;
      const d=b-o.b;
      const radius=this.folded?7:24, top=Math.min(this.y,old)-radius, bottom=Math.max(this.y,old)+radius;
      if(o.kind==='hoop'){
        if(d<0) continue;
        const err=Math.abs(o.y-this.y);
        const exact=Math.abs(this.time(this.flapped)-o.t)<=this.window;
        const centre=exact&&err<=34;
        if(!centre && this.time(b)<o.t+this.window) continue;
        o.done=true;
        if(!this.folded && (centre||err<101)){
          if(centre){
            this.streak.centres++;
            // A centred pass puts the pilot back on the rehearsed route.
            if(s.autoPlay&&err<22)this.adapting=false;
            if(s.riskMultiplier!==8) s.setRiskMultiplier(2);
          }else if(s.riskMultiplier!==8) this.clear();
          this.hit(centre?200:50,'斬',o.y);
          this.emit('chime',{centre,final:o.b===101,y:o.y});
        }else{
          this.missedHoops++;
          if(s.riskMultiplier!==8)this.clear();
        }
      }else if(o.kind==='cloud'){
        if(Math.abs(d)<.245 && top<o.y+103 && bottom>o.y-103){
          if(!this.folded){
            o.done=true;
            this.hurt();
          }else if(d>=0 && Math.abs(this.y-o.y)<=58){
            o.done=true;
            o.broken=true;
            this.streak.pierces++;
            if(s.riskMultiplier===2) s.setRiskMultiplier(4);
            this.hit(200,'破');
            this.emit('pierce',{y:this.y});
          }
        }
        if(!o.done&&d>.245){
          o.done=true;
          if(s.riskMultiplier<8) this.clear();
        }
      }else{
        const blade=o.kind==='blade';
        const width=blade ? .09 : .24;
        if(d < -width) continue;
        const strike=o.kind==='roof'?bottom>=o.y:top<=o.y;
        if(strike&&d<=width){
          o.done=true;
          if(blade&&this.returning){
            this.streak.parries++;
            o.broken=true;
            this.hit(200,'斬');
            this.emit('parry',{y:this.y});
          }else this.hurt();
        }else if(d>width){
          o.done=true;
          if(b>=this.invulnerable) this.hit(50,'');
        }
      }
    }
  }
}
