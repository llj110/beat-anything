import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Forge } from './forge.js';
import { Foundry } from './scene.js';

const $=id=>document.getElementById(id);
const levels=[...document.querySelectorAll('[data-level]')];
const load=async path=>(await fetch(path)).json();
const [manifest,analysis,blueprint]=await Promise.all([
  load('../manifest.json'),load('../analysis.json'),load('../design/blueprint.json').catch(()=>null)
]);
$('tag').textContent=blueprint?.tagline || manifest.tagline;

// Cut the lettering from a single stencil, then distress its ink at print resolution.
const letters={
 A:[66,'M0 104L15 0H51L66 104H42L40 85H25L23 104ZM27 67H38L33 20Z'],
 N:[62,'M0 104V0H23L41 55V0H62V104H40L21 49V104Z'],
 V:[66,'M0 0H24L33 80L42 0H66L50 104H16Z'],
 I:[24,'M0 0H24V104H0Z'],L:[49,'M0 0H24V83H49V104H0Z'],
 M:[80,'M0 104V0H31L40 54L49 0H80V104H59V39L48 104H32L21 39V104Z'],
 O:[60,'M0 11L11 0H49L60 11V93L49 104H11L0 93ZM23 21V83L25 85H35L37 83V21L35 19H25Z'],
 T:[58,'M0 0H58V21H41V104H17V21H0Z'],
 H:[61,'M0 0H24V42H37V0H61V104H37V62H24V104H0Z']
};
for(const [n,word] of ['ANVIL','MONOLITH'].entries()){
  let x=0;
  for(const char of word) {
    const [width,d]=letters[char];
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',d);
    path.setAttribute('transform',`translate(${x} ${114*n})`);
    $('wordmark').append(path);x+=width+8;
  }
  if (n) $('wordmark').setAttribute('viewBox',`0 0 ${x-8} 218`);
}
const texture=document.createElement('canvas');
texture.width=1024;texture.height=460;
const ink=texture.getContext('2d');
ink.fillRect(0,0,1024,460);
ink.globalCompositeOperation='destination-out';
for(let i=0;i<9400;i++){
  const x=Math.random()*1024,y=Math.random()*460,r=Math.random()**5;
  ink.globalAlpha=.12+Math.random()*.8;
  ink.fillRect(x,y,.6+2*r,.7+r);
  if(r>.94) for(let j=0;j<10;j++)ink.fillRect(x+Math.random()*9,y+Math.random()*6,1,1);
}
$('wordmark').style.maskImage='url('+texture.toDataURL()+')';
$('wordmark').style.maskSize='100% 100%';

const smooth=(a,b,x)=>{
  const v=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return v*v*(3-2*v);
};
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const bone='#fff2d7', amber='#ffab32';
const debris=Array.from({length:37},(_,i)=>{
  const noise=n=>Math.abs(Math.sin(n*163.27)*43758.55)%1;
  return {side:i%2?1:-1,x:26+noise(i+22)*365,y:84+noise(i+52)*420,
    size:3+15*noise(i+105)**3,spin:noise(i+21)*4-2};
});
// The cut follows the fissure in the same 1672 × 941 print used on the cover.
const fault=[1149,55,1141,117,1147,151,1136,182,1143,218,1136,249,1144,281,
  1134,319,1140,340,1130,389,1138,416,1127,450,1142,490,1136,525,1141,570];
const slabs=[
  [...fault,1126,558,1107,515,1096,545,1072,504,1056,539,1030,483,1016,501,
    995,460,1008,391,1003,395,1015,351,1010,346,1027,281,1022,275,1054,98],
  [...fault,1171,523,1180,541,1206,517,1237,465,1250,487,1269,451,1272,480,
    1309,429,1292,265,1285,253,1287,242,1268,69,1225,15]
];

// Feather the printed clouds into the wider sky once, at source resolution.
function cloudPlate(print){
  const plate=document.createElement('canvas');
  plate.width=1672;plate.height=575;
  const c=plate.getContext('2d');
  c.drawImage(print,0,0,1672,941);
  c.globalCompositeOperation='destination-in';
  const fade=(x,y,stop)=>{
    const mask=c.createLinearGradient(0,0,x,y);
    mask.addColorStop(0,'transparent');mask.addColorStop(stop,'black');
    mask.addColorStop(.84,'black');mask.addColorStop(1,'transparent');
    c.fillStyle=mask;c.fillRect(0,0,1672,575);
  };
  fade(1672,0,.43);fade(0,575,.18);
  return plate;
}

class AnvilScene extends Foundry {
  reset(){
    super.reset();
    this.charge=0;
    this.lost=0;
    this.crossing=null;
  }
  burst(type,game){
    super.burst(type,game);
    if(type==='wound')this.lost=this.charge;
    // One short kick per contact. A simultaneous drop and slam share the blow.
    this.shock*=reducedMotion.matches ? 0 : .56;
    this.flare=Math.min(this.flare,.82);
  }
  sky(game,crush,drop){
    const {t,c,w,h,horizon:y}=this;
    const age=t-drop.t;
    this.open=age<0 ? 0 : 1-.68*(1-Math.min(1,age/.32))**3;
    if(age<0 || !$('foundry').naturalWidth)return super.sky(game,crush,drop);

    // The opening belongs to song time, independent of hits, seeks and hit-stop.
    const finale=smooth(0,1.48,t-game.bars.at(-1).t);
    const spread=this.open+finale*(.38+.045*game.cores);
    const scale=Math.min(y/644,w/765);
    c.fillStyle='#100d10';c.fillRect(-w,-h,2*w,3*h);
    this.light(0,y,w*.73,y*1.45,'#db4c13');
    c.save();
    c.translate(0,y);c.scale(scale,scale);c.translate(-1140,-575);
    if(this.clouds)c.drawImage(this.clouds,0,0);
    const sun=c.createRadialGradient(1140,396,4,1140,350,350);
    sun.addColorStop(0,'#fffac9');sun.addColorStop(.38,'#ffcd56');
    sun.addColorStop(.78,'#ff801c');sun.addColorStop(1,'#dd400e');
    c.fillStyle=sun;c.beginPath();c.arc(1140,351,342,0,2*Math.PI);c.fill();
    // Narrow shafts and swept ash leave clear negative space between the slabs.
    for(const slope of [-.36,-.17,.08,.29]){
      this.poly('#fff1a32a',1140,536,1140+slope*478,58,1162+slope*478,58);
    }
    for(let i=0;i<15;i++){
      const s=i%2?1:-1, x=1140+s*(140+145*Math.cos(i*63)**2);
      const a=98+(i*137)%377+5*Math.sin(t*.27+i);
      this.poly('#2f1413a8',x,a,x+s*93,a-8,x+s*72,a-11,x+s*261,a-17,x+s*156,a-3);
    }
    for(const s of [-1,1]){
      c.save();
      c.translate(1140+s*34*spread,570-23*this.open);
      c.rotate(s*(.224*spread+.016*this.impact));
      c.translate(-1140,-570);
      c.save();
      this.poly('#171114',...slabs[s===1?1:0]);c.clip();
      c.drawImage($('foundry'),0,0,1672,941);
      c.restore();
      this.line('#ff7613',8,...fault);
      this.line('#fff4a8',3,...fault);
      c.restore();
    }
    for(const {x,y,size,side,spin} of debris){
      c.save();
      c.translate(1140+side*(x*spread+6*Math.sin(t+spin)),y+11*Math.cos(t*.78+x));
      c.rotate(spin+.23*Math.sin(t+x));
      this.poly('#1d1010',0,0,size,-size*1.7,size*.86,size*.2,-size*.45,size);
      this.line('#ff9f24',1.7,0,0,size,-size*1.7);
      c.restore();
    }
    c.restore();
    for(let layer=0;layer<3;layer++){
      const ridge=[-w,h];
      for(let i=-90;i<=90;i++){
        const peak=Math.abs(i)*(.0024+.0024*Math.sin(i*27+layer)**2);
        ridge.push(i*w/90,y+h*(.014+.021*layer-peak-.028*Math.cos(i*14+layer)**2));
      }
      this.poly(['#833119','#3a1714','#120e12'][layer],...ridge,w,h);
    }
    this.light(0,y,h*.29,h*.13,'#ff8317af');
  }
  cliffs(t,crush){
    // Ease out of the pre-drop squeeze and leave the ravine open.
    const compression=t<analysis.drops[0].t ? crush : 1-2.55*this.open;
    super.cliffs(t,compression);
  }
  pos(time){
    const p=super.pos(time);
    const b=this.crossing;
    if(!b)return p;
    // Pitch the deck up behind the teeth. All marks share this projection,
    // and the lift falls to zero at the hammer's actual contact plane.
    const rise=smooth(b.tooth,b.tail,time)*.68+.32*smooth(b.tail,b.end,time);
    const lift=rise*this.focus*smooth(0,.38,time-this.t)*(1-smooth(b.end,b.end+1.1,time));
    p.y-=lift*76*this.u;
    const magnify=1+lift*.54;
    p.r*=magnify;p.f*=magnify;
    return p;
  }
  rail(game){
    const {t}=this;
    const b=this.crossing=game.bars.find(q=>q.gap && q.end>t && q.end<t+3.8);
    if(!b)return super.rail(game);
    const chained=game.bars[b.i-1]?.gap;
    this.preview=chained?smooth(0,.21,t-b.t):1-smooth(3.05,3.67,b.end-t);
    this.focus=smooth(.1,.94,b.end-t)*this.preview;
    this.showGold=game.flight===b || (b.shortcut && !b.closed && (!b.struck || b.forged));
    // The base renderer supplies iron and the hammer trail. Replace its
    // segmented shortcut glint with one continuous pair of projected paths.
    if(this.chart!==game.bars){
      this.chart=game.bars;
      this.iron=game.bars.filter(q=>q.gap).map(q=>({...q,shortcut:false}));
    }
    super.rail({bars:this.iron,angle:game.angle,hot:game.hot,
      flight:game.flight,ribbonUntil:game.ribbonUntil});
    this.routes(game,b);
  }
  routes(game,b){
    const {c,t,u}=this, side=b.side, cast=game.flight===b;
    const dest=this.pos(b.end);
    const k=dest.f*u;
    const ready=cast || (b.forged && game.ribbonUntil>t) ? smooth(.38,.53,game.angle*side) : 0;
    const safe=smooth(.32,.46,-game.angle*side);
    const molten=cast?smooth(0,.085,t-game.castTime):0;
    const visibility=this.preview;
    const start=t-.26;
    const chalk=[], gold=[], left=[],right=[];
    const lip=this.pos(b.tail), size=lip.f*u;
    c.save();c.globalAlpha=visibility;
    c.lineJoin='round';
    // Hide the reverse slope beyond the crest in the broken part of the deck.
    const abyss=c.createLinearGradient(0,dest.y,0,lip.y);
    abyss.addColorStop(0,'#080709');abyss.addColorStop(1,'#200f0e88');
    this.poly(abyss,dest.x-side*dest.r*.35,dest.y,dest.x+side*dest.r,dest.y,
      lip.x+side*lip.r,lip.y,lip.x-side*lip.r*.35,lip.y);
    if(b.wall && !b.closed && b.tail>t-.14){
      this.poly(amber,lip.x-lip.r*1.08,lip.y,lip.x-lip.r*1.04,lip.y-16*size,
        lip.x+lip.r*1.04,lip.y-16*size,lip.x+lip.r*1.08,lip.y);
      this.line('#fff5ba',4*size,lip.x-lip.r,lip.y-16*size,lip.x+lip.r,lip.y-16*size);
    }
    // Sample both edges continuously, including the last turn around the lip.
    for(let j=0;j<=40;j++){
      const at=start+(b.end-start)*j/40;
      const {x,y,r}=this.pos(at);
      const bend=smooth(b.tooth-.67,b.tail,at)-smooth(b.tail,b.end,at);
      const mid=x+side*r*178/302;
      chalk.push(x-side*r*(.63+.17*bend),y);
      gold.push(mid,y);
      const half=r*(.042+.068*ready*(1-molten)+.128*molten);
      const width=half+(k*51-half)*smooth(b.tail,b.end,at);
      left.push(mid-width,y);
      right.unshift(mid+width,y);
    }
    const stripe=(path,width,color)=>{
      this.line('#0a090be6',width+4*u,...path);
      this.line(color,width,...path);
    };
    const stroke=Math.max(2,4.8*u);
    stripe(chalk,stroke*(1+.55*safe),bone);
    if(this.showGold){
      this.poly(cast?'#ff8809':ready>.5?'#ff9b1f':'#ac5a18',...left,...right);
      this.line(cast?'#fff29c':'#ffc150',stroke*(.68+1.12*molten),...gold);
    }
    if(!b.closed){
      const mark=this.pos(b.tail+.18);
      c.save();c.translate(mark.x-side*mark.r*.78,mark.y);c.scale(-side*size,size);
      for(const dy of [-27,15]){
        this.line('#09090b',29,-42,dy,0,dy-29,42,dy);
        this.line(bone,14,-42,dy,0,dy-29,42,dy);
      }
      c.restore();
    }
    c.restore();
    if(b.core && this.showGold && !game.bars[b.i+1].struck)this.core(b,visibility);
  }
  core(b,visibility){
    const {c,t,u}=this;
    const dest=this.pos(b.end), k=dest.f*u;
    c.save();c.globalAlpha=visibility;
    c.translate(dest.x+b.side*dest.r*178/302,dest.y);c.scale(k,k);
    this.light(0,-62,164,183,'#ff8c18bc');
    const shear=b.jaws?smooth(.99,1.52,b.end-t)*23*Math.sin(t*8):0;
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      // Both jaws keep the same socket even while the crown shears.
      this.poly('#100e12',64,0,12,-67,24,-153+shear*s,74,-188+shear*s,116,-63,99,0);
      this.poly('#564137',24,-153+shear*s,74,-188+shear*s,53,-79,12,-67);
      this.poly('#382119',64,0,12,-67,53,-79,99,0);
      this.line('#ffb138',8,64,0,12,-67,24,-153+shear*s,74,-188+shear*s);
      this.line('#ffedaa',3,74,-188+shear*s,116,-63);
      c.restore();
    }
    // The triangular tongue seats between the two bevels, never across them.
    this.poly('#ff981a',-51,1,0,-63,51,1);
    this.poly('#fff6b3',-22,1,0,-47,22,1);
    c.restore();
  }
  events(game){
    const {crossing:b,t}=this;
    // One target per landing. Never stack the next bar's ingot on the core,
    // or float a banking symbol in front of a hazard.
    for(let i=game.bars.length-1;i>=0;i--){
      const q=game.bars[i];
      if(q.t>t+3.6 || q.end<t-.2)continue;
      if(b?.core && this.showGold && q.t>=b.end)continue;
      if(q===b && !q.closed && q.wall){
        for(const at of [q.second,q.tooth]){
          if(at && at>=t-.1 && at<t+3.6)this.teeth(at);
        }
      }
      if(q.landing && !q.struck){
        this.core(game.bars[i-1],1);
        continue;
      }
      super.events({bars:[q.gap?{...q,closed:true}:q]});
    }
  }
  teeth(at){
    const {x,y,f}=this.pos(at),{c,u}=this;
    c.save();c.globalAlpha=this.preview;c.translate(x,y);c.scale(f*u,f*u);
    this.light(0,-23,445,173,'#f0142f95');
    this.poly('#680b19',-343,0,-320,-49,320,-49,343,0);
    for(let i=-4;i<=4;i++){
      const p=i*73;
      this.poly('#ef3038',p-35,0,p-29,-48,p+7,-106,p+34,0);
      this.poly('#a31120',p+7,-106,p+34,0,p+4,-12);
      this.line('#ffb4a2',3,p-29,-48,p+7,-106,p+14,-80);
    }
    // Inset the brace glyph into the wall, below every tooth tip.
    this.poly('#570b15',-51,-56,0,-67,51,-56,41,-19,0,-4,-41,-19);
    this.line('#ffe1cc',6,-34,-46,0,-27,34,-46);
    c.restore();
  }
  hammer(game,dt){
    super.hammer(game,dt);
    this.charge=game.hot?3:game.cuts;
    const age=game.now-game.damage;
    if(!this.lost || age>=.38)return;
    const {c,u}=this;
    c.save();c.translate(game.angle*179*u,this.contact);c.scale(u,u);
    c.globalAlpha=1-smooth(.08,.38,age);
    for(let i=0;i<this.lost;i++){
      const x=(i-1)*(16+age*285),y=-31-age*412+age*age*1130;
      this.poly(age<.08?amber:'#fa3832',x-8,y,x,y-34,x+9,y-34,x+1,y);
    }
    c.restore();
  }
}

const sdk=new BeatSDK({ audioUrl:'../audio.mp3',analysis,manifest });
const scene=new AnvilScene($('scene'),sdk);
const prepareSky=()=>{scene.clouds=cloudPlate($('foundry'))};
if($('foundry').naturalWidth)prepareSky();
else $('foundry').addEventListener('load',prepareSky,{once:true});
const game=new Forge(sdk,type=>scene.burst(type,game));
let assisted=false, help=false, ended=false, resuming=false, muted=false;
const active=()=>sdk.state==='playing';
const number=n=>n.toLocaleString('en-US');
function select(level){
  sdk.setDifficulty(level);
  for(const button of levels) button.setAttribute('aria-pressed',button.dataset.level===sdk.difficulty);
}
select(sdk.difficulty);
for(const button of levels)button.onclick=()=>{select(button.dataset.level);sdk.fx.playChime(levels.indexOf(button),.045)};
function showUI(){
  const ready=sdk.state==='ready', paused=sdk.state==='paused';
  $('cover').hidden=!ready;
  $('home').hidden=!ready || help;
  $('sheet').hidden=$('veil').hidden=!(help || paused || ended);
  document.querySelector('footer').hidden=!ready || help;
  $('instruments').hidden=$('hint').hidden=!active();
  $('touch').hidden=!active() || sdk.autoPlay;
  $('restart').hidden=ready;
  $('pause').hidden=ready || ended;
  $('pause').setAttribute('aria-label',paused?'Resume':'Pause');
  $('pause').querySelector('path').setAttribute('d',paused?'M7 5l11 7-11 7z':'M7 5v14M17 5v14');
  $('auto').setAttribute('aria-pressed',sdk.autoPlay);
  $('menu').hidden=ready;
}
function explain(){
  $('caption').textContent=help?'Field guide  /  123 BPM':'Run paused  /  '+sdk.difficulty;
  $('heading').textContent=help?'How to play':'Paused';
  $('body').innerHTML=`
   <p><b>SLAM · SPACE</b> Hit gold as it touches the hammer on the first beat of each bar. Lift your shield first.</p>
   <p><b>BANK · A / D</b> Lean toward the chalk edge to cross a gap safely. For a shortcut, aim for the gold seam instead.</p>
   <p><b>BRACE · S</b> Hold through red teeth. Release on the gold tail to cast your hot rail, then slam to split the core. Hold longer to stay on chalk.</p>
   <p><b>OVERDRIVE · W / E</b> Perfect slams and clean releases light three cuts. Use either key on a downbeat for eight beats at ×8. A miss drains all three cuts.</p>`;
  if(coarse.matches) {
    $('body').innerHTML=$('body').innerHTML.replace('SLAM · SPACE','SLAM').replace('BANK · A / D','BANK · ← / →').replace('BRACE · S','BRACE').replace('OVERDRIVE · W / E','HEAT').replace('Use either key','Tap Heat');
  }
  $('continue').textContent=help?'Back to title':'Resume';
  showUI();
}
function finish(){
  ended=true;
  if(active()) sdk.pause();
  sdk.state=game.broken?'failed':'finished';
  const grade=sdk.computeGrade();
  const record=assisted ? null : sdk.saveRunRecord({grade,cores:game.cores,casts:game.casts,perfects:game.perfects,overdrives:game.quenches});
  const best=sdk.getBestRecord();
  $('caption').textContent=sdk.difficulty+' / '+(assisted?'Practice run':record?.isNewBest?'New personal best':game.broken?'Hammer broken':'Monolith split');
  $('heading').textContent=game.broken?'Shattered':'Forged';
  const stats=[['Score',number(sdk.score)],['Personal best',best?number(best.score):'—'],['Grade',grade],['Peak multiplier','×'+sdk.peakMultiplier],['Max combo',sdk.maxCombo],['Perfect strikes',game.perfects],['Rails cast',game.casts],['Cores split',game.cores]];
  $('body').innerHTML='<dl>'+stats.map(([name,v])=>'<div><dt>'+name+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
  $('continue').textContent='Run again';
  showUI();
}
function reset(t){
  help=ended=false;
  game.reset(t);scene.reset();
  assisted=sdk.autoPlay || t>0;
  showUI();
}
sdk.on('start',t=>{
  if(!resuming) reset(t);
  else showUI();
}).on('pause',()=>{if(!ended)explain()})
  .on('seek',t=>{reset(t);assisted=true})
  .on('beat',b=>scene.beat(b,game)).on('drop',()=>scene.burst('drop',game));
const originalResume=sdk.resume.bind(sdk);
sdk.resume=async()=>{resuming=true;try{await originalResume()}finally{resuming=false}};
function pause(){
  if(help){help=false;showUI()}
  else if(active())sdk.pause();
  else if(sdk.state==='paused')sdk.resume();
}
function auto(value){
  sdk.autoPlay=!!value;
  if(active() || sdk.state==='paused'){
    assisted ||= sdk.autoPlay;
    game.keys.clear();
    if(!sdk.autoPlay) game.shield(false);
  }
  showUI();
}
function run(){if(sdk.state!=='loading')sdk.restart()}
$('ba-start-btn').onclick=run;
$('auto').onclick=()=>auto(!sdk.autoPlay);
$('restart').onclick=run;
$('pause').onclick=pause;
$('help').onclick=()=>{help=true;explain()};
$('menu').onclick=()=>{sdk.state='ready';reset(0)};
$('continue').onclick=()=>ended?run():pause();
$('sound').onclick=()=>{
  muted=!muted;
  setVolumes();
  $('sound').setAttribute('aria-pressed',muted);
  $('sound').setAttribute('aria-label',muted?'Unmute audio':'Mute audio');
};
function setVolumes(){
  // Music and Foley have separate connections to the audio destination.
  if(!sdk.analyser)return;
  sdk.analyser.disconnect();
  if(!muted)sdk.analyser.connect(sdk.audioCtx.destination);
  sdk.fx.ctx=muted?null:sdk.audioCtx;
}
const aliases={ArrowLeft:'KeyA',ArrowRight:'KeyD',ArrowDown:'KeyS'};
function key(e,on){
  const k=aliases[e.code]||e.code;
  if(!['Space','KeyA','KeyD','KeyS','KeyW','KeyE','KeyR','Escape','KeyP'].includes(k))return;
  e.preventDefault();
  if(e.repeat)return;
  if(on && k==='KeyR')return run();
  if(on && (k==='Escape'||k==='KeyP'))return pause();
  if(on && k==='Space' && !active())return help || sdk.state==='paused'?pause():run();
  if (active() || sdk.state==='paused')control(k,on);
}
function control(k,on){
  if(sdk.state==='paused'){
    // Retain the clamp across a pause, even if the player lifts their hand.
    if(!on)game.keys.delete(k);
    if(k==='KeyS' && !game.clampBar && !sdk.autoPlay)game.brace=false;
    return;
  }
  if(!active())return;
  step(0);
  if(!ended)game.input(k,on);
}
addEventListener('keydown',e=>key(e,true));
addEventListener('keyup',e=>key(e,false));
const pointers=new Map();
addEventListener('pointerdown',e=>{
  if(!active() || sdk.autoPlay || e.button!==0 || e.target.closest('nav'))return;
  const key=e.target.closest('[data-key]')?.dataset.key || 'Space';
  e.target.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,key);
  e.target.closest('button')?.classList.add('down');
  control(key,true);
});
function lift(e){
  const k=pointers.get(e.pointerId);
  pointers.delete(e.pointerId);
  if(k && ![...pointers.values()].includes(k)){
    e.target.closest('button')?.classList.remove('down');
    control(k,false);
  }
}
addEventListener('pointerup',lift);
addEventListener('pointercancel',lift);
addEventListener('blur',()=>{if(active()&&!sdk.autoPlay)sdk.pause();game.keys.clear();if(!sdk.autoPlay && !game.clampBar)game.brace=false});
const coarse=matchMedia('(pointer:coarse)');
function label(id,value){
  const el=$(id);
  if(el.textContent!==value)el.textContent=value;
}
function feedback(){
  const b=game.bar,t=game.now;
  label('score',String(sdk.score).padStart(7,'0'));
  label('combo',sdk.combo+' STREAK');
  label('risk',(game.hot?'Molten quench':'Risk')+' ×'+sdk.riskMultiplier);
  let hint='';
  if(t-game.damage<.4)hint='Fracture  −12';
  else if(game.flight)hint=game.flight.core?'Rail cast  /  Slam':'Rail cast';
  else if(b.wall && !b.closed && t>b.tooth-.36){
    hint=!game.brace?'Hold S  /  Brace':b.gap && game.angle*b.side<-.38?'Hold through the tail':'Release on gold';
  }
  else if(b.gap && !b.closed && t>b.t+.14){
    const canCast=b.shortcut && game.ribbonUntil>t;
    hint=canCast?(b.side===1?'←  Chalk     Gold  →':'←  Gold     Chalk  →'):b.side===1?'←  Bank left':'Bank right  →';
  }
  else if(game.cuts===3)hint='Overdrive ready  /  W or E';
  else if(t<7.5)hint='Slam on gold';
  if(coarse.matches)hint=hint.replace('Hold S  /  Brace','Hold brace').replace('W or E','Heat');
  label('hint',hint);
}
function step(dt){
  const audio=sdk.tick(dt);
  if(active() || sdk.state==='finished'&&!ended) {
    game.advance(sdk.songTime); feedback();
    if(game.broken || sdk.songTime>=analysis.meta.duration)finish();
  }
  return audio;
}
let frame=performance.now();
function draw(ms){
  const dt=Math.max(0,Math.min(.1,(ms-frame)/1000)); frame=ms;
  const sound=step(dt);
  scene.draw(game,sdk.state==='ready'?ms/1000:game.now,dt,sound);
  requestAnimationFrame(draw);
}
await sdk.init();
setVolumes();
const api=window.__BA_GAME__, getState=api.getState;
api.getState=()=>({...getState(),difficulty:sdk.difficulty,phase:sdk.getIntensityPhase().tier,
  riskMultiplier:sdk.riskMultiplier,peakMultiplier:sdk.peakMultiplier,cuts:game.cuts,
  bank:game.angle,bracing:game.brace,casts:game.casts,cores:game.cores,overdrives:game.quenches});
api.setAutoPlay=auto;
$('ba-start-btn').disabled=false;
showUI();
requestAnimationFrame(draw);
