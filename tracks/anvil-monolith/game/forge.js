// All contacts live on the recorded beat grid. A bar owns one strike and
// at most one crossing, including its teeth and the outbound ribbon.
export function chart(sdk) {
  const { beats, sections, onsets, drops, meta } = sdk.analysis;
  const difficulty = sdk.difficulty;
  const hard = difficulty !== 'standard', expert = difficulty === 'overclock';
  let side = -1;
  return beats.filter(b => !b.beatInBar).map(({bar:i, t}) => {
    const [, turn, tooth, tail, next] = beats.slice(i*4, i*4+5);
    const phase = t < meta.duration*.22 ? 1 : t < meta.duration*.48 ? 2 : t < meta.duration*.78 ? 3 : 4;
    const build = t >= sections.find(s => s.label === 'build').start;
    const jaws = t >= sections.at(-1).start - .001;
    const end = !next;
    const pair = i >= 12 && !end && (i%2 === 0 || expert || jaws && hard);
    const wall = pair || [4,6,8].includes(i) || hard && [3,7,10].includes(i)
      || !end && i >= 19 && (hard || i >= 31 || i === 23);
    const gap = pair || [9,11].includes(i) || !end && hard && i >= 12 || jaws && !end;
    if (gap) side *= -1;
    const shortcut = gap && wall && build;
    // Two isolated core approaches prepare the player before the drop chains.
    const core = shortcut && phase >= 3 && (i%2===0 || t >= drops[0].t - .002);
    const extra = onsets.find(o => o.t > tooth.t+.085 && o.t < tail.t-.15 && o.strength > .55);
    const second = wall && (jaws || expert && extra) ? extra?.t ?? (tooth.t+tail.t)/2 : null;
    return {i,t,turn:turn.t,tooth:tooth.t,tail:tail.t,end:next?.t ?? meta.duration,phase,
      wall,gap,shortcut,core,jaws,second,side:gap?side:0};
  });
}

const clamp = x => Math.max(-1,Math.min(1,x));
export class Forge {
  constructor(sdk, effect) {
    this.sdk=sdk;
    this.effect=effect;
    this.keys=new Set();
    this.reset(0);
  }
  reset(time) {
    this.bars=chart(this.sdk);
    this.window=.14*this.sdk.getDifficultyScale().windowScale;
    this.now=time;
    this.angle=this.velocity=0;
    this.cuts=this.cores=this.casts=this.perfects=this.quenches=0;
    this.heatUntil=this.lockUntil=0;
    this.impact=this.damage=this.castTime=this.bankTime=-10;
    this.ribbonUntil=0;
    this.broken=false;
    this.keys.clear();
    this.brace=false;
    this.clampBar=null;
    this.flight=this.detour=null;
    this.sdk.setRiskMultiplier(1);
    for (const b of this.bars) {
      b.struck=b.t<time-this.window;
      b.closed=b.tail+this.window<time || b.tooth<time;
      b.entered=b.tooth<time;
    }
  }
  get hot(){return this.heatUntil>this.now}
  get bar(){return this.bars.find(b=>b.end>this.now) ?? this.bars.at(-1)}
  risk(){this.sdk.setRiskMultiplier(this.hot ? 8 : [1,2,4,4][this.cuts])}
  miss(b, crossing=false) {
    if (crossing) {
      if(b.closed) return;
      b.closed=true;
      this.clampBar=null;
    }
    this.sdk.recordMiss(12);
    this.cuts=this.heatUntil=this.ribbonUntil=0;
    this.risk();
    this.damage=this.now;
    this.effect('wound');
    this.sdk.fx.playDamage(.18);
    this.broken=this.sdk.health<=0;
  }
  strike(ignite=false) {
    if (this.brace || this.now<this.lockUntil) return;
    const b=this.bars.find(b=>b.i && !b.struck && Math.abs(b.t-this.now)<=this.window);
    if (!b) {
      this.lockUntil=this.now+this.sdk.beatInterval/2;
      this.sdk.fx.playWhoosh(.08,.11);
      return;
    }
    b.struck=true;
    b.forged=true;
    b.perfect=Math.abs(b.t-this.now)<=this.window/2;
    if(b.perfect) this.perfects++;
    if(ignite && this.cuts===3) {
      this.cuts=0;
      this.heatUntil=this.bars[b.i+2]?.t ?? this.sdk.duration;
      this.quenches++;
      this.risk();
      this.sdk.fx.playChime(5,.14);
    }
    if(b.landing) {this.cores++; this.sdk.fx.playChime(3,.1)}
    this.sdk.recordSuccess(b.landing ? 300 : 100,0);
    this.impact=this.now;
    this.ribbonUntil=b.end;
    this.effect(b.landing ? 'split' : 'slam');
    this.sdk.fx.playDrum(82,.23);
    this.sdk.fx.playSlash(.11);
  }
  shield(on) {
    if (this.brace===on) return;
    this.brace=on;
    const b=this.clampBar;
    if (!on && b) {
      if (this.now < b.tail-this.window) this.miss(b,true);
      else this.cross(b,this.now<=b.tail+this.window);
    }
  }
  cross(b,release) {
    if(b.closed) return;
    this.clampBar=null;
    const aligned=this.angle*b.side;
    const metal=this.ribbonUntil>this.now;
    const cast=release && metal && b.shortcut && aligned>.42;
    const safe=!b.gap || aligned<-.38 || cast;
    if(!safe) { this.miss(b,true); return }
    b.closed=true;
    if(b.wall) {
      this.sdk.recordSuccess(75,0);
      this.sdk.fx.playSlash(.08);
      if (release && b.perfect && metal && Math.abs(this.now-b.tail)<=this.window/2 && !this.hot) {
        this.cuts=Math.min(3,this.cuts+1);
        this.risk();
      }
    }
    if (cast) {
      this.flight=b;
      this.castTime=this.now;
      this.casts++;
      this.bars[b.i+1].landing=b.core;
      this.effect('cast');
      this.sdk.fx.playChime(0,.08);
    } else if (b.gap) {
      this.detour=b;
      this.velocity=0;
      if (b.forged || b.wall) this.sdk.recordSuccess(50,0);
    }
    this.ribbonUntil=0;
  }
  input(key,on) {
    if (on===this.keys.has(key)) return;
    if (on) this.keys.add(key); else this.keys.delete(key);
    if (this.sdk.autoPlay) return;
    if (key==='KeyS') this.shield(on);
    if (key==='Space' && on) this.strike(this.keys.has('KeyW') || this.keys.has('KeyE'));
    if (on && (key==='KeyW'||key==='KeyE') && this.cuts===3) this.strike(true);
  }
  advance(until) {
    // Small steps keep the spring and input windows stable if a frame stalls.
    while (this.now < until && !this.broken) {
      const dt=Math.min(1/120,until-this.now);
      this.now+=dt;
      const b=this.bar, t=this.now, ai=this.sdk.autoPlay;
      if (this.heatUntil && !this.hot) {this.heatUntil=0;this.risk()}
      if (this.flight && t>=this.flight.end) this.flight=null;
      if (this.detour && t>=this.detour.end) this.detour=null;
      if(ai) {
        if (this.brace && (b.closed || t>=b.tail || t<b.tooth-.19)) this.shield(false);
        if (b.i && !b.struck && t>=b.t) this.strike(this.cuts===3);
        if (b.wall && !b.closed && t>=b.tooth-.17 && t<b.tail) this.shield(true);
      }
      if(!this.clampBar && !this.flight && !this.detour) {
        const dir=ai ? (t>=b.turn-.19 ? b.side*(b.shortcut ? 1 : -1) : 0) : Number(this.keys.has('KeyD'))-Number(this.keys.has('KeyA'));
        if(dir*this.velocity<-.8 && t-this.bankTime>.38) {
          this.sdk.fx.playWhoosh(.11,.18);
          this.bankTime=t;
        }
        this.velocity+=((dir*.88-this.angle)*55-this.velocity*10)*dt;
        this.angle=clamp(this.angle+this.velocity*dt);
      }
      for (const q of [this.bars[b.i-1],b]) {
        if (!q || q.struck) continue;
        if (!q.i && t>=q.t) {
          q.struck=true; this.impact=t; this.effect('slam'); this.sdk.fx.playDrum(82,.2);
        } else if(q.i && t>q.t+this.window) {
          q.struck=true; this.miss(q);
        }
      }
      if (b.closed || this.broken) continue;
      if (b.wall && !b.entered && t>=b.tooth) {
        b.entered=true;
        if(!this.brace) {this.miss(b,true);continue}
        this.clampBar=b;
        this.velocity=0;
        this.sdk.fx.playDrum(62,.14);this.effect('tooth');
      }
      if (b.second && t>=b.second && !b.rolled && this.clampBar) {
        b.rolled=true;this.sdk.fx.playDrum(69,.13);this.effect('tooth');
      }
      if (b.wall && t>b.tail+this.window || b.gap && !b.wall && t>=b.tail) this.cross(b,false);
    }
  }
}
