import test from 'node:test'
import assert from 'node:assert/strict'
import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js'
import { Press } from './press.js'
import analysis from '../analysis.json' with { type:'json' }
import manifest from '../manifest.json' with { type:'json' }

function setup(difficulty='standard',autoPlay=false){
  const sdk=new BeatSDK({analysis,manifest,difficulty,autoPlay,lang:'en'})
  const press=new Press(sdk,()=>{})
  const advance=t=>{sdk.songTime=t;press.update(t)}
  return {sdk,press,advance}
}
for(const [tier,count] of [['standard',130],['master',143],['overclock',155]]){
  test(tier+' plays every contact, spends air and clears the final pressing',()=>{
    const {sdk,press,advance}=setup(tier,true)
    assert.equal(press.notes.length,count)
    for(let i=1;i<count;i++)assert.ok(press.notes[i].t-press.notes[i-1].t>2*press.window)
    for(let t=0;t<76;t+=.017)advance(t)
    advance(76)
    assert.equal(sdk.hits,count)
    assert.equal(sdk.misses,0)
    assert.ok(press.staples.every(Boolean))
    assert.ok(press.notes.some(n=>n.moved))
    assert.ok(press.echoes>=4)
    assert.equal(sdk.peakMultiplier,8)
    assert.equal(sdk.computeGrade(),'S+')
  })
  test(tier+' idle on intro and drop',()=>{
    for(const offset of [0,analysis.drops[0].t+1.5]){
      const {sdk,press,advance}=setup(tier)
      press.reset(offset);advance(offset+2.45)
      assert.ok(sdk.misses>0&&sdk.health<100)
      advance(76)
      assert.equal(sdk.health,0)
      assert.equal(sdk.misses,10)
    }
  })
}
test('manual scratch, stamp, horn, hold and Fever use the same chart',()=>{
  const {sdk,press,advance}=setup()
  press.reset(7.7)
  const tap=(i,t,hold=false)=>{advance(t);press.strike(i,t,hold)}
  tap(0,7.7787);tap(0,8.9629)
  assert.equal(press.ink,2)
  tap(1,9.5666)
  assert.equal(press.air,1)
  assert.equal(sdk.riskMultiplier,2)
  tap(2,10.449,true);press.release()
  assert.equal(sdk.riskMultiplier,4)
  press.queue(10.52)
  tap(0,11.3313);advance(11.94)
  assert.equal(sdk.riskMultiplier,8)
  assert.equal(press.air,1)
  advance(12.9)
  assert.equal(sdk.riskMultiplier,1)
  assert.equal(press.strip,0)
  press.reset(28.55)
  tap(0,28.5605);tap(1,29.1643);tap(2,29.7448,true)
  advance(30.1)
  assert.equal(press.echoes,1)
  assert.equal(press.air,0)
  assert.equal(press.ghosts,2)
})
test('empty strikes lock, repeats expire, and a failed staple costs one miss',()=>{
  const {sdk,press,advance}=setup()
  press.strike(0,1.34);press.strike(0,1.5325)
  assert.equal(sdk.score,0)
  advance(1.7)
  assert.equal(sdk.misses,1)
  press.reset(2.43)
  for(const t of [2.4381,3.6223,4.8298,6.6177]){advance(t);press.strike(0,t)}
  advance(7.18)
  assert.equal(press.strip,0)
  press.reset(74.43)
  advance(76)
  assert.equal(sdk.misses,2)
})
test('records are tier-specific and Auto-Play cannot replace them',()=>{
  const storage=new Map()
  globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
  const {sdk}=setup()
  sdk.recordSuccess(100,1);sdk.saveRunRecord({echoCatches:1})
  assert.equal(sdk.getBestRecord().score,100)
  sdk.autoPlay=true;sdk.recordSuccess(200,1);sdk.saveRunRecord()
  assert.equal(sdk.getBestRecord().score,100)
  assert.equal(sdk.getBestRecord('master'),null)
})
