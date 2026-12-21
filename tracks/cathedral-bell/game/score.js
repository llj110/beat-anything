// The marked beats are indices into Crusade, never times on a synthesized grid.
// Each two-beat figure owns both slots before higher difficulties fill the rests.
const figures = new Map([
  [26, 'armor'], [32, 'armor'], [38, 'armor'], [50, 'echo'],
  [52, 'armor'], [56, 'fork'], [62, 'fork'], [70, 'armor'], [74, 'fork'],
  [78, 'armor'], [82, 'fork'], [86, 'fork'], [94, 'fork'],
  [98, 'armor'], [102, 'fork'], [106, 'armor'], [110, 'fork']
]);
const singles = [2,4,6,8,10,12,14,16,18,20,22,24,28,30,36,40,42,44,47,60,64,66,68,72,76,80,84,88,90,92,96,100,104,108];
const forced = {2:1,4:0,6:2,26:2,27:1,50:2,51:0,56:0,57:2,82:2,83:0,86:0,87:2,110:1,111:0};

export function compose(analysis, scale) {
  const { beats, onsets, sections, drops } = analysis;
  const accents = new Map(onsets.map(o => [o.snappedT, o]));
  const marked = new Map();
  const bars = new Map();
  beats.forEach((beat,i) => {
    if (i < 2 || i > 111 || !accents.has(beat.t)) return;
    if (!bars.has(beat.bar)) bars.set(beat.bar, []);
    bars.get(beat.bar).push(i);
  });
  for (const [i,kind] of figures) {
    if (!accents.has(beats[i].t) || !accents.has(beats[i+1].t)) continue;
    marked.set(i,kind === 'armor' ? 'armor' : 'seed');
    marked.set(i+1,kind === 'armor' ? 'heart' : kind);
  }
  const budget = 2 * scale.scoreMult;
  for (const [bar,ids] of bars) {
    const time = beats[ids[0]].t;
    const section = sections.find(s => time >= s.start && time < s.end);
    const surge = drops.some(d => Math.abs(d.t-time) < .01);
    const quieter = section.label === 'build' && section.id === 4 && bar < 19;
    const count = bar === 0 ? 1 : Math.min(ids.length, budget - (quieter && budget>2 ? 1 : 0));
    const weight = i => {
      const o = accents.get(beats[i].t);
      return (singles.includes(i) ? 4 : 0) + (surge && beats[i].beatInBar === 0 ? 2 : 0)
        + o.high + .65*o.sub + o.strength;
    };
    const used = ids.filter(i => marked.has(i)).length;
    const free = ids.filter(i => !marked.has(i)).sort((a,b) => weight(b)-weight(a));
    for (const i of free.slice(0,Math.max(0,count-used))) marked.set(i,'shard');
  }
  // Bridge long rests between complete figures with an accented downbeat.
  // In the finale, the falling branches add their own impacts between pairs.
  for(const i of [24,36,60,68,92,96,100,104,108]) {
    if(accents.has(beats[i].t) && !marked.has(i)) marked.set(i,'shard');
  }
  const events = [];
  for (const [i,kind] of [...marked].sort(([a],[b])=>a-b)) {
    const prev = events.at(-1);
    let lane = forced[i] ?? ([1,0,2,1,2,0,2,0,1,0,2][events.length%11]);
    if (forced[i] == null && lane === prev?.lane) lane = (lane+1+(i%2))%3;
    if (forced[i] == null && lane === forced[i+1]) lane = 3-lane-prev.lane;
    const {t,bar} = beats[i];
    const flight = (t-beats[i-2].t)/scale.speedMult;
    const e = {i,t,bar,kind,lane,arrival:t-flight,done:false,reflection:null};
    if (kind==='fork' || kind==='echo') e.reflection=prev.lane;
    if (kind==='heart') { e.arrival=prev.t; prev.target=lane; e.origin=prev.lane; }
    if (kind==='heart' || e.reflection!=null) prev.link=e;
    events.push(e);
  }
  return events;
}

export class Defense {
  constructor(sdk, emit) {
    this.sdk=sdk;
    this.emit=emit;
    this.reset();
  }
  reset(time=0) {
    const scale=this.sdk.getDifficultyScale();
    this.events=compose(this.sdk.analysis,scale);
    this.window=Math.round(115*scale.windowScale)/1000;
    this.stats={parries:0,largestToll:0,tolls:0,precise:0,armor:0};
    this.assisted=this.sdk.autoPlay || time>0;
    this.position(time);
  }
  position(time) {
    this.arm=null;
    this.anchor=null;
    this.pending=null;
    this.panes(0);
    this.lastToll=-10;
    this.cursor=this.events.findIndex(e=>e.t>=time);
    if(this.cursor<0) this.cursor=this.events.length;
    this.events.forEach(e=>{
      e.done=e.t<time;
      e.committed=false;
      e.partial=null;
      e.suppress=false;
    });
    // Seeking into the second half leaves one playable note.
    const next=this.events[this.cursor];
    if (next && next.reflection!=null) next.suppress=true;
    this.beat=this.sdk.analysis.beats.findIndex(b=>b.t>=time);
    if(this.beat<0) this.beat=this.sdk.analysis.beats.length;
  }
  panes(n) {
    this.charge=Math.min(6,Math.max(0,n));
    this.sdk.setRiskMultiplier(2**Math.floor(this.charge/2));
  }
  release(key) {
    if(this.arm===key) this.arm=null;
    if(this.anchor?.key===key) this.anchor=null;
    if(this.pending?.key===key) this.pending.released=true;
  }
  armBell(key,pressedAt=this.sdk.songTime) {
    if(this.charge===6 && !this.arm) {
      this.arm=key;
      this.armedAt=pressedAt;
    }
  }
  // Briefly buffer fresh presses so a chord never wins by DOM event order.
  press(lane,key,t) {
    if (this.pending && t-this.pending.t<=.022) {
      this.pending.chord=true;
      return;
    }
    this.flush(t);
    this.pending={lane,key,t,held:this.anchor};
    this.emit('swing',{lane,t});
  }
  flush(t) {
    const p=this.pending;
    if (!p || t-p.t<.022) return;
    this.pending=null;
    this.strike(p.chord?-1:p.lane,p.key,p.t,p.held,p.released);
  }
  strike(lane,key,t,held,released=false) {
    const e=this.events.find(n=>Math.abs(n.t-t)<=this.window);
    if (!e || e.done || e.committed) {
      if(!e) this.panes(this.charge-1);
      if(this.charge<6) this.arm=null;
      return;
    }
    e.committed=true;
    const double=e.reflection!=null && !e.suppress;
    const reflect=double && held?.i===e.i-1 && held.lane===e.reflection && lane===e.lane;
    const primary=lane===e.lane;
    const old=double && lane===e.reflection;
    if (!primary && !old) return;
    const armor=e.kind==='armor';
    this.sdk.recordSuccess(armor?50:100,0);
    this.emit('hit',{lane,t,armor,kind:e.kind});
    if(armor) this.stats.armor++;
    if(reflect) {
      this.stats.parries++;
      this.sdk.recordSuccess(100,0);
      this.emit('parry',{lane,from:e.reflection,t});
    }
    if (!primary || (e.kind==='fork' && double && !reflect)) {
      e.partial=lane;
      return;
    }
    e.done=true;
    const precise=Math.abs(t-e.t)<=.045;
    if (precise) this.stats.precise++;
    if (precise || reflect) this.panes(this.charge+1);
    this.anchor=released ? null : {i:e.i,lane,key,until:(this.sdk.analysis.beats[e.i+1]?.t??e.t)+this.window};
  }
  toll(t) {
    let pieces=0;
    this.sdk.setRiskMultiplier(8);
    for (const n of this.events) {
      if(n.done || n.arrival>t+.0001 || n.t<t-this.window) continue;
      const lanes=[n.lane];
      if(n.reflection!=null && !n.suppress) lanes.push(n.reflection);
      for(const lane of lanes) {
        if(n.partial===lane) continue;
        this.sdk.recordSuccess(150,0);
        this.emit('crystal',{lane,t,event:n});
        pieces++;
      }
      n.done=true;
      if(n.link) {
        if(n.kind==='armor') n.link.done=true;
        else if(n.link.arrival>t+.0001) n.link.suppress=true;
      }
    }
    this.stats.tolls++;
    this.stats.largestToll=Math.max(this.stats.largestToll,pieces);
    this.arm=this.anchor=null;
    this.lastToll=t;
    this.panes(0);
    this.emit('toll',{t,pieces});
  }
  update(t) {
    this.flush(t);
    const sdk=this.sdk, beats=sdk.analysis.beats;
    if(sdk.autoPlay) this.assisted=true;
    while(this.beat<beats.length && beats[this.beat].t<=t) {
      const i=this.beat++, at=beats[i].t;
      const n=this.events.find(e=>e.i===i && !e.done);
      // Reserve the first examples of every new figure for the pendulum.
      if(sdk.autoPlay && this.charge===6 && n?.kind==='shard' &&
         at-this.lastToll>12 && i<106 && (i===16 || i>=34)) this.armBell('auto',at);
      if(this.arm && this.armedAt<=at && this.charge===6) this.toll(at);
      else if(sdk.autoPlay && n) {
        this.emit('swing',{lane:n.lane,t:at});
        this.strike(n.lane,'auto',at,this.anchor,!n.link);
      }
    }
    if(this.anchor && this.anchor.until<t) this.anchor=null;
    while(this.cursor<this.events.length) {
      const n=this.events[this.cursor];
      if (!n.done && n.t+this.window+.023>=t) break;
      this.cursor++;
      if(n.done) continue;
      n.done=true;
      if(n.kind==='armor') n.link.done=true;
      this.arm=this.anchor=null;
      this.panes(0);
      sdk.recordMiss(20);
      this.emit('miss',{lane:n.partial===n.lane?n.reflection:n.lane,t});
      if(!sdk.health) break;
    }
  }
}
