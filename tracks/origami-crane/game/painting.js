// All scenery is drawn on paper-sized plates. Only the moving details and
// live silhouettes are repainted per frame.
const ink='#221e19',cream='#fff8e8',red='#b82e1e',gold='#c49946';
const {sin,cos,PI}=Math;
const tau=PI*2;
function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function polygon(c,col,...v){
  c.beginPath();
  c.moveTo(v[0],v[1]);
  for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
  c.closePath(); c.fillStyle=col;c.fill();
}
function line(c,col,w,...v){
  c.beginPath(); c.moveTo(v[0],v[1]);
  for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
  c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function path(c,d,col,w=0){
  const p=new Path2D(d);
  if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke(p)}
  else {c.fillStyle=col;c.fill(p)}
}
function oval(c,x,y,rx,ry,col,a=0){
  c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fillStyle=col;c.fill();
}
function gradient(c,x,y,x1,y1,...colors){
  const g=c.createLinearGradient(x,y,x1,y1);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  return g;
}
function plate(w,h,scale,paint){
  const el=document.createElement('canvas');
  el.width=Math.ceil(w*scale);
  el.height=Math.ceil(h*scale);
  const c=el.getContext('2d');
  c.scale(scale,scale);
  paint(c);
  return el;
}

export function paper(){
  const r=random(121);
  const tile=plate(512,512,1,c=>{
    const pixels=c.createImageData(512,512);
    for(let i=0;i<pixels.data.length;i+=4){
      const v=145+r()*110;
      pixels.data.set([v,v-5,v-12,255],i);
    }
    c.putImageData(pixels,0,0);
    for(let i=0;i<3700;i++){
      const x=r()*512,y=r()*512,a=r()*tau,l=2+r()**3*24;
      line(c,r()<.58?'#816b4460':'#fffefa95',r()*.95,x,y,x+l*cos(a),y+l*sin(a));
    }
  });
  document.querySelector('#grain').style.backgroundImage='url('+tile.toDataURL()+')';
}

function pine(c,x,y,h,r,col){
  c.save(); c.translate(x,y);c.scale(h/100,h/100);
  const lean=r()*20-10;
  polygon(c,col,-3,2,lean*.4,-49,lean,-100,lean*.4+3,-45,3,1);
  for(let j=0;j<14;j++){
    const u=.19+j*.059, s=j%2?1:-1;
    const xx=lean*u,yy=-100*u,w=(5+29*(1-u))*(.7+r()*.85);
    const tip=xx+s*w,ty=yy-5-r()*8;
    polygon(c,col,xx,yy,tip,ty,xx,yy-2);
    for(let k=0;k<13;k++){
      const a=r()-.5,b=ty-r()*7+a*a*10;
      oval(c,tip+a*w*.82,b,1+r()*w*.2,1+r()*2.3,col,s*-.16);
    }
  }
  c.restore();
}
function temple(c,x,y,s,col){
  c.save();c.translate(x,y);c.scale(s,s);
  line(c,col,1.8,0,0,0,-156);
  for(let i=0;i<7;i++)oval(c,0,-129-i*3,4-i*.38,1,col);
  for(let i=0;i<5;i++){
    c.save();c.translate(0,-i*23);c.scale(1-i*.095,1);
    polygon(c,col,-24,1,-22,-21,22,-21,24,1);
    for(let j=-3;j<=3;j++){
      polygon(c,'#dfba763f',j*6-1,-3,j*6-1,-12,j*6+1,-12,j*6+1,-3);
    }
    path(c,'M-49 -24 Q-33 -16 -2 -37 L2 -37 Q33 -16 49 -24 L41 -18 L29 -15 L-29 -15 L-41 -18Z',col);
    for(let j=-5;j<=5;j++)line(c,col,1.6,j*7,-19,j*7,-14);
    c.restore();
  }
  c.restore();
}

// Fractal midpoint displacement, with finer, darker pigment along the ridge
// and branching vertical runs that diffuse into the valley.
function ridge(c,w,h,marks,rough,seed,color,opacity,trees=0){
  const r=random(seed),points=[];
  function split(x,y,X,Y){
    if(X-x<1.2){points.push([x,y]);return}
    const m=(x+X)/2,n=(y+Y)/2+(r()-.5)*rough*Math.pow(X-x,.69);
    split(x,y,m,n);split(m,n,X,Y);
  }
  for(let i=2;i<marks.length;i+=2)split(marks[i-2]*w,marks[i-1]*h,marks[i]*w,marks[i+1]*h);
  c.save();
  c.globalAlpha=opacity;
  const p=new Path2D();
  p.moveTo(0,h+2);
  for(const [x,y] of points)p.lineTo(x,y);
  p.lineTo(w,h+2);p.closePath();
  const min=Math.min(...points.map(a=>a[1]));
  c.fillStyle=gradient(c,0,min,0,h,color,color+'a5',color+'00');
  c.fill(p);
  if(trees)for(let i=0;i<points.length;i+=3){
    const [x,y]=points[i];
    if(r()<.18&&y<h*.98)pine(c,x,y+3,trees*(.19+r()**3),r,color);
  }
  c.clip(p);
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i],d=r()**2*(h-y),dx=d*(.16+r()*.4);
    c.globalAlpha=opacity*r()*.32;
    polygon(c,r()<.72?color:'#e4ddc5',x,y-1,x+1+r()*6,y+3,x-dx*.36,y+d*.39,x-dx,y+d,x-dx*.59,y+d*.54);
    for(let j=0;j<3;j++){
      const a=r()**3*75;
      oval(c,x-a*.33,y+a,r()*4,r()*10,color,.28);
    }
  }
  c.restore();
}
function sun(c,x,y,R,dark){
  const r=random(799);
  c.save();c.translate(x,y);c.scale(R/150,R/150);
  oval(c,0,0,150,150,gradient(c,0,-144,0,150,...(dark?['#100f0f','#23181a','#963c26']:['#ce3825','#da4830','#dc6740'])));
  if(dark){
    c.shadowBlur=25;c.shadowColor='#ffb744';
    c.strokeStyle='#f3bc61';c.lineWidth=3;c.stroke();
    c.shadowBlur=0;
  }
  for(let i=0;i<4400;i++){
    const a=r()*tau,rr=i<1300?149+r()*2:148*Math.sqrt(r());
    oval(c,cos(a)*rr,sin(a)*rr,r()**4*1.7+.25,.15+r()*.65,r()<.46?'#fff1be3a':'#951f1726');
  }
  for(let i=0;i<16;i++){
    const y=70+r()*78,x=(r()-.6)*230;
    oval(c,x,y,r()*80+20,.3+r()*1.2,dark?'#d3964e45':'#f9e8c774');
  }
  c.restore();
}
function landscape(c,w,h,menu,dark,narrow){
  const r=random(94);
  c.fillStyle=gradient(c,0,0,0,h,...(dark?['#161518','#363032','#57423a','#1b1919']:['#f6ecd7','#fcf5e5','#f0e4cb','#f9f1df']));
  c.fillRect(0,0,w,h);
  for(let i=0;i<75;i++){
    const x=r()*w,y=r()*h,a=40+r()*200;
    const g=c.createRadialGradient(x,y,0,x,y,a);
    g.addColorStop(0,dark?'#100a0c21':'#a47c3611');g.addColorStop(1,'#90785700');
    oval(c,x,y,a,a,g);
  }
  const unit=Math.min(w/1280,h/720);
  const sx=menu?(narrow?.59:.753):.755,sy=menu?(narrow?.258:.405):.344;
  sun(c,w*sx,h*sy,menu?(narrow?Math.min(w*.247,h*.129):unit*159):Math.min(w*.16,h*.176),dark);
  const col=dark?'#0d0d12':'#4d514b';
  const dy=narrow&&menu?.24:0;
  ridge(c,w,h,[0,.44+dy,.08,.58+dy,.19,.68+dy,.28,.77+dy,.4,.69+dy,.48,.61+dy,.55,.53+dy,.59,.58+dy,.65,.54+dy,.76,.67+dy,.85,.54+dy,.94,.42+dy,1,.47+dy],1.8,56,col,.26);
  ridge(c,w,h,[0,.59+dy,.17,.78+dy,.31,.84+dy,.47,.73+dy,.52,.66+dy,.58,.71+dy,.64,.64+dy,.72,.73+dy,.83,.64+dy,.92,.53+dy,1,.45+dy],1.95,596,col,.4,7);
  const wash=gradient(c,0,h*.54,0,h*.84,dark?'#5c444400':'#fff7e600',dark?'#71514c80':'#fff5e1ce');
  c.fillStyle=wash;c.fillRect(0,h*.54,w,h*.46);
  ridge(c,w,h,[0,.65+dy,.12,.77+dy,.21,.83+dy,.42,.9+dy,.58,.77+dy,.69,.84+dy,.78,.74+dy,.91,.65+dy,1,.61+dy],1.33,353,col,.67,16);
  if(menu&&!narrow){
    const g=gradient(c,w*.06,0,w*.53,0,'#f9f0db00','#f9f0dbcf','#f9f0dbdf','#f9f0db00');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  }
  const tx=w*.875,ty=h*(.701+dy);
  temple(c,tx,ty,unit*.73,dark?'#181419':'#49433b');
  for(let i=0;i<12;i++)pine(c,tx+(r()-.5)*unit*160,ty+r()*27,unit*(10+35*r()),r,dark?'#141315':'#45423a');
  ridge(c,w,h,[0,.76+dy,.12,.86+dy,.35,.96+dy,.61,.93+dy,.76,.84+dy,.813,.764+dy,.868,.69+dy,.91,.7+dy,1,.626+dy],1.22,997,dark?'#0c0b0e':'#34352f',.85,22);
  const fog=gradient(c,0,h*.74,0,h,dark?'#29222900':'#f8efdc00',dark?'#33282caa':'#f8efdcad',dark?'#171516':'#f5ecd9');
  c.fillStyle=fog;c.fillRect(0,h*.74,w,h*.26);
  ridge(c,w,h,[0,.753+dy,.04,.8+dy,.117,.872+dy,.19,.961+dy,.31,1.1,.68,1.1,.81,.95+dy,.904,.918+dy,1,.785+dy],1.24,245,ink,.92,23);
  for(const side of [0,1])for(let i=0;i<19;i++){
    const x=r()**2*.147;
    pine(c,w*(side?1-x:x),h*(.89+dy+x*1.3),unit*(1-x*5)*(25+r()**2*163),r,dark?'#110f12':'#2e2c26');
  }
  if(menu&&narrow){
    c.fillStyle=gradient(c,0,h*.37,0,h*.71,'#f7eed900','#f7eed9f3');
    c.fillRect(0,h*.37,w,h*.63);
    ridge(c,w,h,[0,.79,.13,.85,.32,.92,.52,.975,.79,.91,1,.76],1.4,79,col,.52,10);
    ridge(c,w,h,[0,.84,.15,.92,.5,1,.88,.91,1,.855],1.6,81,col,.65,15);
  }
}

// A folded sheet, drawn from the back wing forward. Folds pivot at the
// shoulders. The gold wave pattern is clipped to a single paper facet.
function crane(c,x,y,scale,flap,fold,angle,thread,detail=false){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  c.lineJoin='round';
  const bone='#fffbee',sand='#d2bc99',shade='#a5947b',ver='#bd3525',dark='#4c3828';
  const face=(col,...p)=>{
    polygon(c,col,...p);
    c.strokeStyle='#5a3e283f';c.lineWidth=detail?.85:1.9;c.stroke();
  };
  const up=fold?2:-202+flap*75,down=fold?12:153-flap*129;
  const back=fold?-196:-123-flap*21,front=fold?-198:-148+flap*15;
  // Far wing and the triangular pleats of the tail.
  face(sand,-63,-6,back,up,45,-14);
  face(gradient(c,-120,-150,-5,0,bone,'#eee1c6','#ad9475'),back,up,13,-44,47,4,-40,-2);
  face('#fffbed',back,up,-57,-9,-16,-17);
  face('#b42e20',back,up,-49,-12,-62,-10);
  face('#eddbc0',-228,-66*(fold?.09:1),-45,-16,8,37);
  face(bone,-228,-66*(fold?.09:1),-4,2,-58,4);
  face(shade,-228,-66*(fold?.09:1),-51,8,9,36);
  face(ver,-228,-66*(fold?.09:1),-24,13,9,36);
  // Long tapered neck and downturned beak.
  const nx=fold?195:163,ny=fold?-13:-114;
  face(gradient(c,42,7,nx,ny,'#b8a386','#f6ebd4',bone),17,-8,nx,ny,65,31,7,45);
  face('#fffbf0',28,-7,nx,ny,nx-18,ny+28,49,10);
  face('#a88a67',nx,ny,65,31,54,28);
  face(ver,nx,ny,62,30,54,36);
  face(bone,nx-24,ny+16,nx,ny,nx+24,ny+3,nx+56,ny+(fold?12:45),nx+2,ny+18);
  face('#322b25',nx+11,ny+13,nx+24,ny+3,nx+56,ny+(fold?12:45),nx+4,ny+18);
  face(red,nx-17,ny+11,nx,ny,nx+24,ny+3,nx+6,ny+10);
  face('#e3d1b4',-76,-5,-2,-44*(fold?.25:1),51,0,11,43);
  face(bone,-2,-44*(fold?.25:1),60,-4,9,38);
  face('#d9bea0',-73,-4,12,38,65,30,55,2);
  face('#9b8066',32,10,65,30,12,41);
  face(gradient(c,-47,0,-125,128,bone,'#f8ecd5','#dbbe92'),-69,-3,32,8,front,down);
  face('#fffcf1',-69,-3,-22,1,front,down);
  face('#d7be96',front,down,15,7,32,8);
  face(ver,front,down,32,8,50,10);
  if(detail){
    c.save();
    polygon(c,'#fffcf115',front,down,-42,7,24,8);c.clip();
    for(let j=0;j<12;j++)for(let i=-10;i<3;i++){
      for(let k=0;k<4;k++){
        c.beginPath();c.arc(i*20+(j%2)*10,44+j*10,9.9-k*2.6,PI,tau);
        c.strokeStyle='#bc873d96';c.lineWidth=.73;c.stroke();
      }
    }
    c.restore();
    line(c,'#b6965e',.9,back,up,-19,-23,27,3);
    line(c,'#fffdf6',1.2,front,down,-20,1,31,8);
  }
  const crease=thread?'#f5b530':ver;
  polygon(c,crease,-165,-32*(fold?.15:1),-62,-6,46,6,nx-11,ny+17,50,12,-56,1);
  line(c,'#ffdc8a',detail?1:3,-61,-4,47,8,nx-13,ny+19);
  c.restore();
}

function leaf(c,x,y,s,a,col,maple){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  if(maple){
    path(c,'M0 6L-8 7L-6 4L-12 0L-6 0L-9 -7L-3 -4L0 -13L3 -4L9 -7L6 0L12 0L6 4L8 7Z',col);
    line(c,col,.9,0,4,1,12);
  }else path(c,'M-9 1Q-3 -6 7 -3L5 -1L9 0Q3 6 -9 1',col);
  c.restore();
}
function flock(c,x,y,s,t,col){
  for(let i=0;i<7;i++){
    const u=i/6;
    c.save();c.translate(x+s*(i*33),y+s*(Math.abs(i-4)*13+sin(i*9)*14));c.scale(s*(.55+.4*u),s*(.54+.34*u));c.rotate(-.22);
    const y1=-12-6*sin(t*1.8+i*2);
    polygon(c,col,-17,-2,-1,0,-9,y1,4,-1,14,-4,19,-3,14,-2,4,3,-4,2);
    polygon(c,col,-4,2,3,1,-8,12+sin(t*1.8+i*2)*5);
    c.restore();
  }
}
function hero(c,x,y,s,t){
  c.save();c.translate(x,y);c.scale(s,s);
  // Long trailing silk, two loose turns near the end.
  const bob=sin(t*.96)*7;
  c.translate(0,bob);
  c.save();c.translate(-110,0);c.scale(.72,1);c.translate(110,0);
  path(c,'M-110 -19 C-295 -71 -243 182 -420 127 C-507 99 -445 53 -419 107 C-373 202 -491 201 -575 164 C-643 134 -664 195 -820 158 C-658 199 -635 139 -574 167 C-483 210 -361 198 -416 104 C-450 42 -512 106 -418 131 C-245 181 -284 -60 -110 -17',red);
  path(c,'M-118 -25 C-275 -81 -283 179 -425 136 C-548 98 -437 26 -403 112 C-368 216 -520 230 -676 189',gold,1.1);
  path(c,'M-103 -15 Q-220 -54 -278 37 T-404 81 Q-460 60 -438 91',gold,.8);
  for(let i=0;i<8;i++){
    const px=-231-i*27,py=44+sin(i*2.3)*42+i*10;
    polygon(c,gold,px,py-4,px+2,py,px,py+4,px-2,py);
  }
  c.restore();
  crane(c,0,0,1,.15*sin(t*.96),false,-.042,false,true);
  c.restore();
}
function hoop(c,x,y,k,t,near,storm){
  c.save();c.translate(x,y);c.scale(k,1);
  const color=storm?'#ffcf68':'#b27d25';
  if(!near){
    for(let i=0;i<2;i++){
      const sign=i?1:-1;
      c.save();c.translate(0,sign*100);
      const a=6*sin(t*5+i);
      path(c,`M0 -5 Q-28 ${a-6} -70 ${a+4} L-55 ${a+8} L-75 ${a+14} Q-25 ${a+2} 0 5`,i?red:color);
      c.restore();
    }
  }
  c.beginPath();
  c.ellipse(0,0,30,102,0,-PI/2,PI/2,!near);
  c.strokeStyle=near?color:'#d8a84b';c.lineWidth=near?6:4;c.stroke();
  c.strokeStyle='#ffedab';c.lineWidth=1.75;c.stroke();
  if(near){
    for(const s of [-1,1]){
      polygon(c,color,0,s*90,8,s*102,0,s*116,-8,s*102);
      oval(c,0,s*102,3,4,'#fff2c3');
      line(c,color,1.3,30,s*33,42,s*33);
    }
    polygon(c,'#fff3b9',30,-8,34,0,30,8,26,0);
  }
  c.restore();
}
function cloud(c,x,y,k,b,broken,storm){
  const r=random(121);
  c.save();c.translate(x,y);c.scale(k,1);
  for(const sign of [-1,1]){
    c.save();c.scale(1,sign);
    if(broken)c.translate(0,Math.min(180,b*235));
    for(let j=0;j<100;j++){
      const dx=(r()-.5)*164,h=12+70*r()*(1-(dx/90)**2);
      oval(c,dx,h+12,8+r()*27,7+r()*17,j<36?'#211e2088':'#191819',-.25);
    }
    for(let i=0;i<36;i++)oval(c,(r()-.5)*212,8+r()*116,r()*3,r()*5,'#1b1819a1');
    path(c,'M-137 19 Q-78 7 -6 16 Q69 23 116 3 Q63 26 -12 21 Q-74 15 -137 19',storm?'#e09948':'#c69953');
    path(c,'M-114 4 Q-65 12 -31 6 Q61 -5 100 14 Q76 4 27 9 L-65 13Z',cream);
    c.restore();
  }
  if(!broken){
    line(c,cream,2,-86,0,81,0);
    polygon(c,'#ffe6b1',-36,-6,2,0,-36,6,-27,0);
  }
  c.restore();
}
function eave(c,x,y,k,top,storm){
  c.save();c.translate(x,y);c.scale(k,top?-1:1);
  const wood=storm?'#110f11':'#302922';
  c.fillStyle=wood;c.fillRect(-49,38,98,640);
  for(let i=-2;i<=2;i++){
    c.fillStyle=i%2?'#a93324':'#5d382b';c.fillRect(i*20-3,40,6,620);
    c.fillStyle='#daa857';c.fillRect(i*20-3,45,6,5);
  }
  path(c,'M-101 17 Q-53 32 0 0 Q53 32 101 17 L75 37 L62 38 L52 49 L-52 49 L-62 38 L-75 37Z',wood);
  for(let j=0;j<3;j++){
    path(c,'M-97 18 Q-53 32 0 1 Q53 32 97 18',j===0?'#d19a52':'#866449',j?1:3);
    c.translate(0,4);
  }
  line(c,red,5,-78,24,78,24);
  for(let i=-4;i<=4;i++)line(c,wood,6,i*15,22,i*15,34);
  for(let i of [-1,1]){
    line(c,gold,1.3,i*75,23,i*75,66);
    oval(c,i*75,65,4,7,gold);
    polygon(c,red,i*75,66,i*70,92,i*80,92);
  }
  c.restore();
}
function warrior(c,x,y,k,d,parry,storm){
  c.save();c.translate(x,y);c.scale(k,1);
  const black=storm?'#08090c':ink;
  // A brush of rock under the swordsman, fading to the trailing edge.
  const ledge=gradient(c,0,-2,0,86,black,black+'00');
  polygon(c,ledge,11,15,42,0,62,-4,81,2,124,-9,175,11,201,6,245,39,237,84,71,97);
  polygon(c,black,10,16,52,-2,117,-5,159,1,106,3,125,6,48,8);
  // Raised sleeve, tied hair, split hakama and wind-blown sash.
  c.save();c.translate(85,2);
  path(c,'M-13 -105L6 -108L15 -95L8 -79L32 -63L24 -37L50 -6L19 -12L6 -22L-7 -3L-45 0L-12 -40L-25 -60L-12 -78L-19 -91Z',black);
  oval(c,9,-110,7,9,black);
  path(c,'M-15 -83Q34 -75 86 -109Q70 -95 52 -87L92 -96Q42 -75 10 -73Z',red);
  path(c,'M-8 -76L-40 -100L-56 -92L-33 -47L10 -62Z',black);
  line(c,gold,2,-13,-46,18,-50);
  const turn=Math.min(1,Math.max(0,(d+.3)*3));
  c.translate(-44,-93);
  c.rotate(-turn*2.5);
  polygon(c,cream,1,0,-4,1,-48,-85,-41,-78);
  line(c,gold,3,-9,-1,6,-10);
  c.restore();
  const hot=d>-.24;
  c.globalAlpha=hot?1:.62;
  const hue=parry?'#f6b94b':'#df4425';
  if(d>=-1){
    path(c,'M49 -93 Q-97 -171 -4 -352 Q-67 -172 49 -93',hot?hue:black);
    path(c,'M49 -93 Q-64 -145 0 -343',cream,1.6);
    if(hot)path(c,'M50 -93 Q-42 -86 -4 10 Q-14 -57 50 -93',hue);
    else line(c,hue,1.3,0,-280,0,3);
  }
  c.restore();
}
function bolt(c,x,h,s){
  const r=random(s);
  let y=0;
  for(let i=0;i<11;i++){
    const X=x+(r()-.5)*147,Y=y+h*(.03+r()*.06);
    polygon(c,i%2?'#d55229':'#ffbd58',x-6,y,x+4,y,X+1,Y,X-4,Y+7);
    line(c,'#fff4be',1.5,x,y,X,Y);
    if(i===4)line(c,'#e5b866',1.3,x,y,x+81,y+34,x+46,y+40,x+110,y+108);
    x=X;y=Y;
  }
}

export class Painting {
  constructor(canvas,sdk){
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d',{alpha:false});
    this.sdk=sdk;
    this.bursts=[];
    paper();
    this.resize();
  }
  resize(){
    this.ratio=Math.min(devicePixelRatio,2);
    this.canvas.width=innerWidth*this.ratio;
    this.canvas.height=innerHeight*this.ratio;
    this.W=720*innerWidth/innerHeight;
    this.narrow=innerWidth<=innerHeight;
    this.scale=this.canvas.height/720;
    this.layers={};
  }
  background(menu,storm){
    const w=this.W,c=this.ctx;
    const key=menu?'title':storm?'ink':'mist';
    if(!this.layers[key]){
      this.layers[key]=plate(w,720,Math.min(this.scale,1.6),g=>landscape(g,w,720,menu,storm,this.narrow));
    }
    c.drawImage(this.layers[key],0,0,w,720);
    if(!menu){
      // A repeating foreground wash moves faster than the mist.
      const wash=storm?'wet':'dry';
      if(!this.layers[wash])this.layers[wash]=plate(1480,230,1.35,g=>{
        const col=storm?'#0c0a0a':'#3e3a2f';
        ridge(g,1480,230,[0,1.1,.09,.66,.19,.37,.35,.76,.49,.84,.59,.5,.7,.73,.84,.38,.95,.82,1,1.1],1.16,42,col,.43,19);
      });
      for(let x=-(this.sdk.songTime*37)%1480;x<w;x+=1480)c.drawImage(this.layers[wash],x,490,1480,230);
    }
  }
  burst(kind,o,b){
    const damage=kind==='damage',final=o.final;
    const r=random(1+Math.floor(b*350));
    for(let i=0;i<(final?130:damage?43:23);i++){
      const a=r()*tau,v=(final?500:200)*r();
      this.bursts.push({x:this.px??this.W*.235,y:o.y,vx:cos(a)*v-66,vy:sin(a)*v-40,b,
        size:1+r()**2*(final?9:6),col:damage?(i%3?red:ink):final||o.knot?gold:i%3?ink:red,tear:damage&&i%5===0});
    }
  }
  draw(f,menu,storm,t,phase,pose){
    const c=this.ctx,w=this.W,h=720,unit=Math.min(w/1280,1),b=f.b;
    c.setTransform(this.scale,0,0,this.scale,0,0);
    this.background(menu,storm);
    if(menu){
      const u=this.narrow?Math.min(w/530,.54):unit;
      const x=w*(this.narrow?.53:.709),y=h*(this.narrow?.279:.457);
      hero(c,x,y,u*1.09,t);
      flock(c,x-316*u,y-200*u,.71*u,t,'#483932');
      flock(c,x+188*u,y+18*u,.52*u,t,'#41392e');
    }else{
      this.play(f,storm,phase,pose);
    }
    const r=random(215);
    const drop=this.sdk.analysis.drops[0];
    const breeze=menu?t*.18:Math.min(t,drop.preBuildStart)+Math.max(0,t-drop.t);
    for(let i=0;i<(menu?31:24+phase.tier*12);i++){
      const z=r(),speed=(menu?12:20+50*z);
      const x=((r()*w-breeze*speed)%(w+45)+w+45)%(w+45)-20;
      const y=(720*r()+sin(breeze*1.6+i)*29+breeze*(menu?7:19))%720;
      if(!menu && y<106)continue;
      if(menu&&(this.narrow?y>260:x<w*.48&&x>w*.065&&y>68&&y<593))continue;
      c.globalAlpha=.38+z*.6;
      leaf(c,x,y,(.2+z*.68)*(menu?1:.84),i+breeze*1.6,i%5===0?gold:i%4===0?ink:storm?'#ff703f':red,!menu&&phase.tier===2);
    }
    c.globalAlpha=1;
  }
  play(f,storm,phase,pose){
    const c=this.ctx,w=this.W,b=f.b,s=this.sdk,pulse=s.beatPulse;
    const k=Math.min(1,w/1040),sx=Math.max(.57,k),px=this.px=w*.235;
    const scroll=f.scroll*k*(.93+.10*phase.progress);
    const x=o=>px+(o.b-b)*scroll;
    const visible=f.objects.filter(o=>x(o)>-180&&x(o)<w+180);
    const color=storm?'#ffe0a2':'#51412c',risk=s.riskMultiplier;
    if(storm){
      c.save();
      c.globalAlpha=.18+pulse*.69;
      bolt(c,w*.74,643,31+Math.floor(b/2));
      if(pulse>.42)bolt(c,w*.91,448,40+Math.floor(b));
      c.restore();
    }else if(phase.tier===4){
      c.fillStyle=gradient(c,0,0,w,465,'#fdd86100','#ffcf494d');c.fillRect(0,0,w,720);
    }
    flock(c,w-(b*13%(w+240)),165+sin(b*.26)*52,.8,b,color);
    for(let i=0;i<4;i++){
      const X=w+170-(b*(19+i*9)+i*433)%(w+510);
      c.globalAlpha=.24;
      oval(c,X,420+i*53,190,1.2,cream);
      oval(c,X+38,425+i*53,108,1,cream);
    }
    c.globalAlpha=1;
    // Low riverbank, and reflected beat strokes.
    for(let j=0;j<6;j++){
      const y=653+j*5;
      for(let i=0;i<8;i++){
        const x=w-((b*81+i*261+j*54)%(w+280));
        polygon(c,j===0?color:storm?'#c0764359':'#5d493958',x,y,x+181,y-1,x+243,y+2,x+88,y+2);
      }
    }
    line(c,color,1,0,651,w,651);
    // Fixed contact under the crane, struck by each approaching marker.
    polygon(c,storm?'#ffce73':red,px-7,665,px,653,px+7,665);
    oval(c,px,651,12+pulse*34,1+pulse*2,storm?'#ffe199':red);
    for(let i=Math.floor(b)-1;i<=b+5;i++){
      const x=px+(i-b)*scroll;
      const bar=s.analysis.beats[i]?.beatInBar===0;
      polygon(c,bar?red:gold,x-7,651,x,bar?632:642,x+7,651);
    }
    for(const o of visible){
      const a=x(o);
      if(o.kind==='hoop')hoop(c,a,o.y,k,b,false,storm);
      if(o.kind==='rafter'||o.kind==='roof')eave(c,a,o.y,k,o.kind==='rafter',storm);
      if(o.kind==='cloud')cloud(c,a,o.y,k,b-o.b,o.broken,storm);
      if(o.kind==='blade'&&!o.broken)warrior(c,a,o.y,k,b-o.b,o.parry,storm);
    }
    const trailX=p=>px-(b-p.b)*scroll*.71;
    if(f.folded||f.returning){
      const y=f.origin;
      line(c,risk>1?'#f7b936':color,1.5,0,y,px+scroll*.94,y);
      polygon(c,risk>1?gold:color,px-6,y,px,y-6,px+6,y,px,y+6);
      for(let i=0;i<(f.y-y)/30;i++)line(c,gold,2,px-42*sx-i*6,f.y-i*3-5,px-46*sx-i*6,f.y-i*3+5);
    }
    for(let j=0;j<3;j++){
      c.beginPath();
      for(const p of f.trail){
        const age=b-p.b;
        if(risk===1&&!p.gust&&age>.67)continue;
        c.lineTo(trailX(p),p.y+sin(age*7+j)*age*7);
      }
      c.strokeStyle=j===0?(risk>1?'#f9b92c':red):j===1?'#ffecd0':'#d75441';
      c.lineWidth=j===0?(risk===8||f.returning?6:2.4):1.2;
      c.stroke();
    }
    if(risk===4){
      for(const sign of [-1,1]){
        c.beginPath();c.ellipse(px-58*sx+sign*7,f.y,9,5,sign*.55,0,tau);
        c.strokeStyle='#ffc143';c.lineWidth=2.5;c.stroke();
      }
    }
    if(risk===8||f.returning){
      for(let i=0;i<37;i++){
        const p=f.trail.at(-1-Math.floor((i*7+b*28)%68));
        if(p)leaf(c,trailX(p),p.y+34*sin(i+b*3),.49,i+b,'#ed9986',false);
      }
      for(let j=0;j<Math.min(5,f.flock);j++){
        const p=f.trail.at(-14-j*9);
        if(p)crane(c,trailX(p),p.y+22*(j%2?1:-1),.077*sx,sin(j+b*4),false,-.13,true);
      }
    }
    if(b>100.95){
      const u=Math.min(1,(b-100.95)/1.25);
      for(let i=0;i<Math.floor(1000*u);i++){
        const a=i*2.4,rad=Math.sqrt(i)*10;
        const X=px+u*w*.49-rad*k*(1.2+cos(a)),Y=f.y+rad*sin(a)*.77;
        polygon(c,i%4?cream:gold,X-4,Y-3,X+1,Y,X+5,Y-2,X,Y+2);
      }
    }
    const p=pose||f;
    c.save();
    if(f.invulnerable>b)c.globalAlpha=.53+.36*sin(b*33);
    const poseBeat=pose?.b??b;
    const flap=p.folded?0:Math.max(0,1-(poseBeat-p.flapped)*2)*1.35+.11*sin(poseBeat*tau);
    crane(c,px,p.y,sx*.236,flap,p.folded,p.folded?.24:p.returning?-.49:-flap*.19,risk>1);
    c.restore();
    for(const o of visible)if(o.kind==='hoop'&&(!o.done||b-o.b<.16))hoop(c,x(o),o.y,k,b,true,storm);
    this.bursts=this.bursts.filter(p=>b-p.b<.83);
    for(const p of this.bursts){
      const u=b-p.b,xx=p.x+p.vx*u,yy=p.y+p.vy*u+150*u*u;
      c.globalAlpha=1-u/.83;
      if(p.tear)polygon(c,cream,xx-14,yy,xx,yy+6,xx+19,yy+u*32,xx,yy+11);
      else oval(c,xx,yy,p.size,p.size*.45,p.col,p.vy);
    }
    c.globalAlpha=1;
    // Let the rafters vanish into the mist beneath the controls.
    c.fillStyle=gradient(c,0,0,0,136,...(storm?['#19151af5','#1c161abc','#23161a00']:['#f9efdcff','#f9efdcde','#f9efdc00']));
    c.fillRect(0,0,w,136);
    // Five separate dry strokes for the paper, and one per multiplier step.
    const left=w*.038,hy=this.narrow?65:90;
    for(let i=0;i<5;i++){
      const xx=left+i*15;
      const col=s.health>i*20?color:'#92734342';
      polygon(c,col,xx,hy+7,xx+7,hy-13,xx+14,hy-15,xx+6,hy+8);
      line(c,col,.9,xx+5,hy+8,xx+11,hy-10,xx+8,hy+5);
    }
    for(let i=0;i<4;i++){
      const xx=w-left-i*16;
      polygon(c,i<=Math.log2(risk)?'#d19126':'#93754556',xx-5,hy,xx,hy-8,xx+5,hy,xx,hy+8);
    }
    const Y=10;
    line(c,'#94744a59',1,0,Y,w,Y);
    line(c,storm?gold:red,2,0,Y,w*phase.progress,Y);
    for(const p of [.22,.48,.78])polygon(c,color,w*p-3,Y,w*p,Y-3,w*p+3,Y,w*p,Y+3);
    oval(c,w*phase.progress,Y,4+2*pulse,4+2*pulse,storm?gold:red);
  }
}
