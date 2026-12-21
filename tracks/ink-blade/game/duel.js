// Each character lands on one measured drum beat. Lowercase sides are
// arrows, [ and ] begin an Oni clash, = is the return, v is a false dive.
// The last four cuts belong to the same Phantom, changing guard each beat.
const phrases = [
  '..LR..R.L..r.L.R.l.R.L.',    //  0–22   learn the reach
  '[=.rL.R]=.lR.LR^LR^rL.]=^L', // 23–48   clash, riposte, eclipse
  'R^Lv^RL^R[=lR^LRL^^L.RL^v^RL^R', // 49–78   crossfire
  'XZYrL[=ZYXv^lR^LR' + 'XZYX', // 79–99   phantom
].join('');
const directions = { L:-1, R:1, l:-1, r:1, '^':0, v:0, '[':-1, ']':1, X:-1, Y:1, Z:0 };
const CLEAN = .045, CHORD = .024;
const showcases = new Set([15, 55, 75, 89]);

export function choreography(analysis, scale = {id:'standard',speedMult:1}) {
  const {beats,sections,onsets} = analysis;
  const sequence = [...phrases];
  const extra = new Map();
  if (scale.id !== 'standard') {
    Object.assign(sequence,{5:'l',10:'R',18:'L',25:'R',44:'^',69:'R'});
    for (const [i,c] of [[29,'^'],[49,'L'],[77,'L'],[86,'L']]) extra.set(i,c);
  }
  if (scale.id === 'overclock') {
    Object.assign(sequence,{4:'L',9:'l',14:'R',20:'l',28:'^',35:'^'});
    for (const [i,c] of [[11,'L'],[28,'L'],[48,'^'],[67,'R'],[78,'^'],[87,'^'],[90,'R']]) extra.set(i,c);
  }
  const chart=[];
  function add(i,c,beat) {
    const {t}=beat;
    const progress=t/analysis.meta.duration;
    const phase=progress<.22?1:progress<.48?2:progress<.78?3:4;
    const prev=chart.at(-1);
    const dir=c==='=' ? prev.dir : directions[c];
    const kind='[]='.includes(c)?'oni':'XYZ'.includes(c)?'phantom':
      !dir?'tengu':'lr'.includes(c)?'arrow':'raider';
    const eclipse=sections.some(s=>s.label==='drop' && t>=s.start-.001 && t<s.end);
    const crossfire=eclipse || phase>=3;
    const follow=c==='=';
    // Multi-beat windups overlap, never the judgement windows. A second
    // body on the same side waits until its predecessor leaves the ground.
    const warning=kind==='phantom' ? (i>=96 ? 1.12 : 1.54)
      : crossfire ? 1.95 : phase===2 ? 1.28 : 1.02;
    const lead=warning/scale.speedMult;
    let enter=t-lead;
    const same=chart.findLast(n=>n.dir===dir);
    if (same) enter=Math.max(enter,same.t+.045);
    if (prev?.phase===1) enter=Math.max(enter,prev.t+.04);
    if (follow) enter=prev.t;
    // Lock an airborne attack to its raised guard even if another cut
    // turns the player while this enemy is still in the windup.
    const guard=dir || prev?.guard || -1;
    const note={...beat,dir,guard,kind,phase,enter,follow,feint:c==='v',beatIndex:i,
      section:sections.find(s=>t<s.end-.0005)?.label,fade:.33};
    if (follow) prev.returnBeat=note;
    if (phase>=2 && kind==='raider' && prev?.kind==='arrow' && prev.dir===-dir) {
      note.enter=Math.min(note.enter,prev.t-.45);
      prev.target=note;
    }
    chart.push(note);
  }
  sequence.forEach((c,i)=>{
    if (c!=='.') add(i,c,beats[i]);
    if (extra.has(i)) {
      const accent=onsets.find(o=>o.t>beats[i].t+.28 && o.t<beats[i+1].t-.28);
      if (accent) add(i,extra.get(i),accent);
    }
  });
  return chart;
}

export class Duel {
  constructor(sdk,feedback) {
    this.sdk=sdk;
    this.feedback=feedback;
    this.held=new Set();
    this.configure(sdk.difficulty);
  }
  configure(id) {
    this.sdk.setDifficulty(id);
    const scale=this.sdk.getDifficultyScale();
    this.window=.110*scale.windowScale;
    this.chart=choreography(this.sdk.analysis,scale);
    this.reset(0);
  }
  reset(t) {
    this.index=this.chart.findIndex(n=>n.t>=t);
    if (this.index<0) this.index=this.chart.length;
    this.pending=null;
    this.cued=this.lock=-1;
    this.removed=new Set();
    this.broken=new Set();
    this.releaseAll();
    if (!t) {
      this.clean=this.strokes=this.charge=this.deflectKills=this.armorBreaks=0;
      this.surges=this.swept=0;
      this.sdk.setRiskMultiplier(1);
    }
  }
  get next() { return this.chart[this.index]; }
  get perfectPct() {
    return +(100*this.clean/Math.max(1,this.sdk.hits+this.sdk.misses)).toFixed(1);
  }
  live(t) {
    // Entry times can interleave (a dive can start before the Oni's return).
    const live=[];
    for (let i=this.index;i<this.chart.length;i++) {
      const n=this.chart[i];
      if (n.t>t+2) break; // Longest windup is 1.95 s.
      if (n.enter<=t && !this.removed.has(n) && this.next?.returnBeat!==n) live.push(n);
    }
    return live;
  }
  advance() {
    while (this.next && this.removed.has(this.next)) this.index++;
  }
  releaseAll() {
    this.held.clear();
    this.wet=null;
  }
  lift(key) {
    this.held.delete(key);
    if (this.wet?.key===key) this.wet=null;
  }
  surge(t) {
    if (this.sdk.state!=='playing' || this.charge<4 || this.pending || t<this.lock) return false;
    const targets=this.live(t);
    if (!targets.length) return false;
    this.charge=0;
    this.surges++;
    this.releaseAll();
    this.sdk.setRiskMultiplier(this.sdk.riskMultiplier*2);
    for (const n of targets) {
      this.removed.add(n);
      if (n.returnBeat) this.removed.add(n.returnBeat);
      this.swept++;
      // A sweep earns points, but cannot mint Perfects, ink or healing.
      this.sdk.score+=Math.round(650*this.sdk.riskMultiplier*this.sdk.getDifficultyScale().scoreMult);
    }
    this.advance();
    this.feedback({type:'surge',time:t,targets});
    return true;
  }
  press(key,dir,t) {
    if (this.held.has(key)) return;
    this.held.add(key);
    if (this.pending) {
      if (t-this.pending.time<=CHORD) this.pending.spoiled=true;
      else this.update(t);
      if (this.pending) return;
    }
    if (t<this.lock || !this.next || this.sdk.state!=='playing') return;
    const offset=t-this.next.t;
    if (Math.abs(offset)>this.window+1e-8) {
      this.wet=null;
      this.lock=t+.22;
      this.feedback({type:'air',dir,time:t});
      return;
    }
    // Preserve the overlap at key-down through the chord detection interval.
    this.pending={key,dir,time:t,offset,from:this.wet,spoiled:dir!==this.next.dir};
  }
  cut(n,a,t,ai) {
    const prev=a.from, linked=prev && prev.dir!==a.dir;
    const stroke=linked && !prev.stroke.includes(a.dir) ? [...prev.stroke,a.dir] : [a.dir];
    const complete=stroke.length===3;
    const clean=Math.abs(a.offset)<=CLEAN+1e-8;
    const gold=complete && this.sdk.health===100;
    const deflect=clean && n.kind==='arrow';
    const target=deflect && n.target && !this.removed.has(n.target) ? n.target : null;
    if (target) {
      this.removed.add(target);
      this.deflectKills++;
    }
    const clash=n.kind==='oni' && !this.broken.has(n);
    if (clash) {
      this.armorBreaks++;
      if (n.returnBeat) this.broken.add(n.returnBeat);
    }
    if (complete) this.strokes++;
    if (clean) this.clean++;
    this.charge=Math.min(4,this.charge+Number(clean)+Number(complete));
    const points=deflect ? 3000 : clean ? 1000 : 650;
    this.sdk.recordSuccess(points+(gold?1500:0),complete?20:0);
    this.wet=!complete && this.held.has(a.key) ? {dir:a.dir,key:a.key,stroke} : null;
    if (ai) {
      if (prev) this.lift(prev.key);
      if (complete || !this.next) this.lift(a.key);
    }
    this.feedback({type:'cut',note:n,time:t,clean,gold,complete,deflect,target,clash,
      depth:stroke.length,from:linked?prev.dir:null});
  }
  update(t) {
    while (this.next && this.sdk.state==='playing') {
      const n=this.next;
      if (t>=n.enter && this.cued!==this.index && t<n.t) {
        this.cued=this.index;
        this.feedback({type:'cue',note:n,time:t});
      }
      const ai=this.sdk.autoPlay && !this.pending && t>=n.t;
      if (ai) {
        if (showcases.has(n.beatIndex) && this.surge(n.t)) continue;
        if (this.wet?.dir===n.dir) this.lift(this.wet.key);
        this.press('ai'+this.index,n.dir,n.t);
      }
      const a=this.pending;
      if (a ? (!ai && t<a.time+CHORD) || (a.spoiled && t<n.t)
            : t<=n.t+this.window) break;
      this.index++;
      this.pending=null;
      if (a && !a.spoiled) {
        this.cut(n,a,ai?n.t:t,ai);
      } else {
        this.wet=null;
        this.sdk.recordMiss(20);
        this.sdk.setRiskMultiplier(1);
        this.charge=Math.max(0,this.charge-1);
        this.feedback({type:'wound',note:n,time:t});
        if (!this.sdk.health) {
          this.sdk.pause();
          this.sdk.state='failed';
          this.releaseAll();
        }
      }
      this.advance();
    }
  }
}
