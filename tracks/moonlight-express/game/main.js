import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';

const $ = id => document.getElementById(id);
const json = async path => (await fetch('../' + path + '.json')).json();
const [manifest, analysis, design] = await Promise.all([
  json('manifest'), json('analysis'), json('design/blueprint').catch(() => null)
]);
const sdk = new BeatSDK({ audioUrl: '../audio.mp3', analysis, manifest });
const { beats, onsets, sections, drops } = analysis;
const {blueprintBg:blue, draftInk:white, brassGold:gold, redline:red,
  cyanSignal:cyan} = design?.palette || manifest.palette;
const ice='#bad5e9', steel='#739ab9', dark='#07172a', sky='#305479', TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function smooth(x){const u=clamp(x);return u*u*(3-2*u)}
const lerp=(a,b,u)=>a+(b-a)*u;
const pad=(n,size=2)=>String(n).padStart(size,'0');
const number=n=>Math.round(n).toLocaleString('en-US');
const world=$('world'), ink=$('ink'), paper=document.createElement('canvas');
let c=world.getContext('2d'), type=ink.getContext('2d');
let W,H,mobile,scale,px,ox,oy,cache='',now=0;
function stack(x,y,r=0,s=1,sy=s){c.save();c.translate(x,y);c.rotate(r);c.scale(s,sy)}
function pop(){c.restore()}
function paint(path,fill,stroke,w=1){
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(path)}
}
function path(d,fill,stroke,w){paint(new Path2D(d),fill,stroke,w)}
function line(x,y,X,Y,col=white,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function box(x,y,w,h,col,edge,l=1){
  if(col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  if(edge){c.strokeStyle=edge;c.lineWidth=l;c.strokeRect(x,y,w,h)}
}
function circle(x,y,r,fill,edge,l=1){
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=l;c.stroke()}
}
function arc(x,y,r,a,b,col,w=1){c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function text(str,x,y,size=15,col=white,align='center',weight=500,space=0){
  if(sdk.noText)return;
  type.save();type.translate(x,y);type.textAlign=align;type.textBaseline='middle';
  type.font=weight+' '+size+'px "IBM Plex Mono","SF Mono",Menlo,Consolas,monospace';
  type.letterSpacing=space+'px';type.fillStyle=col;type.fillText(str,0,0);type.restore();
}
function ticks(x,y,r,n,col,len=6,a=0,b=TAU){
  stack(x,y);c.rotate(a);
  for(let i=0;i<n;i++){line(r,0,r+(i%5?len*.45:len),0,col,i%5?1:1.5);c.rotate((b-a)/n)}pop();
}
function cross(x,y,s=7,col=steel){line(x-s,y,x+s,y,col);line(x,y-s,x,y+s,col);circle(x,y,2,blue,col)}
function star(x,y,r,col=white){
  stack(x,y,0,r);path('M0 -1 Q.05 -.08 .74 0 Q.05 .08 0 1 Q-.05 .08 -.74 0 Q-.05 -.08 0 -1',col);pop()
}
function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function resize(){
  mobile=innerWidth/innerHeight<1.06;
  scale=mobile?Math.min(innerWidth/648,innerHeight/1080):Math.min(innerWidth/1440,innerHeight/810);
  W=mobile?648:1440;H=mobile?innerHeight/scale:810;
  ox=(innerWidth/scale-W)/2;oy=(innerHeight/scale-H)/2;
  px=Math.min(2.5,devicePixelRatio||1,3300/innerWidth);
  for(const el of [world,ink,paper]){
    el.width=Math.round(innerWidth*px);el.height=Math.round(innerHeight*px);
    el.getContext('2d').setTransform(scale*px,0,0,scale*px,ox*scale*px,oy*scale*px);
  }
  Object.assign($('sheet').style,{width:W+'px',height:H+'px',transform:`translate(${ox*scale}px,${oy*scale}px) scale(${scale})`});
  document.body.classList.toggle('portrait',mobile);
  cache='';layout();
}
function sheet(){
  const random=rng(78), x0=-ox,y0=-oy,w=W+2*ox,h=H+2*oy;
  box(x0,y0,w,h,blue);
  const wash=c.createRadialGradient(W*.59,H*.44,30,W*.55,H*.45,W*.74);
  wash.addColorStop(0,'#1c497a72');wash.addColorStop(1,'#041426a8');
  box(x0,y0,w,h,wash);
  for(let x=0;x<w;x+=20)line(x+x0,y0,x+x0,h+y0,x%100?'#4774a01f':'#5283ac36');
  for(let y=0;y<h;y+=20)line(x0,y+y0,w+x0,y+y0,y%100?'#4774a01f':'#5283ac36');
  for(let i=0;i<18000;i++){
    const x=random()*w+x0,y=random()*h+y0;
    line(x,y,x+random()*3,y+random()*2-1,i%2?'#b7e5ff0c':'#000b1c26',.7)
  }
  const f=mobile?18:30;
  box(f,86,W-2*f,H-168,null,'#658fb277');
  for(const x of [f,W-f])for(const y of [86,H-82])cross(x,y,10,ice);
  for(let x=f+20;x<W-f;x+=20)for(const y of [86,H-82])line(x,y,x,y+(y===86?1:-1)*((x-f)%100?3:7),'#739ab978');
  for(let y=106;y<H-90;y+=20)for(const x of [f,W-f])line(x,y,x+(x===f?1:-1)*((y-86)%100?3:7),y,'#739ab978');
}
function texture(){
  const rand=rng(439);
  const buf=c.getImageData(0,0,paper.width,paper.height),d=buf.data;
  for(let i=0;i<d.length;i+=4){
    const a=(rand()+rand()-1)*11;
    d[i]+=a;d[i+1]+=a;d[i+2]+=a;
  }
  c.save();c.resetTransform();c.putImageData(buf,0,0);c.restore();
}

// The title is drawn as an engraved railway poster, in the same inks as the board.
function night(){
  const rand=rng(112);
  for(let i=0;i<156;i++){
    const x=652+rand()*756,y=104+rand()*461;
    if(i%13===0)star(x,y,rand()*8+4,ice);else circle(x,y,rand()*1.3+.35,i%3?steel:white)
  }
  const mx=1030,my=330,r=202;
  circle(mx,my,r+19,null,'#aacde48a');ticks(mx,my,r+19,180,steel,10);
  circle(mx,my,r+11,null,'#c9e7f885');
  line(mx,93,mx,602,steel);line(698,my,1400,my,steel);
  c.setLineDash([8,9]);circle(mx,my,r+74,null,'#7099be80');c.setLineDash([]);
  circle(mx,my,r,gold,'#ffda83',2);
  stack(mx,my);c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
  for(let y=-200;y<202;y+=4)line(-210,y,210,y,'#a869272f',1.1);
  for(let i=0;i<5000;i++){
    let x=rand()*410-205,y=rand()*410-205;
    circle(x,y,rand()*1.6,'#97582322')
  }
  for(const [x,y,rad] of [[-133,-98,19],[-162,-51,9],[-82,-82,11],[81,-142,23],[118,-112,10],[143,-77,17],[44,-126,6],[-62,-153,7]]){
    circle(x,y,rad,'#b4782124');arc(x,y,rad+3,.6,3.7,'#ffde8f',1.5)
  }
  pop();
  // Two ranks of art deco towers and the elevated permanent way.
  for(let j=0;j<2;j++){
    let x=665;
    while(x<1420){
      let w=rand()*48+16,h=rand()*124+33+(x>1230?95:0)+(x<811?38:0)-j*26;
      let y=465-h+j*44,col=j?blue:'#234668',edge=j?'#527ca2':'#5a7e9d';
      box(x+w*.26,y-13,w*.48,25,col,edge);if(w>42)line(x+w*.5,y-44,x+w*.5,y,edge,2);
      box(x,y,w,h+75,col,edge);
      for(let a=x+5;a<x+w-4;a+=7)for(let b=y+8;b<466+j*44;b+=12)if(rand()>.49)box(a,b,2,5,rand()>.87?gold:edge);
      x+=w+2
    }
  }
  for(let x=677;x<1440;x+=108){
    box(x,480,108,118,blue);arc(x+54,550,44,Math.PI,TAU,steel,2);arc(x+54,550,53,Math.PI,TAU,sky,6);
    box(x,546,12,46,blue,steel)
  }
  line(665,480,1420,480,steel,3);
  // Wind tears the steam into long tapered bands.
  path('M865 298 C872 263 894 253 944 243 S966 204 1050 201 Q1098 198 1114 184 Q1148 159 1210 176 Q1241 156 1295 156 L1460 156 Q1381 162 1341 186 Q1304 211 1213 205 Q1194 226 1133 222 C1070 222 1085 246 1021 247 S951 293 880 310Z',blue,ice,2);
  for(let i=0;i<5;i++){
    stack(0,i*4);path('M884 284 Q908 251 972 247 T1056 218 Q1077 209 1124 210 T1215 191 Q1259 177 1330 179',null,i%2?sky:steel,1);pop()
  }
  path('M933 233 Q984 220 995 205 T1075 185 M1094 172 Q1125 149 1200 161 M1285 141 H1408 M1291 224 H1384',null,ice,1.3);
  for(let i=0;i<6;i++)line(1225+i*18,232+i*8,1448,232+i*8,steel,1);
}
function wheel(x,y,r,flat=.71){
  stack(x,y,0,flat,1);
  circle(0,0,r,dark,white,3);circle(0,0,r-5,null,steel,2);
  for(let i=0;i<16;i++){line(0,0,r-7,0,steel,3.5);c.rotate(TAU/16)}
  circle(0,0,r*.26,blue,ice,2);circle(0,0,r*.12,gold);pop()
}
function locomotive(){
  // Perspective tracks, sleepers and the bridge parapet.
  path('M488 791 L1460 370 V505 L910 787Z',dark);
  for(let i=0;i<30;i++){
    const k=(i/30)**1.76;
    line(1422-975*k,388+348*k,1488-426*k,398+399*k,sky,2+k*16);
    line(1422-975*k,387+348*k,1488-426*k,397+399*k,ice,1+k*1.4);
  }
  for(const [x,y] of [[430,761],[484,761],[840,761],[905,761],[1100,761]]){
    line(x,y,1620,325,blue,15);line(x,y,1620,325,ice,5);line(x,y+6,1620,325,steel,2)
  }
  // Carriage windows narrow into the distance.
  path('M1160 287 L1470 302 1470 409 1160 504Z',dark,white,2);
  for(let i=0;i<14;i++){
    let x=1183+300*(1-.91**i),w=(1483-x)*.069;
    let y=315+i*1.1,h=43-i*2;
    box(x,y,w,h,gold,white);line(x+1,y+5,x+w,y+5,blue,2)
  }
  for(const y of [297,306,382,393,436,458])line(1170,y,1470,320+(y-320)*.52,y===382?gold:ice,y===382?5:1.5);
  // Boiler jacket, cab fairing and stack.
  path('M838 298 L1100 264 Q1172 251 1218 289 L1226 447 941 555 779 488Z',dark,white,3);
  path('M871 278 L1102 256 Q1166 251 1204 279 L1205 292 902 340Z','#497293',ice,2);
  path('M870 300 L877 263 869 253 871 245 924 237 937 242 937 250 931 255 940 285Z',dark,white,2.6);
  path('M869 253 L930 245 937 250 M883 265 L925 258',null,gold,3);
  path('M1081 289 L1092 252 Q1138 234 1189 259 L1207 269 1205 281Z',dark,white,2);
  path('M1124 285 L1165 281 1169 322 1128 328 Z M1176 280 L1193 279 1198 318 1180 321 Z',gold,white,2);
  path('M1137 284 L1141 326 M1183 280 L1186 320',null,blue,4);
  path('M817 279 Q997 257 1101 262 L1129 403 935 478Z','#173a5b',white,2.5);
  path('M840 277 Q1012 259 1098 264 L1102 278 Q978 284 854 317Z',ice);
  for(let i=0;i<9;i++)line(934+i*4,318+i*5,1110+i,292+i*3,i===0?white:steel,i===0?3:1);
  for(let x of [970,1012,1051,1093]){
    stack(x,266,0,(1125-x)/225+.4,1);path('M0 0 Q40 27 43 107 M5 0 Q45 27 48 107',null,ice,1.5);pop()
  }
  path('M888 420 L1211 337 1228 406 900 526Z',blue,white,2);
  for(let i=0;i<4;i++)line(909,425+i*11,1211,342+i*7,i===1?gold:ice,i===1?8:2);
  for(let i=0;i<35;i++)circle(923+i*8.4,469-i*2.65,1.5,ice);
  path('M924 507 L1231 399 1231 456 902 588Z',dark,ice,2);
  for(let i=0;i<5;i++)wheel(1190-i*53-i*i*2.7,441+i*21+i*i*.94,31+i*7);
  path('M916 535 L1189 430 1189 440 927 557Z',steel,white,2);
  for(let i=0;i<5;i++)circle(1184-i*53-i*i*2.7,438+i*20+i*i,5+i,dark,ice,2);
  path('M925 555 L1026 533 1116 476',null,ice,6);
  for(let j=0;j<4;j++)line(1225,409+j*10,1257,402+j*10,ice,2);
  // Cast nose, inspection hatch, brass beading and slotted pilot.
  path('M751 430 L928 443 967 566 845 630 696 573Z',dark,white,3);
  path('M728 472 L918 514 945 563 838 616 701 569Z','#183a5c',ice,2);
  for(let i=0;i<15;i++)line(737+i*10.9,490+i*2.5,710+i*9.15,566+i*3.2,i%3?steel:ice,3);
  for(let i=0;i<9;i++)line(905+i*2,519+i*4.5,856+i*11,602-i*5,steel,2);
  path('M706 565 L841 610 958 552 966 565 844 629 696 578Z',blue,white,2.5);
  path('M709 572 L844 618 956 563',null,gold,5);
  stack(841,397,.08,.865,1);
  circle(0,0,134,blue,white,3);
  circle(0,0,127,null,steel,4);
  circle(0,0,119,null,white,1.4);
  ticks(0,0,108,76,ice,9);
  circle(0,0,105,dark,ice,2);circle(0,0,96,blue,steel,2);
  arc(0,0,93,3.32,5.62,ice,5);
  arc(0,0,86,.6,2.7,sky,2);
  for(let i=0;i<16;i++){circle(112,0,2.4,white);c.rotate(TAU/16)}
  for(let i=-1;i<=1;i++)line(-85+Math.abs(i)*9,12+i*10,85-Math.abs(i)*9,12+i*10,gold,5);
  circle(0,12,37,blue,gold,3);circle(0,12,30,null,ice);
  path('M7 -10 A23 23 0 1 0 22 21 A22 22 0 0 1 7 -10',gold);star(12,4,8,white);
  for(let i=0;i<3;i++)line(-29+i*5,59+i*6,29-i*5,59+i*6,steel,2);
  circle(-5,-65,32,blue,white,3);circle(-5,-65,24,gold,gold,3);circle(-5,-65,18,'#fff6d1',white,2);pop();
  for(let [x,y] of [[737,468],[926,494]]){
    box(x-11,y-14,22,42,blue,ice,2);circle(x,y,14,blue,white,2);circle(x,y,9,gold);circle(x,y,5,white)
  }
  path('M722 486 L895 532 966 499 970 515 895 552 717 506Z',dark,white,2.5);
  for(let i=0;i<13;i++)circle(734+i*12,499+i*3.2,2,steel);
  path('M777 506 L823 518 809 545 770 534Z',dark,ice,2);
  for(let i=0;i<4;i++)line(775,516+i*4,802,523+i*4,steel,1.6);
  path('M842 332 L635 353 635 426Z','#ffe6a91a');
  line(844,332,646,355,'#ffe4a86b');line(844,332,640,418,'#ffe4a86b');
}

const glyphs={
  M:'M0 100V0L25 56 50 0V100',O:'M0 25Q0 0 25 0T50 25V75Q50 100 25 100T0 75Z',
  N:'M0 100V0L50 100V0',L:'M0 0V100H47',I:'M0 0V100',
  G:'M50 25Q50 0 25 0T0 25V75Q0 100 25 100T50 75V57H30',H:'M0 0V100 M50 0V100 M0 49H50',
  T:'M0 0H50M25 0V100',E:'M47 0H0V100H47 M0 48H38',X:'M0 0L50 100M50 0L0 100',
  P:'M0 100V0H22Q50 0 50 27T22 54H0',R:'M0 100V0H22Q50 0 50 27T22 54H0 M24 54L52 100',
  S:'M48 19Q46 0 24 0Q0 0 0 22Q0 38 25 50T50 78Q50 100 25 100T0 80'
};
function lettering(str,x,y,w,h,col){
  const length=[...str].reduce((a,l)=>a+(l==='I'?30:80),-14);
  type.save();type.translate(x,y);type.scale(w/length,h/116);type.translate(8,8);
  type.lineWidth=16;type.lineCap='square';type.lineJoin='round';type.strokeStyle=col;
  for(const l of str){type.stroke(new Path2D(glyphs[l]));type.translate(l==='I'?30:80,0)}
  type.restore();
}
function posterTransform(ctx){
  if(!mobile)return;
  const s=Math.min(.79,(H-709)/631);
  ctx.translate(324-1028*s,340+Math.max(0,H-713-637*s)*.5-89*s);ctx.scale(s,s)
}
function titleArt(){
  c.save();posterTransform(c);
  c.beginPath();c.rect(mobile?620:649,88, mobile?810:760,638);c.clip();
  night();locomotive();
  for(let i=0;i<3;i++)cross(711+i*305,660,7);
  line(662,661,1390,661,'#8fb2d06e');line(715,127,715,680,'#8fb2d045');
  c.restore();
}
function title(){
  const x=mobile?54:94,y=mobile?117:144;
  if(!sdk.noText){
    lettering('MOONLIGHT',x,y+39,534,mobile?86:110,white);
    lettering('EXPRESS',x,y+(mobile?139:167),438,mobile?86:111,gold);
  }
  for(let i=0;i<4;i++){
    const yy=y+(mobile?157:188)+i*(mobile?14:17);
    path(`M${x+459} ${yy}h${76-i*10}l-6 7H${x+459}Z`,gold)
  }
  for(const dir of [-1,1]){
    for(let i=0;i<3;i++)line(x+35+dir*13,y+i*5,x+35+dir*(35-i*6),y+i*5,gold,2);
  }
  path(`M${x+35} ${y-6}l11 11-11 11-11-11Z`,null,gold,2);star(x+35,y+5,7,gold);
  text('THE MIDNIGHT SWITCHBOARD',x+88,y+6,17,ice,'left',600,3.1);
  line(x+429,y+5,x+534,y+5,steel);circle(x+534,y+5,3,gold);
  c.save();posterTransform(c);
  for(const [a,b,r] of [[786,169,10],[1289,132,8],[704,241,12],[1340,277,7],[824,128,5],[1159,559,8]]){
    star(a,b,r*(1+Math.sin(now*2.4+a)*.26),white)
  }
  star(842,332,24+Math.sin(now*3)*4,'#fffce6');
  for(let i=0;i<16;i++){
    const t=(i/16+now*.31)%1;
    line(906+420*t,242-125*t+12*Math.sin(i*5),913+420*t,241-125*t+12*Math.sin(i*5),ice,1.2)
  }
  c.restore();
  if(!mobile){
    line(1151,623,1202,674,steel);line(1202,674,1367,674,steel);circle(1151,623,3,blue,ice);
    text('FIG. 01  /  M.E. 162',1366,660,12,ice,'right',500,.6);
    text('SCALE  1 : 48',1366,690,11,ice,'right',500,1)
  }
}

// Traffic is scored in measured beats. Each entry owns its entire chain of stops.
const at=i=>beats[i]?.t??(i<0?0:sdk.duration);
function indexAt(seq,t){
  let a=0,b=seq.length;
  while(a<b){const mid=(a+b)>>1;if(seq[mid].t<=t)a=mid+1;else b=mid}
  return a-1
}
const closest=t=>{const i=Math.max(0,indexAt(beats,t));return i+1<beats.length&&t-at(i)>at(i+1)-t?i+1:i};
const nextCorner=l=>(l+2)%3;
const dropBeat=closest(drops[1].t),verseBeat=closest(sections.find(s=>s.label==='verse').start);
let chases=[],payout=null;
let trains,stops,levers,signal,tow,burst,queued,bonus,through,swept,towed,cursor,settled,assisted;
let sparks=[],flashes=[],sounds=[],retrievals=[],input=new Map(),modal='',done=false;
const occupancy=l=>levers[l].loads.reduce((v,t)=>v+t.size,0);
const windowSec=()=>.125*sdk.getDifficultyScale().windowScale;
function timetable(){
  trains=[];stops=beats.map(()=>[]);
  const add=(i,l,kind)=>{
    const count=kind==='inspection'?3:kind==='express'?2:1;
    const tr={i,l,kind,size:kind==='ore'?2:kind==='freight'?1:0,legs:[],timed:0,dead:false};
    for(let j=0;j<count;j++){
      const leg={tr,l,i:i+2*j,j};
      stops[leg.i].push(leg);tr.legs.push(leg);l=nextCorner(l)
    }
    trains.push(tr);
  };
  const bars=beats.map((b,i)=>b.beatInBar===0?i:-1).filter(i=>i>=0);
  const bridge=closest(sections.find(s=>s.label==='bridge').start);
  const outro=closest(sections.find(s=>s.label==='outro').start);
  const inspect=closest(69.2419);
  const F='freight',P='local',X='express',O='ore';
  // A full six-beat approach, then one new decision per bar.
  add(6,0,F);
  [ [0,P],[2,F],[1,F],[2,P],[1,P],[0,F],[0,F],[2,F],[0,P] ]
    .forEach(([l,k],i)=>add(bars[i+2],l,k));
  for(const b of bars){
    if(b<47||b>=203)continue;
    const bar=beats[b].bar,l=bar%3,r=nextCorner(l),s=nextCorner(r);
    if(b<dropBeat){
      add(b,l,bar%2?X:F);add(b+2,bar%2?s:r,bar%2?F:P)
    }else if(b<verseBeat){
      add(b,l,X);add(b+1,l,F);
      if(bar%2)add(b+3,r,F)
    }else if(b<bridge){
      add(b,l,bar%2?X:O);add(b+2,s,bar%2?F:P);if(bar%2===0)add(b+3,r,F)
    }else if(b<outro){
      add(b,l,bar%2?P:O);add(b+2,r,bar%2?F:O);
      if(bar%2)add(b+3,s,X)
    }else if(b<inspect){
      add(b,l,X);add(b+1,l,F);add(b+3,s,bar%2?O:F)
    }else if(b===inspect){
      add(b,0,'inspection');
      for(let j=0;j<3;j++)add(b+1+j*2,[0,2,1][j],F)
    }else if(b>inspect+4){
      add(b,l,O);add(b+1,r,X);add(b+2,l,P)
    }
    if(sdk.difficulty==='overclock'||(sdk.difficulty==='master'&&bar%2===0)){
      // Avoid a third simultaneous throw, including through-service handoffs.
      for(const off of [3,1,2,0]){
        const row=stops[b+off];if(row.length>=2)continue;
        const lane=[r,l,s].find(k=>!row.some(v=>v.l===k)&&
          !stops[b+off-1].some(v=>v.l===k&&v.tr.size===2));
        if(lane!=null){add(b+off,lane,F);break}
      }
    }
  }
  trains.sort((a,b)=>a.i-b.i);
  // Only a real through service followed one beat later on the same switch.
  chases=[];
  for(const tr of trains){
    if(tr.i<dropBeat||tr.legs.length<2)continue;
    for(const {l,i} of tr.legs.slice(0,-1)){
      const wagon=stops[i+1].find(e=>e.l===l&&e.tr.kind==='freight');
      if(!wagon)continue;
      chases.push({tr,l,i});
      if(i===tr.i)tr.chaseWagon=wagon.tr
    }
  }
}
function reset(t=0){
  timetable();
  levers=Array.from({length:3},()=>({side:false,loads:[],beat:-2,lock:-1,kick:-10,hit:-10,bad:-10}));
  signal=bonus=through=swept=towed=0;burst=queued=-1;tow=null;input.clear();
  sparks=[];flashes=[];sounds=[];retrievals=[];payout=null;done=false;
  cursor=settled=Math.max(0,indexAt(beats,t-.00001)+1);
  assisted=sdk.autoPlay||t>0;
  sdk.setRiskMultiplier(1);
  sdk.beatPulse=sdk.dropPulse=0;
}
function risk(){sdk.setRiskMultiplier(burst>=0?8:signal>=4?4:signal>=2?2:1)}
function pickup(i){
  const t=at(i),next=onsets[indexAt(onsets,t+.075)+1];
  return next&&next.t<at(i+1)-.04?next.t:lerp(t,at(i+1),.63)
}
function dust(l,col,n=14){
  const [x,y]=corners[l];
  for(let j=0;j<n;j++){
    const a=j*2.4,v=50+Math.random()*130;
    sparks.push({x,y,col,dx:Math.cos(a)*v,dy:Math.sin(a)*v,t:sdk.songTime})
  }
}
function claim(l,i,key){
  if(tow||!occupancy(l))return;
  tow={l,i,key};sdk.fx.playChip(192,.04,'triangle',.04)
}
function flip(l,i,key){
  const v=levers[l];
  if(v.beat===i||i<v.lock)return;
  v.side=!v.side;v.beat=i;v.kick=sdk.songTime;
  sdk.fx.playChip([293.66,369.99,440][l],.032,'triangle',.055);sdk.fx.playDrum(105,.09);
  if(key!=null)claim(l,i,key)
}
function pull(l,key){
  if(sdk.state!=='playing'||sdk.autoPlay||input.has(key))return;
  if(l===3){if(signal===6)queued=cursor;return}
  if([...input.values()].includes(l))return;
  input.set(key,l);
  const i=closest(sdk.songTime),v=levers[l];
  if(v.beat===i||i<v.lock)return;
  if(Math.abs(at(i)-sdk.songTime)>windowSec()){
    v.lock=indexAt(beats,sdk.songTime)+1;v.bad=sdk.songTime;sdk.fx.playChip(124,.04,'triangle',.045);return
  }
  flip(l,i,key)
}
function release(key){input.delete(key);if(tow?.key===key)tow=null}
function clearKeys(){input.clear();tow=null}
function sweep(i){
  let n=0;
  const tickets=[];
  levers.forEach((v,l)=>{
    n+=occupancy(l);if(v.loads.length)dust(l,gold,26);
    for(let j=0;j<occupancy(l);j++)tickets.push({l,j});
    v.loads.forEach((tr,j)=>retrievals.push({tr,l,j,start:at(i)}));
    v.loads=[]
  });
  payout=n?{tickets,start:at(i),paid:null}:null;
  tow=null;signal=0;bonus=n*50;swept=Math.max(swept,n);burst=i+8;queued=-1;risk();
  sdk.fx.playWhoosh(.10,.34);sdk.fx.playChime(1,.09);
  sounds.push([pickup(i),4],[at(i+1),6])
}
function impact({l,tr,i,j}){
  if(tr.dead||!sdk.health)return;
  const v=levers[l],bad=v.side!==!!tr.size||occupancy(l)+tr.size>2&&!!tr.size;
  const timed=v.beat===i;
  v.hit=sdk.songTime;
  flashes.push({l,tr,i,j,bad,t:v.hit,side:v.side});
  if(bad){
    tr.dead=true;signal=bonus=0;queued=burst=-1;risk();
    if(payout?.paid===null)payout=null;
    sdk.recordMiss(10);v.bad=v.hit;dust(l,red,36);sdk.fx.playDamage(.10);
    if(!sdk.health){sdk.pause();sdk.state='failed'}
    return
  }
  dust(l,white);
  if(timed&&burst<0)tr.timed++;
  if(j+1<tr.legs.length){sdk.fx.playChip(587,.045,'triangle',.065);return}
  if(tr.size){
    v.loads.push(tr);sdk.fx.playDrum(72,.13);
    for(const [key,lane] of input)if(lane===l&&timed)claim(l,i,key)
  }else{
    sdk.fx.playChime(1,.085);
    if(j){through++;sounds.push([pickup(i),4])}
  }
  if(burst<0)signal=Math.min(6,signal+tr.timed);
  risk();sdk.recordSuccess((timed?100:50)+100*j+bonus,1);
  if(bonus)payout.paid=sdk.songTime;
  bonus=0;
}
function traffic(i){return stops[i].filter(e=>!e.tr.dead)}
// Earliest capacity deadline wins the one drum. Reserve a berth pair for ore.
// The driver uses exactly the same latched blades and one-beat tow as a human.
function pilot(i){
  const row=traffic(i);
  for(const e of row)if(levers[e.l].side!==!!e.tr.size)flip(e.l,i);
  let choice=null;
  levers.forEach((v,l)=>{
    if(!v.loads.length)return;
    let space=2-occupancy(l);
    for(let k=i;k<Math.min(i+10,stops.length);k++){
      for(const e of traffic(k))if(e.l===l)space-=e.tr.size;
      if(space<0){
        const urgency=k-(v.loads.length-1)*1.5;
        if(!choice||urgency<choice.urgency)choice={l,urgency};
        break
      }
    }
  });
  if(!choice||tow)return;
  const {l,urgency}=choice,v=levers[l];
  if(urgency>i+4&&v.beat!==i)return;
  if(v.beat!==i){
    if(row.some(e=>e.l===l)||levers.filter(a=>a.beat===i).length>=2)return;
    flip(l,i)
  }
  if(v.beat===i)claim(l,i,'pilot')
}
function downbeat(i){
  if(i===dropBeat)sdk.fx.playChip(1174.66,.035,'triangle',.05);
  if(i===burst){burst=-1;bonus=0;payout=null;risk()}
  if(sdk.autoPlay&&signal===6){
    const busy=stops.slice(i,i+8).flat().length;
    if(levers.reduce((n,_,l)=>n+occupancy(l),0)>=3||busy>=5||i>=186)queued=i
  }
  if(queued===i&&signal===6)sweep(i);
  if(tow&&tow.i<i){
    const {l}=tow;
    levers[l].loads.shift();towed++;tow=null;dust(l,cyan);
    sdk.fx.playChip(247,.05,'triangle',.05);sdk.fx.playWhoosh(.05,.14)
  }
  if(sdk.autoPlay)pilot(i)
}
function advance(t){
  // Hold manual judgements open for late input. Advance in order after a stalled frame.
  while(settled<beats.length&&sdk.health){
    if(cursor===settled){
      if(t<at(cursor))break;
      downbeat(cursor++);
    }
    const row=traffic(settled);
    if(!sdk.autoPlay&&t<at(settled)+windowSec()&&row.some(e=>levers[e.l].beat!==settled))break;
    for(const e of row)impact(e);
    settled++
  }
  sounds=sounds.filter(([when,n])=>{if(t<when)return true;sdk.fx.playChime(n,.07);return false});
}

// Drawing. Sample each cubic by arc length so the axle moves a rail distance
// per recorded beat even around the tight bends of the approach.
let corners,hub,roads,branches,entries,labels,stations,unit;
function rail(a,b,d,e){
  const pts=[a],lengths=[0];
  for(let i=1;i<=100;i++){
    const t=i/100,s=1-t;
    const p=a.map((v,k)=>v*s**3+3*b[k]*t*s*s+3*d[k]*t*t*s+e[k]*t**3);
    lengths.push(lengths.at(-1)+Math.hypot(p[0]-pts.at(-1)[0],p[1]-pts.at(-1)[1]));pts.push(p)
  }
  const len=lengths.at(-1);
  function point(u,off=0){
    const goal=clamp(u)*len;
    let lo=1,hi=100;
    while(lo<hi){let mid=(lo+hi)>>1;if(lengths[mid]<goal)lo=mid+1;else hi=mid}
    const p=pts[lo-1],q=pts[lo],v=(goal-lengths[lo-1])/(lengths[lo]-lengths[lo-1]);
    const rot=Math.atan2(q[1]-p[1],q[0]-p[0]);
    return [lerp(p[0],q[0],v)-off*Math.sin(rot),lerp(p[1],q[1],v)+off*Math.cos(rot),rot]
  }
  return {point,len}
}
function layout(){
  unit=mobile ? .76 : 1;
  const m=H/2;
  corners=mobile?[[146,m-159],[324,m+175],[502,m-159]]:[[405,279],[720,570],[1035,279]];
  const [a,b,d]=corners;
  hub=mobile?[324,m-40]:[720,392];
  labels=mobile?[[143,a[1]-72],[324,b[1]+81],[505,d[1]-72]]:[[405,204],[720,655],[1035,204]];
  const [x,y]=a,[u,v]=b;
  roads=[rail(a,[x+120,y-32],[W-x-120,y-32],d),
    rail(b,[u-103,v-8],[x-12,y+135],a),rail(d,[W-x+12,y+135],[u+103,v-8],b)];
  entries=[rail([34,y+(mobile?160:74)],[x*.34,y],[x*.46,y],a),
    rail([W-34,v+(mobile?180:42)],[W-85,v+4],[u+135,v+43],b),
    rail([W-34,y+(mobile?160:74)],[W-x*.34,y],[W-x*.46,y],d)];
  branches=[rail(a,[x-75,y+121],[mobile?86:318,y+(mobile?236:204)],[mobile?80:135,y+(mobile?305:204)]),
    rail(b,[u-90,v+42],[mobile?115:522,v+48],[mobile?56:263,v+(mobile?180:48)]),
    rail(d,[W-x+75,y+121],[mobile?562:1122,y+(mobile?236:204)],[mobile?568:1305,y+(mobile?305:204)])];
  stations=roads.map(r=>r.point(.51));
  for(const [i,el] of [...document.querySelectorAll('[data-lever]')].entries()){
    const [x,y]=i===3?hub:corners[i];
    el.style.left=x+'px';el.style.top=(y+(i===3?0:i===1?22:-22))+'px'
  }
}
function strokeRail(r,col,w,offset=0,start=0,end=1){
  c.beginPath();
  for(let j=0;j<=72;j++){
    const [x,y]=r.point(lerp(start,end,j/72),offset);
    if(!j)c.moveTo(x,y);else c.lineTo(x,y)
  }
  c.lineWidth=w;c.strokeStyle=col;c.stroke()
}
function track(r,l,branch=false){
  const s=unit;
  strokeRail(r,dark,24*s);
  const n=Math.floor(r.len/((l===0?15:l===1?11:17)*s));
  for(let j=0;j<n;j++){
    const [x,y,a]=r.point(j/n);stack(x,y,a,s);
    line(0,-13,0,13,branch?steel:'#799abb',l===1?2:3);
    if(l===2)line(5,-11,5,11,steel,1.6);pop()
  }
  for(let offset of [-7,7])strokeRail(r,branch?ice:white,1.7*s,offset*s);
  strokeRail(r,blue,3*s);
}
function station(x,y,a){
  stack(x,y,a,unit);
  for(let dir of [-1,1]){
    box(-46,dir*21-5,92,10,blue,gold,1.5);
    for(let i=0;i<14;i++)line(-42+i*6,dir*21+3,-39+i*6,dir*21-3,gold,1.6)
  }
  path('M-12 0L0 -12 12 0 0 12Z',blue,gold,2);circle(0,0,4,gold);pop()
}
const bay=(l,j)=>branches[l].point(1-(48+j*67)*unit/branches[l].len);
function boardArt(){
  const [cx,cy]=hub;
  // Radius guides, a compass rose and extension lines, all beneath the ties.
  for(const r of [139,151,240,340,350]){
    c.setLineDash(r===240?[6,7]:[]);circle(cx,cy,r*unit,null,'#789abb47')
  }
  c.setLineDash([]);ticks(cx,cy,151*unit,120,'#8bb1d477',9);
  for(let i=0;i<12;i++){
    stack(cx,cy,i*TAU/12,unit);line(106,0,303,0,'#7193b54d');pop()
  }
  if(!mobile){
    for(const x of [134,405,720,1035,1306]){
      line(x,179,x,692,'#739ab945');cross(x,693);cross(x,179)
    }
    for(const y of [179,693,483]){
      line(109,y,1331,y,'#739ab945')
    }
    for(const [x,y] of [[164,574],[1255,557]]){
      circle(x,y,36,null,sky);ticks(x,y,36,40,steel);cross(x,y,50);
      stack(x,y,-.45);path('M0 -33 L6 5 0 28 -6 5Z',blue,steel,1.3);path('M0 -33 L0 1 -6 5Z',ice);pop()
    }
  }
  for(let l=0;l<3;l++){
    track(entries[l],l);track(roads[l],l);track(branches[l],l,true);
    station(...stations[l]);
    let [x,y,a]=branches[l].point(1);
    stack(x,y,a,unit);
    box(-9,-23,13,46,blue,ice,2);for(let j=-19;j<21;j+=8)line(-7,j,2,j+5,ice,2.5);pop();
    for(let j=0;j<2;j++){
      stack(...bay(l,j),unit);
      box(-30,-19,60,38,blue,steel,1.6);c.setLineDash([4,4]);box(-24,-14,48,28,null,steel);c.setLineDash([]);
      for(const k of [-1,1])line(k*19,-6,k*19,6,sky,2);pop()
    }
    const [X,Y,A]=entries[l].point(.035);
    stack(X,Y,A,unit);box(-7,-22,14,44,blue,ice,2);
    for(const dir of [-1,1])circle(0,dir*15,3,white);pop()
  }
}
function carriage(x,y,a,tr,holes,sc=1,swing=0){
  const col=tr.size?red:gold,w=tr.size===2?48:28;
  stack(x,y,a,unit*sc);
  for(let z of [-1,1]){
    box(-w+5,15*z-3,12,6,dark,ice);box(w-17,15*z-3,12,6,dark,ice);
    line(-w+10,16*z,w-10,16*z,ice,1.3);circle(swing*3,16*z,2,white)
  }
  if(tr.size){
    box(-w,-14,2*w,28,red,white,1.8);box(-w+4,-10,2*w-8,20,dark);
    c.save();c.beginPath();c.rect(-w+4,-10,2*w-8,20);c.clip();
    for(let i=-w-9;i<w;i+=12)line(i,10,i+10,-10,red,7);
    c.restore();
    if(tr.size===2)box(-5,-14,10,28,blue,white,2);
    path(`M${w} -7 l8 7 -8 7Z`,white)
  }else{
    path('M-30 -14 H16 Q36 -13 36 0 Q36 13 16 14 H-30Z',gold,white,1.8);
    path('M17 -10 Q31 -8 31 0 Q31 8 17 10L20 0Z',blue);line(22,0,32,0,gold,2);
    for(let i=0;i<holes;i++)circle(-6+12*(i-(holes-1)/2),0,4.5,blue,white,1);
    for(let i=0;i<3;i++)line(-27+i*2,-9,-27+i*2,9,blue);
    star(36,0,7+2*swing)
  }
  pop()
}
function cables(t,phase){
  if(t<sections[1].start&&!tow&&burst<0)return;
  for(let l=0;l<3;l++){
    const live=tow?.l===l||burst>=0,col=burst>=0?gold:live?cyan:steel;
    const [x,y]=bay(l,1),[a,b]=hub;
    c.save();c.globalAlpha=live?1:phase==='bridge' ? .85 : .42;
    line(x,y,a,b,blue,5);c.setLineDash([5,4]);c.lineDashOffset=live?-t*80:0;line(x,y,a,b,col,live?3:1.5);
    c.setLineDash([]);circle(x,y,6,blue,col,2);c.restore()
  }
}
// One physical ticket per berth, including both ends of a long hopper.
function punch(x,y,s,crossed=false){
  stack(x,y,0,s);
  path('M-12 -8H12V-3Q6 0 12 3V8H-12V3Q-6 0-12 -3Z',gold,dark,2);
  circle(0,0,3.4,dark);
  if(crossed){
    for(const [color,w] of [[dark,6],[red,3.5]]){
      line(-9,-9,9,9,color,w);line(-9,9,9,-9,color,w)
    }
  }
  pop()
}
function berthPunch(l,j){
  const r=branches[l],offset=(l===2?1:-1)*33*unit;
  return r.point(1-(48+j*67)*unit/r.len,offset)
}
function drumPunch(l,j){
  const a=[Math.PI,Math.PI/2,0][l]+(j-.5)*.35;
  return [hub[0]+72*unit*Math.cos(a),hub[1]+72*unit*Math.sin(a)]
}
function tickets(t){
  for(let l=0;l<3;l++){
    const v=levers[l],n=occupancy(l);
    for(let j=0;j<2;j++){
      const [x,y]=drumPunch(l,j);
      if(j>=n){circle(x,y,4*unit,dark,steel,unit);continue}
      const crossed=tow?.l===l&&j<v.loads[0].size;
      const [X,Y]=berthPunch(l,j);
      punch(X,Y,unit,crossed);punch(x,y,.82*unit,crossed)
    }
  }
  if(!payout)return;
  // A sweep reserves the bonus. Only the first successful dispatch cashes it.
  const {tickets:batch,start,paid}=payout;
  const cash=paid===null?0:clamp((t-Math.max(paid,start+.80))/.28);
  if(cash===1){payout=null;return}
  const goal=W-(mobile?45:69);
  batch.forEach(({l,j},k)=>{
    const u=smooth((t-start-k*.025)/.35);
    const [x,y]=berthPunch(l,j),[a,b]=drumPunch(l,j);
    const X=lerp(x,a,u),Y=lerp(y,b,u)-34*unit*Math.sin(Math.PI*u);
    const flight=smooth((t-start-.31-k*.025)/.36);
    const arrival=lerp(goal-159+k*19,goal-72,smooth(cash));
    punch(lerp(X,arrival,flight),lerp(Y,119+32*cash,flight)-48*Math.sin(Math.PI*flight),
      lerp(unit,.85,flight)*(1-cash*.9))
  });
  if(cash>0)star(goal-162,151,17*Math.sin(Math.PI*cash),gold)
}
function drum(t,b,pulse){
  const [x,y]=hub,active=burst>=0,ready=signal===6;
  const col=active||ready?gold:tow?cyan:ice;
  stack(x,y,0,unit);
  circle(0,0,101,blue,steel,1.5);ticks(0,0,91,60,steel,8);
  circle(0,0,84,dark,col,2);
  stack(0,0,b*.14+(tow?smooth(b-tow.i)*TAU/8:0));
  for(let i=0;i<8;i++){
    arc(0,0,76,.04,.71,col,3);circle(76,0,2.5,col);c.rotate(TAU/8)
  }
  pop();
  arc(0,0,65,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,sdk.songTime/sdk.duration),gold,2.5);
  circle(0,0,60,null,steel);
  for(let i=0;i<4;i++){
    stack(0,0,(i-1.5)*.31);path('M0 -55 L5 -50 0 -45 -5 -50Z',i<Math.log2(sdk.riskMultiplier)+1?gold:sky);pop()
  }
  const count=active?8:6;
  for(let i=0;i<count;i++){
    const lit=i<(active?burst-Math.floor(b):signal);
    box((i-count/2)*11+1,18,8,15,lit?active||ready?gold:cyan:blue,lit?white:steel)
  }
  if(ready||active)star(0,51,8+pulse*4,gold);
  pop();
  text('×'+sdk.riskMultiplier,x,y-unit*12,38*unit,active||ready?gold:white,'center',700);
  text(active?'GOLDEN TIMETABLE':queued>=0?'SWEEP QUEUED':ready?'E  /  SWEEP':tow?'WINCH':'SIGNAL',x,y+unit*119,14*unit,col,'center',700,1.7)
}
function blade(l,tip){
  const [x,y]=corners[l],v=levers[l],t=sdk.songTime;
  const bad=t-v.bad<.26,col=bad?red:v.side?white:gold;
  // Aim at the actual sleepers, including the tighter portrait bends.
  const aim=r=>{
    const [X,Y]=r.point(83*unit/r.len);
    return Math.atan2(Y-y,X-x)
  };
  const a=aim(v.side?branches[l]:roads[l]),old=aim(v.side?roads[l]:branches[l]);
  const age=t-v.kick,turn=1-smooth(age/.085);
  const angle=a+Math.atan2(Math.sin(old-a),Math.cos(old-a))*turn;
  const kick=Math.sin(Math.PI*clamp(age/.16));
  stack(x,y,angle+(bad ? .08*Math.sin(50*t):0),unit);
  if(!tip){
    path('M-21 -5H34V5H-21Z',col,blue,2);
    circle(0,0,14,blue,col,2);line(-6,0,6,0,col,3);pop();return
  }
  // Leave the car body exposed at the pivot. The exit vane always prints last.
  stack(0,0,0,1+kick*.06,1);
  path('M29 -4H59V-13L84 0 59 13V4H29Z',col,dark,3);
  path('M61 -6L72 0 61 6Z',dark);pop();pop()
}
function node(l,b,pulse){
  const [x,y]=corners[l],v=levers[l],s=unit,t=sdk.songTime;
  const bad=t-v.bad<.26,hit=t-v.hit<.22;
  const next=stops.slice(settled,settled+5).flat().find(e=>e.l===l&&!e.tr.dead);
  const warn=next&&next.i-b<=2.08,wrong=warn&&(!!next.tr.size!==v.side||next.tr.size&&occupancy(l)+next.tr.size>2);
  if(warn){
    const goal=next.tr.size?branches[l]:roads[l];
    c.setLineDash([9,6]);c.lineDashOffset=-b*15;
    strokeRail(goal,next.tr.size?red:gold,3,0,0,clamp(1.15-(next.i-b)*.5,.14,.95));c.setLineDash([]);c.lineDashOffset=0;
  }
  stack(x,y,0,s);
  circle(0,0,43,blue,bad?red:ice,2);ticks(0,0,44,32,steel,7);
  circle(0,0,36,dark,hit?white:sky,hit?4:2);
  for(let j=0;j<4;j++){
    arc(0,0,39,j*TAU/4+.1,(j+1)*TAU/4-.1,j===Math.floor(b)%4?white:sky,2+pulse)
  }
  if(wrong){
    for(let k of [-1,1]){
      const u=k*(54+4*pulse);path(`M${u} -7 l${-k*7} 7 ${k*7} 7`,null,next.tr.size?red:gold,3)
    }
  }
  pop();
  blade(l,false);
  const [lx,ly]=labels[l],key=['A','SPACE','D'][l],w=l===1?99:63;
  if(!sdk.noText){
    stack(lx,ly);box(-w/2,-17,w,34,blue,bad?red:wrong?white:steel,1.6);
    box(-w/2,-17,26,34,bad?red:wrong?next.tr.size?red:gold:ice);pop();
  }
  text(l+1,lx-w/2+13,ly+1,17,blue,'center',700);text(key,lx+13,ly+1,17,white,'center',700);
}
function parked(l,b,t){
  const load=levers[l].loads;
  let j=0;
  for(const tr of load){
    let [X,Y,A]=bay(l,j+(tr.size-1)*.5);
    const travel=clamp((t-at(tr.i))/.28);
    if(travel<1){
      const r=branches[l],end=1-(48+(j+(tr.size-1)*.5)*67)*unit/r.len;
      [X,Y,A]=r.point(end*(1-(1-travel)**2));
    }
    const u=tow?.l===l&&!j?smooth(clamp(b-tow.i)**2):0;
    carriage(lerp(X,hub[0],u),lerp(Y,hub[1],u),A,tr,0,.9-u*.55);
    j+=tr.size
  }
}
// Repeat the poster's engraved moon behind the winch during the chase section.
function moonrise(b,pulse){
  const light=smooth((b-dropBeat+.5)*2)*smooth((verseBeat-b)/1.5);
  if(!light)return;
  const [x,y]=hub;
  c.save();c.globalAlpha=light;
  const shade=c.createRadialGradient(x,y,110*unit,x,y,W*.55);
  shade.addColorStop(0,'#3978a326');shade.addColorStop(1,'#010d23a6');
  const edge=mobile?19:31;
  box(edge,87,W-edge*2,H-170,shade);
  stack(x,y,0,unit);
  // An offset lunar disc leaves the dial and its countdown unobstructed.
  stack(-32,0);
  circle(0,0,108,gold,'#ffe1a1',2);
  c.beginPath();c.arc(0,0,108,0,TAU);c.clip();
  for(let k=-118;k<119;k+=4)line(-120,k,120,k,'#a460294d',1);
  for(const [a,d,r] of [[-98,-32,10],[-75,-78,5],[-101,15,4],[-86,53,8]])circle(a,d,r,'#be782947');
  pop();
  circle(0,0,106,blue,ice,1.5);
  for(let i=0;i<36;i++){
    const r=i%3?156:163;
    if(Math.abs(Math.cos(i*TAU/36))>.45)line(145,0,r+pulse*6,0,i%3?'#acccea73':gold,1.5);
    c.rotate(TAU/36)
  }
  for(const side of [-1,1]){
    stack(0,0,0,side*(mobile ? .82 : 1),1);
    for(let k=0;k<3;k++){
      const d=180+k*9+8*Math.sin(b*1.57+k);
      line(d,-37+k*8,d+(mobile?36:76)-k*12,-37+k*8,'#ffdb8bba',k===0?2:1)
    }
    star(181,5,8+pulse*5);star(208,-11,5,gold);pop()
  }
  pop();c.restore()
}
const approach=tier=>(5-.46*tier)/sdk.getDifficultyScale().speedMult;
function chaseRoute({l,i},b){
  const age=b-i,r=entries[l],out=roads[l];
  const strength=smooth((age+.32)/.32)*(1-smooth((age-.62)/.38));
  if(!strength)return;
  c.save();c.globalAlpha=strength;
  // A double ruled brass line ends exactly at the receiving platform.
  strokeRail(out,dark,19*unit,0,0,.51);
  strokeRail(out,gold,9*unit,0,0,.51);
  for(const side of [-1,1])strokeRail(out,'#ffe5a6',2*unit,side*11*unit,0,.51);
  stack(...stations[l],unit);
  path('M-15 0L0 -15 15 0 0 15Z',gold,dark,3);star(0,0,11,dark);pop();
  const n=Math.min(11,Math.floor((r.len/unit-68)/37));
  for(let k=0;k<n;k++){
    const u=1-(65+k*37)*unit/r.len;
    stack(...r.point(u),unit*(1-.36*k/n));
    path('M-8 -11L5 0 -8 11H2L15 0 2 -11Z',red,dark,2);
    pop()
  }
  c.restore()
}
function coupling({l,i},b,tier){
  const age=b-i;
  if(age<0||age>=1)return;
  const entry=entries[l],road=roads[l];
  // Follow the gap along the track, including the bend past the housing.
  const rear=(1-age)*entry.len/approach(tier),front=age*road.len/2;
  const [X,Y]=entry.point(1-rear/entry.len),[U,V]=road.point(front/road.len);
  const a=Math.atan2(V-Y,U-X),gap=Math.hypot(U-X,V-Y)/unit;
  const spread=smooth(age/.65),scale=clamp((gap-52)/56,.62,1);
  // Throw the broken jaws clear of the blade as the express swings away.
  const lift=(l===2?1:-1)*unit*(28*spread+clamp((95-gap)/32)*23);
  stack((X+U)/2-Math.sin(a)*lift,(Y+V)/2+Math.cos(a)*lift,a,unit*scale);
  c.globalAlpha=1-smooth((age-.46)/.54);
  for(const dir of [-1,1]){
    stack(dir*(7+spread*12),dir*spread*7,.32*spread,dir,dir);
    path('M24 -4H12V-10H0V1H6V-3H8V5H24Z',dir>0?gold:red,dark,5);
    path('M24 -4H12V-10H0V1H6V-3H8V5H24Z',dir>0?gold:red,white,1.5);
    pop();
    for(let k=-1;k<=1;k++){
      const d=13+spread*7;
      line(k*8,d*dir,k*19,(d+14+(k?0:12))*dir,k?gold:white,3)
    }
  }
  star(0,0,13-6*spread,white);pop()
}
function rolling(t,b,pulse,tier,chase){
  const onset=onsets[indexAt(onsets,t)],swing=onset?onset.strength*Math.exp(-(t-onset.t)*11):0;
  const moving=[];
  for(const tr of trains){
    if(tr.dead||tr.legs.at(-1).i<settled)continue;
    const first=tr.legs.find(leg=>leg.i>=settled);
    const {j,i,l}=first;
    const length=tr.i===6?6:approach(tier);
    const remain=i-b;
    if(!j&&tr.size===2&&remain<=4){
      for(let k=0;k<2;k++){
        stack(...bay(l,k),unit);c.setLineDash([5,4]);box(-31,-21,62,42,null,red,2+pulse*2);pop()
      }
    }
    if(!j&&remain>length)continue;
    const r=j?roads[tr.legs[j-1].l]:entries[l],u=clamp(1-remain/(j?2:length));
    const [x,y,a]=r.point(u);
    if(remain<=2.1&&!(chase&&l===chase.l&&!j)){
      c.setLineDash([7,6]);c.lineDashOffset=-b*18;strokeRail(r,tr.size?red:gold,2.7,0,u,1);c.setLineDash([]);c.lineDashOffset=0
    }
    moving.push({x,y,a,tr,j,u})
  }
  for(let l=0;l<3;l++)parked(l,b,t);
  retrievals=retrievals.filter(({tr,l,j,start})=>{
    const u=clamp((t-start-j*.06)/.42);
    if(u===1)return false;
    const [x,y,a]=bay(l,j+(tr.size-1)*.5);
    carriage(lerp(x,hub[0],u*u),lerp(y,hub[1],u*u),a+u*.5,tr,0,.9*(1-u*u));
    return true
  });
  // The first coupling rattles during the build, before the wagon enters.
  for(const {x,y,a,tr,j} of moving){
    if(j||!tr.chaseWagon||b>=tr.i)continue;
    const tail=moving.find(car=>car.tr===tr.chaseWagon);
    if(tr.i===dropBeat&&t>=drops[1].preBuildStart&&(!tail||tail.u<.14)){
      stack(x,y,a,unit);c.globalAlpha=1-smooth((tail?.u||0)*7);
      line(-30,0,-45,0,gold,4);
      path('M-45 -9L-51 -1H-44L-50 9',null,white,2.5);pop()
    }
    if(!tail)continue;
    const dx=x-tail.x,dy=y-tail.y,d=Math.hypot(dx,dy)/unit;
    stack((x+tail.x)/2,(y+tail.y)/2,Math.atan2(dy,dx),unit);
    c.globalAlpha=smooth(tail.u*7);
    line(-d/2,0,d/2,0,dark,9);
    line(-d/2,0,0,0,red,4);line(0,0,d/2,0,gold,4);
    box(-8,-6,16,12,dark,ice,2);
    path('M2 -6L-2 0H2L-2 6',null,white,2.5);
    pop()
  }
  for(const {x,y,a,tr,j,u} of moving){
    carriage(x,y,a,tr,tr.legs.length-j,j?1:clamp(u*6+.27,.27,1),swing)
  }
  flashes=flashes.filter(({l,tr,bad,t:start,side,j})=>{
    const age=t-start;if(age>.36)return false;
    const r=side?branches[l]:roads[l];
    c.save();c.globalAlpha=1-age/.36;
    if(!bad&&!tr.size&&j===tr.legs.length-1){
      const [x,y,a]=r.point(clamp((age-.025)*1.9,0,.51));
      carriage(x,y,a,tr,1,1-age*.45,swing)
    }
    if(bad){
      const [x,y]=corners[l];stack(x,y,age*3,unit);line(-31,-31,31,31,red,9);line(-31,31,31,-31,red,9);pop()
    }
    c.restore();return true
  });
  sparks=sparks.filter(p=>{
    const a=t-p.t;if(a>.42)return false;
    const x=p.x+p.dx*a,y=p.y+p.dy*a+a*a*70;
    line(x,y,x+p.dx*.045,y+p.dy*.045,p.col,2.5*(1-a/.42));return true
  });
}
function margins(t,tier,progress){
  const x=mobile?45:69,y=126;
  text('SERVICE',x,y-6,14,ice,'left',600,2);
  for(let j=0;j<10;j++){
    const full=j<Math.ceil(sdk.health/10);
    box(x+17*j,y+14,11,17,full?sdk.health<=30?red:ice:blue,steel);
    circle(x+17*j+5.5,y+22,2.4,blue)
  }
  text('SCORE',W-x,y-5,14,ice,'right',600,2);
  text(pad(Math.round(sdk.score),7),W-x,y+25,32,white,'right',700,1.5);
  text(sdk.combo+' CHAIN',W-x,mobile?y+55:y+61,14,sdk.combo?gold:steel,'right',600,1.3);
  const stages=['OPENING','ESCALATION','OVERDRIVE','FINAL SHIFT'];
  text('0'+tier+'  /  '+stages[tier-1],W/2,y,16,ice,'center',600,1.8);
  const w=mobile?177:310;
  for(let i=0;i<4;i++){
    const u=W/2-w/2+w*i/4;
    box(u,y+19,w/4-5,5,i<tier?gold:sky)
  }
  const foot=H-82;
  line(32,foot,32+(W-64)*progress,foot,gold,3);
  star(32+(W-64)*progress,foot,9,gold);
  const cue=t<3.1?'Switch 1  ·  Tap A on the beat to divert red freight':
    t<7?'Gold trains stay on the main line. Tap again to switch back.':
    t<14?'Hold a throw for one beat to tow a parked load.':
    t<23?'Two punches mean a second switch, two beats later.':
    t<28?'Let gold through. Flip back for red one beat later.':
    t<36?'Time your throws to charge all six signal teeth.':
    t<46?'Long hoppers need both parking spots.':
    t<59?'Tow now or save each brass ticket for a 50-point sweep bonus.':
    t<68?'Follow the ticket punches clockwise.':
    t<74?'Inspection run   /   Three stops, two beats apart.':'Last call   /   Service complete';
  if(mobile){
    text('A   ·   SPACE   ·   D',W/2,H-151,24,white,'center',600);
    text('Tap a switch to flip   /   Hold to tow',W/2,H-115,19,ice);
    text('Tap the signal drum to sweep when full',W/2,H-42,18,gold)
  }else{
    text(sdk.autoPlay?'AUTO-PLAY   /   '+sdk.difficulty.toUpperCase():'A    SPACE    D    /    SWITCH',57,H-46,15,white,'left',700);
    text(cue,W/2,H-46,15,ice);
    text('HOLD   TOW     E   SWEEP',W-57,H-46,15,gold,'right',600);
  }
}
function game(){
  const t=sdk.songTime,{tier,progress}=sdk.getIntensityPhase(),section=sdk.getCurrentSection();
  const i=Math.max(indexAt(beats,t),0);
  const b=i+clamp((t-at(i))/Math.max(.01,at(i+1)-at(i)));
  const pulse=sdk.beatPulse;
  moonrise(b,pulse);
  const chase=chases.find(e=>!e.tr.dead&&b>=e.i-.32&&b<e.i+1);
  if(sdk.dropPulse>0&&b<dropBeat-.5){
    c.save();c.globalAlpha=sdk.dropPulse*.16;box(32,87,W-64,H-170,gold);c.restore()
  }
  cables(t,section.label);
  for(const {l,bad,t:start,side} of flashes){
    const age=t-start;if(age>.36)continue;
    c.save();c.globalAlpha=1-age/.36;
    strokeRail(side?branches[l]:roads[l],bad?red:white,4,0,0,side ? .9 : .5);
    c.restore()
  }
  if(chase)chaseRoute(chase,b);
  for(let l=0;l<3;l++){
    const [x,y,a]=stations[l];
    stack(x,y,a,unit);star(0,-22,4+8*pulse,gold);pop();
    if(burst>=0)strokeRail(roads[l],gold,2+pulse*2);
    node(l,b,pulse)
  }
  rolling(t,b,pulse,tier,chase);drum(t,b,pulse);
  if(chase)coupling(chase,b,tier);
  for(let l=0;l<3;l++)blade(l,true);
  tickets(t);margins(t,tier,progress);
  if(t>=at(203)){
    for(let l=0;l<3;l++)circle(W/2+26*(l-1),H-107,7,gold,white,1.5)
  }
}
function render(){
  const opening=sdk.state==='ready',key=opening?'poster':'board';
  if(cache!==key){
    const ctx=c;c=paper.getContext('2d');sheet();
    if(opening)titleArt();else boardArt();
    texture();c=ctx;cache=key
  }
  c.save();c.resetTransform();c.drawImage(paper,0,0);c.restore();
  type.clearRect(-ox,-oy,W+2*ox,H+2*oy);
  if(opening)title();else game()
}
function updateControls(){
  const ready=sdk.state==='ready',paused=sdk.state==='paused';
  $('booking').hidden=$('credits').hidden=!ready;
  $('board').hidden=ready||!!modal;
  $('auto').setAttribute('aria-pressed',sdk.autoPlay);
  $('pause').disabled=!paused&&sdk.state!=='playing';
  $('pause').title=paused?'Resume (P)':'Pause (P)';
  $('pause').setAttribute('aria-label',paused?'Resume':'Pause');
  $('pause').querySelector('path').setAttribute('d',paused?'M6 4L19 12L6 20Z':'M7.5 5v14m9-14v14');
  $('shade').hidden=!modal;
  $('booking').inert=$('board').inert=!!modal;
  $('best').textContent=number(sdk.getBestRecord()?.score||0);
  for(const el of document.querySelectorAll('[data-tier]'))el.setAttribute('aria-pressed',el.dataset.tier===sdk.difficulty);
}
function dialog(id,stamp,title,html,primary,secondary){
  modal=id;
  $('stamp').textContent=stamp;$('heading').textContent=title;
  $('details').innerHTML=html;
  for(const el of $('details').querySelectorAll('*'))el.classList.add('ba-text-hud');
  $('primary').textContent=primary;$('secondary').textContent=secondary;
  updateControls();$('primary').focus({preventScroll:true})
}
function guide(){
  dialog('guide','FIELD MANUAL   /   01','How to dispatch',`
  <p><b>A · Space · D</b> or <b>← ↓ →</b> flip the left, lower and right blades. Tap a switch on the beat. It stays where you leave it.</p>
  <p><em>Gold</em> takes the triangle. Each ticket hole marks a stop. Follow extra holes clockwise every two beats.</p>
  <p><b style="color:${red}">Striped freight</b> takes the dead end. Each siding holds two cars or one long hopper.</p>
  <p><b>Hold a throw</b> until the next beat to tow one load. There’s one winch. Release early to cancel.</p>
  <p><span class="fare" aria-hidden="true"></span> Each occupied berth saves <em>50 base points</em> for a sweep. Towing forfeits its ticket.</p>
  <p>Throw on arrival to charge the drum. At six teeth, press <em>E / Shift</em> or tap the drum for <em>×8 over eight beats</em>. The next delivery pays out the swept tickets.</p>
  <p><b>P / Esc</b> pause &nbsp; &nbsp; <b>R</b> restart</p>`,'Start dispatch','Back')
}
function home(){
  sdk.pause();sdk.state='ready';sdk.songTime=0;modal='';clearKeys();updateControls()
}
function finish(){
  done=true;clearKeys();
  const grade=sdk.computeGrade(),failed=sdk.state==='failed';
  const record=assisted?{best:sdk.getBestRecord()}:sdk.saveRunRecord({grade,throughServices:through,largestSweep:swept,tows:towed});
  const rows=[['Score',number(sdk.score)],['Personal best',number(record.best?.score||0)],['Peak multiplier','×'+sdk.peakMultiplier],
    ['Max combo',sdk.maxCombo],['Through services',through],['Loads towed',towed],['Largest sweep',swept+' / 6'],['Dispatched',sdk.hits+' / '+(sdk.hits+sdk.misses)]];
  const note=assisted?'PRACTICE  ·  UNRANKED':record.isNewBest?'NEW PERSONAL BEST':'FINAL TIMETABLE';
  dialog('result',sdk.difficulty.toUpperCase()+'   /   '+note,(failed?'Service halted':'Route complete')+'   ·   '+grade,
    rows.map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join(''),'Run again','Title screen')
}
function togglePause(){
  if(sdk.state==='playing')sdk.pause();else if(sdk.state==='paused')sdk.resume()
}
function setAuto(v){
  sdk.autoPlay=!!v;
  if(v&&sdk.state!=='ready')assisted=true;
  clearKeys();updateControls()
}
function choose(id){sdk.setDifficulty(id);updateControls()}
function depart(){if(sdk.state==='ready')sdk.start();else sdk.restart()}
function primary(){if(modal==='pause')sdk.resume();else depart()}
function secondary(){if(modal==='guide'){modal='';updateControls()}else home()}
function seek(t){
  const state=sdk.state;
  if(state==='finished'||state==='failed'){sdk.state='paused';sdk.health=100}
  sdk.seek(t);
  if(state==='finished'||state==='failed')sdk.resume()
}
const keys={KeyA:0,ArrowLeft:0,Space:1,ArrowDown:1,KeyD:2,ArrowRight:2,KeyE:3,ShiftLeft:3,ShiftRight:3};
function keyboard(e){
  const k=e.code;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(!(k in keys)&&!['Escape','KeyP','KeyR'].includes(k))return;
  e.preventDefault();if(e.repeat)return;
  if(k==='KeyR')return depart();
  if(k==='Escape'||k==='KeyP'){
    if(modal==='guide'||modal==='result')return secondary();
    return togglePause()
  }
  if(k==='Space'&&(modal||sdk.state==='ready'))return primary();
  if(!modal&&k in keys)pull(keys[k],k)
}
function bind(){
  $('ba-start-btn').disabled=false;
  $('ba-start-btn').onclick=depart;$('restart').onclick=depart;
  $('auto').onclick=()=>setAuto(!sdk.autoPlay);$('pause').onclick=togglePause;
  $('guide').onclick=guide;$('primary').onclick=primary;$('secondary').onclick=secondary;
  for(const el of document.querySelectorAll('[data-tier]'))el.onclick=()=>choose(el.dataset.tier);
  for(const el of document.querySelectorAll('[data-lever]')){
    el.onpointerdown=e=>{
      e.preventDefault();el.setPointerCapture(e.pointerId);pull(Number(el.dataset.lever),e.pointerId)
    };
    el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>release(e.pointerId)
  }
  window.addEventListener('keydown',keyboard);
  window.addEventListener('keyup',e=>release(e.code));
  window.addEventListener('blur',clearKeys);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!sdk.autoPlay)sdk.pause()});
  sdk.on('pause',()=>{
    if(!sdk.health)return;
    clearKeys();
    dialog('pause','MOONLIGHT EXPRESS   /   '+sdk.difficulty.toUpperCase(),'Service paused',
      '<p><b>A · Space · D</b> flip the three switches on beat. Send gold trains around the triangle and striped freight to a siding.</p><p>Hold a throw for one beat to tow. At full signal, <em>E / Shift</em> sweeps all sidings.</p>',
      'Resume','Title screen')
  });
  sdk.on('start',t=>{
    if(t===0)reset();
    modal='';updateControls()
  });
  sdk.on('seek',t=>{
    sdk.score=sdk.hits=sdk.misses=sdk.maxCombo=sdk.combo=0;sdk.peakMultiplier=1;sdk.health=100;
    reset(t);assisted=true;
    sdk.lastSectionLabel='';
  });
  const api=window.__BA_GAME__,base=api.getState;
  Object.assign(api,{setAutoPlay:setAuto,seek,start:async(t=0)=>{
    if(t>0){await sdk.start();seek(t)}else await sdk.start()
  },getState:()=>({...base(),difficulty:sdk.difficulty,signal,riskMultiplier:sdk.riskMultiplier,
    peakMultiplier:sdk.peakMultiplier,phase:sdk.getIntensityPhase().tier,
    sidings:levers.map((v,l)=>occupancy(l)),blades:levers.map(v=>v.side?'siding':'main'),
    towed,through,largestSweep:swept,autoPlay:sdk.autoPlay,assisted})})
}
let last=0;
function frame(ms){
  const dt=clamp((ms-last)/1000,0,.1);last=ms;now=ms/1000;
  sdk.tick(dt);
  if(sdk.state==='playing')advance(sdk.songTime);
  if(!done&&(sdk.state==='finished'||sdk.state==='failed'))finish();
  render();requestAnimationFrame(frame)
}
await sdk.init();
resize();reset();bind();choose(sdk.difficulty);requestAnimationFrame(frame)
