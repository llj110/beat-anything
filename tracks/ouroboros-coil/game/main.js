import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Drawing, pilot, seam, risk, X, Y } from './engine.js';
import { resize, cover, board, particles } from './art.js';

const $=id=>document.getElementById(id);
const [manifest,analysis,blueprint]=await Promise.all(['manifest','analysis','design/blueprint'].map(async file=>{
  const res=await fetch('../'+file+'.json');
  if(!res.ok) throw Error('Unable to load '+file);
  return res.json();
}));
const sdk=new BeatSDK({audioUrl:'../audio.mp3',analysis,manifest});
const number=n=>Math.round(n).toLocaleString('en-US');
const best=()=>sdk.getBestRecord()?.score??0;
const titles=['OPENING','ESCALATION','OVERDRIVE','CLIMAX'];
let game, input={}, events=[], assisted=false, practicing=false, replay=false, lastFrame=0, lastCover=-1;
let lastTurn=1, lastPosition=-1;
document.title=blueprint.title;
$('bpm').textContent=analysis.meta.bpm+' BPM';
// A cut-corner, monospaced drafting alphabet. Keep the mark sharp at any scale.
const glyphs={
 O:'M11 0H42L54 12V62L42 74H11L0 63V11Z M14 16V58L18 62H36L40 58V16L36 12H18Z',
 U:'M0 0H14V57L19 62H35L40 57V0H54V62L42 74H12L0 62Z',
 R:'M0 0H43L54 11V35L44 45L55 74H40L30 47H14V74H0Z M14 12V35H35L40 30V17L35 12Z',
 B:'M0 0H42L53 11V29L46 36L54 44V63L43 74H0Z M14 12V30H35L39 26V16L35 12Z M14 42V62H36L40 58V46L36 42Z',
 S:'M11 0H42L53 11V22H39V16L35 12H18L14 16V26L18 30H43L54 41V63L43 74H11L0 63V51H14V58L18 62H36L40 58V46L36 42H11L0 31V11Z'
};
$('wordmark').innerHTML=[...'OUROBOROS'].map((ch,i)=>'<path fill-rule="evenodd" transform="translate('+62*i+' 0)" d="'+glyphs[ch]+'"/>').join('');
function difficulty(id) {
  sdk.setDifficulty(id);
  for(const btn of document.querySelectorAll('[data-tier]'))btn.setAttribute('aria-pressed',btn.dataset.tier===sdk.difficulty);
  $('best').textContent='BEST  '+(best()?number(best()):'—');
}
function reflectAuto() {
  $('auto').setAttribute('aria-pressed',sdk.autoPlay);
  if(sdk.state==='playing' || sdk.state==='paused')assisted ||= sdk.autoPlay;
  input={}; if(game)game.plan=[];
}
function layout(state) {
  const title=state==='ready', overlay=state==='paused'||state==='finished'||state==='failed';
  $('cover').hidden=!title;
  $('readout').hidden=title;
  $('shade').hidden=!overlay;
  document.body.classList.toggle('play',!title);
  $('pause').disabled=title||state==='failed'||state==='finished';
  $('pause').setAttribute('aria-label',state==='paused'?'Resume':'Pause');
  $('pause').querySelector('path').setAttribute('d',state==='paused'?'M6 4L19 12L6 20Z':'M7 4v16M17 4v16');
  if(title) {
    $('note').hidden=true;difficulty(sdk.difficulty);lastCover=-1;
    $('snap-hint').classList.toggle('active',false);
    $('snap-hint').classList.toggle('timed',false);
    $('coil-hint').classList.toggle('active',false);
  }
  if(overlay)$('stamp').textContent=sdk.difficulty.toUpperCase()+'   /   '+(assisted?'AUTO-PLAY':practicing?'PRACTICE':'OUROBOROS');
}
function feedback(type,data) {
  // Keep the resolved attack for exactly one chart interval, including on a
  // practice seek. Only the divider still uses the short ink effect in art.js.
  if(type==='strike'){
    const t=game.beat.t+game.level.window;
    const life=(analysis.beats[game.index+1]?.t??sdk.duration)-game.beat.t;
    for(const attack of data.live)if(attack.s.kind!=='divider'){
      events.push({type:'impact',attack,t,life:attack.s.kind==='jaw'?life:.24});
    }
  }
  if(replay)return;
  const fx=sdk.fx;
  const e={type,...data,t:sdk.songTime,life:.52};
  switch(type){
    case 'move':
      fx.playChip(data.d!==lastTurn?370:247,.028,'triangle',.035);
      if(data.slide)fx.playChip(185,.017,'triangle',.018);
      lastTurn=data.d;e.life=.13;break;
    case 'seal':
      fx.playDrum(82,.17);fx.playWhoosh(.13,.055);
      if(data.caps)fx.playChime(game.charge===2?4:1,.08);
      e.dust=particles(e);e.life=.63;break;
    case 'strike':
      if(data.live.some(a=>a.s.kind==='jaw')){
        fx.playSlash(.067);
        fx.playChip(98,.058,'triangle',.06);
      }
      else fx.playChip(123,.048,'triangle',.04);
      e.live=data.live.filter(a=>a.s.kind==='divider');
      if(!e.live.length)return;
      e.life=.24;break;
    case 'cast':fx.playChime(4,.105);fx.playWhoosh(.16,.34);break;
    case 'slip':fx.playChip(147,.045,'triangle',.07);break;
    case 'tear':fx.playDamage(.14);e.dust=particles(e);break;
  }
  events.push(e);
}
function initialize(time=0) {
  input={};events=[];lastTurn=1;
  assisted=sdk.autoPlay;practicing=time>0;
  const oldTime=sdk.songTime;
  sdk.songTime=0;
  game=new Drawing(sdk,feedback);
  if(time>0) {
    // Reconstruct the demonstration using the same beats and legal actions.
    // A manual seek instead plants a fresh nib at the practice entry.
    sdk.score=sdk.combo=sdk.hits=sdk.misses=sdk.maxCombo=0;
    sdk.health=100;sdk.riskMultiplier=sdk.peakMultiplier=1;
    replay=true;
    if(sdk.autoPlay){
      while(game.beat && game.beat.t+game.level.window<time){
        sdk.songTime=game.beat.t;game.step(pilot(game));
      }
    }else {
      sdk.songTime=time;
      let i=analysis.beats.findIndex(b=>b.t+game.level.window>=time);
      if(i<0)i=analysis.beats.length;
      game=new Drawing(sdk,feedback,i);
    }
    replay=false;
    events=events.filter(e=>time-e.t<e.life);
    sdk.nextBeatIdx=analysis.beats.filter(b=>b.t<time).length;
    sdk.nextDropIdx=analysis.drops.filter(d=>d.t<time).length;
  }
  sdk.songTime=oldTime;sdk.beatPulse=sdk.dropPulse=0;
}
function pauseSheet(){
  layout('paused');
  $('status').textContent='PAUSED';
  $('report').innerHTML='<b>WASD / Arrows</b> · Queue a turn. Follow the dashed guide. Avoid borders, ink and red marks.<br><br><b>Space</b> · Snap on the beat when the nib lines up with the brass clamp, up to 5 steps away. Your tail slides after 16 steps.<br><br><b>E / Shift</b> · Seal two gold capacitors, then freeze attacks and double area points for 8 beats.<br><br>Clear a fault and survive all 136 beats.';
  $('again').textContent='RESUME';
}
function togglePause(){
  if(sdk.state==='playing')sdk.pause();
  else if(sdk.state==='paused')sdk.resume();
}
function finish(){
  const won=sdk.health>0 && game.erased>0 && game.index===analysis.beats.length;
  if(sdk.state==='playing')sdk.pause();
  sdk.state=won?'finished':'failed';
  const grade=sdk.computeGrade(sdk.getAccuracy(),won);
  const result=assisted||practicing?null:sdk.saveRunRecord({grade,largestSeal:game.largest,cleared:game.erased,overclocks:game.casts});
  layout(sdk.state);
  $('status').textContent=won?'SEALED  /  '+grade:game.erased||!sdk.health?'TORN  /  C':'NO SEAL  /  C';
  const rows=[['Score',number(sdk.score)],['Personal best',number(best())+(result?.isNewBest?' ★':'')],['Peak multiplier','×'+sdk.peakMultiplier],['Max combo',sdk.maxCombo],['Largest seal',game.largest+' squares'],['Faults cleared',game.erased],['Overclocks',game.casts]];
  $('report').innerHTML=rows.map(([name,value])=>'<div><span>'+name+'</span><b>'+value+'</b></div>').join('');
  $('again').textContent='RESTART';
}
function readout(shape,timed){
  $('score').textContent=String(sdk.score).padStart(6,'0')+'  ·  '+sdk.combo+'×';
  $('section').textContent=(innerWidth<600?'':titles[game.phase-1]+'  /  ')+Math.min(game.index+1,136)+' / 136';
  $('power').textContent=(game.frozen?'⏸ '+game.freeze:game.charge===2?'COIL READY':'COIL '+game.charge+'/2')+'   ×'+risk(shape?.area||0);
  $('skill').disabled=game.charge<2;
  $('coil-hint').classList.toggle('active',game.charge===2);
  const active=!!shape && sdk.state==='playing';
  $('snap-hint').classList.toggle('active',active);
  $('snap-hint').classList.toggle('timed',timed);
  $('snap').classList.toggle('timed',timed);
}
sdk.on('start',time=>{
  if(!time || !game || time!==lastPosition)initialize(time);
  lastPosition=-1;
  layout('playing');
}).on('pause',()=>{lastPosition=sdk.songTime;pauseSheet()}).on('seek',time=>{
  if(sdk.state!=='playing')initialize(time);
  if(sdk.state==='paused')lastPosition=time;
  if(sdk.state==='paused')pauseSheet();
}).on('beat',b=>{
  if(game?.freeze===1)sdk.fx.playChip(185,.024,'triangle',.032);
  if(b.beatInBar===0 && game?.frozen)sdk.fx.playChip(494,.04,'triangle',.029);
}).on('drop',d=>sdk.fx.playDrum(70,.086*d.intensity));

function process(time) {
  while(game.beat && time>=game.beat.t+game.level.window) {
    game.step(sdk.autoPlay?pilot(game):input);
    input={};
    if(!sdk.health) {finish();return;}
  }
  if(!game.beat && time>=sdk.duration)finish();
}
// This transparent layer lets the nib and its heading cut cleanly through a
// strike. Work in lattice units so the engraving scales with the playing field.
const overlay=$('mechanism'), ink=overlay.getContext('2d');
const navy='#091e32', steel='#163a59', ice='#c8e2f3', gold='#ffc34e', vermilion='#ff5948';
const limit=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-limit(x))**3;
let cell,left,topEdge,railScale;
function fitSheet(){
  resize();
  overlay.width=$('drawing').width;
  overlay.height=$('drawing').height;
  const dpi=Math.min(devicePixelRatio||1,2.5);
  ink.setTransform(dpi,0,0,dpi,0,0);
  cell=parseFloat(document.documentElement.style.getPropertyValue('--board'))/16;
  const header=innerHeight<560?innerHeight*.105:innerHeight*.045+46;
  const touch=matchMedia('(pointer:coarse),(max-width:760px)').matches;
  const pad=touch && (innerWidth/innerHeight<=.9 || innerHeight>=560);
  left=innerWidth/2-8*cell;
  topEdge=(innerHeight+header+27-(pad?Math.max(145,innerHeight*.26):header))/2-5*cell;
  // Keep the side rails clear of the metronome when the margins narrow.
  const dial=Math.min((left-Math.min(innerWidth,innerHeight)*.025)/247,cell/43,1.6);
  const clearance=(left-innerWidth*.022)/2-93*dial;
  railScale=touch||dial<.73||innerHeight<560?1:Math.max(.75,limit((clearance-3)/(.8*cell)));
}
function plate(points,fill,stroke,width=.025){
  ink.beginPath();
  for(let i=0;i<points.length;i+=2)ink.lineTo(points[i],points[i+1]);
  if(fill){ink.closePath();ink.fillStyle=fill;ink.fill()}
  if(stroke){ink.strokeStyle=stroke;ink.lineWidth=width;ink.stroke()}
}
function pin(x,y,r,fill,stroke){
  ink.beginPath();ink.arc(x,y,r,0,Math.PI*2);
  ink.fillStyle=fill;ink.fill();
  if(stroke){ink.lineWidth=.024;ink.strokeStyle=stroke;ink.stroke()}
}

// Unroll the cover's overlapping, chamfered plates into a pair of side rails.
// Each pair seats a little later, meeting at the centre on the first strike.
function carapace(t){
  const start=analysis.drops[0].t;
  if(t<start)return;
  const lock=game.level.window;
  const flash=1-limit((t-start-lock)/.32);
  for(const side of [-1,1]){
    ink.save();
    ink.translate(side===1?16:0,0);ink.scale(side*railScale,1);
    for(let i=0;i<=10;i++){
      const rank=Math.min(i,10-i);
      const seat=ease(((t-start)/lock-rank*.095)/.525);
      ink.save();
      ink.globalAlpha=seat;
      ink.translate(.47+.4*(1-seat),i);
      ink.scale(1,(i===0 || i===10) ? .83 : 1);
      plate([-.29,-.42,-.1,-.55,.17,-.5,.32,-.32,.32,.32,.18,.52,-.1,.55,-.29,.41],steel,ice);
      plate([.1,-.48,.17,-.47,.3,-.31,.3,.31,.17,.49,.09,.48,.19,.27,.19,-.27],ice);
      plate([-.22,-.31,-.08,-.42,.12,-.32,.13,.24,0,.37,-.22,.3],navy,'#80aacc',.021);
      plate([-.17,.18,.03,.24,.09,.17],null,ice,.02);
      if(i%3===2){
        plate([-.28,-.11,.16,-.11,.16,.02,-.28,.02],'#926024',gold,.02);
        pin(-.05,-.05,.127,navy,gold);
        pin(-.05,-.05,.073,gold);
        plate([-.09,-.01,0,-.1],null,navy,.027);
      }else{
        pin(-.05,-.05,.085,navy,ice);
        pin(-.05,-.05,.035,i%2?gold:ice);
      }
      if(flash>0){
        ink.globalAlpha*=flash;
        plate([-.29,-.41,-.29,.41],null,'#fff7c9',.06);
      }
      ink.restore();
    }
    ink.restore();
  }
}

function jaw(a,impact,progress){
  const span=a.row?16:10, depth=impact?1:ease(progress);
  ink.save();
  if(a.row)ink.translate(0,a.k);
  else {ink.translate(a.k,0);ink.rotate(Math.PI/2)}
  // The engine can deliberately omit a vertex to provide an escape route.
  // Break the rule on either side of it, including during the impact hold.
  const half=impact ? .064+.035*(1-ease(progress*5)) : .105+.05*depth;
  ink.save();
  ink.beginPath();
  for(const p of a.points)ink.rect((a.row?X(p):Y(p))-.5,-half,1,half*2);
  ink.clip();
  ink.fillStyle=impact?vermilion:'#491f2b';
  ink.fillRect(0,-half,span,half*2);
  if(impact){
    ink.fillStyle=progress<.14?'#fff2cc':'#ffae83';
    ink.fillRect(0,-.022,span,.044);
  }else{
    ink.globalAlpha=.72+.28*depth;
    ink.beginPath();
    for(let x=-.4+progress*.4;x<span+.4;x+=.2){
      ink.moveTo(x,half);ink.lineTo(x+.17,-half);
    }
    ink.strokeStyle=vermilion;ink.lineWidth=.066;ink.stroke();
    for(const y of [-half,half])plate([0,y,span,y],null,'#ff9172',.04);
  }
  ink.restore();
  for(const side of [1,-1]){
    ink.save();
    ink.translate(side===1?0:span,0);ink.scale(side,1);
    // Shorter vertical housings leave the health and beat scales exposed.
    if(a.row)ink.scale(railScale,1);
    else ink.scale(.37,.94);
    const kick=impact ? .13*(1-ease(progress*4)) : 0;
    ink.translate(-.12*(1-depth)+kick,0);
    plate([-.86,-.38,-.74,-.53,-.27,-.53,.08,-.3,.08,.3,-.27,.53,-.74,.53,-.86,.38],navy,vermilion,.05);
    plate([-.76,-.34,-.66,-.44,-.28,-.44,-.02,-.28,-.17,-.14,.04,0,-.17,.14,-.02,.28,-.28,.44,-.66,.44,-.76,.34],vermilion);
    plate([-.52,-.43,-.52,.43],null,navy,.06);
    for(const y of [-.22,0,.22])plate([-.46,y-.115,-.29,y,-.46,y+.115],navy);
    plate([-.27,-.43,-.02,-.28,-.17,-.14,.04,0,-.17,.14,-.02,.28,-.27,.43],null,impact?'#fff9dc':'#ffbc96',.048);
    ink.restore();
  }
  ink.restore();
}

function wave(a,impact,progress){
  // Outline only real rim edges. Clipped waves must never acquire a fourth
  // side at the board edge or a connection through an escape gap.
  const set=new Set(a.points), x0=X(a.s.p)-a.r, y0=Y(a.s.p)-a.r;
  const size=2*a.r+1;
  ink.save();
  ink.globalAlpha=impact?1-progress:.68+.32*progress;
  ink.beginPath();
  for(const p of a.points){
    const x=X(p),y=Y(p);
    if((y===y0||y===y0+size)&&set.has(p+1)){ink.moveTo(x,y);ink.lineTo(x+1,y)}
    if((x===x0||x===x0+size)&&set.has(p+32)){ink.moveTo(x,y);ink.lineTo(x,y+1)}
  }
  ink.strokeStyle=navy;ink.lineWidth=.105;ink.stroke();
  if(!impact)ink.setLineDash([.18,.1]);
  ink.strokeStyle=impact?'#ffac93':vermilion;
  ink.lineWidth=Math.max(1.35/cell,impact ? .075 : .048);ink.stroke();
  ink.setLineDash([]);
  for(const p of a.points){
    const x=X(p),y=Y(p),r=impact ? .145 : .095;
    plate([x-r,y,x,y-r,x+r,y,x,y+r,x-r,y],navy,vermilion,.042);
  }
  ink.restore();
}

// The same die cuts both the loose capacitors and the charge indicator.
function teeth(x,y,scale,charged){
  ink.save();ink.translate(x,y);ink.scale(scale,scale);
  for(const side of [-1,1]){
    ink.save();ink.scale(side,1);
    const points=[.065,-.29,.19,-.29,.26,-.22,.26,.29,.065,.29];
    plate(points,navy,navy,.113);
    plate(points,charged?gold:navy,gold,.035);
    if(charged)plate([.1,-.24,.17,-.24,.22,-.19],null,'#fff6c5',.036);
    ink.restore();
  }
  ink.restore();
}
function fittings(t,timed){
  const pulse=sdk.beatPulse;
  for(const p of game.caps)teeth(X(p)+.5,Y(p)+.5,1+.09*pulse,true);
  const seal=events.findLast(e=>e.type==='seal' && e.caps);
  const lift=seal ? .13*(1-ease((t-seal.t)/.38)) : 0;
  ink.fillStyle=navy;
  ink.fillRect(14.96,-.8,1.14,.5);
  for(let i=0;i<2;i++){
    const filled=game.charge>i;
    teeth(15.2+i*.66,-.55,.76+(filled?lift:0),filled);
  }
  const [tail,next]=game.path;
  if(next===undefined)return;
  ink.save();
  ink.translate(X(tail),Y(tail));
  ink.rotate(Math.atan2(Y(next)-Y(tail),X(next)-X(tail)));
  // Square back, two exposed hooks. The actual trail runs through the slot.
  ink.fillStyle=navy;ink.fillRect(-.32,-.33,.62,.66);
  ink.fillStyle=steel;ink.fillRect(-.22,-.23,.51,.46);
  ink.fillStyle=ice;ink.fillRect(.04,-.1,.29,.2);
  ink.fillStyle=steel;ink.fillRect(.04,-.065,.29,.13);
  const gap=timed ? .115 : .16+.04*pulse;
  plate([.36,-gap,.36,-.3,-.28,-.3,-.28,.3,.36,.3,.36,gap],null,gold,.083);
  if(timed)for(const s of [-1,1])plate([.36,s*.27,.36,s*gap],null,'#fff7ce',.09);
  ink.fillStyle=navy;ink.fillRect(-.19,-.14,.25,.28);
  ink.fillStyle=gold;ink.fillRect(-.12,-.07,.115,.14);
  ink.restore();
}
function renderSheet(timed){
  // Give the base artist only its own marks. Never mutate simulation state:
  // pilot, collision tests and the presentation all consume the same points.
  const view=Object.create(game);
  view.attacks=game.attacks.filter(a=>a.s.kind==='divider');
  view.caps=[];
  board(view,input,events.filter(e=>e.type!=='impact'));
  const t=sdk.songTime, tear=events.find(e=>e.type==='tear');
  const jitter=tear?Math.sin((t-tear.t)*83)*4*Math.max(0,1-(t-tear.t)*6):0;
  ink.clearRect(0,0,innerWidth,innerHeight);
  ink.save();
  ink.translate(left+jitter,topEdge);ink.scale(cell,cell);
  ink.lineJoin='round';
  carapace(t);
  if(game.freeze<=1)for(const a of game.attacks){
    if(a.s.kind==='divider')continue;
    const due=analysis.beats[game.index+a.eta]?.t??sdk.duration;
    const windup=sdk.beatInterval*(a.s.kind==='jaw'?3:2);
    const progress=limit(1-(due+game.level.window-t)/windup);
    if(a.s.kind==='jaw')jaw(a,false,progress);
    else wave(a,false,progress);
  }
  // Keep warnings behind the ink. A resolved strike runs inside the white
  // edges of a coincident trail, so the solid rule stays continuous.
  ink.save();
  ink.globalCompositeOperation='destination-out';
  const move=events.findLast(e=>e.type==='move'), head=game.head;
  const travel=move?ease((t-move.t)/.124):1;
  const x=X(head)+(move?X(move.last)-X(head):0)*(1-travel);
  const y=Y(head)+(move?Y(move.last)-Y(head):0)*(1-travel);
  ink.beginPath();
  for(let i=0;i<game.path.length-1;i++)ink.lineTo(X(game.path[i]),Y(game.path[i]));
  ink.lineTo(x,y);ink.lineWidth=.2;ink.strokeStyle=navy;ink.stroke();
  ink.restore();
  for(const e of events)if(e.type==='impact' && t>=e.t && t<e.t+e.life){
    const draw=e.attack.s.kind==='jaw'?jaw:wave;
    draw(e.attack,true,(t-e.t)/e.life);
  }
  ink.save();
  ink.globalCompositeOperation='destination-out';
  pin(x,y,.43,navy);
  const aim=head+(input.dir||game.dir);
  pin(X(aim),Y(aim),.275,navy);
  ink.restore();
  fittings(t,timed);
  ink.restore();
}

function frame(now) {
  const dt=Math.min(.1,(now-lastFrame)/1000);lastFrame=now;
  if(sdk.state==='ready') {
    if(lastCover<0 || now-lastCover>=16){cover(now/1000,sdk.noText);lastCover=now;}
  }else if(game){
    if(sdk.state==='playing'){
      sdk.tick(dt);process(sdk.songTime);
      events=events.filter(e=>sdk.songTime-e.t<e.life);
    }
    const shape=seam(game.path);
    const timed=!!shape && sdk.state==='playing' && !!game.beat &&
      Math.abs(game.beat.t-sdk.songTime)<=game.level.window;
    renderSheet(timed);
    readout(shape,timed);
  }
  requestAnimationFrame(frame);
}
function command(action) {
  if(sdk.state!=='playing' || sdk.autoPlay || !game.beat)return;
  const time=sdk.useSyntheticClock||sdk.audioCtx?.state!=='running'?
    performance.now()/1000-sdk.fallbackStart:sdk.audioCtx.currentTime-sdk.startCtxTime;
  // Do not assign a late input to a beat that has already closed between frames.
  if(time>=game.beat.t+game.level.window)process(time);
  if(!game.beat || sdk.state!=='playing')return;
  const timed=Math.abs(game.beat.t-time)<=game.level.window;
  if(action==='snap' && !input.snap){input.snap=true;input.timed=timed;}
  if(action==='skill' && !input.attempted){input.attempted=true;input.skill=timed;}
  if(typeof action==='number' && action!==-game.dir)input.dir=action;
}
function play(){
  if(sdk.state==='ready')sdk.start();
  else if(sdk.state==='paused')sdk.resume();
  else if(sdk.state==='playing')command('snap');
  else if(sdk.state!=='loading')sdk.restart();
}
const controls={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,ArrowUp:-32,KeyW:-32,ArrowDown:32,KeyS:32,KeyE:'skill',ShiftLeft:'skill',ShiftRight:'skill'};
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.repeat)return;
  if(e.code in controls)command(controls[e.code]);
  else if(e.code==='Space')play();
  else if(e.code==='Escape'||e.code==='KeyP')togglePause();
  else if(e.code==='KeyR' && sdk.state!=='loading')sdk.restart();
  else return;
  e.preventDefault();
});
$('pause').onclick=togglePause;
$('restart').onclick=()=>sdk.restart();
$('auto').onclick=()=>{sdk.autoPlay=!sdk.autoPlay;reflectAuto()};
$('again').onclick=play;
$('home').onclick=()=>{
  sdk.state='ready';game=null;events=[];input={};layout('ready');
};
$('ba-start-btn').onclick=play;
for(const btn of document.querySelectorAll('[data-tier]'))btn.onclick=()=>difficulty(btn.dataset.tier);
for(const btn of document.querySelectorAll('[data-dir]'))btn.onpointerdown=()=>command(+btn.dataset.dir);
$('snap').onpointerdown=()=>command('snap');
$('skill').onpointerdown=()=>command('skill');
let drag;
$('drawing').onpointerdown=e=>{
  if(sdk.state!=='playing')return;
  if(e.button===2 || e.shiftKey){command('skill');return;}
  drag={x:e.clientX,y:e.clientY};e.target.setPointerCapture(e.pointerId);
};
$('drawing').onpointerup=e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  command(Math.hypot(dx,dy)<13?'snap':Math.abs(dx)>Math.abs(dy)?Math.sign(dx):32*Math.sign(dy));
  drag=null;
};
$('drawing').onpointercancel=()=>{drag=null};
$('drawing').oncontextmenu=e=>e.preventDefault();
window.addEventListener('resize',()=>{fitSheet();lastCover=-1});
document.addEventListener('visibilitychange',()=>{if(document.hidden && sdk.state==='playing')sdk.pause()});
difficulty(sdk.difficulty);reflectAuto();layout('ready');fitSheet();cover(0,sdk.noText);
await sdk.init();
const api=window.__BA_GAME__, state=api.getState;
api.setAutoPlay=v=>{sdk.autoPlay=!!v;reflectAuto()};
api.getState=()=>({...state(),difficulty:sdk.difficulty,phase:game?.phase||1,beat:game?.index||0,
  charge:game?.charge||0,overclock:game?.freeze||0,peakMultiplier:sdk.peakMultiplier,
  largestSeal:game?.largest||0,cleared:game?.erased||0,overclocks:game?.casts||0});
$('ba-start-btn').disabled=false;
requestAnimationFrame(frame);
