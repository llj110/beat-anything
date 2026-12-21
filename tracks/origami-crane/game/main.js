import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Flight } from './flight.js';
import { Painting } from './painting.js';

const $=id=>document.getElementById(id);
const read=async path=>{
  const res=await fetch(path);
  if(!res.ok) throw new Error(path+' '+res.status);
  return res.json();
};
const [manifest,analysis,blueprint]=await Promise.all([
  read('../manifest.json'), read('../analysis.json'), read('../design/blueprint.json')
]);
const sdk=new BeatSDK({ audioUrl:'../audio.mp3', analysis, manifest });
const art=new Painting($('world'),sdk);
const names=['Morning Mist','Autumn Wind','Ink Monsoon','Golden Dawn'];
const score=n=>Math.round(n).toLocaleString('en-US');

let flight,pose,stamp,dialog='',practice=false,freezeUntil=0,session=0;
let lastFrame=performance.now(), clock=0;
const held=new Set();

const drop=analysis.drops[0];
const dawn=analysis.sections.find(s=>s.label==='outro').start;
const inStorm=()=>sdk.songTime>=drop.t&&sdk.songTime<dawn;
function feedback(kind,o){
  const fx=sdk.fx;
  if(kind==='flap') fx.playWhoosh(.055,.13);
  if(kind==='fold') fx.playSlash(.055);
  if(kind==='chime'){
    fx.playChime(o.centre?2:0,.07);
    if(o.final) art.burst(kind,o,flight.b);
  }
  if(kind==='pierce') fx.playDrum(78,.14);
  if(kind==='parry') fx.playSlash(.09);
  if(kind==='gust'){
    fx.playWhoosh(.09,.32);
    if(o.knot) {
      const id=session;
      [2,3,5].forEach((v,i)=>setTimeout(()=>{
        if(id===session&&sdk.state==='playing') fx.playChime(v,.08-.018*i);
      },90*i));
    }
  }
  if(kind==='damage') fx.playDamage(.1);
  if(kind==='hit'||kind==='damage'){
    pose={b:flight.b,y:flight.y,folded:flight.folded,flapped:flight.flapped,returning:flight.returning};
    freezeUntil=performance.now()+55;
    if(o.symbol||kind==='damage'){
      art.burst(kind,o,flight.b);
      stamp={b:flight.b,y:o.y,label:o.symbol||'裂'};
    }
  }
}
function choose(diff){
  sdk.setDifficulty(diff);
  for(const button of document.querySelectorAll('[data-diff]')){
    button.setAttribute('aria-pressed',button.dataset.diff===sdk.difficulty);
  }
  const best=sdk.getBestRecord();
  $('best').textContent=best?score(best.score):'—';
}
function reset(t=0){
  session++;
  held.clear();
  art.bursts=[];
  pose=stamp=null;
  flight=new Flight(sdk,feedback);
  sdk.setRiskMultiplier(1);
  if(t>0){
    practice=true;
    if(sdk.autoPlay){
      // Reconstruct pose and live thread on an isolated scorecard. Seeking
      // never awards skipped crossings or replays their sound effects.
      const scratch=new BeatSDK({analysis,manifest,difficulty:sdk.difficulty,autoPlay:true});
      const preview=new Flight(scratch);
      preview.advance(t);
      preview.streak=flight.streak;
      preview.sdk=sdk;
      preview.emit=feedback;
      flight=preview;
      sdk.setRiskMultiplier(scratch.riskMultiplier);
    }else{
      flight.b=flight.beat(t);
      flight.y=365;
      for(const o of flight.objects) o.done=o.b<flight.b;
      while(flight.aiPlan[flight.nextAI]?.[0]<=flight.b)flight.nextAI++;
    }
  }else practice=sdk.autoPlay;
}
function markText(root){
  // Include nested score rows, labels and key caps as independent HUD text.
  for(const el of root.querySelectorAll('*')){
    if([...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))el.classList.add('ba-text-hud');
  }
}
function screens(){
  const ready=sdk.state==='ready'||sdk.state==='loading';
  $('title').hidden=$('legend').hidden=!ready;
  $('hud').hidden=ready;
  $('touch').hidden=sdk.state!=='playing'||sdk.autoPlay;
  $('pause').disabled=sdk.state!=='playing'&&sdk.state!=='paused';
  $('auto').setAttribute('aria-pressed',sdk.autoPlay);
  $('panel').hidden=!dialog;
  $('stamp').hidden=true;
}
function setAuto(on){
  if(sdk.autoPlay===!!on)return;
  sdk.autoPlay=!!on;
  if(sdk.autoPlay&&['playing','paused'].includes(sdk.state)){
    practice=true;
    flight.adapting=true;
  }
  if(flight.folded)flight.act('release');
  held.clear();
  screens();
}
function popup(type,kicker,title,html,primary,secondary){
  dialog=type;
  $('kicker').textContent=kicker;
  $('panelTitle').textContent=title;
  $('content').innerHTML=html;
  markText($('panel'));
  $('primary').textContent=primary;
  $('secondary').textContent=secondary;
  $('secondary').hidden=!secondary;
  screens();
  $('primary').focus({preventScroll:true});
}
function title(){
  if(sdk.state==='playing')sdk.pause();
  sdk.state='ready';
  sdk.seek(0);
  dialog='';
  choose(sdk.difficulty);
  screens();
}
function guide(){
  popup('guide','Senbazuru','Flight guide',
    '<p><strong>Flap · W / ↑ / Space</strong><br>Tap once per beat to stay level. Skip a stroke to sink or tap twice to climb. Rise through the middle of a hoop on the beat for ×2.</p>'+
    '<p><strong>Fold · hold S / ↓</strong><br>Fold one beat before the ink cloud. Pierce its white seam to tie the gold thread for ×4. Release to glide low.</p>'+
    '<p><strong>Gust · D / → / Shift</strong><br>After half a beat folded, open your wings to rise to the marked height and turn a sword. Gust on the beat with a knot for four beats at ×8.</p>'+
    '<p>Avoid timber, the river and the upper edge. Five tears end the flight. On touch screens, hold Fold and tap Gust with a second finger.</p>'+
    '<p>Music by Kevin MacLeod · CC BY 4.0</p>','Back','');
}
function pause(){
  if(dialog==='guide'){dialog='';screens();return}
  if(sdk.state==='paused')sdk.resume();
  else if(sdk.state==='playing')sdk.pause();
}
function finish(){
  if(dialog==='result')return;
  if(sdk.health<=0){
    sdk.pause();
    sdk.state='failed';
  }
  const survived=sdk.health>0;
  const accuracy=100*sdk.hits/Math.max(1,sdk.hits+sdk.misses+flight.missedHoops);
  const grade=sdk.computeGrade(accuracy,survived);
  const highlights=flight.streak;
  const result=practice?{best:sdk.getBestRecord()}:sdk.saveRunRecord({grade,accuracy,...highlights});
  const rows=[
    ['Score',score(sdk.score)],['Personal Best',result.best?score(result.best.score):'—'],
    ['Peak multiplier','×'+sdk.peakMultiplier],['Max combo',sdk.maxCombo],
    ['Centred hoops',highlights.centres],['Clouds pierced',highlights.pierces],
    ['Golden gusts',highlights.gusts],['Swords turned',highlights.parries],
    ['Cranes led home',highlights.cranes]
  ];
  popup('result',sdk.difficulty+'  ·  '+(practice?'Practice':result.isNewBest?'New personal best':'Flight record'),
    (survived?'Homeward':'Wings torn')+'  ·  '+grade,
    rows.map(([label,value])=>'<div class="row">'+label+'<strong>'+value+'</strong></div>').join(''),
    'Fly again','Title screen');
}
function press(action,key){
  if(sdk.autoPlay||sdk.state!=='playing')return;
  if(action==='fold'){
    if(held.size){held.add(key);return}
    held.add(key);
  }
  flight.act(action);
}
function release(key){
  if(held.delete(key)&&!held.size)flight.act('release');
}
function bind(){
  document.querySelectorAll('[data-diff]').forEach(el=>el.onclick=()=>choose(el.dataset.diff));
  $('ba-start-btn').onclick=()=>sdk.start();
  $('restart').onclick=()=>sdk.restart();
  $('pause').onclick=pause;
  $('guide').onclick=guide;
  $('auto').onclick=()=>setAuto(!sdk.autoPlay);
  $('primary').onclick=()=>dialog==='result'?sdk.restart():pause();
  $('secondary').onclick=title;
  const keys={KeyW:'flap',ArrowUp:'flap',Space:'flap',KeyS:'fold',ArrowDown:'fold',KeyD:'gust',ArrowRight:'gust',ShiftLeft:'gust',ShiftRight:'gust'};
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    const code=e.code;
    if(!keys[code]&&!['KeyR','Escape','KeyP'].includes(code))return;
    e.preventDefault();
    if(e.repeat)return;
    if(code==='KeyR')return sdk.restart();
    if(code==='Escape'||code==='KeyP')return pause();
    if(code==='Space'){
      if(dialog)return $('primary').click();
      if(sdk.state==='ready')return sdk.start();
    }
    press(keys[code],code);
  });
  window.addEventListener('keyup',e=>release(e.code));
  for(const el of document.querySelectorAll('[data-action],#world')){
    el.oncontextmenu=e=>e.preventDefault();
    el.onpointerdown=e=>{
      if(sdk.state!=='playing'||sdk.autoPlay)return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const action=el.dataset.action||(e.button===2?'fold':flight.folded?'gust':'flap');
      press(action,e.pointerId);
    };
    el.onlostpointercapture=e=>{
      release(e.pointerId);
    };
  }
  window.addEventListener('blur',()=>{
    if(sdk.state==='playing'&&!sdk.autoPlay)sdk.pause();
    held.clear();
    if(!sdk.autoPlay)flight.act('release');
  });
  window.addEventListener('resize',()=>art.resize());
}
function text(id,value){
  const node=$(id);
  if(node.textContent!==value)node.textContent=value;
}
function frame(now){
  const dt=Math.max(0,(now-lastFrame)/1000);
  lastFrame=now;
  const menu=sdk.state==='ready'||sdk.state==='loading';
  if(menu)clock+=Math.min(.1,dt);
  if(sdk.state==='playing'){
    sdk.tick(dt);
    flight.advance(sdk.songTime);
    if(sdk.health<=0||sdk.state==='finished')finish();
  }
  const phase=sdk.getIntensityPhase();
  const storm=!menu&&inStorm();
  document.body.classList.toggle('storm',storm);
  art.draw(flight,menu,storm,menu?clock:sdk.songTime,phase,now<freezeUntil?pose:null);
  if(!menu){
    text('score',score(sdk.score));
    text('combo',sdk.combo+'  ·  ×'+sdk.riskMultiplier);
    text('phase',names[storm?2:phase.tier-1]);
    const u=stamp?flight.b-stamp.b:2;
    $('stamp').hidden=u>=.7||u<0;
    if(!$('stamp').hidden){
      text('stamp',stamp.label);
      $('stamp').style.cssText='left:29%;top:'+((stamp.y-50-u*46)/7.2)+'%;opacity:'+Math.min(1,(.7-u)*3)+';transform:rotate(-9deg)';
    }
  }
  requestAnimationFrame(frame);
}
markText(document.body);
choose(sdk.difficulty);
reset();
requestAnimationFrame(frame);
await sdk.init();
sdk.on('start',t=>{
  if(!t||Math.abs(t-flight.time(flight.b))>.05)reset(t);
  dialog='';
  screens();
}).on('seek',t=>{
  reset(t);
  sdk.beatPulse=sdk.dropPulse=0;
}).on('pause',()=>{
  popup('pause',names[sdk.getIntensityPhase().tier-1],'Flight paused',
    '<p>'+blueprint.controls+'</p><p>R to restart · P or Esc to resume</p>','Resume','Title screen');
}).on('drop',()=>sdk.fx.playDrum(62,.12));
const api=window.__BA_GAME__;
const getState=api.getState;
api.getState=()=>({...getState(),difficulty:sdk.difficulty,riskMultiplier:sdk.riskMultiplier,
  peakMultiplier:sdk.peakMultiplier,phase:sdk.getIntensityPhase().tier,folded:!!flight.folded,
  returning:!!flight.returning,y:flight.y,highlights:{...flight.streak},practice});
api.setAutoPlay=setAuto;
bind();
screens();
$('ba-start-btn').disabled=false;
