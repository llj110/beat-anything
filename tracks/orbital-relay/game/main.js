import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Flight, angleOf, beatAt, clamp, gap, point, rad, radii } from './orbit.js';
import { Draft } from './draft.js';

const $=selector=>document.querySelector(selector);
const all=selector=>[...document.querySelectorAll(selector)];
const read=async url=>{
  const res=await fetch(url);
  if(!res.ok)throw new Error(url+' HTTP '+res.status);
  return res.json();
};
const [analysis,manifest,blueprint]=await Promise.all([
  read('../analysis.json'),read('../manifest.json'),read('../design/blueprint.json')
]);
const sdk=new BeatSDK({audioUrl:'../audio.mp3',analysis,manifest});
const navy='#081d32', ivory='#fff5dc', white='#f8fcff', vermilion='#ff513d';
const dropBeat=beatAt(analysis.beats,analysis.drops[0].t);
const phaseTwo=beatAt(analysis.beats,analysis.meta.duration*.22);
const turn=Math.PI*2;

// One engraved scale, rotated as a unit. The three weights are batched so
// the moving dial costs three strokes regardless of the number of divisions.
const graduations=[new Path2D(),new Path2D(),new Path2D()];
for(let i=0;i<360;i++){
  const level=i%15===0?2:i%5===0?1:0;
  const ticks=graduations[level];
  ticks.moveTo(...point(i,281));
  ticks.lineTo(...point(i,[287,291,296][level]));
}
function rule(g,path,color,width){
  g.lineWidth=width;g.strokeStyle=color;g.stroke(path);
}
function scaleBand(g,b){
  const t=clamp((b-phaseTwo+.65)/.65);
  if(!t)return;
  g.save();
  g.globalAlpha=t*t*(3-2*t);
  // Mask the stationary subdivisions to avoid moiré against the moving ones.
  const circle=(r,c,w,dash=[])=>{
    g.beginPath();g.arc(0,0,r,0,turn);g.setLineDash(dash);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  circle(290,navy,26);
  g.rotate(-(b-dropBeat)*3.75*rad);
  circle(279,'#b4cfdf',1.3);
  circle(295,ivory,4,[295*14*rad,295*16*rad]);
  circle(297,ivory,1);
  rule(g,graduations[0],'#e3e8df',1.15);
  rule(g,graduations[1],ivory,2);
  rule(g,graduations[2],ivory,3);
  // The index points seat on the first downbeat, then keep turning in time.
  const kick=Math.max(0,1-Math.abs(b-dropBeat))**3;
  for(let i=0;i<12;i++){
    g.rotate(30*rad);
    const outer=307+kick*6;
    g.beginPath();g.arc(0,0,outer,-11*rad,11*rad);
    for(const a of [-11,11]){
      g.moveTo(...point(a,outer-3));g.lineTo(...point(a,outer+3));
    }
    g.lineWidth=1;g.strokeStyle='#bcd5e1';g.stroke();
    g.fillStyle=i%3?ivory:'#f4c152';
    g.beginPath();g.moveTo(300,-5);g.lineTo(outer+5,0);g.lineTo(300,5);g.fill();
    g.fillStyle=navy;g.fillRect(300,-.65,7,1.3);
  }
  g.restore();
}

function laser(g,e,b){
  const r=gap(e,b), lead=e.at-b, live=clamp((.85-lead)/.4);
  g.save();
  g.rotate(angleOf(e,b)*rad);
  // Trace two thirds of a beat ahead of the ruler. The opening can
  // change radius in the storm, so sample the same curve as collision tests.
  const danger=new Path2D(),safe=new Path2D();
  const sweep=[];
  for(let i=0;i<=16;i++){
    const dt=i/24, a=-dt*e.travel, center=gap(e,b+dt);
    sweep.push({a,center});
    safe.lineTo(...point(a,center));
  }
  for(const lane of radii){
    danger.moveTo(lane,0);
    for(const {a,center} of sweep){
      if(Math.abs(lane-center)<=20)danger.moveTo(...point(a,lane));
      else danger.lineTo(...point(a,lane));
    }
  }
  rule(g,safe,navy,5);
  rule(g,danger,navy,4);
  g.setLineDash([6,4]);
  rule(g,danger,vermilion,2.5);
  rule(g,safe,white,2.5);
  g.setLineDash([]);

  // The 24-unit beam and ±20-unit opening match Flight.contactAt.
  for(const [lo,hi] of [[radii[0]-20,r-20],[r+20,radii[2]+20]]){
    if(hi<=lo)continue;
    g.save();
    g.fillStyle=navy;g.fillRect(lo,-13,hi-lo,26);
    g.beginPath();g.rect(lo,-12,hi-lo,24);g.clip();
    g.fillStyle='#802732';g.fill();
    g.globalAlpha=live;g.fillStyle='#ac3026';g.fill();g.globalAlpha=1;
    g.beginPath();
    for(let x=lo-24;x<hi;x+=12){
      g.moveTo(x,-12);g.lineTo(x+24,12);
      g.moveTo(x,12);g.lineTo(x+24,-12);
    }
    g.strokeStyle=vermilion;g.lineWidth=1.6;g.stroke();
    g.fillStyle=vermilion;
    for(const y of [-12,9])g.fillRect(lo,y,hi-lo,3);
    g.fillRect(lo,-2.5,hi-lo,5);
    g.fillStyle='#ffd6ae';g.fillRect(lo,-.6-live*.6,hi-lo,1.2+live*1.2);
    g.restore();
  }
  // Opposed white jaws face into the safe orbit, even at either extreme.
  g.translate(r,0);
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    if(r+side*21>278||r+side*21<140){
      g.fillStyle=navy;g.fillRect(10,-21,16,42);
    }
    g.beginPath();g.moveTo(13,-17);g.lineTo(21,-17);g.lineTo(21,17);g.lineTo(13,17);
    g.strokeStyle=navy;g.lineWidth=7;g.stroke();
    g.strokeStyle=white;g.lineWidth=3.5;g.stroke();
    g.restore();
  }
  const shift=radii[e.lane]-r;
  if(Math.abs(shift)>1){
    g.scale(Math.sign(shift),1);
    g.globalAlpha=clamp(Math.abs(shift)/10);
    g.beginPath();g.moveTo(-4,-7);g.lineTo(4,0);g.lineTo(-4,7);
    g.strokeStyle=navy;g.lineWidth=6;g.stroke();
    g.strokeStyle=white;g.lineWidth=2.8;g.stroke();
  }
  g.restore();
}

function probe(g,flight,pulse){
  g.translate(...flight.nib);g.rotate(flight.angle*rad);
  const k=1+.065*pulse;
  g.scale(k,k);
  // Knock out the orbit, trajectory ticks and old nib under the silhouette.
  g.fillStyle=navy;
  g.beginPath();g.ellipse(0,0,20,13,0,0,turn);g.fill();
  g.fillRect(-4,-23,8,52);
  g.beginPath();g.moveTo(-15,-17);g.lineTo(0,-10);g.lineTo(15,-17);
  g.lineTo(0,23);g.closePath();
  g.strokeStyle=navy;g.lineJoin='round';g.lineWidth=7;g.stroke();
  g.fillStyle=flight.b<flight.immunity?'#ff7864':white;g.fill();
  g.beginPath();g.moveTo(-4,-6);g.lineTo(0,-4);g.lineTo(4,-6);g.lineTo(0,7);
  g.fillStyle=flight.pin?'#ba7316':navy;g.fill();
}

class FlightDraft extends Draft {
  resize(){
    super.resize();
    this.base=this.plates[0];
    const layer=document.createElement('canvas');
    layer.width=layer.height=this.base.width;
    this.layer=layer.getContext('2d');
    this.layerBeat=null;
  }
  paint(flight,time){
    const {sdk,layer,ctx}=this;
    if(!flight||sdk.state==='ready'||sdk.state==='loading')return super.paint(flight,time);
    const playing=sdk.state==='playing';
    // Composite behind the hardware, relays and blackout ink. Keep the
    // simulation's event list intact, including during a moving-gap sweep.
    const {b,active}=flight;
    const hasLaser=active.some(e=>e.kind==='spoke'&&!e.done);
    if(b<=phaseTwo-.65&&!hasLaser){
      this.plates[0]=this.base;
      this.layerBeat=null;
    }else if(this.layerBeat!==b||this.layerFlight!==flight){
      const d=layer.canvas.width/720;
      layer.setTransform(1,0,0,1,0,0);
      layer.globalCompositeOperation='copy';
      layer.drawImage(this.base,0,0);
      layer.globalCompositeOperation='source-over';
      layer.setTransform(d,0,0,d,360*d,360*d);
      scaleBand(layer,b);
      for(const e of active)if(e.kind==='spoke'&&!e.done)laser(layer,e,b);
      this.plates[0]=layer.canvas;
      this.layerBeat=b;
      this.layerFlight=flight;
    }
    const view=hasLaser?Object.create(flight):flight;
    if(hasLaser)view.active=active.filter(e=>e.kind!=='spoke');
    super.paint(view,time);
    if(sdk.state==='failed'||(playing&&this.time!==time))return;
    // Follow Draft's sheet layout on pause and its impact transform in flight.
    const {W,H}=this,shake=clamp(1-(time-this.burst.hit)/.23);
    const portrait=W<=H;
    const cx=W*(!playing&&!portrait?.717:.5),cy=H*(!playing&&portrait?.274:.505);
    const scale=playing?Math.min(W/710,H/(portrait?924:790)):
      portrait?Math.min(W/750,H/1640):Math.min(W/1330,H/769);
    const k=scale*(1+sdk.dropPulse*.012);
    ctx.save();
    ctx.translate(cx+shake*5*Math.sin(time*150),cy+shake*4*Math.cos(time*161));
    ctx.scale(k,k);
    probe(ctx,flight,sdk.beatPulse);
    ctx.restore();
  }
}
const paper=new FlightDraft($('#chart'),sdk);
const tiers=all('[data-level]');
const controls=all('[data-act]');
const keycaps=Object.fromEntries(controls.map(button=>[button.dataset.act,button.querySelector('kbd')]));
const start=$('#ba-start-btn');
const manual=$('#manual');
const comma=n=>Math.round(n).toLocaleString('en-US');
const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
let f,best=0,noticeUntil=0,finished=false,starting=false;
const pending=new Set();
let inputTime=0;
// Give the no-text switch direct control over every label, including keycaps.
for(const el of all('.ba-text-hud :is(a,button,div,p,h1,h2,h3,em,span,kbd,b,strong,small)'))el.classList.add('ba-text-hud');
$('.sub').textContent=blueprint.tagline;
function choose(level){
  sdk.setDifficulty(level);
  for(const button of tiers)button.setAttribute('aria-pressed',button.dataset.level===sdk.difficulty);
  best=sdk.getBestRecord()?.score||0;
  $('#best').textContent='PERSONAL BEST   '+(best?comma(best):'—');
  $('#pb').textContent='Best  '+(best?comma(best):'—');
}
function auto(on){
  sdk.autoPlay=!!on;
  if(on&&f&&['playing','paused'].includes(sdk.state))f.assisted=true;
  $('#auto').setAttribute('aria-pressed',sdk.autoPlay);
  pending.clear();
}
function notice(text,duration=.72){
  $('#notice').textContent=text;noticeUntil=sdk.songTime+duration;
}
function signal(type,xy,hazard){
  paper.flash(type,xy,f);
  // Seat the key only when Flight accepts the action, including touch input.
  const action=type==='pin'||type==='link'?'fire':type;
  if(!sdk.autoPlay&&keycaps[action]){
    const accent=action==='emp'?'#4ae3ff':'#f4c152';
    keycaps[action].animate([
      {backgroundColor:accent,color:navy,borderColor:accent,transform:'translateY(2px)'},
      {backgroundColor:'transparent',transform:'translateY(0)'}
    ],{duration:160,easing:'ease-out'});
  }
  const fx=sdk.fx;
  switch(type){
    case 'in':case 'out':
      fx.playWhoosh(.05,.09);fx.playDrum(type==='in'?135:95,.045);break;
    case 'pin':case 'link':
      if(f.b>=f.immunity){
        fx.playChip(1175,.028,'triangle',.035);fx.playChime(1,.055);
        if(type==='link'){
          fx.playChime(3,.065);
          const run=f;
          setTimeout(()=>{if(run===f&&sdk.state==='playing'&&f.b>=f.immunity)fx.playChime(6,.035)},55);
        }
      }
      notice(type==='link'?'Twin linked':'Relay pinned');break;
    case 'cut':fx.playSlash(.06);notice('Tether cut');break;
    case 'emp':fx.playDrum(72,.10);fx.playWhoosh(.09,.22);notice('EMP released');break;
    case 'hit':fx.playDamage(.09);notice(({mine:'Mine',spoke:'Spoke',flare:'Flare'})[hazard]+'  −20',.95);break;
    case 'dry':fx.playDrum(180,.025);notice('Reel jammed');break;
    case 'off':notice('Shift on beat',.42);break;
  }
}
function stats(rows){
  const target=$('#stats');target.textContent='';
  for(const [label,value] of rows){
    const row=document.createElement('div'),data=document.createElement('strong');
    row.className=data.className='ba-text-hud';row.textContent=label;
    data.textContent=value;row.append(data);target.append(row);
  }
}
function show(){
  const s=sdk.state,ready=s==='ready',play=s==='playing',pause=s==='paused';
  document.body.dataset.state=s;
  $('#opening').hidden=!ready;$('footer').hidden=!ready;
  $('#flight').hidden=!play;$('#report').hidden=ready||play;
  $('#pause').disabled=!play&&!pause;
  $('#pauseIcon').setAttribute('d',pause?'M7 4L19 12 7 20Z':'M8 5v14M16 5v14');
  $('#pause').title=pause?'Resume (P)':'Pause (P)';
  if(pause){
    $('#heading').textContent='Flight paused';$('#grade').textContent='';
    $('#status').textContent=sdk.difficulty+'  /  '+clock(sdk.songTime);
    stats([['Score',comma(sdk.score)],['Move on beat','W / S'],['Pin relay','Space'],['Compass EMP','E']]);
    $('#again').textContent='Resume  ▷';
  }
  pending.clear();
}
function finish(failed){
  if(finished)return;
  finished=true;
  if(failed){sdk.pause();sdk.state='failed'}
  paper.burst.end=paper.time;
  const {locks,cuts,links,bursts,dry}=f.stats;
  const possible=f.chart.events.filter(e=>e.kind==='relay').length;
  const mastery=100*(.55*sdk.getAccuracy()/100+.45*locks/(possible+dry));
  const grade=sdk.computeGrade(mastery,!failed);
  const saved=!f.assisted&&sdk.saveRunRecord({grade,locks,cuts,links,bursts});
  choose(sdk.difficulty);
  $('#heading').textContent=failed?'Signal lost':'Chart complete';
  $('#status').textContent=sdk.difficulty+' / '+(f.assisted?'Practice flight':saved.isNewBest?'New personal best':'Flight record');
  $('#grade').textContent=grade;
  stats([['Score',comma(sdk.score)],['Personal best',best?comma(best):'—'],['Peak multiplier','×'+sdk.peakMultiplier],
    ['Max combo',sdk.maxCombo],['Relay locks',locks+' / '+possible],['Tether cuts / Twin links',cuts+' / '+links],['EMP bursts',bursts]]);
  $('#again').textContent='Fly again ↻';show();
}
function reset(time){
  f=new Flight(sdk,signal);if(time)f.reset(time);
  noticeUntil=0;finished=false;
  sdk.beatPulse=sdk.dropPulse=0;
  paper.particles=[];paper.burst={emp:-5,hit:-5,end:-5};
}
const displays=Object.fromEntries(['score','risk','chapter','clock','notice'].map(id=>[id,$('#'+id)]));
function display(id,value){
  if(displays[id].textContent!==value)displays[id].textContent=value;
}
function hud(){
  const tier=sdk.getIntensityPhase().tier;
  display('score',comma(sdk.score).padStart(6,'0'));
  display('risk','×'+sdk.riskMultiplier+'   /   '+sdk.combo+' combo');
  display('chapter','0'+tier+'   '+['','Opening','Escalation','Overdrive','Storm'][tier]);
  display('clock',clock(sdk.songTime));
  if(sdk.songTime>=noticeUntil)display('notice',f.charge===3?'EMP ready':sdk.songTime<2.2?'Shift to dodge':'');
  $('#emp').classList.toggle('ready',f.charge===3);
}
function pause(){
  if(sdk.state==='playing')sdk.pause();else if(sdk.state==='paused')sdk.resume();
}
async function launch(){
  if(starting||sdk.state==='loading')return;
  starting=true;
  try{if(manual.open)manual.close();await sdk.restart()}finally{starting=false}
}
function queued(action){
  if(sdk.state!=='playing'||sdk.autoPlay)return;
  // Group simultaneous controls but keep their actual audio-clock timestamp,
  // independent of the next frame's rendering latency.
  if(!pending.size){
    inputTime=sdk.useSyntheticClock||sdk.audioCtx?.state!=='running'
      ?performance.now()/1000-sdk.fallbackStart:sdk.audioCtx.currentTime-sdk.startCtxTime;
  }
  pending.add(action);
}
function key(e){
  if(e.metaKey||e.altKey||e.ctrlKey||manual.open)return;
  const code=e.code;
  const action=({KeyW:'out',ArrowUp:'out',KeyS:'in',ArrowDown:'in',Space:'fire',KeyE:'emp'})[code];
  if(!action&&!['KeyP','Escape','KeyR','ArrowRight','ArrowLeft'].includes(code))return;
  e.preventDefault();if(e.repeat)return;
  if(code==='KeyP'||code==='Escape')pause();
  else if(code==='KeyR')launch();
  else if(sdk.state==='ready'&&['ArrowLeft','ArrowRight'].includes(code)){
    const index=tiers.findIndex(t=>t.dataset.level===sdk.difficulty);
    choose(tiers[(index+(code==='ArrowRight'?1:2))%3].dataset.level);
  }else if(code==='Space'&&sdk.state!=='playing'){
    if(sdk.state==='paused')pause();else launch();
  }else if(action)queued(action);
}
let last=performance.now();
function render(now){
  const dt=Math.max(0,Math.min(.12,(now-last)/1000));last=now;
  if(sdk.state==='playing'){
    sdk.tick(dt);
    if(pending.size){
      f.advance(inputTime);
      if(sdk.health>0)f.input(pending,inputTime);
      pending.clear();
    }
    f.advance(sdk.songTime);
    if(!sdk.health||sdk.state==='finished')finish(!sdk.health);
    else hud();
  }
  paper.paint(f,now/1000);
  requestAnimationFrame(render);
}
choose(sdk.difficulty);auto(sdk.autoPlay);
paper.paint(null,0);
await sdk.init();
reset(0);
sdk.on('start',time=>{
  if(time===0||finished)reset(time);
  if(manual.open)manual.close();
  show();hud();
});
sdk.on('pause',show);
sdk.on('seek',time=>{
  pending.clear();reset(time);f.assisted=true;
  if(sdk.state==='playing')hud();
  else if(sdk.state==='paused')show();
});
sdk.on('noText',hidden=>{if(hidden&&manual.open)manual.close()});
sdk.on('beat',beat=>{
  if(beat.beatInBar===0&&f)paper.flash('pass',f.nib,f);
});
sdk.on('drop',()=>notice('Find the gap',1.15));
const api=window.__BA_GAME__;
const baseState=api.getState;
api.getState=()=>({...baseState(),...f.stats,difficulty:sdk.difficulty,riskMultiplier:sdk.riskMultiplier,
  peakMultiplier:sdk.peakMultiplier,charge:f.charge,ring:f.lane+1,phase:sdk.getIntensityPhase().tier,
  pin:!!f.pin,grade:finished?$('#grade').textContent:null,assisted:f.assisted});
api.setAutoPlay=auto;
api.start=(t=0)=>{reset(t);return sdk.start(t)};
api.setDifficulty=level=>{if(sdk.state==='ready')choose(level)};
start.disabled=false;
start.onclick=launch;
$('#auto').onclick=()=>auto(!sdk.autoPlay);
$('#restart').onclick=launch;$('#pause').onclick=pause;
$('#again').onclick=()=>sdk.state==='paused'?pause():launch();
$('#menu').onclick=()=>{sdk.state='ready';sdk.dropPulse=0;choose(sdk.difficulty);show()};
$('#guide').onclick=()=>manual.showModal();$('#close').onclick=()=>manual.close();
for(const button of tiers)button.onclick=()=>choose(button.dataset.level);
for(const button of controls){
  button.onpointerdown=e=>{e.preventDefault();queued(button.dataset.act)};
  button.onclick=e=>{if(!e.detail)queued(button.dataset.act)};
}
$('#chart').onpointerdown=e=>{e.preventDefault();queued(e.button===2?'emp':'fire')};
$('#chart').oncontextmenu=e=>e.preventDefault();
$('#chart').onwheel=e=>{e.preventDefault();queued(e.deltaY>0?'in':'out')};
addEventListener('keydown',key);
addEventListener('resize',()=>paper.resize());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sdk.state==='playing')sdk.pause()});
show();
requestAnimationFrame(render);
