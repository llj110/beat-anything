import test from 'node:test';
import assert from 'node:assert/strict';
import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Defense } from './score.js';
import analysis from '../analysis.json' with {type:'json'};

function run(difficulty='standard', autoPlay=false) {
  const sdk=new BeatSDK({analysis,difficulty,autoPlay,lang:'en'});
  return new Defense(sdk,()=>{});
}
const at=i=>analysis.beats[i].t;
function tap(g,n,offset=0,hold=false) {
  const t=n.t+offset;
  g.press(n.lane,n.i,t);
  if(!hold)g.release(n.i);
  g.update(t+.03);
}

for(const [tier,window] of [['standard',.115],['master',.101],['overclock',.09]]) {
  test(tier+' uses the detected grid, complete figures and playable manual timing',()=>{
    const g=run(tier);
    assert.equal(g.window,window);
    assert.deepEqual(g.events.slice(0,3).map(e=>[e.t,e.lane]),[[1.3932,1],[2.7167,0],[4.0635,2]]);
    for(const [i,n] of g.events.entries()) {
      assert.ok(analysis.onsets.some(o=>o.snappedT===n.t));
      assert.equal(n.t,at(n.i));
      assert.ok([0,1,2].includes(n.lane));
      if(i)assert.ok(n.t-g.events[i-1].t+window+.023<2.5);
      if(n.link) {
        assert.equal(n.link.i,n.i+1);
        assert.notEqual(n.lane,n.link.lane);
        if(n.kind==='seed')assert.equal(n.link.reflection,n.lane);
      }
      tap(g,n,0,n.kind==='seed');
      g.release(n.i-1);
    }
    g.update(76);
    assert.equal(g.sdk.health,100);
    assert.equal(g.stats.parries,9);
    assert.equal(g.sdk.riskMultiplier,8);
    assert.equal(g.sdk.computeGrade(),'S+');
    assert.equal(g.stats.tolls,0);
    const late=run(tier);
    tap(late,late.events[0],window+.002);
    assert.equal(late.sdk.hits,0);
    assert.equal(late.sdk.misses,1);
  });
  test(tier+' autoplay survives irregular frames with both special moves',()=>{
    const g=run(tier,true);
    for(let t=0;t<76;t+=.053)g.update(t);
    assert.equal(g.sdk.health,100);
    assert.equal(g.sdk.peakMultiplier,8);
    assert.ok(g.stats.parries>0 && g.stats.tolls>0 && g.stats.armor>0);
    assert.equal(g.sdk.computeGrade(),'S+');
    assert.ok(g.assisted);
  });
}

test('idle damage, armor cancellation, and one crack per unresolved double',()=>{
  const g=run();
  g.update(1.55);
  assert.equal(g.sdk.health,80);
  g.position(17);g.update(18.3);
  assert.equal(g.sdk.health,60);
  g.position(37);
  const seed=g.events[g.cursor];
  tap(g,seed);tap(g,seed.link);
  g.update(38.3);
  assert.equal(g.sdk.health,40);
  assert.equal(g.charge,0);
  assert.equal(g.sdk.combo,0);
  g.position(37.8);tap(g,seed.link);g.update(38.3);
  assert.equal(g.sdk.health,40);
});

test('fresh chords and repeated single-lane guesses cannot sustain a run',()=>{
  for(const chord of [false,true]) {
    const g=run();
    for(const n of g.events) {
      g.press(1,'space',n.t);
      if(chord)g.press(0,'a',n.t+.005);
      g.update(n.t+.16);
      if(!g.sdk.health)break;
    }
    assert.equal(g.sdk.misses,5);
    if(chord)assert.equal(g.sdk.hits,0);
  }
});

test('no early toll queue, one pane per beat, no crystal recharge or orphan return',()=>{
  const g=run();
  g.armBell('shift');
  for(const n of g.events.slice(0,6)) tap(g,n);
  assert.equal(g.arm,null);
  assert.equal(g.charge,6);
  g.press(2,'d',at(12)+.3);g.update(at(12)+.34);
  assert.equal(g.charge,5);
  g.position(at(55));
  g.panes(6);g.armBell('w');g.update(at(55));
  assert.equal(g.sdk.score>0,true);
  assert.equal(g.charge,0);
  assert.equal(g.stats.tolls,1);
  assert.equal(g.sdk.riskMultiplier,1);
  const fork=g.events.find(n=>n.i===57);
  assert.ok(fork.done || fork.suppress);
  if(!fork.done)tap(g,fork);
  g.update(at(57)+.2);
  assert.equal(g.sdk.health,100);
});

test('tier density and flight speed increase together',()=>{
  const levels=['standard','master','overclock'].map(d=>run(d));
  for(const [a,b] of [[levels[0],levels[1]],[levels[1],levels[2]]]) {
    assert.ok(a.events.length<b.events.length);
    assert.ok(a.events[0].arrival<b.events[0].arrival);
  }
});

test('a bell waits for the next beat and converts all three airborne pendants',()=>{
  const g=run();
  g.position(at(55));g.panes(6);
  g.armBell('w',at(55)+.004);
  g.update(at(55)+.008);
  assert.equal(g.stats.tolls,0);
  g.update(at(56)+.003);
  assert.equal(g.stats.largestToll,3);
  assert.equal(g.sdk.score,3*150*8);
  assert.equal(g.charge,0);
  assert.equal(g.sdk.health,100);
});

test('manual records stay separate by tier and autoplay cannot replace them',()=>{
  const memory=new Map();
  globalThis.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  const g=run();
  for(const n of g.events)tap(g,n,0,n.kind==='seed');
  g.sdk.manifest.id='cathedral-bell';
  const saved=g.sdk.saveRunRecord(g.stats);
  assert.equal(saved.isNewBest,true);
  assert.equal(g.sdk.getBestRecord().parries,9);
  assert.equal(g.sdk.getBestRecord().grade,'S+');
  assert.equal(g.sdk.getBestRecord('master'),null);
  g.sdk.autoPlay=true;
  g.sdk.score+=100;
  assert.equal(g.sdk.saveRunRecord().isNewBest,false);
  assert.equal(g.sdk.getBestRecord().score,saved.current.score);
});
