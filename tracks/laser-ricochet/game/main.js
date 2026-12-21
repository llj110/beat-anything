import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';

const $ = id => document.getElementById(id);
const [manifest, analysis, blueprint] = await Promise.all(
  ['manifest', 'analysis', 'design/blueprint'].map(async name => (await fetch('../' + name + '.json')).json())
);
const sdk = new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest });
// Route scoring and sound to a silent SDK while rebuilding an autoplay seek.
let feedback=sdk;
const {beats, drops, sections, meta} = analysis;
const {canvas: black, surface, player: cyan, hazard: red, accent: gold, ink, muted} = blueprint.palette;
const stage = $('stage'), g = stage.getContext('2d', {alpha:false});
const PI = Math.PI, TAU = PI*2, deg = PI/180;
const {sin, cos, min, max, abs, atan2, hypot, sign} = Math;
const clamp = (v,lo=0,hi=1) => min(hi,max(lo,v));
const easeOut = t => 1-(1-clamp(t))**3;
const polar = (a,r=1) => [cos(a)*r,sin(a)*r];
const delta = (a,b) => atan2(sin(a-b),cos(a-b));
const add = (p,v,k=1) => [p[0]+k*v[0],p[1]+k*v[1]];
const sub = (p,q) => [p[0]-q[0],p[1]-q[1]];
const lerp = (p,q,t) => add(p,sub(q,p),t);
const dot = (p,q) => p[0]*q[0]+p[1]*q[1];
const cross = (p,q) => p[0]*q[1]-p[1]*q[0];
const origin = [0,0];
const at = i => beats[i]?.t ?? meta.duration;
const corner = i => polar(PI/4 + i*PI/2, 338);
let W,H,dpr,scale,center;
function resize(){
  W=innerWidth; H=innerHeight; dpr=min(devicePixelRatio||1,3);
  stage.width=Math.round(W*dpr); stage.height=Math.round(H*dpr);
  scale=min(W*.93,H*(W/H<1.2 ? .73 : .92))/610;
  center=[W/2,H*(W/H<1.2 ? .53 : .50)];
}
resize();
window.addEventListener('resize',resize);
function grain(){
  const tile=document.createElement('canvas');
  tile.width=tile.height=240;
  const c=tile.getContext('2d'), data=c.createImageData(240,240);
  for(let i=0;i<data.data.length;i+=4){
    data.data[i]=data.data[i+1]=data.data[i+2]=Math.random()*180;
    data.data[i+3]=255;
  }
  c.putImageData(data,0,0);
  $('grain').style.backgroundImage='url('+tile.toDataURL()+')';
}
grain();
function path(points,close=false){
  g.beginPath();g.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
  if(close)g.closePath();
}
function stroke(color,w=1,dash=[]){
  g.lineWidth=w; g.strokeStyle=color; g.setLineDash(dash);g.stroke();
}
function line(points,color,w,dash){path(points);stroke(color,w,dash)}
function fill(color){g.fillStyle=color;g.fill()}
function poly(points,color,edge,w){
  path(points,true);if(color)fill(color);if(edge)stroke(edge,w);
}
function arc(p,r,a,b,color,w,dash){
  g.beginPath();g.arc(...p,r,a,b);stroke(color,w,dash);
}
function disc(p,r,color,edge,w){
  g.beginPath();g.arc(...p,r,0,TAU);if(color)fill(color);if(edge)stroke(edge,w);
}
function local(p,a=0,s=1){g.save();g.translate(...p);g.rotate(a);g.scale(s,s)}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function hatch(points,color,spacing=6,slope=-1,w=1){
  g.save();path(points,true);g.clip();
  const xs=points.map(p=>p[0]-slope*p[1]), ys=points.map(p=>p[1]);
  const lo=min(...ys),hi=max(...ys);
  for(let x=min(...xs);x<max(...xs);x+=spacing)line([[x+slope*lo,lo],[x+slope*hi,hi]],color,w);
  g.restore();
}
function star(p,r,color=ink){
  local(p,0,r);
  g.beginPath();g.moveTo(0,-1);
  for(let i=0;i<4;i++){g.quadraticCurveTo(.075,-.075,1,0);g.rotate(PI/2)}
  fill(color);g.restore();
}
function crosshair(p,r,c){line([add(p,[-r,0]),add(p,[r,0])],c);line([add(p,[0,-r]),add(p,[0,r])],c)}
function orbit(t,front){
  local([0,6],-.435+sin(t*.32)*.026);
  const start=front?0:PI;
  for(let i=0;i<3;i++){
    g.beginPath();g.ellipse(0,0,363-i*6,109-i*6,0,start,start+PI);
    stroke(i?'#e8ede755':ink,i ? .8 : 1.75);
  }
  const a=2.57+sin(t*.57)*.23+(front?0:PI);
  const p=[363*cos(a),109*sin(a)];
  disc(p,front?16:7,front?cyan:ink,black,3);
  g.restore();
}
// A screen-printed title plate. The orbit is drawn in two passes around the prism.
function poster(t){
  const mobile=W/H<=.8;
  const size=mobile?min(W*.96/740,H*.34/600):min(W*.535/720,H*.8/610);
  local(mobile?[W*.5,H*.265]:[W*.712,H*.49],0,size);
  const float=sin(t*.75)*5;
  disc([16,-25],260,null,'#515665',.85);
  arc([16,-25],273,-2.95,-.3,'#666c7a',1,[1,7]);
  arc([16,-25],273,.25,2.77,'#666c7a',1,[1,7]);
  for(let i=0;i<36;i++){
    const a=i*PI/18;
    line([add([16,-25],polar(a,256)),add([16,-25],polar(a,265))],'#686e7b',.9);
  }
  for(const p of [[-254,-218],[282,215],[-150,238],[312,-175]])crosshair(p,6,'#a7aab6');
  line([[-264,194],[231,-256]],'#8b93a060',.9);
  line([[-300,-119],[291,215]],'#8b93a060',.85);
  for(let i=0;i<13;i++)for(let j=0;j<10;j++)disc([-252+i*8,-48+j*8],1.1,'#b9bcca80');
  const sun=[34,-44];
  disc(sun,203,red);
  g.save();g.beginPath();g.arc(...sun,203,0,TAU);g.clip();
  for(let i=0;i<36;i++)rect(-173,3+i*4.6,415,.3+i*.108,black);
  g.restore();
  orbit(t,false);
  local([0,float]);
  const apex=[8,-199],left=[-196,125],right=[192,117],foot=[-24,222],hub=[-24,42];
  // Rear surfaces, refracted light, then the three faces of the cut stone.
  poly([left,apex,right,foot],black,black,7);
  poly([left,apex,hub],ink);
  poly([apex,right,hub],cyan);
  poly([left,hub,foot],cyan);
  poly([hub,right,foot],'#102e39');
  hatch([hub,right,foot],cyan,7,-1.46,2.3);
  poly([apex,[69,74],hub],'#0d9e9e');
  poly([apex,[-77,68],hub],'#a4b9bd');
  poly([apex,[-141,102],[-77,68]],'#d9ded9');
  hatch([apex,[-77,68],hub],'#10161d',5,-.52,1.1);
  poly([left,hub,[-24,131]],'#16898d');
  poly([left,[-24,131],foot],'#22e4d6');
  poly([hub,[69,74],[-24,131]],black);
  line([left,hub,right],black,2.5);
  line([apex,hub,foot],black,2.5);
  line([left,apex,right],ink,2);
  line([left,foot,right],cyan,2);
  // A neutral incoming beam and three separate spectral paths.
  line([[-315,-138],[-99,-13],hub],black,10);
  line([[-315,-138],[-99,-13],hub],ink,5);
  disc([-315,-138],8,ink);
  const rays=[[[326,-64],gold],[[341,35],ink],[[308,149],cyan]];
  for(const [q,color] of rays) line([hub,q],black,10);
  for(const [q,color] of rays){
    line([hub,q],color,4.5);
    disc(q,7,color);
  }
  star(hub,28,ink);
  g.restore();
  orbit(t,true);
  local([221,-174+float],-.43);
  disc(origin,39,gold,black,3);
  for(let y=2;y<38;y+=5){
    const x=Math.sqrt(39*39-y*y);
    line([[-x,y],[x,y]],black,y/11+.45);
  }
  g.restore();
  star([-184,-156],18); star([140,204],13,gold);
  star([285,80],9);star([-233,116],8,gold);
  disc([-94,257],4,red);disc([-104,-239],4,cyan);
  disc([231,123],4,gold);
  local([-237,206],.36+t*.09);rect(-10,-10,20,20,gold);g.restore();
  local([197,244],t*.18);poly([[0,-11],[-10,7],[10,7]],red);g.restore();
  g.restore();
}

const R=220, box=251, speed=300*deg, splitAngle=24*deg;
const edges=Array.from({length:4},(_,i)=>{
  const p=polar(PI/4+i*PI/2,box*Math.SQRT2);
  return {p,q:[-p[1],p[0]],id:-1};
});
const beatIndex=t=>{
  let low=0,high=beats.length;
  while(low<high){
    const mid=(low+high)>>1;
    if(at(mid)<=t)low=mid+1;else high=mid;
  }
  return max(0,low-1);
};
const afterBeats=(t,n)=>at(beatIndex(t)+n)+(t-at(beatIndex(t)));
const tierAt=t=>1+Number(t>=.22*meta.duration)+Number(t>=.48*meta.duration)+Number(t>=.78*meta.duration);
let halfSpan,windowSec,level,bolts,walls,sweeps,mirror,memory,returns,echoes,particles,credits;
let now=0,immuneUntil,splitUntil,charge,stats,assisted,damageAt,focusShot,freezeUntil,frozenAngle;
let pointer=null, held=new Set(), queued=null, pulse=0,phase=1;
const corners=[0,1,2,3];
const hot=t=>t>=drops[0].t;
const beamAngle=(s,t)=>s.a+s.turn*clamp((t-s.start)/(s.end-s.start));
const wallRadius=(w,t)=>R*(.31+.69*clamp((t-w.start)/(w.hit-w.start)));

// Chart on recorded bar positions. Echo pairs go out and back, with a new
// bearing between them. Every mandatory step also fits an uncharged paddle.
function chart(){
  const {speedMult,windowScale,scoreMult}=sdk.getDifficultyScale();
  level=Math.round(scoreMult*2)-2;
  halfSpan=(21-3*level)*deg;windowSec=Math.round(90*windowScale)/1000;
  bolts=[];walls=[];sweeps=[];
  let bearing=31*deg, last=null;
  for(const [i,b] of beats.entries()){
    const {bar,beatInBar:slot,t}=b, tier=tierAt(t);
    if(i>196)break;
    const bridge=t>=sections[4].start && t<sections[5].start;
    const pattern=bar<8?[3]:bar<11?[1,3]:
      level===2?[0,1,2,3]:level===1?(bar%2?[0,1,3]:[0,2,3]):
      tier===4||tier===3&&!bridge?(bar%2?[0,1]:[1,3]):[1,3];
    if(i!==196&&!pattern.includes(slot))continue;
    const dir=Math.floor(bar/4)%2?-1:1;
    const gap=last?t-last.t:1;
    const stride=min(gap*225, (tier===1?74:47)+(bar*17+i*13)%28);
    const paired=bar>=8 && bar%2===1 && slot===pattern[0] && i!==196;
    if(paired)bearing=bolts.at(-2).a;
    else if(last)bearing+=dir*stride*deg;
    if(last&&abs(delta(bearing,last.a))>gap*speed*.82)bearing=last.a+dir*gap*speed*.72;
    const compound=tier>1 || i>=33;
    const bolt={i,t,a:bearing,launch:at(i-1),warn:at(i-(compound?3:2)),tier,bar};
    bolts.push(bolt);last=bolt;
    if(slot!==pattern[0]||i>=193)continue;
    if(t>=sections[2].start-.001 && (tier===4||bar%(tier===2?3:2)===0)){
      walls.push({a:bearing+PI,start:t,hit:at(i+2),warn:at(i-2),teeth:[true,true,true],lead:bolt});
    }
    if(t>=drops[1].t-.001 && (!bridge || bar%3===0) && (tier===4||bar%2===1)){
      sweeps.push({start:t,end:at(i+2),warn:at(i-2),a:bearing-dir*119*deg,turn:dir*96*deg*speedMult});
    }
  }
  // First drop: play the answer on the backbeat. The intervening shot
  // crosses both rotating prisms as the earlier bank comes back out.
  const call=bolts.findLast(b=>b.bar===8);
  const [crossShot,answer]=bolts.filter(b=>b.bar===9);
  crossShot.a=call.a-60*deg;
  answer.a=call.a;
  // Move dangerous arcs away from the intervening catches. Use every segment
  // of the route, including the one leaving a paired echo.
  for(const w of walls){
    const before=bolts.findLast(b=>b.t<=w.hit),next=bolts.find(b=>b.t>=w.hit);
    const near=bolts.filter(b=>b===before||b===next||abs(b.t-w.hit)<.42);
    for(let k=0;k<18;k++){
      if(near.every(b=>abs(delta(b.a,w.a))>101*deg))break;
      w.a+=20*deg;
    }
  }
  for(const s of sweeps){
    const route=bolts.filter(b=>b.t>=s.start&&b.t<=s.end+.76);
    for(let k=0;k<24;k++){
      const safe=route.every((b,j)=>{
        const next=route[j+1]||b;
        if(b.t>s.end)return true;
        return [0,.25,.5,.75,1].every(f=>{
          const t=b.t+(next.t-b.t)*f;
          return t>s.end||abs(delta(beamAngle(s,t),b.a+delta(next.a,b.a)*f))>45*deg;
        });
      });
      if(safe)break;
      s.a+=15*deg;
    }
  }
}
function reset(t=0,practice=false){
  chart(); now=t; pulse=0; immuneUntil=splitUntil=freezeUntil=0;
  damageAt=-10;charge=0;focusShot=null;queued=null;pointer=null;held.clear();
  mirror={a:PI/2,dir:0,slow:0,flex:-10};
  memory=[null,null,null,null];returns=[];echoes=[];particles=[];credits=[];
  stats={banks:0,pockets:0,locks:0,echoes:0,splits:0,walls:0,dashes:0};
  assisted=practice||sdk.autoPlay;
  for(const b of bolts)if(b.t<t)b.done=true;
  for(const w of walls)if(w.hit<t)w.done=true;
  if(t>0&&sdk.autoPlay)mirror.a=bolts.find(b=>!b.done)?.a??mirror.a;
  feedback.setRiskMultiplier(1);
}

// The renderer, hairline, autopilot and shot solver all use the same faces.
function geometry(t){
  const faces=[],shapes=[];
  const maze=clamp((t-drops[1].preBuildStart)/(drops[1].t-drops[1].preBuildStart))*clamp((at(beats.length-1)-t)/1.7);
  const n=tierAt(t)>1?4:2;
  for(let i=0;i<n;i++){
    const axis=(i%2)*PI+Math.floor(i/2)*PI/2+.28+t*.31;
    const p=polar(axis,124+8*sin(t*1.5+i));
    const spin=(i%2?-1:1)*t*.94+i*1.13;
    const points=[0,1,2].map(j=>add(p,polar(spin+j*TAU/3,34)));
    shapes.push({points,p,id:i});
    points.forEach((v,j)=>faces.push({p:v,q:points[(j+1)%3],id:i}));
  }
  if(maze>0){
    for(let i=0;i<4;i++){
      const clock=i===1?t-clamp(t-sections[4].start,0,sections[5].start-sections[4].start):t;
      const a=i*PI/2+clock*.47;
      const p=polar(a,184), v=polar(a+PI/2+.47*sin(clock*.85+i),44*maze);
      const rail={p:add(p,v,-1),q:add(p,v),id:4+i};
      shapes.push(rail);faces.push(rail);
    }
  }
  return {faces,shapes};
}
function intersection(p,d,limit,faces){
  let nearest=null;
  for(const f of faces){
    const e=sub(f.q,f.p),den=cross(d,e);
    if(abs(den)<.00001)continue;
    const v=sub(f.p,p),distance=cross(v,e)/den,u=cross(v,d)/den;
    if(distance>.025&&distance<=limit&&u>=0&&u<=1){
      limit=distance;nearest={f,distance};
    }
  }
  return nearest;
}
const angleFor=(b,a)=>b.a+PI+clamp(delta(b.a,a)/halfSpan,-1,1)*PI/3;
const raySpeed=1610;
// Sweep the ray against linearly moving segments between 120 Hz samples.
// Signed areas bracket crossings, then interpolation recovers the surface normal.
const frames=new Map();
function sampledFaces(index){
  if(!frames.has(index)){
    if(frames.size>480)frames.delete(frames.keys().next().value);
    frames.set(index,geometry(index/120).faces);
  }
  return frames.get(index);
}
function movingHit(p,d,time,limit,lastId){
  const end=time+limit/raySpeed;
  let previous=sampledFaces(Math.floor(time*120));
  for(let frame=Math.floor(time*120);frame/120<end;frame++){
    const next=sampledFaces(frame+1);
    const lo=(frame/120-time)*raySpeed,hi=((frame+1)/120-time)*raySpeed;
    const x=p[0]+d[0]*lo,y=p[1]+d[1]*lo,X=p[0]+d[0]*hi,Y=p[1]+d[1]*hi;
    let result=null;
    for(let i=0;i<previous.length;i++){
      const a=previous[i],b=next[i];
      if(!b||a.id!==b.id||a.id===lastId)continue;
      const left=(x-a.p[0])*(a.q[1]-a.p[1])-(y-a.p[1])*(a.q[0]-a.p[0]);
      const right=(X-b.p[0])*(b.q[1]-b.p[1])-(Y-b.p[1])*(b.q[0]-b.p[0]);
      if(left*right>0||left===right)continue;
      const fraction=left/(left-right),distance=lo+fraction*(hi-lo);
      if(distance<.025||distance>limit)continue;
      const f={id:a.id,p:lerp(a.p,b.p,fraction),q:lerp(a.q,b.q,fraction)};
      const edge=sub(f.q,f.p),atHit=sub(add(p,d,distance),f.p);
      const u=dot(edge,atHit);
      if(u<0||u>dot(edge,edge))continue;
      result={f,distance};limit=distance;
    }
    if(result)return result;
    previous=next;
  }
  return null;
}
function trace(b,a,wing=0,locked=true){
  let p=polar(b.a,R),d=polar(angleFor(b,a)+wing),time=b.t;
  const nodes=[{p,time}],end=at(b.i+2);
  let lastId=-2;
  for(let bank=0;bank<(locked?4:2);bank++){
    const remaining=raySpeed*(end-time);
    if(remaining<=0)break;
    const cushion=intersection(p,d,remaining,edges);
    const hit=movingHit(p,d,time,cushion?.distance??remaining,lastId)||cushion;
    const len=hit?.distance??remaining;
    p=add(p,d,len);time+=len/raySpeed;
    const node={p,time,id:hit?.f.id};
    nodes.push(node);
    if(!hit||(!locked&&bank===1)){node.id=undefined;break}
    lastId=hit.f.id;
    if(lastId===-1&&hot(time)&&min(abs(p[0]),abs(p[1]))>box-58){
      node.pocket=corners.find(i=>dot(corner(i),p)>0&&hypot(...sub(corner(i),p))<75);
      break;
    }
    const e=sub(hit.f.q,hit.f.p);
    d=sub(add(origin,e,2*dot(e,d)/dot(e,e)),d);
  }
  return nodes;
}
function sample(nodes,t){
  const i=nodes.findIndex(v=>v.time>t);
  if(i<0)return nodes.at(-1).p;
  if(!i)return nodes[0].p;
  const a=nodes[i-1],b=nodes[i];
  return lerp(a.p,b.p,(t-a.time)/(b.time-a.time));
}
function burst(p,color,n=10,a=0,spread=TAU){
  for(let i=0;i<n;i++){
    const dir=a+(Math.random()-.5)*spread;
    particles.push({p,v:polar(dir,40+Math.random()*190),color,i,dir,birth:now,life:.19+Math.random()*.29});
  }
}
function hurt(a){
  if(now<immuneUntil||!sdk.health)return;
  damageAt=now;immuneUntil=afterBeats(now,1);
  feedback.recordMiss(25);feedback.setRiskMultiplier(1);
  feedback.fx.playDamage(.15);burst(polar(a,R),red,20);burst(polar(mirror.a,R+20),cyan,10);
  for(const shot of returns)shot.broken=true;
}
function split(){
  if(charge!==3||now<splitUntil||sdk.state!=='playing')return;
  charge=0;splitUntil=afterBeats(now,4);stats.splits++;
  feedback.fx.playWhoosh(.12,.16);burst(polar(mirror.a,R),gold,18);
}
function snap(){
  if(sdk.state!=='playing'||sdk.autoPlay)return;
  const t=sdk.useSyntheticClock?performance.now()/1000-sdk.fallbackStart:sdk.audioCtx.currentTime-sdk.startCtxTime;
  const b=bolts.find(b=>!b.done&&!b.echo&&abs(b.t-t)<=windowSec);
  if(queued||!b){
    mirror.slow=afterBeats(now,1);
    feedback.fx.playDrum(76,.045);
    return;
  }
  const before=abs(delta(b.a,mirror.a));
  if(b.contact===undefined)mirror.a+=mirror.dir*6*deg;
  const dash=before>halfSpan&&abs(delta(b.a,mirror.a))<=halfSpan;
  queued={b,dash};
  if(dash){freezeUntil=now+.04;frozenAngle=mirror.a;stats.dashes++}
}
function catchBolt(b,a,locked,dash=false){
  b.done=true;mirror.flex=now;
  const splitOn=now<splitUntil;
  const paths=(splitOn?[0,-splitAngle,splitAngle]:[0]).map(wing=>({
    nodes:trace(b,a,wing,locked||splitOn),index:1
  }));
  returns.push({b,paths,locked,faces:new Set(),points:locked?100:25,bank:null});
  if(locked){stats.locks++;feedback.fx.playSlash(.12)}
  else feedback.setRiskMultiplier(1);
  feedback.fx.playDrum(locked?94:135,.09);
  burst(polar(b.a,R),cyan,locked?18:7,angleFor(b,a),1.9);
  if(dash)burst(polar(b.a,R),red,10,angleFor(b,a),1.3);
}
function bankShot(shot,ray,node){
  const {id,p,pocket}=node;
  if(id===undefined)return;
  if(id>=0){
    if(id===0)for(const s of sweeps)if(now>=s.warn&&now<s.end)s.stopped=afterBeats(now,2);
    if(shot.locked&&!shot.faces.has(id)){
      shot.faces.add(id);shot.points+=150;
      credits.push({shot,ray,id,p,birth:now,delay:.135+shot.faces.size*.018});
      if(!shot.broken)feedback.setRiskMultiplier(feedback.riskMultiplier*2);
      stats.banks=max(stats.banks,shot.faces.size);
      feedback.fx.playChime([0,2,4,7][min(3,shot.faces.size-1)],.065);
    }
    burst(p,ink,7);
  }
  if(pocket!==undefined&&shot.locked&&!shot.bank){
    shot.points+=300;
    stats.pockets++;charge=min(3,charge+1);
    // Include the short trip from the cushion to the centre of the socket.
    const center=corner(pocket);
    const nodes=[...ray.nodes,{p:center,time:node.time+hypot(...sub(center,p))/raySpeed}];
    shot.bank=memory[pocket]={a:shot.b.a,nodes,birth:now,hold:afterBeats(now,1),expires:afterBeats(now,8)};
    burst(center,gold,12);feedback.fx.playChime(5,.1);
  }
}
function updateShots(){
  returns=returns.filter(shot=>{
    let alive=false;
    for(const ray of shot.paths){
      const {nodes}=ray;
      while(ray.index<nodes.length&&nodes[ray.index].time<=now)bankShot(shot,ray,nodes[ray.index++]);
      if(ray.index>=nodes.length)continue;
      alive=true;
      const p=sample(nodes,now);
      for(const w of walls){
        if(w.done||now<w.start||now>w.hit||abs(hypot(...p)-wallRadius(w,now))>13)continue;
        const j=1+Math.round(delta(atan2(p[1],p[0]),w.a)/(.9));
        if(!w.teeth[j]||abs(delta(atan2(p[1],p[0]),w.a+(j-1)*.9))>.45)continue;
        w.teeth[j]=false;burst(p,red,8);
        if(!w.teeth.some(Boolean)){w.done=true;stats.walls++;feedback.fx.playDrum(78,.13)}
      }
    }
    if(!alive){
      shot.finish=now;
      if(!shot.locked)feedback.setRiskMultiplier(1);
      feedback.recordSuccess(shot.points,0);
      if(!shot.bank)feedback.setRiskMultiplier(1);
    }
    return alive;
  });
}
const matchingPocket=b=>memory.findIndex(m=>m&&m.expires>b.launch&&abs(delta(m.a,b.a))<.01);
function interception([rim,first]){
  const leg=sub(first.p,rim.p);
  const u=min(.9,96/hypot(...leg),-dot(rim.p,leg)/dot(leg,leg));
  return {p:lerp(rim.p,first.p,u),time:rim.time+u*(first.time-rim.time)};
}
function useEcho(b){
  b.checked=true;
  const i=matchingPocket(b);
  if(i<0)return;
  const stored=memory[i];memory[i]=null;
  // Both projectiles meet on the original first leg on the catch beat.
  const path=stored.nodes.slice(1).reverse();
  path.push(interception(stored.nodes));
  const meet=path.at(-1).p;
  const duration=path[0].time-path.at(-1).time;
  const nodes=path.map(v=>({p:v.p,time:b.launch+(b.t-b.launch)*(path[0].time-v.time)/duration}));
  b.echo={nodes,meet,end:b.t,bank:stored};echoes.push(b.echo);stats.echoes++;
  feedback.fx.playChime(4,.07);
}

// Search the reachable part of the mirror for a pocket and the longest bank.
// The bot must still steer there at normal speed and physically touch the bolt.
function plan(b){
  let best=-Infinity,aim=b.a;
  const budget=max(0,b.t-now)*speed;
  for(let j=-18;j<=18;j++){
    const a=b.a+j*halfSpan/19;
    if(abs(delta(a,mirror.a))>budget)continue;
    const nodes=trace(b,a),faces=new Set(nodes.filter(v=>v.id>=0).map(v=>v.id));
    let value=faces.size*3+(nodes.at(-1).pocket!==undefined?18:0)-abs(j)*.02;
    if(faces.has(0)&&sweeps.some(s=>s.warn<=b.t&&s.end>b.t))value+=3;
    if(walls.some(w=>w.lead===b)&&now<splitUntil)value-=abs(j)*1.5;
    if(value>best){best=value;aim=a}
  }
  return aim;
}
function steer(dt){
  let target=pointer;
  if(sdk.autoPlay){
    assisted=true;
    const b=bolts.find(v=>!v.done&&!v.echo&&v.warn<=now);
    if(b&&charge===3&&now>=splitUntil&&b.t-now<.2)split();
    if(b!==focusShot){
      focusShot=b;
      if(b){
        b.aim=plan(b);
        const dir=sign(delta(b.aim,mirror.a));
        b.dash=dir&&abs(delta(b.aim,b.a))>halfSpan-6*deg&&sign(delta(b.a,b.aim))===dir?dir:0;
      }
    }
    target=b?b.aim-b.dash*6*deg:null;
    if(b?.dash&&now>=b.t){
      const saved=abs(delta(b.a,mirror.a))>halfSpan;
      mirror.a+=b.dash*6*deg;b.dash=0;target=b.aim;
      if(saved){stats.dashes++;freezeUntil=now+.04;frozenAngle=mirror.a;b.saved=true}
    }
    if(!b){
      const beam=sweeps.find(s=>s.start<=now&&s.end>now&&!(s.stopped>now));
      if(beam&&abs(delta(mirror.a,beamAngle(beam,now)))<.5)target=mirror.a+sign(beam.turn)*.55;
    }
  }
  const right=held.has('KeyD')||held.has('ArrowRight'),left=held.has('KeyA')||held.has('ArrowLeft');
  const distance=target!==null?delta(target,mirror.a):sdk.autoPlay?0:Number(right)-Number(left);
  const step=speed*dt*(now<mirror.slow ? .5 : 1);
  mirror.dir=sign(distance);
  if(!queued)mirror.a+=clamp(distance,-step,step);
}
function simulate(t){
  const dt=t-now;now=t;
  memory=memory.map(m=>m&&now<m.expires?m:null);
  for(const b of bolts)if(!b.done&&!b.checked&&now>=b.launch)useEcho(b);
  steer(dt);
  for(const b of bolts){
    if(b.done||b.t>now)continue;
    if(b.echo){
      b.done=true;burst(b.echo.meet,gold,12);burst(b.echo.meet,red,6);
      feedback.fx.playChime(2,.08);continue;
    }
    const aligned=abs(delta(b.a,mirror.a))<=halfSpan;
    if(aligned&&b.contact===undefined)b.contact=mirror.a;
    if(sdk.autoPlay&&aligned)catchBolt(b,mirror.a,true,b.saved);
    else if(queued?.b===b&&b.contact!==undefined){
      catchBolt(b,b.contact,true,queued.dash);queued=null;
    }else if(now>=b.t+windowSec){
      if(b.contact!==undefined)catchBolt(b,b.contact,false);
      else hurt(b.a);
      if(queued?.b===b){queued=null;mirror.slow=afterBeats(now,1)}
      b.done=true;
    }
  }
  updateShots();
  for(const w of walls)if(!w.done&&now>=w.hit){
    if(w.teeth.some(Boolean)&&abs(delta(mirror.a,w.a))<1.35)hurt(mirror.a);
    w.done=true;
  }
  for(const s of sweeps)if(now>=s.start&&now<s.end&&!s.hit&&!(s.stopped>now)){
    if(abs(delta(mirror.a,beamAngle(s,now)))<.10){hurt(mirror.a);s.hit=true}
  }
  echoes=echoes.filter(e=>now<e.end+.34);
  credits=credits.filter(c=>now<creditEnd(c)+.33);
  particles=particles.filter(p=>now-p.birth<p.life);
}
function advance(t){
  while(now<t&&sdk.health>0)simulate(min(now+1/120,t));
}

function diamond(p,size){
  local(p,0,size);
  poly([[-1,0],[0,-1],[1,0],[0,1]],gold,black,.16);
  poly([[-.83,0],[0,-.83],[0,0]],ink);
  poly([[0,0],[.83,0],[0,.83]],'#c47a22');
  g.restore();
}
function pocket(i,open){
  const m=memory[i], p=corner(i);
  const angle=PI/4+i*PI/2;
  local(p,angle);
  disc(origin,14+13*open,black);
  if(!open){
    disc(origin,13,null,muted,1.5);crosshair(origin,5,muted);
  }else{
    // Local -X points at the crystal. Both lips and the cut in the
    // inner ring face the playfield, even when the socket is empty.
    const gap=.62*open,r=13+13*open;
    arc(origin,r,PI+gap,3*PI-gap,gold,2.2);
    arc(origin,r-6,PI+gap+.12,3*PI-gap-.12,m?gold:'#927537',1.5);
    for(const side of [-1,1]){
      const a=PI+side*gap;
      poly([polar(a,r+1),[-(r+9),-side*19*open],[-r*.56,-side*7*open]],gold);
    }
    if(m){
      const life=clamp((m.expires-now)/(m.expires-m.birth));
      arc(origin,31,PI+gap,PI+gap+life*(TAU-gap*2),gold,2.5);
      g.rotate(-angle);
      diamond(origin,14+5*(1-easeOut((now-m.birth)/.22))+pulse*1.5);
    }
  }
  g.restore();
}
function bankLine(m,strength){
  const pts=m.nodes.map(n=>n.p);
  g.save();g.lineJoin='round';
  if(strength<1){
    g.globalAlpha=1-strength;
    line(pts,'#f7c94850',1.25,[3,7]);
  }
  if(strength>0){
    g.globalAlpha=strength;
    line(pts,black,6);line(pts,cyan,3);
    for(const v of m.nodes)if(v.id>=0)disc(v.p,4,ink,cyan,2);
  }
  g.restore();
}
// Table artwork is in local units. Only the mirror has a light falloff.
function chamber(){
  const r=R;
  const open=easeOut((now-drops[0].t)/.38);
  for(const side of [-1,1]){
    local([side*415,0],side<0?PI:0);
    for(let j=0;j<3;j++)arc([180,0],310+j*16,PI-.94,PI+.94,'#242833',1);
    for(let i=0;i<12;i++)for(let j=-9;j<=9;j++){
      const p=[i*9-60,j*9];
      if(i*2+abs(j)<18)disc(p,1,'#434856');
    }
    for(const y of [-196,196])crosshair([-65,y],5,muted);
    g.restore();
  }
  const cornersXY=edges.map(e=>e.p);
  poly(cornersXY,'#131620','#424859',1);
  for(let i=-5;i<=5;i++){
    line([[-box,i*42],[box,i*42]],'#202430');
    line([[i*42,-box],[i*42,box]],'#202430');
  }
  for(let i=0;i<4;i++){
    local(origin,i*PI/2);
    const cut=[[-250,-250],[-142,-250],[-250,-142]];
    poly(cut,open?'#242535':surface);hatch(cut,open?'#474354':'#323747',8,1);
    line([[-249,-139],[-139,-249]],'#4d5466');
    line([[-250,-182],[-250,-250],[-182,-250]],hot(now)?gold:ink,2);
    const lift=clamp((now-drops[1].preBuildStart)/(drops[1].t-drops[1].preBuildStart));
    line([[-148,-214],[-214,-214],[-214,-148]],'#697187',1.2,[3,4]);
    if(!lift)line([[-129,-222],[-222,-222],[-222,-129]],'#343a49');
    if(open){
      // Unfold a pair of printed guide rails towards each pocket.
      local(origin,PI/4);
      for(const s of [-1,1]){
        const x=299-62*open;
        poly([[-305,s*17],[-299,s*23],[-x,s*43],[-x,s*41]],'#b49345');
        line([[-299,s*12],[-x,s*30]],'#f7c948b0',1.25);
      }
      g.restore();
    }
    g.restore();
  }
  disc(origin,213,'#10131b','#434959',1);
  disc(origin,197,null,'#282e3b',1);
  disc(origin,160,null,'#282e3b',1,[2,6]);
  for(let i=0;i<120;i++){
    const a=i*TAU/120;
    line([polar(a,226),polar(a,i%10?i%5?230:234:240)],i%5?'#555c6e':'#a6abbb',i%5?1:1.6);
  }
  disc(origin,r,null,'#939aab',1.25);
  for(let i=0;i<4;i++){
    local(origin,i*PI/2);
    poly([[0,-216],[-5,-207],[5,-207]],ink);
    for(let j=0;j<4;j++)rect(-20+j*11,-267,8,4,j<phase?(phase===4?red:ink):'#383e4d');
    g.restore();
  }
  if(open){
    for(const i of corners){
      const a=PI/4+i*PI/2;
      arc(origin,211,a-.19*open,a+.19*open,memory[i]?gold:'#997e43',memory[i]?4:2);
    }
    // The title's cut sun opens behind the core on the first downbeat.
    // Leave the outer part of the orbit clear for the moving faces.
    const lift=clamp((sections[2].start-now)/1.5);
    if(lift){
      local(origin,-.42+.09*sin(now),open*lift*(1+.06*pulse));
      disc(origin,87,'#40172b');
      g.beginPath();g.arc(0,0,87,0,TAU);g.clip();
      for(let j=-10;j<=10;j++)rect(-88,j*8,176,3-j*.18,'#8e203e');
      g.restore();
    }
  }
  for(const m of memory)if(m)bankLine(m,clamp(1-(now-m.hold)/.18));
  for(const e of echoes)bankLine(e.bank,.64*clamp(1-(now-e.end)/.32));
  for(const i of corners)pocket(i,open);
}
function drawPrisms(shapes){
  for(const f of shapes){
    const lit=credits.some(c=>c.id===f.id&&now-c.birth<.1);
    if(f.points){
      const [p,q,r]=f.points;
      poly(f.points,surface,lit?gold:ink,lit?3:2);
      poly([p,q,f.p],lit?gold:ink);
      hatch([r,q,f.p],'#acb4c4',4,-.68,1);
      line([p,f.p,r],'#a3aabe',1);
      if(f.id===0&&sweeps.some(s=>s.warn<now&&s.end>now)){
        disc(f.p,7,black,gold,2);disc(f.p,2,gold);
      }
    }else{
      line([f.p,f.q],black,12);line([f.p,f.q],lit?gold:ink,6);
      line([f.p,f.q],muted,1.4,[2,3]);
      for(const p of [f.p,f.q])disc(p,4,ink,black,1.5);
    }
  }
}
function crystal(){
  local(origin,now*.39,1+pulse*.16+sdk.dropPulse*.35);
  const v=[[0,-42],[35,0],[0,42],[-35,0]],hub=[-6,6];
  for(let i=0;i<4;i++){
    const a=v[i],b=v[(i+1)%4];
    poly([a,b,hub],[ink,red,'#8e203e','#fba6b6'][i],black,1.5);
  }
  hatch([v[3],v[0],hub],black,4,-.45);
  for(let i=0;i<4;i++)arc(origin,52+i%2*3,i*PI/2+.1,i*PI/2+1.14,i%2?red:ink,1.7);
  disc(hub,4,ink);
  g.restore();
}
function drawThreats(){
  for(const s of sweeps){
    if(now<s.warn||now>=s.end||s.stopped>now)continue;
    const a=beamAngle(s,now),end=s.a+s.turn;
    arc(origin,R-13,min(a,end),max(a,end),red,3,[6,5]);
    if(now<s.start)line([origin,polar(a,R)],red,2,[7,6]);
    else {
      poly([origin,polar(a-.048,R+5),polar(a+.048,R+5)],red);
      line([origin,polar(a,R)],ink,2.5);
    }
  }
  for(const w of walls)if(!w.done&&now>=w.warn){
    const r=wallRadius(w,now),active=now>=w.start;
    arc(origin,R-5,w.a-1.35,w.a+1.35,red,2,[4,6]);
    if(!active)continue;
    for(let j=0;j<3;j++)if(w.teeth[j]){
      const a=w.a+(j-1)*.9;
      arc(origin,r,a-.42,a+.42,red,8);
      poly([polar(a-.14,r),polar(a,r+14),polar(a+.14,r)],red);
    }
  }
  // The apex rack stages three real charted balls. Each peels off toward
  // the core on its own warning and launches on its assigned beat.
  if(now>=sections[5].start){
    const rack=bolts.filter(b=>!b.done&&b.launch>now).slice(0,3);
    for(const [i,b] of rack.entries()){
      const f=clamp((b.launch-now)/(b.launch-b.warn));
      const a=b.a+f*((now-b.launch)*1.35+i*TAU/3);
      const r=(62+7*i)*f;
      if(r>8){
        const p=polar(a,r);
        arc(origin,r,a-.65,a,red,2);
        disc(p,7,red,black,2);disc(p,2,ink);
      }
    }
  }
  for(const b of bolts){
    if(b.done||now<b.warn)continue;
    const flying=now>=b.launch;
    const pending=!flying&&memory[matchingPocket(b)];
    const p=b.echo?.meet??(pending?interception(pending.nodes).p:polar(b.a,R));
    const a=atan2(p[1],p[0]);
    g.save();g.globalAlpha=flying?1:now<b.launch-.4 ? .48 : .83;
    line([polar(a,35),p],red,flying?1.8:2,[7,6]);
    if(pending)diamond(p,6);
    else if(!b.echo)arc(origin,R,a-.095,a+.095,red,4);
    if(!flying){
      poly([polar(a,69),polar(a+.12,53),polar(a-.12,53)],red);
    }else{
      const r=hypot(...p)*clamp((now-b.launch)/(b.t-b.launch));
      local(polar(a,r),a);
      poly([[13,0],[-7,-8],[-42,0],[-7,8]],red,black,1.5);
      line([[-22,0],[3,0]],ink,2.4);
      g.restore();
    }
    g.restore();
  }
}
function trail(nodes,c,echo=false,wing=false){
  const start=now-(echo ? .095 : wing ? .08 : .13);
  const pts=[sample(nodes,start),...nodes.filter(v=>v.time>start&&v.time<now).map(v=>v.p),sample(nodes,now)];
  g.save();g.lineJoin='round';
  if(c===cyan&&hot(now)&&!wing){
    const route=nodes.filter(v=>v.time<=now).map(v=>v.p);
    line([...route,pts.at(-1)],'#22e4d699',2);
  }
  line(pts,echo?black:c+'55',wing?6:9);line(pts,c,echo?5:wing?2:3);
  if(echo)diamond(pts.at(-1),13);
  else{disc(pts.at(-1),6,c,black,1.3);disc(pts.at(-1),2.5,ink)}
  g.restore();
}
function drawEcho(e){
  const age=now-e.end;
  if(age<0){
    const r=9-age*29;
    for(let j=0;j<4;j++){
      const a=PI/4+j*PI/2;
      line([add(e.meet,polar(a,r)),add(e.meet,polar(a,r+6))],gold,2);
    }
    trail(e.nodes,gold,true);
  }else{
    const t=easeOut(age/.34);
    local(e.meet,.2);
    g.globalAlpha=1-age/.34;
    for(let j=0;j<8;j++){
      g.rotate(PI/4);
      poly([[9+t*25,-3],[25+t*32,0],[9+t*25,3]],j%2?gold:red);
    }
    star(origin,34*(1-t)+9,ink);
    g.restore();
  }
}
function creditEnd({shot,ray,delay}){
  return max(ray.nodes.at(-1).time+delay,shot.bank?.birth??shot.finish??now);
}
function drawCredits(shapes){
  for(const credit of credits){
    const {shot,ray,id,p,birth,delay}=credit;
    const f=shapes[id], age=now-birth;
    const stamp=!f?p:f.points?f.p:lerp(f.p,f.q,.5);
    // Follow each bounce with a short delay so the individual ticks stay
    // separated. Split siblings share the pocket, even if one ends early.
    const follow=sample(ray.nodes,max(birth,now-delay));
    const from=lerp(stamp,follow,easeOut((age-.1)/.09));
    const t=clamp((now-creditEnd(credit))/.33);
    const bank=shot.bank;
    let pos,tilt;
    if(bank){
      pos=lerp(from,bank.nodes.at(-1).p,easeOut(t*1.6));
      tilt=-.32;
    }else{
      pos=add(from,[(id%2?-1:1)*t*26,76*t*t-15*t]);
      tilt=-.32+t*2;
    }
    const size=(1+.55*(1-easeOut(age/.12)))*(1-clamp(bank?t*1.6:t)**2);
    if(size<.05)continue;
    local(pos,tilt,size);
    const mark=[[-6,0],[-2,5],[7,-5]];
    line(mark,black,6);line(mark,gold,3.2);
    g.restore();
  }
}
function paddle(){
  const a=now<freezeUntil?frozenAngle:mirror.a;
  const b=bolts.find(b=>!b.done&&!b.echo&&now>=b.warn&&(b.checked||matchingPocket(b)<0));
  if(b&&abs(delta(b.a,a))<=halfSpan){
    const v=trace(b,a);
    line([v[0].p,v[1].p],cyan,1.4);
    crosshair(v[1].p,6,cyan);
  }
  const flex=clamp(1-(now-mirror.flex)*6);
  local(origin,a);
  const glow=g.createRadialGradient(R,0,4,R,0,90);
  glow.addColorStop(0,'#22e4d650');glow.addColorStop(1,'#22e4d600');
  disc([R,0],90,glow);
  const c=now<immuneUntil&&Math.floor(now*12)%2?ink:now<mirror.slow?muted:cyan;
  arc(origin,R+1,-halfSpan,halfSpan,black,16);
  arc(origin,R+1,-halfSpan,halfSpan,c,9+flex*4);
  arc(origin,R-3,-halfSpan,halfSpan,ink,1.7);
  if(mirror.dir){
    const tip=mirror.dir*(halfSpan+6*deg);
    arc(origin,R,tip-.016,tip+.016,cyan,11);
  }
  if(splitUntil>now){
    arc(origin,R+11,-halfSpan,halfSpan,gold,3);
    for(const wing of [-1,0,1])line([polar(.09*wing,R-11),polar(.165*wing,R-31)],gold,2);
  }
  local([R+11+flex*4,0],0,1+flex*.11);
  poly([[-21,0],[0,-17],[22,0],[0,17]],c,black,2);
  poly([[0,0],[0,-15],[19,0]],ink);
  poly([[0,0],[0,15],[19,0]],'#107f81');
  for(let j=0;j<4;j++){
    const start=(j-2)*.114;
    arc([-R-11,0],R+40,start+.009,start+.105,j<sdk.health/25?cyan:'#444b58',5);
  }
  for(let j=0;j<3;j++){
    const y=25+j*10;
    poly([[0,y-4],[-5,y],[0,y+4],[5,y]],j<charge?gold:surface,j<charge?gold:muted,1.3);
  }
  for(let i=0;i<sdk.riskMultiplier;i++)rect(2,-26-i*5,7,2.5,gold);
  g.restore();g.restore();
}
function drawTable(){
  local(center,0,scale);
  const kick=clamp(1-(now-damageAt)*5);
  g.translate(kick*6*sin(now*113),kick*5*cos(now*95));
  const {shapes}=geometry(now);
  chamber();drawPrisms(shapes);drawThreats();crystal();
  for(const s of returns)for(const [i,r] of s.paths.entries()){
    if(r.index<r.nodes.length)trail(r.nodes,s.locked?cyan:ink,false,i>0);
  }
  drawCredits(shapes);
  for(const e of echoes)drawEcho(e);
  paddle();
  for(const p of particles){
    const t=now-p.birth;
    local(add(p.p,p.v,t),p.dir+t*8,1-t/p.life);
    if(p.i%2)rect(-3,-3,6,6,p.color);else poly([[-3,-4],[5,0],[-3,4]],p.color);
    g.restore();
  }
  g.restore();
  if(kick>0){
    g.globalAlpha=kick;rect(0,0,W,5,red);rect(0,H-5,W,5,red);g.globalAlpha=1;
  }
  rect(0,H-3,W,3,'#343843');rect(0,H-3,W*clamp(now/sdk.duration),3,cyan);
}

const format=n=>n.toLocaleString('en-US');
function choose(diff){
  sdk.setDifficulty(diff);
  for(const btn of document.querySelectorAll('[data-level]'))btn.setAttribute('aria-pressed',btn.dataset.level===sdk.difficulty);
  const best=sdk.getBestRecord();
  $('best').textContent=best?format(best.score):'—';
}
function auto(value){
  sdk.autoPlay=!!value;
  $('auto').setAttribute('aria-pressed',sdk.autoPlay);
  pointer=null;queued=null;focusShot=null;
  if(sdk.autoPlay&&sdk.state==='playing')assisted=true;
}
function screen(title){
  $('intro').hidden=$('footer').hidden=!title;
  $('hud').hidden=title;
  $('overlay').hidden=true;
  $('pause').disabled=title;
  document.activeElement?.blur();
}
function dialog(kind){
  const help=kind==='help',paused=kind==='pause';
  $('overlay').hidden=false;
  $('heading').textContent=help?'How to play':paused?'Paused':sdk.health?'Complete':'Run over';
  $('help').hidden=!help;
  $('menu').hidden=help;
  $('results').hidden=help||paused;
  $('grade').textContent='';
  $('action').textContent=help?'Got it':paused?'Resume':'Play again';
  $('action').onclick=help?()=>screen(true):paused?()=>sdk.resume():()=>sdk.restart();
  $('action').focus({preventScroll:true});
}
function finish(){
  if(!sdk.health){sdk.pause();sdk.state='failed'}
  dialog('end');
  const skillRate=100*min(stats.locks,sdk.hits)/max(1,sdk.hits+sdk.misses);
  const grade=sdk.computeGrade(min(sdk.getAccuracy(),skillRate),sdk.health>0);
  const record=assisted?{best:sdk.getBestRecord()}:sdk.saveRunRecord({grade,...stats});
  $('grade').textContent=grade;
  const breakdown=[
    ['Score',format(sdk.score)],['Personal best',record.best?format(record.best.score):'—'],
    ['Peak risk','×'+sdk.peakMultiplier],['Max combo',sdk.maxCombo],
    ['Longest bank',stats.banks],['Snap-locks',stats.locks],
    ['Pockets',stats.pockets],['Echoes',stats.echoes]
  ];
  document.querySelector('.stats').innerHTML=breakdown.map(([key,v])=>'<div><dt>'+key+'</dt><dd>'+v+'</dd></div>').join('');
  $('resultNote').textContent=(assisted?'Practice · score unsaved':record.isNewBest?'New personal best':sdk.difficulty)+'  /  '+stats.splits+' splits · '+stats.walls+' walls cleared';
}
function setLabel(id,text){
  const el=$(id);
  if(el.textContent!==text)el.textContent=text;
}
function hud(){
  setLabel('score',String(sdk.score).padStart(6,'0'));
  setLabel('chain',String(sdk.combo));
  setLabel('risk','×'+sdk.riskMultiplier);
  const disabled=charge!==3||now<splitUntil||sdk.autoPlay;
  if($('split').disabled!==disabled)$('split').disabled=disabled;
  const passage=phase===1&&hot(now)?'Pocket echoes':
    ['Single bolts','Split prisms','Mirror maze','Apex multiball'][phase-1];
  const cue=sdk.autoPlay?'Auto-play  /  '+passage:
    now<6?'A D  /  Orbit     ·     Space  /  Lock':now<splitUntil?'Prism split':charge===3?'Split ready':
    ['I','II','III','IV'][phase-1]+'   /   '+passage;
  setLabel('cue',cue);
}
function pause(){
  if(sdk.state==='playing')sdk.pause();
  else if(sdk.state==='paused')sdk.resume();
}
function point(e){
  if(sdk.state!=='playing'||sdk.autoPlay)return;
  const x=e.clientX-center[0],y=e.clientY-center[1];
  if(hypot(x,y)>20*scale)pointer=atan2(y,x);
}
stage.addEventListener('pointermove',point);
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  stage.setPointerCapture(e.pointerId);
  if(e.isPrimary)point(e);
  if(e.pointerType==='mouse'||!e.isPrimary||bolts.some(b=>!b.done&&abs(b.t-now)<windowSec+.02))snap();
});
$('split').onclick=split;
$('auto').onclick=()=>auto(!sdk.autoPlay);
$('pause').onclick=pause;
$('restart').onclick=()=>{if(sdk.state!=='loading')sdk.restart()};
$('guide').onclick=()=>dialog('help');
$('menu').onclick=()=>{
  sdk.state='ready';screen(true);choose(sdk.difficulty);
};
$('ba-start-btn').onclick=()=>sdk.start();
for(const btn of document.querySelectorAll('[data-level]'))btn.onclick=()=>choose(btn.dataset.level);
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||sdk.state==='loading')return;
  const k=e.code;
  if(k==='Space'||k==='ArrowLeft'||k==='ArrowRight')e.preventDefault();
  if(e.repeat)return;
  if(k==='KeyR'){sdk.restart();return}
  if(k==='Escape'||k==='KeyP'){
    if(sdk.state==='ready')screen(true);else pause();
    return;
  }
  if(k==='Space'){
    if(!$('overlay').hidden)$('action').click();
    else if(sdk.state==='ready')sdk.start();
    else snap();
  }
  if(sdk.state!=='playing'||sdk.autoPlay)return;
  if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k)){pointer=null;held.add(k)}
  if(k==='KeyE'||k.startsWith('Shift'))split();
});
window.addEventListener('keyup',e=>held.delete(e.code));
window.addEventListener('blur',()=>held.clear());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sdk.state==='playing'&&!sdk.autoPlay)sdk.pause()});

sdk.on('beat',b=>{pulse=.65+b.strength*.35});
sdk.on('drop',()=>{for(const i of corners)burst(corner(i),gold,12)});
sdk.on('start',t=>{
  if(!t||!mirror||$('hud').hidden){
    reset(t,t>0);
    sdk.beatPulse=sdk.dropPulse=0;
    phase=sdk.getIntensityPhase().tier;
    hud();
  }
  screen(false);
});
sdk.on('pause',()=>{held.clear();dialog('pause')});
sdk.on('seek',t=>{
  const highlights=stats;
  if(sdk.autoPlay&&t>0){
    // Eight beats of pocket memory plus two for an in-flight bank.
    feedback=new BeatSDK({analysis,manifest,autoPlay:true});
    try{
      reset(beatIndex(t)>10?at(beatIndex(t)-10):0,true);
      advance(t);
      sdk.setRiskMultiplier(feedback.riskMultiplier);
    }finally{feedback=sdk}
  }else reset(t,true);
  if(t>0&&highlights)stats=highlights;
  sdk.beatPulse=sdk.dropPulse=0;
  phase=sdk.getIntensityPhase().tier;
  hud();
});
choose(sdk.difficulty);auto(sdk.autoPlay);
let lastFrame=performance.now();
function frame(ms){
  const dt=min(.1,max(0,(ms-lastFrame)/1000));lastFrame=ms;
  g.setTransform(dpr,0,0,dpr,0,0);
  rect(0,0,W,H,black);
  if(sdk.state==='ready'||sdk.state==='loading')poster(ms/1000);
  else{
    if(sdk.state==='playing'){
      pulse=max(0,pulse-dt*4.6);
      sdk.tick(dt);phase=sdk.getIntensityPhase().tier;
      advance(sdk.songTime);hud();
      if(sdk.state==='finished'||!sdk.health)finish();
    }
    drawTable();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
await sdk.init();
$('ba-start-btn').disabled=false;
const api=window.__BA_GAME__,readState=api.getState;
api.setAutoPlay=auto;
api.getState=()=>({...readState(),difficulty:sdk.difficulty,phase,riskMultiplier:sdk.riskMultiplier,
  peakMultiplier:sdk.peakMultiplier,charge:charge||0,splitActive:now<splitUntil,...stats});
api.start=async(t=0)=>{await sdk.start();if(t)sdk.seek(t)};
