import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Workshop, pads, wrap } from './engine.js';
import { createView, logo } from './art.js';

const $=id=>document.getElementById(id);
const [manifest,analysis,blueprint]=await Promise.all(['../manifest.json','../analysis.json','../design/blueprint.json']
  .map(async url=>{
    const response=await fetch(url);
    if(!response.ok)throw new Error('Cannot load '+url);
    return response.json();
  }));
document.title=blueprint.title;
const sdk=new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest });
const scene=$('scene'),brush=scene.getContext('2d');
const view=createView(scene);

class CopperWorkshop extends Workshop {
  issue(list,beat,stone){
    const leadIn=this.beats[beat].t>=analysis.drops[0].preBuildStart&&beat<this.cues.raid;
    if(leadIn&&list.length===2)list=list.slice(0,1);
    if(beat===this.cues.raid&&!this.orders.length&&this.pos%2===0){
      list=[wrap(this.pos+4),this.pos];
    }
    return super.issue(list,beat,stone);
  }
  spawn(kind,pad,delay,length){
    const windup=kind==='thief'&&this.i===this.cues.raid?2:0;
    return super.spawn(kind,pad,delay,length+windup);
  }
  schedule(beat){
    super.schedule(beat);
    if(beat===this.cues.raid||beat===this.cues.boss){
      this.fx('playDrum',74,.13);this.fx('playWhoosh',.12,.18);
    }
    if(beat===this.cues.raid+2){
      const thief=this.active('thief')[0];
      if(thief&&this.orders[0]?.list[0]===wrap(thief.p+4))this.spawn('shield',wrap(thief.p+4),2,1);
    }
  }
  toss(clean){
    const before=this.sdk.score;
    super.toss(clean);
    if(this.sdk.score>before)this.emit('payout',{points:this.sdk.score-before});
  }
}
const game=new CopperWorkshop(sdk);
const digits=n=>Math.round(n).toString().padStart(6,'0');
let assisted=false,ended=false,loading=true,pending=false,previous=performance.now(),freezeUntil=0,lastHit=-1;
let readout='',message='',mode='';
logo($('logo'));
view.render(game,true,0);

function select(tier){
  sdk.setDifficulty(tier);
  for(const el of document.querySelectorAll('[data-tier]'))el.setAttribute('aria-pressed',String(el.dataset.tier===sdk.difficulty));
  $('best').querySelector('strong').textContent=digits(sdk.getBestRecord()?.score||0);
}
function auto(value){
  sdk.autoPlay=Boolean(value);
  if(sdk.state==='playing'||sdk.state==='paused'){
    assisted||=sdk.autoPlay;
    if(!sdk.autoPlay)game.resetSpill();
  }
  $('auto').setAttribute('aria-pressed',String(sdk.autoPlay));
}
function show(state){
  mode=state;
  const title=state==='title',modal=state==='paused'||state==='end';
  $('title').hidden=!title;
  $('overlay').hidden=!modal;
  for(const id of ['stats','hint','pause','restart','fever'])$(id).hidden=title||state==='end';
  if(state!=='play')$('payout').hidden=true;
  if(title)select(sdk.difficulty);
  if(state==='paused'){
    document.querySelector('h2').textContent='BREW ON HOLD';
    $('detail').innerHTML='<p class="ba-text-hud">Hop one brass pad per beat with WASD, arrows or a tap. Collect a lit ingredient, then press Space or tap the pot on another beat.</p><p class="ba-text-hud">Bank a corner shot for 150, plus 50 for a rescue. At a red cross, wait or hop to steam for a safe 100-point toss. Finishing a recipe adds 100.</p><p class="ba-text-hud">After three clean brews, keep ×4 or press E / tap the flask for eight beats at ×8. Fever ends at ×1.</p>';
    $('continue').textContent='RESUME';
  }
}
function end(){
  if(ended)return;
  ended=true;
  if(game.closed){sdk.pause();sdk.state='failed'}
  const grade=sdk.computeGrade(sdk.getAccuracy(),!game.closed);
  const extra={grade,facets:game.facets.length,rescues:game.rescues,cleanBrews:game.clean,fevers:game.bursts};
  const record=assisted?{best:sdk.getBestRecord()}:sdk.saveRunRecord(extra);
  show('end');
  document.querySelector('h2').textContent=(game.closed?'SHOP CLOSED':game.facets.length===4?'STONE FORGED':'LAST CALL')+' · '+grade;
  const rows=[['Score',digits(sdk.score)],['Personal best',digits(record.best?.score||0)],
    ['Peak multiplier','×'+sdk.peakMultiplier],['Max combo',sdk.maxCombo],['Clean brews',game.clean],
    ['Cork rescues',game.rescues],['Fever bursts',game.bursts],['Stone facets',game.facets.length+' / 4']];
  $('detail').innerHTML=rows.map(([label,n])=>'<div class="ba-text-hud">'+label+'<strong class="ba-text-hud">'+n+'</strong></div>').join('')+
    '<p class="ba-text-hud">'+sdk.difficulty.toUpperCase()+' · '+(assisted?'EXHIBITION RUN':record.isNewBest?'NEW PERSONAL BEST':'TILL RECEIPT')+'</p>';
  $('continue').textContent='BREW AGAIN';
}
function reset(){
  game.reset();ended=false;assisted=sdk.autoPlay;freezeUntil=0;lastHit=-1;
  sdk.dropPulse=sdk.beatPulse=0;
}
// Rebuild the live tickets and hazards on the measured timeline. A seek is always
// an exhibition run. Manual practice doesn't inherit the demonstration score.
function seek(t){
  const ai=sdk.autoPlay, snapshot={};
  const keys=['hits','misses','combo','score','maxCombo','health','peakMultiplier'];
  for(const k of keys)snapshot[k]=sdk[k];
  reset();assisted=true;
  sdk.autoPlay=true;game.silent=true;
  for(const k of keys)sdk[k]=k==='health'?100:k==='peakMultiplier'?1:0;
  for(const b of analysis.beats){
    if(b.t>t)break;
    sdk.songTime=b.t;game.update();
  }
  sdk.songTime=t;game.update();game.silent=false;sdk.autoPlay=ai;
  if(!ai){Object.assign(sdk,snapshot);game.breakChain();game.kicks=game.rescues=game.seals=game.clean=game.bursts=game.shots=game.sides=0}
  game.queued=null;game.resetSpill(t);
}
function begin(){
  if(loading){pending=true;return}
  if(sdk.state==='ready')return sdk.start();
  if(ended)return sdk.restart();
}
function pause(){
  if(sdk.state==='playing')sdk.pause();
  else if(sdk.state==='paused')sdk.resume();
}
function home(){
  sdk.pause();sdk.state='ready';sdk.songTime=0;reset();show('title');
}
function move(dx,dy){
  for(const d of [-1,1]){
    const p=pads[game.pos],q=pads[wrap(game.pos+d)];
    if(Math.sign(q[0]-p[0])===dx&&Math.sign(q[1]-p[1])===dy)return d;
  }
  return 0;
}
function action(input){
  if(sdk.state!=='playing'||sdk.autoPlay)return;
  sdk.tick(0);game.update();game.input(input);
}
const keys={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],
  KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code in keys||e.code==='Space')e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Space'){
    if(mode==='title'||ended)begin();else if(mode==='paused')pause();else action('toss');
  }else if(e.code==='Escape'||e.code==='KeyP')pause();
  else if(e.code==='KeyR'&&!loading)sdk.restart();
  else if(e.code==='KeyE'||e.key==='Shift')action('fever');
  else if(e.code in keys)action(move(...keys[e.code]));
});
$('scene').addEventListener('pointerdown',e=>{
  if(mode!=='play')return;
  if(Math.hypot(e.clientX-innerWidth/2,e.clientY-innerHeight/2)<40*view.scale){action('toss');return}
  const distance=p=>{const [x,y]=view.screen(p);return Math.hypot(x-e.clientX,y-e.clientY)};
  const cw=distance(wrap(game.pos+1)),ccw=distance(wrap(game.pos-1));
  if(Math.min(cw,ccw)<44*view.scale)action(cw<ccw?1:-1);
});
$('fever').onclick=()=>action('fever');
$('ba-start-btn').onclick=begin;
$('continue').onclick=()=>ended?begin():pause();
$('home').onclick=home;
$('auto').onclick=()=>auto(!sdk.autoPlay);
$('pause').onclick=pause;
$('restart').onclick=()=>sdk.restart();
for(const el of document.querySelectorAll('[data-tier]'))el.onclick=()=>select(el.dataset.tier);
auto(sdk.autoPlay);show('title');

const ink='#150e1e',ivory='#fff3bd',amber='#ffba48',scarlet='#ff3546',mint='#7affe2';
const unit=value=>Math.max(0,Math.min(1,value));
const footholds=pads.map(([col,row])=>[col*52,row*36]);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function pixel(left,top,width,height,color){
  brush.fillStyle=color;
  brush.fillRect(Math.round(left),Math.round(top),width,height);
}
function bloom(left,top,radius,color,alpha){
  const light=brush.createRadialGradient(left,top,0,left,top,radius);
  light.addColorStop(0,color);light.addColorStop(1,color+'00');
  brush.save();brush.globalCompositeOperation='lighter';brush.globalAlpha*=alpha;
  pixel(left-radius,top-radius,radius*2,radius*2,light);brush.restore();
}
function glint(left,top,color){
  pixel(left-2,top,5,1,color);pixel(left,top-2,1,5,color);pixel(left,top,1,1,ivory);
}
function furnace(pulse,phase){
  const start=game.i>=game.cues.boss?game.cues.boss:game.cues.raid;
  const end=start===game.cues.raid?game.cues.quiet:game.cues.outro;
  if(game.i<start||game.i>=end)return;
  const age=game.time-game.beats[start].t;
  const flare=reduced.matches?0:Math.exp(-age*3.1);
  const heat=unit((game.beats[end].t-game.time)*2);
  const accent=game.beats[game.i].beatInBar===0?pulse:pulse*.35;
  const spread=Math.min(158,scene.width/2-20);
  brush.save();brush.globalAlpha=heat;
  bloom(0,9,155,'#ff681b',.09+.11*accent+.36*flare);
  for(const side of [-1,1]){
    const base=side*spread;
    bloom(side*118,34,106,'#ff5621',.23+.11*accent+.2*flare);
    bloom(base,56,53,'#ff8618',.48+.26*pulse);
    for(let strand=0;strand<4;strand++){
      const height=(strand===0?43:24+strand*3)+(12*accent+27*flare)+4*Math.sin(game.time*8+strand*5+side);
      const lean=[27,-14,12,36][strand]*Math.min(1,(scene.width/2-spread)/39);
      for(let row=0;row<height;row++){
        const fraction=row/height;
        const bend=lean*fraction+Math.sin(8*fraction-game.time*7+strand+side)*(2+3*fraction);
        const radius=Math.round((strand===0?12:7)*(1-fraction)**.7);
        const clearance=side===1?unit((row-14)/9):game.i>=game.cues.boss?unit((row-32)/12):0;
        const center=base+side*Math.max(bend,(radius+13)*clearance-18*(1-clearance));
        pixel(center-radius,64-row,radius*2+1,1,'#fc5521');
        if(radius>1)pixel(center-radius+2,64-row,radius*2-2,1,'#ffad21');
        if(radius>4)pixel(center-radius+4,64-row,radius*2-7,1,'#fff597');
      }
    }
    for(let spark=0;spark<22;spark++){
      const rise=(game.time*(.45+(spark%5)*.09)+spark*.618)%1;
      const left=base+side*(Math.sin(spark*13+rise*4)*22+rise*15);
      pixel(left,53-rise*114,1,spark%4===0?3:1,rise<.5?ivory:amber);
    }
    for(const edge of [-1,1]){
      pixel(side>0?0:-124,edge*94,125,1,'#ef893a');
      for(let step=0;step<14;step++){
        const distance=step*9+4;
        const wave=(step+phase+(game.i-start))%7;
        const color=wave<1?ivory:wave<3?amber:'#bd5529';
        pixel(side*distance-2,edge*92,5,1,color);
        if(step<10)pixel(side*133,edge*distance-2,1,5,color);
      }
    }
  }
  brush.restore();
}

const raider=[
  '.........kkkkkk....',
  '.......kkrrrrrrkk..',
  '......krhhrrrdddrk.',
  '.....krhrrddkkkdk..',
  '....krrrddkkrrrk..k',
  'k..krrrhhrrrrrdkkgk',
  'kgkddkkkkkkkkkdkgak',
  'kagkbbbbbgbbbbkggk.',
  '.kgkbyybbgbbyykgk..',
  '..kggbyyggbyyggk...',
  '...kggggaggggak....',
  '...kagkwwkkwkak....',
  '....kkrrrrrrdk.....',
  '...krhrrdyyddrk....',
  '...krrddkyykdrdk...',
  '....kddkkkkkdddk...',
  '...kkbbk...kbbkk...',
  '...kkkkk...kkkkk...'
];
const hood={k:ink,b:'#351329',r:'#e92140',h:'#ff7353',d:'#921638',g:'#9cb743',a:'#537033',y:'#ffdf55',w:ivory};
function thief(pad,remaining,phase,flight=0){
  const [left,top]=footholds[pad],side=Math.sign(left);
  const pull=(1-Math.cos(phase*Math.PI*2))*.5;
  const center=left+side*(27+pull*4+flight*42);
  const feet=top+4-pull*3-Math.sin(flight*Math.PI)*26;
  brush.save();brush.globalAlpha=unit((1-flight)*3);
  bloom(center,feet-17,31,scarlet,.48);
  if(!flight){
    bloom(left,top-8,24,'#ff183c',.24+.21*pull);
    for(const direction of [-1,1]){
      pixel(left+direction*13-1,top-16,2,10,scarlet);
      pixel(left+direction*11-2,top-17,5,2,scarlet);
      pixel(left+direction*11-2,top-7,5,2,scarlet);
    }
    for(let tooth=0;tooth<remaining;tooth++){
      const mark=center+(tooth-(remaining-1)/2)*5;
      pixel(mark-2,feet-41,5,5,ink);pixel(mark-1,feet-40,3,3,remaining<2?ivory:scarlet);
    }
  }
  raider.forEach((row,index)=>{
    for(let col=0;col<row.length;col++){
      const color=hood[row[col]];
      if(color)pixel(center+side*(col-9)*2-1,feet-36+index*2,2,2,color);
    }
  });
  if(!flight){
    const grip=left+side*(13+pull*2);
    const wrist=feet-10;
    const shoulder=center-side*6;
    pixel(Math.min(grip,shoulder),wrist-2,Math.round(Math.abs(grip-shoulder)),6,ink);
    pixel(Math.min(grip,shoulder),wrist,Math.round(Math.abs(grip-shoulder)),2,'#ff4951');
    pixel(grip-4,wrist-3,8,7,ink);pixel(grip-3,wrist-2,6,4,'#adca49');
    pixel(grip-2,wrist-2,4,1,ivory);
    if(pull>.64)glint(left+side*10,top-20,scarlet);
  }
  brush.restore();
}

function nextActionBeat(){return game.i+(game.used||game.resolved?1:0)}
function nextIngredients(){
  game.orders.forEach((order,index)=>{
    const next=order.list[1];
    if(next===undefined)return;
    const left=game.i<game.cues.surge?8:index===0?-13:29;
    const color=['#ff5134','#58adff','#7cef77','#ffce48'][next/2];
    brush.save();brush.globalCompositeOperation='color';
    pixel(left-4,-43,9,9,color);brush.restore();
    bloom(left,-39,7,color,.32);
    if(game.foes.some(foe=>foe.kind==='thief'&&foe.p===next)){
      pixel(left-4,-34,9,1,scarlet);
      pixel(left-5,-36,1,3,scarlet);pixel(left+5,-36,1,3,scarlet);
    }
  });
}
function steamPad(pad,phase,urgent){
  const [left,top]=footholds[pad];
  brush.save();brush.globalAlpha=urgent?1:.58;
  bloom(left,top-3,22,mint,.43);
  for(let step=-10;step<=10;step++){
    const edge=Math.round(Math.sqrt(1-(step/11)**2)*5);
    pixel(left+step,top+edge-2,1,2,mint);
    pixel(left+step,top-edge-2,1,1,ivory);
  }
  for(let plume=0;plume<3;plume++){
    for(let bit=0;bit<12;bit++){
      const rise=(phase*12+bit+plume*4)%12;
      const drift=Math.sin(rise*.55+plume*3-phase*Math.PI*2)*1.8;
      pixel(left+drift+(plume-1)*5,top-6-rise*(plume===1?1.4:1),2,2,rise<6?mint:'#d2fff2');
    }
  }
  brush.restore();
}
function route(phase){
  if(!game.hand)return;
  const pad=game.pos,corner=pad%2===0,beat=nextActionBeat();
  const [left,top]=footholds[pad],blocked=game.blocked(pad,beat);
  const fade=game.hop?unit(((game.time-game.hop.t)*game.speed-.12)/.18):1;
  brush.save();brush.globalAlpha=fade;
  const dots=(fromX,fromY,toX,toY,color)=>{
    const count=Math.ceil(Math.hypot(toX-fromX,toY-fromY)/7);
    for(let step=0;step<count;step++){
      const fraction=(step+phase)/count;
      const dotX=fromX+(toX-fromX)*fraction,dotY=fromY+(toY-fromY)*fraction;
      if(Math.abs(dotX)<30&&dotY>-19&&dotY<24)continue;
      if(Math.abs(dotX)<(game.i>=game.cues.surge?43:21)&&Math.abs(dotY+39)<12)continue;
      pixel(dotX-1,dotY-1,4,4,'#200f2166');pixel(dotX,dotY,2,2,color);
    }
  };
  if(blocked){
    dots(left*.8,top*.8,left*.62,top*.62,'#ffaf80');
    if(game.foes.some(foe=>foe.kind==='shield'&&foe.p===pad)){
      const middle=left/2;
      for(let row=0;row<13;row++){
        const radius=8-Math.max(0,row-5);
        const height=top/2-4+row;
        pixel(middle-radius-1,height,2*radius+3,1,ink);
        pixel(middle-radius,height,2*radius+1,1,amber);
        if(row>0&&radius>1)pixel(middle-radius+1,height,2*radius-1,1,row===1?scarlet:'#941934');
      }
      pixel(middle-1,top/2-2,3,7,'#ff753a');
      pixel(middle-3,top/2,7,2,'#ffb253');
    }
    const impactX=left*.6,impactY=top*.6;
    bloom(impactX,impactY,14,scarlet,.55);
    for(const width of [5,3])for(let step=-4;step<=4;step++)for(const sign of [-1,1]){
      pixel(impactX+step-(width>>1),impactY+step*sign-(width>>1),width,width,width===5?ink:scarlet);
    }
    pixel(impactX-1,impactY-1,3,3,ivory);
  }else{
    dots(left*.82,top*.82,9,-9,corner?'#ffea9cd9':mint);
    if(corner||game.fever){
      const [farX,farY]=footholds[wrap((corner?pad:game.hand.p)+4)];
      dots(9,-9,farX*.83,farY*.83,'#ffe08fab');
    }
    glint(9,-9,ivory);
  }
  if(corner){
    const towardWall=pad%4===0?-1:1;
    const direction=[towardWall,-towardWall].find(step=>!game.dirty(step===1?pad:wrap(pad-1),beat));
    const side=direction&&wrap(pad+direction);
    if(side!==undefined)steamPad(side,phase,blocked);
  }
  brush.restore();
}

function goldLid(pulse){
  bloom(0,0,39,'#ffbf18',.28+.13*pulse);
  for(let row=0;row<16;row++){
    const half=Math.round(23*Math.sqrt(1-((row+1)/18)**2));
    pixel(-half,row-3,half*2,1,'#ffdb265c');
  }
  for(let rivet=0;rivet<8;rivet++){
    const left=rivet*6-21,top=-4-Math.round((left/12)**2);
    const lit=rivet<game.fever;
    pixel(left-2,top-2,5,5,'#4f231c');pixel(left-1,top-1,3,3,lit?'#ffe43b':'#85502d');
    if(lit){pixel(left-1,top-1,2,2,'#fffde2');bloom(left,top,5,amber,.38)}
  }
}
function renderWorkshop(){
  const beat=game.beats[game.i],next=game.beats[game.i+1];
  const phase=beat&&next?unit((game.time-beat.t)/(next.t-beat.t)):1;
  const pulse=(1-phase)**3;
  const foes=game.foes.filter(foe=>foe.kind!=='thief');
  const events=game.events.filter(event=>event.type!=='kick'&&event.type!=='payout');
  view.render({...game,time:game.time,foes,events},false,game.time);
  brush.save();brush.translate(scene.width/2,scene.height/2);
  furnace(pulse,phase);
  nextIngredients();
  route(phase);
  for(const foe of game.active('thief'))thief(foe.p,foe.end-game.i+1,phase);
  for(const event of game.events){
    if(event.type!=='kick')continue;
    const elapsed=game.time-event.t-(event.cork?.43:.2);
    if(elapsed<.34)thief(event.p,0,phase,unit(elapsed/.34));
    if(elapsed>=0&&elapsed<.16){
      const [left,top]=footholds[event.p];
      bloom(left,top-8,30,ivory,.75*(1-elapsed/.16));
    }
  }
  if(game.fever)goldLid(pulse);
  brush.restore();
}
function hint(){
  if(game.events.some(e=>e.type==='hit'&&game.time-e.t<.65))return '−10  ·  Vial spilled';
  if(game.moved&&game.time-game.idleFrom>1.25&&Number.isFinite(game.spill))return 'Hop or toss to dodge the falling spill';
  if(game.events.some(e=>e.type==='early'&&game.time-e.t<.3))return 'Hop when the bars meet the heart';
  if(game.hand&&game.blocked(game.pos,nextActionBeat()))return 'Shield up  ·  Wait or hop to the steam';
  if(game.hand&&game.pos%2===0&&game.active('thief').some(foe=>foe.p===wrap(game.pos+4)))return 'Bank now  ·  150 + 50 rescue bonus';
  if(game.fever)return 'GOLDEN ELIXIR FEVER  ·  ×8  ·  '+game.fever+(game.fever===1?' beat':' beats');
  if(game.chain===3)return game.armed?'Fever primed':'Keep ×4 or tap the flask for ×8  ·  E / Shift';
  if(game.i>=game.cues.boss)return 'Philosopher’s Stone  ·  '+game.facets.length+' / 4 facets';
  if(game.i>=game.cues.preview)return 'The Clockwork Lich approaches';
  if(game.foes.some(f=>f.kind==='thief'))return 'Kick the thief or bank a cork from the opposite corner';
  if(game.foes.some(f=>f.kind==='shield'))return 'Shield rising  ·  Hop to a side pad for a safe toss';
  if(game.foes.some(f=>f.kind==='slime'))return 'Side tosses wash sludge off the wall';
  if(!game.moved&&game.orders[0]?.list[0]===6)return matchMedia('(pointer: coarse)').matches?
    'Tap the glowing star on the beat':'←  Hop left on a beat to collect Gold Dust';
  if(game.hand)return game.pos%2?'SPACE  ·  Steam toss  ·  100 base':'SPACE  ·  Bank 150 or hop to steam for 100';
  return game.orders.length>1?'Follow either glowing recipe':'Hop to the glowing corner on the beat';
}
function hud(){
  const score=digits(sdk.score)+' &nbsp; <span class="ba-text-hud">×'+sdk.riskMultiplier+'</span>';
  if(score!==readout){$('stats').innerHTML=readout=score}
  const text=hint();
  if(message!==text)$('hint').textContent=message=text;
  const [x,y]=view.flask;
  $('fever').style.left=x+'px';$('fever').style.top=y+'px';
  const charged=game.chain===3;
  const flask=$('fever');
  if(flask.dataset.charged!==String(charged)){
    flask.dataset.charged=String(charged);
    flask.setAttribute('aria-disabled',String(!charged));
    $('banked').hidden=$('stopper').hidden=!charged;
  }
  const payout=game.events.findLast(event=>event.type==='payout');
  const age=payout?game.time-payout.t:Infinity;
  const label=$('payout');
  label.hidden=age<.2||age>.87;
  if(!label.hidden){
    const text='+'+payout.points;
    if(label.textContent!==text)label.textContent=text;
    label.style.opacity=unit((.87-age)*4);
    label.style.transform=`translate(-50%,${reduced.matches?0:-(age-.2)*120}%)`;
  }
}
function frame(now){
  const dt=(now-previous)/1000;previous=now;
  sdk.tick(dt);
  if(sdk.state==='playing'||sdk.state==='finished'&&!ended){
    game.update();
    if(game.hit!==lastHit){
      lastHit=game.hit;freezeUntil=now+(reduced.matches?0:32);game.flashFrames=2;
      const damage=$('damage'), [x,y]=view.screen(game.pos);
      damage.style.left=x+'px';damage.style.top=y+'px';
      damage.animate([{opacity:1,transform:'translate(-50%,-190%)'},{opacity:0,transform:'translate(-50%,-400%)'}],{duration:650});
    }
    if(game.closed||sdk.state==='finished')end();
  }
  if(now>=freezeUntil||mode==='title'){
    if(mode==='title')view.render(game,true,now/1000);
    else renderWorkshop();
    if(game.flashFrames>0)game.flashFrames--;
    if(mode==='play')hud();
  }
  requestAnimationFrame(frame);
}
await sdk.init();
sdk.on('start',t=>{
  if(t===0)reset();
  else if(mode==='title'||ended)seek(t);
  show('play');
}).on('pause',()=>show('paused')).on('seek',seek);
const api=window.__BA_GAME__,state=api.getState;
api.setAutoPlay=auto;
api.getState=()=>({...state(),difficulty:sdk.difficulty,phase:game.phase,riskMultiplier:sdk.riskMultiplier,
  peakMultiplier:sdk.peakMultiplier,pad:game.pos,carrying:game.hand?.p??null,fever:game.fever,
  facets:game.facets.length,rescues:game.rescues,kicks:game.kicks,sideTosses:game.sides,cornerShots:game.shots});
loading=false;
requestAnimationFrame(frame);
if(pending)begin();
