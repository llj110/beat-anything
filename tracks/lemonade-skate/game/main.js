import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { makeCourse, createRun } from './course.js';
import { masthead, printer } from './print.js';

const $=id=>document.getElementById(id);
const load=async name=>{
  const response=await fetch('../'+name+'.json');
  if(!response.ok)throw new Error('Could not load '+name);
  return response.json();
};
const [manifest,analysis,blueprint] = await Promise.all(['manifest','analysis','design/blueprint'].map(load));
const sdk=new BeatSDK({audioUrl:'../audio.mp3',analysis,manifest});
const art=printer($('scene'),blueprint.palette);
masthead($('letters'));
art.resize();art.cover(0);
await sdk.init();
if(new URLSearchParams(location.search).get('notext')==='1')sdk.setNoText(true);

const api=window.__BA_GAME__, state=api.getState;
const number=n=>Math.round(n).toLocaleString('en-US');
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
let course,run,panel='',ended=false,lastTime=performance.now(),lastCover=0;
const held=new Set();
const buttons={leap:$('leap'),dive:$('dive'),power:$('power')};

function difficulty(value){
  sdk.setDifficulty(value);
  course=makeCourse(sdk);
  for(const button of $('levels').children)pressed(button,button.dataset.diff===sdk.difficulty);
  const best=sdk.getBestRecord();
  $('best').textContent=best?number(best.score):'—';
}
for(const b of $('levels').children)b.onclick=()=>difficulty(b.dataset.diff);
difficulty(sdk.difficulty);

function autoPlay(v){
  if(sdk.autoPlay!==!!v&&run){
    run.input('leap',false);held.clear();
    if(v)run.p.assisted=true;
  }
  sdk.autoPlay=!!v;pressed($('auto'),v);
}
autoPlay(sdk.autoPlay);
$('auto').onclick=()=>autoPlay(!sdk.autoPlay);
api.setAutoPlay=autoPlay;
api.getState=()=>({...state(),difficulty:sdk.difficulty,phase:sdk.getIntensityPhase().tier,
  riskMultiplier:sdk.riskMultiplier,peakMultiplier:sdk.peakMultiplier,
  motion:run?.p.state,gauge:run?.p.gauge,wet:run?.p.wet,prints:run?.p.prints,
  overdrive:!!run&&run.p.b<run.p.until,overdrives:run?.p.drives,exits:run?.p.exits});

function screen(){
  const cover=sdk.state==='ready';
  $('cover').hidden=!cover;
  $('help').hidden=!cover;
  for(const id of ['stats','pads','pause','restart'])$(id).hidden=cover||ended;
  $('sheet').hidden=!panel;
  if(!panel)document.activeElement?.blur();
}
function setup(t){
  run=createRun(sdk,course,t);held.clear();ended=false;panel='';
  for(const el of Object.values(buttons))el.classList.remove('down');
  screen();
}
sdk.on('start',t=>{
  if(!run||!t||ended||Math.abs(t-course.time(run.p.b))>.1)setup(t);
  panel='';screen();
});
sdk.on('seek',t=>{
  const paused=sdk.state==='paused';
  setup(t);run.p.assisted=true;
  if(paused)show('pause');
});
sdk.on('pause',()=>show('pause'));
sdk.on('resume',()=>{panel='';screen();});
sdk.on('drop',()=>sdk.fx.playWhoosh(.11,.28));
sdk.on('beat',b=>{
  if(b.beatInBar===0&&run?.p.state==='wire')sdk.fx.playDrum(130,.045);
});
function start(){
  if(sdk.state==='ready')sdk.start(sdk.songTime);
  else if(sdk.state==='paused')sdk.resume();
  else if(ended)sdk.restart();
}
function togglePause(){
  if(panel==='help'){panel='';screen();}
  else if(sdk.state==='playing')sdk.pause();
  else if(sdk.state==='paused')sdk.resume();
}
function toCover(){
  if(sdk.state==='playing')sdk.pause();
  sdk.state='ready';sdk.songTime=0;sdk.pauseSongTime=0;run=null;panel='';ended=false;
  difficulty(sdk.difficulty);screen();art.cover(0);
}
function printTrace(p){
  const strip=$('strip');strip.hidden=false;
  strip.width=840;strip.height=136;
  const g=strip.getContext('2d');
  const {risoCobalt:B,risoCoral:R,risoMarigold:Y,inkBlack:K}=blueprint.palette;
  for(let i=0;i<54;i++){
    g.fillStyle=i%3?B:K;
    g.fillRect(i*16,91-19*Math.sin(i*9),15,80);
  }
  g.lineWidth=7;g.lineJoin='round';g.strokeStyle=R;
  g.beginPath();
  for(const a of p.history){
    const x=a.b*840/153,y=65+a.y*.29;
    if(a.state==='bail')g.moveTo(x,66);else g.lineTo(x,y);
  }
  g.stroke();
  for(const mark of p.stamps){
    g.fillStyle=mark.wall?Y:R;g.beginPath();g.arc(mark.b*840/153,65+mark.y*.29,6,0,Math.PI*2);g.fill();
  }
}
function show(mode){
  panel=mode;
  const help=mode==='help',result=mode==='result';
  $('guide').hidden=result;$('strip').hidden=!result;$('report').hidden=!result;
  $('heading').textContent=help?'How to play':result?(sdk.health?'Fresh print':'Wiped out'):'Paused';
  $('edition').textContent='Digital Lemonade   /   '+sdk.difficulty;
  $('grade').textContent='';
  $('continue').textContent=help?'Got it':result?'Skate again':'Resume';
  $('menu').hidden=help;
  screen();$('continue').focus({preventScroll:true});
}
function finish(){
  if(ended)return;
  ended=true;
  if(sdk.health<=0){sdk.pause();sdk.state='failed';}
  show('result');
  const p=run.p,grade=sdk.computeGrade();
  const record=p.assisted?{best:sdk.getBestRecord()}:sdk.saveRunRecord({grade,longestPrint:p.longest,prints:p.prints,overdrives:p.drives});
  $('grade').textContent=grade;
  if(p.assisted)$('edition').textContent=(sdk.autoPlay?'Auto-play':'Practice')+'  /  '+sdk.difficulty+'  /  Unranked';
  const rows=[['Score',number(sdk.score)],[record.isNewBest?'New personal best':'Personal best',record.best?number(record.best.score):'—'],
    ['Peak Risk','×'+sdk.peakMultiplier],['Max combo',sdk.maxCombo],['Longest wire print',p.longest],
    ['Stencils / Prints',p.sprays+' / '+p.prints],['Clean exits / Overdrives',p.exits+' / '+p.drives]];
  $('report').replaceChildren();
  for(const row of rows)row.forEach((v,i)=>{
    const el=document.createElement(i?'b':'span');el.className='ba-text-hud';el.textContent=v;$('report').append(el);
  });
  printTrace(p);
}
$('ba-start-btn').disabled=false;$('ba-start-btn').onclick=start;
$('restart').onclick=()=>sdk.restart();$('pause').onclick=togglePause;
$('help').onclick=()=>show('help');$('menu').onclick=toCover;
$('continue').onclick=()=>panel==='help'?togglePause():start();
function act(id,key,down){
  if(!down){
    const had=held.delete(id);
    if(had&&![...held].some(v=>v.startsWith(key))){
      buttons[key].classList.remove('down');
      if(!sdk.autoPlay)run?.input(key,false);
    }
  } else if(sdk.state==='playing'&&!sdk.autoPlay&&!held.has(id)){
    held.add(id);buttons[key].classList.add('down');
    run.input(key);
  }
}
const keys={Space:'leap',KeyW:'leap',ArrowUp:'leap',KeyS:'dive',ArrowDown:'dive',ShiftLeft:'power',ShiftRight:'power',KeyE:'power'};
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const key=keys[e.code];
  if(key||['Escape','KeyP','KeyR'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Escape'||e.code==='KeyP')togglePause();
  else if(e.code==='KeyR')sdk.restart();
  else if(e.code==='Space'&&panel==='help')togglePause();
  else if(e.code==='Space'&&sdk.state!=='playing')start();
  else if(key)act(key+e.code,key,true);
});
window.addEventListener('keyup',e=>{const key=keys[e.code];if(key)act(key+e.code,key,false);});
for(const [key,el] of [...Object.entries(buttons),['leap',$('scene')]]){
  el.addEventListener('pointerdown',e=>{
    if(sdk.state!=='playing')return;
    e.preventDefault();el.setPointerCapture(e.pointerId);act(key+e.pointerId,key,true);
  });
  for(const event of ['pointerup','lostpointercapture','pointercancel'])el.addEventListener(event,e=>act(key+e.pointerId,key,false));
}
window.addEventListener('resize',()=>{art.resize();if(sdk.state==='ready')art.cover(0);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sdk.state==='playing')sdk.pause();});
function frame(now){
  const dt=Math.min(.1,(now-lastTime)/1000);lastTime=now;
  const audio=sdk.tick(dt);
  if(sdk.state==='ready'){
    if(now-lastCover>55){art.cover(now/1000);lastCover=now;}
  }else if(run){
    if(sdk.state==='playing'||sdk.state==='finished'&&!ended){
      run.update(sdk.songTime);
      if(sdk.health<=0||sdk.state==='finished')finish();
    }
    art.play(sdk,course,run.p,audio);
    $('points').textContent=String(Math.round(sdk.score)).padStart(6,'0');
    $('risk').textContent='×'+sdk.riskMultiplier+' Risk  /  '+sdk.combo+' Combo';
    const p=run.p;
    $('power').classList.toggle('lit',p.gauge===6||p.pending||p.b<p.until);
    $('power').querySelector('span').textContent=p.b<p.until?'Overdrive · '+Math.ceil(p.until-p.b):p.pending?'Ready':'Overdrive '+p.gauge+'/6';
  }
  requestAnimationFrame(frame);
}
screen();requestAnimationFrame(frame);
