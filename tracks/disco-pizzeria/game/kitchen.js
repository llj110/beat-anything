// All scheduling and judgement use integer indices into the recording's beat grid.
export function makeOrders(analysis, difficulty){
  const {beats,sections,drops}=analysis
  const near=t=>beats.findIndex(b=>b.t>=t-.002)
  const [open,rush]=drops.map(d=>near(d.t))
  const bridge=near(sections.find(s=>s.label==='bridge').start)
  const outro=near(sections.find(s=>s.label==='outro').start)
  const orders=[]
  // Of the 26 post-tutorial tickets, threaten 8, 17, or all 26.
  const level=['standard','master','overclock'].indexOf(difficulty)+1
  function add(start,pair=false,threshold=1,hazards=''){
    const active=level>=threshold?hazards:''
    const cracked=active.includes('x'), olive=active.includes('o'), fuse=active.includes('f')
    const rest=olive?(pair?3:1):-1
    const route=park=>{
      const moves=pair?(park?'TSTSDD':'TSDTSD'):'TSD'
      const keys=[...moves]
      if(olive) keys.splice(rest,0,'-')
      return keys
    }
    const stars=route(true), singles=route(false)
    orders.push({start,end:start+stars.length-1,pair,cracked,olive,fuse,rest,
      stars,singles,outro:start>=outro,bridge:start===bridge})
  }
  const bars=beats.map((b,i)=>b.beatInBar===0?i:-1).filter(i=>i>0&&i<open)
  bars.forEach((i,j)=>add(i,false,[4,4,1,2,3,2,1][j],'f'))
  add(open,true,3,'f')
  add(open+7,false,2,'f')
  add(open+11,true,1,'x')
  add(open+18,false,3,'f')
  add(open+22,true,2,'xf')
  add(bridge-4,false,3,'f')
  add(bridge,true,1,'x')
  add(bridge+8,false,1,'o')
  add(bridge+12,true,3,'xo')
  add(bridge+19,false,2,'of')
  add(rush-9,false,3,'f')
  add(rush-5,false,2,'o')
  add(rush,true,1,'of')
  add(rush+7,true,2,'xf')
  add(rush+13,true,3,'xof')
  add(outro-12,true,1,'xof')
  add(outro-5,false,2,'of')
  add(outro,false,3,'f')
  add(outro+3,false,2,'f')
  add(outro+6,true,3,'xf')
  add(outro+12,true,1,'xof')
  return orders
}

export function beatAt(beats,t){
  let lo=0, hi=beats.length-1
  while(hi-lo>1){
    const m=(lo+hi)>>1
    if(beats[m].t<=t)lo=m
    else hi=m
  }
  return lo+(t-beats[lo].t)/(beats[hi].t-beats[lo].t)
}
export class Kitchen{
  constructor(sdk,emit){
    this.sdk=sdk
    this.emit=emit
    this.beats=sdk.analysis.beats
    this.reset()
  }
  reset(t=0){
    this.orders=makeOrders(this.sdk.analysis,this.sdk.difficulty)
    this.scale=this.sdk.getDifficultyScale()
    this.window=.125*this.scale.windowScale
    this.stats={starPairs:0,feverPies:0,cleanPies:0,teeth:0}
    this.assisted=this.sdk.autoPlay || t>0
    this.heat=this.feverEnd=0
    this.sdk.setRiskMultiplier(1)
    this.lastPress=-1
    this.cancelled=new Set()
    this.index=0
    this.nextOrder()
    if(t>0)this.seek(t)
  }
  seek(t){
    // Join the current ticket with plausible food in flight. Never pay for a seek.
    this.assisted=true
    this.lastPress=-1
    this.cancelled.clear()
    this.heat=this.feverEnd=0
    this.sdk.setRiskMultiplier(1)
    this.index=this.orders.findIndex(o=>this.beats[o.end].t+this.window>=t)
    if(this.index===-1)this.index=this.orders.length
    this.nextOrder()
    if(!this.order)return
    while(this.order && this.beats[this.due].t+this.window<t){
      this.contact(this.move,0,true)
    }
  }
  nextOrder(){
    this.order=this.orders[this.index++]
    this.due=this.order?.start??Infinity
    this.pie=this.fork=null
    this.parked=false
    this.delivered=0
    this.route=this.order?.stars
  }
  get move(){return this.route?.[this.due-this.order.start]}
  get choice(){return !!this.order?.pair && !this.order.cracked && this.due===this.order.start+2}
  clearHeat(){
    this.feverEnd=this.heat=0
    this.sdk.setRiskMultiplier(1)
  }
  spoil(reason){
    const order=this.order
    this.cancelled.add(order)
    this.sdk.recordMiss(10)
    this.clearHeat()
    this.emit('miss',{reason,order,pie:this.pie,move:this.move,beat:this.due})
    this.nextOrder()
  }
  spend(i){
    if(this.heat<3 || this.feverEnd)return
    this.heat=0
    this.feverEnd=i+8
    this.sdk.setRiskMultiplier(8)
    this.emit('fever',{beat:i})
  }
  step(t){
    if(this.sdk.autoPlay)this.assisted=true
    // Process each crossing once, even if a browser frame spans multiple beats.
    while(this.order && this.sdk.health>0){
      const i=this.due,delta=t-this.beats[i].t
      if(delta<0)break
      if(this.feverEnd && i>=this.feverEnd)this.clearHeat()
      if(this.move==='-'){ this.due++; continue }
      if(this.sdk.autoPlay){
        // Bank heat until a delivery, maximizing coverage of consecutive trays.
        if(this.move==='D')this.spend(i)
        this.judge(this.move,i,0)
      }else if(delta>this.window)this.spoil('late')
      else break
    }
    if(this.feverEnd && t>=this.beats[this.feverEnd]?.t)this.clearHeat()
  }
  input(key,t){
    if(this.sdk.autoPlay || this.sdk.health<=0)return
    this.step(t)
    if(this.sdk.health<=0)return
    const i=Math.max(0,Math.min(this.beats.length-1,Math.round(beatAt(this.beats,t))))
    const error=Math.abs(t-this.beats[i].t)
    if(key==='E'){
      if(error<=this.window)this.spend(i)
      return
    }
    if(this.lastPress===i){
      if(key===this.lastKey || this.cancelled.has(this.lastOrder))return
      if(this.lastOrder===this.order)this.spoil('wrong')
      else{
        // A chord on a closing tray spoils that ticket, never the next one.
        this.cancelled.add(this.lastOrder)
        this.sdk.recordMiss(10)
        this.clearHeat()
        this.emit('miss',{reason:'wrong',order:this.lastOrder,beat:i})
      }
      return
    }
    if(!this.order || t<this.beats[this.order.start].t-.26)return
    this.judge(key,i,error)
  }
  judge(key,i,error){
    if(i!==this.due || error>this.window ||
      (key!==this.move && !(this.choice && key==='D'))){
      this.spoil(i===this.order.start+this.order.rest?'olive':key==='D'?'tray':'wrong')
      return
    }
    this.lastPress=i
    this.lastKey=key
    this.lastOrder=this.order
    this.contact(key,error)
  }
  contact(key,error,preview=false){
    const i=this.due, o=this.order
    if(this.feverEnd && i>=this.feverEnd)this.clearHeat()
    if(key==='T'){
      if(this.pie){
        this.fork=this.pie
        this.parked=true
      }
      this.pie={toss:i,errors:[error],top:null}
    }else if(key==='S'){
      this.pie.top=i
      this.pie.errors.push(error)
    }else if(key==='D'){
      if(this.choice)this.route=o.singles
      const pie=this.fork || this.pie
      pie.errors.push(error)
      const pair=this.parked && this.delivered===1
      if(!preview){
        const clean=pie.errors.every(e=>e<=this.window/2)
        this.sdk.recordSuccess((100+(pair?150:0))*(this.feverEnd?2:1),1)
        if(pair)this.stats.starPairs++
        if(clean)this.stats.cleanPies++
        if(this.feverEnd)this.stats.feverPies++
        else{
          this.heat=clean?Math.min(3,this.heat+1):0
          this.sdk.setRiskMultiplier([1,2,4,4][this.heat])
        }
        if(o.outro && i===o.end)this.stats.teeth++
        this.emit('serve',{beat:i,pair,clean,fork:!!this.fork,fever:!!this.feverEnd,dodge:o.fuse&&i===o.end})
      }
      if(this.fork)this.fork=null
      else this.pie=null
      this.delivered++
    }
    if(!preview && (key==='T'||key==='S'))this.emit(key,{beat:i,park:key==='T'&&!!this.fork})
    if(++this.due>o.end)this.nextOrder()
  }
}
