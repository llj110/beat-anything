import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Flight } from './flight.js';

const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url)));
const analysis=read('analysis.json'),manifest=read('manifest.json');
const run=(autoPlay=false,difficulty='standard')=>{
  const sdk=new BeatSDK({analysis,manifest,autoPlay,difficulty,lang:'en'});
  const f=new Flight(sdk);
  const to=b=>f.advance(f.time(b));
  return {sdk,f,to};
};
test('measured beats, bars and drop sequence',()=>{
  const {sdk,f,to}=run(true);
  for(const [i,v] of analysis.beats.entries()){
    assert.ok(Math.abs(f.beat(v.t)-i)<1e-6);
    assert.ok(Math.abs(f.time(i)-v.t)<1e-6);
  }
  to(49);assert.equal(sdk.riskMultiplier,2);
  to(50);assert.ok(f.folded);
  to(51.01);assert.equal(sdk.riskMultiplier,4);
  to(52);assert.ok(f.returning);assert.equal(sdk.riskMultiplier,8);
  to(53);assert.ok(!f.returning);
  to(56.01);assert.equal(sdk.riskMultiplier,1);
});
test('three charts can be flown with the ordinary action and damage rules',()=>{
  let count=0,previous=0,speed=0,window=1;
  for(const diff of ['standard','master','overclock']){
    const {sdk,f}=run(true,diff);
    assert.ok(f.objects.length>count && f.scroll>speed && f.window<window);
    count=f.objects.length;speed=f.scroll;window=f.window;
    for(let t=0;t<76;t+=.017)f.advance(t);
    assert.equal(sdk.misses,0);
    assert.equal(sdk.peakMultiplier,8);
    assert.ok(f.streak.gusts===8 && f.streak.parries>=3 && f.streak.pierces===11);
    assert.ok(sdk.score>previous);
    previous=sdk.score;
    const total=sdk.hits;
    f.advance(76);
    assert.equal(sdk.hits,total);
  }
});
test('idle, endless fold and repeated flaps cannot survive',()=>{
  for(const pattern of ['idle','fold','spam','pulse']){
    const {sdk,f,to}=run();
    if(pattern==='fold')f.act('fold');
    for(let i=0;i<205;i++){
      to(i/2);
      if(pattern==='spam'||(pattern==='pulse'&&i%2===0))f.act('flap');
      if(i===7&&pattern==='idle')assert.equal(sdk.health,80);
    }
    assert.equal(sdk.health,0);
    assert.equal(sdk.misses,5);
  }
  const {sdk,f}=run();
  f.advance(2.49);
  assert.equal(sdk.health,80);
});
test('a fold needs half a beat, and an untimed release loses the thread',()=>{
  for(const exit of ['gust','release']){
    const {f,to,sdk}=run(true);
    to(50);sdk.autoPlay=false;
    to(50.4);f.act('gust');assert.ok(f.folded);
    to(51.4);assert.equal(sdk.riskMultiplier,4);
    f.act(exit);
    assert.equal(sdk.riskMultiplier,1);
    assert.equal(!!f.returning,exit==='gust');
  }
});
test('pilot can recover a low start without a teleport',()=>{
  const {f,sdk}=run();
  f.advance(1.2);
  sdk.autoPlay=true;
  f.adapting=true;
  f.advance(76);
  assert.equal(sdk.misses,0);
  assert.equal(f.streak.gusts,8);
});
test('personal records are per difficulty and exclude automated runs',()=>{
  const records=new Map();
  globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
  const {sdk}=run();
  sdk.recordSuccess(200,0);
  sdk.saveRunRecord();
  assert.equal(sdk.getBestRecord().score,200);
  sdk.setDifficulty('master');
  assert.equal(sdk.getBestRecord(),null);
  sdk.autoPlay=true;
  sdk.saveRunRecord();
  assert.equal(sdk.getBestRecord(),null);
});
test('each phase raises the number of crossings per second',()=>{
  for(const diff of ['standard','master','overclock']){
    const {f,sdk}=run(false,diff);
    let start=0,previous=0;
    for(const boundary of [.22,.48,.78,1]){
      const end=sdk.duration*boundary;
      const density=f.objects.filter(o=>o.t>=start&&o.t<end).length/(end-start);
      assert.ok(density>previous,diff+' at '+boundary);
      previous=density;
      start=end;
    }
  }
});
