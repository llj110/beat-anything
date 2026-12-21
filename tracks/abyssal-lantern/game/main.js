import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Tide, clamp, dist, point, range } from './tide.js';
import { Glass } from './glass.js';

const $=id=>document.getElementById(id);
const load=async path=>{
  const res=await fetch(path);
  if(!res.ok)throw new Error(path+' · '+res.status);
  return res.json();
};
const [manifest,analysis,blueprint]=await Promise.all([
  load('../manifest.json'),load('../analysis.json'),load('../design/blueprint.json').catch(()=>null)
]);
const sdk=new BeatSDK({audioUrl:'../audio.mp3',analysis,manifest});
const glass=new Glass($('water'));
const game=new Tide(sdk);
const apiKeys=new Set(),tiers=[...document.querySelectorAll('[data-tier]')];
const number=n=>Math.round(n).toLocaleString('en-US');
let menu=true,assisted=false,muted=false,last=performance.now(),ended=false,help=false;
let activeTouch=null;
document.title=blueprint?.title||manifest.title;
// Keep the lettering independently suppressible, including dynamic results.
for(const el of document.querySelectorAll('a,button,h1,h2,p,span,b,small,kbd,strong,#sub,#rank,#record'))
  el.classList.add('ba-text-hud');

function difficulty(id){
  sdk.setDifficulty(id);
  for(const b of tiers)b.setAttribute('aria-pressed',String(b.dataset.tier===sdk.difficulty));
  const best=sdk.getBestRecord();
  $('pb').textContent=best?number(best.score):'—';
}
function auto(v){
  sdk.autoPlay=!!v;
  if(!menu&&sdk.autoPlay)assisted=true;
  $('auto').setAttribute('aria-pressed',String(sdk.autoPlay));
  clearControls();
}
function clearControls(){
  apiKeys.clear();activeTouch=null;
  game.input={x:0,y:0,pointer:null};
}
function panel(which){
  help=which==='guide';
  $('veil').hidden=!which;
  $('guide').hidden=!help;
  $('report').hidden=which!=='report';
}
function screen(home=false){
  menu=home;
  document.body.classList.toggle('menu',home);
  panel(null);clearControls();
}
function start(){
  if(sdk.state==='loading'||help)return;
  if(sdk.state==='paused')sdk.resume();
  else if(menu||ended)sdk.restart();
}
function pause(){
  if(sdk.state==='playing')sdk.pause();
  else if(sdk.state==='paused')sdk.resume();
}
function report(paused){
  panel('report');
  $('heading').textContent=paused?'Dive paused':sdk.health?'Reef illuminated':'Lantern extinguished';
  $('again').textContent=paused?'Resume':'Dive again';
  const grade=sdk.computeGrade();
  const record=paused||assisted?{best:sdk.getBestRecord()}:sdk.saveRunRecord({
    grade,largestHarvest:game.high,centerPasses:game.precise,blooms:game.blooms,grazes:game.grazes
  });
  $('rank').textContent=paused?'':grade;
  $('note').textContent=paused?'Swim through the opening petals. Pulse on the beat before a gold lotus.':
    assisted?'Practice dive · Personal Best unchanged':record.isNewBest?'New Personal Best':sdk.difficulty.toUpperCase();
  const pairs=[['Score',number(sdk.score)],['Personal Best',record.best?number(record.best.score):'—'],
    ['Peak multiplier','×'+sdk.peakMultiplier],['Max combo',sdk.maxCombo]];
  if(!paused)pairs.push(['Precise crossings',game.precise],['Reef Blooms',game.blooms],['Largest pearl harvest',game.high]);
  $('stats').replaceChildren(...pairs.map(([label,value])=>{
    const line=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.className=dd.className='ba-text-hud';
    dt.textContent=label;dd.textContent=value;line.append(dt,dd);return line;
  }));
  $('again').focus({preventScroll:true});
}
function finish(){
  ended=true;
  if(sdk.health<=0){sdk.pause();sdk.state='failed'}
  clearControls();report(false);
}
function reset(t){
  game.reset(t);
  assisted=sdk.autoPlay||t>0;ended=false;
}
sdk.on('start',t=>{
  if(menu||ended||t===0)reset(t);
  screen();
}).on('seek',t=>{
  clearControls();reset(t);assisted=true;hud();
}).on('pause',()=>{
  if(!ended){clearControls();report(true)}
}).on('resume',()=>screen());
$('home').onclick=()=>{
  if(sdk.state==='playing')sdk.pause();
  sdk.state='ready';sdk.songTime=0;ended=false;
  screen(true);difficulty(sdk.difficulty);
};
$('again').onclick=start;
$('ba-start-btn').onclick=start;
$('pause').onclick=pause;
$('restart').onclick=()=>sdk.restart();
$('auto').onclick=()=>auto(!sdk.autoPlay);
$('help').onclick=()=>{panel('guide');$('understood').focus()};
$('understood').onclick=()=>panel(null);
$('veil').onclick=e=>{if(help&&e.target===$('veil'))panel(null)};
for(const b of tiers)b.onclick=()=>difficulty(b.dataset.tier);
$('sound').onclick=()=>{
  muted=!muted;
  if(sdk.audioCtx){
    if(muted)sdk.analyser.disconnect();
    else sdk.analyser.connect(sdk.audioCtx.destination);
    sdk.fx.ctx=muted?null:sdk.audioCtx;
  }
  $('sound').querySelector('use').setAttribute('href',muted?'#mute':'#volume');
  $('sound').title=muted?'Unmute':'Mute';
  $('sound').setAttribute('aria-label',$('sound').title);
};
const manual=()=>!sdk.autoPlay&&sdk.state==='playing';
function act(skill){
  if(manual())game[skill]();
}
for(const skill of ['sonar','bloom']){
  $(skill).onpointerdown=e=>{e.preventDefault();act(skill)};
  $(skill).onclick=e=>{if(!e.detail)act(skill)};
}
function steerKeys(){
  const held=(a,b)=>Number(apiKeys.has(a)||apiKeys.has(b));
  const x=held('ArrowRight','KeyD')-held('ArrowLeft','KeyA');
  const y=held('ArrowDown','KeyS')-held('ArrowUp','KeyW');
  game.input.x=glass.portrait?y:x;game.input.y=glass.portrait?-x:y;
}
const moves=/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/;
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const code=e.code;
  if(moves.test(code)||code==='Space')e.preventDefault();
  if(e.repeat)return;
  if(help){if(code==='Escape'||code==='Space')panel(null);return}
  if(code==='Escape'||code==='KeyP')pause();
  else if(code==='KeyR'&&sdk.state!=='loading')sdk.restart();
  else if(code==='Space')sdk.state==='playing'?act('sonar'):start();
  else if(code==='KeyE'||code.startsWith('Shift'))act('bloom');
  else if(moves.test(code)&&manual()){
    apiKeys.add(code);game.input.pointer=null;steerKeys();
  }
});
window.addEventListener('keyup',e=>{apiKeys.delete(e.code);steerKeys()});
window.addEventListener('blur',clearControls);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sdk.state==='playing')sdk.pause()});
const water=$('water');
const ctx=water.getContext('2d');
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
const beatLight=()=>Math.pow(.5+.5*Math.cos(game.b*2*Math.PI),4);
const harvestable=(j,p)=>game.scales===4&&!game.blooming&&j.away<=game.b&&
  p.dead<=game.b&&dist(p,game.fish)<=range;
const canPulse=g=>game.b>=game.sonarReady&&dist(g,game.fish)<=range&&
  Math.abs(game.time(g.i-1)-game.t)<=game.window;

// Bake once from the painting. The brass, blue panes and reflected floor
// pick up different amounts of amber, preserving the dark lead between them.
const panes=document.createElement('canvas'),light=document.createElement('canvas');
const lamp=light.getContext('2d');
const windowArt=new Image();
windowArt.onload=()=>{
  const w=panes.width=windowArt.naturalWidth,h=panes.height=windowArt.naturalHeight;
  const paint=panes.getContext('2d');
  paint.drawImage(windowArt,0,0);
  const pixels=paint.getImageData(0,0,w,h),d=pixels.data;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    const dx=x/w-.5,v=y/h;
    const radius=Math.sqrt((dx/.249)**2+((v-.432)/.431)**2);
    const rose=smooth((1.02-radius)*30),lower=smooth((v-.38)*3.1);
    const floor=smooth((v-.84)*36)*smooth((.33-Math.abs(dx))*5)*smooth((1-v)*12);
    const r=d[i],g=d[i+1],b=d[i+2];
    const brass=smooth((r-b*.38)/65),blue=smooth((b-g+12)/62);
    const glassLight=clamp((g+.42*b-83)/112);
    const heat=clamp(brass+blue*.65+lower*1.25+floor);
    d[i]=19+236*heat;
    d[i+1]=135-65*heat+64*glassLight+73*brass;
    d[i+2]=195-178*heat+60*brass;
    const transmission=glassLight*(.46+.89*lower+.33*blue);
    d[i+3]=255*clamp(rose*(brass*.91+transmission)+floor*(brass*.75+glassLight*.72))*
      (.28+.72*smooth(v*6));
  }
  paint.putImageData(pixels,0,0);
};
windowArt.src='nave.png';
const downbeat=game.beat(game.drop.t);
const bridge=game.beat(analysis.sections.find(s=>s.label==='bridge')?.start??sdk.duration);
function world(c){
  const {w,h,sx,sy,portrait}=glass;
  const shake=5*Math.sin(game.t*99)*clamp(1-(game.t-game.hit)/.38);
  c.translate(w/2+shake,h/2);
  if(portrait)c.rotate(Math.PI/2);
  c.scale(sx,sy);c.translate(-600,-360);
}
function illuminate(){
  const age=game.b-downbeat,fade=1-smooth((game.b-bridge)/2);
  if(age<0||!fade||!windowArt.naturalWidth)return;
  const {w,h}=glass,W=Math.max(w,h*1.33),H=Math.max(h,w/2.1);
  const scale=Math.min(1,panes.width/W);
  const width=Math.ceil(w*scale),height=Math.ceil(h*scale);
  if(light.width!==width||light.height!==height){light.width=width;light.height=height}
  lamp.clearRect(0,0,width,height);
  lamp.save();
  lamp.scale(width/w,height/h);
  lamp.drawImage(panes,(w-W)/2,(h-H)/2,W,H);
  // The wave travels in window space, even when portrait controls rotate.
  const front=(h-H)/2+H*(.62-age*.49);
  const rising=age<2,hold=.76;
  if(rising){
    const wash=lamp.createLinearGradient(0,front,0,front+H*.35);
    wash.addColorStop(0,'#0000');wash.addColorStop(.48,'#000');wash.addColorStop(1,'rgba(0,0,0,'+hold+')');
    lamp.globalCompositeOperation='destination-in';
    lamp.fillStyle=wash;lamp.fillRect(0,0,w,h);
  }
  // Feather out the light over moving silhouettes, especially live stingers.
  lamp.globalCompositeOperation='destination-out';
  world(lamp);
  function shade(p,r){
    const g=lamp.createRadialGradient(p.x,p.y,r*.5,p.x,p.y,r);
    g.addColorStop(0,'#000');g.addColorStop(1,'#0000');
    lamp.fillStyle=g;lamp.fillRect(p.x-r,p.y-r,r*2,r*2);
  }
  shade(game.fish,96);
  shade(point(game.fish,game.fish.a,-78),78);
  for(const j of game.jellies){
    shade(j,76);
    for(const p of j.tips)if(p.dead<=game.b)shade(p,38);
  }
  const gate=game.gate;
  if(gate&&game.b>=gate.show)for(const p of gate.options)shade(p,125);
  for(const h of game.blades)if(h.i-game.b<=2&&h.i-game.b>=-.44){
    shade(h,88);shade(point(h,h.a,h.len*.7),75);
  }
  for(const v of game.drains)if(v.i-game.b<=3&&v.i-game.b>=-.52)shade(v,106);
  lamp.restore();
  ctx.save();
  ctx.globalAlpha=fade*(.86+.07*beatLight())*(rising?1:hold);
  ctx.drawImage(light,0,0,w,h);ctx.restore();
}

const arrow=new Path2D('M-13 -10Q-6 -8 3 0Q-6 8 -13 10L-7 0Z');
const sill=new Path2D('M0 -26Q9 -15 5 0Q9 15 0 26Q-9 15 -5 0Q-9 -15 0 -26Z');
const diamond=new Path2D('M0 -12L8 0L0 12L-8 0Z');
const glint=new Path2D('M0 -6Q.6 -.6 4 0Q.6 .6 0 6Q-.6 .6 -4 0Q-.6 -.6 0 -6Z');
function jewel(path,fill,edge,width=1){
  ctx.fillStyle=fill;ctx.fill(path);
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke(path)}
}
function halo(radius,color){
  const g=ctx.createRadialGradient(0,0,0,0,0,radius);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  ctx.fillStyle=g;ctx.fillRect(-radius,-radius,radius*2,radius*2);
}
function sonarCue(g){
  const left=g.i-1-game.b,ready=canPulse(g);
  if(left>1.5||left<0&&!ready)return;
  ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.angle);
  ctx.globalAlpha=ready?1:.74*smooth((1.5-left)*2);
  ctx.lineWidth=ready?4:2;
  ctx.strokeStyle=ready?'#fffbd6':'#ffe698';
  const x=36+clamp(left/1.5)*42;
  ctx.beginPath();
  for(const side of [-1,1]){
    ctx.moveTo(side*x,-21);
    ctx.quadraticCurveTo(side*(x+21),0,side*x,21);
  }
  ctx.stroke();ctx.restore();
}
function threshold(g,p){
  const tint=g.gold?'#ffbd43':g.sign===1?'#63cfff':'#42ffc2';
  const open=smooth((.48-g.i+game.b)*2.8),span=62+15*open;
  const clear=smooth((dist(game.fish,p)-20)/32);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(g.angle);
  ctx.globalAlpha=clear;
  // One luminous sill. Only the central 50 units earn a scale.
  ctx.beginPath();ctx.moveTo(0,-span);ctx.lineTo(0,span);
  ctx.strokeStyle='#032b32';ctx.lineWidth=6;ctx.stroke();
  ctx.strokeStyle=tint;ctx.lineWidth=3;ctx.stroke();
  ctx.save();ctx.scale(1+open*.4,1);
  halo(42,tint+'a0');jewel(sill,tint,'#063434',1.6);
  ctx.scale(.44,1);jewel(sill,'#fffbd5');ctx.restore();
  // Follow the existing pollen cadence, so all the barbs flow through
  // the same gap. The outer curl remains clear to indicate the exit turn.
  for(let i=0;i<3;i++){
    const x=-98+(game.b+i)*43%129;
    const d=dist(point(p,g.angle,x),game.fish);
    ctx.save();ctx.translate(x,0);
    ctx.globalAlpha=clear*smooth((d-28)/22)*smooth((x+98)/20)*smooth((31-x)/14);
    jewel(arrow,'#fff7c0','#073039',3);
    jewel(arrow,'#fff7c0',tint,1);
    ctx.restore();
  }
  ctx.restore();
}
function cores(){
  if(game.scales!==4||game.b>147.2)return;
  game.jellies.forEach((j,k)=>{
    ctx.save();ctx.translate(j.x,j.y);ctx.rotate(.05*Math.sin(game.t*3+k));
    for(const p of j.tips){
      if(!harvestable(j,p))continue;
      ctx.save();ctx.translate(p.x-j.x,p.y-j.y);
      halo(21,'#ffac32c0');jewel(diamond,'#ff1948','#61102c',1.6);
      ctx.beginPath();ctx.arc(0,0,4.2+.6*beatLight(),0,Math.PI*2);
      ctx.fillStyle='#ffbd16';ctx.fill();ctx.strokeStyle='#fff2ad';ctx.lineWidth=1;ctx.stroke();
      jewel(glint,'#fffef0');ctx.restore();
    }
    ctx.restore();
  });
}
// Sample the real two-beat wake by musical time, independent of frame rate.
function pearlPoint(e,u){
  const a=game.wake;
  if(!a.length)return e;
  const b=a[0].b+(game.b-a[0].b)*smooth((u-.26)/.74);
  let lo=0,hi=a.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(a[mid].b<b)lo=mid;else hi=mid;
  }
  const p=a[lo],q=a[hi],f=clamp((b-p.b)/(q.b-p.b||1));
  const join=smooth(u/.48);
  return {x:e.x+(p.x+(q.x-p.x)*f-e.x)*join,y:e.y+(p.y+(q.y-p.y)*f-e.y)*join};
}
function returnPearl(e){
  // Tide staggers arrivals. Give later pearls a short suspension at the tip.
  const flight=Math.min(.56,e.life);
  const u=clamp(1-(e.life-(game.t-e.t))/flight),p=pearlPoint(e,u);
  ctx.save();ctx.beginPath();
  for(let i=6;i>=0;i--){
    const pt=pearlPoint(e,Math.max(0,u-i*.017));
    ctx.lineTo(pt.x,pt.y);
  }
  ctx.strokeStyle='#ffa52c88';ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle='#fff2a8';ctx.lineWidth=1.6;ctx.stroke();
  ctx.translate(p.x,p.y);
  halo(24,'#ffbc24ec');
  const r=6.5*(1-smooth((u-.85)/.15));
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
  ctx.fillStyle='#fff9d7';ctx.fill();ctx.strokeStyle='#dc8619';ctx.lineWidth=2;ctx.stroke();
  ctx.scale(1.6,1.6);jewel(glint,'white');ctx.restore();
}
const scene=Object.create(game);
function drawScene(audio,now){
  if(menu){glass.draw(game,true,audio,now);return}
  // Swap only the pearl animation, leaving Tide's scoring and timers untouched.
  const pearls=game.effects.filter(e=>e.type==='pearl');
  scene.effects=pearls.length?game.effects.filter(e=>e.type!=='pearl'):game.effects;
  glass.draw(scene,false,audio,now);
  ctx.save();illuminate();world(ctx);
  const g=game.gate;
  if(g&&game.b>=g.show){
    if(g.open)for(const p of g.options)threshold(g,p);
    else if(g.gold)sonarCue(g);
  }
  cores();
  for(const e of pearls)returnPearl(e);
  ctx.restore();
}
function guide(e){
  if(manual()&&(e.pointerType==='mouse'||activeTouch===e.pointerId))
    game.input.pointer=glass.coords(e.clientX,e.clientY);
}
water.onpointermove=guide;
water.onpointerdown=e=>{
  if(!manual())return;
  if(e.pointerType==='mouse'){if(e.button===0)act('sonar');else if(e.button===2)act('bloom')}
  else if(activeTouch===null){
    activeTouch=e.pointerId;water.setPointerCapture(e.pointerId);guide(e);
  }else act('sonar');
};
water.onpointerup=water.onpointercancel=e=>{
  if(activeTouch===e.pointerId){activeTouch=null;game.input.pointer=null}
};
water.oncontextmenu=e=>e.preventDefault();

function set(id,s){if($(id).textContent!==s)$(id).textContent=s}
function hud(){
  const b=game.b,g=game.gate;
  set('score',String(sdk.score).padStart(6,'0'));
  set('chain','×'+game.risk+'  ·  '+sdk.combo+' combo');
  $('bloom').classList.toggle('dim',game.scales<4&&!game.blooming);
  $('bloom').classList.toggle('ready',game.blooming||game.scales===4);
  $('bloom').classList.toggle('harvest',game.scales===4&&game.b<=147.2&&
    game.jellies.some(j=>j.tips.some(p=>harvestable(j,p))));
  $('sonar').classList.toggle('dim',b<game.sonarReady);
  $('sonar').classList.toggle('ready',!!g?.gold&&!g.open&&canPulse(g));
  let hint='';
  if(g?.gold&&!g.open&&b>=g.show){
    const remaining=game.time(g.i-1)-game.t;
    if(remaining < -game.window)hint='Bud closed';
    else if(remaining<=game.window)hint=canPulse(g)?'Sonar · now':b<game.sonarReady?'Sonar recharging':'Swim closer';
    else hint=remaining>.65?'Gold lotus · get ready':'Gold lotus · pulse on the next beat';
  }
  else if(game.hintUntil>b)hint=game.titleHint;
  else if(b<5)hint=matchMedia('(pointer:coarse)').matches?'Drag between the flowers':'Swim between the flowers · mouse or WASD';
  else if(b<9)hint='Follow the pollen through the arch';
  else if(b>=33&&b<36)hint='Ruby stingers follow your wake';
  else if(b>=70&&b<73)hint='Swim wide of the vortex';
  else if(b>=128&&b<131)hint='Grand Lotus · choose either arch';
  set('hint',hint);
}
function frame(now){
  const dt=Math.max(0,(now-last)/1000);last=now;
  const audio=sdk.tick(dt);
  if(!menu&&!ended&&(sdk.state==='playing'||sdk.state==='finished')){
    if(sdk.autoPlay)assisted=true;
    game.advance(sdk.songTime);
    hud();
    if(!sdk.health||sdk.state==='finished')finish();
  }
  drawScene(audio,now/1000);
  requestAnimationFrame(frame);
}
difficulty(sdk.difficulty);auto(sdk.autoPlay);
requestAnimationFrame(frame);
await sdk.init();
const contract=window.__BA_GAME__,base=contract.getState;
contract.setAutoPlay=auto;
contract.getState=()=>({...base(),difficulty:sdk.difficulty,phase:game.tier,scales:game.scales,
  riskMultiplier:sdk.riskMultiplier,peakMultiplier:sdk.peakMultiplier,precise:game.precise,
  sonar:game.pulses,blooms:game.blooms,pearls:game.harvest,restored:game.mosaic.length});
$('ba-start-btn').disabled=false;
