import {X,Y,at,inside,risk,seam,guide,start} from './engine.js';

const pi=Math.PI, tau=pi*2, rad=pi/180;
const paper='#0b1e33', white='#f2f7fc', blue='#96bddc', faint='#4b7598', brass='#f4c152', red='#ff564a', cyan='#4ae3ff';
const dark='#0a2138', steel='#163a59', light='#c8e2f3';
const canvas=document.querySelector('#drawing'), base=document.querySelector('#paper');
const note=document.querySelector('#note');
let c=canvas.getContext('2d'), w,h,dpr,u,ox,oy,portrait,touch;
const C=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
function line(points,color=white,width=1,fill=null,dash=[]) {
  c.beginPath();
  for(let i=0;i<points.length;i++) c[i?'lineTo':'moveTo'](...points[i]);
  if(fill){c.closePath();c.fillStyle=fill;c.fill();}
  if(color){c.lineWidth=width;c.strokeStyle=color;c.setLineDash(dash);c.stroke();c.setLineDash([]);}
}
function arc(x,y,r,color,width=1,fill=null,a=0,b=tau,dash=[]) {
  c.beginPath(); c.arc(x,y,r,a,b);
  if(fill){c.fillStyle=fill;c.fill()}
  if(color){c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])}
}
function rect(x,y,a,b,color,width=1,fill=null,dash=[]) {
  line([[x,y],[x+a,y],[x+a,y+b],[x,y+b],[x,y]],color,width,fill,dash);
}
function local(x,y,angle=0,scale=1) { c.save(); c.translate(x,y); c.rotate(angle); c.scale(scale,scale); }
function cross(x,y,r,color,weight=1) {
  line([[x-r,y],[x+r,y]],color,weight); line([[x,y-r],[x,y+r]],color,weight);
}
function target(x,y,r,color) {
  cross(x,y,r*1.65,color); arc(x,y,r,color); arc(x,y,r*.35,color);
}
function bolt(x,y,r=5,color=brass) {
  arc(x,y,r+2,light,.85,dark);arc(x,y,r,color,1.2,steel);
  arc(x,y,r*.57,null,0,color); line([[x-r*.45,y+r*.45],[x+r*.45,y-r*.45]],paper,.95);
}
function hatch(points,color,gap=4,slant=1) {
  c.save();
  line(points,null,0,dark); c.clip();
  const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
  const y=Math.min(...ys), height=Math.max(...ys)-y;
  for(let x=Math.min(...xs)-height;x<=Math.max(...xs)+height;x+=gap) line([[x,y],[x+slant*height,y+height]],color,.72);
  c.restore();
}
function label(str,x,y,size=11,color=blue,align='left') {
  c.font='500 '+size+'px "IBM Plex Mono","SF Mono",ui-monospace,Menlo,monospace';
  c.fillStyle=color; c.textAlign=align;c.textBaseline='middle'; c.fillText(str,x,y);
}
function fault(x,y,r,t,color=red) {
  local(x,y,0,r/20);
  const k=1.4+Math.sin(3*t)*1.25;
  line([[0,-22-k],[-21,-k],[-7,11-k],[-1,1-k],[-6,1-k],[6,-16-k]],color,1.4,color);
  line([[9,-12+k],[21,k],[0,22+k],[-5,16+k],[7,-2+k],[1,-2+k]],color,1.4,color);
  line([[-16,-1],[-1,-16]],'#ffd0bc',1.5);
  line([[1,16],[16,1]],'#a53435',1.6);
  c.restore();
}
function sheet() {
  const g=c.createRadialGradient(w*.59,h*.42,0,w*.59,h*.42,Math.max(w,h)*.8);
  g.addColorStop(0,'#113352');g.addColorStop(.65,'#0c243e');g.addColorStop(1,'#081b31');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  const step=Math.max(15,Math.round(Math.min(w,h)/36));
  for(let i=0;i<w/step;i++) line([[i*step+.5,0],[i*step+.5,h]],i%5?'#497ca02a':'#638daf42',.8);
  for(let i=0;i<h/step;i++) line([[0,i*step+.5],[w,i*step+.5]],i%5?'#497ca02a':'#638daf42',.8);
  let seed=75;
  const rand=()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const grain=document.createElement('canvas');grain.width=grain.height=256;
  const gc=grain.getContext('2d'), img=gc.createImageData(256,256);
  for(let i=0;i<img.data.length;i+=4){
    const v=rand()>.52?255:0;
    img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=rand()*10;
  }
  gc.putImageData(img,0,0);c.fillStyle=c.createPattern(grain,'repeat'); c.fillRect(0,0,w,h);
  for(let i=0;i<w*h/530;i++){
    const x=rand()*w,y=rand()*h;
    line([[x,y],[x+rand()*9-4,y+rand()*6-3]],'#bed6e51a',.54);
  }
  const inset=Math.round(Math.min(w,h)*.022)+.5;
  rect(inset,inset,w-inset*2,h-inset*2,'#7098b370');
  for(const x of [inset,w-inset]) for(const y of [inset,h-inset]) {
    cross(x,y,Math.min(inset*.8,12),blue,.9);arc(x,y,3,blue,.9,paper);
  }
  const edge=h<560?Math.round(.105*h):Math.round(h*.045+46);
  for(const y of [edge,h-edge]){
    line([[inset,y],[w-inset,y]],'#719abb82',.85);
    for(const x of [w*.25,w*.5,w*.75]) cross(x,y,4,blue,.8);
  }
}
export function resize() {
  w=innerWidth; h=innerHeight; dpr=Math.min(devicePixelRatio||1,2.5);
  portrait=w/h<=.9;touch=matchMedia('(pointer:coarse),(max-width:760px)').matches;
  for(const el of [base,canvas]) {
    el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);
    c=el.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0);
    if(el===base)sheet();
  }
  const top=h<560?h*.105:h*.045+46;
  const room=touch && (portrait || h>=560)? Math.max(145,h*.26):top;
  const margin=touch && h<560 && !portrait?125:w*.048;
  u=Math.min((w-margin*2)/17.8,(h-top-room-51)/11.65);
  ox=w/2-u*8; oy=top+27+(h-top-room-27-u*10)/2;
  const root=document.documentElement.style;
  root.setProperty('--board',16*u+'px');root.setProperty('--top',Math.max(top+6,oy-u*.9-22)+'px');
}

// The plates use a polar coordinate system so each joint mates with its
// neighbors as the spine flexes. Local y points toward the outside rail.
function armor(i,n,a,b,r,R,t) {
  const f=i/n, wide=39-27*Math.pow(f,2.65);
  const outer=(angle,offset)=>C(r+(R-r)*angle+offset*wide,a+(b-a)*angle);
  const poly=(points,fill,stroke=light,weight=1)=>line(points.map(p=>outer(...p)),stroke,weight,fill);
  poly([[-.12,-.74],[1.12,-.74],[1.12,.77],[-.12,.77]],dark,blue,1.35);
  for(let j=0;j<5;j++) line([outer(.72+.063*j,-.66),outer(.72+.063*j,.75)],j%2?faint:light,1.25);
  poly([[-.2,-.61],[.56,-.81],[.84,-.7],[.98,-.37],[.97,.49],[.81,.84],[.35,1],[-.17,.89],[-.41,.42],[-.37,-.25]],steel,white,1.65);
  poly([[-.17,.88],[.38,.99],[.83,.83],[.66,.56],[.11,.6],[-.38,.42]],light,white,1);
  poly([[-.33,.32],[.03,.5],[.58,.48],[.85,.24],[.92,-.19],[.55,-.44],[.06,-.42],[-.38,-.22]],'#12324f',blue,.95);
  const shade=[[-.28,-.34],[.46,-.58],[.89,-.4],[.58,-.79],[.12,-.82]].map(p=>outer(...p));
  hatch(shade,blue,3.1);
  line([outer(-.17,-.63),outer(.52,-.84),outer(.84,-.68)],white,1.35);
  line([outer(.02,.71),outer(.4,.8),outer(.63,.71)],steel,1.3);
  line([outer(-.25,.23),outer(.2,.37),outer(.6,.28)],light,.87);
  if(i%4===0 || i===n-1) {
    poly([[.1,-.67],[.29,-.72],[.3,.54],[.12,.56]],'#835e2a',brass,1);
    bolt(...outer(.24,0),Math.max(3,wide*.176));
  } else {
    const [x,y]=outer(.23,0);
    arc(x,y,wide*.155,white,1.3,paper);arc(x,y,wide*.065,null,0,i%3?blue:brass);
  }
  if(i%4===2)line([outer(.36,-.36),outer(.65,-.24),outer(.68,.14)],white,1);
}
function skull(t) {
  // Broad temporal shield, articulated lower jaw, split drafting point.
  const bite=.035*Math.sin(t*1.7);
  const plate=(p,fill=steel,col=white,l=1.65)=>line(p,col,l,fill);
  plate([[-39,-23],[12,-43],[65,-38],[97,-23],[64,5],[-31,32]],dark);
  local(7,-24,bite);
  plate([[-10,5],[32,-18],[65,-23],[115,-18],[132,-10],[80,-6],[42,4],[8,25]],steel);
  plate([[10,-7],[40,-18],[110,-17],[69,-12],[46,-8],[21,4]],light);
  hatch([[46,-7],[119,-11],[80,-7],[37,6]],white,4);
  plate([[82,-9],[94,-7],[97,5]],white);
  plate([[54,-6],[68,-6],[73,6]],white);
  c.restore();
  plate([[-60,35],[-20,53],[32,50],[66,38],[91,29],[123,23],[144,11],[138,1],[97,2],[44,0],[-12,-25],[-50,-12]],dark);
  plate([[-57,35],[-23,52],[25,51],[64,37],[22,35],[-5,20]],light);
  plate([[-47,22],[-7,47],[29,43],[8,21],[-1,7],[-34,-1]],'#20486a');
  hatch([[-36,21],[-4,40],[16,39],[-1,24],[-13,11]],light,4);
  plate([[-9,-22],[-35,-5],[-46,12],[-3,1],[27,-9],[56,-15],[30,-24],[7,-32]],steel);
  plate([[-39,4],[-7,6],[30,-9],[18,-18],[-9,-16]],'#0f2b47',blue,1);
  plate([[11,48],[54,40],[85,28],[119,24],[145,12],[109,15],[66,21],[49,24],[30,27]],light);
  plate([[21,35],[48,28],[80,28],[59,38],[31,44]],steel,white,1.25);
  plate([[4,19],[35,28],[78,18],[101,8],[69,4],[32,-2],[1,7]],'#123756');
  plate([[20,19],[56,21],[79,13],[45,5],[31,8]],paper,white);
  plate([[32,17],[49,20],[66,15],[50,9],[40,10]],brass,brass,.8);
  line([[48,9],[46,20]],paper,3.1);
  plate([[47,1],[87,14],[121,11],[144,10],[138,1],[118,-2],[95,-1],[70,-4]],steel);
  plate([[109,11],[144,12],[138,1],[127,2],[132,6]],white);
  plate([[115,-1],[129,-1],[116,-22],[117,-8]],white);
  plate([[90,-1],[101,-1],[93,-12]],light);
  line([[74,7],[103,8],[114,5]],white,1);
  line([[28,-4],[62,-11],[80,-6]],blue,1.2);
  for(let j=0;j<4;j++)line([[-21+j*6,16+j*2],[-26+j*6,21+j*2]],paper,2);
  bolt(-8,-5,10);bolt(-28,28,3); bolt(17,-17,4);
  arc(-8,-5,17,brass,1,null,.1,4.2,[3,2]);
  line([[133,-12],[150,-9],[160,-12]],brass,1.7);
  line([[150,-9],[159,-6]],brass,1.2);
}
function clamp() {
  const parts=[[-27,-15],[-14,-20],[5,-20],[22,-10],[39,-9],[48,-4],[26,0],[48,5],[38,10],[19,11],[3,20],[-18,17],[-27,11]];
  line(parts,brass,2.2,dark);
  line([[-15,16],[0,16],[19,8],[34,8],[20,4],[8,4],[-13,9]],brass,1.4,brass);
  line([[-18,-16],[3,-15],[19,-7],[42,-5],[4,-6],[-18,-9]],brass,1,brass);
  bolt(-5,0,8);line([[8,-2],[23,-2]],light);
}
export function cover(t,noText) {
  c.clearRect(0,0,w,h);
  let scale=Math.min(w*.48/600,h*.785/600),cx=w*.727,cy=h*.495;
  if(portrait) {
    const y=document.querySelector('#cover').getBoundingClientRect().top;
    const top=h*.045+47;
    scale=Math.min(w*.91/600,(y-top-8)/560);cx=w*.5;cy=(y+top)/2;
  }
  local(cx,cy,0,scale);
  c.lineJoin='round';
  // Vernier plate, compass diagonals and registration marks.
  for(let i=0;i<4;i++) {
    local(0,0,i*pi/2);
    line([[0,10],[0,291]],'#7099b9',.92,null,[13,5,2,5]);
    line([[24,24],[204,204]],faint,.75,null,[6,6]);
    cross(0,267,7,white);cross(192,192,6,blue);
    line([[184,192],[163,192]],blue,.85);line([[192,184],[192,163]],blue,.85);
    c.restore();
  }
  for(const r of [106,135,189,248,267]) arc(0,0,r,r===248?blue:faint,r===248?1.1:.85,null,0,tau,r===189?[6,4]:[]);
  for(let i=0;i<180;i++){
    const a=i*tau/180;
    line([C(250,a),C(i%5?255:264,a)],i%5?faint:light,i%5?.9:1.5);
  }
  for(const [a,b] of [[-83,-44],[12,57],[117,165]])arc(0,0,261,light,1.4,null,a*rad,b*rad);
  const a0=-109*rad,a1=165*rad,n=29;
  const radius=i=>190+Math.sin(i*.35+t*1.14)*2.1+5*Math.sin(i*.15);
  for(let i=n-1;i>=0;i--)armor(i,n,a0+(a1-a0)*i/n,a0+(a1-a0)*(i+1)/n,radius(i),radius(i+1),t);
  local(...C(radius(n),a1),a1+pi/2);clamp();c.restore();
  local(...C(radius(0),a0),145*rad+Math.sin(t*1.14)*.016,1.05);skull(t);c.restore();
  const tip=C(radius(n),a1);
  line([[tip[0]-12,3],[-197,-17],[-193,-43]],brass,1.8,null,[4,5]);
  arc(0,0,88,blue,1,null,-2.8,2.82,[2,6]);
  local(0,0,pi/4);
  rect(-46,-46,92,92,blue,1,null,[6,5]);
  for(const x of [-46,46])for(const y of [-46,46]) rect(x-2.5,y-2.5,5,5,white,1,dark);
  c.restore();
  for(let i=0;i<4;i++) {
    local(0,0,i*pi/2);
    line([[36,0],[51,0]],red,1.6);
    arc(0,0,73,light,1.35,null,-.13,.13);
    c.restore();
  }
  fault(0,0,26+1.7*Math.sin(t*2.8),t);
  const callout=(points,str,align)=>{
    line(points,light,1.05);
    target(...points[0],4,white);
    const [x,y]=points.at(-1);
    if(!noText) {
      const width=str.length*7.4+6;
      rect(x-(align==='right'?width:3),y-19,width,15,null,0,'#0e2944ed');
      label(str,x,y-11,12,light,align);
    }
  };
  callout([[-84,-203],[-145,-252],[-242,-252]],'01 / NIB','left');
  callout([[-190,53],[-244,107],[-313,107]],'02 / CLAMP','left');
  callout([[126,137],[226,221],[289,221]],'03 / RELAY','right');
  if(!noText) {
    for(const [a,str] of [[-60,'030°'],[-30,'060°'],[0,'090°'],[90,'180°'],[150,'240°']])label(str,...C(286,a*rad),10,blue,'center');
  }
  c.restore();
}

const pos=p=>[X(p)*u,Y(p)*u];
const center=p=>[(X(p)+.5)*u,(Y(p)+.5)*u];
const angle=d=>d===1?0:d===32?pi/2:d===-1?pi:-pi/2;
function capacitor(p,t) {
  local(...center(p),0,u/50);
  arc(0,0,14,brass,1.4,dark);
  arc(0,0,17,brass,1,null,t*1.6,t*1.6+4.2,[4,3]);
  for(const s of [-1,1]) {
    line([[s*3,-8],[s*3,8]],brass,3.5);
    line([[s*5,0],[s*12,0]],brass,2);
  }
  c.restore();
}
function source(s,t,frozen,pulse) {
  const color=frozen?blue:red;
  local(...center(s.p),0,u/50);
  arc(0,0,18,color,.9,null,-.58+t,.58+t);
  arc(0,0,18,color,.9,null,pi-.58+t,pi+.58+t);
  if(s.kind==='wave') fault(0,0,12+pulse*2,t,color);
  if(s.kind==='jaw')for(const i of [-1,1]) {
    line([[-13,i*13],[13,i*13],[13,i*6],[8,i*2],[4,i*6],[0,i*2],[-4,i*6],[-8,i*2],[-13,i*6]],color,1,color);
  }
  if(s.kind==='divider') {
    for(const i of [-1,1])line([[0,-10],[i*12,14],[i*3,7]],color,2,color);
    arc(0,-9,5,color,2,dark);
    line([[-10,2],[10,2]],color,1.7);
  }
  c.restore();
}
function attack(a,impact,alpha=1) {
  const {points,s,eta}=a;
  c.save(); c.globalAlpha=alpha*(impact?1:eta===0?.94:eta===1?.48:.28);
  const pointSet=new Set(points);
  const stroke=impact?3.2:1.5;
  for(const p of points) {
    const [x,y]=pos(p);
    for(const d of [1,32]) if(pointSet.has(p+d) && (s.kind!=='wave'||a.r===0 ||
        (d===1?Y(p)===Y(s.p)-a.r || Y(p)===Y(s.p)+1+a.r:X(p)===X(s.p)-a.r || X(p)===X(s.p)+1+a.r))) {
      line([[x,y],pos(p+d)],red,stroke,null,impact?[]:[u*.14,u*.09]);
    }
    local(x,y,pi/4);
    const sz=Math.max(2,u*.064);
    if(impact)rect(-sz,-sz,sz*2,sz*2,white,1,red);
    else cross(0,0,sz*1.55,red,1.55);
    c.restore();
  }
  if(s.kind==='jaw') {
    for(const i of [0,1]) {
      local(...pos(a.row?at(16*i,a.k):at(a.k,10*i)),pi*i+(a.row?0:pi/2),u/48);
      line([[-19,-14],[-8,-14],[1,0],[-8,14],[-19,14]],red,1.4,impact?red:dark);
      for(let k=0;k<4;k++)line([[-16,-9+k*6],[-11,-9+k*6]],red,1.8);
      c.restore();
    }
  }
  if(s.kind==='divider') {
    const [x,y]=center(s.p), [xx,yy]=center(a.target);
    const a0=Math.atan2(yy-y,xx-x);
    arc(x,y,u*.73,red,1.25,null,a0-.48,a0+.48,[4,3]);
    line([[x,y],[xx,yy]],red,1,null,[3,4]);
  }
  c.restore();
}
function instruments(g,pulse,shape,phase) {
  const small=u<31;
  const y=10*u+Math.min(u*.79,33);
  line([[0,y],[16*u,y]],faint,1.2);
  const progress=g.sdk.getIntensityPhase().progress;
  line([[0,y],[16*u*progress,y]],brass,2);
  for(let i=0;i<=136;i++) {
    const x=16*u*i/136;
    const bar=g.sdk.analysis.beats[i]?.beatInBar===0;
    line([[x,y-2],[x,y+(bar?6:2)]],i/136<=progress?brass:bar?blue:faint,1);
  }
  for(const b of [0,30,65,106,136]) {
    local(16*u*b/136,y,pi/4);
    rect(-3,-3,6,6,light,1,b/136<=progress?brass:paper);
    c.restore();
  }
  const top=-u*.55;
  for(let i=0;i<4;i++) {
    const x=i*u*.5;
    cross(x,top,u*.16,g.sdk.health>i*25?white:faint,Math.max(2,u*.078));
    arc(x,top,u*.207,g.sdk.health>i*25?blue:faint,.82);
  }
  const tier=Math.log2(shape?risk(shape.area):1);
  for(let i=0;i<4;i++) {
    const x=(13.1+i*.34)*u;
    line([[x,top+u*.12],[x+u*.1,top-u*.12],[x+u*.24,top-u*.12],[x+u*.14,top+u*.12]],brass,.8,i<=tier?brass:paper);
  }
  for(const i of [0,1]) {
    local((15.33+i*.53)*u,top,0,u/42);
    rect(-8,-7,16,14,brass,1.2,g.charge>i?brass:paper);
    line([[-3,-10],[-3,10],[3,10],[3,-10]],g.charge>i?paper:brass,1.5);
    c.restore();
  }
  // The index arm passes the center detent at each recorded beat.
  local(8*u,top+.16*u,0,u/48);
  arc(0,0,24,blue,1,null,-pi*.77,-pi*.23);
  for(let i=-3;i<=3;i++)line([C(20,-pi/2+i*.26),C(25,-pi/2+i*.26)],i?blue:white,i?1:2);
  line([[0,0],C(29,-pi/2+Math.sin(phase*pi)*(g.sdk.nextBeatIdx%2?1:-1)*.79)],white,2.2);
  bolt(0,0,4);
  for(let i=0;i<4;i++){
    const x=(i<2?-58:24)+i%2*17;
    rect(x-4,-9,8,6,blue,1,g.phase>i?light:dark);
  }
  c.restore();
  if(g.frozen) for(let i=0;i<g.freeze;i++) {
    const x=(6+i*.5)*u; line([[x,10.33*u],[x+.4*u,10.33*u]],brass,3);
  }
  if(!small && !g.sdk.noText && !g.frozen) {
    for(let i=0;i<=16;i+=2)label(String(i).padStart(2,'0'),u*i,10.33*u,10,blue,'center');
    for(let i=0;i<=10;i+=2)label(String(i).padStart(2,'0'),-u*.44,u*i,10,blue,'center');
  }
}
function nib(x,y,d,pulse) {
  local(x,y,angle(d),u/50);
  c.scale(1+pulse*.1,1-pulse*.04);
  line([[-14,-11],[4,-11],[22,0],[4,11],[-14,11],[-9,0]],dark,2,white);
  line([[-12,-9],[-7,0],[-12,9]],blue,2.5);
  arc(1,0,4,dark,1,dark);
  line([[1,0],[23,0]],dark,2.2);
  arc(1,0,1.5,null,0,brass);
  c.restore();
}
function trail(g,shape,move,dir,t,pulse) {
  const path=g.path, coords=path.map(pos), [tx,ty]=coords[0], next=g.head+dir;
  const [hx,hy]=coords.at(-1);
  if(shape) {

    line([[tx,ty],[hx,hy]],brass,2.4,null,[u*.16,u*.085]);
    note.hidden=false;
    note.style.left=Math.max(39,Math.min(w-39,ox+(tx+hx)/2+((tx===hx)?(tx>8*u?-1:1)*Math.max(34,u*.85):0)))+'px';
    note.style.top=oy+(ty+hy)/2+((ty===hy)?(ty>5*u?-1:1)*u*.48:0)+'px';
    note.textContent=shape.area+' □  ×'+risk(shape.area);
  }
  if(g.index<9 && path[0]===start) {
    let p=start;
    for(const d of guide.slice(0,8)) {
      const q=p+d;
      if(!path.includes(q)) {
        line([pos(p),pos(q)],'#b5e9f2b0',1.6,null,[4,5]);
        local(...pos(q),angle(d),u/42);
        line([[-5,-4],[0,0],[-5,4]],light,1.45);
        c.restore();
      }
      p=q;
    }
  }
  if(move){
    const frac=1-Math.pow(1-Math.min(1,(t-move.t)/.124),3);
    const [x,y]=pos(move.last);
    coords[coords.length-1]=[x+(hx-x)*frac,y+(hy-y)*frac];
  }
  if(path.length>1) {
    c.lineJoin='round';
    line(coords,dark,u*.28);
    line(coords,white,u*.17+1.5);
    line(coords,steel,Math.max(.9,u*.17-1.5));
    for(let i=1;i<coords.length-1;i++){
      const [x,y]=coords[i];
      local(x,y,0,u/46);
      bolt(0,0,path[i+1]-path[i]!==path[i]-path[i-1]?5:3);
      c.restore();
    }
    local(tx,ty,angle(path[1]-path[0]),u/46);
    rect(-9,-10,15,20,brass,2,dark);
    for(const s of [-1,1])line([[-5,7*s],[10,7*s],[12,5*s]],brass,2.4);
    bolt(-3,0,3.8); c.restore();
  }
  if(path.length===17) {
    local(...pos(path[1]),pi/4);
    rect(-u*.18,-u*.18,u*.36,u*.36,brass,1.25,null,[3,2]);c.restore();
  }
  local(...pos(next),angle(dir),Math.max(u/46,.48));
  const color=inside(next)&&!path.includes(next)?cyan:red;
  line([[-10,-7],[-3,0],[-10,7]],color,2.4);
  line([[-3,-7],[4,0],[-3,7]],color,2.4);c.restore();
  nib(...coords.at(-1),g.dir,pulse);
}
function effect(e,t) {
  const age=t-e.t;
  if(age<0)return;
  const k=Math.min(1,age/e.life);
  c.save();c.globalAlpha=1-k;
  if(e.type==='strike' && age<.24)for(const a of e.live)attack(a,true,1-age/.24);
  if(e.type==='seal'){
    const points=e.path.map(pos);
    line(points,white,2.3,age<.08?'#f2f7fcd0':'#f4c15235');
    const [x,y]=points.at(-1);
    if(k<.5)line(points.map(([a,b])=>[a+(x-a)*k*2,b+(y-b)*k*2]),brass,2.4);
    if(!e.hide && e.points)label('+'+e.points,x,y-u*(.55+k),Math.max(14,u*.38),brass,'center');
  }
  if(e.type==='tear')line(e.trail.map(pos),red,2);
  if(e.type==='slip') {
    local(...pos(e.p),pi/4);
    cross(0,0,u*.4,red,3);c.restore();
  }
  if(e.type==='cast')rect(-5,-5,u*16+10,u*10+10,brass,2.5);
  if(e.dust) for(const p of e.dust){
    const x=u*(p.x+p.vx*k),y=u*(p.y+p.vy*k+.44*k*k);
    line([[x,y],[x+p.vx*u*.09,y+p.vy*u*.09]],p.col,1.6);
  }
  c.restore();
}
export function particles(e) {
  const a=e.path?.[0]??e.p, b=e.path?.at(-1)??a;
  return Array.from({length:e.path?50:24},(_,i)=>{
    const f=Math.random(),vx=Math.random()*2-1,vy=Math.random()*2-1;
    return {x:X(a)+(X(b)-X(a))*f,y:Y(a)+(Y(b)-Y(a))*f,vx,vy,col:i%3?white:e.type==='tear'?red:brass};
  });
}
export function board(g,input,events) {
  c.clearRect(0,0,w,h);note.hidden=true;
  const t=g.sdk.songTime,pulse=g.sdk.beatPulse,shape=seam(g.path);
  const {phase}=g.sdk.getBeatSyncInfo();
  const torn=events.find(e=>e.type==='tear');
  margins(g,phase,pulse,shape);
  local(ox+(torn?Math.sin((t-torn.t)*83)*4*Math.max(0,1-(t-torn.t)*6):0),oy);
  rect(0,0,16*u,10*u,null,0,'#0b223ad9');
  for(let x=0;x<=16;x++){
    line([[u*x,0],[u*x,10*u]],x%4?'#365878':'#4c7292',.85);
    for(let y=0;y<=10;y++) {
      if(!x)line([[0,y*u],[16*u,y*u]],y%5?'#365878':'#4c7292',.85);
      cross(u*x,u*y,Math.max(1.5,u*.05),x%4||y%2?'#7697b4':'#b8d9ee',1);
    }
  }
  rect(0,0,u*16,u*10,g.frozen?brass:light,1.45);
  rect(-5,-5,u*16+10,u*10+10,g.frozen?brass:faint,.9);
  for(let i=0;i<4;i++) {
    local(i===1||i===2?16*u:0,i>=2?10*u:0,i*pi/2);
    line([[-5,13],[-5,-5],[13,-5]],white,2.1);c.restore();
  }
  instruments(g,pulse,shape,phase);
  if(shape){
    c.save();c.globalAlpha=.69;hatch(g.path.map(pos),brass,8);c.restore();
  }
  if(g.freeze<=1)for(const a of g.attacks)attack(a,false);
  for(const e of events)if(e.type==='strike')effect(e,t);
  for(const s of g.sources)source(s,t,g.frozen,pulse);
  for(const p of g.caps)capacitor(p,t);
  trail(g,shape,events.findLast(e=>e.type==='move'),input.dir||g.dir,t,pulse);
  for(const e of events)if(e.type!=='strike'){e.hide=g.sdk.noText;effect(e,t)}
  c.restore();
}

// Margin studies share the same mechanical parts and scale as the title plate.
function margins(g,phase,pulse,shape) {
  const room=ox-Math.min(w,h)*.025, scale=Math.min(room/247,u/43,1.6);
  const noText=g.sdk.noText;
  const time=g.sdk.songTime;
  const last=g.sdk.analysis.beats[Math.max(0,g.sdk.nextBeatIdx-1)];
  if(portrait && oy>218){
    local(w/2,oy-104,0,.8);
    metronome(phase,last.beatInBar,pulse);
    c.restore();
  }
  if(touch || scale<.73 || h<560)return;
  const mid=oy+5*u, left=(ox+w*.022)/2;
  local(left,mid,0,scale);
  for(let i=0;i<48;i++){
    const a=i*pi/24;
    line([C(i%4?80:76,a),C(84,a)],i%4?faint:blue,1);
  }
  arc(0,0,88,faint,1);
  arc(0,0,72,blue,.8,null,0,tau,[2,5]);
  for(let i=0;i<4;i++){
    const start=-pi/2+pi*i/2;
    arc(0,0,76,i<=last.beatInBar?brass:faint,i===last.beatInBar?2.5:1.2,null,start+.06,start+pi*.5-.06);
    cross(...C(88,start),5,blue);
  }
  local(0,0,0,.30);
  const n=20;
  for(let i=n-1;i>=0;i--)armor(i,n,(-99+255*i/n)*rad,(-99+255*(i+1)/n)*rad,179,179,time);
  local(...C(179,-99*rad),144*rad+.03*pulse,1.06);skull(time);c.restore();
  local(...C(179,156*rad),246*rad);clamp();c.restore();
  c.restore();
  metronome(phase,last.beatInBar,pulse);
  if(!noText){
    label('BEAT  /  '+String(last.bar+1).padStart(2,'0')+'.'+(last.beatInBar+1),0,-112,12,blue,'center');
    label(g.sdk.bpm+' BPM',0,112,11,blue,'center');
  }
  c.restore();
  local(w-left,mid,0,scale);
  const level=shape?risk(shape.area):0;
  const cells=[[1,1],[3,2],[4,3],[5,4]];
  if(!noText)label('SEAL  /  AREA',0,-112,12,blue,'center');
  for(let i=0;i<4;i++){
    const [a,b]=cells[i],y=-70+47*i,lit=level===2**i;
    const color=lit?brass:blue;
    line([[-70,y+23],[70,y+23]],faint,.8,null,[2,4]);
    for(let x=0;x<a;x++)for(let j=0;j<b;j++) {
      rect(-63+x*7,y-b*3.5+j*7,5,5,color,.85,lit?brass:steel);
    }
    if(!noText){
      label(String(a*b).padStart(2,'0')+' □',-2,y,12,color,'center');
      label('×'+2**i,64,y,15,lit?brass:light,'right');
    }else for(let j=0;j<=i;j++)line([[32+j*9,y+6],[36+j*9,y-6]],color,3);
  }
  if(!noText)label('PEAK   ×'+g.sdk.peakMultiplier,0,112,11,brass,'center');
  c.restore();
}
function metronome(phase,beat,pulse){
  arc(0,0,34,blue,1,null,-2.53,-.61);
  for(let i=-3;i<=3;i++){
    const a=-pi/2+i*.3;line([C(29,a),C(34,a)],i?blue:white,1.1);
  }
  const a=-pi/2+Math.sin(phase*pi)*(beat%2?1:-1)*.89;
  line([C(-10,a),C(38,a)],white,1.8);
  arc(...C(29,a),3+3*pulse,brass,1,brass);
  bolt(0,0,5);
  for(let i=0;i<4;i++)rect(i*11-20,17,7,6,i===beat?brass:blue,1,i===beat?brass:paper);
}
