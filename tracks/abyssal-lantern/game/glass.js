import {clamp,point,range} from './tide.js';
const {PI,cos,sin}=Math, tau=2*PI;
const brass='#eec275',cream='#fff6cb',ruby='#ff415c',ink='#361f19';
const sparks=Array.from({length:158},(_,i)=>({x:Math.random(),y:Math.random(),r:.35+Math.random()**3*1.7,s:6+Math.random()*19,i}));
const nave=new Image();
nave.src='nave.png';
let c;
function local(x,y,r=0,s=1,sy=s){c.save();c.translate(x,y);c.rotate(r);c.scale(s,sy)}
function end(){c.restore()}
function paint(fill,stroke,w=1){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}
function path(d,fill,stroke,w){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
}
function dot(x,y,r,color,edge,w){c.beginPath();c.arc(x,y,r,0,tau);paint(color,edge,w)}
function stops(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function linear(x,y,X,Y,...colors){return stops(c.createLinearGradient(x,y,X,Y),colors)}
function light(x,y,r,color){
  const glow=stops(c.createRadialGradient(x,y,0,x,y,r),[color,color.slice(0,7)+'00']);
  c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
}
function star(x,y,r,color=cream){
  local(x,y,0,r);path('M0 -1Q.06 -.1 .68 0Q.06 .1 0 1Q-.06 .1 -.68 0Q-.06 -.1 0 -1',color);end();
}
function leaf(x,y,a,l,w,colors,line=brass){
  local(x,y,a,l/100,w/30);
  path('M0 0Q27 -27 64 -15Q85 -9 100 0Q83 0 62 12Q26 28 0 0Z',linear(0,-17,7,17,...colors),line,1.6);
  path('M2 0Q31 -7 96 0M22 -2Q55 -7 68 -12M30 -2Q40 5 61 12',null,line,1);
  end();
}
const gold=['#f47b28','#fff6b0','#f19720','#884016'];
const green=['#038d72','#aaffcd','#12ce92','#075346'];
const blue=['#2c68d2','#ccf5ff','#499aff','#1c327d'];
const red=['#bd1739','#ff9493','#fc164c','#660c35'];
function dust(w,h,t,menu,swirl){
  c.save();c.globalCompositeOperation='lighter';
  for(const p of sparks){
    const x=p.x*w+sin(t*.37+p.i)*17,y=((p.y*h-t*p.s)%h+h)%h;
    let dx=0,dy=0;
    for(const v of swirl){
      const k=clamp(1-Math.hypot(v.x-x,v.y-y)/220)*43;
      dx+=k*cos(t*4+p.i);dy+=k*sin(t*4+p.i);
    }
    c.globalAlpha=(.42+.29*sin(p.i+t*1.7))*(menu&&x<w*.44?.5:1);
    if(p.i%9===0){light(x+dx,y+dy,6*p.r,'#ffad3755');star(x+dx,y+dy,3*p.r)}
    else if(p.i%13===0)dot(x,y,2.3*p.r,null,'#aeefdd99',.8);
    else dot(x+dx,y+dy,p.r,p.i%4?'#ffe6ac':'#a0dddb');
  }
  end();
}
function koi(m){
  // Hold only the silhouette at ignition. The audio clock and hit point keep moving.
  const hold=m.t-m.bloomAt<.065;
  const f=hold?m.bloomPose:m.fish,t=hold?m.bloomAt:m.t,b=m.b,splash=clamp(1-(t-m.flash)/.26);
  const swim=sin(t*8+sin(t*3)*.68)*(1+f.v/420+m.accent*.4);
  const beat=1-(b-Math.floor(b)),sting=clamp(1-(t-m.hit)/.26);
  local(f.x,f.y,f.a,1.15+.1*splash,1.15-.09*splash);
  light(-16,0,80,m.blooming?'#ffb02ba9':'#ffad2855');
  if(sting)light(0,0,70,'#ff1c46d9');
  if(m.blooming){
    for(let j=0;j<Math.ceil(m.bloomEnd-b);j++){
      local(0,0,j*PI/2+t*1.7);path('M16 0Q60 -9 106 0Q57 10 16 0','#ffde7577',brass,.7);end();
    }
  }
  local(-43,swim*3,-swim*.16);
  for(const sign of [-1,1]){
    local(0,0,sign*(.08+sin(t*6)*.075),1,sign);
    path('M4 3C-14 0 -15 24 -54 28C-34 22 -38 6 -20 4Q-41 3 -51 -5Q-21 1 -7 -5Z',linear(-44,26,-6,-4,'#fffbca','#f9a633','#fff0ac','#e85817'),brass,1);
    path('M0 0C-20 3 -33 21 -47 24M0 0Q-30 3 -38 14M-3 0L-39 0',null,'#a45225',.8);
    end();
  }
  end();
  for(const sign of [-1,1]){
    local(-3,sign*8,-sign*swim*.12,1,sign);
    path('M4 1C-7 24 -19 24 -37 27Q-25 23 -24 9Q-21 3 -7 0Z',linear(-19,25,-5,0,'#fff9b0','#f5b14a','#e85b14'),brass,1.3);
    path('M1 0Q-20 8 -29 24M-5 4L-15 20M-5 4L-22 12',null,'#a45a28',.9);
    end();
  }
  c.beginPath();c.moveTo(28,0);c.bezierCurveTo(25,-20,-9,-23,-27,-12);
  c.quadraticCurveTo(-41,swim*3-5,-54,swim*4);c.quadraticCurveTo(-38,swim*3+6,-26,12);
  c.bezierCurveTo(-9,22,25,20,28,0);
  paint(linear(0,-17,0,17,'#b04713','#ffd254','#fff9c7','#ffb531','#9c381b'),ink,2.4);
  c.save();c.clip();
  path('M-43 -4Q-27 11 -21 -4T-9 -18L12 -18Q-7 -11 -4 1T-20 14L-54 6','#f3671e');
  for(let x=-36;x<-4;x+=6)for(let y=-14;y<18;y+=7){
    c.beginPath();c.arc(x,y+(x%12?3.5:0),4,1.9,4.4);paint(null,'#9e501baa',.85);
  }
  path('M8 -19Q16 -6 26 -4L26 5Q13 7 8 19Q16 1 8 -19','#e85f16');
  end();
  for(const sign of [-1,1]){
    dot(16,sign*9,3.9,'#291c16',cream,1.25);dot(17,sign*9-1,1.2,'white');
    local(0,0,0,1,sign);path('M25 3Q43 10 38 18T33 17',null,'#ffdb75',1);end();
  }
  const lamp=7+beat**3*2.6;
  light(0,0,26,'#fff782dd');dot(0,0,lamp+2,'#ad5719',cream,1.2);dot(0,0,lamp,'#ffbd16','#643419',1);
  star(0,0,lamp*1.35,'#ffffed');
  for(let i=0;i<4;i++){
    const x=-14-i*7.7,y=swim*i*.63;
    local(x,y);path('M-5 0L0 -4.5L5 0L0 4.5Z',i<m.scales?'#ffffa6':'#794014','#ffdd81',1.1);
    if(i<m.scales)light(0,0,10,'#fff9aeaa');end();
  }
  end();
}
function wake(m){
  const a=m.wake;if(a.length<2)return;
  c.save();c.globalCompositeOperation='lighter';
  for(let j=-1;j<=1;j++){
    c.beginPath();
    for(let i=0;i<a.length;i+=2){
      const p=a[i],r=a[i+1]||p,ang=Math.atan2(r.y-p.y,r.x-p.x);
      const d=j*(2+7*sin(i/a.length*PI))*(.7+.3*cos(i*.09+m.t*3));
      c.lineTo(p.x-sin(ang)*d,p.y+cos(ang)*d);
    }
    paint(null,j?'#ffb34c6b':'#ffda8ba1',j?1:2.4);
  }
  for(let i=0;i<a.length;i+=9)dot(a[i].x,a[i].y,1.8,'#f9de8a88');
  light(a[0].x,a[0].y,14,'#ffac35aa');star(a[0].x,a[0].y,7);
  end();
}
function arch(g,p,m){
  const t=m.t,left=g.i-m.b,open=clamp((.48-left)*2.8),fill=clamp(1-left/(g.i-g.show));
  const colors=g.gold?gold:g.sign===1?blue:green;
  const glow=g.gold?'#ffb415':g.sign===1?'#489bff':'#1ff8a2';
  local(p.x,p.y,g.angle);
  c.globalAlpha=.65+.35*clamp(fill*2+.15);
  light(0,0,103,glow+'45');
  for(const side of [-1,1]){
    const y=side*(62+(g.open?open*15:0));
    local(0,y,0,1,side);
    light(0,0,45,glow+'bf');
    for(let k=-2;k<=2;k++){
      const a=-PI/2+k*(g.open?.62:.25)+open*k*.36;
      leaf(0,0,a,46-Math.abs(k)*5,21,colors,'#432f22');
      leaf(0,0,a,(46-Math.abs(k)*5)*Math.max(.04,fill),16,colors,'#ffe9a4');
    }
    path('M-36 10Q-13 19 0 0Q13 19 36 10Q21 31 0 11Q-21 31 -36 10Z',colors[3],brass,1.6);
    dot(0,0,7,colors[1],brass,2);star(0,0,10);
    if(side===g.sign)path('M0 4C64 25 66 -42 34 -30S44 -9 46 -21',null,cream,2.3);
    end();
  }
  if(!g.open){
    const active=clamp(1-Math.abs(left-1)*3);
    light(0,0,58+active*40,'#ffa200ba');
    for(let k=-2;k<=2;k++)leaf(0,22,-PI/2+k*.33,48-Math.abs(k)*6,22,gold,brass);
    star(0,0,11+active*15);
    for(const s of [-1,1]){
      local(0,0,0,s,1);path('M29 -13Q43 0 29 13M36 -21Q57 0 36 21',null,'#fff7ab',1.5+2*active);end();
    }
  }else{
    const seam=linear(0,-73,0,73,glow,cream,glow);
    path('M0 -70V70',null,seam,1.3+open*3);
    for(let j=0;j<3;j++){
      const x=-98+((m.b*43+j*43)%129);
      local(x,0,0,.72);path('M-12 -13L2 0L-12 13L-4 0Z',cream,'#855f2a',.9);end();
    }
    for(let i=0;i<24;i++){
      const x=((m.b*54+i*31)%148)-107;
      dot(x,24*sin(i*47.5),1+(i%3)*.45,i%2?cream:glow);
    }
    for(const y of [-25,25])star(0,y,6+open*6);
  }
  end();
}
function jelly(j,t,b,k){
  local(j.x,j.y,sin(t*3+k)*.05);
  if(j.away>b)c.globalAlpha=.42;
  light(0,8,75,'#e7084f63');
  j.tips.forEach((p,i)=>{
    if(p.dead>b)return;
    const x=p.x-j.x,y=p.y-j.y,dx=(i-1.5)*15;
    c.beginPath();c.moveTo(dx,4);c.bezierCurveTo(dx-34*sin(t*4+i),48,x+22*cos(t*4),y-34,x,y);
    paint(null,'#590f30',5.2);paint(null,'#ff647b',2.5);
    local(x,y);path('M0 -10L6 0L0 10L-6 0Z','#ff1d49','#ffd4bc',1.3);light(0,0,14,'#ff173799');end();
  });
  local(0,0,0,1+sin(t*5)*.09,1-sin(t*5)*.11);
  path('M-36 7C-35 -47 34 -49 36 7Q28 18 16 9Q9 20 0 10Q-10 20 -18 9Q-29 19 -36 7Z',linear(0,-34,0,17,'#ffb99b','#ef2c57','#910e45','#ff6971'),'#500e29',2.4);
  path('M-36 6Q0 -5 36 6M-18 8Q-20 -18 0 -33Q22 -23 16 9M0 -32V10',null,'#ffad99',1.45);
  star(0,-13,11);end();end();
}
function blade(m,h){
  const left=h.i-m.b;if(left>2||left<-.44)return;
  const p=m.bladeTip(h),a=Math.atan2(p.y-h.y,p.x-h.x);
  local(h.x,h.y,h.a);
  const warning=clamp((2-left)*.5);
  light(0,0,60,'#ff133e60');
  path('M-90 -16Q-45 24 -3 -3T26 -12Q-2 34 -40 23Z','#12433c','#477d68',1.4);
  path('M-54 10L-40 4L-33 16L-20 11L-16 16L0 0',null,ruby,3);
  c.setLineDash([6,6]);path('M0 0H'+h.len,null,'#ff8092',1.7);c.setLineDash([]);
  for(const s of [-1,1])leaf(0,0,s*(1.3-warning*.68),52,20,red,'#ff887c');
  dot(0,0,7,ruby,cream,1.5);star(h.len,0,5+warning*6,'#ff6784');
  end();
  const len=Math.hypot(h.x-p.x,h.y-p.y);
  if(len>1)leaf(h.x,h.y,a,len,26,red,'#ffc4ac');
}
function whirl(m,h){
  const left=h.i-m.b;
  if(left>3||left<-.52)return;
  local(h.x,h.y,m.t*h.spin*3);
  const danger=clamp(1-left/3);
  light(0,0,134,'#172456ee');
  for(let i=0;i<7;i++){
    c.rotate(tau/7);
    path('M15 8Q13 -56 99 -70Q40 -51 37 -6Q29 12 15 8','#356bc07a','#76cfd2ba',1.2);
    path('M33 -4Q38 -55 112 -70',null,'#abebff99',1);
  }
  dot(0,0,34+danger*14,'#07102ee6',ruby,1.7);
  for(let i=0;i<6;i++){
    c.rotate(tau/6);path('M3 1L26 -9L38 1L21 4L12 13Z',linear(0,0,38,0,'#7b1544',ruby,'#ff8660'),'#31123b',1.8);
  }
  light(0,0,65,'#ff1839'+(Math.round(160*danger)+16).toString(16));end();
}
function effects(m){
  for(const e of m.effects){
    const u=(m.t-e.t)/e.life;
    c.save();c.globalAlpha=1-u*u;
    if(e.type==='arch'){
      local(e.x,e.y,e.a);
      for(const side of [-1,1])for(let k=-1;k<2;k++)leaf(0,side*(75+u*42),side*PI/2+k*.6,34*(1-u),13,gold);
      end();
    }else if(e.type==='pearl'){
      const x=e.x+(m.fish.x-e.x)*u,y=e.y+(m.fish.y-e.y)*u-68*sin(u*PI);
      light(x,y,25,'#ffb223ec');dot(x,y,6,cream,brass,2);star(x,y,12);
    }else{
      const x=e.x+e.vx*u*.65,y=e.y+e.vy*u*.65-25*u;
      if(e.type==='bubble')dot(x,y,2+u*3,null,'#d5fcfcb0',1.1);
      else{local(x,y,u*5);star(0,0,9*(1-u)+2,e.type==='ruby'?ruby:cream);end()}
    }
    end();
  }
  const u=(m.t-m.pulse)/.57;
  if(u<1){
    local(m.wave.x,m.wave.y);c.globalAlpha=1-u;
    for(let i=0;i<16;i++){
      c.rotate(tau/16);local(0,0,0,Math.max(.01,range*(1-(1-u)**2))/100);
      path('M68 0Q90 -22 100 0Q90 22 68 0','#fff2ae23','#ffe998',.84);
      end();
    }
    end();
  }
}
function mosaic(m){
  const finale=clamp((m.b-117)/2);
  const fold=m.b<129?0:clamp((m.b-129)/16);
  local(600,360,finale*(.14+(m.b-117)*.014));
  const beat=1-m.b%1,flash=clamp(1-(m.t-m.bloomAt)/.4);
  const r=254+beat**4*5+flash*17*sin((m.t-m.bloomAt)*24);
  c.globalAlpha=.25+.43*finale;
  for(let i=0;i<12;i++){
    c.rotate(PI/6);
    const s=fold&&i%6<Math.floor((m.b-129)/4)+1?1-.5*clamp((m.b-129-4*(i%6))*2):1;
    if(finale)leaf(0,0,0,r*s,64,['#34665555','#ffd9794d','#3ca1b036'],'#f5d27977');
  }
  c.globalAlpha=.64;
  dot(0,0,r+13,null,'#e0ac4e55',1);dot(0,0,r+29,null,'#efbb6544',1);
  for(let i=0;i<m.gates.length;i++){
    const a=tau*i/m.gates.length-PI/2;
    local(cos(a)*(r+21),sin(a)*(r+21),a+PI/2);
    const lit=m.mosaic.includes(i);
    path('M-14 0L0 -6L14 0L0 6Z',lit?'#ffc551':'#112f38',lit?cream:'#bc8b47',.85);
    if(lit)light(0,0,18,'#ffc25765');
    end();
  }
  end();
}
function atmosphere(m,dt){
  const t=m.t,drop=m.drop.t,pre=m.drop.preBuildStart;
  const burst=t<drop?0:Math.exp(-(t-drop)*.47);
  const deep=clamp((m.b-71)/2),intro=t<drop?clamp((t-pre)/(drop-pre)):0;
  const glow=clamp(1-(t-m.bloomAt)/2);
  c.fillStyle='rgba(1,14,26,'+(.38+.28*intro+.12*deep-.13*burst)+')';c.fillRect(-1600,-1200,4400,3120);
  c.save();c.globalCompositeOperation='screen';
  if(deep)light(600,754,510,'#2451c769');
  if(burst||glow)light(670,0,750,'#ffb53b'+(16+Math.round(120*Math.max(glow,burst))).toString(16));
  if(m.blooming)light(m.fish.x,m.fish.y,225,'#ffaf2f52');
  for(let i=0;i<8;i++){
    const x=105+i*175+sin(t*.45+i*2)*57,w=15+(i%3)*40;
    c.globalAlpha=.065+dt.rms*.05+burst*.35+glow*.19+(m.tier===2?.065:0);
    const shade=linear(x,0,x-330,650,m.tier===2||glow?'#ffdd85':'#9ff4e3','#87dbcb00');
    c.beginPath();c.moveTo(x,0);c.lineTo(x+w,0);c.lineTo(x-300+w,720);c.lineTo(x-450,720);paint(shade);
  }
  end();
  for(const side of [-1,1]){
    local(side===1?0:1200,720,0,side,1);
    for(let i=0;i<6;i++){
      const h=150+i*67,r=sin(i*3+t*.57)*26+intro*42;
      const x=(5-i)*23;
      c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x-75,-h*.33,x+94+r,-h*.6,x+r,-h);
      c.bezierCurveTo(x+38+r,-h*.6,x-118,-h*.33,x-18,0);
      paint(linear(0,0,0,-h,'#031d21','#095044be','#117b6b40'),'#b0964e6b',1);
    }
    end();
  }
}
function insignia(m,w,h){
  const u=clamp(Math.min(w/940,h/620),.74,1.65),y=h-42*u-(w<500?58:0);
  local(77*u,y,0,u);
  for(let i=0;i<5;i++){
    const a=-PI/2+(i-2)*.56;
    const alive=m.sdk.health>(i*20);
    if(alive)light(cos(a)*25,sin(a)*25,26,'#ffb43e4a');
    leaf(0,0,a,43-Math.abs(i-2)*4,17,alive?gold:['#201e24','#4e3c38','#10212a'],alive?cream:'#8a6050');
  }
  dot(0,0,5,brass,cream);end();
  local(w-76*u,y-14*u,0,u);
  for(let i=0;i<4;i++){
    const lit=i<(m.blooming?m.bloomEnd-m.b:m.scales);
    local(i*20-30,0,0,1,1.45);
    path('M0 -10L9 0L0 10L-9 0Z',lit?'#ffb639':'#07212a',brass,1.2);
    if(lit){light(0,0,19,'#ffb900bc');star(0,0,9)}
    end();
  }
  end();
  const width=.8*w,x=w*.1,base=h-9;
  const progress=clamp(m.t/m.sdk.duration);
  local(x,base);
  path('M0 0H'+width,null,'#b1996677',1);
  path('M0 0H'+width*progress,null,'#efc06b',2);
  for(const p of [0,.22,.48,.78,1])star(width*p,0,5,p<=progress?cream:'#aa9261');
  star(width*progress,0,8);end();
  // The four downbeat lanterns stay visible when all lettering is hidden.
  const beat=Math.max(0,m.b-1),lit=Math.floor(beat)%4;
  local(w/2,base);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*17*u;
    dot(x,0,3*u,'#0a282a',brass,1);
    if(i===lit){light(x,0,16*u,'#ffc33ca1');star(x,0,(8-4*(beat%1))*u)}
  }
  end();
}
export class Glass {
  constructor(canvas){
    this.canvas=canvas;c=canvas.getContext('2d');
    this.resize();window.addEventListener('resize',()=>this.resize());
  }
  resize(){
    this.w=innerWidth;this.h=innerHeight;
    this.ratio=Math.min(2,devicePixelRatio||1);
    this.canvas.width=this.w*this.ratio;this.canvas.height=this.h*this.ratio;
    this.portrait=this.w<this.h*.86;
    const w=this.portrait?this.h:this.w,h=this.portrait?this.w:this.h;
    this.sx=Math.min(w/1200,h/610);this.sy=Math.min(h/720,w/970);
    this.sx=Math.max(this.sx,this.sy*.76);this.sy=Math.max(this.sy,this.sx*.76);
  }
  coords(x,y){
    const u=x-this.w/2,v=y-this.h/2;
    return {x:600+(this.portrait?v:u)/this.sx,y:360+(this.portrait?-u:v)/this.sy};
  }
  draw(m,menu,audio,now){
    const {w,h,ratio}=this;
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
    c.lineJoin='round';c.lineCap='round';
    if(menu){dust(w,h,now,true,[]);return}
    c.fillStyle='#061e27';c.fillRect(0,0,w,h);
    if(nave.naturalWidth){
      const W=Math.max(w,h*1.33),H=Math.max(h,w/2.1);
      c.drawImage(nave,(w-W)/2,(h-H)/2,W,H);
    }
    const damage=clamp(1-(m.t-m.hit)/.38);
    local(w/2+sin(m.t*99)*damage*5,h/2,this.portrait?PI/2:0,this.sx,this.sy);
    c.translate(-600,-360);
    atmosphere(m,audio);mosaic(m);
    const preview=m.t>=m.sections[2].start&&m.b<70;
    const whirls=m.drains.filter(v=>Math.abs(v.i-m.b)<4||preview&&v.i===73);
    if(preview){c.save();c.globalAlpha=.44;whirl({...m,b:70},m.drains[0]);end()}
    for(const v of whirls)whirl(m,v);
    dust(1200,720,m.t,false,whirls);
    wake(m);
    for(const h of m.blades)blade(m,h);
    if(m.b<=147.2)m.jellies.forEach((j,k)=>jelly(j,m.t,m.b,k));
    const g=m.gate;
    if(g&&m.b>=g.show)for(const p of g.options)arch(g,p,m);
    effects(m);koi(m);
    const p=m.input.pointer;
    if(p&&!m.sdk.autoPlay){dot(p.x,p.y,6,null,'#ffdf96',1);star(p.x,p.y,10)}
    end();
    const vignette=stops(c.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.hypot(w,h)*.53),['#00142100','#0213210a',damage?'#e2295b99':'#00121893']);
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
    c.fillStyle=linear(0,0,0,h*.17,'#011015c9','#01101500');c.fillRect(0,0,w,h*.17);
    insignia(m,w,h);
  }
}
