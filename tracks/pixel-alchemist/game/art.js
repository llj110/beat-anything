// Pixel workshop. All coordinates are in source pixels, including the light masks.
const ink='#100d19', cream='#fff3be', gold='#ffbd53', teal='#63efdb', red='#ff4754';
const round=Math.round, sin=Math.sin, cos=Math.cos, clamp=n=>Math.max(0,Math.min(1,n));
const tone=['#ff524d','#5aa9ff','#67df73','#ffcf48'];
let c, W, H, T, seed,compact;
function rand(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296 }
function rect(x,y,w,h,color){
  c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
}
function oval(x,y,w,h,col){
  for(let i=-h;i<=h;i++){
    const r=round(w*Math.sqrt(1-(i/(h+.3))**2));
    rect(x-r,y+i,r*2+1,1,col);
  }
}
function line(x,y,X,Y,col,s=1){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
  for(let i=0;i<=n;i++)rect(x+(X-x)*i/n,y+(Y-y)*i/n,s,s,col);
}
function glow(x,y,r,color,alpha){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color+'00');
  c.save();c.globalAlpha=alpha;c.globalCompositeOperation='lighter';rect(x-r,y-r,r*2,r*2,g);c.restore();
}
function star(x,y,r,col=cream){
  rect(x-r,y,2*r+1,1,col);rect(x,y-r,1,2*r+1,col);
  if(r>2)rect(x-1,y-1,3,3,col);
}
function diamond(x,y,r,col){
  for(let i=-r;i<=r;i++)rect(x-r+Math.abs(i),y+i,2*(r-Math.abs(i))+1,1,col);
}
function sprite(rows,pal,x,y,s=1,flip=false){
  const w=rows[0].length;
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(pal[row[i]])rect(x+(flip?w-1-i:i)*s,y+j*s,s,s,pal[row[i]]);
  });
}
const letters={
 B:['1111110','1100011','1100011','1111110','1100011','1100011','1111110'],
 I:['1111','0110','0110','0110','0110','0110','1111'],
 T:['111111','111111','001100','001100','001100','001100','001100'],
 Q:['0111110','1100011','1100011','1100011','1101011','1100110','0111111','0000011'],
 U:['1100011','1100011','1100011','1100011','1100011','1100011','0111110'],
 E:['111111','110000','110000','111110','110000','110000','111111'],
 S:['0111111','1100000','1100000','0111110','0000011','0000011','1111110'],
};
export function logo(canvas){
  c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
  const grid=[];
  let x=0;
  for(const l of 'BIT QUEST'){
    if(l===' '){x+=10;continue}
    const glyph=letters[l];
    glyph.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')grid.push([x+i*4,j*5])}));
    x+=glyph[0].length*4+5;
  }
  const left=round((298-x+5)/2);
  function stamp(pad,dy,col){
    for(const [u,v] of grid)rect(left+u-pad,11+v-pad+dy,4+2*pad,5+2*pad,col);
  }
  stamp(4,6,ink);stamp(4,2,ink);stamp(3,3,'#8a4729');stamp(2,2,'#361a21');
  stamp(1,5,'#662523');stamp(1,3,'#ab4722');stamp(1,1,'#ff932d');stamp(0,0,'#ffcc5d');
  const mask=new Set(grid.map(([a,b])=>a+','+b));
  for(const [u,v] of grid){
    const X=left+u,Y=11+v;
    rect(X,Y,4,5,['#fff6c5','#ffeda2','#ffe392','#ffd566','#ffbf4a','#ffb542','#ff9b32','#ff982b'][v/5]);
    if(!mask.has(u+','+(v-5)))rect(X,Y,4,1,'#fffce4');
    if(!mask.has((u-4)+','+v))rect(X,Y,1,4,'#fff1aa');
    if(!mask.has((u+4)+','+v))rect(X+3,Y,1,5,'#e17a28');
    if(!mask.has(u+','+(v+5)))rect(X,Y+4,4,1,'#de6228');
  }
  for(const [u,v] of [[left+3,11],[left+73,12],[left+177,39],[298-left-11,10]]){
    glow(u,v,9,gold,.36);star(u,v,4,'#fffdeb');
  }
}
const knight=[
'.........kkkkkkkk.............',
'.......kkrrrrrrrrkk...........',
'.....kkrrooorrddrrrk..........',
'....krroorrrrddkkdrk..........',
'...kroorrdddkkyyykdk..........',
'..krrddkkk..kywwyykk..........',
'..krdk....kkkygggykkk.........',
'.krdk...kkbbbggggttttkk.......',
'.kdk...kbbhhhwwwwhhtttbk......',
'kkk...kbbhhwwhhhhhhhtttbk.....',
'......kbhwwhhhttttttttttbk....',
'.....kbbhwhhhtttttttttttbk....',
'.....kbthhhttttbbbbbbbbbbbk...',
'.....kbbttbbbkkkggyyyyyyggk...',
'.....kbgggggyyywwwyyyyyyyyyk..',
'.....kyywwyyyygggggggggggggk..',
'.....kgggggbbkkkkkkkkkkkkkk...',
'....kbbtttbkkvvvvvvvvvvvvvk...',
'....kbhhttbkqvvvwwvvvwwvvvk...',
'....kbhtttbkqvvvwyvvvwyvvvk...',
'....kbbtttbkqvvvywvvvywvvvk...',
'.....kbttbbkkqvvvvvvvvvvvkk...',
'...kkkkbbbttbkkkkkkkkkkkkk....',
'..krroorkkbbbbtttttttttbk.....',
'.krrdddkrrooorrrrddddddkk.....',
'krrdk.kddrrrooooooorrrrdk.....',
'kdk..kbbkkddddrrrrrdddkkk.....',
'kk..kbhhtbkkbgggyggbbkbttk....',
'...kbhwhttbkhbbyyybhtkbhtbk...',
'...kbhttttbkttbgygbttkbbtbk...',
'...kbbttgbbkbbttttbbbkggggk...',
'....kyyyygkkggyyyyyggktttbk...',
'....kgggggkkgdgywygdgkbttbk...',
'.....kbbbkbbbgggggggbbkkk.....',
'.....kkkkbttbbkkkbbttbk.......',
'.......kbhhttbk.kbthttbk......',
'......kgggggggk.kgggggggk.....',
'......kbbbbbbbk.kbbbbbbbk.....',
'......kkkkkkkkk.kkkkkkkkk.....'];
const enamel={k:ink,q:'#302238',v:'#16111e',b:'#145064',t:'#219b9e',h:'#57e1d1',w:'#fff8cd',g:'#a35a2d',y:'#ffc957',r:'#dd3640',o:'#ff7447',d:'#841f36'};
const mini=[
'..kkrrrrkk.......','..krroodrrk......','.krddkkyykkk.....','.kk.kbhwwhhtk....','...kbhwhtthttk...','..kbhhhttttttbk..','..kbttbbggggggk..','..kgyyywwyyyyyk..','..kbttbkkkkkkk...','..kbhtkvvwwvwk...','..kbttkvvywvwk...','...kbbbkqvvvkk...','.krrkoorkkkkk....','krrdkdrrooorrk...','kk.kbhtkygyktbk..','..kbyygktttkygk..','...kbbkggyygbk...','....kttkkkttk....','...kgggk.kgggk...','...kkkkk.kkkkk...'];
// Scale complete sprites, never their individual pixels. This keeps the
// silhouette opaque through the crouch and landing stretch.
const poses=new Map();
function hero(x,y,big,flip=false,flash=false,squash=0){
  const key=[big,flip,flash].join(',');
  if(!poses.has(key)){
    const body=big?knight:mini;
    const bitmap=document.createElement('canvas'),previous=c;
    bitmap.width=body[0].length;bitmap.height=body.length;
    c=bitmap.getContext('2d');c.imageSmoothingEnabled=false;
    const pal=flash?Object.fromEntries(Object.keys(enamel).map(k=>[k,'#fffbe6'])):enamel;
    sprite(body,pal,0,0,1,flip);
    c=previous;poses.set(key,bitmap);
  }
  const bmp=poses.get(key),s=big?2:1.4;
  const w=round(bmp.width*s*(1+squash*.5)),h=round(bmp.height*s*(1-squash));
  c.drawImage(bmp,round(x-w/2),round(y-h),w,h);
}
const marks=[
 ['.....y...','....yr...','...yrr.y.','.r.yrryr.','.rrrrrrr.','rrryyrrrr','rryyywrrr','.rywwyrr.','..ryyyr..'],
 ['....w....','...wr....','...wr....','..wrrr...','.wrrrrr..','rwrrrrrr.','rwrrrrrr.','.rwwwrr..','..rrrr...'],
 ['.......rr','....rrrrr','..rrrrrwr','.rrrrrwr.','.rrrwwrr.','rrrwwrr..','rrwwrrr..','.wrrr....','w........'],
 ['....w....','...wyw...','...wyw...','..wyyyw..','wwyywyyww','..wyyyw..','...wyw...','...wyw...','....w....']
];
function mark(i,x,y,s=1,lit=true){
  const col=lit?tone[i]:'#80626a';
  sprite(marks[i],{w:lit?'#fff9d3':'#a78275',y:lit?'#ffac39':'#976963',r:col},x-4*s,y-4*s,s);
}
function bottle(x,y,col,s=1){
  sprite(['..kkk..','..yay..','..wpk..','.kwppk.','kwhhhpk','kwcccbk','khcccak','kacccbk','.kbbbk.'],
    {k:ink,y:'#c78644',a:'#734035',w:cream,p:'#968294',h:'#ffe4a3',c:col,b:'#423247'},x-3*s,y-9*s,s);
}
function fire(x,y,h,t){
  for(let i=0;i<5;i++){
    const a=(t*2+i*.37)%1;
    rect(x+sin(i*24+t)*h*.34,y-h*(a+.45),1,2,a<.7?gold:'#e25927');
  }
  for(let j=0;j<3;j++){
    const l=round(h*(1-j*.24)*(1+sin(t*10+j)*.09));
    for(let i=0;i<l;i++){
      const p=i/l, w=round((.8+sin(p*4)*.3-p*.64)*(3-j)*h*.12);
      const dx=sin(t*8+p*6)*p*h*.24;
      rect(x+dx-w,y-i,w*2+1,1,['#ef5027','#ffab22','#fffb92'][j]);
    }
  }
}
let copper;
function pot(x,y,s,fever,pulse){
  const previous=c;
  if(!copper){copper=document.createElement('canvas');copper.width=48;copper.height=54}
  c=copper.getContext('2d');c.imageSmoothingEnabled=false;
  c.clearRect(0,0,48,54);
  const liquid=fever?'#ffe34e':teal;
  c.save();c.translate(24,49);
  oval(0,0,21,3,'#130e1a');
  for(const d of [-1,1]){
    line(d*10,-6,d*13,-1,ink,4);rect(d*13-1,-2,5,2,'#98512e');
    oval(d*18,-17,5,5,ink);oval(d*18,-17,4,4,'#d37538');oval(d*18,-17,2,2,'#412033');
  }
  for(let i=-2;i<=2;i++)fire(i*3,-1,6+2*pulse,T+i+3);
  oval(0,-14,18,12,ink);oval(0,-14,17,11,'#682d2a');
  oval(-1,-15,16,10,'#a34527');oval(-3,-16,13,10,'#d66c32');
  oval(-6,-15,8,8,'#f79741');oval(-6,-16,5,6,'#ffbf56');
  rect(-12,-14,2,4,'#ffe192');rect(-10,-11,2,2,'#ffe192');
  rect(-16,-19,33,3,'#793128');rect(-15,-17,30,1,'#ffad48');
  oval(0,-21,20,5,ink);oval(0,-21,19,4,'#ad4929');oval(0,-22,19,4,'#ffb449');
  oval(0,-22,17,3,'#653031');oval(0,-21,16,2,fever?'#ffa31d':'#18978e');
  oval(-2,-22,13,2,liquid);rect(-13,-22,9,1,'#ffffc7');
  for(const d of [-1,1]){rect(d*12,-16,2,2,'#71302a');rect(d*12,-16,1,1,gold)}
  diamond(1,-11,5,'#803024');diamond(1,-11,4,gold);diamond(1,-11,3,'#572236');diamond(1,-11,2,liquid);rect(0,-12,1,1,cream);
  const tip=15+round(sin(T*3)*2);
  line(6,-23,tip,-37,ink,4);line(7,-23,tip+1,-37,'#c86b39',2);line(7,-24,tip+1,-37,'#ffd771');
  oval(tip+2,-37,2,2,gold);rect(tip+2,-37,1,1,ink);
  for(let i=0;i<9;i++){
    const a=(T*.79+i*.37)%1, X=round(sin(i*13+T)*10), Y=round(-22-a*(10+i));
    const r=round((1-a)*(i%3+1));
    oval(X,Y,r,r,liquid);rect(X-r,Y,1,1,cream);
  }
  for(let i=0;i<4;i++){
    const l=round(2+sin(T*4+i*8)*2);rect(-14+i*8,-21,2,l,liquid);
  }
  c.restore();c=previous;
  c.drawImage(copper,round(x-24*s),round(y-49*s),round(48*s),round(54*s));
  glow(x,y-22*s,23*s,liquid,.28+pulse*.16);glow(x,y,13*s,'#ff821f',.38);
}
function beam(x,y,w,h){
  rect(x-1,y-1,w+2,h+3,ink);rect(x,y,w,h,'#40202a');
  rect(x,y,w,1,'#be6940');rect(x,y+1,w,1,'#7d3b2a');
  for(let i=0;i<w/4;i++)rect(x+rand()*(w-8),y+2+rand()*(h-3),rand()*7,1,rand()>.5?'#56272b':'#2b1826');
}
function book(x,y,h,w){
  const col=['#74303b','#254a51','#815034','#513656','#934333'][Math.floor(rand()*5)];
  rect(x,y-h,w,h,ink);rect(x+1,y-h+1,w-1,h-1,col);
  for(const dy of [2,h-3])rect(x+1,y-h+dy,w-1,1,'#c28a51');
  rect(x+2,y-h+3,1,h-6,'#ffffff22');
}
function shelves(x,y,w,n){
  rect(x,y,w,n*27,'#150f1e');
  for(let i=0;i<n;i++){
    const top=y+27*(i+1);
    for(let j=x+3;j<x+w-9;){
      if(rand()<.5){
        const bw=4+Math.floor(rand()*5);book(j,top-1,10+round(rand()*12),bw);j+=bw;
      }else{
        const s=rand()>.52?1:2;
        bottle(j+s*3,top-1,['#c55845','#398779','#9971ac','#ddb055'][round(rand()*3)],s);j+=s*7+2;
      }
    }
    beam(x-2,top,w+4,5);
  }
}
function chain(x,len){
  rect(x-1,0,3,len,ink);
  for(let i=0;i<len;i+=6){
    rect(x-1,i,3,4,'#86523e');rect(x,i+1,1,2,ink);rect(x,i+4,1,2,'#56323b');
  }
}
function lamp(x,y){
  chain(x,y-17);glow(x,y,55,'#ff8024',.33+.06*sin(T*5));
  diamond(x,y-10,8,ink);diamond(x,y-10,6,'#ba6030');rect(x-9,y-10,19,3,'#4e2930');rect(x-8,y-10,17,1,gold);
  rect(x-6,y-7,13,15,ink);rect(x-5,y-7,11,13,'#ee6421');rect(x-4,y-6,9,11,'#ffb635');
  fire(x,y+5,10,T+x);rect(x-7,y+6,15,3,'#69322d');rect(x-7,y+6,15,1,gold);diamond(x,y+10,3,'#9c4c2b');
  glow(x,y,20,'#ffad2c',.35);
}
function herbs(x,y){
  line(x,0,x,y,'#9d704e');
  for(let i=-3;i<=3;i++){
    const end=y+9+rand()*12;
    line(x,y,x+i*3,end,'#586340');
    for(let j=y+4;j<end;j+=3){
      const X=x+(j-y)/(end-y)*i*3;
      line(X,j,X+Math.sign(i)*2,j+3,rand()<.5?'#557349':'#304636',2);
      rect(X,j,1,1,'#aa9c51');
    }
  }
  rect(x-3,y+1,7,2,'#db9349');
}
function column(x,y){
  for(let i=y;i<H;i+=15){
    rect(x-10,i,21,15,ink);rect(x-9,i+1,19,13,'#382737');rect(x-8,i+1,4,13,'#543746');
    rect(x+5,i+1,5,13,'#221b2a');rect(x-9,i+1,17,1,'#765049');
    for(let j=0;j<6;j++)rect(x-7+rand()*12,i+3+rand()*9,2,1,'#302031');
  }
  for(const dy of [0,5,9])beam(x-15+dy/2,y+dy,30-dy,4);
}
function arch(x,y,r){
  for(let i=r+22;i>=r;i--){
    const h=i*.82;
    for(let j=-i;j<=i;j++){
      const a=Math.sqrt(1-(j/i)**2);
      rect(x+j,y-a*h,1,3,i===r||i===r+18?ink:i===r+3?'#946047':i<r+4?'#5b3940':i<r+8?'#1c1425':i===r+17?'#664245':'#372738');
    }
  }
  for(let j=1;j<20;j++){
    const a=Math.PI*j/20;
    line(x+cos(a)*(r+6),y-sin(a)*(r+6)*.82,x+cos(a)*(r+18),y-sin(a)*(r+18)*.82,ink,2);
  }
  for(const d of [-1,1])column(x+d*(r+11),y-3);
  diamond(x,y-r*.82-12,11,ink);diamond(x,y-r*.82-12,9,'#754039');
  diamond(x,y-r*.82-12,6,gold);diamond(x,y-r*.82-12,4,'#592338');diamond(x,y-r*.82-12,2,teal);
}
function backdrop(title){
  seed=131;rect(0,0,W,H,ink);
  for(let j=0;j<H;j+=13)for(let i=-17;i<W;i+=34){
    const x=i+(j%2)*17;
    rect(x,j,33,12,['#221b2b','#272030','#2d2133','#2b2032'][round(rand()*3)]);
    rect(x+1,j,31,1,'#38293b');
    for(let k=0;k<8;k++)rect(x+rand()*29,j+rand()*10,rand()*4,1,'#120e1a44');
  }
  const m=W/2, y=H/2+(title&&compact?54:0), r=Math.min(138,m-13), top=y-125-(title&&compact?100:0);
  const sky=c.createLinearGradient(0,top,0,y+95);
  sky.addColorStop(0,'#100f20');sky.addColorStop(.48,'#261931');sky.addColorStop(.8,'#51304c');sky.addColorStop(1,'#b15245');
  for(let i=-r;i<=r;i++){
    const Y=top+r*.82-Math.sqrt(r*r-i*i)*.82;
    rect(m+i,Y,1,y+101-Y,sky);
  }
  for(let i=0;i<160;i++)rect(m+(rand()-.5)*r*1.82,top+35+rand()*141,1,1,rand()>.82?'#ffc477':'#754968');
  for(let k=0;k<3;k++){
    const col=['#3b213e','#2c1a34','#191426'][k];
    for(let j=-r;j<=r;j++){
      const h=round(36+k*4+Math.sin(j*.067+k*5)*8+Math.sin(j*.17)*3+Math.abs(j)*.24+rand()*3);
      rect(m+j,y+116-h+k*12,1,h,col);
      if(rand()<.08){
        const X=m+j,Y=y+116-h+k*12;
        for(let t=0;t<4;t++)line(X,Y-18+t*4,X-2-t,Y-12+t*4,col,2),line(X,Y-18+t*4,X+2+t,Y-12+t*4,col,2);
      }
    }
  }
  for(const d of [-1,1]){
    const x=m+d*(r+24);
    for(let p=0;p<m-r;p+=84){
      shelves(d<0?x-80-p:x+p,Math.max(5,y-109),78,Math.ceil(H/27));
      beam(d<0?x-81-p:x+p,y-109,82,6);
    }
    herbs(m+d*(r+38),y-111);herbs(m+d*(r+66),y-96);
  }
  arch(m,top+r*.82,r);
  if(title){
    for(let j=y+80;j<H;j+=9)beam(0,j,W,8);
    beam(0,y+98,W,8);rect(0,y+106,W,H,'#150e1df2');rect(0,y+107,W,1,'#6b3d36');
    for(const d of [-1,1]){
      const X=m+d*132;
      for(let j=0;j<3;j++)beam(X-15+j*2,y+86-j*7,31,6);
      bottle(X+5,y+71,d<0?'#e74b52':'#b462da',2);
      bottle(X-7,y+72,teal);
      for(let j=0;j<18;j++)rect(X+rand()*45-22,y+91+rand()*6,rand()*4,1,'#e59e49');
    }
  }
  const v=c.createRadialGradient(m,y,H*.3,m,y,Math.max(m,H*.72));
  v.addColorStop(0,'#0e071400');v.addColorStop(1,'#0d0716bc');rect(0,0,W,H,v);
}

function titleScene(m,y){
  const spread=compact?84:Math.min(171,m-44);
  if(compact)y+=54;
  for(const d of [-1,1]){
    const x=m+d*spread;
    lamp(compact?m+d*(m-24):x,y-65-(compact?131:0));
    glow(x,y+62,65,'#ffa335',.23);
    for(let k=0;k<3;k++){
      const X=x+d*(36+k*7), h=13+k%2*10;
      rect(X-3,y+86-h,7,h,'#8a4840');rect(X-3,y+86-h,5,h,'#e2a068');
      rect(X-2,y+86-h,2,h-3,'#ffde8b');fire(X,y+85-h,8,T+k);glow(X,y+85-h,21,'#ff942c',.49);
    }
    for(let i=0;i<3;i++)bottle(x+d*(35+9*i),y+94,tone[(i+3)%4]);
    star(m+d*116,y-15+sin(T*2)*2,3,gold);star(m+d*122,y-22,1);
    if(!compact){line(m+d*20,y-106,m+d*53,y-106,'#925533');diamond(m+d*15,y-106,2,gold)}
  }
  if(!compact){
    diamond(m,y-106,6,'#a6562f');diamond(m,y-106,5,gold);
    diamond(m,y-106,4,'#461d32');diamond(m,y-106,2,teal);
  }
  oval(m-spread,y+86,33,4,ink);
  hero(m-spread-3,y+85,true,false,false,.018*sin(T*4));
  const x=m-spread+27;
  bottle(x,y+72+sin(T*4)*2,teal,2);glow(x,y+60,21,teal,.24);
  pot(m+spread,y+86,2,false,.4+sin(T*4)*.3);
  for(let j=0;j<21;j++){
    const a=(T*.28+j*.17)%1,X=m+spread+sin(j*4+T)*24,Y=y+42-a*57;
    if(j%5===0)star(X,Y,2,teal);else rect(X,Y,2,2,a>.68?'#318478':teal);
  }
}
const heart=['.rr.rr.','rwrrrrr','rrrrrrr','.rrrrr.','..rrr..','...r...'];
function goblin(x,y,flip){
  sprite(['.....kkkkkk......','....krrrrrdkk....','...krroorrrrdk...','..krrrdddddddk...','k.kggggggggggk..k','kgkgbbbbbbbbbkkgk','kggbbyybbbbyybggk','.kgwbbbbbbbbbggk.','..kgggggghggggk..','...kkgwwggwwgkk..','....kddrrrrddk...','..kggkrdyydrkgk..','..khgkddddddkhk..','...kkggkkkkggk...','....kkk....kkk...'],
    {...enamel,g:'#69af42',h:'#b4e34f',b:'#312035',y:'#fff260'},x-8,y-14,1,flip);
}
function skull(x,y,lich){
  if(lich){
    glow(x,y,32,'#ff3548',.31);
    for(const d of [-1,1])for(let i=0;i<3;i++){
      line(x+d*7,y-3+i*4,x+d*(19-i*3),y-10+i*6,'#843546',3);
      line(x+d*7,y-4+i*4,x+d*(19-i*3),y-11+i*6,gold);
    }
    diamond(x,y,14,'#5b2333');diamond(x,y,12,'#33172b');
  }
  sprite(['..kkkkkkk..','.kwwwwwwwk.','kwwwwwwwwak','kwkkrwrkkaa','kwkkrwrkkaa','.kaawkwaak.','..kwawawk..','..kkkkkkk..'],
    {k:ink,a:'#b89c98',w:'#ffe6ae',r:red},x-5,y-4);
  if(lich){
    for(const i of [-1,0,1])diamond(x+i*5,y-9,3,gold);
    rect(x-6,y-8,13,3,'#ec8d39');diamond(x,y-7,2,red);
  }
}
function shield(x,y,up){
  skull(x,y-6,false);
  const h=up?0:5;
  for(let j=0;j<11;j++){
    const w=7-Math.max(0,j-5);
    rect(x-w,y+j+h,w*2+1,1,ink);rect(x-w+1,y+j+h,w*2-1,1,up?red:'#916450');
    if(j>0&&j<9)rect(x-w+2,y+j+h,w*2-3,1,up?'#8a1b3d':'#4d3142');
  }
  diamond(x,y+4+h,2,up?cream:gold);
}
function floor(m,y,g,pulse,bar){
  const x=m-130,Y=y-90,hot=g.fever>0;
  const down=g.sdk.getCurrentSection().label==='drop';
  seed=81;
  rect(x-7,Y-7,274,198,ink);rect(x-5,Y-5,270,194,'#573138');rect(x-4,Y-4,268,189,'#bd7041');
  rect(x-3,Y-3,266,187,'#412137');rect(x-2,Y-2,264,184,'#171121');
  for(let j=0;j<5;j++)for(let i=0;i<5;i++){
    const X=x+52*i,Z=Y+j*36,odd=(i+j+g.i)%2===0;
    const shade=odd?(hot?'#79412c':down?'#523044':'#453041'):down?'#30223f':'#292338';
    rect(X,Z,51,35,shade);rect(X+1,Z+1,49,1,odd?'#775048':'#51405e');
    rect(X+1,Z+2,1,30,odd?'#5f4144':'#3e304c');rect(X+2,Z+33,48,1,'#211b2c');
    for(let n=0;n<11;n++)rect(X+rand()*45+2,Z+rand()*30+2,1+rand()*4,1,rand()>.5?'#e4a99610':'#140c222e');
    for(const l of [3,46])for(const k of [3,30])rect(X+l,Z+k,2,2,'#170e222e');
    c.globalAlpha=pulse*(bar?.26:.16);
    rect(X+1,Z+1,49,32,odd?'#ffae47':'#886aea');c.globalAlpha=1;
    if(i!==0&&i!==4&&j!==0&&j!==4)diamond(X+26,Z+18,2,'#ae8b701f');
  }
  for(const d of [-1,1])for(const e of [-1,1]){
    const X=m+d*131,Y=y+e*91;
    diamond(X,Y,7,ink);diamond(X,Y,5,'#c77b3e');diamond(X,Y,4,'#5d3136');diamond(X,Y,2,hot?gold:teal);
  }
  if(down){
    for(const d of [-1,1]){
      glow(m+d*109,y,75,'#d64a2d',.15+g.sdk.dropPulse*.28);
      for(let i=0;i<9;i++)diamond(m+d*133,y+(i-4)*19,1,bar?gold:'#ae4f33');
    }
  }
  for(let j=0;j<8;j++){
    const [a,b]=point(j),[u,v]=point((j+1)%8);
    for(let k=2;k<9;k++){
      const x=a+(u-a)*k/10,y=b+(v-b)*k/10;
      diamond(x,y,2,'#211327');diamond(x,y,1,k===5?gold:'#935a46');
    }
  }
}
let locations;
const point=p=>locations[p];
function pad(p,g,pulse){
  const [x,y]=point(p),corner=p%2===0;
  const lit=g.orders.some(o=>o.list[0]===p)&&!(g.stock[p]>g.i);
  const color=lit?tone[p/2]:gold, w=corner?19:14;
  oval(x,y+4,w+2,8,'#100c19aa');oval(x,y+3,w,8,ink);
  oval(x,y+2,w-1,8,'#854331');oval(x,y,w,8,'#be7743');oval(x,y-1,w-1,8,lit?cream:'#714036');
  oval(x,y-2,w-2,7,lit?color:'#da9656');oval(x,y-2,w-4,6,'#312132');oval(x,y-2,w-6,4,lit?'#693139':'#473044');
  for(const d of [-1,1])rect(x+d*(w-3)-1,y-2,3,2,cream);
  if(corner){
    if(lit)glow(x,y-9,31,color,.36+pulse*.36);
    const Y=y-11+round(sin(T*5+p)*1.5);
    diamond(x,Y,12,ink);diamond(x,Y,11,lit?cream:'#8a5142');diamond(x,Y,10,lit?color:'#412b3b');
    diamond(x,Y,8,'#241728');
    mark(p/2,x,Y,1,!(g.stock[p]>g.i));
    if(lit){
      for(const d of [-1,1]){
        star(x+d*15,Y-6+sin(T*6+d)*4,2,color);
        line(x+d*4,Y-18-pulse*3,x,Y-14-pulse*3,cream,2);
      }
    }
  }else diamond(x,y-2,3,'#af7146');
}
function ticket(o,x,y,i){
  const w=18;
  for(const d of [-1,1])rect(x+d*11,y-11,2,5,'#b67949');
  rect(x-w-1,y-9,2*w+3,21,ink);rect(x-w,y-8,2*w+1,19,'#b2703c');rect(x-w+1,y-7,2*w-1,16,'#3d2430');
  rect(x-w+2,y-6,2*w-3,13,'#1e1524');
  if(o){
    o.list.forEach((p,k)=>{
      const X=x+(o.list.length===1?0:k===0?-8:8);
      if(!k)glow(X,y,12,tone[p/2],.32);
      mark(p/2,X,y,1,k===0);
    });
    if(o.list.length>1){rect(x-1,y-1,1,3,gold);rect(x,y,1,1,gold)}
    const remain=o.due-Math.max(0,i)+1;
    for(let k=0;k<o.life;k++)rect(x-15+k*31/o.life,y+7,Math.max(1,Math.floor(31/o.life)-1),2,k>=remain?'#66323a':remain<3?red:gold);
  }else diamond(x,y,3,'#66404a');
}
function threats(g,m,y,pulse){
  for(const f of g.foes){
    const [x1,y1]=point(f.p), active=g.i>=f.start;
    const age=(T-g.beats[f.born].t)*g.speed;
    if(f.kind==='slime'){
      const [u,v]=point((f.p+1)%8),X=(x1+u)/2,Y=(y1+v)/2;
      oval(X,Y,16,6,active?'#941a53':'#130c1f');
      if(active){
        for(let j=0;j<6;j++)oval(X+sin(j*8)*11,Y+cos(j*7)*4,5,3,'#ba3b94');
        oval(X,Y,10,5,'#702067');
      }
      const h=active?2:Math.abs(sin(Math.PI*(g.beats[f.start].t-T)*1.68))*19+4;
      oval(X,Y-h,8,6,'#5a194e');oval(X,Y-h-1,7,5,'#c545ac');rect(X-4,Y-h-4,3,2,'#ff9fcb');
      for(const d of [-1,1])rect(X+d*3,Y-h,2,3,cream);
      if(!active){goblin(X+15,Y-11,false);rect(X+6,Y-14,6,6,'#92553a');rect(X+6,Y-14,6,2,'#ff9bd4')}
    }else if(f.kind==='thief'){
      const X=x1+Math.sign(x1-m)*16, Y=y1-5-Math.abs(sin(Math.min(1,age*3)*Math.PI))*19;
      glow(X,Y-8,18,'#ff313c',.42);goblin(X,Y+sin(T*16),x1>m);
      for(let j=0;j<=f.end-g.i;j++)rect(X-6+4*j,Y-19,3,2,red);
    }else{
      const ends=f.kind==='lich'?[f.p,f.p+4]:[f.p];
      for(const p of ends){
        const [u,v]=point(p),X=(m+u)/2,Y=(y+v)/2;
        for(let j=3;j<=9;j++){
          if(!active&&j%2)continue;
          const a=j/11;diamond(m+(u-m)*a,y+(v-y)*a,active?2:1,active?red:gold);
        }
        if(f.kind==='shield')shield(X,Y-3-(active?0:sin(age*6)*2),active);
        else{
          glow(X,Y,15,red,.4);diamond(X,Y,7,ink);diamond(X,Y,6,active?red:gold);diamond(X,Y,4,'#51213c');
          line(X-2,Y+2,X+2,Y-2,cream);
        }
      }
    }
  }
  if(Number.isFinite(g.spill)&&(!g.moved||T-g.idleFrom>.78)){
    const [x,z]=point(g.pos);
    glow(x,z,24,red,.27+pulse*.42);
    for(let d of [-1,1])for(let i=0;i<3;i++)rect(x+d*(17-i*3),z-3+i*2,3,2,red);
    const a=clamp((T-g.idleFrom)/(g.beats[g.spill].t-g.idleFrom));
    oval(x,z-47+38*a,3,4,red);rect(x-1,z-48+38*a,2,2,cream);
  }
}
function effects(g,m,y){
  for(const e of g.events){
    const a=T-e.t;
    if(a<0||a>.78)continue;
    let [x,z]=point(e.p??5);
    if(e.type==='toss'){
      const t=clamp(a/.21),b=clamp((a-.21)/.24);
      x+=(m-x)*t;z+=(y-z)*t-18*sin(t*Math.PI);
      if(t<1)bottle(x,z,tone[e.h/2]);
      if(e.cork&&b>0&&b<1){
        const [u,v]=point(e.far);
        line(m+(u-m)*(b-.12),y+(v-y)*(b-.12),m+(u-m)*b,y+(v-y)*b,gold,2);
        diamond(m+(u-m)*b,y+(v-y)*b,3,cream);
      }
      if(e.steam&&b>0&&a<.58){
        const [u,v]=point(e.p%2?e.p:(e.p+1)%8);
        c.globalAlpha=clamp(1-(a-.21)/.37);
        for(let k=-7;k<=7;k++)oval(m+(u-m)*b+(v-y)*k*b*.14,y+(v-y)*b+(u-m)*k*b*.1,6,5,'#c8ffed');
        c.globalAlpha=1;
      }
    }else if(e.type==='kick'){
      const b=(a-(e.cork?.22:0))*2;
      if(b>=0&&b<1)goblin(x+Math.sign(x-m)*38*b,z-28*sin(b*3),true);
    }else if(e.type==='seal'||e.type==='fever'){x=m;z=y}
    else if(e.type==='early'||e.type==='warning')continue;
    const col=e.type==='hit'?red:e.type==='pickup'?teal:gold;
    const b=clamp(a/.68);
    for(let k=0;k<14;k++){
      const r=b*(15+(k*37%25))*(e.type==='fever'?2:1);
      rect(x+cos(k*17)*r,z-9+sin(k*17)*r+b*b*13,2*(1-b),2*(1-b),k%2?col:cream);
    }
  }
}
function gauges(g,m,y,pulse,phase){
  const hp=g.sdk.health, hot=g.fever>0;
  const X=m+Math.min(157,m-21);
  for(let j=0;j<5;j++){
    const x=m-66+j*12;
    sprite(heart,{r:'#532334',w:'#6d3742'},x,y-111);
    if(hp>j*20){
      c.save();c.beginPath();c.rect(x,y-111,Math.ceil(7*clamp((hp-j*20)/20)),6);c.clip();
      sprite(heart,{r:red,w:cream},x,y-111);c.restore();
    }
  }
  for(let j=0;j<4;j++){
    diamond(m+20+j*12,y-108,4,'#653343');diamond(m+20+j*12,y-108,3,j<g.phase?gold:'#251a26');
  }
  rect(m-65,y-100,131,1,'#714049');rect(m-65,y-100,131*g.sdk.getIntensityPhase().progress,1,gold);
  const fy=y+23;
  glow(X,fy,25,g.chain===3||hot?gold:teal,g.chain===3||hot?.42:.09);
  bottle(X-1,fy+9,hot||g.chain===3?gold:'#392739',3);
  for(let j=0;j<3;j++)diamond(X-7+j*7,fy+15,3,j<g.chain||hot?gold:'#684047');
  if(g.chain===3)star(X+8,fy-13,3,cream);
  const bottom=y+108;
  for(const d of [-1,1]){
    rect(m+(d>0?9:-108),bottom,99,1,'#855039');
    for(let j=0;j<4;j++){
      const x=m+d*(6+((1-phase)+j)*25);
      rect(x-1,bottom-3,3,7,j===0?cream:gold);rect(x-2,bottom-1,5,3,j===0?cream:'#965240');
    }
  }
  const s=pulse>.5?3:2;
  glow(m,bottom,17,'#ff3148',.33+pulse*.31);
  sprite(heart,{r:red,w:cream},m-round(3.5*s),bottom-3*s,s);
}
function stone(g,x,y){
  const t=clamp((T-g.beats.at(-1).t)*2.5);
  if(g.facets.length===4)y-=t*30;
  diamond(x,y,15,ink);diamond(x,y,13,gold);diamond(x,y,12,'#512941');
  for(const p of [0,2,4,6]){
    const [u,v]=point(p);
    const X=x+Math.sign(u-W/2)*4,Y=y+Math.sign(v-H/2)*4;
    diamond(X,Y,4,g.facets.includes(p)?tone[p/2]:'#221628');
    if(!g.facets.includes(p))mark(p/2,X,Y,1,false);
  }
  if(t&&g.facets.length<4)line(x-4,y-10,x+3,y+10,ink,2);
  if(g.facets.length===4)glow(x,y,24,gold,.55);
}
function workshop(g,m,y){
  const b=g.beats[Math.max(0,g.i)],next=g.beats[g.i+1];
  const phase=g.i<0?clamp(T/b.t):next?clamp((T-b.t)/(next.t-b.t)):1;
  const pulse=(1-phase)**3*(.77+.23*b.strength);
  const spread=Math.min(158,m-20);
  locations=[[m-104,y-72],[m,y-72],[m+104,y-72],[m+104,y],[m+104,y+72],[m,y+72],[m-104,y+72],[m-104,y]];
  for(const d of [-1,1]){
    lamp(m+d*spread,y-63);
    const x=m+d*spread;
    if(T>=g.sdk.analysis.drops[0].preBuildStart&&g.i<g.cues.raid)goblin(x,y-26,d>0);
    beam(x-16,y+69,32,6);fire(x,y+67,18+pulse*7,T+d);glow(x,y+63,45,'#ff8024',.4);
    oval(x,y+68,13,4,'#482630');rect(x-12,y+65,25,2,gold);
  }
  floor(m,y,g,pulse,b.beatInBar===0);
  for(let p=0;p<8;p++)pad(p,g,pulse);
  threats(g,m,y,pulse);
  if(g.seals===1){
    const p=g.orders[0]?.list[0]??0,[x,z]=point((p+4)%8);
    rect(x-2,z-32,5,8,gold);oval(x,z-26,5,2,gold);rect(x-1,z-24,3,2,cream);
  }
  if(g.fever)glow(m,y,86,gold,.4+pulse*.2);
  pot(m,y+23,1.4,g.fever,pulse);
  const hooks=g.i>=g.cues.surge?2:1;
  for(let j=0;j<hooks;j++)ticket(g.orders[j],m+(hooks===1?0:j===0?-21:21),y-39,g.i);
  for(let j=0;j<(g.fever?8:3);j++)diamond(m+(g.fever?j*6-21:j*8-8),y+26,2,j<(g.fever||g.chain)?gold:'#74503c');
  if(g.i>=g.cues.preview||T>=g.sdk.analysis.drops[1].preBuildStart){
    stone(g,m-spread,y+3);
    if(g.i>=g.cues.boss&&g.i<g.cues.outro){
      const x=m-spread,z=y-27+round(2*sin(T*6)),hand=g.foes.find(f=>f.kind==='lich');
      skull(x,z,true);
      if(hand){
        const a=(hand.p===0?-3:-1)*Math.PI/4-Math.max(0,g.beats[hand.start].t-T)*1.15;
        line(x,z,x+18*cos(a),z+18*sin(a),g.i<hand.start?gold:red,2);
        diamond(x,z,2,cream);
      }
    }
  }
  let [x,z]=point(g.pos),squash=pulse*.05;
  if(g.hop){
    const [X,Z]=point(g.hop.from), t=clamp((T-g.hop.t)*g.speed/.32);
    const u=clamp((t-.09)/.77);
    x=X+(x-X)*u;z=Z+(z-Z)*u;
    oval(x,z+2,12,4,'#100d19b3');
    z-=sin(u*Math.PI)*23;
    if(t<1)squash=t<.12?.14:t>.86?.16:-.07;
  }
  const flash=g.flashFrames>0;
  hero(x,z+5,false,g.flip,flash,squash);
  if(g.hand){bottle(x+(g.flip?-13:13),z-7,tone[g.hand.p/2]);glow(x,z-7,14,tone[g.hand.p/2],.23)}
  effects(g,m,y);
  if(flash)rect(0,0,W,H,'#ff55552b');
  gauges(g,m,y,pulse,phase);
}
export function createView(canvas){
  const bg=document.createElement('canvas');
  let current='',width,height;
  function resize(title){
    const w=innerWidth,h=innerHeight;
    compact=w/h<=1.25;
    const unit=Math.min(h/(title&&compact?348:270),w/(title?(compact?336:448):356));
    W=canvas.width=bg.width=2*round(w/unit/2);H=canvas.height=bg.height=2*round(h/unit/2);
    width=w;height=h;
    document.documentElement.style.setProperty('--u',unit+'px');
    c=bg.getContext('2d');c.imageSmoothingEnabled=false;
    backdrop(title);
    current=title?'title':'game';
  }
  return {
    render(g,title,now){
      if(width!==innerWidth||height!==innerHeight||current!==(title?'title':'game'))resize(title);
      T=title?now:g.time;
      c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
      c.drawImage(bg,0,0);
      const m=W/2,y=H/2;
      if(title)titleScene(m,y);else workshop(g,m,y);
      for(let i=0;i<68;i++){
        const a=(T*.1+i*.167)%1;
        const x=(i*11173)%W+sin(T+i)*5,z=H*(1-a);
        if(!title&&Math.abs(x-m)<132)continue;
        rect(x,z,1,1,i%2?'#ffbe5cad':'#ff782076');
      }
    },
    screen(p){const [x,y]=point(p);return [x*width/W,y*height/H]},
    get flask(){return [(W/2+Math.min(157,W/2-21))*width/W,(H/2+23)*height/H]},
    get scale(){return width/W}
  };
}
