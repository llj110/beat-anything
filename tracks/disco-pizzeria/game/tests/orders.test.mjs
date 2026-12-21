import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {BeatSDK} from '../../../../harness/core/sdk/BeatSDK.js'
import {Kitchen,beatAt} from '../kitchen.js'

const analysis=JSON.parse(readFileSync(new URL('../../analysis.json',import.meta.url)))
const at=i=>analysis.beats[i].t
function run(difficulty='standard',autoPlay=false){
  const sdk=new BeatSDK({analysis,difficulty,autoPlay,lang:'en'})
  const game=new Kitchen(sdk,()=>{})
  return {game,sdk}
}
for(const [difficulty,window,hazards] of [['standard',.125,8],['master',.11,17],['overclock',.0975,26]]){
  test(difficulty+' timing, hazards and idle damage',()=>{
    const {game,sdk}=run(difficulty)
    assert.equal(game.window,window)
    assert.equal(game.orders.filter(o=>o.cracked||o.fuse||o.olive).length,hazards)
    assert.equal(game.orders.at(-1).stars.join(''),'TST-SDD')
    for(const [i,o] of game.orders.entries()){
      if(i>0)assert.ok(o.start>game.orders[i-1].end)
      if(o.fuse)assert.equal(o.stars.at(-1),'D')
    }
    game.step(2.49)
    assert.equal(sdk.misses,1)
    assert.equal(sdk.health,90)
    game.step(76)
    assert.equal(sdk.misses,10)
    assert.equal(sdk.health,0)
  })
  test(difficulty+' manual routes and Auto-Play',()=>{
    const scores=[]
    for(const mode of ['singles','stars','auto']){
      const {game,sdk}=run(difficulty,mode==='auto')
      for(let i=0;i<analysis.beats.length;i++){
        game.step(at(i))
        if(game.due!==i || mode==='auto')continue
        if(game.move==='D' && mode==='stars')game.input('E',at(i))
        game.input(game.choice&&mode==='singles'?'D':game.move,at(i))
      }
      assert.equal(sdk.hits,39)
      assert.equal(sdk.misses,0)
      assert.equal(game.stats.teeth,4)
      if(mode!=='singles'){
        assert.equal(sdk.peakMultiplier,8)
        assert.equal(game.stats.starPairs,11)
        assert.ok(game.stats.feverPies>0)
      }
      scores.push(sdk.score)
    }
    assert.ok(scores[0]<scores[1])
    assert.equal(scores[1],scores[2])
  })
}
test('seeking into any beat reconstructs food without awarding points',()=>{
  const {game,sdk}=run('overclock')
  for(let i=0;i<analysis.beats.length;i++){
    assert.equal(beatAt(analysis.beats,at(i)),i)
    game.seek(at(i))
    assert.ok(game.due>=i)
    assert.equal(sdk.score,0)
  }
})
test('loose contact, wrong presses and a spoiled double preserve earned points',()=>{
  const {game,sdk}=run()
  game.input('T',at(4)+.095)
  game.input('S',at(5))
  game.input('D',at(6))
  assert.equal(sdk.score,100)
  assert.equal(game.heat,0)
  game.input('T',at(8))
  game.input('S',at(8)+.01)
  game.input('D',at(8)+.02)
  assert.equal(sdk.misses,1)
  game.seek(at(32))
  for(const [i,key] of [...'TSTSD'].entries())game.input(key,at(32+i))
  const paid=sdk.score
  game.step(at(37)+.14)
  assert.equal(sdk.misses,2)
  assert.equal(sdk.score,paid)
  assert.equal(game.fork,null)
  assert.equal(sdk.riskMultiplier,1)
})
test('cracked trays and olive presses spoil the whole ticket once',()=>{
  const {game,sdk}=run()
  game.seek(at(43))
  for(const [i,key] of [...'TSD'].entries())game.input(key,at(43+i))
  assert.equal(sdk.misses,1)
  game.seek(at(140))
  for(const [i,key] of [...'TSTS'].entries())game.input(key,at(140+i))
  assert.equal(sdk.misses,2)
  assert.equal(sdk.hits,0)
})
