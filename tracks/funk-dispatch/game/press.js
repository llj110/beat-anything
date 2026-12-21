// Slots are eighth notes inside the measured bars. Lowercase contacts follow
// nearby mid/high attacks. T, J and F occupy two slots with a single mouth cue.
const score=[
  '.....a..','A...A...','A.....a.','..A...A.',
  'S..d..A.','..S.D...','A..d..S.','..A.A.S.',
  'A..d..S.','A.A.S..d','S..dA.A.','S.A.S..d',
  'A.S.T...','A..s..T.','A.S..T..','A.A.S.T.',
  'J.A.S.D.','A.S.J.A.','S..dA.J.','A.S.J.D.',
  'A..dS.T.','A.S..dA.','S..dAT..','A.S.T..d',
  'A..dS.J.','A.S.J.AD','A.SD..T.','A.S.J.DA',
  'A.S.F.D.','A.S..F.D','A.S.F.D.','A.SF....'
]
const paired='TJF'
export function makeChart(analysis,difficulty){
  const beats=analysis.beats, notes=[], attacks=analysis.onsets.filter(o=>o.band==='mid'||o.band==='high')
  const time=(bar,i)=>{
    const k=bar*4+Math.floor(i/2)
    return i%2?(beats[k].t+beats[k+1].t)/2:beats[k].t
  }
  for(const b of beats.filter(b=>b.beatInBar===0&&b.bar<score.length)){
    const bar=b.bar,row=score[bar].split('')
    const harder=bar>=7&&(difficulty==='overclock'||(difficulty==='master'&&bar%2===1))
    if(harder){
      const free=i=>row[i]==='.'&&!paired.includes(row[i-1]||'-')&&(bar!==31||i<4)
      const slots=[3,5,1,7,4,6,2,0].filter(free)
      const single=row.findIndex((n,i)=>n.toUpperCase()==='D'&&i<7&&free(i+1))
      const skip=slots.find(i=>row[i-2]==='A'||row[i+2]==='A')
      if(bar>=12&&bar%2&&single>=0)row[single]='T'
      else if(skip!=null&&bar%2===0)row[skip]='A'
      else if(slots.length)row[slots[0]]=bar===31?'A':bar%2?'d':'s'
    }
    for(let i=0;i<8;i++){
      const ch=row[i],kind=ch.toUpperCase()
      if(ch==='.')continue
      let t=time(bar,i)
      if(ch!==kind){
        const attack=attacks.find(o=>Math.abs(o.t-t)<.041)
        if(attack)t=attack.t
      }
      const note={t,bar,kind,tool:kind==='A'?0:kind==='S'?1:2,slot:bar*8+i}
      notes.push(note)
      if(paired.includes(kind)){
        const tail={...note,t:time(bar,i+1),slot:note.slot+1,tail:true}
        const pair={head:note,tail,deadline:time(bar,8)-.025}
        tail.pair=note.pair=pair
        notes.push(tail)
      }
    }
  }
  return notes
}

export class Press {
  constructor(sdk,emit){
    this.sdk=sdk
    this.analysis=sdk.analysis
    this.beats=this.analysis.beats
    this.emit=emit
    this.reset()
  }
  reset(t=0){
    this.notes=makeChart(this.analysis,this.sdk.difficulty)
    this.scale=this.sdk.getDifficultyScale()
    this.window=.125*this.scale.windowScale
    this.ink=this.air=this.echoes=this.ghosts=this.feverCount=0
    this.staples=[false,false,false,false]
    this.locks=[0,0,0]
    this.echo=null
    this.clock=t
    this.index=0
    this.assisted=this.sdk.autoPlay||t>0
    this.clearStrip()
    for(const n of this.notes)if(n.t<t-.001){
      n.skip=true
      if(n.pair)n.pair.skipped=true
    }
  }
  // Convert both ways, retaining the unequal lengths of measured beats.
  position(t){
    let lo=0,hi=this.beats.length-1
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(this.beats[mid].t<=t)lo=mid
      else hi=mid
    }
    return lo+(t-this.beats[lo].t)/(this.beats[hi].t-this.beats[lo].t)
  }
  time(pos){
    const i=Math.min(127,Math.max(0,Math.floor(pos)))
    return this.beats[i].t+(pos-i)*(this.beats[i+1].t-this.beats[i].t)
  }
  clearStrip(){
    this.strip=0
    this.expires=this.queued=this.feverEnd=Infinity
    this.sdk.setRiskMultiplier(1)
  }
  get fever(){return Number.isFinite(this.feverEnd)}
  get ready(){return this.strip===7&&this.queued===Infinity}
  queue(t){
    if(!this.ready)return
    const pos=this.position(t)
    this.queued=Math.ceil((pos-.001)/4)*4
    this.emit('fold',t)
  }
  advance(t){
    const pos=this.position(t)
    if(pos>=this.feverEnd||pos>this.expires)this.clearStrip()
    if(pos>=this.queued){
      this.feverEnd=this.queued+8
      this.queued=Infinity
      this.strip=0
      this.feverCount++
      this.sdk.setRiskMultiplier(8)
      this.emit('fever',t)
    }
    if(this.sdk.autoPlay&&this.ready){
      const upcoming=this.analysis.drops.find(d=>d.t>=t)
      const wait=upcoming?this.position(upcoming.t)-pos:Infinity
      // Save a completed strip for the drop if another Fever would overrun it.
      if(wait>12||wait<3.9)this.queue(t)
    }
  }
  mark(tool,t){
    if(this.fever)return
    if(!this.strip)this.expires=this.position(t)+8
    this.strip|=1<<tool
    if(this.strip===7)this.expires=Infinity
    this.sdk.setRiskMultiplier(this.strip===7?4:(this.strip&(this.strip-1))?2:1)
  }
  hit(n,t,echo=false){
    n.hit=true
    const tool=n.tool
    if(tool===0)this.ink=Math.min(2,this.ink+1)
    if(tool===1&&this.ink&&this.air<2){this.ink--;this.air++}
    if(tool===2){
      if(n.kind==='D'||n.kind==='T'||(n.tail&&n.pair.head.hit))this.ghosts++
      if(n.kind==='F'&&n.tail&&n.pair.head.hit)this.staples[n.bar-28]=true
      if(echo)this.echoes++
    }
    this.mark(tool,t)
    this.sdk.recordSuccess(echo?200:100,1)
    this.emit(echo?'echo':'hit',t,n)
  }
  strike(tool,t,hold=false){
    if(t<this.locks[tool]||this.sdk.health<=0)return
    const n=this.notes.find(n=>!n.hit&&!n.skip&&n.tool===tool&&Math.abs(n.t-t)<=this.window)
    if(!n){
      this.locks[tool]=this.time(this.position(t)+.5)
      this.emit('dry',t,{tool})
      return
    }
    this.hit(n,t)
    if(tool===2&&hold&&this.air&&!n.tail){
      this.echo={t:n.pair?.tail.t??this.time(this.position(n.t)+.5),source:n}
    }
  }
  release(){this.echo=null}
  blow(t){
    this.echo=null
    if(!this.air)return
    this.air--
    const target=this.notes.find(n=>n.tool===2&&!n.hit&&!n.skip&&Math.abs(n.t-t)<=this.window)
    if(target)this.hit(target,t,true)
    else this.emit('gust',t,{tool:2})
    const next=this.notes.find(n=>n.tool===0&&!n.hit&&!n.skip&&n.t>t&&n.t-t<this.approach)
    if(!next||next.moved)return
    const later=this.time(this.position(next.t)+1)
    if(later>this.notes.at(-1).t||this.notes.some(n=>Math.abs(n.t-later)<.255))return
    next.moved=true;next.original=next.t;next.t=later;next.blownAt=t
    this.notes.sort((a,b)=>a.t-b.t)
  }
  miss(n,t){
    this.sdk.recordMiss(10)
    this.clearStrip()
    this.emit('miss',t,n)
  }
  get approach(){
    const tier=this.sdk.getIntensityPhase().tier
    return [0,1.16,1.02,.94,.86][tier]/this.scale.speedMult
  }
  update(t){
    if(this.sdk.health<=0)return
    if(this.sdk.autoPlay)this.assisted=true
    // Resolve due actions in musical order, including frames spanning an offbeat.
    // Re-read the next event after a gust because the landing order can change.
    for(;;){
      const next=this.notes.find(n=>!n.hit&&!n.skip)
      const when=next?next.t+(this.sdk.autoPlay?0:this.window):Infinity
      const echo=this.echo?.t??Infinity
      const staple=this.notes.find(n=>n.kind==='F'&&n.tail&&!n.pair.checked&&!n.pair.skipped)
      const deadline=staple?.pair.deadline??Infinity
      const due=Math.min(when,echo,deadline)
      if(due>t||!this.sdk.health)break
      this.advance(due)
      if(due===echo){this.blow(due);continue}
      if(due===deadline){
        staple.pair.checked=true
        if(!this.staples[staple.bar-28])this.miss(staple,due)
        continue
      }
      if(this.sdk.autoPlay&&this.locks[next.tool]<=due){
        this.strike(next.tool,due,Boolean(next.pair&&!next.tail&&this.air))
      }
      if(!next.hit){
        next.skip=true
        if(next.kind!=='F')this.miss(next,due)
      }
    }
    this.clock=t
    this.advance(t)
  }
}
