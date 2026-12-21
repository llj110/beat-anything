import test from 'node:test';
import assert from 'node:assert/strict';
import analysis from '../analysis.json' with {type:'json'};
import {makeDungeon, cross, LUNGE, directions, altar} from './dungeon.js';

const game=makeDungeon(analysis);
const empty=(i,hero)=>({...game.fresh(i),hero,enemies:[]});
const enemy=(kind,p,face=9)=>({id:p,kind,p,face,hp:2,wait:0,path:[]});

test('beat boundaries and difficulty increase real trap and reinforcement frequency',()=>{
  const totals=[], gates=[];
  for(const level of ['standard','master','overclock']){
    const g=makeDungeon(analysis,level);
    assert.deepEqual([0,31,32,63,64,111,112,170].map(i=>g.phase[i]),[0,0,1,1,2,2,3,3]);
    assert.equal(g.fires.slice(0,32).flat().length,0);
    assert.equal(g.sweeps.slice(64,112).filter(ray=>ray.length).length,12);
    totals.push(g.fires.flat().length);
    const s=empty(0,58);
    while(!s.gates.length && s.i<16)g.turn(s,0);
    gates.push(s.i);
  }
  assert.ok(totals[0]<totals[1] && totals[1]<totals[2]);
  assert.deepEqual(gates,[8,7,6]);
});

test('a lunge clears a live corner, pierces a guard and recharges on the fourth beat',()=>{
  const s=empty(32,38);
  s.face=1;
  s.enemies=[enemy('guard',39)];
  const hit=game.turn(s,LUNGE);
  assert.ok(hit.lunge && hit.points>100);
  assert.equal(s.hero,40);
  assert.equal(s.hp,5);
  assert.equal(s.crits,1);
  for(let i=0;i<3;i++)assert.equal(game.turn(s,LUNGE).valid,false);
  assert.ok(game.turn(s,LUNGE).lunge);
  assert.equal(s.hero,42);
});

test('bomb fuse lasts a turn, cross chains through beetles and gold armor, never wraps',()=>{
  const s=empty(43,39);
  s.enemies=[enemy('beetle',40),enemy('beetle',41),enemy('gold',42),enemy('guard',49)];
  game.turn(s,1);
  assert.equal(s.broken,0);
  assert.equal(s.bombs[0].due,s.i);
  const ev=game.turn(s,-9);
  assert.deepEqual(ev.blasts,[40,41]);
  assert.equal(s.broken,1);
  assert.equal(s.bombTeeth,1);
  assert.equal(s.bombChains,3);
  assert.equal(s.hp,5);
  assert.ok(ev.points>=2000);
  assert.ok(!cross(8).includes(9));
  assert.ok(!cross(9).includes(8));
});

test('front armor stops bumps and lunges. Flanks and traps bypass it',()=>{
  const s=empty(68,37);
  s.face=1;
  s.enemies=[enemy('gold',38,-1)];
  assert.equal(game.turn(s,1).valid,false);
  assert.equal(game.turn(s,LUNGE).valid,false);
  assert.equal(s.hero,37);
  const flank=empty(68,37);
  flank.face=1;flank.enemies=[enemy('gold',38,9)];
  game.turn(flank,LUNGE);
  assert.equal(flank.relics.length,1);
  const trap=empty(64,58);
  trap.enemies=[enemy('gold',game.fires[64][0])];
  game.turn(trap,-9);
  assert.equal(trap.trapKills,1);
  assert.equal(trap.relics.length,1);
});

test('eight full cleave turns and a capped, breakable greed streak',()=>{
  const s=empty(0,58);
  s.relics=[{p:49,kind:'cleave'}];
  game.turn(s,-9);
  assert.equal(s.cleaveUntil-s.i,8);
  s.enemies=[39,40,41].map(p=>enemy('guard',p));
  assert.equal(game.turn(s,-9).hits.length,3);
  for(let n=0;n<7;n++)assert.equal(game.turn(s,n%2?1:-1).swing.length,3);
  assert.equal(game.turn(s,1).swing.length,1);
  const risk=empty(0,54);
  risk.relics=[55,56,57,58].map(p=>({p,kind:'crown'}));
  for(const value of [2,4,8,8]){
    game.turn(risk,1);assert.equal(risk.mult,value);
  }
  game.turn(risk,0);
  assert.equal(risk.mult,1);
});

test('only a direct thirteenth strike in the finale can end the fight',()=>{
  const s=empty(111,40);
  s.broken=12;
  assert.equal(game.turn(s,-9).valid,false);
  assert.ok(game.turn(s,-9).tooth && s.won);
});

for(const level of ['standard','master','overclock']){
  test(level+' demo wins with genuine chains, lunges and ranged teeth. Idle and repeated inputs lose',()=>{
    const g=makeDungeon(analysis,level),s=g.fresh(),replay=g.fresh();
    while(!s.won && s.hp && s.i<analysis.beats.length){
      const {d}=g.plan(s);
      g.turn(s,d);g.turn(replay,d);
      assert.equal(new Set([s.hero,altar,...s.enemies.map(e=>e.p)]).size,2+s.enemies.length);
      assert.deepEqual(s,replay);
    }
    assert.ok(s.won && s.lunges && s.bombChains && s.bombTeeth);
    for(const d of [0,LUNGE,...directions]){
      const stalled=g.fresh();
      while(stalled.hp && stalled.i<32)g.turn(stalled,d);
      assert.equal(stalled.hp,0);
    }
  });
}
