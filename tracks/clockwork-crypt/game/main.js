import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { makeDungeon, LUNGE } from './dungeon.js';
import { createScene } from './scene.js';
import { g, box, line, jewel, star, glow, stamp, amber, ivory, ink, gold, teal } from './art.js';
import { life } from './sprites.js';

const $ = id => document.getElementById(id);
const read = async path => {
  const res = await fetch(path);
  if (!res.ok) throw new Error(path + ' (' + res.status + ')');
  return res.json();
};
const [manifest, analysis, blueprint] = await Promise.all([
  read('../manifest.json'), read('../analysis.json'), read('../design/blueprint.json').catch(()=>null),
]);
document.title = blueprint?.title || manifest.title;
const sdk = new BeatSDK({audioUrl:'../audio.mp3', analysis, manifest});
let dungeon,windowSeconds,s;
let assisted=false, result=null;
const scene = createScene($('world'), $('wordmark'));
const beats = analysis.beats;
const fx = sdk.fx;
let pending=0, dialog='', intro=true, seeking=false, pausedAt=-1;
let coinTimer, lastTime=performance.now(), elapsed=0, history=[], firstTurn=0, lastSection=-1;

const X = p => (p%9-4)*25, Y = p => (Math.floor(p/9)-3)*25;
const {sin,cos,round,min,max,PI} = Math;
const sides = [-1,1];
const clamp = n => min(1,max(0,n));
let impact = null;

// The beat rail stays still when a tooth breaks or the knight takes a hit.
function heartbeat(time,impactAge) {
  const next=sdk.nextBeatIdx, prev=beats[next-1]?.t ?? 0;
  const age=time-prev, span=(beats[next]?.t ?? prev+sdk.beatInterval)-prev;
  const contact=next ? clamp(1-age/.105) : 0;
  const travel=clamp(age/max(.001,span));
  const tip=10+round(60*(1-travel));
  const response=clamp(1-impactAge/.145);
  const missed=impact && (!impact.valid || impact.hurt);
  g.save();
  g.translate(0,108);
  box(-84,-7,169,15,'#100d19');
  box(-14,-10,29,21,'#100d19');
  for(const side of sides){
    g.save();
    g.scale(side,1);
    box(10,-1,69,3,'#633646');
    box(10,0,69,1,'#c0804b');
    for(let i=1;i<=7;i++)box(10+i*8,-2,1,5,i%4?'#86504b':'#cf9156');
    jewel(80,0,3,'#dc9347');jewel(80,0,1,ink);
    box(11,6,round(66*time/sdk.duration),1,'#93543c');
    // The pale posts never move. Leave the previous pair on them briefly
    // while the next pair is already travelling in from the end caps.
    box(8,-6,3,13,'#5e382e');
    box(9,-5,1,11,ivory);
    box(8,-6,3,1,ivory);box(8,6,3,1,ivory);
    // Show a buffered tap at once, then let the resolved turn answer it.
    if(pending || response){
      g.globalAlpha=pending ? 1 : response;
      const tint=pending ? amber : missed ? '#ff4356' : ivory;
      box(8,-5,1,11,tint);box(10,-5,1,11,tint);
      if(!pending && impact.tooth)star(10+round(10*(1-response)),-6,gold,1);
      g.globalAlpha=1;
    }
    if(contact){
      glow(10,0,11,'#ff8b19',contact*.55);
      g.globalAlpha=contact;
      for(let j=0;j<=5;j++)box(10+j,-j,1,2*j+1,ivory);
      g.globalAlpha=1;
    }
    for(let j=0;j<=5;j++){
      box(tip+j,-j-1,1,2*j+3,ink);
      box(tip+j,-j,1,2*j+1,j<2?ivory:j<5?amber:'#b96125');
      box(tip+j,-j,1,1,ivory);
    }
    box(tip+7,-4,1,9,'#cf7632');
    g.restore();
  }
  jewel(0,0,8,'#754029');jewel(0,0,7,ink);
  glow(0,0,10,'#ff672a',.12+.35*contact);
  const fill=missed && response ? '#e63946' : contact>.55 ? ivory : '#ff9550';
  stamp(life,{r:fill,w:ivory,f:'#ffe29c',m:'#ac462e'},-4,-4);
  g.restore();
}

// Paint the rails last so a cloak, loot or even a second lance cannot
// hide the length or direction of a charge. Keep the middle lane clear.
function rails(e,phase) {
  const dx=e.face%9,dy=Math.trunc(e.face/9);
  const x=X(e.p),y=Y(e.p),end=e.path.length*25+11;
  const hot=e.wait===1, color=hot?'#ff475b':'#ee3052';
  g.save();
  g.translate(x,y);
  g.rotate(Math.atan2(dy,dx));
  for(const side of sides){
    const y=side*11;
    box(13,y-1,end-12,3,'#5c102d');
    box(13,y,end-12,1,color);
    for(let i=0;i<e.path.length;i++){
      const u=31+25*i;
      line(u-4,y-side*4,u,y, color,2);
      line(u-4,y-side*4,u,y,hot?'#ffba9b':'#ff7885');
      box(15+25*i+round(phase*12),y,4,1,'#ffc1a5');
    }
  }
  g.restore();
}

function drawGame(audio) {
  scene.draw(s,elapsed,sdk,dungeon,audio);
  const age=impact?elapsed-impact.time:Infinity;
  g.save();
  g.translate(g.canvas.width/2,g.canvas.height/2);
  g.save();
  if(age<.115 && (impact.hurt || impact.tooth))g.translate(round(sin(age*135)),round(cos(age*143)));
  const {phase}=sdk.getBeatSyncInfo();
  for(const e of s.enemies)if(e.kind==='phantom' && e.path.length)rails(e,phase);
  if(!s.won)for(const enemy of s.enemies)for(const target of enemy.path){
    for(const dx of sides)for(const dy of sides){
      const cornerX=X(target)+(dx>0?12:-11),cornerY=Y(target)+(dy>0?12:-11);
      box(cornerX,cornerY,-dx*6,-dy*2,'#ff244b');
      box(cornerX,cornerY,-dx*2,-dy*6,'#ff244b');
      box(cornerX-dx,cornerY-dy,-dx*2,-dy*2,'#ff886e');
      box(cornerX-dx*3,cornerY-dy*3,-dx,-dy,ivory);
    }
  }
  if(!s.won && s.broken<12){
    g.translate(.5,.5);
    g.rotate(s.broken%4*PI/2);
    g.translate(-.5,-.5);
    box(-4,7,9,6,ink);
    for(const side of sides)line(0,8,side*3,11,teal);
    for(const side of sides)line(0,9,side*2,11,'#aaffeb');
  }
  g.restore();
  heartbeat(sdk.songTime,age);
  g.restore();
}

function selectDifficulty(id){
  if(!intro)return;
  dungeon=makeDungeon(analysis,sdk.setDifficulty(id));
  windowSeconds=.100*sdk.getDifficultyScale().windowScale;
  s=dungeon.fresh();
  for(const button of document.querySelectorAll('[data-diff]')){
    button.setAttribute('aria-pressed',String(button.dataset.diff===sdk.difficulty));
  }
  const best=sdk.getBestRecord();
  $('best').textContent='Personal Best  '+(best?best.score.toLocaleString('en-US')+' · '+best.grade:'—');
}

function layout() {
  scene.resize(intro);
  $('intro').hidden=!intro;
  $('restart').hidden=$('pause').hidden=$('count').hidden=intro;
  $('pad').hidden=intro || sdk.autoPlay;
  document.body.classList.toggle('play',!intro);
}
function panel(mode='') {
  dialog=mode;
  $('panel').hidden=!mode;
  if(!mode)return;
  const info=mode==='help', paused=mode==='pause', won=mode==='win';
  $('heading').textContent=info?'How to play':paused?'Paused':won?'The thirteenth toll':s.hp?'Time ran out':'Fallen in the crypt';
  $('instructions').hidden=!info;
  $('report').hidden=info;
  $('results').hidden=info || paused;
  $('title-return').hidden=info;
  if(paused){
    $('report').textContent=sdk.difficulty.toUpperCase()+'  ·  '+sdk.score+' pts\n'+Math.min(12,s.broken)+' / 12 teeth  ·  '+s.count+' coins';
  }else if(!info){
    $('report').textContent=sdk.difficulty.toUpperCase()+'  ·  '+sdk.score.toLocaleString('en-US')+' pts'+
      (assisted?'\nExhibition · unranked':result?.isNewBest?'\nNew Personal Best':'');
    $('rank').textContent=result.grade;
    $('peak').textContent='×'+sdk.peakMultiplier;
    $('traps').textContent=s.trapKills;
    $('chains').textContent=s.bombChains;
    $('teeth').textContent=Math.min(s.broken,12)+' / 12';
  }
  $('continue').firstElementChild.textContent=info?'Back':paused?'Resume':'Try again';
  $('continue').focus({preventScroll:true});
}
function autoUI(){
  if(!intro && sdk.autoPlay)assisted=true;
  $('auto').setAttribute('aria-pressed',String(sdk.autoPlay));
  $('pad').hidden=intro || sdk.autoPlay;
  pending=0;
}
function end() {
  if(sdk.state==='playing')sdk.pause();
  sdk.state=s.won?'finished':'failed';
  const grade=sdk.computeGrade(sdk.getAccuracy(),s.won);
  const stats={grade,rank:grade,trapKills:s.trapKills,bombChains:s.bombChains,teethBroken:Math.min(s.broken,12)};
  result=assisted?stats:{...stats,...sdk.saveRunRecord(stats)};
  panel(s.won?'win':'lose');
}
function score(ev) {
  // Let BeatSDK apply the difficulty and stake once. Its automatic combo
  // floor must not inflate a dungeon run after the player loses their crown.
  if(ev.valid){
    const combo=1+Math.min(2,Math.floor((sdk.combo+1)/10)*.25);
    sdk.recordSuccess(ev.points*ev.mult/Math.max(combo,ev.mult),0);
  }else if(ev.points && (ev.blasts.length || ev.fire.length)){
    // Delayed kills still pay out without counting an idle beat as a hit.
    sdk.score+=Math.round(ev.points*ev.mult*sdk.getDifficultyScale().scoreMult);
  }
  if(ev.hurt || !ev.valid)sdk.recordMiss(ev.hurt?20:0);
  sdk.setRiskMultiplier(s.mult);
}
function foley(ev) {
  if(ev.charge || ev.lunge || ev.sweep.length)fx.playWhoosh(.085,.17);
  if(ev.blocked!=null)fx.playChip(121,.08,'square',.04);
  if(ev.armed)fx.playChip(174,.11,'square',.05);
  if(ev.blasts.length)fx.playDrum(54,.22);
  if(ev.relic)fx.playChime(3,.09);
  if(ev.fire.length)fx.playDrum(75,.085);
  if(dungeon.fires[s.i+1]?.length)fx.playChip(698,.025,'triangle',.04);
  if(ev.tooth){
    fx.playSlash(.11);
    fx.playDrum(s.won?65:92,s.won ? .24 : .15);
    if(s.won)fx.playChime(4,.13);
  } else if(ev.d && ev.from===s.hero) {
    fx.playChip(466,.044,'square',.027);
    fx.playSlash(ev.valid ? .065 : .035);
  } else if(ev.valid && !ev.hurt)fx.playChip(s.i%2?233:349,.035,'triangle',.04);
  if(ev.coin) {
    fx.playChip(932,.06,'triangle',.07);
    coinTimer=setTimeout(()=>{if(sdk.state==='playing')fx.playChip(1397,.07,'triangle',.06)},55);
  }
  if(ev.hurt)fx.playDamage(.16);
}

function resolve(d,silent=false) {
  const before=new Map(s.enemies.map(e=>[e.id,e.p]));
  if(!silent) history[s.i]=d;
  const ev=dungeon.turn(s,d);
  score(ev);
  if(!silent){
    impact={time:elapsed,from:ev.from,valid:ev.valid,tooth:ev.tooth,hurt:ev.hurt};
    scene.animate(ev,s,before,elapsed);
    foley(ev);
    if(!s.hp)end();
  }
}
function advance(time) {
  while(s.i<beats.length && sdk.state==='playing') {
    const t=beats[s.i].t;
    if(time<t)break;
    if(s.won){
      if(s.i===beats.length-1)fx.playChime(0,.13);
      else if(!beats[s.i].beatInBar)fx.playDrum(93,.075);
      s.i++;
      continue;
    }
    if(!sdk.autoPlay && !pending && time<=t+windowSeconds)break;
    const d=sdk.autoPlay?dungeon.plan(s).d:pending;
    pending=0;
    resolve(d);
  }
  if(s.i===beats.length && sdk.state==='playing' && time>=beats.at(-1).t+windowSeconds)end();
}
function tap(d) {
  if(!d || sdk.state!=='playing' || s.won || sdk.autoPlay)return;
  // Read the audio clock on the event, never a frame-old copy of songTime.
  const now=!sdk.useSyntheticClock && sdk.audioCtx?.state==='running'
    ? sdk.audioCtx.currentTime-sdk.startCtxTime : performance.now()/1000-sdk.fallbackStart;
  advance(now);
  if(sdk.state!=='playing' || pending || s.i>=beats.length)return;
  const timestamp=beats[s.i].t;
  if(now>=timestamp-windowSeconds && now<=timestamp+windowSeconds) {
    pending=d;
    advance(now);
  }
}
function resetAt(t) {
  clearTimeout(coinTimer);
  result=null;pending=0;lastSection=-1;
  impact=null;
  scene.reset();
  const i=beats.filter(b=>b.t<t).length;
  sdk.score=sdk.combo=sdk.maxCombo=sdk.hits=sdk.misses=0;
  sdk.health=100;
  sdk.peakMultiplier=1;sdk.setRiskMultiplier(1);
  sdk.beatPulse=sdk.dropPulse=0;
  sdk.nextBeatIdx=i;
  sdk.nextDropIdx=analysis.drops.filter(d=>d.t<t).length;
  // Replay known decisions. A manual jump into unplayed music starts a fresh
  // encounter in that section, so skipped time never counts as idle damage.
  if(!t || i<firstTurn || (!sdk.autoPlay && i>history.length)){
    history=[];firstTurn=i;
  }
  s=dungeon.fresh(firstTurn);
  while(s.i<i && s.hp && !s.won){
    const d=history[s.i]??dungeon.plan(s).d;
    history[s.i]=d;
    resolve(d,true);
  }
  if(s.won)s.i=i;
  history.length=i;
}
sdk.on('start',t=>{
  const resuming=dialog==='pause' && t===pausedAt;
  if(!seeking && !resuming)assisted=sdk.autoPlay || t>0;
  if(intro){intro=false;layout()}
  if(!seeking && (!t || !resuming))resetAt(t);
  panel();
});
sdk.on('pause',()=>{pausedAt=sdk.songTime;pending=0;clearTimeout(coinTimer);panel('pause')});
sdk.on('seek',t=>{assisted=true;resetAt(t);if(sdk.state==='paused'){pausedAt=t;panel('pause')}});
sdk.on('restart',()=>{assisted=sdk.autoPlay;history=[];firstTurn=0});
sdk.on('drop',()=>fx.playDrum(78,.15));

function togglePause() {
  if(dialog==='help'){panel();return}
  if(sdk.state==='playing')sdk.pause();
  else if(sdk.state==='paused')sdk.resume();
}
function confirm() {
  if(dialog==='help'){panel();return}
  if(sdk.state==='ready')sdk.start(sdk.songTime);
  else if(sdk.state==='paused')sdk.resume();
  else if(['finished','failed'].includes(sdk.state))sdk.restart();
}
for(const button of document.querySelectorAll('[data-diff]')){
  button.onclick=()=>selectDifficulty(button.dataset.diff);
}
$('title-return').onclick=()=>{
  sdk.state='ready';sdk.songTime=0;intro=true;
  panel();resetAt(0);selectDifficulty(sdk.difficulty);layout();
};
$('help').onclick=()=>panel('help');
$('continue').onclick=confirm;
$('ba-start-btn').onclick=confirm;
$('auto').onclick=()=>{sdk.autoPlay=!sdk.autoPlay;autoUI()};
$('pause').onclick=togglePause;
$('restart').onclick=()=>sdk.restart();
const moveKeys={KeyW:-9,ArrowUp:-9,KeyA:-1,ArrowLeft:-1,KeyS:9,ArrowDown:9,KeyD:1,ArrowRight:1};
window.addEventListener('keydown',e=>{
  if(e.altKey || e.metaKey || e.ctrlKey)return;
  const key=e.code;
  if(!moveKeys[key] && !['Escape','KeyP','Space','KeyR'].includes(key))return;
  e.preventDefault();
  if(e.repeat || sdk.state==='loading')return;
  if(moveKeys[key])tap(moveKeys[key]);
  if(key==='Escape' || key==='KeyP')togglePause();
  if(key==='Space'){if(sdk.state==='playing')tap(LUNGE);else confirm()}
  if(key==='KeyR')sdk.restart();
});
window.addEventListener('pointerdown',e=>{
  if(e.button!==0 || !e.isPrimary || dialog || intro)return;
  const arrow=e.target.closest('[data-d]');
  if(arrow)tap(Number(arrow.dataset.d));
  else if(!e.target.closest('button,a,nav'))tap(scene.point(e.clientX,e.clientY,s));
});
window.addEventListener('resize',layout);

function loop(now) {
  const dt=Math.min(.12,(now-lastTime)/1000);
  lastTime=now;
  if(sdk.state!=='paused')elapsed+=dt;
  const audio=sdk.tick(dt);
  if(sdk.state==='playing'){
    const part=dungeon.phase[max(0,sdk.nextBeatIdx-1)];
    if(part!==lastSection) {
      lastSection=part;
      if(part>=2){
        sdk.dropPulse=1;
        fx.playDrum(71,.2);
      }
    }
    advance(sdk.songTime);
  } else if(sdk.state==='finished' && !dialog)end();
  if(!intro){
    const count=$('count');
    const str=String(s.count).padStart(2,'0');
    if(count.firstElementChild.textContent!==str)count.firstElementChild.textContent=str;
    const multi='×'+s.mult;
    const stake=$('stake');
    if(stake.textContent!==multi)stake.textContent=multi;
    const points=String(sdk.score).padStart(6,'0');
    if($('points').textContent!==points)$('points').textContent=points;
  }
  if(intro)scene.draw(s,elapsed,sdk,dungeon,audio);
  else drawGame(audio);
  requestAnimationFrame(loop);
}

selectDifficulty(sdk.difficulty);
layout();
autoUI();
requestAnimationFrame(loop);
await sdk.init();
const api=window.__BA_GAME__;
const {getState,seek,setAutoPlay}=api;
api.getState=()=>({...getState(),beat:s.i,hero:s.hero,teeth:Math.min(12,s.broken),coins:s.count,multiplier:s.mult,won:s.won,
  difficulty:sdk.difficulty,windowMs:round(windowSeconds*1000),phase:dungeon.phase[max(0,s.i-1)]+1,
  peakMultiplier:sdk.peakMultiplier,trapKills:s.trapKills,bombChains:s.bombChains,bombTeeth:s.bombTeeth,
  lunges:s.lunges,lungeCooldown:max(0,s.readyAt-s.i),cleaveBeats:max(0,s.cleaveUntil-s.i),
  facing:s.face,rank:result?.grade});
api.setAutoPlay=v=>{setAutoPlay(v);autoUI()};
api.seek=t=>{
  seeking=true;
  try{seek(t)}finally{seeking=false}
};
$('ba-start-btn').disabled=false;
