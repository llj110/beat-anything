// Pixel tools use a single integer grid. The static masonry and skyline are cached.
export const amber='#ffb347', gold='#f4d35e', ivory='#fff4cf', teal='#4ecdc4', red='#e63946', ink='#0f0d14';
export const {round, floor, sin, cos, PI, abs, min, max}=Math;
export const tau=PI*2;
let seed=1;
const roll=n=>floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n);
export let g;
export function use(c){g=c.getContext('2d');g.imageSmoothingEnabled=false}
export function box(x,y,w,h,c) {
  g.fillStyle=c; g.fillRect(round(x),round(y),round(w),round(h));
}
export function line(x,y,a,b,c,w=1) {
  const n=max(1,abs(a-x),abs(b-y));
  for(let i=0;i<=n;i++) box(x+(a-x)*i/n,y+(b-y)*i/n,w,w,c);
}
export function disc(x,y,r,c,ry=r){
  for(let j=-ry;j<=ry;j++){
    const dx=round(r*Math.sqrt(1-(j/ry)**2));
    box(x-dx,y+j,dx*2+1,1,c);
  }
}
export function glow(x,y,r,c,strength=1) {
  const gradient=g.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,c); gradient.addColorStop(1,c.slice(0,7)+'00');
  g.save(); g.globalCompositeOperation='lighter'; g.globalAlpha=strength;
  box(x-r,y-r,2*r,2*r,gradient); g.restore();
}
export function jewel(x,y,r,c){
  for(let j=-r;j<=r;j++) box(x-r+abs(j),y+j,2*(r-abs(j))+1,1,c);
}
export function star(x,y,c,r=2){
  box(x-r,y,2*r+1,1,c); box(x,y-r,1,2*r+1,c);
}
export function stamp(rows,palette,x,y,mirror=false,flash=false){
  const w=rows[0].length;
  for(let j=0;j<rows.length;j++) for(let i=0;i<rows[j].length;i++){
    const c=palette[rows[j][i]];
    if(c) box(x+(mirror?w-1-i:i),y+j,1,1,flash?'#fff':c);
  }
}

function gear(x,y,r,n,a,c,light){
  const spoke=(angle,start,end,w,color)=>{
    const u=cos(angle),v=sin(angle);
    line(x+u*start-w/2,y+v*start-w/2,x+u*end-w/2,y+v*end-w/2,color,w);
  };
  for(let j=0;j<n;j++) spoke(a+j*tau/n,r*.8,r,r*.16,c);
  for(let j=0;j<6;j++) spoke(a+j*tau/6,0,r*.85,r*.11,c);
  for(let j=0;j<r*7;j++) {
    const angle=j*tau/(r*7);
    spoke(angle,r*.73,r*.89,1,c);
    if(light) spoke(angle,r*.89,r*.9,1,light);
  }
  disc(x,y,round(r*.26),c);disc(x,y,round(r*.13),ink);
}

function tower(x,y,w,base,c,side,light) {
  box(x-w,y,w*2,base-y,c); box(x,y,w,base-y,side);
  const h=roll(w*2)+w*2;
  for(let j=0;j<h;j++){
    const dx=floor(w*(j/h)**1.45);
    box(x-dx,y-h+j,dx+1,1,c); box(x,y-h+j,dx+1,1,side);
  }
  box(x,y-h-6,1,9,c); box(x-1,y-h-2,3,1,c);
  for(let a of [-1,1]){
    box(x+a*(w-1),y-4,1,7,c);
    box(x+a*(w-1)-1,y-1,3,2,c);
  }
  for(let j=y;j<base;j+=w*2+4){
    box(x-w-1,j,2*w+2,2,c);
    for(let i=-w+2;i<w-1;i+=3) {
      if(roll(5)>1) box(x+i,j+4,1,roll(4)+2,roll(4)?light:amber);
    }
  }
}

function skyline(w,h,mid) {
  // A deep arcade beyond the floor, built in three bands of atmospheric perspective.
  const sky=g.createLinearGradient(0,mid-130,0,mid+87);
  ['#100e1e','#282040','#513760','#a65968','#ec8450'].forEach((c,i)=>sky.addColorStop(i/4,c));
  box(0,0,w,h,sky);
  for(let k=0;k<w*2;k++){
    const x=roll(w),y=roll(h);
    box(x,y,1,1,'#d9b6ff44');
    if(!roll(35)) star(x,y,'#ffdaafaa',1);
  }
  for(let k=0;k<w/3;k++){
    const x=roll(w),y=mid+roll(101)-41;
    for(let j=0;j<5;j++) box(x+roll(25)-12,y+roll(6),roll(49)+2,1+roll(2),'#ee9d9820');
  }
  for(let layer=0;layer<3;layer++){
    const [c,side,light]=[['#694363','#784860','#f9a673'],['#35294d','#473050','#a45c51'],['#1a172c','#231c36','#965044']][layer];
    for(let x=-3;x<w;){
      const r=3+roll(6)+layer;
      const y=mid+30+layer*19-roll(57);
      tower(x,y,r,h,c,side,light);
      x+=r*2+roll(8);
    }
    for(let i=0;i<8;i++) box(0,mid+26+layer*20+i*4,w,4,'#f17c50'+(i*4+16).toString(16));
  }
}

function chain(x,y,x2,y2,sag,bright=false){
  const n=round(Math.hypot(x-x2,y-y2)/5);
  for(let i=0;i<=n;i++){
    const t=i/n,px=x+(x2-x)*t,py=y+t*(y2-y)+sin(t*PI)*sag;
    const c=bright?'#191220':'#100e1a',edge=bright?'#945037':'#48314a';
    const w=i%2?1:2;
    box(px-w,py-3,2*w+1,7,c);box(px-w+1,py-4,2*w-1,9,c);
    box(px+w,py-2,1,4,edge);box(px,py-2,1,5,i%2?c:'#453447');
  }
}

function brick(x,y,w,h,c,edge,lit){
  box(x,y,w,h,'#110e19');box(x+1,y+1,w-2,h-2,c);
  box(x+2,y,w-4,1,edge);box(x+w-2,y+1,1,h-3,lit);
  box(x+1,y+h-2,w-3,1,'#19132488');
  for(let i=0;i<w*h/32;i++) box(x+1+roll(w-4),y+1+roll(h-2),roll(3)+1,1,roll(2)?'#110d1d44':'#ffc29010');
}
function pillar(x,y,h) {
  for(let k=0;k<h;k+=10){
    brick(x-14,y+k,28,10,['#2c2137','#241d30','#30233b'][roll(3)],'#4b3548','#734352');
    box(x-12,y+k+1,4,8,'#171324'); box(x-6,y+k+1,1,8,'#3c2c42');
    box(x+7,y+k+1,3,8,'#513144');box(x+11,y+k+2,2,6,'#8e4b43');
  }
  for(let j of [y,y+26,y+h-26,y+h-8]) {
    brick(x-17,j,34,7,'#342638','#684050','#a05a46');
    brick(x-19,j+6,38,4,'#503040','#90604d','#eda557');
    box(x-16,j+10,32,2,'#100e1a');
  }
}
function halfArch(cx,y,r,w) {
  for(let i=0;i<r;i++) {
    const rise=round(Math.sqrt(r*r-i*i));
    const x=cx-i, start=y-rise;
    box(x,0,1,start,'#100e19');
    for(let [offset,c] of [[0,'#63364b'],[2,'#271d33'],[7,'#13101f'],[9,'#463047'],[10,'#201829'],[21,'#100e1a']]) {
      const top=y-round(Math.sqrt((r+offset)**2-i*i));
      box(x,0,1,top,c);
    }
  }
  for(let a=0;a<PI/2;a+=.115)line(cx-r*sin(a),y-r*cos(a),cx-(r+23)*sin(a),y-(r+23)*cos(a),'#100d19',2);
  box(0,0,cx-r+1,w,'#100e19');
}

function stairs(cx,y,w,h) {
  const shades=['#3e2b40','#332339','#241b2d','#191423','#130f1b'];
  for(let i=0;i<5;i++){
    const ww=34+i*12,yy=y+i*5;
    box(cx-ww-2,yy+1,ww*2+4,7,ink);
    for(let k=-ww;k<ww;k+=12) brick(cx+k,yy,min(12,ww-k),6,shades[i],i<2?'#c07a59':'#674050','#654050');
  }
  box(0,y+24,w,h,'#100d17');
  for(let j=0;j<9;j++) {
    for(let x=-roll(36);x<w;x+=36) brick(x,y+24+8*j,36,8,'#1c1525','#352238','#302033');
  }
}

export function architecture(w,h,title){
  const old=g, layer=document.createElement('canvas');
  layer.width=w;layer.height=h; use(layer); seed=515;
  const cx=floor(w/2), cy=floor(h/2);
  const r=title?min(round(w*.36),189):117;
  const torch=title?r+4:134;
  skyline(w,h,cy);
  for(let side of [1,-1]){
    g.save();
    if(side<0){g.translate(cx*2+1,0);g.scale(-1,1)}
    const x=cx-r;
    tower(x+29,cy+13,10,h,'#1b162b','#31203b','#df8553');
    chain(x-3,cy-32,cx-18,cy-130,29);
    chain(x+19,cy-140,x+19,cy-58,0);
    gear(x+19,cy-48,11,11,0,'#181326','#533449');
    halfArch(cx,cy+18,r,h);
    for(let i=-1;i<floor(h/10)+1;i++){
      for(let k=x-12-(i%2)*11;k>-28;k-=22)brick(k,i*10,22,10,'#1d1727','#2a2034','#37283f');
    }
    if(cy>166) {
      chain(cx-55,-4,cx-55,cy-142,0,true);
      gear(cx-55,cy-139,14,12,.45,'#171220','#74413b');
      chain(cx-89,-4,cx-89,cy-115,0);
      gear(cx-89,cy-112,21,16,.25,'#181324','#60384b');
    }
    if(!title) {
      gear(x-53,cy+15,44,20,.1,'#100e1a','#553044');
      gear(x-85,cy-52,27,14,.2,'#14101f','#44283b');
      chain(x-58,-5,x-58,h,0);
    }
    pillar(x-11,cy-94,180);
    if(title){
      chain(x-55,cy-49,x+82,cy-156,38,true);
      chain(x-2,cy-88,x-2,cy-18,0,true);
      for(let j=0;j<6;j++){
        const xx=x+15+j*13;
        box(xx,cy+50-j,15,h,'#171322');
        brick(xx,cy+45-j,15,6,'#3c2738','#975045','#674050');
        brick(xx,cy+51-j,15,9,'#291d30','#402739','#382034');
      }
      box(0,cy+58,cx+1,h,'#110f1a');
      for(let k=0;k<8;k++) {
        const xx=x+roll(49), yy=cy+54+roll(13);
        brick(xx,yy,10+roll(7),6+roll(5),'#231a2b','#553046','#3b2839');
      }
      gear(x-22,cy+63,37,17,0,'#0f0c18','#603849');
      gear(x+21,cy+82,25,14,.12,'#110e19','#483045');
    }
    g.restore();
  }
  if(title){
    stairs(cx,cy+56,w,h);
    // Clock housing, concentric brass bezels and recessed enamel dial.
    const y=cy-55;
    glow(cx,y,94,'#ff7125',.31);
    for(let side of [-1,1]){
      gear(cx+side*54,y+2,21,15,.04,'#402235','#a5603b');
      gear(cx+side*39,y-18,13,12,.15,'#211728','#b96939');
    }
    gear(cx,y,48,32,.01,'#502835','#e48e41');
    for(const [rr,c] of [[47,'#211420'],[46,'#ed9c47'],[45,'#87422a'],[43,'#431e22'],[42,'#ffcc63'],[41,'#a35129'],[40,'#281624'],[33,'#693228'],[32,'#b8672f'],[31,'#241423']])disc(cx,y,rr,c);
    for(let i=0;i<60;i++){
      const a=i*tau/60,s=sin(a),u=cos(a);
      line(cx+s*39,y-u*39,cx+s*(i%5?38:34),y-u*(i%5?38:34),i%5?'#ad6030':'#ffcb63',i%5?1:2);
      if(i%5===0) jewel(cx+s*44,y-u*44,1,'#ffe392');
    }
    for(let i=-1;i<=1;i++)box(cx+i*3,y-39,1,6,ivory);
    for(let side of [-1,1]){
      line(cx,y,cx+side*22,y-22,'#9b4828',3);
      line(cx,y,cx+side*22,y-22,'#ffcf63',1);
      jewel(cx+side*18,y-18,3,gold);
      jewel(cx+side*18,y-18,1,'#713621');
    }
    jewel(cx,cy-105,6,'#3d1d28'); jewel(cx,cy-105,4,amber);jewel(cx,cy-105,2,'#fff3aa');
    for(let j=0;j<3;j++)box(cx-1,y-30+j*6,2,4,'#945127');
  } else {
    box(cx-119,cy-97,239,194,'#100c17');
    box(cx-118,cy+96,237,h,'#0f0d18');
    for (let row=0;row<(cy-96)/10;row++) {
      const v=cy+96+row*10;
      for (let k=-5;k<5;k++) brick(cx+k*24+row%2*9,v,24,10,'#1a1422','#2e2333','#231a2d');
    }
    box(cx-93,cy+97,187,23,'#0f0c18aa');
    for(let i=-1;i<=1;i+=2) {
      for(let j=0;j<11;j++) brick(cx-120+j*22,cy+i*93-4,22,9,'#342438','#644152','#674151');
      box(cx-114,cy+i*89,229,1,'#ac6943');
      for(let j=0;j<9;j++)brick(cx+i*117-4,cy-90+j*20,9,20,'#492f40','#81484a','#684356');
      box(cx+i*114,cy-90,1,181,'#ad6c41');
      for(let k of [-1,1]) {
        jewel(cx+i*116,cy+k*92,6,ink);jewel(cx+i*116,cy+k*92,4,'#c47a36');
        jewel(cx+i*116,cy+k*92,2,'#683443');
      }
    }
  }
  const shade=g.createRadialGradient(cx,cy,75,cx,cy,max(157,w*.58));
  shade.addColorStop(0,'#08071100');shade.addColorStop(1,'#08060ee6');box(0,0,w,h,shade);
  g=old;
  return {layer,torch};
}

export function flame(x,y,time,s,lean=0) {
  const t=floor(time*13);
  const f=sin(t*.7+x),r=s*(30+f*2);
  glow(x,y-7*s,r,'#ff5615',.4);glow(x,y-6*s,r*.52,'#ff6c0a',.45);
  for(let k=0;k<3;k++){
    const height=round(s*(13-k*3+f*1.5));
    for(let j=0;j<height;j++){
      const u=j/height;
      const drift=sin(j*.62/s+t*.75+x)*s*u*2+lean*j*.3;
      const w=max(0,round(s*(4.3-k*1.1)*(1-u)**.65*(.83+.21*sin(t+j*.5))));
      box(x+drift-w,y-j,2*w+1,1,['#ec4913','#ffab1a','#fff198'][k]);
    }
  }
  for(let j=1;j<7;j++){
    const z=(t+j*4)%23;
    box(x+s*(sin(j*15+z*.16)*5+lean*z*.15),y-z*s,1,j%2+1,j%2?amber:'#ffec80');
  }
  for(let k=0;k<5;k++)box(x-3*s+k*s*.6,y+k*s,6*s-k*s*1.2,s+1,['#170d1c','#793825','#b86e38','#482135',ink][k]);
  box(x-s,y+4*s,2*s,4*s,'#201321');box(x-s,y+s*4,1,3*s,'#97502b');
  jewel(x,y+8*s,round(1.4*s),'#b66933');
}

export function embers(w,h,t,energy) {
  for(let j=1;j<w*.22;j++){
    const x=(j*113.73+sin(j+t)*5)%w,y=h-((j*37.13+t*(5+j%13))%h);
    const bright=sin(j*16+t*1.8);
    if(bright<-.34)continue;
    g.globalAlpha=(bright+.35)*.54;
    box(x,y,1,j%2+1,j%3?amber:'#ff7334');
    if(j%7===1 && bright>.8) glow(x,y,3+energy*2,'#ff6713',.21);
  }
  g.globalAlpha=1;
}

// Hand-cut title lettering. Each lit pixel has a top bevel and a copper underside.
const letters={
 C:['0011111','0110011','1100001','1100000','1100000','1100000','1100001','0110011','0011110'],
 L:['1111000','0110000','0110000','0110000','0110000','0110000','0110001','0110011','1111111'],
 O:['0011100','0110110','1100011','1100011','1100011','1100011','1100011','0110110','0011100'],
 K:['1110111','1100110','1101100','1111000','1111000','1101100','1100110','1100110','1110111'],
 W:['111000111','110000011','110000011','110010011','110111011','110111011','011101110','011101110','001000100'],
 R:['1111100','0110110','0110011','0110011','0111110','0111100','0110110','0110110','1110011'],
 Y:['1110111','1100011','0110110','0110110','0011100','0011100','0001000','0001000','0011100'],
 P:['1111100','0110110','0110011','0110011','0110110','0111100','0110000','0110000','1111000'],
 T:['1111111','1101011','1001001','0001000','0001000','0001000','0001000','0001000','0011100']
};
function carve(cx,y,text,s,gap) {
  const rows=Array.from({length:9},(_,i)=>[...text].map(ch=>letters[ch][i]).join('0'.repeat(gap)));
  const x0=cx-floor(rows[0].length*s/2);
  const height=s*9;
  const filled=(x,y)=>rows[floor(y/s)]?.[floor(x/s)]==='1';
  const gradient=['#fff9ce','#ffedab','#ffe18c','#ffdb75','#ffcf60','#ffbd4f','#f3a039','#ec8a2f','#e37b2b'];
  for(let pass=0;pass<3;pass++) for(let j=0;j<height;j++) for(let i=0;i<rows[0].length*s;i++) {
    if(!filled(i,j))continue;
    let x=x0+i,y0=y+j;
    if(pass===0)box(x-2,y0-2,5,10,'#110c17');
    if(pass===1)box(x,y0+1,1,3,'#79321c');
    if(pass===2) {
      let c=gradient[floor(j/s)];
      if(!filled(i+1,j)||!filled(i,j+1))c='#bf581d';
      if(!filled(i-1,j))c='#ffdd77';
      if(!filled(i,j-1))c='#fffbd5';
      if((i*17+j*23)%137===0 && j>5)c='#ca6c29';
      box(x,y0,1,1,c);
    }
  }
}
export function titleArt(){
  const old=g,layer=document.createElement('canvas');
  layer.width=256; layer.height=90;use(layer);
  const x=128;
  carve(x,4,'CLOCKWORK',3,1);
  carve(x,37,'CRYPT',4,2);
  for(let side of [1,-1]){
    for(let k=0;k<3;k++) {
      const u=x+side*(89+k*6);
      line(u,50,u+side*(28-k*10),50,'#9f5026');
      line(u,50+k*4,u+side*(23-k*9),50+k*4,'#f7b141');
    }
    jewel(x+side*90,54,5,'#442026');jewel(x+side*90,54,3,amber);jewel(x+side*90,54,1,ivory);
    jewel(x+side*118,50,2,gold);
    line(x+side*66,86,x+side*88,86,'#b16c39');
    jewel(x+side*64,86,2,gold); jewel(x+side*90,86,1,amber);
  }
  g=old;return layer;
}

// Moving bronze inlay over the two recessed wall gears. The leading tooth
// carries a hot highlight, leaving a dimmer amber edge on the rest.
export function machinery(cx,cy,beat,phase,pulse,finale) {
  const turns=beat-32+phase, lead=turns*2.5;
  for(const side of [-1,1]){
    g.save();
    g.translate(cx+side*170,cy+15);g.scale(-side,1);
    glow(0,0,60,finale?'#fd4212':'#ff8817',.16+.09*pulse);
    const angle=.1+turns*tau/160;
    disc(0,0,39,'#542636');disc(0,0,38,'#241425');
    for(let j=0;j<20;j++){
      const a=angle+j*tau/20, u=cos(a),v=sin(a);
      const tail=(lead-j+20)%20;
      const lit=turns*20>=j, hot=lit && tail<3;
      const edge=hot?'#ffdc76':lit?'#bd6631':'#502739';
      const spoke=(r,R,w,c)=>line(u*r-w/2,v*r-w/2,u*R-w/2,v*R-w/2,c,w);
      spoke(36,44,7,'#1b101e');spoke(37,43,5,lit?'#7d3c27':'#39202b');
      spoke(40,43,4,edge);
      if(hot){glow(u*43,v*43,13,'#ff870d',.58);spoke(42,44,2,ivory)}
      if(!(j%4)){
        spoke(6,32,6,'#673331');spoke(8,32,3,'#301827');
        spoke(14,29,1,edge);
      }
      for(let n=0;n<13;n++){
        const b=a+n*tau/260;
        box(cos(b)*37,sin(b)*37,1,1,edge);
        box(cos(b)*32,sin(b)*32,1,1,lit?'#985031':'#512836');
      }
      if(j%2===0)jewel(u*34,v*34,1,edge);
    }
    disc(0,0,12,'#9c4c2e');disc(0,0,11,'#301828');disc(0,0,7,'#a9542e');
    disc(0,0,6,ink);jewel(0,0,4,amber);jewel(0,0,2,'#7b2b24');
    glow(0,0,19,'#f96a15',.3+pulse*.3);
    g.restore();
  }
  g.save();g.translate(cx,cy);
  for(let side of [-1,1]){
    for(let axis=0;axis<2;axis++){
      const count=axis?8:10;
      for(let n=-count;n<=count;n++){
        const x=axis?side*117:n*10,y=axis?n*10:side*93;
        const bright=(n+count+beat)%4===0;
        const color=bright?'#ffde70':'#ed9847';
        g.globalAlpha=.46+.36*pulse+(bright?.16:0);
        if(n%2){
          jewel(x,y,2,color);jewel(x,y,1,'#4d2430');
        }else{
          box(x,y-2,1,5,color);box(x-2,y-1,5,1,color);
          box(x-2,y-2,1,1,color);box(x+2,y-2,1,1,color);
        }
        if(bright)glow(x,y,7,'#ff881c',.3);
      }
    }
    for(const k of [-1,1]){
      g.globalAlpha=1;
      glow(side*116,k*92,14,'#ff7a19',.58);
      jewel(side*116,k*92,4,amber);jewel(side*116,k*92,3,'#7c3728');
      jewel(side*116,k*92,1,ivory);
    }
  }
  g.restore();
}
