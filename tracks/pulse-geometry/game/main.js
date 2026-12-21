import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';

const $ = selector => document.querySelector(selector);
const canvas = $('#field');
const ctx = canvas.getContext('2d', {alpha:false});
const read = async url => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  return response.json();
};
const [manifest, analysis, design] = await Promise.all([
  read('../manifest.json'), read('../analysis.json'), read('../design/blueprint.json').catch(() => null)
]);
const {canvas:bg, surface, ink, player:aqua, hazard:red, accent:gold, muted} = design?.palette ?? manifest.palette;
const {beats, sections, onsets, drops:[drop]} = analysis;
const reverseAt=sections[3].start;
const B = analysis.meta.beatInterval;
const sdk = new BeatSDK({audioUrl:'../audio.mp3', analysis, manifest});
const TAU = Math.PI*2, {sin, cos, hypot, abs, min, max} = Math;
const clamp = (x,l=0,h=1) => max(l,min(h,x));
const mix = (a,b,u) => a+(b-a)*u;
const smooth = u => (u=clamp(u), u*u*(3-2*u));
const beatTime = i => beats[i]?.t ?? (i<0 ? beats[0].t+i*B : beats.at(-1).t+(i-beats.length+1)*B);

const rand = n => { const v=sin(n*478.31+7.9)*43758.54; return v-Math.floor(v); };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

let W,H,scale,dpr,box,portrait;
const SIZE = 28, RUN = 290, DASH = SIZE*5, DURATION = .14;
const SLOT = 76, SHOCK_RADIUS = 225;
let score, difficulty, cutWindow, run, risks=[], shocks=[], wells=[];
function setDifficulty(id){
  sdk.setDifficulty(id);
  difficulty=sdk.getDifficultyScale();
  cutWindow=.09*difficulty.windowScale;
  score=compose();
}
let player, waves=[], fragments=[], flecks=[], cut, clock, nextWarning, scoredBeat, finishTime;
let cursor=null, touch=null, pending=false, goal=null, thinkAt=0, freeze=null;
const keys = new Set();

function resize(){
  const w=innerWidth, h=innerHeight;
  dpr=min(devicePixelRatio||1,3);
  canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
  scale=min(w,h)/720;
  const oldW=W, oldH=H;
  W=w/scale; H=h/scale; portrait=w<=h;
  const top=max(65,56/scale);
  box={l:32,t:top,r:W-32,b:H-35};
  if(player && (oldW!==W||oldH!==H)){
    const pos={x:player.x*W/oldW,y:player.y*H/oldH};
    const {ready,immune,lastHit}=player;
    const end=finishTime;
    for(const echo of run.echoes){
      echo.x*=W/oldW;echo.u*=W/oldW;
      echo.y*=H/oldH;echo.v*=H/oldH;
    }
    resetField(clock,pos);
    Object.assign(player,{ready,immune,lastHit});
    finishTime=end;
  }
}
resize();
addEventListener('resize',resize);
const paper=document.createElement('canvas');
paper.width=paper.height=192;
const pc=paper.getContext('2d');
const grain=pc.createImageData(192,192);
for(let i=0;i<grain.data.length;i+=4){
  grain.data[i]=grain.data[i+1]=grain.data[i+2]=Math.random()*255;
  grain.data[i+3]=125;
}
pc.putImageData(grain,0,0);
$('#paper').style.backgroundImage='url('+paper.toDataURL()+')';

function outline(points){
  ctx.beginPath(); ctx.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
  ctx.closePath();
}
function poly(points,color,stroke=0){
  outline(points);
  if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=color;ctx.stroke()}
  else {ctx.fillStyle=color;ctx.fill()}
}
function line(x,y,u,v,color,width=1){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function arc(x,y,r,start,end,color,width){
  ctx.beginPath();ctx.arc(x,y,r,start,end);
  if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
  else {ctx.fillStyle=color;ctx.fill()}
}
function disk(x,y,r,color){arc(x,y,r,0,TAU,color)}
function sector(r,R,a,b,color){
  ctx.beginPath();ctx.arc(0,0,R,a,b);ctx.arc(0,0,r,b,a,true);
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function cross(x,y,r,c){
  line(x-r,y,x+r,y,c);line(x,y-r,x,y+r,c);
}
function diamond(x,y,r,c){
  poly([x,y-r,x+r,y,x,y+r,x-r,y],c);
}
function glow(radius,power){
  const g=ctx.createRadialGradient(0,0,0,0,0,radius);
  g.addColorStop(0,'rgba(34,228,214,'+power+')');g.addColorStop(1,'rgba(34,228,214,0)');
  disk(0,0,radius,g);
}

function drawPoster(time){
  const t=reduce?0:time;
  const size=portrait?min(W*.76,H*.397):min(W*.423,H*.725);
  ctx.save();ctx.translate(W*(portrait?.55:.733),H*(portrait?.293:.486));
  ctx.scale(size/500,size/500);
  // Printer's guides and two screens of halftone dots.
  for(const [x,y,cols,rows] of [[-272,-202,12,10],[124,121,14,11]]){
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
      disk(x+i*10,y+j*10,1.4,'#535a6c');
  }
  for(const [x,y] of [[-251,-248],[243,-239],[261,99],[-70,264],[-301,35]])
    cross(x,y,5,'#777c8a');
  ctx.save();ctx.rotate(-.595);
  const f=sin(t*.74)*4;
  // Two independently offset halves with a real negative-space cut.
  for(const side of [-1,1]){
    ctx.save();ctx.translate(side*(16+f),side*(21+f*.45));
    if(side<0)ctx.rotate(Math.PI);
    arc(0,0,253,.07,2.96,'#444956',.9);
    arc(0,0,238,.27,2.73,'#626979',.8);
    for(let i=0;i<48;i++){
      const a=.1+i*.061;
      const R=i%6===0?266:258;
      line(253*cos(a),253*sin(a),R*cos(a),R*sin(a),'#565d70',1);
    }
    sector(0,225,0,Math.PI,surface);
    const rot=.055*sin(.55*t+side);
    // Massive coral crescents, a slotted inner disc and engraved hatch cuts.
    sector(148,225,0,side===1?1.66+rot:2.43+rot,red);
    sector(148,225,(side===1?1.72:2.49)+rot,Math.PI,red);
    const hatchA=side===1?1.76+rot:.06;
    for(let i=0;i<(side===1?26:13);i++){
      const a=hatchA+i*.032;
      sector(147,226,a,a+.012,bg);
    }
    sector(132,139,.01,Math.PI-.01,red);
    sector(84,116,0,(side===1?2.66:1.28)+rot,red);
    sector(84,116,(side===1?2.77:1.38)+rot,Math.PI,side===1?ink:red);
    sector(0,72,0,Math.PI,red);
    sector(0,52,0,Math.PI,bg);
    if(side===1)sector(148,225,.48+rot,.52+rot,bg);
    else sector(148,225,1.91+rot,1.945+rot,bg);
    ctx.restore();
  }
  for(let i=0;i<26;i++){
    const s=i%2===0?1:-1;
    const x=s*(168+rand(i)*196)+sin(t*.7+i)*7;
    const y=(rand(i+33)-.5)*min(370,abs(x)*.82);
    if(abs(y)<23||hypot(x,y)<253)continue;
    const k=3+rand(i+9)**3*13;
    ctx.save();ctx.translate(x,y);ctx.rotate(i+t*.13);
    poly([-k,-k,k,0,-k,k],i%4===0?ink:red);ctx.restore();
  }
  for(let i=0;i<38;i++){
    const a=rand(i+75)*TAU,r=264+rand(i+45)*93;
    const x=cos(a)*r,y=sin(a)*r;
    if(abs(y)>251)continue;
    const k=i%6===0?4:1.65;
    diamond(x,y+sin(i+t)*4,k,i%3?red:ink);
  }
  // Speed lines share the same axis as the opening between the plates.
  const dx=38+sin(t*1.25)*13;
  line(-395,0,386,0,'#22e4d65c',.9);
  poly([-371,0,dx-14,-9,dx-14,9],aqua);
  for(let i=0;i<18;i++){
    const y=(i%2?1:-1)*(5+rand(i)*22);
    const x=dx-40-((rand(i+17)*316+t*45)%316);
    line(x,y,x-15-rand(i+51)*67,y,i%4?aqua:ink,i%5===0?2.7:.8);
  }
  for(let i=0;i<16;i++){
    const x=dx-55-((rand(i+5)*238+t*55)%238);
    diamond(x,(rand(i+78)-.5)*62,1+rand(i)*4,aqua);
  }
  ctx.translate(dx,0);ctx.rotate(.595);
  glow(101,.28);
  diamond(0,0,49,bg);diamond(0,0,41,aqua);
  diamond(0,0,21,bg);diamond(0,0,13,ink);
  for(let i=0;i<4;i++){
    ctx.rotate(Math.PI/2);poly([7,-51,30,-41,41,-30,51,-7],aqua);
  }
  ctx.restore();
}

// Telegraph against the recorded grid, including the faster offbeats in the
// climax. An aimed attack samples the player exactly once, at warning time.
const boundaries=[.22,.48,.78];
const phaseAt=t=>1+boundaries.filter(f=>t>=analysis.meta.duration*f).length;
// The analysis rounds the drop to milliseconds. Lock to its recorded beat.
const coreBeat=beats.findIndex(b=>b.t>=drop.t-B/2);
const coreStart=beatTime(coreBeat);
function compose(){
  const density=['standard','master','overclock'].indexOf(sdk.difficulty);
  const events=[];
  beats.forEach((b,i)=>{
    const tier=phaseAt(b.t), beat=b.beatInBar;
    const onset=onsets.filter(o=>abs(o.t-b.t)<.095).sort((a,b)=>b.strength-a.strength)[0];
    const band=onset?.band??(beat%2?'mid':'sub');
    function cue(type,lead=1,offbeat=false){
      const time=j=>offbeat?mix(beatTime(j),beatTime(j+1),.5):beatTime(j);
      events.push({...b,t:time(i),i,tier,band,type,density,warn:time(i-lead)});
    }
    if(i===beats.length-1)return;
    if(i>=coreBeat)cue('spiral',abs(b.t-reverseAt)<.01?2:1);
    if(beat===3)cue('aim',tier>=3?2:1);
    if(tier===1){
      if(beat!==3){
        if(i<3||beat===0||band==='sub')cue('ring');
        else cue(beat===2&&b.bar%2?'cross':'sweep',2);
      }
    }else if(tier===2){
      // Leave the first spiral alone for a beat, then start the two-beat warning.
      if((beat===0&&i!==coreBeat)||i===coreBeat+3)cue('prism',2);
      if(beat===1)cue('split');
      if(beat===2)cue(b.t>=drop.t?'fan':b.bar%2?'ring':'cross',2);
    }else{
      if(i%8===4)cue('well',2);
      if(beat===0)cue(b.bar%2?'prism':'cross',2);
      if(beat===2&&b.bar%2)cue('split');
      if(tier===4){
        // Interlock the half-beat answers with the main spiral.
        if(beat===1)cue('split',2);
        if(beat%2===0)cue(beat===0?'fan':'sweep',2,true);
        if(i===beats.length-2)cue('ring');
      }
    }
    if(i>=5 && (i%8===5&&density>=1 || i%8===1&&density===2))
      cue(tier===1?'sweep':tier===2?'fan':'ring',2);
  });
  return events.sort((a,b)=>a.warn-b.warn||a.t-b.t);
}

function schedule(event){
  const {i,t,bar,type,strength,band,warn,tier,density}=event;
  const cx=W/2,cy=H/2, side=bar%2?1:-1;
  const velocity=difficulty.speedMult*[0,1,1.04,1.08,1.19][tier];
  function add(kind,life,props){
    const w={kind,t,warn,end:t+life,...props};
    w.speed=(w.speed??0)*velocity;
    waves.push(w);
    return w;
  }
  if(type==='ring'){
    const a=i<3?i*2.1+.34:i*2.4;
    const offset=i<3?244:105+rand(i)*140;
    const x=cx+cos(a)*offset,y=cy+sin(a)*offset;
    const count=tier===1?4:5, step=TAU/count;
    const gap=(tier===1?.48:.39)-density*.028;
    const phase=i<3?a+Math.PI:i*1.41;
    add(type,1.95,{x,y,step,count,gap,phase,speed:205,width:16+strength*13});
  }
  if(type==='aim'||type==='cross'||type==='sweep'){
    const aim=type==='aim', vertical=bar%2===0;
    const axes=type==='cross'?[true,false]:[aim?vertical:!vertical];
    for(const v of axes){
      const length=v?H:W;
      const target=v?player.x:player.y;
      const start=aim?target:(v?W:H)*(.22+.56*rand(i+(v?12:43)));
      const along=v?player.y:player.x;
      const slot=aim?along+(along>length*.5?-202:202):length*(.19+.62*rand(i+21));
      const dir=aim?(bar%4<2?1:-1):(v?side:-side);
      add('beam',aim?.66:.63,{vertical:v,start,slot,dir,length,speed:aim?176:211,width:aim?26:19});
      if(aim && bar%2===1){
        const point=fieldPoint(v?start:along+side*80,v?along+side*80:start);
        spawnRisk(point.x,point.y,t-.32,720,1.45);
      }
    }
  }
  if(type==='prism'){
    const x=side>0?box.l+20:box.r-20,y=bar%4<2?box.t+22:box.b-22;
    const a=Math.atan2(player.y-y,player.x-x);
    add('prism',.32,{x,y,a,len:hypot(W,H),width:12+density*2});
    const point=fieldPoint(player.x+cos(a)*106,player.y+sin(a)*106);
    spawnRisk(point.x,point.y,t-.45,900,1.3);
  }
  if(type==='split'||type==='well'){
    const a=i*2.4,dist=type==='well'?146:96;
    const x=clamp(player.x+cos(a)*dist,box.l+64,box.r-64);
    const y=clamp(player.y+sin(a)*dist,box.t+64,box.b-64);
    if(type==='well'){
      add('well',beatTime(i+4)-t,{x,y,r:222,pull:velocity*137});
      return;
    }
    const split=beatTime(i+1);
    const parent=add('split',split-t,{x,y,a,r:26});
    for(let j=0;j<4;j++)add('shard',1.48,{x,y,a:a+j*Math.PI/2,r:9,
      speed:266,width:14,len:43,t:split,warn:t,parent});
    spawnRisk(x,y,split,1050,1.6);
  }
  if(type==='fan'){
    const x=(i+bar)%2?box.l:box.r,y=bar%2?box.t:box.b;
    const a=Math.atan2(player.y-y,player.x-x);
    for(let j=-2-density;j<=2+density;j++)
      add('shard',2.25,{x,y,a:a+j*.17,r:37,speed:327+rand(i)*72,width:14+strength*7,len:55});
  }
  if(type==='spiral'){
    const back=t>=reverseAt;
    for(let arm=0;arm<(back?2:1);arm++){
      const n=(arm?3:band==='sub'?6:4)+density;
      const heading=armAngle(t,arm),turn=back&&!arm?-1:1;
      const speed=arm?195:max(217+35*strength,(max(W,H)/2-140)/2.15);
      for(let j=0;j<n;j++){
        if(j===((bar+i)%n)&&n>4)continue;
        const a=heading+turn*(j-(n-1)/2)*.36;
        add('shard',arm?1.35:2.15,{x:cx,y:cy,a,arm,turn,
          r:132+12*(n-1-j),speed,width:arm?12:14+strength*5,len:arm?40:56+strength*17});
      }
    }
  }
}
function coreAngle(t){
  return .72+1.38*(min(t,reverseAt)-coreStart-max(0,t-reverseAt))-
    .55*max(0,t-analysis.meta.duration*boundaries[2]);
}
function armAngle(t,arm){
  return arm?2*coreAngle(reverseAt)-coreAngle(t)+Math.PI+.22:coreAngle(t);
}
function shardAngle(w,age){
  return w.a+(w.turn??0)*.32*max(0,age);
}

// The same world-space outlines feed telegraphs, solid ink, the planner and
// collision. Each ring slice is a single polygon, including its inner edge.
function shapes(w,time){
  const u=max(0,time-w.t)*w.speed;
  if(w.kind==='split'){
    const {x,y,r}=w;
    return [[x,y-r,x+r,y,x,y+r,x-r,y]];
  }
  if(w.kind==='prism'){
    const {x,y,a,len,width}=w,dx=cos(a),dy=sin(a);
    const u=x+dx*len,v=y+dy*len,s=dy*width,c=dx*width;
    return [[x-s,y+c,u-s,v+c,u+s,v-c,x+s,y-c]];
  }
  if(w.kind==='beam'){
    const pos=w.start+u*w.dir, r=w.width/2;
    const rect=(a,b)=>w.vertical?[pos-r,a,pos+r,a,pos+r,b,pos-r,b]:[a,pos-r,b,pos-r,b,pos+r,a,pos+r];
    return [rect(0,w.slot-SLOT),rect(w.slot+SLOT,w.length)];
  }
  if(w.kind==='shard'){
    const a=shardAngle(w,time-w.t),c=cos(a),s=sin(a),r=w.r+u,x=w.x+c*r,y=w.y+s*r;
    if(w.turn){
      // Curved heels open out into separated wedges as the arm unwinds.
      const half=min(.124,(w.width+u*.08)/r),p=[];
      for(let j=-2;j<=2;j++){
        const q=a+j*half/2;
        p.push(w.x+cos(q)*r,w.y+sin(q)*r);
      }
      // A swept leading edge distinguishes these from straight fan shards.
      for(let j=2;j>=-2;j--){
        const q=a+half*(w.turn*.32+j*.29),R=r+w.len*(.75+w.turn*j*.125);
        p.push(w.x+cos(q)*R,w.y+sin(q)*R);
      }
      return [p];
    }
    return [[x-s*w.width,y+c*w.width,x+c*w.len,y+s*w.len,x+s*w.width,y-c*w.width]];
  }
  const r=76+u, result=[];
  for(let k=0;k<w.count;k++){
    const a=w.phase+(k+w.gap*.5)*w.step;
    const span=w.step*(1-w.gap), n=Math.ceil(5+span*r/22), p=[];
    for(let j=0;j<=n;j++){
      const q=a+span*j/n;
      p.push(w.x+cos(q)*(r+w.width),w.y+sin(q)*(r+w.width));
    }
    for(let j=n;j>=0;j--){
      const q=a+span*j/n;
      p.push(w.x+cos(q)*r,w.y+sin(q)*r);
    }
    result.push(p);
  }
  return result;
}
function geometry(t){
  const list=[];
  if(t>=beats.at(-1).t)return list;
  for(const w of waves){
    if(t<w.t||t>=w.end||w.kind==='well')continue;
    for(const p of shapes(w,t)){
      let l=Infinity,r=-Infinity,b=-Infinity,top=Infinity;
      for(let i=0;i<p.length;i+=2){
        l=min(l,p[i]);r=max(r,p[i]);top=min(top,p[i+1]);b=max(b,p[i+1]);
      }
      list.push({p,l,r,b,top,w});
    }
  }
  return list;
}
function distance2(x,y,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay;
  const f=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1));
  return (x-ax-dx*f)**2+(y-ay-dy*f)**2;
}
const openAt=t=>cut && t>=cut.from && t<cut.until;
const covered=(x,y)=>distance2(x,y,cut.x,cut.y,cut.u,cut.v)<=SIZE*SIZE;
function inside(p,x,y){
  let odd=false;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    if((p[i+1]>y)!==(p[j+1]>y) && x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i]) odd=!odd;
  }
  return odd;
}
// In coordinates x+y, x-y the diamond is a box. Clip each polygon edge
// to that box. A convex cut covers an entire clipped edge iff it covers
// both endpoints. Check contained diamond corners for the remaining case.
function contact(list,x,y,r,t,graze=false,ignoreCut=false){
  const gap=!ignoreCut&&openAt(t);
  for(const {p,l,r:right,b,top} of list){
    if(x+r<l||x-r>right||y+r<top||y-r>b)continue;
    if(!graze){
      for(const [u,v] of [[x+r,y],[x-r,y],[x,y+r],[x,y-r]])
        if((!gap||!covered(u,v))&&inside(p,u,v))return true;
    }
    for(let j=p.length-2,i=0;i<p.length;j=i,i+=2){
      const ax=p[j],ay=p[j+1],dx=p[i]-ax,dy=p[i+1]-ay;
      if(graze){
        if(distance2(x,y,ax,ay,p[i],p[i+1])<=r*r)return true;
        continue;
      }
      let lo=0,hi=1;
      for(const sign of [-1,1]){
        const a=ax-x+sign*(ay-y),d=dx+sign*dy;
        if(abs(d)<1e-8){if(abs(a)>r)hi=-1;continue}
        const f=(-r-a)/d,g=(r-a)/d;
        lo=max(lo,min(f,g));hi=min(hi,max(f,g));
      }
      if(lo<=hi && (!gap||!covered(ax+dx*lo,ay+dy*lo)||!covered(ax+dx*hi,ay+dy*hi)))return true;
    }
  }
  return false;
}
function fieldPoint(x,y){
  return {x:clamp(x,box.l+32,box.r-32),y:clamp(y,box.t+50,box.b-36)};
}
function resetField(t,pos={x:W/2,y:H/2}){
  clock=t;nextWarning=0;scoredBeat=beats.filter(b=>b.t<=t).length-1;
  flecks=[];mult.style.transform=mult.style.color='';
  waves=[];fragments=[];risks=[];shocks=[];wells=[];cut=freeze=goal=cursor=touch=null;thinkAt=t;
  player={...fieldPoint(pos.x,pos.y),a:-.6,ready:t,immune:t,dash:null,lastHit:-10,trail:[],travel:0,repel:t};
  pending=false;keys.clear();finishTime=null;
  while(nextWarning<score.length && score[nextWarning].warn<=t){
    const e=score[nextWarning++];
    if(e.t+3>t)schedule(e);
  }
}
function burst(x,y,t,n,force=200,damage=false,color=null){
  for(let j=0;j<n;j++){
    const a=Math.random()*TAU,v=(.24+Math.random())*force;
    fragments.push({x,y,t,dx:v*cos(a),dy:v*sin(a),life:.24+Math.random()*.42,
      r:2+Math.random()*5,angle:a,c:color??(damage?(j%4?red:aqua):(j%3?aqua:red))});
  }
}
function nearest(t){
  let i=max(0,scoredBeat);
  if(i+1<beats.length&&abs(t-beatTime(i+1))<abs(t-beatTime(i))) i++;
  return i;
}
function startRun(assisted){
  run={assisted,grazes:0,cutPunches:0,passes:0,overdrives:0,shards:0,
    echoes:[],queued:false,lastChain:-Infinity,result:null};
  sdk.setRiskMultiplier(1);
}
function chain(i,points){
  const next=i-run.lastChain<=4?min(8,sdk.riskMultiplier*2):2;
  sdk.setRiskMultiplier(next);
  run.lastChain=i;
  sdk.recordSuccess(points,0);
}
function spawnRisk(x,y,t,points,life){
  risks.push({x,y,t,points,end:t+life});
}
function collect(t,moved){
  risks=risks.filter(item=>{
    if(t>=item.end)return false;
    if(t<item.t||!moved||t<player.immune)return true;
    const dx=player.x-item.x,dy=player.y-item.y;
    if(dx*dx+dy*dy>26**2)return true;
    run.shards++;
    sdk.recordSuccess(item.points,0);
    sdk.fx.playChime(run.shards%5,.08);
    burst(item.x,item.y,t,7,117,false,gold);
    return false;
  });
}
function queueShock(){
  if(sdk.state!=='playing'||sdk.autoPlay||run.echoes.length<3)return;
  if(scoredBeat>=0&&clock-beatTime(scoredBeat)<=cutWindow)detonate(clock);
  else run.queued=true;
}
// Each graze stores its path in a charge segment. Only the newest can
// punch a gap, but the last three paths all fire on the same beat.
function detonate(t){
  const sources=run.echoes.map((echo,i)=>({...echo,t,radius:i===2?SHOCK_RADIUS:134}));
  run.echoes=[];run.queued=false;run.overdrives++;
  shocks.push(...sources);
  if(cut)cut.detonated=true;
  sdk.fx.playDrum(67,.23);sdk.fx.playWhoosh(.19,.32);
  for(const s of sources){
    burst(s.x,s.y,t,9,205);burst(s.u,s.v,t,9,205);
  }
  for(const w of waves){
    if(t<w.t||t>=w.end||!['shard','split'].includes(w.kind))continue;
    const r=w.kind==='split'?0:w.r+(t-w.t)*w.speed+w.len*.38;
    const a=shardAngle(w,t-w.t);
    const sx=w.x+cos(a)*r,sy=w.y+sin(a)*r;
    if(!sources.some(s=>distance2(sx,sy,s.x,s.y,s.u,s.v)<=s.radius**2))continue;
    w.shattered=true;
    burst(sx,sy,t,8,180,false,gold);
    // One pickup per cluster keeps the warning silhouettes visible.
    const pos=fieldPoint(sx,sy);
    const nearby=risks.find(r=>r.t===t&&hypot(r.x-pos.x,r.y-pos.y)<59);
    if(nearby)nearby.points+=1500;
    else spawnRisk(pos.x,pos.y,t,1500,1.95);
    sdk.recordSuccess(180,0);
  }
  waves=waves.filter(w=>!w.shattered&&!w.parent?.shattered);
  // The blast gives a short escape even during the opening bar sweeps.
  player.immune=max(player.immune,t+.16);
  sdk.recordSuccess(620,0);
}
// A graze starts on the nearest coral edge. For a punch or return, follow
// that edge to the lip of the same capsule used by collision and clipping.
function creditFleck(list,x,y,t){
  let best=Infinity,origin={x,y,t};
  for(const {p} of list){
    for(let j=p.length-2,i=0;i<p.length;j=i,i+=2){
      const ax=p[j],ay=p[j+1],dx=p[i]-ax,dy=p[i+1]-ay;
      const f=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1));
      let u=ax+dx*f,v=ay+dy*f;
      if(openAt(t)){
        if(!covered(u,v))continue;
        const end=!covered(ax,ay)?0:!covered(p[i],p[i+1])?1:null;
        if(end===null)continue;
        let lo=f,hi=end;
        for(let k=0;k<13;k++){
          const mid=(lo+hi)/2;
          if(covered(ax+dx*mid,ay+dy*mid))lo=mid;else hi=mid;
        }
        u=ax+dx*hi;v=ay+dy*hi;
      }
      const dist=(x-u)**2+(y-v)**2;
      if(dist<best){best=dist;origin={x:u,y:v,t}}
    }
  }
  flecks.push(origin);
}
// Count a punch only when the visible mask actually severs live coral.
// A return through that missing piece is a separate, once-per-cut bonus.
function checkCut(list,t,moved){
  if(!openAt(t))return;
  if(!cut.punched){
    for(let j=0;j<=6;j++){
      const x=mix(cut.x,cut.u,j/6),y=mix(cut.y,cut.v,j/6);
      if(!contact(list,x,y,SIZE,t,true))continue;
      cut.punched=true;run.cutPunches++;
      sdk.recordSuccess(320,0);
      creditFleck(list,x,y,t);
      burst(x,y,t,9,120);sdk.fx.playSlash(.065);
      break;
    }
  }
  const i=nearest(t);
  if(cut.passed||!moved||player.dash||abs(t-beatTime(i))>cutWindow)return;
  if(covered(player.x,player.y)&&contact(list,player.x,player.y,SIZE/2,t,false,true)
      &&!contact(list,player.x,player.y,SIZE/2,t)){
    cut.passed=true;run.passes++;
    chain(i,760);sdk.fx.playChime(3,.1);burst(player.x,player.y,t,10,150);
    creditFleck(list,player.x,player.y,t);
  }
}
function gravity(x,y,t,dt,repel){
  let dx=0,dy=0;
  if(t>=repel)for(const well of wells){
    if(t<well.t||t>=well.end)continue;
    const vx=well.x-x,vy=well.y-y,d=hypot(vx,vy);
    const pull=well.pull*dt*clamp((well.r-d)/70)*(.72+.28*cos((t-well.t)*TAU/B))/max(18,d);
    dx+=vx*pull;dy+=vy*pull;
  }
  return {dx,dy};
}
function dash(a,t){
  const p=player;
  if(p.dash||t<p.ready)return;
  const i=nearest(t),delta=t-beatTime(i);
  const dest=fieldPoint(p.x+cos(a)*DASH,p.y+sin(a)*DASH);
  p.dash={x:p.x,y:p.y,u:dest.x,v:dest.y,t,beat:i,onBeat:abs(delta)<=cutWindow,marked:false};
  p.a=a;p.ready=beatTime(i+2)+min(0,delta);
  p.repel=t+B;
  for(const w of wells)if(t>=w.t&&t<w.end&&hypot(p.x-w.x,p.y-w.y)<w.r)w.repelled=t;
  sdk.fx.playWhoosh(.11,.14);
}
function stamp(d,t,list){
  d.marked=true;
  // One capsule for the preview, the live mask and the severed edges.
  // Its radius matches the point-to-segment test in covered().
  const a=Math.atan2(d.v-d.y,d.u-d.x);
  const rim=new Path2D();
  rim.arc(d.u,d.v,SIZE,a-Math.PI/2,a+Math.PI/2);
  rim.arc(d.x,d.y,SIZE,a+Math.PI/2,a+Math.PI*1.5);
  rim.closePath();
  const mask=new Path2D(rim);
  mask.rect(0,0,W,H);
  cut={...d,rim,mask,from:beatTime(d.beat+1),until:beatTime(d.beat+2)};
  run.grazes++;
  run.echoes.push({x:d.x,y:d.y,u:d.u,v:d.v,beat:d.beat});
  if(run.echoes.length>3)run.echoes.shift();
  chain(d.beat,480);
  creditFleck(list,player.x,player.y,t);
  freeze={x:player.x,y:player.y,until:t+.04};
  sdk.fx.playDrum(110,.16);
  burst(player.x,player.y,t,10,155);
  for(let j=1;j<=5;j++)burst(mix(d.x,d.u,j/6),mix(d.y,d.v,j/6),t,1,92);
}
function hurt(t){
  const p=player;
  sdk.recordMiss(25);p.lastHit=t;
  sdk.setRiskMultiplier(1);run.lastChain=-Infinity;
  const a=(sdk.health/25+1)*Math.PI/2+Math.PI/4;
  fragments.push({x:p.x+15*cos(a),y:p.y+15*sin(a),t,dx:148*cos(a),dy:148*sin(a),
    life:.51,r:10,angle:a,c:aqua});
  p.immune=t+beatTime(scoredBeat+2)-beatTime(scoredBeat);
  sdk.fx.playDamage(.15);
  burst(p.x,p.y,t,29,245,true);
  if(!sdk.health){
    sdk.pause();sdk.state='failed';finishTime=performance.now()/1000;
  }
}

// Look ahead through already announced shapes. Compare walking paths against
// dashes, rewarding a close pass only if the landing and exit are clear.
function pilot(t){
  const p=player;
  const beat=beatTime(nearest(t));
  const ready=t>=p.ready && t>=beat && t<=beat+cutWindow;
  if(t<thinkAt && !ready)return;
  thinkAt=t+.05;
  // Sample both sides of discontinuities. A bar can still catch the
  // diamond in the last few milliseconds before its ink disappears.
  const samples=new Set([1/120]);
  for(let j=1;j<=20;j++)samples.add(j<=5?j*DURATION/5:DURATION+(j-5)*.036);
  for(const w of waves){
    for(const dt of [w.t-t,w.end-t-.001])if(dt>0&&dt<.68)samples.add(dt);
  }
  const beforeFinale=beats.at(-1).t-t-.001;
  if(beforeFinale>0&&beforeFinale<.68)samples.add(beforeFinale);
  const forecast=[...samples].sort((a,b)=>a-b).map(dt=>({dt,list:geometry(t+dt)}));
  let best=-Infinity,choice;
  const target=t*.86;
  const loot=sdk.health>50 && risks.filter(r=>r.t<=t&&r.end>t+.12&&hypot(r.x-p.x,r.y-p.y)<260)
    .sort((a,b)=>b.points-a.points)[0];
  const tx=loot?.x??W/2+cos(target)*242,ty=loot?.y??H/2+sin(target)*213;
  // Only spend a dash off-beat when every walk collides before the next
  // escape. These emergency dashes use exactly the manual cooldown.
  // Widen the search after damage and save the last petal for survival.
  const directions=sdk.health===25?48:sdk.health===50?32:16;
  for(let k=-1;k<directions*2;k++){
    if(k===directions&&!ready&&(t<p.ready||best>-1080))break;
    const jump=k>=directions,a=k*TAU/directions,dx=cos(a),dy=sin(a);
    let score=k===-1?-32:cos(p.a-a)*18,close=false;
    let x,y,offsetX=0,offsetY=0,previous=0;
    const landing=jump?fieldPoint(p.x+dx*DASH,p.y+dy*DASH):p;
    for(const {dt,list} of forecast){
      const flying=jump && dt<DURATION;
      const distance=k<0?0:jump?max(0,dt-DURATION)*RUN:dt*RUN;
      if(!jump&&wells.length){
        const force=gravity(x??p.x,y??p.y,t+dt,dt-previous,p.repel);
        offsetX+=force.dx;offsetY+=force.dy;
      }
      previous=dt;
      if(flying){
        x=mix(p.x,landing.x,dt/DURATION);y=mix(p.y,landing.y,dt/DURATION);
        if(ready && !close && !openAt(t+dt) && contact(list,x,y,SIZE,t+dt,true))close=true;
        continue;
      }
      ({x,y}=fieldPoint(landing.x+dx*distance+offsetX,landing.y+dy*distance+offsetY));
      if(t+dt<p.immune)continue;
      if(contact(list,x,y,SIZE/2+1,t+dt)){
        score-=2450-2900*dt;break;
      }
      if(contact(list,x,y,SIZE/2+10,t+dt))score-=dt<.24?48:24;
      else if(contact(list,x,y,SIZE/2+22,t+dt))score-=10;
    }
    score-=hypot(x-tx,y-ty)*(loot?.69:.33);
    const edge=min(x-box.l,box.r-x,y-box.t,box.b-y);
    score-=max(0,92-edge)*.9;
    if(jump)score+=close?(sdk.health===25?0:sdk.health===50?95:195):-180;
    if(score>best){best=score;choice={a,jump,stop:k<0}}
  }
  goal=choice;
  if(goal.jump)dash(goal.a,t);
}
function steering(){
  const dx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  const dy=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
  if(dx||dy)return {a:Math.atan2(dy,dx),dist:Infinity};
  if(cursor){
    const x=cursor.x-player.x,y=cursor.y-player.y,d=hypot(x,y);
    if(d>2)return {a:Math.atan2(y,x),dist:d};
  }
  return {a:player.a,dist:0};
}
function step(t,dt){
  const p=player;
  while(nextWarning<score.length&&score[nextWarning].warn<=t)schedule(score[nextWarning++]);
  waves=waves.filter(w=>w.end>t);
  wells=waves.filter(w=>w.kind==='well');
  shocks=shocks.filter(s=>t-s.t<.44);
  while(scoredBeat+1<beats.length && beatTime(scoredBeat+1)<=t){
    scoredBeat++;
    if(scoredBeat-run.lastChain>4)sdk.setRiskMultiplier(1);
    if(run.echoes.length===3 && (run.queued || sdk.autoPlay&&cut&&t>=cut.from)){
      detonate(t);
    }
    if(scoredBeat>0 && p.travel>SIZE && t>=p.immune)sdk.recordSuccess(90,0);
    p.travel=0;
    if(scoredBeat===beats.length-1){
      for(const w of waves)if(w.kind==='ring'){
        for(const path of shapes(w,t))for(let j=0;j<path.length;j+=8)
          burst(path[j],path[j+1],t,2,265);
      }
      waves=[];burst(p.x,p.y,t,44,315);sdk.fx.playChime(4,.1);
    }
  }
  if(cut && t>=cut.until)cut=null;
  if(!p.dash && sdk.autoPlay)pilot(t);
  const command=sdk.autoPlay?{a:goal?.a??p.a,dist:goal?.stop?0:Infinity}:steering();
  if(!sdk.autoPlay&&pending){
    dash(command.a,t);
    if(pending==='tap')cursor=null;
  }
  pending=false;
  const oldX=p.x,oldY=p.y;
  const d=p.dash;
  const list=geometry(t);
  if(d){
    const u=clamp((t-d.t)/DURATION);
    p.x=mix(d.x,d.u,u);p.y=mix(d.y,d.v,u);
    if(d.onBeat&&!d.marked && !openAt(t) && hypot(d.u-d.x,d.v-d.y)>SIZE && contact(list,p.x,p.y,SIZE,t,true))stamp(d,t,list);
    if(u===1){p.dash=null;thinkAt=t}
  }else{
    const dist=min(RUN*dt,command.dist);
    if(dist>0){
      p.a=command.a;
      Object.assign(p,fieldPoint(p.x+dist*cos(p.a),p.y+dist*sin(p.a)));
    }
    if(wells.length){
      const force=gravity(p.x,p.y,t,dt,p.repel);
      Object.assign(p,fieldPoint(p.x+force.dx,p.y+force.dy));
    }
    if(t>=p.immune && contact(list,p.x,p.y,SIZE/2,t))hurt(t);
  }
  if(!sdk.health)return;
  const moved=(!!d||command.dist>0)&&(p.x!==oldX||p.y!==oldY);
  if(moved)p.travel+=hypot(oldX-p.x,oldY-p.y);
  checkCut(list,t,moved);
  collect(t,moved);
  if(!p.trail.length || t-p.trail.at(-1).t>.013)p.trail.push({x:p.x,y:p.y,t,dash:!!d});
  p.trail=p.trail.filter(dot=>t-dot.t<.19);
  fragments=fragments.filter(f=>t-f.t<f.life);
}
function advance(t){
  // Substep against song time so fast shards cannot tunnel on a slow frame.
  while(clock<t && sdk.state==='playing'){
    const next=min(t,clock+1/120);
    step(next,next-clock);clock=next;
  }
}
function renderCore(t,pulse){
  if(t<drop.preBuildStart)return;
  const lock=smooth((t-drop.preBuildStart)/(drop.t-drop.preBuildStart))*(1-smooth((t-beatTime(beats.length-2))/B));
  ctx.save();ctx.translate(W/2,H/2);ctx.rotate(coreAngle(t));
  ctx.globalAlpha=lock;
  // The slotted dial changes handedness with the second drop.
  arc(0,0,119,0,TAU,'#43495b',1);
  for(let i=0;i<48;i++){
    const a=i*TAU/48;
    if(i%12<2)continue;
    sector(114, i%4===0?126:120,a,a+.019,muted);
  }
  for(let k=0;k<4;k++){
    const a=k*Math.PI/2;
    sector(109,114,a+.09,a+.62,muted);
  }
  const dist=3+(1-lock)*234;
  for(let k=0;k<4;k++){
    ctx.rotate(Math.PI/2);ctx.save();ctx.translate(dist,dist);
    sector(0,103,0,Math.PI/2,'#282d3b');
    sector(76,94,.015,1.548,bg);
    sector(78,92,.08,1.4,'#3c4354');
    for(let j=0;j<5;j++)sector(77,93,1+j*.08,1.028+j*.08,bg);
    for(let j=0;j<7;j++)sector(52,68,j*.202+.02,j*.202+.086,'#343a4a');
    ctx.restore();
  }
  if(t>=drop.t){
    for(let arm=0;arm<(t>=reverseAt-B?2:1);arm++){
      ctx.save();ctx.rotate(armAngle(t,arm)-coreAngle(t));
      sector(89,124,-.145,.145,bg);
      sector(96,121,-.096,.096,red);
      sector(111,122,-.07,.07,pulse>.6?ink:'#ffa5b7');
      ctx.restore();
    }
  }
  ctx.translate(8*(1-lock),-190*(1-lock));ctx.rotate(.785);
  ctx.fillStyle=bg;ctx.fillRect(-39,-39,78,78);
  ctx.fillStyle='#343a4a';ctx.fillRect(-26,-26,52,52);
  ctx.fillStyle=bg;ctx.fillRect(-21,-21,42,42);
  disk(0,0,7,muted);
  ctx.restore();
}
function arrow(x,y,a,r,color){
  const c=cos(a)*r,s=sin(a)*r;
  poly([x+c,y+s,x-c*.5-s,y-s*.5+c,x-c*.5+s,y-s*.5-c],color);
}
function warning(w,t,paths){
  const progress=clamp((t-w.warn)/(w.t-w.warn));
  // Fine dotted outlines are two beats out. Only the longer dashes
  // will turn solid on the next beat and can meet the armed cut.
  const imminent=w.t-t<=B+.005;
  const near=paths.some(path=>path.some((x,j)=>{
    if(j%2)return false;
    const k=(j+2)%path.length;
    return distance2(player.x,player.y,x,path[j+1],path[k],path[k+1])<165**2;
  }));
  ctx.save();ctx.globalAlpha=near?1:.72+.28*progress;
  ctx.setLineDash(imminent?[9,5]:[4,7]);ctx.lineDashOffset=-18*progress;
  for(const path of paths){
    poly(path,bg,near?5:4);
    poly(path,near?'#ff7897':'#ff507d',near?2.9:2.2);
  }
  ctx.setLineDash([]);
  if(w.kind==='prism'){
    diamond(w.x,w.y,19,bg);diamond(w.x,w.y,15,red);diamond(w.x,w.y,8,bg);
    for(let j=0;j<3;j++){
      const d=32+j*18+progress*18;
      arrow(w.x+cos(w.a)*d,w.y+sin(w.a)*d,w.a,6,'#ff7796');
    }
  }else if(w.kind==='split'){
    cross(w.x,w.y,8,'#ff7796');
  }else if(w.kind==='beam'){
    // Continuous lips distinguish the walk-through slot from the dashes.
    for(const s of [-1,1]){
      const e=w.slot+s*SLOT, a=w.start-w.width/2, b=w.start+w.width/2;
      if(w.vertical)line(a,e,b,e,red,3.5);
      else line(e,a,e,b,red,3.5);
    }
    const pos=w.start+w.dir*(w.width/2+10+progress*9);
    for(let i=49;i<w.length;i+=68){
      if(abs(i-w.slot)<SLOT)continue;
      arrow(w.vertical?pos:i,w.vertical?i:pos,(w.vertical?0:Math.PI/2)+(w.dir<0?Math.PI:0),5.4,'#ff6084');
    }
  }else if(w.kind==='ring'){
    for(let k=0;k<w.count;k++){
      const a=w.phase+(k+.5)*w.step,r=87+w.width+progress*9;
      arrow(w.x+r*cos(a),w.y+r*sin(a),a,4.3,red);
    }
  }else{
    const r=w.r+w.len+12+progress*9;
    arrow(w.x+cos(w.a)*r,w.y+sin(w.a)*r,w.a,5.4,'#ff6084');
  }
  ctx.restore();
}
function slotMarks(w,t){
  // A pair of printed slashes travels with each walkable end. Leave a
  // solid coral lip so the marks can't be mistaken for another opening.
  const pos=w.start+w.dir*(t-w.t)*w.speed;
  const half=w.width*.34;
  for(const side of [-1,1]){
    const end=w.slot+side*SLOT;
    for(const offset of [12,21]){
      const at=end+side*offset;
      if(w.vertical)line(pos-half,at+4,pos+half,at-4,'#9d1e46',3);
      else line(at-4,pos+half,at+4,pos-half,'#9d1e46',3);
    }
  }
}
function drawCut(t,edges){
  if(!cut)return;
  const {x,y,u,v}=cut;
  const open=openAt(t);
  ctx.save();
  if(open){
    ctx.lineCap='round';
    line(x,y,u,v,'#22e4d631',SIZE*2);
    const left=clamp((cut.until-t)/(cut.until-cut.from));
    if(cut.detonated)line(x,y,u,v,'#22e4d631',SIZE*2);
    ctx.lineWidth=1.5;ctx.strokeStyle='#22e4d68c';ctx.stroke(cut.rim);
    line(x,y,u,v,'#22e4d64a',2);
    line(x,y,mix(x,u,left),mix(y,v,left),aqua,2.5);
  }else{
    const phase=clamp((t-beatTime(cut.beat))/(cut.from-beatTime(cut.beat)));
    const len=hypot(u-x,v-y);
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(v-y,u-x));
    for(const [color,width] of [[bg,10],[aqua,5]]){
      line(0,0,len,0,color,width);
      for(const end of [0,len])for(const offset of [0,8]){
        const at=end+(end?-offset:offset);
        line(at-5,12,at+5,-12,color,width-1);
      }
    }
    ctx.restore();
    for(const q of [phase/2,1-phase/2])diamond(mix(x,u,q),mix(y,v,q),5.5,ink);
  }
  // Print two parallel marks into live coral only, on both sides of a gap.
  if(open)ctx.clip(cut.mask,'evenodd');
  for(const path of edges){
    ctx.save();outline(path);ctx.clip();
    for(const [width,color] of [[24,bg],[20,aqua],[14,bg],[8,aqua]]){
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(cut.rim);
    }
    ctx.restore();
  }
  ctx.restore();
}
function drawWell(w,t){
  const age=t-w.t,live=age>=0;
  const repelled=t-w.repelled<B;
  const c=repelled?aqua:live?'#ff688e':'#b45a79';
  ctx.save();ctx.translate(w.x,w.y);
  ctx.globalAlpha=live?.8:.56;
  ctx.rotate(reduce?0:t*.6);
  for(let j=0;j<3;j++){
    const phase=((age/B+j/3)%1+1)%1;
    const r=16+(w.r-16)*(repelled?phase:1-phase);
    ctx.globalAlpha=(live?.55:.3)*sin(phase*Math.PI);
    ctx.setLineDash([4,10]);arc(0,0,r,0,TAU,c,1.8);ctx.setLineDash([]);
  }
  ctx.globalAlpha=live?.96:.63;
  for(let j=0;j<6;j++){
    ctx.rotate(TAU/6);
    const r=43+(reduce?0:10*cos(age*TAU/B));
    arrow(r,0,repelled?0:Math.PI,6,c);
    sector(14,21,.06,.8,c);
  }
  ctx.restore();
}
function drawEchoes(){
  // Hairline seams have no safe area. Reserve the bright, broad capsule
  // for a gap that is actually open.
  for(const e of run.echoes){
    if(e.beat===cut?.beat)continue;
    ctx.save();
    ctx.translate(e.x,e.y);ctx.rotate(Math.atan2(e.v-e.y,e.u-e.x));
    const len=hypot(e.u-e.x,e.v-e.y);
    line(0,0,len,0,'#22e4d65e',1.5);
    for(const x of [0,len])line(x-2,4,x+2,-4,'#22e4d6aa',2.7);
    ctx.restore();
  }
}
function drawRisk(t){
  for(const item of risks){
    if(t<item.t||t>=item.end)continue;
    const r=item.points>=1500?12:10;
    ctx.save();ctx.translate(item.x,item.y);
    ctx.globalAlpha=clamp((item.end-t)*4);
    ctx.rotate(reduce?0:.2*sin(t*6));
    diamond(0,0,r+4,bg);diamond(0,0,r,gold);diamond(0,0,r*.43,bg);
    for(const s of [-1,1])line(s*(r+2),0,s*(r+6),0,gold,2);
    ctx.restore();
  }
  for(const s of shocks){
    const f=clamp((t-s.t)/.44);
    ctx.save();ctx.globalAlpha=1-f;
    ctx.lineCap='round';
    line(s.x,s.y,s.u,s.v,ink,12*(1-f));
    ctx.translate(s.x,s.y);ctx.rotate(Math.atan2(s.v-s.y,s.u-s.x));
    const len=hypot(s.u-s.x,s.v-s.y);
    for(let j=0;j<2;j++){
      const r=SIZE+(s.radius-SIZE)*(1-(1-f)**(j?2:3));
      ctx.beginPath();ctx.arc(len,0,r,-Math.PI/2,Math.PI/2);
      ctx.arc(0,0,r,Math.PI/2,1.5*Math.PI);ctx.closePath();
      ctx.strokeStyle=j?ink:aqua;ctx.lineWidth=j?2:7;ctx.stroke();
    }
    ctx.restore();
  }
}
function drawCharge(phase,snap){
  // The three lower arcs are stored energy. The pair above mirrors the corners.
  for(let j=0;j<3;j++){
    const a=.14+j*.98,b=a+.88;
    arc(0,0,31,a,b,bg,7);
    arc(0,0,31,a,b,j<run.echoes.length?(run.queued?ink:gold):'#596177',run.echoes.length===3?4.5:3);
  }
  for(let j=0;j<2;j++){
    const x=-12+j*12,y=-30,f=clamp(phase*2-j);
    line(x,y,x+9,y-15,bg,10);
    line(x,y,x+9,y-15,'#68728a',5.5);
    if(f>0)line(x,y,x+9*f,y-15*f,aqua,5.5);
    if(snap>0){
      ctx.save();ctx.globalAlpha*=snap;
      line(x,y,x+9,y-15,ink,6);diamond(x+9,y-15,5,ink);ctx.restore();
    }
  }
}
function drawLive(t,edges,open){
  // Paint wedges last. Clip their keyline to the actual ink of each bar,
  // including the free slot and the live cut, so no false exit appears.
  const bars=new Path2D(),wedges=[];
  for(const w of waves){
    if(t<w.t||t>=w.end||w.kind==='well')continue;
    const paths=shapes(w,t);
    for(const path of paths){
      if(w.kind==='shard'){wedges.push(path);continue}
      poly(path,red);
      if(w.kind==='beam'||w.kind==='prism'){
        bars.moveTo(path[0],path[1]);
        for(let j=2;j<path.length;j+=2)bars.lineTo(path[j],path[j+1]);
        bars.closePath();
      }
    }
    if(w.kind==='beam')slotMarks(w,t);
    if(w.kind==='split'){
      diamond(w.x,w.y,14,bg);diamond(w.x,w.y,7,red);
    }
    if(open)edges.push(...paths);
  }
  for(const path of wedges)poly(path,red);
  if(wedges.length){
    ctx.save();ctx.clip(bars);ctx.lineJoin='round';
    for(const path of wedges)poly(path,bg,2.2);
    ctx.restore();
  }
}
function drawPlayer(t,pulse,phase,snap){
  const p=player;
  for(const dot of p.trail){
    const f=1-(t-dot.t)/.19;
    ctx.globalAlpha=clamp(f)*(dot.dash?.64:.33);
    diamond(dot.x,dot.y,(dot.dash?12:7)*f,aqua);
  }
  ctx.globalAlpha=1;
  ctx.save();
  if(freeze&&t<freeze.until+.05){
    const follow=smooth((t-freeze.until)/.05);
    ctx.translate(mix(freeze.x,p.x,follow),mix(freeze.y,p.y,follow));
  }else ctx.translate(p.x,p.y);
  glow(72,.17+.11*pulse);
  if(t<p.immune)ctx.globalAlpha=.81+.19*cos((t-p.lastHit)*36);
  if(p.dash){
    ctx.rotate(p.a);
    const s=sin(Math.PI*clamp((t-p.dash.t)/DURATION));
    if(!reduce)ctx.scale(1+.32*s,1-.17*s);
    ctx.rotate(-p.a);
  }
  const r=19+(reduce?0:1.5*snap);
  diamond(0,0,26,bg);diamond(0,0,14,aqua);diamond(0,0,9,bg);
  if(t>=p.ready)diamond(0,0,6.5,aqua);
  for(let k=0;k<4;k++){
    ctx.rotate(Math.PI/2);
    if(k<sdk.health/25)poly([3,21,21,3,19,14,14,19],aqua);
    else line(5,20,20,5,muted,1.4);
    line(0,r,r,0,snap>.48?ink:'#6f788d',1.6);
  }
  drawCharge(phase,snap);
  ctx.restore();
}
function drawFlecks(t){
  if(!flecks.length)return;
  const rect=mult.getBoundingClientRect();
  const x=(rect.left+rect.width/2)/scale,y=(rect.top+rect.height/2)/scale;
  const travel=reduce?0:.32;
  let flash=0;
  for(const f of flecks){
    const age=t-f.t;
    if(age>=travel){
      flash=max(flash,1-smooth((age-travel)/.22));
      continue;
    }
    const q=age/travel;
    ctx.save();ctx.translate(mix(f.x,x,q)+44*sin(Math.PI*q),mix(f.y,y,q));
    ctx.rotate(Math.atan2(y-f.y,x-f.x+44*Math.PI*cos(Math.PI*q)));
    poly([-22,0,0,-8,11,0,0,8],bg);
    poly([-17,0,0,-6,8,0,0,6],gold);diamond(0,0,3,ink);
    ctx.restore();
  }
  if(flash){
    ctx.save();ctx.globalAlpha=flash;
    for(const side of [-1,1])diamond(x+side*(rect.width/scale*.8+9),y,5*flash,gold);
    ctx.restore();
  }
  mult.style.color=flash?gold:'';
  mult.style.transform=flash&&!reduce?'scale('+(1+.65*flash)+')':'';
  flecks=flecks.filter(f=>t-f.t<travel+.22);
}
function drawField(t){
  const pulse=sdk.beatPulse;
  const elapsed=t-beatTime(scoredBeat);
  const phase=clamp(elapsed/(beatTime(scoredBeat+1)-beatTime(scoredBeat)));
  const snap=scoredBeat<0?0:1-smooth((elapsed-.035)/.085);
  const {l,r,t:top,b}=box;
  ctx.save();
  ctx.beginPath();ctx.rect(l,top,r-l,b-top);ctx.clip();
  ctx.fillStyle='#12151d';ctx.fillRect(l,top,r-l,b-top);
  for(let x=W/2%46;x<W;x+=46)for(let y=H/2%46;y<H;y+=46){
    ctx.fillStyle='#303541';ctx.fillRect(x,y,1.7,1.7);
  }
  for(let k=0;k<4;k++){
    const x=k%2?r:l,y=k<2?top:b;
    ctx.save();ctx.translate(x,y);ctx.scale(k%2?-1:1,k<2?1:-1);
    sector(0,106+pulse*6,0,1.571,surface);
    for(let i=0;i<6;i++){
      const a=.07+i*.105,fill=clamp(phase*6-i);
      sector(68,103,a,a+.066,'#343a4a');
      if(fill)sector(68,68+35*fill,a,a+.066,'#abb4c8');
      if(snap){
        ctx.globalAlpha=snap;sector(66,108,a,a+.066,ink);ctx.globalAlpha=1;
      }
    }
    ctx.restore();
  }
  renderCore(t,pulse);
  if(t>=reverseAt-2*B && t<reverseAt){
    ctx.save();ctx.translate(W/2,H/2);ctx.setLineDash([5,6]);
    arc(0,0,144,-2.8,1.7,ink,1.6);ctx.setLineDash([]);
    arrow(144*cos(-2.8),144*sin(-2.8),-2.8-Math.PI/2,7,ink);
    ctx.restore();
  }
  drawEchoes();
  for(const w of wells)drawWell(w,t);
  const edges=[],open=openAt(t);
  for(const w of waves)if(t>=w.warn&&t<w.t&&w.kind!=='well'){
    const paths=shapes(w,w.t);
    warning(w,t,paths);
  }
  ctx.save();
  if(open)ctx.clip(cut.mask,'evenodd');
  drawLive(t,edges,open);
  ctx.restore();
  drawCut(t,edges);
  drawRisk(t);
  for(const f of fragments){
    const age=t-f.t,life=clamp(1-age/f.life);
    ctx.save();ctx.globalAlpha=life;ctx.translate(f.x+f.dx*age,f.y+f.dy*age+age*age*85);
    ctx.rotate(f.angle+age*7);
    if(f.c===aqua||f.c===gold)diamond(0,0,f.r*life,f.c);
    else arrow(0,0,0,f.r*life,f.c);
    ctx.restore();
  }
  if(sdk.health)drawPlayer(t,pulse,phase,snap);
  ctx.restore();
  ctx.strokeStyle=clock-player.lastHit<.19?red:'#393f4e';ctx.lineWidth=1.2;
  ctx.strokeRect(l,top,r-l,b-top);
  for(const x of [l,r])for(const y of [top,b])cross(x,y,5,ink);
  if(sdk.state==='playing')drawFlecks(t);
  const progress=clamp(t/analysis.meta.duration);
  line(l,H-16,r,H-16,'#393e4b',2);
  line(l,H-16,mix(l,r,progress),H-16,aqua,2);
  for(const boundary of boundaries){
    const x=mix(l,r,boundary);
    line(x,H-19,x,H-13,boundary<=progress?aqua:muted,1.4);
  }
}

const startButton=$('#ba-start-btn'),pauseButton=$('#pause'),autoButton=$('#auto');
const title=$('h1'), heading=$('h2'),panel=$('#panel');
const zh=sdk.lang==='zh';
const tr=(en,cn)=>zh?cn:en;
const ended=()=>sdk.state==='failed'||sdk.state==='finished';
const levels=[...document.querySelectorAll('#levels button')];
const points=$('#points'),mult=$('#mult'),shockButton=$('#shock');
function updateBest(){
  const best=sdk.getBestRecord();
  $('#best span').textContent=tr('Personal best','个人最佳');
  $('#best b').textContent=best?best.score.toLocaleString()+'  ·  '+best.grade:'—';
  for(const button of levels)
    button.setAttribute('aria-pressed',String(button.dataset.diff===sdk.difficulty));
}
for(const button of levels)button.onclick=()=>{
  if(sdk.state==='ready'||ended()){
    setDifficulty(button.dataset.diff);
    updateBest();
  }
};
setDifficulty(sdk.difficulty);
if(zh){
  ['评级','最高倍率','擦弹','破口'].forEach((label,i)=>document.querySelectorAll('#results span')[i].textContent=label);
  $('#touch').textContent='拖动移动  /  轻触冲刺  /  点击金环超载';
  $('#auto span').textContent='自动演示';
}
function finishRun(){
  if(run.result)return;
  // Evaluate once, before a replay or a different difficulty can change the SDK.
  const {grazes,cutPunches,passes,overdrives,shards}=run;
  // Walking also counts as SDK hits, so raw accuracy alone would give
  // almost every survivor an S. Reward both remaining petals and technique.
  const mastery=66+sdk.health*.16+min(12,grazes*.5)+min(6,cutPunches*.5);
  const grade=sdk.computeGrade(min(mastery,sdk.getAccuracy()),sdk.health>0);
  const stats={grade,grazes,cutPunches,passes,overdrives,shards};
  const saved=run.assisted?null:sdk.saveRunRecord(stats);
  run.result={difficulty:sdk.difficulty,newBest:saved?.isNewBest,grade};
  $('#grade').textContent=grade;
  $('#peak').textContent='×'+sdk.peakMultiplier;
  $('#grazes').textContent=grazes;
  $('#punches').textContent=cutPunches;
}
function updateReadout(){
  const value=sdk.score.toLocaleString(),factor='×'+sdk.riskMultiplier;
  if(points.textContent!==value)points.textContent=value;
  if(mult.textContent!==factor)mult.textContent=factor;
  shockButton.disabled=sdk.autoPlay||run.echoes.length<3||run.queued;
}
function displayState(){
  if(ended()&&!run.result)finishRun();
  $('#levels').hidden=$('#best').hidden=sdk.state==='paused';
  $('#results').hidden=!ended();
  if(sdk.state==='ready'||ended())updateBest();
  const state=sdk.state,paused=state==='paused';
  document.body.dataset.state=state;
  panel.hidden=$('footer').hidden=state==='playing';
  title.hidden=paused||ended();heading.hidden=!title.hidden;
  pauseButton.hidden=ended();
  pauseButton.setAttribute('aria-label',paused?'Resume (P)':'Pause (P)');
  $('#pause path').setAttribute('d',paused?'M3 1v16L17 9Z':'M3 2h4v14H3zm8 0h4v14h-4z');
  $('#caption').textContent=title.hidden?manifest.title:tr('Rhythm survival','节奏生存');
  heading.textContent=paused?tr('Paused','已暂停'):state==='failed'?tr('Cut short','挑战失败'):tr('Survived','成功突围');
  if(ended()){
    const status=run.assisted?tr('Practice','练习'):run.result.newBest?tr('New best','新纪录'):manifest.title;
    $('#caption').textContent=status+'  /  '+run.result.difficulty;
  }
  $('#description').textContent=paused?
    tr('Dash as both slashes flash. Graze coral, then slip through your cut on the next beat. Three grazes charge Overdrive. Press E, Shift or right-click to blast on the beat and collect gold.',
       '双斜杠闪亮时冲刺擦过红色弹幕，下一拍穿过青色缺口。擦弹三次后按 E、Shift 或右键，在拍点引爆切痕并收集金色碎片。'):
    ended()?sdk.score.toLocaleString()+tr(' pts   ·   ',' 分   ·   ')+clamp(clock,0,analysis.meta.duration).toFixed(1)+tr(' s   ·   ',' 秒   ·   ')+run.overdrives+tr(' overdrives',' 次超载'):
    (zh?manifest.taglineZh:manifest.tagline);
  $('#ba-start-btn span').textContent=paused?tr('Resume','继续'):ended()?tr('Play again','再来一次'):tr('Start game','开始游戏');
  autoButton.setAttribute('aria-pressed',String(sdk.autoPlay));
}
function clearInput(){
  keys.clear();cursor=touch=null;pending=false;
}

// The SDK clock and the source share the same origin, including the silent
// pickup. Web Audio cannot start with a negative buffer offset.
const pickup=beatTime(-1);
let resuming=false,seeking=false;
sdk.on('start',t=>{
  if(seeking)return;
  if(!resuming && t===0)t=pickup;
  if(t<0){
    const ac=sdk.audioCtx;
    sdk.songTime=sdk.pauseSongTime=t;
    sdk.fallbackStart=performance.now()/1000-t;
    if(!sdk.useSyntheticClock && ac && sdk.audioBuffer){
      sdk.audioSource.stop();sdk.audioSource.disconnect();
      const source=ac.createBufferSource();
      source.buffer=sdk.audioBuffer;source.connect(sdk.analyser);
      sdk.startCtxTime=ac.currentTime-t;
      source.start(sdk.startCtxTime);sdk.audioSource=source;
    }
  }
  if(!resuming){
    startRun(sdk.autoPlay||t>0);
    resetField(t);
    if(t>0)player.immune=t+.18;
    sdk.nextBeatIdx=scoredBeat+1;
    sdk.nextDropIdx=analysis.drops.filter(d=>d.t<t).length;
    sdk.beatPulse=sdk.dropPulse=0;
  }
  displayState();
});
sdk.on('pause',()=>{clearInput();if(sdk.health)displayState()});
sdk.on('seek',t=>{
  startRun(true);
  resetField(t);
  // Allow a short reacquisition window when seeking into an active volley.
  if(t>0)player.immune=t+.18;
  sdk.beatPulse=sdk.dropPulse=0;
  displayState();
});
sdk.on('drop',()=>{ if(player)burst(W/2,H/2,drop.t,36,300,true) });
const resumeSDK=sdk.resume.bind(sdk), seekSDK=sdk.seek.bind(sdk);
sdk.resume=async()=>{
  if(sdk.state!=='paused')return;
  resuming=true;
  try{await resumeSDK()}finally{resuming=false}
};
sdk.seek=t=>{
  if(ended()){sdk.state='paused';sdk.health=100}
  seeking=true;
  try{seekSDK(t)}finally{seeking=false}
};
function togglePause(){
  if(sdk.state==='playing')sdk.pause();
  else if(sdk.state==='paused')sdk.resume();
}
function primary(){
  if(sdk.state==='ready')sdk.start(sdk.songTime);
  else if(sdk.state==='paused')sdk.resume();
  else if(ended())sdk.restart();
  else if(sdk.state==='playing'&&!sdk.autoPlay)pending=true;
}
function setAuto(value){
  if(value&&run&&!ended())run.assisted=true;
  sdk.autoPlay=Boolean(value);clearInput();goal=null;thinkAt=clock??0;
  autoButton.setAttribute('aria-pressed',String(sdk.autoPlay));
}
shockButton.onclick=queueShock;
autoButton.onclick=()=>setAuto(!sdk.autoPlay);
pauseButton.onclick=togglePause;
$('#restart').onclick=()=>sdk.restart();
startButton.onclick=primary;
const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||sdk.state==='loading')return;
  if(movement.includes(e.code)){
    e.preventDefault();keys.add(e.code);cursor=null;return;
  }
  if(e.code==='Space')e.preventDefault();
  if(e.repeat)return;
  if(['KeyE','ShiftLeft','ShiftRight'].includes(e.code))queueShock();
  if(e.code==='Space')primary();
  if(e.code==='Escape'||e.code==='KeyP')togglePause();
  if(e.code==='KeyR')sdk.restart();
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)sdk.pause()});
const pointer=e=>({x:e.clientX/scale,y:e.clientY/scale});
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
  if(e.button===2){queueShock();return}
  if(sdk.state!=='playing'||sdk.autoPlay||e.button!==0)return;
  if(e.pointerType==='touch'){
    if(touch){pending=true;return}
    touch={...pointer(e),id:e.pointerId,drag:false};
    canvas.setPointerCapture(e.pointerId);
  }else{cursor=pointer(e);pending=true}
};
canvas.onpointermove=e=>{
  if(sdk.state!=='playing'||sdk.autoPlay)return;
  if(e.pointerType==='touch'){
    if(touch?.id!==e.pointerId)return;
    const pt=pointer(e);
    if(hypot(pt.x-touch.x,pt.y-touch.y)>9)touch.drag=true;
    if(!touch.drag)return;
  }
  cursor=pointer(e);
};
canvas.onpointerup=e=>{
  if(touch?.id!==e.pointerId)return;
  if(!touch.drag){cursor=pointer(e);pending='tap'}
  else cursor=null;
  touch=null;
};
canvas.onpointercancel=clearInput;
canvas.onpointerleave=e=>{if(e.pointerType==='mouse')cursor=null};

let previous=performance.now()/1000;
function frame(now){
  now/=1000;
  const dt=now-previous;
  previous=now;
  ctx.setTransform(scale*dpr,0,0,scale*dpr,0,0);
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  if(sdk.state==='playing'){
    sdk.tick(dt);
    if(sdk.state==='finished'){
      // Process the last recorded beat even if a frame straddles the audio tail.
      sdk.state='playing';advance(sdk.songTime);
      if(sdk.health){sdk.state='finished';finishTime=now}
    }else advance(sdk.songTime);
    updateReadout();
  }
  if(ended()&&!run.result)finishRun();
  const settling=ended() && now-finishTime<.33;
  if(!settling&&document.body.dataset.state!==sdk.state)displayState();
  if(sdk.state==='playing'||settling||(sdk.noText&&player)){
    drawField(clock+(settling?now-finishTime:0));
  }else drawPoster(now);
  requestAnimationFrame(frame);
}
displayState();
requestAnimationFrame(frame);
await sdk.init();
const api=window.__BA_GAME__,getState=api.getState;
api.setAutoPlay=setAuto;
api.getState=()=>({
  ...getState(),difficulty:sdk.difficulty,phase:phaseAt(sdk.songTime),
  riskMultiplier:sdk.riskMultiplier,peakMultiplier:sdk.peakMultiplier,
  grazes:run?.grazes??0,cutPunches:run?.cutPunches??0,gapPasses:run?.passes??0,
  charge:run?.echoes.length??0,overdrives:run?.overdrives??0,riskShards:run?.shards??0
});
displayState();
startButton.disabled=false;
