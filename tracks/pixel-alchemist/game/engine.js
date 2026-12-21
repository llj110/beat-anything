// Ring indices run clockwise from ruby. Odd indices are safe side vents.
export const pads=[[-2,-2],[0,-2],[2,-2],[2,0],[2,2],[0,2],[-2,2],[-2,0]];
export const wrap=n=>(n+8)%8;
const edge=(p,d)=>d===1?p:wrap(p-1);
const notes=[293.66,369.99,440,587.33];
const sequence=[6,0,2,4,0,6,4,2,6,0,4,6,2,0,6,4,2,0,4,2,6,4,0,2];
const facets=[0,4,2,6];
export class Workshop {
  constructor(sdk){
    this.sdk=sdk;
    const {beats,drops,sections}=sdk.analysis;
    this.beats=beats;
    const at=t=>beats.findIndex(b=>b.t>=t-.002);
    this.cues={shield:at(sections[1].start),raid:at(drops[0].t),bank:at(sections[3].start),
      surge:at(sdk.duration*.48),quiet:at(sections[4].start),build:at(sections[5].start),
      preview:at(drops[1].preBuildStart),boss:at(drops[1].t),outro:at(sections[7].start)};
    this.last=beats.length-2;
    this.reset();
  }
  reset(){
    const scale=this.sdk.getDifficultyScale();
    Object.assign(this,{i:-1,pos:5,hand:null,orders:[],foes:[],stock:{},events:[],seq:0,chain:0,fever:0,
      used:false,resolved:false,nextHazard:-1,queued:null,armed:false,hit:-1,flashFrames:0,idleFrom:0,spill:3,moved:false,phase:1,facets:[],rescues:0,kicks:0,
      sides:0,shots:0,seals:0,bursts:0,clean:0,serial:0,flip:false,hop:null,closed:false,
      lastDose:-1,lastIssue:-10,foeId:0,window:.125*scale.windowScale,
      speed:scale.speedMult,interval:12-4*scale.scoreMult,grace:6-2*scale.scoreMult});
    this.sdk.setRiskMultiplier(1);
    this.issue([6],0);
    this.seq=1;
  }
  get time(){return this.sdk.songTime}
  fx(fn,...args){if(!this.silent)this.sdk.fx[fn](...args)}
  emit(type,data={}){if(!this.silent)this.events.push({type,t:this.time,...data})}
  active(type,i=this.i){return this.foes.filter(f=>f.kind===type&&f.start<=i&&i<=f.end)}
  blocked(p,i){
    return this.foes.some(f=>i>=f.start&&i<=f.end&&
      ((f.kind==='shield'&&f.p===p)||(f.kind==='lich'&&f.p%4===p%4)));
  }
  dirty(path,i){return this.active('slime',i).find(f=>f.p===path)}
  // Breadth-first search over beats, including waits, alternate hooks and cork interceptions.
  // Ticket heads are consumed oldest-first, exactly like a live throw.
  plan(from,limit=this.last,spare=0,preferSide=false){
    const tickets=this.orders, thieves=this.foes.filter(f=>f.kind==='thief');
    const done=tickets.map(o=>o.list.length);
    const initial={p:this.pos,h:this.hand?.p??-1,j:tickets.map(()=>0),mask:(1<<thieves.length)-1,path:[]};
    let front=[initial];
    for(let i=from;i<=Math.min(limit-spare,from+26)&&front.length;i++){
      const next=new Map();
      for(const a of front){
        const head=p=>tickets.findIndex((o,k)=>o.list[a.j[k]]===p);
        const actions=a.h<0?[1,-1,0]:preferSide&&!a.path.length?[1,-1,'toss',0]:['toss',1,-1,0];
        for(const d of actions){
          let {p,h,j,mask}=a;
          if(d==='toss'){
            const k=head(h);
            if(k<0||this.blocked(p,i))continue;
            if(preferSide&&!a.path.length&&!(p%2))continue;
            j=j.slice();j[k]++;
            if(!(p%2)||this.fever>i-from)thieves.forEach((f,n)=>{if(f.p===wrap((p%2?h:p)+4))mask&=~(1<<n)});
            h=-1;
          }else if(d){
            if(this.dirty(edge(p,d),i))continue;
            p=wrap(p+d);
            thieves.forEach((f,n)=>{if(f.p===p)mask&=~(1<<n)});
            if(h<0&&head(p)>=0&&!(this.stock[p]>i))h=p;
          }
          if(thieves.some((f,n)=>(mask&(1<<n))&&i>=f.end))continue;
          if(tickets.some((o,k)=>j[k]<done[k]&&i>=o.due-spare))continue;
          const path=[...a.path,d];
          if(!mask&&j.every((v,k)=>v===done[k]))return path;
          const id=p+':'+h+':'+j.join(',')+':'+mask;
          if(!next.has(id))next.set(id,{p,h,j,mask,path});
        }
      }
      front=Array.from(next.values());
    }
    return null;
  }
  issue(list,i,stone=false){
    const life=list.length===1?8:14;
    const stop=i<this.cues.boss?this.cues.boss-1:this.last;
    const o={list,life,due:Math.min(stop,i+life-1),clean:true,begun:false,stone,id:this.serial++};
    this.orders.push(o);
    while(!this.plan(i,stop,1)){
      if(o.due>=Math.min(stop,i+21)){this.orders.pop();return false}
      o.due++;o.life++;
    }
    this.lastIssue=i;
    return true;
  }
  recipes(i){
    const b=this.cues;
    if(i>=b.boss&&this.facets.length<4){
      const pending=facets.filter(p=>!this.facets.includes(p)&&!this.orders.some(o=>o.list[0]===p));
      if(this.orders.length<2&&pending.length)this.issue([pending[0]],i,true);
      if(i===b.boss&&!this.orders.some(o=>o.list[0]===4))this.issue([4],i,true);
    }else if((i<b.preview||i>=b.boss)&&(!this.orders.length||
          (i>=b.surge&&i<b.preview&&this.orders.length<2&&i>=b.surge+4&&i-this.lastIssue>=4))){
      const pair=this.phase>=2&&i<b.boss;
      for(let n=0;n<4;n++){
        const p=sequence[this.seq++%sequence.length];
        if(p===this.lastDose||this.orders.some(o=>o.list.includes(p)))continue;
        let q=sequence[this.seq%sequence.length];
        if(i>=b.raid&&i<=b.bank)q=wrap(p+4);
        // Keep simultaneous tickets visually distinct even after a delivery.
        if(this.orders.some(o=>o.list.includes(q)))q=[0,2,4,6].find(v=>v!==p&&!this.orders.some(o=>o.list.includes(v)))??q;
        if(this.issue(pair?[p,q]:[p],i)){
          if(pair)this.seq++;
          break;
        }
      }
    }
  }
  schedule(i){
    const b=this.cues;
    this.recipes(i);
    if(i>=b.boss&&i<b.outro&&(i-b.boss)%4===0){
      const p=(this.orders[0]?.list[0]??0)%4;
      // The clock never skips a swing. Allow extra fuse teeth for a detour.
      const due=this.orders.map(o=>o.due);
      for(let n=0;n<5;n++){
        if(this.spawn('lich',p,2,2)||this.spawn('lich',2-p,2,2))break;
        for(const o of this.orders)o.due=Math.min(this.last,o.due+1);
      }
      this.orders.forEach((o,k)=>o.life+=o.due-due[k]);
    }
    if(i===b.shield||i===b.raid||i===b.bank||i===b.surge||i===b.build||i===b.boss)this.nextHazard=i;
    if(i!==this.nextHazard||i>=b.preview&&i<b.boss||i>=b.outro)return;
    this.nextHazard=i+this.interval;
    const target=this.hand?.p??this.orders[0]?.list[0]??0;
    if(i<b.raid){
      this.spawn('shield',target,2,1);
    }else if(i>=b.surge&&i!==b.build&&(i<b.build||this.foeId%2===0)){
      const d=wrap(target-this.pos)<=4?1:-1;
      this.spawn('slime',edge(wrap(this.pos+d),d),2,3);
    }else{
      const far=wrap(target+4);
      if(!this.spawn('thief',far,0,this.grace)&&!this.spawn('thief',target,0,this.grace))
        this.spawn('shield',target,2,1);
    }
    this.foeId++;
  }
  spawn(kind,p,delay,length){
    const start=this.i+delay;
    const f={kind,p,born:this.i,start,end:start+length-1};
    this.foes.push(f);
    if(!this.plan(this.i,this.last,1)){this.foes.pop();return false}
    this.emit('warning',{p,kind});
    return true;
  }
  breakChain(){this.chain=this.fever=0;this.armed=false;this.sdk.setRiskMultiplier(1)}
  damage(p){
    if(this.hit===this.i)return;
    this.hit=this.i;this.hand=null;
    for(const o of this.orders)if(o.begun)o.clean=false;
    this.sdk.recordMiss(10);this.breakChain();this.fx('playDamage',.12);this.emit('hit',{p});
    if(this.sdk.health<=0)this.closed=true;
  }
  resetSpill(t=this.time){
    this.idleFrom=t;
    const next=this.beats.findLastIndex(b=>b.t<=t+2.34);
    this.spill=next>=this.i+2&&next<=this.last?next:Infinity;
  }
  finishBeat(){
    if(this.i<0||this.closed)return;
    if(this.i===this.spill){this.damage(this.pos);this.resetSpill()}
    for(const f of this.foes)if(f.kind==='thief'&&f.end===this.i){
      this.stock[f.p]=this.i+3;this.damage(f.p);
    }
    this.foes=this.foes.filter(f=>f.end>this.i);
    for(const o of this.orders)if(o.due<=this.i)this.damage(o.list[0]);
    this.orders=this.orders.filter(o=>o.due>this.i);
    // Hang the next ticket during the rest after a throw, before its first actionable beat.
    if(!this.orders.length&&this.i+1<this.cues.preview&&!this.closed&&
       (this.beats[this.i+1].t<this.sdk.duration*.22)===(this.phase===1))this.recipes(this.i+1);
  }
  begin(i){
    this.i=i;this.used=false;
    this.phase=this.sdk.getIntensityPhase().tier;
    if(this.fever&&!--this.fever){this.breakChain();this.fx('playChime',6,.09)}
    if(this.armed&&this.chain===3){
      this.fever=8;this.chain=0;this.armed=false;this.bursts++;this.sdk.setRiskMultiplier(8);
      this.fx('playDrum',66,.16);this.emit('fever');
      if(!this.silent)notes.slice(0,3).forEach((n,k)=>setTimeout(()=>this.fx('playChip',n,.1,'triangle',.08),k*65));
    }
    if(i>this.last){this.emit('stone',{complete:this.facets.length===4});return}
    this.schedule(i);
    for(const f of this.active('thief'))if(f.end-i<2)this.fx('playDrum',165,.06);
    if(this.sdk.autoPlay)this.bot();
    else if(this.queued?.i===i)this.act(this.queued.action,this.queued.clean);
    this.queued=null;
  }
  update(){
    while(this.i+1<this.beats.length&&this.time>=this.beats[this.i+1].t&&!this.closed){
      if(!this.resolved)this.finishBeat();
      if(this.closed)return;
      this.resolved=false;
      this.begin(this.i+1);
    }
    if(this.i>=0&&!this.resolved&&this.time>this.beats[this.i].t+this.window){
      this.finishBeat();this.resolved=true;
    }
    this.events=this.events.filter(e=>this.time-e.t<1.15);
  }
  input(action){
    if(this.sdk.autoPlay||this.closed)return;
    if(action==='fever'){if(this.chain===3)this.armed=true;return}
    const i=this.i>=0&&this.time-this.beats[this.i].t<=this.window?this.i:this.i+1;
    const dt=Math.abs(this.time-this.beats[i]?.t);
    if(i>this.last||dt>this.window){this.emit('early',{p:this.pos});return}
    if(i===this.i)this.act(action,dt<=this.window/2);
    else if(!this.queued)this.queued={i,action,clean:dt<=this.window/2};
  }
  bot(){
    if(this.chain===3)this.armed=true;
    if(!this.orders.length&&!this.active('thief').length){
      if(this.i>=this.spill-1)this.act(this.dirty(this.pos,this.i)?-1:1,true);
      return;
    }
    const side=this.hand&&!(this.pos%2)&&!this.active('thief').length&&
      (this.shots===2&&!this.sides||this.shots-this.sides*4>4);
    const path=(side&&this.plan(this.i,this.last,0,true))||this.plan(this.i);
    if(path?.length)this.act(path[0],true);
    else if(this.hand&&!this.blocked(this.pos,this.i))this.act('toss',true);
    else this.act(wrap((this.orders[0]?.list[0]??0)-this.pos)<=4?1:-1,true);
    if(this.chain===3)this.armed=true;
  }
  kick(p,cork){
    const f=this.active('thief').find(f=>f.p===p);
    if(!f)return false;
    this.foes=this.foes.filter(g=>g!==f);
    if(cork)this.rescues++;else this.kicks++;
    this.emit('kick',{p,cork});this.fx('playSlash',.065);this.fx('playDrum',112,.09);
    if(cork&&!this.silent)setTimeout(()=>this.fx('playDrum',148,.06),66);
    return true;
  }
  act(action,clean){
    if(this.used||this.closed||this.i>this.last)return;
    this.used=true;
    if(action==='toss'){this.toss(clean);return}
    if(action!==1&&action!==-1)return;
    const p=wrap(this.pos+action), dirt=this.dirty(edge(this.pos,action),this.i);
    if(dirt){this.foes=this.foes.filter(f=>f!==dirt);this.damage(this.pos);return}
    this.resetSpill();this.moved=true;this.hop={from:this.pos,t:this.time};
    if(pads[p][0]!==pads[this.pos][0])this.flip=pads[p][0]<pads[this.pos][0];
    this.pos=p;
    this.fx('playDrum',92,.08);this.kick(p,false);
    const o=this.orders.find(a=>a.list[0]===p);
    if(!this.hand&&o&&!(this.stock[p]>this.i)){
      this.hand={p,clean};o.begun=true;o.clean&&=clean;
      this.emit('pickup',{p});this.fx('playChip',notes[p/2],.045,'triangle',.055);
    }
  }
  toss(clean){
    if(!this.hand)return;
    const p=this.pos, h=this.hand.p, side=p%2===1;
    const o=this.orders.find(a=>a.list[0]===h);
    if(!o)return;
    if(this.blocked(p,this.i)){
      this.foes=this.foes.filter(f=>!(f.kind==='shield'&&f.p===p&&f.start===this.i));
      this.damage(p);return;
    }
    const far=wrap((side?h:p)+4),cork=!side||!!this.fever,steam=side||!!this.fever;
    const rescue=cork&&this.kick(far,true);
    if(cork)this.foes=this.foes.filter(f=>f.kind!=='shield'||f.p!==far);
    if(steam){
      const wall=side?p:wrap(p+1);
      this.foes=this.foes.filter(f=>f.kind!=='slime'||![wall,wrap(wall-1)].includes(f.p));
      this.fx('playWhoosh',.08,.10);
    }
    if(side)this.sides++;else this.shots++;
    this.emit('toss',{p,h,far,cork,steam,rescue,bell:this.seals===1});
    o.clean&&=clean&&this.hand.clean;
    this.resetSpill();this.hand=null;this.lastDose=h;o.list.shift();
    this.fx('playChime',1,.09);
    this.sdk.recordSuccess((side?100:150)+(!o.list.length?100:0)+(rescue?50:0),1);
    if(!o.list.length){
      this.seals++;this.orders=this.orders.filter(a=>a!==o);
      if(o.stone)this.facets.push(h);
      this.emit('seal',{p:h,stone:o.stone});this.fx('playChime',4,.08);
      if(o.clean)this.clean++;
      if(!this.fever){
        if(!o.clean)this.breakChain();
        else{this.chain=Math.min(3,this.chain+1);this.sdk.setRiskMultiplier(this.chain===1?2:4)}
      }
    }
  }
}
