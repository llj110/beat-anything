// Live input, replay and the planner all resolve the same discrete turn.
export const directions = [9, -1, -9, 1]; // clockwise from six o'clock
export const altar = 31, LUNGE = 2;
export const distance = (a,b) => Math.abs(a%9-b%9)+Math.abs(Math.floor(a/9)-Math.floor(b/9));
const valid = (p,q) => q>=0 && q<63 && distance(p,q)===1;
const gates = [9,53,6,56,17,45,2,60];
const corners = [39,21,23,41];
const foe = (id,kind,p) => ({id,kind,p,hp:['slime','beetle'].includes(kind)?1:2,wait:0,path:[],face:9});
export const opening = s => altar+directions[s.broken%4];
export const cross = p => [p,...directions.map(d=>p+d).filter(q=>valid(p,q))];
const elite = e => e.kind==='gold' || e.kind==='phantom';

export function makeDungeon(analysis,difficulty='standard') {
  const {beats}=analysis;
  const level=difficulty==='overclock'?2:difficulty==='master'?1:0;
  const phase=beats.map((_,i)=>i<32?0:i<64?1:i<112?2:3);
  const fires=beats.map((_,i)=>{
    if(i<32)return [];
    const f=phase[i], start=[0,32,64,112][f], n=i-start;
    const period=[[4,3,2],[3,2,1],[2,2,1]][f-1][level];
    if(n%period)return [];
    const k=n/period;
    if(f<3)return [corners[(k+f-1)%4]];
    // Alternate diagonals. Higher difficulties extend the pattern outwards.
    const pair=k%2?[21,41]:[39,23];
    if(level || k%2===0)pair.push(...(k%2?[15,47]:[11,51]));
    return pair;
  });
  const sweeps=beats.map((_,i)=>{
    if(i<64 || (i-64)%4!==3)return [];
    const d=directions[Math.floor((i-64)/4)%4], ray=[];
    for(let p=altar;valid(p,p+d);p+=d)ray.push(p+d);
    return ray;
  });

  function fresh(i=0) {
    const s={
      i,broken:0,hp:5,safeUntil:-1,hero:58,face:-9,readyAt:0,cleaveUntil:0,
      coins:[],count:0,mult:1,won:false,bombs:[],relics:[],gates:[],last:-1,
      trapKills:0,bombChains:0,bombTeeth:0,lunges:0,crits:0,arms:0,nextId:3,
      enemies:[foe(0,'slime',55),foe(1,'guard',9),foe(2,'guard',17)],
    };
    if(i>32)addWave(s,1);
    if(i>64)addWave(s,2);
    for(const e of s.enemies)if(e.kind!=='guard')aim(s,e);
    return s;
  }
  const occupied=(s,p)=>p===s.hero || s.enemies.some(e=>e.p===p) || s.gates.some(e=>e.p===p);
  function spawn(s,kind,preferred,queue=false) {
    const start=(s.nextId+s.i)%gates.length;
    const p=[preferred,...gates.slice(start),...gates.slice(0,start)].find(q=>q!=null && !occupied(s,q));
    if(p!=null)(queue?s.gates:s.enemies).push(foe(s.nextId++,kind,p));
  }
  function addWave(s,f) {
    if(f===1){
      spawn(s,'phantom',27);
      spawn(s,'beetle',42);
      spawn(s,'guard',49); // Its escort can be caught in the first cross.
    }else if(f===2){
      if(!s.enemies.some(e=>e.kind==='phantom'))spawn(s,'phantom',27);
      spawn(s,'phantom',35);
      spawn(s,'gold',4);
      if(!s.enemies.some(e=>e.kind==='beetle'))spawn(s,'beetle',20);
    }
  }

  function aim(s,e) {
    const choices=directions.map(d=>e.p+d).filter(q=>valid(e.p,q) && q!==altar);
    const cost=q=>{
      const step=q-e.p;
      const short=e.kind==='phantom' && ![q+step,q+2*step].every(p=>p!==altar && valid(p-step,p));
      return distance(q,s.hero)+(s.enemies.some(o=>o.p===q)?3:0)+(short?6:0);
    };
    choices.sort((a,b)=>cost(a)-cost(b));
    e.face=choices[0]-e.p;
    e.path=[choices[0]];
    if(e.kind==='phantom'){
      for(let q=choices[0];e.path.length<3 && valid(q,q+e.face) && q+e.face!==altar;)e.path.push(q+=e.face);
      e.wait=2;
    }else e.wait=1;
  }

  function turn(s,d) {
    const i=s.i,f=phase[i],h=s.hero;
    const ev={from:h,d,valid:false,hurt:false,points:0,hits:[],dead:[],blasts:[],swing:[],critTiles:[],
      fire:fires[i],sweep:sweeps[i],mult:s.mult};
    const hurt=()=>{
      if(s.safeUntil>=i)return;
      s.hp--;s.safeUntil=i+1;ev.hurt=true;
    };
    const crack=(bomb=false)=>{
      ev.tooth=true;
      ev.hits.push(altar);
      s.won=++s.broken===13;
      if(bomb)s.bombTeeth++;
      ev.points+=s.won?1500:bomb?800:250;
    };
    const at=p=>s.enemies.find(e=>e.p===p);
    const removeEnemy=e=>{s.enemies=s.enemies.filter(o=>o!==e)};
    const kill=(e,cause)=>{
      removeEnemy(e);
      ev.dead.push(e);
      if(cause==='trap'){s.trapKills++;ev.points+=300}
      if(cause==='bomb'){s.bombChains++;ev.points+=400}
      if(elite(e) || cause==='trap'){
        s.relics.push({p:e.p,kind:(e.id+s.trapKills)%2?'crown':'cleave'});
      }else s.coins.push(e.p);
    };
    const strike=(e,dir,crit=false)=>{
      if(e.kind==='gold' && dir===-e.face){ev.blocked=e.p;return false}
      ev.hits.push(e.p);
      ev.points+=crit?350:100;
      if(crit){s.crits++;ev.critTiles.push(e.p)}
      if(e.kind==='beetle'){
        removeEnemy(e);
        s.bombs.push({p:e.p,due:i+1});
        ev.armed=true;s.arms++;
      }else if((e.hp-=crit?2:1)<=0)kill(e,'blade');
      else {e.path=[];e.wait=0;e.rest=1}
      return true;
    };
    // A vault needs a legal landing. A front shield stops the entire thrust.
    if(d===LUNGE && i>=s.readyAt){
      const mid=h+s.face,end=mid+s.face;
      if(valid(h,mid) && valid(mid,end) && mid!==altar && end!==altar){
        const targets=[at(mid),at(end)].filter(Boolean);
        if(!targets.some(e=>e.kind==='gold' && e.face===-s.face)){
          for(const e of targets)strike(e,s.face,true);
          s.hero=end;s.readyAt=i+4;s.lunges++;
          ev.valid=ev.lunge=true;ev.dir=s.face;
        }
      }
    }else if(directions.includes(d)){
      s.face=d;
      const dest=h+d;
      if(valid(h,dest)){
        if(dest===altar){
          if((s.broken<12 && h===opening(s)) || (s.broken===12 && f===3)){
            ev.valid=true;crack();
          }
        }else if(!at(dest)){s.hero=dest;ev.valid=true}
        const span=Math.abs(d)===1?9:1;
        ev.swing=[dest];
        if(i<s.cleaveUntil)ev.swing.push(...[dest-span,dest+span].filter(q=>valid(dest,q)));
        for(const p of ev.swing){
          const e=at(p);
          if(e && strike(e,d))ev.valid=true;
        }
      }
    }
    if(s.hero!==h){
      s.last=h;
      const picked=s.coins.filter(p=>p===s.hero).length;
      if(picked){
        ev.coin=true;ev.points+=50*picked;s.count+=picked;
        s.mult=Math.max(s.mult,Math.min(4,s.mult*2**picked));
        s.coins=s.coins.filter(p=>p!==s.hero);
      }
      for(const relic of s.relics.filter(r=>r.p===s.hero)){
        ev.relic=relic.kind;
        if(relic.kind==='crown')s.mult=Math.min(8,s.mult*2);
        else s.cleaveUntil=i+9;
        ev.points+=125;
      }
      s.relics=s.relics.filter(r=>r.p!==s.hero);
    }
    if(s.won){
      s.enemies=[];s.gates=[];s.bombs=[];s.i++;
      return ev;
    }

    // Detonate after the escape step, before enemies leave the marked cross.
    const queue=s.bombs.filter(b=>b.due<=i).map(b=>b.p);
    s.bombs=s.bombs.filter(b=>b.due>i);
    for(const center of queue){
      ev.blasts.push(center);
      for(const p of cross(center)){
        if(p===s.hero)hurt();
        if(p===altar && s.broken<12)crack(true);
        const other=s.bombs.find(b=>b.p===p);
        if(other){s.bombs=s.bombs.filter(b=>b!==other);queue.push(p);s.bombChains++}
        const e=at(p);
        if(!e)continue;
        ev.hits.push(p);
        if(e.kind==='beetle')queue.push(p);
        kill(e,'bomb');
      }
    }
    for(const e of s.enemies){
      if(i===0 || !e.wait || --e.wait>0)continue;
      for(const q of e.path){
        if(at(q))break;
        if(q===s.hero){hurt();ev.attacker=e.id;break}
        e.p=q;
      }
      if(e.kind==='phantom')ev.charge=true;
      e.rest=e.kind==='phantom'?2:1;e.path=[];
    }
    if(ev.fire.includes(s.hero) || ev.sweep.includes(s.hero))hurt();
    for(const p of ev.fire){
      const e=at(p);
      if(e){ev.hits.push(p);kill(e,'trap')}
    }

    // Reinforcements signal at a gate for a full beat. Never spawn on the knight.
    for(const e of s.gates)if(e.p!==s.hero && !at(e.p))s.enemies.push(e);
    s.gates=[];
    if(f && phase[i-1]!==f)addWave(s,f);
    const cadence=[8,6,5,4][f]-level;
    if((i+1)%cadence===0){
      const roster=[];
      if(f)roster.push('beetle','phantom');
      if(f>=2)roster.push('gold','phantom');
      roster.push('slime','guard','guard');
      if(level)roster.push(f?'beetle':'slime');
      const offset=Math.floor((i+1)/cadence)%roster.length;
      const rotation=[...roster.slice(offset),...roster.slice(0,offset)];
      const missing=rotation.find(kind=>{
        const quota=roster.filter(k=>k===kind).length;
        return s.enemies.filter(e=>e.kind===kind).length<quota;
      });
      if(missing)spawn(s,missing,null,true);
    }
    for(const e of s.enemies){
      if(e.kind==='slime' || e.kind==='beetle')aim(s,e);
      else if(e.rest)e.rest--;
      else if(!e.wait)aim(s,e);
    }
    if(!ev.valid || ev.hurt)s.mult=1;
    s.i++;
    return ev;
  }

  // Evaluate legal actions with the exact committed attacks. Space out the
  // demo's strikes to keep the rotating breach in play through both drops.
  function plan(s,depth=2) {
    let best={value:-Infinity};
    for(const d of [...directions,LUNGE]){
      const t={...s,coins:[...s.coins],bombs:[...s.bombs],relics:[...s.relics],
        enemies:s.enemies.map(e=>({...e})),gates:s.gates.map(e=>({...e}))};
      const ev=turn(t,d);
      if(!ev.valid)continue;
      const attack=s.broken<Math.min(12,1+Math.floor(s.i/9)) || s.i>=138;
      const goals=attack?[opening(t)]:[...t.relics.map(r=>r.p),...t.coins,...t.enemies.map(e=>e.p)];
      const dist=Math.min(9,...goals.map(p=>distance(p,t.hero)));
      let value=(ev.hurt?-500:0)+(ev.tooth?(attack?130:-55):0)
        +(t.bombChains-s.bombChains)*55+(ev.armed?42:0)+(ev.lunge?(ev.hits.length?32:6):0)
        +(ev.relic?22:ev.coin?10:ev.hits.length?7:0)+Math.min(30,ev.points*.025)
        -dist*6-(t.hero===s.last?3:0);
      if(depth>1 && !t.won && t.hp && t.i<beats.length)value+=.72*plan(t,depth-1).value;
      if(value>best.value)best={d,value};
    }
    return best.d?best:{d:0,value:-500};
  }
  return {fresh,turn,plan,fires,sweeps,phase};
}
