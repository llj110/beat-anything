import {createRider} from './rider.js';
import {cableY,signY} from './course.js';

const TAU=Math.PI*2, sin=Math.sin, cos=Math.cos;
const rand=n=>{const v=sin(n*731.913+2.35)*47832;return v-Math.floor(v);};
const clamp=n=>Math.max(0,Math.min(1,n));

// Cut-paper lettering keeps the silhouette independent of installed fonts.
export function masthead(svg) {
  const glyphs={
    D:[75,'M0 0H51L73 18V82L53 100H0ZM29 22V78H39L44 73V27L39 22Z'],
    I:[32,'M0 0H30V100H0Z'],
    G:[76,'M0 17L18 0H58L74 15V36H45V25L41 21H33L29 25V76L34 80H45V62H36V43H74V86L59 100H17L0 84Z'],
    T:[70,'M0 0H68V24H49V100H19V24H0Z'],
    A:[79,'M-3 100L15 0H60L78 100H48L46 83H29L27 100ZM32 63H43L38 20Z'],
    L:[59,'M0 0H29V76H58V100H0Z'],
    E:[64,'M0 0H62V23H29V39H58V60H29V77H62V100H0Z'],
    M:[99,'M0 0H37L48 48 60 0H96V100H69V47L57 100H39L26 47V100H0Z'],
    O:[77,'M0 16L17 0H58L75 16V84L58 100H17L0 84ZM29 25V75L33 79H42L46 75V25L42 21H33Z'],
    N:[79,'M0 0H30L50 47V0H76V100H46L26 53V100H0Z']
  };
  const word=(name,w,y,ink)=>{
    let x=0,d='';
    for(const letter of name){
      const [advance,data]=glyphs[letter];
      d+='<path fill-rule="evenodd" transform="translate('+x+')" d="'+data+'"/>'; x+=advance+2;
    }
    return '<g transform="translate(4 '+y+') skewX(-10) scale('+w/x+' 1.09)" fill="'+ink+'">'+d+'</g>';
  };
  svg.innerHTML=word('DIGITAL',457,0,'#18181f')+word('LEMONADE',608,116,'#1e4dd8')+
    '<g transform="translate(522 44) rotate(-21)" stroke="#18181f" stroke-width="4"><path d="M-62-4H62A62 62 0 0 1-62-4Z" fill="#f5b427"/><path d="M-50 3H50A51 51 0 0 1-50 3Z" fill="#f5b427" stroke="#f5efe2" stroke-width="6"/><path d="M0 2L-36 34M0 2V49M0 2L36 34" stroke="#f5efe2" stroke-width="5"/><path d="M-4-19L-9-42M23-18L37-35M-33-16L-49-29" stroke-width="7"/></g>';
}

export function printer(canvas,palette){
  const {paperStock:P,paperShadow:S,inkBlack:K,risoCobalt:B,risoCoral:R,risoMarigold:Y}=palette;
  const rider=createRider(palette);
  const c=canvas.getContext('2d',{alpha:false});
  let W,H,ratio;
  function resize(){
    W=innerWidth;H=innerHeight;ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
  }
  const tile=document.createElement('canvas');tile.width=tile.height=256;
  const tc=tile.getContext('2d'), noise=tc.createImageData(256,256);
  for(let i=0;i<noise.data.length;i+=4){
    const shade=rand(i)<.04?0:100+155*rand(i+2);
    noise.data.set([shade,shade,shade,rand(i+1)*200],i);
  }
  tc.putImageData(noise,0,0);
  document.querySelector('#grain').style.backgroundImage='url('+tile.toDataURL()+')';
  const screens={};
  function dots(color,d=6,r=1.55){
    const key=[color,d,r].join();
    if(!screens[key]){
      const t=document.createElement('canvas');t.width=t.height=d*2;
      const g=t.getContext('2d');g.fillStyle=color;
      for(const i of [d*.5,d*1.5]){g.beginPath();g.arc(i,i,r,0,TAU);g.fill();}
      screens[key]=c.createPattern(t,'repeat');
    }
    return screens[key];
  }
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function shape(p,color,width=0,ink=K){
    if(typeof p==='string')p=new Path2D(p);
    if(color){c.fillStyle=color;c.fill(p);}
    if(width){c.strokeStyle=ink;c.lineWidth=width;c.stroke(p);}
  }
  function disc(x,y,r,color,w=0,ink=K){
    const p=new Path2D();p.arc(x,y,r,0,TAU);shape(p,color,w,ink);
  }
  function line(x,y,X,Z,w,color){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Z);c.lineWidth=w;c.strokeStyle=color;c.stroke();
  }
  function at(x,y,a,s,fn){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);fn();c.restore();}
  function star(x,y,r,color,a=.22){
    at(x,y,a,r/20,()=>shape('M0-24Q2-3 18 0Q2 2 0 24Q-3 3-18 0Q-3-3 0-24Z',color));
  }
  function burst(x,y,r,ink,n=16){
    const p=new Path2D();
    for(let i=0;i<2*n;i++){
      const a=i*Math.PI/n,l=r*(i%2?.46:.72+rand(i)*.48);
      p.lineTo(x+l*cos(a),y+l*sin(a));
    }
    p.closePath();shape(p,ink);
  }
  function fruit(x,y,r,a=0,slices=6){
    at(x,y,a,r/50,()=>{
      disc(0,0,49,slices===6?Y:P,4);disc(0,0,42,P);
      for(let i=0;i<6;i++){
        const p=new Path2D();p.moveTo(0,0);p.arc(0,0,40,i*TAU/6,(i+1)*TAU/6);p.closePath();
        shape(p,i<slices?Y:S,3,P);
      }
      disc(0,0,5,P);
    });
  }
  function check(x,y,size,n,ink){
    for(let i=0;i<n;i++)for(let j=0;j<3;j++)if((i+j)%2===0)box(x+size*i,y+size*j,size+.35,size+.35,ink);
  }
  function building(x,y,w,h,ink,id,detail){
    const u=w/82;
    c.save();c.translate(x,y);c.scale(u,u);
    const high=h/u;
    const kind=Math.floor(rand(id+33)*5);
    box(0,0,82,high,ink);
    if(kind===0||kind===3){
      box(7,-13,57,14,ink);box(19,-23,20,12,ink);
      line(26,-17,26,-74,2,ink);line(13,-62,41,-62,2,ink);line(17,-55,37,-55,2,ink);
    }else if(kind===1){
      box(18,-42,40,32,ink);shape('M13-43L38-56 63-43Z',ink);
      for(let j=0;j<2;j++)box(23+j*27,-16,4,18,ink);
      line(24,-15,53,1,2,ink);line(24,1,53,-15,2,ink);line(18,-35,57,-35,2,P);
    }else if(kind===2){
      box(5,-13,54,15,ink);box(10,-25,42,15,ink);
      box(25,-43,12,20,ink);box(30,-81,2,45,ink);
    }else{box(5,-5,73,3,ink);for(let i=0;i<5;i++)box(7+i*17,-9,2,12,ink);}
    if(detail){
      box(2,4,60,high,P);box(64,3,16,high,dots(P,3,1));
      for(let j=0;j<Math.min(22,high/13);j++){
        if(kind===3)box(2,9+j*14,59,6,ink);
        else for(let k=0;k<5;k++)if(rand(id+7*k+j*19)>.15)box(7+k*11,9+j*14,6,8,ink);
      }
      box(-3,-3,88,5,ink);
    }else for(let j=0;j<Math.min(19,high/13);j++)for(let k=0;k<4;k++)if(rand(id+5*k+j*9)>.36)box(7+k*18,9+j*14,10,6,P);
    c.restore();
  }
  function pole(x,y,scale,color,linked=false){
    at(x,y,0,scale,()=>{
      box(-6,0,12,730,color);
      for(const k of [12,42]){
        box(-48,k,96,6,color);
        for(const i of [-39,-22,22,39]){box(i-3,k-11,6,12,color);box(i-5,k-8,10,3,color);}
      }
      line(-38,44,3,85,4,color);line(38,44,3,85,4,color);box(6,84,22,37,color);
      for(const [k,i] of [[9,-39],[39,-22],[39,39],[83,0]]){
        const cable=new Path2D();cable.moveTo(i,k);
        if(linked)cable.quadraticCurveTo(i-388/scale,k+210,i-775/scale,k);
        else {
          cable.quadraticCurveTo(i-340,310+k,i-820,k+32*i/30);
          cable.moveTo(i,k);cable.quadraticCurveTo(i+380,k+170,i+760,k-20);
        }
        shape(cable,null,2.2,color);
      }
    });
  }
  function reset(){
    c.setTransform(ratio,0,0,ratio,0,0);c.lineJoin='round';c.lineCap='round';box(0,0,W,H,P);
  }
  function cover(t){
    reset();
    const portrait=W/H<.8;
    const size=portrait?Math.min(W/697,H/1380):Math.min(W/1350,H/720);
    const cx=portrait?W*.54:W*.733,cy=portrait?H*.512:H*.495;
    c.save();c.translate(cx,cy);c.scale(size,size);
    // Print the sun in two passes, with a halftone shadow.
    disc(26,0,252,dots(R,5,1.8));
    disc(6,-17,248,R);
    c.save();c.beginPath();c.arc(6,-17,248,0,TAU);c.clip();
    box(-280,32,600,240,dots(K,4,1.28));
    for(let j=0;j<9;j++)box(-320,65+j*19,640,1.1*j,P);
    c.restore();
    at(0,0,-.145,1,()=>{
      for(let i=0;i<18;i++){
        const x=-359+i*61,y=211-rand(i+320)*106;
        building(x,y,60,620,S,i,false);
      }
      for(let i=0;i<14;i++){
        const x=-324+i*79,y=263-rand(i+101)*114;
        building(x,y,77,640,B,i,true);
      }
      c.save();c.beginPath();c.rect(-299,-285,1350,850);c.clip();
      pole(309,44,.87,B);c.restore();
      shape('M-520 460L-161 316 820 249 820 800 -362 800Z',K);
      shape('M-432 413L-123 298 790 243 790 274 -155 350Z',P,5);
      shape('M-322 382L-134 328 745 269 745 283 -141 341Z',R);
      check(152,307,14,27,P);
    });
    for(let j=0;j<27;j++){
      const x=-314+rand(j)*114,y=-53+rand(300+j)*185;
      disc(x,y,rand(j+21)*4+.7,j%4?R:K);
    }
    at(-31,-6,-.205,1,()=>{
      for(let i=0;i<11;i++){
        const x=-342+rand(i)*86,y=rand(i*7)*227-62;
        line(x,y,x+rand(i*2)*135+14,y,i%4?2:6,i%3?K:P);
      }
      shape('M-413 262C-286 218 -345 111 -217 155S-80 187 6 132L30 172C-73 244 -142 213 -238 180S-286 270 -413 262Z',Y,4);
      shape('M-240 179Q-305 143-322 221Q-316 124-244 145Z',K);
      shape('M-408 261Q-337 236-321 216Q-332 255-408 261Z',R);
      line(-206,188,-141,206,3,P);
    });
    star(-217,-192,26,K);star(-172,-230,12,R);
    star(283,-156,30,Y);star(307,-109,14,K);star(-345,95,17,B);
    for(let i=0;i<3;i++)at(258,-198,i*.43-.44,1,()=>shape('M-5-20L-9-64 4-62 2-22Z',K));
    at(0,Math.sin(t*2)*3,-.095,1,()=>rider(c,-330,-289,1.04,'cover',t*3));
    star(150,238,21,P);star(-97,233,14,Y);
    c.restore();
  }
  function cloud(x,y,s,ink){
    at(x,y,0,s,()=>{
      shape('M-150 0H122L110-6H94Q84-22 64-19Q51-41 29-33Q8-76-34-45Q-48-42-48-26Q-90-37-99-9Z',ink);
      box(-77,6,146,3,ink);box(82,6,68,3,ink);
    });
  }
  function sky(sdk,p,phase,sec,a,w,h,floor,unit){
    const b=p.b, over=b<p.until, bar=sdk.analysis.beats[Math.max(0,Math.floor(b))]?.bar||0;
    const pulse=sdk.beatPulse,scroll=b*unit;
    const dark=sec.id===2||over;
    const paper=over?Y:sec.id===1?'#ffe1ab':sec.id===2?'#ffd2c6':sec.id===4?'#ffe7ad':P;
    box(0,0,w,h,paper);
    const sx=w*.7-75*sin(b*.035),sy=floor-289;
    const sun=dark?B:R;
    disc(sx+15,sy+9,132,dots(sun,5,1.9));disc(sx,sy,125+pulse*4,sun);
    c.save();c.beginPath();c.arc(sx,sy,125+pulse*4,0,TAU);c.clip();
    box(sx-136,sy+5,272,130,dots(P,5,1.4));
    for(let i=0;i<7;i++)box(sx-135,sy+38+i*15,270,i+1,paper);
    c.restore();
    for(let j=-1;j<5;j++)cloud(((j*486+273-scroll*.073)%2430+2430)%2430-220,sy-54+rand(j)*154,.55+rand(j+2)*.6,dark?P:S);
    for(let i=0;i<5;i++)at(w*.47+83*i-130*sin(b*.06+i*.2),sy-70+37*sin(i*13),-.16,.6+rand(i)*.3,()=>{
      shape('M-21-9Q-7-8 0 0Q5-9 19-8Q6-4 0 7Q-7-4-21-9Z',K);
    });
    for(let layer=0;layer<3;layer++){
      const bw=[72,103,151][layer],off=scroll*[.095,.18,.34][layer];
      const color=over?[R,B,K][layer]:dark?[R,B,B][layer]:[B,B,sec.id===1?R:B][layer];
      c.save();c.globalAlpha=over?[.55,.8,.92][layer]:[.13,.31,.58][layer];
      for(let i=Math.floor(off/bw)-1;i<=(w+off)/bw+1;i++){
        const top=floor-70-(2-layer)*48-rand(i+layer*78)*[154,132,95][layer]+(sec.id===3?48:0);
        building(i*bw-off,top,bw-4,h-top,color,i+layer*55,layer>0);
      }
      c.restore();
    }
    c.save();c.globalAlpha=.45;
    for(let i=-1;i<w/775+2;i++){
      const x=i*775-scroll*.43%775;
      pole(x,floor-303,.94,B,true);
      if(phase===1){
        for(let j=0;j<7;j++)at(x-188-j*42,floor-204+18*sin(j*.37),sin(b*2+j)*.07,.83,()=>{
          shape('M0 0L8-3Q17 6 25-3L34 0 43 14 34 17 32 39 3 39 3 17 -7 13Z',[B,R,Y,P][j%4],2,B);
        });
      }
    }
    c.restore();
    if(phase===4){
      at(w*.62,floor-248,-.08,1,()=>{
        const flip=sec.id===4?Math.cos(Math.PI*clamp((b-Math.floor(b))/1.3))*.16:0;
        for(let i=0;i<7;i++){
          c.save();c.beginPath();c.rect(-276+i*79,-136,76,270);c.clip();
          box(-276,-136,560,270,(i+bar)%2?R:B);
          box(-276,-136,560,270,dots(K,5,1.5));c.scale(1+flip,1);
          fruit(0,0,132,b*.18+i*flip);star(-193,0,51,P);star(192,-19,67,Y);c.restore();
        }
      });
    }
    const drop=sdk.analysis.drops[0];
    const turn=Math.max(sdk.dropPulse,clamp(1-(sdk.songTime-sec.start)*1.8),
      sdk.songTime>drop.preBuildStart&&sdk.songTime<drop.t?(sdk.songTime-drop.preBuildStart)/(drop.t-drop.preBuildStart):0);
    if(turn>0){
      at(w,0,0,1,()=>{
        const size=w*turn*.48;
        shape('M0 0H-'+size+'L0 '+(size*.85)+'Z',P);
        shape('M-'+size+' 0L-'+size*.72+' '+size*.29+'L0 '+size*.85+'Z',dots(K,4,1.3));
      });
    }
    if(over){
      box(0,floor-125,w,h,dots(R,4,1.65));
      for(let i=0;i<9;i++)at(i*165-scroll*.6%165,floor-80+sin(i*1.4)*67,.2,1,()=>{
        burst(0,0,75,i%2?R:B);fruit(0,0,38,i+b*.2);
      });
    }
  }
  function roof(x,X,y,h,offset,broken){
    if(X<=x)return;
    c.save();c.translate(x,y);
    const len=X-x;
    const mask=new Path2D();mask.moveTo(0,0);mask.lineTo(len,0);
    for(let i=1;i<=22;i++)mask.lineTo(len-rand(i)*13,15*i);
    mask.lineTo(len,h);mask.lineTo(0,h);
    for(let i=22;i>=0;i--)mask.lineTo(rand(i+87)*13,i*15);
    mask.closePath();c.clip(mask);
    box(0,0,len,h,K);box(0,6,len,12,P);box(0,13,len,5,Y);
    box(0,25,len,10,dots(P,3,.94));
    box(0,38,len,h,B);box(0,38,len,h,dots(K,4,1.18));
    for(let i=-(offset+x)%124-124;i<len;i+=124){
      box(i,38,7,h,K);box(i+19,58,90,h,K);
      for(let k=0;k<3;k++){
        box(i+24+27*k,65,23,73,P);box(i+24+27*k,66,23,23,S);
        box(i+24+27*k,94,23,41,dots(B,4,1.3));
        box(i+24+27*k,143,23,60,P);
      }
    }
    if(broken)check(len-90,5,7,13,K);
    c.restore();
  }
  function fan(x,y,b,curb,extra){
    const s=curb?.65:extra?.76:1;
    at(x+sin(b*52)*1.5,y,-.012,s,()=>{
      box(-49,-67,99,68,K);box(-46,-64,92,59,P);box(-41,-61,85,53,R);
      box(-50,-71,103,8,K);box(-45,-70,93,4,Y);
      disc(-11,-34,27,K);disc(-11,-34,23,P);
      at(-11,-34,b*3,1,()=>{
        for(let j=0;j<4;j++)at(0,0,j*TAU/4,1,()=>shape('M0 0Q-17-17 3-21L6-7Z',K));
        disc(0,0,6,Y,2);
      });
      for(let i=0;i<5;i++)box(22,-55+9*i,16,4,K);
      for(let i=-1;i<2;i++)at(i*21,-79-sin(b*9+i)*4,.42*i,1,()=>line(0,0,0,-13,4,K));
    });
  }
  function board(w,x,unit,floor,p){
    const l=x(w.start)-.28*unit,r=x(w.end)+.12*unit;
    at(l,floor-307,0,1,()=>{
      const width=r-l;
      for(let i=0;i<2;i++){
        const q=i?.86*width:.17*width;box(q,170,12,151,K);box(q+3,170,3,145,P);
      }
      line(width*.17,193,width*.86,290,7,K);line(width*.86,193,width*.17,290,7,K);
      box(9,9,width,186,K);box(0,0,width,186,P);box(6,6,width-12,174,B);
      box(6,6,width-12,174,dots(K,4,1.4));box(6,8,width-12,6,Y);
      for(let i=w.start;i<w.d;i++){
        const q=x(i)-l,yy=signY(w,i)+265;
        if(p.stamps.some(s=>s.wall&&s.b===i)){
          burst(q,yy,86,R);fruit(q,yy,52,i*.5);
          for(let j=0;j<6;j++)disc(q+rand(j)*115-57,yy+rand(j+57)*117-58,rand(j)*6,Y);
        }else{
          disc(q,yy,40,dots(P,4,1.42),3,P);
          at(q,yy,-.2,1,()=>shape('M-27-6H27A27 27 0 0 1-27-6Z',Y,3,P));
        }
      }
      shape('M0 186V129L56 186Z',Y,3);shape('M0 129L56 186 43 140Z',P,3);
      check(width-76,152,9,8,P);
    });
  }
  function wire(w,x,floor,p){
    const left=x(w.start),right=x(w.end);
    for(const end of [left,right]){
      box(end-4,floor+16,8,232,K);box(end-18,floor+17,36,7,K);
    }
    const cable=new Path2D();
    for(let i=0;i<=64;i++){
      const b=w.start+(w.end-w.start)*i/64;
      cable.lineTo(x(b),floor+cableY(w,b));
    }
    shape(cable,null,14,P);shape(cable,null,9,K);shape(cable,null,3,Y);
    for(let i=w.d+1;i<w.e;i++){
      const q=x(i),y=floor+cableY(w,i);
      disc(q,y,14,P,4);disc(q,y,6,Y,2);
      if(p.stamps.some(s=>!s.wall&&s.b===i)){
        for(let j=-1;j<=1;j++)fruit(q+j*48,y+50,22,i+j);
      }
    }
    at(right,floor+15,-.25,1,()=>{
      box(-18,-50,36,66,K);
      for(let i=0;i<4;i++)at(0,-41+i*15,-.34,1,()=>box(-21,-5,42,8,R));
      star(0,-62,11+6*sin(p.b*12),Y);
    });
    for(const mark of new Set([w.d,w.late]))at(x(mark),floor-58+5*sin(p.b*5),0,1,()=>{
      shape('M-17-16L0 0 17-16V0L0 17 -17 0Z',Y,3);
    });
  }
  function hook(h,x,y,p){
    const t=p.b-h.b;
    at(x,y-362,sin(t*2)*.19,1,()=>{
      box(-6,0,12,194,K);box(-26,-6,52,14,K);
      box(-48,177,96,96,K);box(-42,183,84,84,R);
      for(let j=0;j<4;j++)shape('M'+(-42+j*21)+' 267l10 21 11-21Z',K);
      shape('M-26 206L0 230 26 206V228L0 254 -26 228Z',P,4);
    });
    box(x-43,y-8,86,7,R);
  }
  function shutter(h,x,floor,p){
    const t=p.b-h.b;
    // The striped edge descends on the pickup, then retracts before takeoff.
    const close=clamp((t+1.15)*1.15)*clamp(-t/.34+1);
    const bottom=floor-121-205*(1-close)**2;
    const top=floor-418;
    c.save();c.beginPath();c.rect(x-40,top,80,320);c.clip();
    box(x-8,top,16,bottom-top,K);
    at(x,bottom,0,1,()=>{
      box(-32,-225,64,225,K);
      box(-27,-220,54,185,R);
      for(let i=0;i<6;i++){
        box(-27,-218+i*30,54,6,P);
        box(-27,-213+i*30,54,12,dots(K,3,.95));
      }
      box(-37,-32,74,32,K);
      for(let i=0;i<4;i++)at(-23+16*i,-16,.4,1,()=>box(-4,-13,8,26,Y));
      fruit(0,-87,24,t*2);
    });
    c.restore();
    box(x-40,top-5,80,11,K);
    if(t<0)star(x,floor-88,11+7*sin(t*12),R);
  }
  function drawTrail(p,x,floor){
    const tail=new Path2D();
    let active=false;
    for(const a of p.trail){
      const age=p.b-a.b;
      if(a.state==='bail'||age>2.6){active=false;continue;}
      const xx=x(a.b)-23,yy=floor+a.y-12+sin(age*5)*age*8;
      if(active)tail.lineTo(xx,yy);else tail.moveTo(xx,yy);
      active=true;
    }
    if(p.b<p.until){
      c.save();c.translate(0,-29);shape(tail,null,44,dots(B,4,1.6));c.translate(0,52);shape(tail,null,32,R);c.restore();
    }
    shape(tail,null,13,K);shape(tail,null,9,Y);shape(tail,null,2,P);
    for(const f of p.effects){
      const age=p.b-f.b;if(age>1)continue;
      const xx=x(f.b),yy=floor+f.y;
      c.save();c.globalAlpha=1-age;
      if(['bail','seal','paint','drive'].includes(f.type)){
        burst(xx,yy-35,86*(.45+age),f.type==='bail'?R:Y);
        burst(xx+6,yy-30,98*(.45+age),dots(K,4,1.7));
      }
      for(let i=0;i<13;i++){
        const a=rand(i)*TAU,length=(25+86*rand(i+3))*age;
        const px=xx+cos(a)*length,py=yy-Math.abs(sin(a))*length+age*age*27;
        if(i%2)star(px,py,4+8*(1-age),i%3?Y:K);
        else disc(px,py,rand(i+1)*6+1,f.type==='bail'?K:R);
      }
      c.restore();
    }
  }
  function meter(sdk,p,phase,progress){
    const size=Math.max(.66,Math.min(1.3,W/1200,H/630));
    c.save();c.setTransform(ratio,0,0,ratio,0,0);
    const x=W*.036, y=H*(H<520?.17:.13);
    at(x,y+Math.max(56,Math.min(101,W*.061+5)),0,size,()=>{
      for(let i=0;i<9;i++)at(i*15,0,.21,1,()=>{box(0,0,12,18,K);box(2,2,8,14,sdk.health>i*12?R:P);});
      at(26,70,-.16,1,()=>{
        box(-23,-27,46,63,K);box(-20,-24,40,56,p.b<p.until?R:B);box(-10,-37,20,10,K);box(-7,-35,12,6,Y);
        fruit(0,5,26,p.b<p.until?p.b:0,p.b<p.until?6:p.gauge);
        if(p.gauge===6||p.pending||p.b<p.until)star(30,-25,14+sdk.beatPulse*6,Y);
      });
      for(let j=0;j<p.wet;j++)disc(68,39+j*10,4,Y,1.5);
    });
    const width=W*.24,left=W*.37,top=H*.059;
    if(W>800){
      line(left,top,left+width,top,3,K);
      line(left,top,left+width*progress,top,5,R);
      [0,.22,.48,.78].forEach((n,i)=>disc(left+width*n,top,6,i<phase?Y:P,2));
      fruit(left+progress*width,top,12+sdk.beatPulse*2,p.b);
    }else{
      for(let i=0;i<4;i++)disc(W-20-i*17,y,6,phase>=4-i?Y:P,2);
    }
    c.restore();
  }
  function play(sdk,course,p,audio){
    reset();
    const {tier,progress}=sdk.getIntensityPhase(),sec=sdk.getCurrentSection();
    const s=Math.min(H/720,W/870),w=W/s,h=H/s;
    const floor=h>900?h*.59:h*.714,unit=153*course.scale.speedMult;
    const player=w*.267, x=b=>player+(b-p.b)*unit;
    c.scale(s,s);
    sky(sdk,p,tier,sec,audio,w,h,floor,unit);
    const shake=clamp(1-(p.b-p.smear)*2.6);
    c.translate(shake*sin(p.b*94)*10,shake*cos(p.b*112)*8);
    for(const f of course.walls)if(x(f.end)>-150&&x(f.start)<w+150)board(f,x,unit,floor,p);
    let left=-80;
    for(const g of course.gaps){
      if(x(g.end)<-80||x(g.start)>w+80)continue;
      roof(left,x(g.start),floor,h-floor,p.b*unit,true);left=x(g.end);
    }
    roof(left,w+90,floor,h-floor,p.b*unit,false);
    for(const w1 of course.wires)if(x(w1.end)>-69&&x(w1.start)<w+70)wire(w1,x,floor,p);
    for(const o of course.hazards){
      const xx=x(o.b);if(xx<-120||xx>w+120)continue;
      if(o.type==='shutter')shutter(o,xx,floor,p);
      else if(o.type==='bracket')hook(o,xx,floor,p);
      else if(o.type!=='gap'&&o.type!=='post'){
        if(o.extra&&course.gapAt(o.b)){
          box(xx-12,floor,24,h-floor,K);box(xx-7,floor,14,h-floor,R);
          box(xx-7,floor,14,h-floor,dots(K,4,1.6));
        }
        fan(xx,floor,p.b,o.type==='curb',o.extra);
      }
    }
    for(const m of course.moves){
      const q=x(m.a);if(m.key!=='leap'||q<-50||q>w+50)continue;
      const cable=course.wires.find(v=>v.e===m.a);
      at(q,floor+(cable?cableY(cable,m.a):0)-9,0,1,()=>{
        shape('M-31 6L0-21 31 6Z',Y,4);
        shape('M-20-18L0-36 20-18',null,6,K);
      });
    }
    drawTrail(p,x,floor);
    const ground=p.state==='roof'||p.state==='rescue',grind=p.state==='wire';
    if(p.state==='rescue')at(player,floor+p.y,0,1,()=>{
      shape('M-97 0L93 0 -49 52 -42 28Z',P,4);
      shape('M-42 28L93 0 -14 31 -49 52Z',Y,3);
    });
    const crouch=ground?clamp(1-(p.b-p.land)*3)*.21+sdk.beatPulse*.06:0;
    let y=floor+p.y;
    if(p.state==='bail'&&p.b<p.freeze)y=floor+p.effects.findLast(e=>e.type==='bail').y;
    const zoom=1+clamp(1-(p.b-p.land)*4)*.06;
    at(player,y,p.state==='bail'?Math.min(2.6,(p.b-p.smear)*4):0,zoom,()=>{
      c.scale(1+crouch*.5,1-crouch);
      if(p.b<p.protected)c.globalAlpha=.63+.3*sin(p.b*34);
      const base=ground?587:grind?557:p.state==='wall'?608:545;
      const size=.257;
      rider(c,-350*size,-base*size,size,p.state,p.b*Math.PI,p.state==='dive'?.82:0);
    });
    for(let i=0;i<sdk.riskMultiplier;i++){
      const dist=(p.b*2.1+i*.33)%1;
      star(player-55-dist*110,y-9-dist*32+12*sin(i*5),7+5*(1-dist),i%2?P:Y);
    }
    if(grind)for(let i=0;i<14;i++){
      const a=(p.b*3+rand(i))%1;
      line(player-30-a*84,y-a*48*rand(i+31),player-10-a*84,y-a*44*rand(i+31),3,i%3?Y:P);
    }
    if(p.b>150){
      const f=clamp((p.b-150)/3);
      at(w,0,0,1,()=>shape('M0 0H-'+w*f+'L0 '+h*f+'Z',S,3));
    }
    meter(sdk,p,tier,progress);
  }
  return {resize,cover,play};
}
