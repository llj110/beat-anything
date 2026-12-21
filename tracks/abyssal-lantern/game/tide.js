// World coordinates are independent of both the display and the audio clock.
export const clamp = (x, lo=0, hi=1) => Math.max(lo, Math.min(hi, x));
export const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
export const point = (p,a,d) => ({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d});
const turn = (a,b) => Math.atan2(Math.sin(b-a), Math.cos(b-a));
const origin = {x:325,y:355};
const sites = [[618,302],[860,409],[660,518],[386,431],[293,241],[565,179],[820,239],[925,423],[724,524],[479,462],[290,324],[462,182],[715,210],[888,355],[706,480],[456,490],[322,341],[514,215],[773,262],[852,443],[602,529],[363,407],[390,222],[640,182],[869,319],[761,497],[501,517],[310,373],[451,195],[719,214],[887,380],[689,525],[432,461],[333,278],[570,181],[811,280],[809,474],[544,521],[333,372],[474,208],[739,225],[890,402],[661,522],[398,447],[312,249],[564,183],[826,276],[815,461],[575,527],[366,377],[525,213],[791,267],[700,472],[452,410],[590,274],[823,365],[642,510],[423,354]];
const at = (pair) => ({x:pair[0],y:pair[1]});
export const range = 355;
export class Tide {
  constructor(sdk) {
    this.sdk=sdk;
    const {beats,sections,drops,onsets}=sdk.analysis;
    this.beats=beats.map(b=>b.t);
    this.onsets=onsets;
    this.drop=drops[0];
    this.sections=sections;
    this.bars=beats.map((b,i)=>({...b,i})).filter(b=>b.beatInBar===0);
    this.reset(0);
  }
  time(i) {
    const j=Math.floor(i), b=this.beats;
    if(i<0) return b[0]+i*(b[1]-b[0]);
    if(j>=b.length-1) return b.at(-1)+(i-b.length+1)*(b.at(-1)-b.at(-2));
    return b[j]+(b[j+1]-b[j])*(i-j);
  }
  beat(t) {
    const b=this.beats;
    let l=0,h=b.length-1;
    while(h-l>1){const m=(l+h)>>1;if(b[m]<=t)l=m;else h=m}
    return l+(t-b[l])/(b[h]-b[l]);
  }
  makeChart(){
    this.gates=[];this.blades=[];this.drains=[];
    const {speedMult:rate,id}=this.scale;
    const passage=i=>{
      const n=this.gates.length, prev=this.gates.at(-1)||origin;
      const pos=at(sites[n]), angle=Math.atan2(pos.y-prev.y,pos.x-prev.x);
      const gold=i===13||i===25||(i>=33&&i<71&&i%8===1)||(i>=71&&i<129&&i%8===5)||i===145;
      const fork=i>=129 && i<143 && i%4===1;
      const gate={...pos,n,i,angle,gold,fork,sign:n%2?1:-1, open:!gold,show:i===5?1:i===13?11:i-(i<71?4:2),options:[]};
      gate.options=[pos];
      if(fork){
        const a=Math.atan2(360-pos.y,600-pos.x);
        gate.options=[point(pos,a,-54),point(pos,a,86)];
      }
      this.gates.push(gate);
    };
    // The introductory crack lands one pulse before the first bass passage.
    this.blades.push({...point(origin,Math.PI-.37,96),i:4,a:-.37,len:98});
    for(const {i,bar,t} of this.bars){
      if(i<5||i>=149)continue;
      passage(i);
      if(i>=69)passage(i+2);
      const bridge=Math.abs(t-this.sections[3].start)<.01||bar===25;
      if(i>=17&&!bridge){
        const count=(i>=33||bar%2===0?1:0)+(i>=33&&(id==='overclock'||(id==='master'&&bar%2))?1:0);
        for(let k=0;k<count;k++){
          const g=this.gates.find(g=>g.i===i);
          const side=(bar%2?1:-1)*(k?-1:1);
          const a=g.angle+side*Math.PI/2;
          const base=g.fork?g.options[1]:g;
          const p=point(base,a,g.fork?103:149);
          this.blades.push({...p,i:i-k,a:a+Math.PI,len:g.fork?81:105});
        }
      }
      if(i>=73&&i<=141){
        const g=this.gates.find(g=>g.i===i);
        const a=Math.atan2(360-g.y,600-g.x);
        this.drains.push({...point(g,a,g.fork?190:125),i,spin:bar%2?1:-1,force:rate*80});
      }
    }
  }
  reset(t){
    this.scale=this.sdk.getDifficultyScale();
    this.window=.125*this.scale.windowScale;
    this.makeChart();
    this.t=t;this.b=this.beat(t);
    this.index=this.gates.findIndex(g=>g.i>this.b);
    if(this.index<0)this.index=this.gates.length;
    const g=this.gate,old=this.gates[this.index-1]||origin;
    const f=g?clamp((this.b-(old.i??0))/(g.i-(old.i??0))):0;
    this.fish={x:old.x+((g?.x??old.x)-old.x)*f,y:old.y+((g?.y??old.y)-old.y)*f,a:g?.angle??0,v:0};
    this.input={x:0,y:0,pointer:null};
    this.kick=0;this.kickEnd=-1;this.invuln=-1;this.lastBank=-1;
    this.hit=-2;this.flash=-2;this.pulse=-5;this.sonarReady=-1;
    this.scales=0;this.bloomEnd=-1;this.bloomAt=-5;this.high=0;this.precise=0;this.grazes=0;
    this.blooms=0;this.pulses=0;this.opened=0;this.harvest=0;this.mosaic=[];
    this.wake=[];this.jellies=[];this.effects=[];this.music=[];this.accent=0;
    this.titleHint='';this.hintUntil=-1;
    this.onset=this.onsets.findIndex(o=>o.t>=t);
    if(this.onset<0)this.onset=this.onsets.length;
    this.sdk.setRiskMultiplier(1);
  }
  get gate(){return this.gates[this.index]}
  get tier(){return this.sdk.getIntensityPhase().tier}
  get blooming(){return this.b<this.bloomEnd}
  get risk(){return this.blooming?8:this.scales===4?4:this.scales>=2?2:1}
  hint(s,beats=1.6){this.titleHint=s;this.hintUntil=this.b+beats}
  burst(p,type,count=15){
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2,v=32+Math.random()*160;
      this.effects.push({type,x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:this.t,life:.35+Math.random()*.56});
    }
  }
  damage(contact=true){
    if((contact&&this.b<this.invuln)||this.t-this.hit<.14||this.sdk.health<=0)return;
    this.hit=this.t;this.invuln=this.b+1;this.scales=0;this.bloomEnd=-1;
    this.sdk.setRiskMultiplier(1);this.sdk.recordMiss(20);
    this.sdk.fx.playDamage(.09);this.burst(this.fish,'ruby',22);
    this.hint(contact?'Keep clear of ruby glass':'Missed arch · follow the pollen',1.3);
  }
  sonar(){
    if(this.b+1e-5<this.sonarReady)return;
    const nearest=Math.round(this.b),good=Math.abs(this.time(nearest)-this.t)<=this.window;
    this.sonarReady=this.b+2;this.pulses++;
    if(!good){this.burst(this.fish,'bubble');this.hint('Pulse on the beat');return}
    this.pulse=this.t;this.wave={...this.fish};
    this.sdk.fx.playDrum(82,.12);this.sdk.fx.playWhoosh(.07,.34);
    for(const g of this.gates){
      if(g.gold&&!g.open&&nearest===g.i-1&&dist(g,this.fish)<=range){
        g.open=true;this.opened++;this.burst(g,'light');this.sdk.fx.playChime(2,.065);
        this.hint('Lotus open',.75);
      }
    }
    for(const j of this.jellies){
      if(j.tips.some(p=>dist(p,this.fish)<range)){
        j.away=this.b+2;j.dir=Math.atan2(j.y-this.fish.y,j.x-this.fish.x);
      }
    }
  }
  bloom(){
    if(this.scales!==4||this.blooming)return;
    this.bloomAt=this.t;this.bloomEnd=this.b+4;this.scales=0;this.blooms++;
    this.bloomPose={...this.fish};
    this.sdk.setRiskMultiplier(8);this.sdk.fx.playDrum(62,.18);
    let harvest=0;
    for(const j of this.jellies)for(const tip of j.tips){
      if(tip.dead>this.b||j.away>this.b||dist(tip,this.fish)>range)continue;
      tip.dead=this.b+4;harvest++;
      this.effects.push({type:'pearl',x:tip.x,y:tip.y,t:this.t,life:.52+harvest*.045});
    }
    if(harvest)this.sdk.recordSuccess(harvest*60,0);
    this.harvest+=harvest;this.high=Math.max(this.high,harvest);
    this.hint(harvest?'Reef Bloom · '+harvest+' pearls':'Reef Bloom · ×8',2);
    this.music=[6,4,3,2].map((step,i)=>({step,t:this.t+i*.105}));
    this.burst(this.fish,'light',32);
  }
  cross(g,offset,p){
    const precise=offset<=25&&Math.abs(this.t-this.time(g.i))<=this.window/2;
    if(precise){
      this.precise++;
      if(!this.blooming)this.scales=Math.min(4,this.scales+1);
    }
    this.sdk.setRiskMultiplier(this.risk);
    this.sdk.recordSuccess((precise?100:40)+(g.graze?50:0),0);
    if(g.graze)this.grazes++;
    this.mosaic.push(g.n);this.flash=this.t;this.kick=g.sign;this.kickEnd=this.b+.5;
    this.sdk.fx.playChime(precise?[2,3,4,6][Math.max(0,this.scales-1)]:1,.088);
    this.burst(p,'light',precise?25:12);
    this.effects.push({...p,type:'arch',a:g.angle,t:this.t,life:.36});
    this.index++;
    if(this.scales===4)this.hint('Four scales · Bloom ready');
    else if(g.graze)this.hint('Fin skim · +50',1);
  }
  // Both pilots supply a direction or a destination to the same current and rudder.
  steer(dt){
    const f=this.fish,g=this.gate,s=this.input,auto=this.sdk.autoPlay;
    let target=s.pointer;
    if(auto)target=g&&this.b<g.show?null:g?g.options[g.fork&&g.i%8===5?1:0]:{x:600,y:360};
    let dx=target?target.x-f.x:s.x,dy=target?target.y-f.y:s.y;
    let d=Math.hypot(dx,dy),a=d>0?Math.atan2(dy,dx):f.a;
    const top=540*this.scale.speedMult;
    let v=target?Math.min(top,4.9*d):d?top:0;
    // Give the first direction time to register before the first arch appears.
    if(this.index===0&&this.b<1)v=Math.min(v,142);
    let locked=false;
    if(g&&d>.05&&this.b>=g.show){
      const p=g.options.reduce((m,p)=>dist(p,target||f)<dist(m,target||f)?p:m);
      const left=this.time(g.i)-this.t;
      const normal=g.angle+Math.PI/2;
      // Aiming at a petal preserves the lateral offset for a safer side pass.
      const lateral=target?(target.x-p.x)*Math.cos(normal)+(target.y-p.y)*Math.sin(normal):0;
      const aim=point(p,normal,clamp(lateral,-66,66));
      const to=Math.atan2(aim.y-f.y,aim.x-f.x);
      // Pollen carries a deliberate approach in time. Steering across it breaks free.
      if(left>-.03&&(target?dist(target,p)<94:Math.abs(turn(a,to))<.92)){
        const bend=(g.n%2?1:-1)*Math.min(.58,Math.max(0,left-.13)*.53);
        a=to+bend;v=Math.min(top,dist(f,aim)/Math.max(.012,left)/Math.cos(bend)+6);
        locked=true;
      }
    }
    const delta=turn(f.a,a);
    if(Math.abs(delta)>1.06&&this.t-this.lastBank>.55&&d>1){this.sdk.fx.playWhoosh(.045,.12);this.lastBank=this.t}
    f.a+=clamp(delta,-dt*12,dt*12);
    const response=locked?29:d||target?11:4.4;
    f.v+=(v-f.v)*(1-Math.exp(-dt*response));
    const speed=f.v*Math.max(.08,Math.cos(delta));
    f.x+=Math.cos(f.a)*speed*dt;f.y+=Math.sin(f.a)*speed*dt;
    if(this.b<this.kickEnd){
      const push=this.kick*225*(this.kickEnd-this.b)*dt*(Math.sign(delta)===-this.kick ? .4 : 1);
      f.x-=Math.sin(f.a)*push;f.y+=Math.cos(f.a)*push;
    }
    for(const h of this.drains){
      if(this.b<h.i-3||this.b>h.i)continue;
      const l=dist(h,f),pull=clamp(1-l/220)*h.force*dt;
      const a=Math.atan2(h.y-f.y,h.x-f.x)+.4*h.spin;
      f.x+=Math.cos(a)*pull;f.y+=Math.sin(a)*pull;
    }
    f.x=clamp(f.x,68,1132);f.y=clamp(f.y,98,622);
  }
  updateJellies(dt){
    const f=this.fish,b=this.b,rate=this.scale.speedMult;
    this.wake.push({x:f.x,y:f.y,b});
    while(this.wake.length>1&&this.wake[1].b<=b-2)this.wake.shift();
    if(this.t<this.drop.t||b>147.2)return;
    const count=(this.tier>=3?2:1)+(this.scale.id==='overclock'?1:0)+(this.tier===4?1:0);
    while(this.jellies.length<count){
      const k=this.jellies.length;
      this.jellies.push({x:k%2?940:245,y:k===2?570:145,away:-1,tips:Array.from({length:4},()=>({dead:-1}))});
    }
    this.jellies.forEach((j,k)=>{
      const goal=this.wake[0],a=k*2.35+this.b*.17;
      const tx=goal.x+Math.cos(a)*k*74,ty=goal.y-86+Math.sin(a)*k*68;
      const away=j.away>b;
      const angle=away?j.dir:Math.atan2(ty-j.y,tx-j.x);
      const speed=away?325:Math.min(232*rate,Math.hypot(tx-j.x,ty-j.y)*6);
      j.x=clamp(j.x+Math.cos(angle)*speed*dt,72,1128);
      j.y=clamp(j.y+Math.sin(angle)*speed*dt,75,553);
      j.tips.forEach((p,n)=>{
        p.x=j.x+(n-1.5)*24+17*Math.sin(this.t*4+k+n);
        p.y=j.y+81+16*Math.sin(this.t*3.3+k+n*1.4);
        if(away||p.dead>b)return;
        const l=dist(p,f);
        if(l<13)this.damage();
        else if(l<34&&this.gate&&this.gate.i-b<1.7)this.gate.graze=true;
      });
    });
  }
  bladeTip(h){
    const d=this.t-this.time(h.i),v=this.scale.speedMult;
    return point(h,h.a+clamp(d*5*v,-.8,.9),h.len*clamp(1.12-Math.abs(d)*6*v));
  }
  step(t){
    const dt=t-this.t;this.t=t;this.b=this.beat(t);
    const g=this.gate,f=this.fish,prev={x:f.x,y:f.y};
    this.effects=this.effects.filter(e=>t-e.t<e.life);
    this.accent=Math.max(0,this.accent-dt*3);
    while(this.onsets[this.onset]?.t<=t)this.accent=this.onsets[this.onset++].strength;
    while(this.music[0]?.t<=t)this.sdk.fx.playChime(this.music.shift().step,.065);
    this.sdk.setRiskMultiplier(this.risk);
    if(this.sdk.autoPlay){
      if(g&&this.b>=g.i-1&&this.b<g.i-.8&&((g.gold&&!g.open)||g.fork||g.i===147))this.sonar();
      if(this.scales===4&&this.b>this.kickEnd&&this.b%1<.035){
        const close=this.jellies.some(j=>j.away<=this.b&&j.tips.some(p=>dist(p,f)<range));
        if(close||this.b>140)this.bloom();
      }
    }
    this.steer(dt);this.updateJellies(dt);
    if(this.b<=147){
      for(const h of this.blades){
        if(Math.abs(t-this.time(h.i))>.19)continue;
        if(!h.sounded&&t>=this.time(h.i)-.08){
          h.sounded=true;this.sdk.fx.playSlash(.026);
        }
        const tip=this.bladeTip(h),x=tip.x-h.x,y=tip.y-h.y;
        const u=clamp(((f.x-h.x)*x+(f.y-h.y)*y)/(x*x+y*y||1));
        if(dist(f,{x:h.x+u*x,y:h.y+u*y})<16)this.damage();
      }
      for(const h of this.drains)if(Math.abs(t-this.time(h.i))<.14&&dist(f,h)<49)this.damage();
    }
    if(!g||!this.sdk.health)return;
    const error=t-this.time(g.i);
    if(error>this.window){this.index++;this.damage(false);return}
    if(Math.abs(error)>this.window||!g.open)return;
    const x=Math.cos(g.angle),y=Math.sin(g.angle);
    for(const p of g.options){
      const along=q=>(q.x-p.x)*x+(q.y-p.y)*y;
      const offset=Math.abs((f.y-p.y)*x-(f.x-p.x)*y);
      if(offset<=75&&along(prev)<0&&along(f)>=0&&Math.cos(f.a-g.angle)>.18){
        this.cross(g,offset,p);break;
      }
    }
  }
  advance(t){
    // Substep fast tail turns and collision tests, including on slow displays.
    while(this.t<t-1e-7&&this.sdk.health>0)this.step(Math.min(t,this.t+1/120));
  }
}
