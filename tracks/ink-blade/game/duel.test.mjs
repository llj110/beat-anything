import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Duel } from './duel.js';

const analysis=JSON.parse(readFileSync(new URL('../analysis.json',import.meta.url)));
function setup(autoPlay=false, time=0, difficulty='standard') {
  const sdk=new BeatSDK({analysis,lang:'en',autoPlay,difficulty});
  sdk.state='playing';
  const effects=[];
  const duel=new Duel(sdk,e=>effects.push(e));
  duel.reset(time);
  return {sdk,duel,effects};
}

test('standard contacts use measured beats with readable windups',()=>{
  const {chart}=setup().duel;
  const timing=chart.map(n=>n.t);
  assert.deepEqual(timing.slice(0,2),[1.5557,2.322]);
  assert.equal(timing.at(-1),74.7218);
  assert.equal(chart.length,81);
  for(const [i,n] of chart.entries()){
    const index=analysis.beats.findIndex(b=>b.t===n.t);
    assert.ok(index>0 && n.t-n.enter>=.55);
    assert.ok(n.t-(timing[i-1]||0)+.11<2.5);
  }
  assert.deepEqual(chart.filter(n=>n.t>=25.821).slice(0,3).map(n=>[n.t,n.dir]),[[26.5868,-1],[27.2834,1],[28.0033,0]]);
  assert.deepEqual(chart.filter(n=>n.t>=50.5498).slice(0,5).map(n=>[n.t,n.dir]),[[50.5498,0],[51.5019,-1],[53.0112,1],[53.7774,-1],[54.5437,0]]);
});

test('idle from the opening and either drop causes damage, then defeat',()=>{
  for(const start of [0,25.821,27.321,50.55]) {
    const {sdk,duel}=setup(false,start);
    duel.update(start+2.49);
    assert.ok(sdk.misses>0 && sdk.health<100);
    duel.update(76);
    assert.equal(sdk.state,'failed');
    assert.equal(sdk.health,0);
    assert.equal(sdk.misses,5);
  }
});

test('autoplay completes the same chart across frame rates, including reprises',()=>{
  for(const fps of [12,30,60,144]) {
    const {sdk,duel,effects}=setup(true);
    for(let frame=0;frame<76*fps;frame++)duel.update(frame/fps);
    assert.equal(sdk.hits+duel.removed.size,duel.chart.length);
    assert.equal(duel.clean,sdk.hits);
    assert.equal(duel.perfectPct,100);
    assert.ok(duel.surges>=3 && duel.armorBreaks>=4 && duel.deflectKills>=4);
    assert.equal(sdk.peakMultiplier,8);
    assert.equal(sdk.computeGrade(),'S+');
    assert.equal(sdk.misses,0);
    assert.equal(sdk.maxCombo,sdk.hits);
    assert.equal(duel.held.size,0);
    assert.ok(effects.some(e=>e.complete&&e.gold));
  }
});

test('clean and regular cuts include the exact timing boundaries',()=>{
  for(const ms of [-111,-110,-46,-45,0,45,46,110,111]){
    const {duel,sdk}=setup();
    const t=duel.next.t;
    duel.press('a',-1,t+ms/1000);
    duel.lift('a');
    duel.update(t+.2);
    assert.equal(sdk.hits,Number(Math.abs(ms)<=110));
    assert.equal(duel.clean,Number(Math.abs(ms)<=45));
    assert.equal(duel.wet,null);
  }
});

test('wrong first try, chording, whiff lock and holding cannot farm hits',()=>{
  for (const seq of [[[1,-.07],[-1,0]],[[-1,0],[1,.012]],[[-1,-.15],[-1,.02]]]) {
    const {duel,sdk}=setup();
    const t=duel.next.t;
    seq.forEach(([dir,offset],i)=>duel.press('key'+i,dir,t+offset));
    duel.update(t+.2);
    assert.equal(sdk.misses,1);
    assert.equal(sdk.hits,0);
  }
  const {duel,sdk}=setup();
  duel.press('a',-1,duel.next.t);
  duel.update(1.7);
  duel.update(10);
  assert.equal(sdk.hits,1);
  assert.equal(sdk.health,0);
});

test('only overlapping cuts repair a mark, spent once per complete stroke',()=>{
  for (const overlap of [true,false]){
    const {duel,sdk}=setup(false,26);
    sdk.health=60;
    for (const key of ['a','d','w']) {
      const {t,dir}=duel.next;
      const old=duel.wet?.key;
      if(!overlap)duel.lift(old);
      duel.press(key,dir,t);
      if(overlap)duel.lift(old);
      duel.update(t+.04);
    }
    assert.equal(sdk.hits,3);
    assert.equal(sdk.health,overlap?80:60);
    assert.equal(duel.strokes,Number(overlap));
    if(overlap)assert.equal(duel.wet,null);
  }
});

const levels=['standard','master','overclock'];
function tap(duel,ms=0) {
  const {dir,t}=duel.next;
  duel.press('tap',dir,t+ms/1000);
  duel.lift('tap');
  duel.update(t+ms/1000+.03);
}

test('difficulty changes windup, windows, accents and score on the same transport',()=>{
  const runs=levels.map(id=>setup(false,0,id));
  const grid=new Set([...analysis.beats,...analysis.onsets].map(b=>b.t));
  for (const {duel} of runs) {
    assert.ok(duel.chart.every((n,i)=>grid.has(n.t) && n.enter<n.t &&
      (!i || n.t-duel.chart[i-1].t>.28)));
    assert.deepEqual(duel.chart.slice(-4).map(n=>n.kind),Array(4).fill('phantom'));
    assert.ok(duel.chart.filter(n=>n.phase===1).every(n=>['arrow','raider'].includes(n.kind)));
    assert.ok(duel.chart.some(n=>n.phase===2 && n.returnBeat));
    assert.ok(duel.chart.some(n=>n.phase===3 && n.feint));
    tap(duel);
  }
  assert.deepEqual(runs.map(r=>r.sdk.score),[1000,1500,2000]);
  assert.deepEqual(runs.map(r=>r.duel.chart.length),[81,91,104]);
  for (let i=1;i<runs.length;i++) {
    const a=runs[i-1].duel,b=runs[i].duel;
    assert.ok(a.window>b.window && a.chart[0].enter<b.chart[0].enter);
  }
  for (const [i,level] of levels.entries()) {
    const {sdk,duel}=setup(false,0,level);
    tap(duel,95);
    duel.update(1.8);
    assert.equal(sdk.hits,Number(i<2));
  }
});

test('a Perfect arrow alone pierces the opposite raider and awards triple base points',()=>{
  for (const id of levels) for (const ms of [-46,-45,0,45,46]) {
    const {duel,sdk,effects}=setup(false,19,id);
    const arrow=duel.next, target=arrow.target, perfect=Math.abs(ms)<=45;
    assert.equal(target.dir,-arrow.dir);
    assert.ok(duel.live(arrow.t-.06).includes(target));
    tap(duel,ms);
    assert.equal(effects.findLast(e=>e.type==='cut').deflect,perfect);
    assert.equal(duel.deflectKills,Number(perfect));
    assert.equal(duel.next===target,!perfect);
    assert.equal(sdk.score,(perfect?3000:650)*sdk.getDifficultyScale().scoreMult);
    duel.update(target.t+.12);
    assert.equal(sdk.misses,Number(!perfect));
  }
});

test('an Oni loses armor once and demands a fresh second cut',()=>{
  const {duel,effects,sdk}=setup(false,16.5);
  const follow=duel.next.returnBeat;
  tap(duel);
  assert.equal(duel.next,follow);
  assert.equal(duel.armorBreaks,1);
  assert.ok(effects.findLast(e=>e.type==='cut').clash);
  tap(duel);
  assert.equal(effects.findLast(e=>e.type==='cut').clash,false);
  assert.equal(sdk.hits,2);
  assert.equal(duel.armorBreaks,1);
  const held=setup(false,16.5);
  held.duel.press('a',-1,held.duel.next.t);
  held.duel.update(follow.t+.12);
  assert.equal(held.sdk.misses,1);
  assert.equal(held.sdk.health,80);
});

test('a charged surge spends four petals, clears only live enemies and risks the chain',()=>{
  const {duel,sdk}=setup(false,26);
  assert.equal(duel.surge(26.2),false);
  for (let i=0;i<4;i++) tap(duel);
  assert.equal(duel.charge,4);
  const t=duel.next.t-.08;
  const visible=duel.live(t);
  assert.ok(visible.length>=2);
  assert.equal(duel.surge(t),true);
  assert.equal(duel.live(t).length,0);
  assert.equal(duel.swept,visible.length);
  assert.equal(duel.clean,4);
  assert.equal(duel.charge,0);
  assert.equal(duel.surge(t),false);
  assert.equal(sdk.riskMultiplier,2);
  for (const mult of [4,8,8]) {
    while (duel.charge<4) tap(duel);
    assert.equal(duel.surge(duel.next.t-.03),true);
    assert.equal(sdk.riskMultiplier,mult);
  }
  duel.update(duel.next.t+.15);
  assert.equal(sdk.riskMultiplier,1);
  assert.equal(sdk.peakMultiplier,8);
});

test('all difficulties are deterministic at low and high frame rates, idle and single-side play fail',()=>{
  for (const id of levels) {
    const runs=[12,144].map(fps=>{
      const {duel,sdk}=setup(true,0,id);
      for (let f=0;f<=76*fps;f++) duel.update(f/fps);
      assert.equal(sdk.misses,0);
      assert.equal(duel.index,duel.chart.length);
      return [sdk.hits,duel.swept,duel.deflectKills,duel.strokes,sdk.score];
    });
    assert.deepEqual(runs[0],runs[1]);
    for (const dir of [null,-1,0,1]) {
      const {duel,sdk}=setup(false,0,id);
      for (const n of duel.chart) {
        if (dir!==null) {
          duel.press('one',dir,n.t);
          duel.lift('one');
        }
        duel.update(n.t+.14);
      }
      assert.equal(sdk.state,'failed');
      if (dir===null) assert.equal(sdk.score,0);
    }
  }
});
