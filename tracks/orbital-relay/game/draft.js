import {point,rad,radii,angleOf,gap,clamp,speed} from './orbit.js';
const ink='#f2f7fc', paper='#0b1e33', gold='#f4c152', red='#ff564a', cyan='#4ae3ff', steel='#91b5d1';
const brass='#bf8736', shade='#153956', pale='#ffe4a4', dark='#07182a';
const tau=Math.PI*2;
let g;
function pen(c,w=1,dash=[]){g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash);g.stroke()}
function fill(c){g.fillStyle=c;g.fill()}
function path(points,c,w=1,dash=[],f){
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
  if(f){g.closePath();fill(f)}if(c)pen(c,w,dash)
}
function line(x,y,X,Y,c,w,dash){path([[x,y],[X,Y]],c,w,dash)}
function arc(x,y,r,c,w=1,a=0,b=360,dash=[],f){
  g.beginPath();g.arc(x,y,r,a*rad,b*rad);if(f)fill(f);if(c)pen(c,w,dash)
}
function disk(x,y,r,f,c,w){arc(x,y,r,c,w,0,360,[],f)}
function ring(r,c,w,a,b,d){arc(0,0,r,c,w,a,b,d)}
function rect(x,y,w,h,f,c,s=1){
  g.beginPath();g.rect(x,y,w,h);if(f)fill(f);if(c)pen(c,s)
}
function at(x,y,rot,fn,scale=1){g.save();g.translate(x,y);g.rotate(rot*rad);g.scale(scale,scale);fn();g.restore()}
function spoke(a,r,R,c,w=1,d){path([point(a,r),point(a,R)],c,w,d)}
function cross(x,y,r,c,w=.9){line(x-r,y,x+r,y,c,w);line(x,y-r,x,y+r,c,w)}
function star(x,y,r,c){
  at(x,y,0,()=>{path(Array.from({length:8},(_,i)=>point(i*45,i%2?r*.16:i%4?r:r*.74)),null,1,[],c)})
}
function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function cache(w,h,d,paint){
  const c=document.createElement('canvas');c.width=Math.ceil(w*d);c.height=Math.ceil(h*d);
  const prev=g;g=c.getContext('2d');g.scale(d,d);paint();g=prev;return c
}
function paperStock(W,H,edge){
  const rnd=random(9137);
  const wash=g.createRadialGradient(.61*W,.44*H,0,.56*W,.5*H,Math.max(W,H)*.8);
  wash.addColorStop(0,'#123251');wash.addColorStop(.55,'#0b223a');wash.addColorStop(1,'#07172a');
  rect(0,0,W,H,wash);
  const tile=cache(200,200,1,()=>{
    const pixels=g.createImageData(200,200);
    for(let i=0;i<pixels.data.length;i+=4){
      const v=rnd()>.5?255:0;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;pixels.data[i+3]=rnd()*12;
    }
    g.putImageData(pixels,0,0);
    for(let i=0;i<750;i++){const x=rnd()*200,y=rnd()*200;line(x,y,x+5*rnd(),y+2*rnd()-1,'#accbe524',.45)}
  });
  rect(0,0,W,H,g.createPattern(tile,'repeat'));
  for(let i=0;i<W*H/2800;i++){
    const x=rnd()*W,y=rnd()*H;
    const r=rnd();disk(x,y,.28+r*.65,r>.9?'#d1e3ecaa':'#a1c3de63');
    if(r>.982)star(x,y,2+rnd()*3,'#dceaf5b0');
  }
  rect(edge,edge,W-edge*2,H-edge*2,null,'#7395ae8c',.85);
  for(const x of [edge,W-edge])for(const y of [edge,H-edge]){
    cross(x,y,7,'#abc6d9',1);disk(x,y,1.35,ink)
  }
  for(let i=-1;i<=1;i+=2){
    cross(W/2,H/2+i*(H/2-edge),4,steel);
    cross(W/2+i*(W/2-edge),H/2,4,steel);
  }
}
function gridStock(W,H){
  const cell=clamp(Math.min(W,H)/24,22,42);
  for(let j=0;j<2;j++)for(let i=-Math.ceil(Math.max(W,H)/cell/2);i<=Math.max(W,H)/cell/2;i++){
    const p=Math.round((j?W:H)/2+i*cell)+.5;
    line(j?p:0,j?0:p,j?p:W,j?H:p,i%4?'#709dc715':'#709dc728',i%4?.65:.9)
  }
}
// A copperplate globe. The terminator, land stipple and meridians are
// projected from a sphere, then engraved once at the display resolution.
function globe(){
  const rnd=random(43);
  disk(0,0,96,dark,steel,1.1);ring(93.5,ink,1.3);
  g.save();g.beginPath();g.arc(0,0,91,0,tau);g.clip();
  disk(0,0,92,'#163753');
  g.rotate(-.32);
  for(let y=-91;y<=91;y+=1.9){
    const h=Math.sqrt(91*91-y*y),x=-h*.48+y*.23;
    line(-h,y,h,y,'#93bad2',.68);
    line(-h,y,x,y,'#d0e1e9',1.45);
    line(x,y,h,y,'#0a1e37',.55);
  }
  for(let y=-91;y<91;y+=1.35)for(let x=-91;x<91;x+=1.35){
    const z2=91*91-x*x-y*y;if(z2<1)continue;
    const z=Math.sqrt(z2),u=Math.atan2(x,z),v=Math.asin(y/91);
    let n=Math.cos(u*4+Math.sin(v*8))+.83*Math.sin(v*6-u*3)+.6*Math.cos(11*u+7*v)
      +.33*Math.sin(17*v-16*u)+.22*Math.sin(40*v+19*u)+.12*Math.cos(65*u+35*v)+rnd()*.21;
    const light=clamp((-x*.73-y*.45+z*.2)/80);
    if(n>.48) {
      if(rnd()<.28+light*.67)line(x,y,x-.45,y+1.55,'#e2ebed',1.14);
      else disk(x,y,.87,'#0b243c');
    }else if(n>.29)disk(x,y,.74,'#f1f1da');
    if(x>z*.45+6-y*.28&&rnd()>.18)line(x,y,x+.9,y-1.7,'#071c32',1.1);
  }
  for(let j=-5;j<6;j++){
    const p=[];
    for(let i=0;i<=90;i++){
      const v=(i-45)*2*rad; p.push([91*Math.sin(j*.265)*Math.cos(v),91*Math.sin(v)])
    }
    path(p,'#d9e9f0a8',.68);
  }
  for(let j=-4;j<=4;j++){
    const y=j*19,h=Math.sqrt(91*91-y*y);
    g.beginPath();g.ellipse(0,y,h,h*.14,0,0,Math.PI);pen(j?'#d6e7eda8':ink,j?.65:1.2)
  }
  g.restore();
  for(let i=0;i<120;i++)spoke(3*i,96, i%5?98:101,'#bbd0dc',.72);
}
function rosette(x,y,r){
  at(x,y,0,()=>{
    ring(r*.54,steel,.8);ring(r*.66,gold,.6,0,360,[1,2]);
    for(let j=0;j<8;j++)at(0,0,45*j,()=>{
      const h=j%2?.69*r:r;
      path([[-.12*r,0],[0,-h],[.12*r,0]],gold,.8,[],paper);
      path([[0,0],[0,-h],[.12*r,0]],null,1,[],gold)
    });
    disk(0,0,r*.09,paper,gold,.8)
  })
}
function dial(title){
  const rnd=random(5453);
  for(let a=0;a<360;a+=15){
    spoke(a,102, a%90===0?333:298,a%90?'#709abc59':'#c6dfef91',.75,[6,5,1,5]);
    if(a%30===0)cross(...point(a,267),5,steel)
  }
  for(let i=0;i<3;i++){
    const r=radii[i];
    ring(r,title?'#b4cdddcc':'#cee3f0e6',title?1.05:1.42);
    ring(r-5,'#9bbbce99',.8,0,360,[1,5]);
    for(let j=0;j<60;j++)spoke(j*6,r-2,r+(j%5?2:6),steel,.8);
  }
  ring(115,steel,.7,0,360,[3,5]);ring(121,'#c6dcec6e',.8);
  ring(280,'#7ca1c080',.85);
  ring(294,steel,.8,185,352);ring(294,steel,.8,6,174);
  for(let i=0;i<360;i++){
    const len=i%15?i%5?3:7:12;
    spoke(i,281,281+len,i%5?'#87b0ce99':'#ccdee9',i%15?.8:1.35)
  }
  for(let i=0;i<4;i++){
    at(0,0,i*90,()=>{
      path([[-4,-294],[0,-303],[4,-294]],null,1,[],gold);
      line(-17,-298,-8,-298,steel);line(8,-298,17,-298,steel);
    })
  }
  if(!title)return;
  for(const [r,a,b] of [[302,205,256],[306,207,254],[302,9,54],[302,102,152],[236,120,191],[235,313,377],[134,37,128]]){
    ring(r,'#acc9dbb8',.85,a,b);
    for(const t of [a,b])spoke(t,r-4,r+4,ink,.85);
  }
  for(let j=0;j<280;j++){
    const a=rnd()*360,r=120+rnd()*205;
    if(j%36===0)star(...point(a,r),4+rnd()*4,ink);
    else disk(...point(a,r),rnd()*.9+.18,'#c2d6e4af')
  }
  for(const [x,y] of [[-248,-205],[241,-211],[-242,221],[258,201]]){
    cross(x,y,10,steel,.9);disk(x,y,3,paper,steel,.85)
  }
  // Inclined elliptical transfer track and its line of nodes.
  at(0,0,-26,()=>{
    g.beginPath();g.ellipse(0,0,341,86,0,0,tau);pen('#b6cee8bb',1,[7,4]);
    line(-353,0,353,0,'#91b5d175',.8,[12,4,2,4]);
    for(const x of [-341,341])cross(x,0,7,ink)
  });
  rosette(-228,-174,32);
  for(const [x,y,r] of [[-178,81,9],[224,-117,7],[-104,-250,6],[120,197,10],[2,-173,8],[-277,113,5],[195,205,4]])star(x,y,r,ink);
}
function screw(x,y,r,rot=0){
  at(x,y,rot,()=>{
    disk(0,0,r,dark,pale,1.1);disk(0,0,r*.74,brass,gold,.8);
    line(-r*.6,0,r*.6,0,dark,r*.28);line(-r*.55,-r*.15,r*.55,-r*.15,pale,.7)
  })
}
function leg(x,y,w,nib){
  const length=Math.hypot(x,y);
  at(0,0,Math.atan2(-x,y)/rad,()=>{
    const L=length;
    path([[-w,0],[-w*.8,L*.59],[-w*.49,L-25],[0,L],[w*.49,L-25],[w*.78,L*.59],[w,0]],dark,5,[],paper);
    path([[-w,0],[-w*.8,L*.6],[-w*.49,L-25],[0,L],[w*.49,L-25],[w*.78,L*.6],[w,0]],ink,1.4,[],shade);
    path([[-w+2,0],[-w*.74,L*.59],[-w*.42,L-24],[-w*.12,L-20],[-w*.16,0]],null,1,[],ink);
    line(w*.6,0,w*.28,L-24,steel,1);
    line(0,5,0,L-20,dark,1.7);
    for(let j=29;j<L*.57;j+=4)line(-w*.51,j,-w*.2,j-2,'#36566d',.65);
    for(const t of [.55,.58,.81]){
      const k=w*(1.1-t*.5);rect(-k,L*t,2*k,5,brass,pale,1);line(-k,L*t+3,k,L*t+3,dark,.9)
    }
    screw(0,L*.65,w*.77,-20);
    if(nib){
      rect(-w*.62,L-40,w*1.24,19,dark,ink,1.2);
      for(let i=1;i<7;i++)line(-w*.55,L-40+i*2.5,w*.55,L-40+i*2.5,steel,.8);
      path([[-w*.54,L-21],[0,L],[w*.54,L-21]],pale,1.2,[],gold);
      line(0,L-20,0,L-5,dark,1.25);
    }else path([[-4,L-27],[0,L],[4,L-27]],ink,1,[],ink)
  })
}
function instrument(x,y,hx,hy,hero,charge,recoil=0){
  const w=hero?10:6, k=hero?1:.69;
  hx+=recoil*4;hy-=recoil*8;
  at(hx,hy,0,()=>{
    const rot=Math.atan2(y,x)/rad;
    const a=Math.atan2(-hy,-hx)/rad,b=Math.atan2(y-hy,x-hx)/rad;
    const axis=Math.atan2(y/2-hy,x/2-hx)/rad-90;
    at(0,0,axis,()=>{
      rect(-6*k,-61*k,12*k,44*k,brass,pale,1.2);
      for(let j=-4;j<6;j+=2)line(j*k,-60*k,j*k,-27*k,j<0?pale:dark,1);
      for(const t of [-62,-56,-35,-29])rect(-8*k,t*k,16*k,3*k,brass,pale,1);
      rect(-12*k,-26*k,24*k,9*k,shade,ink,1.3)
    });
    const r=hero?76:48;
    let lo=b,hi=a;if(hi<lo)hi+=360;
    if(hi-lo>180){lo=a;hi=b+360}
    ring(r,dark,10*k,lo-9,hi+9);ring(r,brass,7*k,lo-9,hi+9);
    ring(r+4*k,pale,.9,lo-9,hi+9);ring(r-4*k,gold,1,lo-9,hi+9);
    for(let t=lo-8;t<hi+9;t+=2.2)spoke(t,r-3*k,r+1*k,paper,.8);
    leg(-hx,-hy,w,false);leg(x-hx,y-hy,w,true);
    at(0,0,rot,()=>{
      const u=-hx*Math.cos(rot*rad)-hy*Math.sin(rot*rad);
      const v=hx*Math.sin(rot*rad)-hy*Math.cos(rot*rad), l=Math.hypot(x,y);
      const left=u*.47,right=(l+u)*.47,h=v*.47;
      line(left-12*k,h,right+12*k,h,dark,6*k);line(left-12*k,h,right+12*k,h,gold,2.6*k);
      for(let j=left;j<right;j+=3*k)line(j,h-2*k,j+1,h+2*k,brass,.85);
      screw(left,h,5*k,20);screw(right,h,5*k,-35);
      const m=(left+right)/2;
      rect(m-5*k,h-12*k,10*k,24*k,brass,pale,1);
      for(let j=-9;j<=10;j+=3)line(m-5*k,h+j*k,m+5*k,h+j*k,dark,.8)
    });
    at(0,0,axis,()=>{
      disk(0,0,23,dark,ink,1.2);disk(0,0,20,brass,pale,1.5);
      for(let j=0;j<36;j++)spoke(j*10,16,19,dark,1.1);
      disk(0,0,14,paper,ink,1.1);screw(0,0,9,-42);
      if(!hero)for(let i=0;i<3;i++)ring(26,i<charge?cyan:'#587793',4,40+36*i,68+36*i);
    },k)
  });
  disk(0,0,6,paper,ink,1.1);disk(0,0,2.7,gold);
}
function satellite(x,y,a,k=1){
  at(x,y,a,()=>{
    line(-23,0,23,0,dark,5);line(-23,0,23,0,gold,2.5);
    for(const s of [-1,1]){
      at(0,0,s===1?0:180,()=>{
        rect(10,-6,18,12,paper,gold,1.5);
        for(let i=0;i<4;i++)for(let j=0;j<2;j++)rect(11+i*4.25,-5+5.5*j,3.3,4.6,i%2?brass:gold);
      })
    }
    rect(-6,-8,12,16,brass,pale,1.3);
    disk(0,0,5,dark,gold,1.2);star(0,0,4,pale);
    line(0,-8,0,-16,gold,1.4);disk(0,-17,1.6,gold);
    arc(0,-17,8,pale,1.4,33,147);
    line(-4,10,4,10,gold,1.5)
  },k)
}
function mine(x,y,a,k=1){
  at(x,y,a,()=>{
    for(let i=0;i<8;i++)at(0,0,i*45,()=>{
      path([[-2,-7],[0,-17],[2,-7]],red,1,[],red);
      if(i%2===0)disk(0,-17,1.6,red)
    });
    disk(0,0,10,dark,red,2);disk(0,0,6,red);
    cross(0,0,3.5,paper,1.7)
  },k)
}
function transfer(a,r,c,len=33){
  ring(r,c,1.7,a-len,a-1);
  at(...point(a,r),a,()=>path([[-3,-10],[0,1],[3,-10]],null,1,[],c))
}
function titleArt(t){
  const swing=Math.sin(t*.52), drift=Math.sin(t*.18);
  const orbit=24+swing*3;
  const [x,y]=point(orbit,211);
  ring(211,gold,2,-18,orbit);ring(215,brass,.9,-24,orbit);
  transfer(135,267,gold,43);transfer(223,211,ink,32);transfer(321,155,ink,26);
  for(const [a,r] of [[154+drift*12,267],[253+drift*8,211],[66+drift*13,155]]){
    const [u,v]=point(a,r);ring(r,gold,1.7,a-14,a+10);
    satellite(u,v,a-65,r===267?1.18:.9);
  }
  for(const [a,r] of [[199,155],[352,267],[102,211]])mine(...point(a-drift*8,r),t*6,.84);
  at(...point(126,211),0,()=>{
    disk(0,0,16,paper,ink,1.1);
    for(let j=-14;j<=14;j+=2.2){
      const l=Math.sqrt(225-j*j);line(-l,j,l*.51,j,ink,1.5);
    }
    ring(20,steel,.8,0,360,[1,3]);
  });
  cross(x,y,18,ink,1.15);disk(x,y,6,paper,gold,1.8);
  instrument(x,y,101+swing*3,-181,true,0);
  star(x,y,10,pale);
}
function danger(e,b,pulse){
  const a=angleOf(e,b), r=e.kind==='spoke'?gap(e,b):radii[e.lane],left=e.at-b;
  const warn=left>.55;
  const xy=point(a,r);
  if(e.kind==='flare'){
    const live=left<=0;
    ring(r,live?'#030e1b':'#ff564a25',42);
    for(const d of [-1,1])ring(r+d*21,red,live?2.4:1.6,0,360,[14,5]);
    for(let j=0;j<90;j++)path([point(j*4,r-19),point(j*4+3,r+19)],live?'#ff564a55':red,live?.9:1.1);
    if(live)ring(r,red,1.4+pulse*2,0,360,[2,7]);
  }else if(e.kind==='spoke'){
    for(const [u,v] of [[119,r-26],[r+26,298]]){
      if(v<=u)continue;
      spoke(a,u,v,'#ff564a49',12);
      spoke(a,u,v,red,warn?2:4,warn?[7,4]:[]);
      spoke(a,u,v,'#ffd2a4',1.1,warn?[7,4]:[]);
      for(let d=u;d<v;d+=14)path([point(a-2.1,d),point(a+2.1,d+5)],red,1)
    }
    for(const d of [r-26,r+26])ring(d,ink,2,a-3,a+3);
    if(e.moving&&left>1)at(...point(a,r),a,()=>{const d=Math.sign(radii[e.lane]-r);path([[-4*d,-6],[4*d,0],[-4*d,6]],ink,2)});
    for(const rr of radii)if(rr!==radii[e.lane])ring(rr,red,1.2,a-Math.max(0,left)*e.travel,a,[5,4]);
  }else if(e.kind==='mine'){
    if(left>0)ring(r,red,1.4,e.angle,a,[5,5]);
    ring(r,red,2.2,a-4,a+4);
    mine(...xy,-b*22,1.01+pulse*.12);
  }else{
    ring(r,gold,2,a-6,a+6);
    if(e.pair)for(const d of [-1,1])ring(r+18*d,gold,1.5,a-4,a+4);
    satellite(...xy,a+90,.83+.12*pulse);
  }
}
function activeArt(f,sdk,t,burst){
  const {angle:a,b,nib:[x,y],radius:r,lane}=f;
  const pulse=sdk.beatPulse, phase=sdk.getIntensityPhase();
  for(let i=0;i<5;i++){
    const start=-90+i*72;
    const good=i<sdk.health/20;
    ring(106,good?ink:'#b5443f',good?3:1.6,start+2,start+70,good?[]:[5,4]);
    if(!good)path([point(start+28,105),point(start+34,92),point(start+26,90),point(start+37,69)],red,1.8)
  }
  ring(111,steel,1+pulse*2,-90,-90+360*phase.progress);
  for(let j=0;j<phase.tier;j++)ring(300,ink,3,235+18*j,249+18*j);
  if(sdk.songTime>=sdk.analysis.drops[0].preBuildStart){
    const fraction=clamp((sdk.songTime-sdk.analysis.drops[0].preBuildStart)/2);
    for(let i=0;i<120*fraction;i++)spoke(i*3,114,i%5?117:121,steel,.9)
  }
  for(let j=0;j<4;j++)at(0,0,j*12-18,()=>{
    const c=2**j<=sdk.riskMultiplier?gold:'#4b6680';
    path([[-6,119],[0,130],[6,119]],c,1,[],c)
  });
  for(const chord of f.chords){
    const c=b-chord.at<1?gold:'#f4c15270';
    path([chord.a,chord.b],c,1.7);
    for(const p of [chord.a,chord.b])disk(...p,3,paper,c,1)
  }
  for(const e of f.active)if(!e.done&&e.kind==='flare')danger(e,b,pulse);
  for(const e of f.active)if(!e.done&&e.kind!=='flare')danger(e,b,pulse);
  const next=Math.floor(b)+1;
  const v=speed(lane,b);
  for(const l of [lane-1,lane,lane+1]){
    if(l<0||l>2)continue;
    const R=radii[l], future=a+v*(next-b);
    const first=l===lane?a:future;
    if(l!==lane){
      g.beginPath();g.moveTo(...point(future,r));g.quadraticCurveTo(...point(future+4,r),...point(future+7,R));pen('#eff7ffa1',1.2,[3,4])
    }
    ring(R,l===lane?ink:'#dce9f399',l===lane?1.8:1,first+(l===lane?0:7),future+speed(l,next),[5,5]);
    if(l===lane)spoke(future,r-9,r+9,ink,2);
    spoke(future+speed(l,next),R-5,R+5,ink,1.5)
  }
  for(let j=1;j<f.trail.length;j++){
    const k=j/f.trail.length;path([f.trail[j-1].p,f.trail[j].p],ink,.2+2.6*k)
  }
  const fold=sdk.state==='failed'?clamp((t-burst.end)*2):0;
  const X=x*(1-fold*.92),Y=y*(1-fold*.92);
  instrument(X,Y,X*.5+y*.41,Y*.5-x*.41,false,f.charge,clamp(1-(t-burst.emp)*14));
  if(f.pin){
    path([f.pin.xy,[x,y]],gold,2.6);disk(...f.pin.xy,5,gold,ink,1.3);
    star(...f.pin.xy,12,pale)
  }
  if(!fold)at(x,y,a,()=>{
    const c=b<f.immunity?red:ink;
    path([[-11,-13],[0,-7],[11,-13],[0,17]],paper,3,[],c);
    path([[-4,-7],[0,-4],[4,-7],[0,6]],null,1,[],paper);
    line(-16,-5,-16,6,c,1+pulse*2);line(16,-5,16,6,c,1+pulse*2)
  },1+pulse*.13);
  if(t-burst.emp<.37){
    g.save();g.globalAlpha=1-(t-burst.emp)/.37;
    for(let i=0;i<3;i++)ring(110+((t-burst.emp)*530+i*25)%185,cyan,3-i,burst.aim-60,burst.aim+60);
    g.restore();
  }
}
export class Draft {
  constructor(canvas,sdk){
    this.ctx=canvas.getContext('2d',{alpha:false});this.sdk=sdk;
    this.particles=[];this.burst={emp:-5,hit:-5,end:-5};this.time=0;
    this.resize();
  }
  resize(){
    const W=this.W=innerWidth,H=this.H=innerHeight,d=this.d=Math.min(devicePixelRatio||1,2.5);
    const canvas=this.ctx.canvas;canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);
    this.stock=cache(W,H,d,()=>paperStock(W,H,clamp(Math.min(W,H)*.0235,12,32)));
    this.grid=cache(W,H,d,()=>gridStock(W,H));
    const res=clamp(Math.max(W,H)/1250*d,1.5,3);
    this.plates=[false,true].map(title=>cache(720,720,res,()=>{g.translate(360,360);dial(title);globe()}));
  }
  flash(type,pos,f){
    if(type==='emp'){this.burst.emp=this.time;this.burst.aim=f.angle}
    if(type==='hit')this.burst.hit=this.time;
    const c=({hit:red,cut:gold,shatter:red,pin:gold,link:gold,emp:cyan})[type]||ink;
    const count=({pass:5,in:9,out:9,dry:0,off:0})[type]??30;
    for(let i=0;i<count;i++){
      const a=Math.random()*tau,v=26+Math.random()*115;
      this.particles.push({pos,c,x:Math.cos(a)*v,y:Math.sin(a)*v,start:this.time,life:.14+Math.random()*.38})
    }
  }
  paint(f,time){
    const {W,H,sdk}=this;
    const ready=sdk.state==='ready'||sdk.state==='loading', playing=sdk.state==='playing';
    const sheet=!playing, portrait=W<=H;
    // Hold the impact frame briefly. The audio timeline keeps advancing.
    if(playing&&time-this.burst.hit<.045&&this.time>this.burst.hit)return;
    if(playing||ready||sdk.state==='failed')this.time=time;
    g=this.ctx;g.setTransform(this.d,0,0,this.d,0,0);
    const cx=sheet&&!portrait?W*.717:W*.5,cy=sheet&&portrait?H*.274:H*.505;
    const scale=sheet?(portrait?Math.min(W/750,H/1640):Math.min(W/1330,H/769)):Math.min(W/710,H/(portrait?924:790));
    g.drawImage(this.stock,0,0,W,H);
    g.save();
    if(!ready&&sdk.getCurrentSection().label==='outro'){
      const bar=sdk.analysis.beats[Math.max(0,Math.floor(f.b))].bar;
      const start=sdk.analysis.beats.find(b=>b.t>=sdk.analysis.sections.at(-1).start).bar;
      g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,W+H,(clamp((bar-start+1)/6)-.25)*tau,.75*tau);g.closePath();g.clip();
    }
    g.drawImage(this.grid,0,0,W,H);g.restore();
    const shake=ready?0:clamp(1-(time-this.burst.hit)/.23);
    g.save();g.translate(cx+shake*5*Math.sin(time*150),cy+shake*4*Math.cos(time*161));
    const k=scale*(1+sdk.dropPulse*.012);g.scale(k,k);
    g.drawImage(this.plates[+ready],-360,-360,720,720);
    if(ready)titleArt(time);
    else{
      activeArt(f,sdk,this.time,this.burst);
      this.particles=this.particles.filter(p=>this.time-p.start<p.life);
      for(const p of this.particles){
        const age=this.time-p.start;g.globalAlpha=clamp(1-age/p.life);
        const x=p.pos[0]+p.x*age,y=p.pos[1]+p.y*age+55*age*age;
        line(x,y,x+p.x*.038,y+p.y*.038,p.c,1.8)
      }g.globalAlpha=1;
    }
    g.restore();
    if(shake>0)rect(0,0,W,H,'rgba(255,86,74,'+shake*.12+')');
  }
}
