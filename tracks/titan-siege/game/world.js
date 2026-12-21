// Stone, light and silhouettes. The pass is drawn in a 1600 x 900 composition.
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,f)=>a+(b-a)*f;
const {sin,cos,PI}=Math;
function rng(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function canvas(w,h) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  return c;
}
export function drawTitle(canvas) {
  const c=canvas.getContext('2d'), r=rng(883);
  c.scale(4,4);
  c.fillStyle='#ece6db';
  // Hand-cut capitals with the shield's inverted chevron in the A.
  const glyphs=[
    'M0 121L20 0H58L78 121H50L47 97L39 90L31 97L28 121ZM33 77L39 71L45 77L39 22Z',
    'M86 0H151V23H113V48H145V71H113V98H151V121H86Z',
    'M175 0H220L235 15V42H208V24H189V97H208V75H199V54H235V107L221 121H175L161 107V14Z',
    'M247 0H274V121H247Z',
    'M300 0H345L359 14V39H332V23H313V42L359 68V106L344 121H300L286 107V80H313V98H332V81L286 55V14Z'
  ];
  c.save();
  c.scale(400/359,1);
  for (const d of glyphs) c.fill(new Path2D(d),'evenodd');
  c.restore();
  c.globalCompositeOperation='destination-out';
  for (let i=0;i<13500;i++) {
    const x=r()*400,y=r()*121, w=r()**4*1.5;
    c.fillStyle='rgba(0,0,0,'+(r()**2*.68)+')';
    c.fillRect(x,y,w+.1,r()*.58+.07);
  }
  for (let i=0;i<80;i++) {
    const x=r()*400,y=r()*121;
    c.beginPath(); c.moveTo(x,y); c.lineTo(x+r()*12,y-r()*6); c.lineTo(x-1,y+1);
    c.fillStyle='#0005'; c.fill();
  }
  c.globalCompositeOperation='source-over';
  c.fillStyle='#f5a344';
  c.font='bold 42px "DIN Condensed","Arial Narrow",sans-serif';
  const line='OF THE LAST RANK';
  const gap=4, m=c.measureText(line);
  c.translate(0,170);
  c.scale(400/(m.width+gap*(line.length-1)),33/(m.actualBoundingBoxAscent||32));
  for (const a of line) { c.fillText(a,0,0); c.translate(c.measureText(a).width+gap,0); }
}

export function createWorld(screen,palette,analysis) {
  const view=screen.getContext('2d',{alpha:false});
  let c=view;
  const {obsidian:ink, boneChalk:bone, moltenGold:gold, crimsonCore:red}=palette;
  let dpr, w,h,unit,ox,oy,portrait,menu,heroX,ground,sky,veil,spur,grain;
  let sparks=[], layers={}, elapsed=0, lastHeroY=0, target=[1180,490], paintedTime=-1;
  const path=p=>{
    c.beginPath(); c.moveTo(p[0],p[1]);
    for (let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
  };
  function poly(fill,...p) { path(p); c.closePath(); c.fillStyle=fill; c.fill(); }
  function line(color,width,...p) { path(p); c.strokeStyle=color; c.lineWidth=width; c.stroke(); }
  function disc(x,y,r,color) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,2*PI); c.fill();
  }
  function grad(x,y,x1,y1,...colors) {
    const a=c.createLinearGradient(x,y,x1,y1);
    colors.forEach((s,i)=>a.addColorStop(i/(colors.length-1),s));
    return a;
  }
  function glow(x,y,r,color) {
    const a=c.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,color); a.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=a; c.fillRect(x-r,y-r,2*r,2*r);
  }
  function layer(x,y,width,height,draw,res=1.4) {
    const prev=c, img=canvas(Math.ceil(width*res),Math.ceil(height*res));
    c=img.getContext('2d');
    c.scale(res,res); c.translate(-x,-y);
    draw(); c=prev;
    return ()=>c.drawImage(img,x,y,width,height);
  }
  function facet(fill,edge,...coords) {
    poly(fill,...coords);
    if (edge) line(edge,1.8,...coords.slice(0,6));
  }
  // Fractal turbulence is baked once, in the same coordinates as the sun.
  function atmosphere() {
    const r=rng(905);
    const img=canvas(1024,640), ctx=img.getContext('2d');
    const pixels=ctx.createImageData(img.width,img.height);
    const n=Float32Array.from({length:65536},r);
    function noise(x,y) {
      const i=(x|0)+256*(y|0), dx=smooth(x%1),dy=smooth(y%1);
      return mix(mix(n[i&65535],n[(i+1)&65535],dx),mix(n[(i+256)&65535],n[(i+257)&65535],dx),dy);
    }
    for (let j=0;j<640;j++) for (let i=0;i<1024;i++) {
      const x=i/120,y=(j+i*.22)/51;
      let v=0;
      for (let f=1;f<96;f*=2) v+=(noise(x*f,y*f)-.5)/Math.pow(f,.72);
      const k=(j*1024+i)*4;
      pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=v>0?255:0;
      pixels.data[k+3]=Math.abs(v)*113;
    }
    ctx.putImageData(pixels,0,0);
    return img;
  }
  const clouds=atmosphere();
  function skyArt() {
    const r=rng(517);
    const sx=menu?1050:805, sy=menu?392:445, rad=menu?309:312;
    c.fillStyle=grad(0,-90,0,900,'#0a0a0e','#393439','#9f8870','#645243','#17151a');
    c.fillRect(-900,-1000,3400,3000);
    glow(sx,sy,715,'#ffb3499c');
    // An eroded solar disk and its inscribed outer rim.
    disc(sx,sy,rad,grad(0,sy-rad,0,sy+rad,'#eb9736','#ffc36c','#ffdf9c','#bc6124'));
    for (const off of [9,28,31]) {
      c.beginPath(); c.arc(sx,sy,rad+off,0,2*PI);
      c.strokeStyle=off===9?'#ffcd7c95':'#ffcd7c4d'; c.lineWidth=off===28?1.6:1; c.stroke();
    }
    for (let i=0;i<120;i++) {
      const a=i*PI/60, k=rad+28;
      line('#ffcd7c88',i%5?1:2,sx+k*cos(a),sy+k*sin(a),sx+(k-(i%5?4:14))*cos(a),sy+(k-(i%5?4:14))*sin(a));
    }
    c.save();
    c.globalCompositeOperation='overlay'; c.drawImage(clouds,-400,-330,2400,1500);
    c.globalCompositeOperation='source-over'; c.globalAlpha=.58; c.drawImage(clouds,-320,-110,2200,1220);
    c.restore();
    for (let i=0;i<2200;i++) {
      const x=sx-rad+r()*rad*2,y=sy-rad+r()*rad*2;
      if (Math.hypot(sx-x,sy-y)<rad) line('#8c421f27',r()*1.7,x,y,x+r()**6*45,y-r()*1.4);
    }
    // Ruined basalt needles puncture several receding ridgelines.
    for (let z=0;z<4;z++) {
      const base=550+z*90;
      const fill=['#816652','#584843','#342f31','#201f24'][z];
      const ridge=[];
      for (let x=-900;x<2500;x+=7) {
        const y=base-Math.abs(x-sx)*(.26+z*.043)+sin(x*.014+z)*33+sin(x*.033)*12+r()*23;
        ridge.push(x,y);
        if (r()<.09) {
          const a=r()**2*157+22,b=4+r()*36;
          poly(fill,x-b,y+25,x-b*.6,y-a,x+3,y-a-4,x+b*.5,y+32);
          line('#f4ca962f',2,x-b*.6,y-a,x+3,y-a-4,x+b*.43,y+14);
        }
      }
      poly(fill,...ridge,2600,1400,-900,1400);
      c.fillStyle=grad(0,base-210,0,base+80,'#edbf8a00','#efbf8755');
      c.fillRect(-800,base-210,3200,500);
    }
    glow(sx,678,440,'#ffbb5c9e');
    for (let i=0;i<180;i++) {
      const x=r()*1900-150, y=405+r()*310;
      poly('#ffe3b316',x,y,x+r()*320,y-10,x+43,y+4);
    }
    // Tiny birds establish scale against the sun.
    for (let i=0;i<17;i++) {
      const x=sx-305+r()*224,y=302+(sx-x)*.25+r()*82, b=r()*6+2;
      poly('#21191ac4',x-b,y-b*.6,x,y,x+b,y-b*.8,x+1,y+1.6);
    }
  }
  function rockTexture(x,y,w,h,seed) {
    const r=rng(seed);
    for (let i=0;i<w*h/200;i++) {
      const px=x+r()*w,py=y+r()*h,a=r()**4*70+1;
      poly(r()<.5?'#e2b27812':'#0504063d',px,py,px+a*.32,py-a,px+1+r()*3,py-1);
    }
  }
  function ledge() {
    const r=rng(806), end=heroX+106;
    poly('#08080a',-900,617,heroX-399,684,heroX-219,672,heroX-110,696,
      end,700,end-19,733,end-84,750,end-64,810,end-159,858,end-196,1260,-900,1300);
    c.save(); c.clip();
    for (let i=0;i<62;i++) {
      const x=end-r()*1000,y=694+r()*33,l=25+r()*228;
      poly(i%2?'#141316':'#0e0e10',x-36,y,x,y-8,x-l*.28,y+l,x-l*.44-15,y+l+25);
      line('#45373599',1.4,x-34,y+4,x,y-8,x-l*.28,y+l*.66);
    }
    rockTexture(end-1000,715,1000,340,377);
    c.restore();
    for (let x=heroX-760;x<end-13;) {
      const b=11+r()**2*59, y=700-r()*(x>heroX-90?4:16);
      poly('#141315',x,718,x+2,y,x+b-6,y-2,x+b,y+2,x+b-3,718);
      line('#ffc77d95',1.7,x+2,y,x+b-6,y-2);
      x+=b-3;
    }
    for (let i=0;i<37;i++) {
      const x=heroX-110-r()*475,l=r()*51;
      poly('#141215',x,700,x-l*.7,695-l,x+4,700);
    }
    // Abandoned spears and battle pennants behind the defender.
    for (const [x,len,lean] of [[heroX-297,143,-43],[heroX-323,212,-11],[heroX-364,103,22],[heroX-258,75,-26]]) {
      line('#0b0a0c',4,x,696,x+lean,696-len);
      poly(ink,x+lean-5,700-len,x+lean*1.18,670-len,x+lean+5,696-len);
      if (len>150) poly(ink,x+lean,705-len,x-77,719-len,x-113,712-len,x-170,744-len,x-118,730-len,x-78,754-len,x+lean,749-len);
    }
  }
  function buildTerrain() {
    sky=layer(-850,-640,3300,2150,skyArt,.86);
    spur=layer(-850,420,heroX+1070,920,ledge,1.15);
    veil=layer(-800,-480,3200,2000,()=>{
      c.fillStyle=grad(0,-38,0,250,'#08080ae0','#08080a00');
      c.fillRect(-800,-480,3200,730);
      c.fillStyle=grad(0,686,0,866,'#08080a00','#08080aef');
      c.fillRect(-800,686,3200,840);
      if (menu && !portrait) {
        c.fillStyle=grad(215,0,874,0,'#08080aff','#08080af7','#08080aba','#08080a00');
        c.fillRect(-800,-480,1800,2000);
      }
    },.62);
  }
  function buildTitan() {
    layers.torso=layer(-430,-140,1120,1000,()=>{
      // The back and distant shoulder.
      facet('#1b191a','#b5854b',-347,221,-299,46,-201,15,-139,80,-50,181,-50,478,-320,452);
      facet('#302a26','#ffd083',-316,88,-297,16,-268,9,-260,120,-342,224);
      facet('#161519','#86694b',-275,172,-205,-7,-142,10,-130,189);
      poly('#0c0b0e',-354,197,-223,86,-99,104,164,-14,418,7,570,376,540,848,-193,848,-303,486);
      for (let i=0;i<6;i++) {
        const x=220+i*63,y=-26+Math.abs(i-3)*27;
        facet(i%2?'#211f21':'#141417','#695544',x-130,242,x,y,x+45,y-26,x+86,y+72,x+50,321);
      }
      // Stacked weight-bearing collar and fluted cuirass.
      for (let i=0;i<5;i++) {
        const y=139+i*59;
        facet('#1f1d1e','#4e4036',-267,y-14,-205,y-51,-54,y+20,-38,y+100,-218,y+43);
        facet('#131216','#473c35',-222,y-23,-49,y+40,102,y-18,288,y-100,265,y-45,-24,y+111,-172,y+64);
        facet('#242122','#897050',-10,y+42,188,y-60,286,y-72,155,y+47,5,y+92);
        poly('#08080a',-8,y+73,189,y-34,126,y+24,-1,y+96);
      }
      for (let i=0;i<7;i++) {
        const x=64+i*51;
        facet(i%2?'#131316':'#1e1c1e','#443b34',x,421,x+91,274,x+125,270,x+36,735,x-35,843);
      }
      // Near pauldron, broken into a fan of great stone blades.
      facet('#141317','#b47a41',140,161,234,-10,332,-62,490,-9,618,221,384,366,231,301);
      facet('#272426','#645549',168,109,234,-10,332,-62,260,47);
      facet('#332d29','#c48241',147,168,169,108,259,46,208,185);
      facet('#100f12','#493b30',218,184,270,32,349,-53,361,118,313,285);
      facet('#222022','#48403d',278,268,374,20,439,-2,439,132,338,305);
      for (let i=0;i<4;i++) {
        const y=276+i*77;
        facet(i%2?'#19181b':'#111114','#473c34',262,y-35,343,y-85,482,y-102,569,y+38,335,y+93);
        poly('#242123',274,y-30,344,y-81,400,y-83,332,y+32);
        line('#84603b',2,287,y-36,343,y-69,408,y-81);
      }
      const cracks=[ [162,166,204,110,199,87,246,47,234,72,251,85],
        [324,269,359,233,351,211,395,177,394,146,427,118],
        [-249,144,-218,197,-223,214,-197,233,-190,279],
        [69,356,105,362,128,333,147,341,191,291] ];
      for (const p of cracks) { line('#713913',6,...p); line('#ffb749',1.8,...p); }
      rockTexture(-235,136,780,560,731);
    });
    layers.head=layer(-260,-261,500,520,()=>{
      // Brow, crown teeth and mask. Its longer cheek points toward the pass.
      facet('#0b0a0d','#e3a35e',-185,-81,-138,-153,-48,-185,78,-160,151,-114,157,24,86,147,-27,204,-136,160,-173,92,-210,29);
      const blades=[
        [-192,-36,-192,-183,-149,-147,-122,-32],
        [-159,-118,-124,-225,-76,-198,-100,-46],
        [-88,-98,-15,-252,20,-196,-18,-83],
        [0,-90,86,-228,123,-177,69,-34],
        [66,-34,179,-168,198,-110,136,17]
      ];
      for (const [x,y,a,b,d,e,f,k] of blades) {
        facet('#19191c','#ce8c44',x,y,a,b,d,e,f,k);
        poly('#37302b',x,y,a,b,mix(a,d,.28),mix(b,e,.36));
        poly('#0c0b0e',x+13,y+10,d,e,f,k+23);
      }
      facet('#292628','#b78352',-180,-60,-140,-145,-35,-164,71,-124,125,-64,43,-7,-86,63);
      poly('#151417',-145,-130,-56,-156,35,-130,-59,-111,-103,-42);
      facet('#131216','#50443c',-104,-47,39,-129,124,-84,92,12,-62,84);
      // The eye socket is cut beneath a massive overhanging lintel.
      facet('#09080a','#876548',-216,18,-204,-11,-128,-68,-50,-28,54,-48,116,28,23,98,-118,94);
      facet('#38312b','#ffd489',-219,-3,-178,-62,-120,-82,-66,-48,-163,-17,-206,18);
      facet('#211f20','#815f40',-151,4,-96,-71,10,-129,-30,-58,-62,31,-129,68);
      facet('#302927','#af7a42',-134,48,-62,-33,56,-55,115,-48,-13,5);
      poly('#0e0d10',-127,53,15,-11,108,-30,60,6,-75,52);
      facet('#161518','#523f32',-194,55,-170,27,-132,65,-120,113,-153,146,-174,115);
      facet('#42372d','#f7b454',-200,77,-168,5,-147,37,-160,96);
      poly('#161315',-199,77,-160,94,-148,43,-136,111,-169,108);
      facet('#272426','#92633a',-117,89,-25,44,57,18,13,117,-78,194,-123,164);
      facet('#111013','#514136',-123,110,1,54,52,38,-8,121,-85,189,-109,157);
      facet('#272222','#9c7449',-159,113,-123,113,-92,165,-60,199,-117,221,-154,190);
      for (let i=0;i<5;i++) {
        const x=-159+i*17,y=121-i*3;
        facet('#171619','#705038',x,y,x+10,y-5,x+17,y+42,x+8,y+68,x+2,y+57);
      }
      facet('#151418','#786049',13,70,106,-55,142,-81,129,28,48,123,-67,188);
      facet('#272426','#946434',88,40,160,-79,177,-61,144,57,72,124);
      line('#d47d2d',2,-32,-160,-47,-132,-77,-111,-68,-98,-99,-55,-101,-28);
      line('#ffca75',1.6,-218,-3,-184,-54,-174,-54,-162,-69);
      line('#aa6a37',2,38,29,10,54,6,83,-15,91,-50,148);
      line('#df8c35',1.8,102,-17,90,6,110,14,101,50,136,25);
      rockTexture(-152,-109,258,258,3921);
    },1.65);
    layers.fist=layer(-182,-175,399,349,()=>{
      facet('#151419','#6f5946',-154,-36,-91,-104,37,-152,177,-96,184,-3,104,106,-32,137,-138,94);
      for (let i=0;i<4;i++) {
        const x=-161+i*62,y=-9-Math.sin(i*.98)*32;
        facet('#272327','#896744',x,y,x+21,y-45,x+65,y-57,x+77,y+18,x+25,y+69,x+5,y+54);
        facet('#100f12','#493829',x+5,y+23,x+68,y+9,x+70,y+66,x+46,y+119,x+13,y+111,x-2,y+89);
        line('#4c4033',3,x+6,y+76,x+55,y+57);
      }
      facet('#1d1c20','#70553d',-144,-48,-42,-113,60,-120,4,-61,-91,-17);
      rockTexture(-116,-60,202,133,47);
    });
  }
  function resize() {
    w=innerWidth; h=innerHeight; dpr=Math.min(devicePixelRatio||1,2,3200/w);
    screen.width=Math.round(w*dpr); screen.height=Math.round(h*dpr);
    portrait=w<=h;
    menu=null;
    const noise=canvas(210,210), ctx=noise.getContext('2d'), rand=rng(302);
    const data=ctx.createImageData(210,210);
    for (let i=0;i<data.data.length;i+=4) {
      const v=rand()>.5?255:0;
      data.data[i]=data.data[i+1]=data.data[i+2]=v;
      data.data[i+3]=rand()*17;
    }
    ctx.putImageData(data,0,0);
    grain=c.createPattern(noise,'repeat');
  }
  function layout(home) {
    menu=home;
    heroX=menu?821:352;
    ground=700;
    if (portrait) {
      unit=menu?Math.min(w/895,h/1560):Math.min(w/1410,h/1040);
      ox=w*.5-(menu?1070:801)*unit;
      oy=(menu?h*.24:h*.47)-420*unit;
    } else {
      unit=Math.min(w/1550,h/855);
      ox=w*.5-800*unit;
      oy=h*.5-450*unit;
    }
    buildTerrain();
  }
  function shield(x,y,a,scale,bright,echo=false) {
    c.save(); c.translate(x,y); c.rotate(a); c.scale(scale,scale);
    const light=bright?'#ffcf75':bone;
    if (bright) glow(0,0,70,'#ff991f77');
    c.scale(.65,1);
    disc(0,0,36,light); disc(-2,0,33,ink); disc(0,0,30,echo?'#352317':'#363134');
    disc(-1,0,27,ink);
    line(gold,1.8,-17,12,0,-18,17,12,0,2,-17,12);
    poly(light,0,-18,17,12,0,2);
    poly(gold,-5,9,0,7,5,9,0,18);
    for (let i=0;i<12;i++) disc(31*cos(i*PI/6),31*sin(i*PI/6),1.4,light);
    c.restore();
  }
  function lance(x,y,a,l,color) {
    const dx=cos(a),dy=sin(a);
    c.save(); c.translate(x,y); c.rotate(a);
    line('#110e0b',4,0,0,l,0);
    line(color,1.9,0,-1,l,-1);
    for (let i=0;i<4;i++) line(gold,2,l-24-i*4,-2,l-26-i*4,2);
    poly(color,l-23,-5,l+5,0,l-23,5,l-17,0);
    poly(gold,l-23,5,l+5,0,l-17,0);
    c.restore();
    return [x+dx*l,y+dy*l];
  }
  function warrior(g,t,time,beat) {
    const jump=g.h||0, parry=clamp(1-(t-g.guard)/.28), hit=clamp(1-(t-g.hurt)/.47);
    const recoil=clamp(1-(t-g.recoil)/.23), fire=clamp(1-(t-g.fire)/.31);
    const wind=sin(time*4);
    for (let i=0;i<g.echoes;i++) {
      c.save(); c.globalAlpha=.9-i*.15;
      const x=heroX-67-i*49;
      lance(x-38,ground-3,-1.15,124,'#ffbc58');
      shield(x,ground-33,-.14,.85,true,true);
      c.restore();
    }
    lastHeroY=ground-jump*151;
    c.save(); c.translate(heroX-hit*46-recoil*15,lastHeroY);
    const s=menu?1.27:1;
    c.scale(s,s);
    c.rotate(-hit*.42+jump*.08);
    c.scale(1+.08*recoil,1-.11*recoil+.04*jump);
    const crouch=recoil*9+parry*4+beat*1.8;
    // A wind-torn mantle streams from the neck, with a second loose tail.
    const by=-87+crouch;
    poly('#9b4013',-3,by,-39,by+10,-75,by+7+6*wind,-112,by+21,-149,by+23+5*wind,-108,by+27,-88,by+26,-124,by+39,-77,by+28,-41,by+27,-10,by+20);
    poly(gold,-2,by,-34,by+3,-67,by-4+5*wind,-85,by-3+4*wind,-115,by+7,-152,by+3+6*wind,-133,by+11,-101,by+12,-78,by+8+5*wind,-39,by+18,-7,by+14);
    line('#ffce74',1.7,-2,by,-34,by+3,-69,by-4+5*wind,-83,by-3+4*wind,-113,by+7);
    // Planted legs with chalk greaves.
    const back=-36+23*jump, front=27+10*fire, foot=-jump*24;
    poly('#0b090a',-14,-48+crouch,4,-41+crouch,-14,-21,back+5,foot-6,back+13,foot,back-8,foot,-25,-28);
    poly(bone,back+1,foot-6,-25,-27,-14,-27,back+7,foot-10);
    poly('#141217',-4,-44+crouch,12,-44+crouch,front,-25,front+1,-7,front+14,0,front-6,0,front-12,-21,-5,-29);
    poly(bone,front-12,-22,front,-26,front+1,-7,front+12,-1,front-2,-4);
    c.translate(0,crouch);
    poly('#111014',-10,-86,9,-88,20,-69,6,-53,16,-35,-22,-40,-33,-31,-18,-57,-25,-72);
    poly(bone,-13,-82,4,-86,11,-63,-5,-55,-15,-56,-22,-72);
    poly('#8b8173',-17,-74,-7,-62,5,-62,-2,-53,-16,-55);
    poly(ink,-25,-46,8,-54,18,-39,-8,-33,-30,-39);
    for(let i=0;i<4;i++) line('#b09b80',2,-17+7*i,-49,-23+8*i,-39);
    const arm=-72+fire*4;
    if (fire<.55) {
      const a=menu?-1.08:-.49-jump*.24+parry*.21;
      const tip=lance(-20-76*cos(a),arm-76*sin(a),a,menu?196:183,bone);
      glow(...tip,12+beat*15,'#ffd782bc');
      line(bone,1,tip[0]-8,tip[1],tip[0]+8,tip[1]);
    }
    poly(bone,-9,-83,-25,-78,-28,-66,-17,-62,-12,-70,-2,-70);
    if (fire>.25) line(bone,8,-13,-81,14,-78,50,-94);
    // Crest and visor.
    poly('#151315',-12,-84,-12,-104,-4,-111,8,-110,16,-102,11,-82,3,-77);
    poly(bone,-10,-90,-10,-103,-2,-110,10,-107,17,-99,3,-97,0,-82,-4,-88);
    poly(bone,8,-98,16,-98,14,-87,11,-92);
    poly(gold,-10,-106,-6,-117,-20,-123,-39,-115,-54,-102,-38,-109,-44,-103,-22,-112,-8,-111);
    line('#ffb03d',3,-14,-85,5,-82,9,-85);
    shield(24+parry*11,-57-parry*19,.13-parry*.3,1+parry*.12,parry>.1);
    c.restore();
  }
  function shatter(g,t) {
    // Halves tumble away along the seam while the next plate is exposed.
    const age=t-g.broken;
    if (age<0 || age>.85) return;
    for (const side of [-1,1]) {
      c.save();
      c.translate(target[0]+side*age*294,target[1]-age*320+age*age*910);
      c.rotate(side*age*3.4);
      c.scale(side,1);
      c.globalAlpha=clamp((.85-age)*3);
      facet('#1a181a','#dea158',1,-63,58,-45,106,-11,71,28,17,53,-14,22,8,6,-7,-17);
      poly('#392e28',1,-63,58,-45,106,-11,32,-27);
      line('#fd9f33',3,1,-63,-7,-17,8,6,-14,22,17,53);
      c.restore();
    }
  }
  function bolt(x,y,x1,y1,color,width,seed) {
    const r=rng(seed),pts=[x,y];
    for (let i=1;i<16;i++) {
      const d=i/16;
      pts.push(mix(x,x1,d)+(r()-.5)*13,mix(y,y1,d)+(r()-.5)*20);
    }
    pts.push(x1,y1);
    line(color+'65',width*4,...pts); line(color,width,...pts);
  }
  function jaws(g,t,open,pulse) {
    const [x,y]=target;
    c.save(); c.translate(x,y);
    const heart=!g.teeth;
    const hot=open>.88, b=heart?50:39;
    const light=hot?'#ffdf87':gold;
    glow(0,0,110+open*95,hot?'#ff8a00dc':'#fb770337');
    poly('#09080a',-119,0,-43,-87,18,-107,109,-33,99,22,16,99,-74,70);
    for (const dir of [-1,1]) {
      c.save(); c.scale(1,dir);
      const layers=Math.ceil(g.teeth/4);
      for (let i=layers-1;i>=0;i--) {
        const y=open*32+i*16;
        facet(i?'#141215':'#282529','#766049',-111,y,-53,y+34,9,y+25,92,y-5,58,y+34,4,y+69,-68,y+54);
        line(i?'#493d32':'#b97637',2,-99,y+6,-54,y+34,9,y+25,92,y-5);
      }
      c.restore();
    }
    if (open>.03 || heart) {
      const k=(.27+.73*open)*(1+pulse*.08);
      c.save(); c.scale(k,k);
      poly(light,0,-b,b*.74,0,0,b,-b*.74,0);
      poly('#55270e',0,-b*.7,b*.48,0,0,b*.7,-b*.48,0);
      poly(hot?'#fff9db':gold,0,-b*.46,b*.25,0,0,b*.46,-b*.25,0);
      if (hot) {
        poly('#ffe8b3',-154,0,-8,-3,134,0,-5,3);
        glow(0,0,44,'#fff8cce6');
      }
      c.restore();
    } else line('#df8533',2,-69,0,-41,-5,-12,2,5,-6,38,-5,74,-13);
    if (!heart) for (let i=0;i<4;i++) {
      const x=(i-1.5)*22,y=77+open*28;
      poly(i<(g.teeth-1)%4+1?'#e7d7b7':'#0c0b0e',x-6,y-6,x+7,y-8,x+2,y+7,x-4,y+10);
    }
    if (g.anchor && t-g.fire>.1) {
      const j=g.anchor;
      lance(-162,j*59,Math.atan2(-j*24,151),153,'#ffcd71');
    }
    c.restore();
  }
  function titan(g,t,time,audio) {
    const after=smooth((t-g.finale-.25)/4.2),fall=g.killed?after:0;
    const profile=smooth((t-analysis.sections[3].start)/1.1);
    const contact=clamp(1-(t-g.impact)/.34);
    const rock=g.events.find(e=>e.kind==='block' && t>=e.t-e.lead && t<e.t);
    const wave=g.events.find(e=>e.kind==='front' && t>=e.t-e.lead && t<e.t+.2);
    const opening=g.events.find(e=>e.kind==='open' && t>=e.t-e.lead && t<e.t+g.win+.21);
    let open=0;
    if (!menu && opening) {
      const dt=opening.t-t;
      open=dt>g.win?.83*smooth((opening.lead-dt)/(opening.lead-g.win)):dt>=-g.win?1:1-smooth((-dt-g.win)/.21);
    }
    const x=1230+profile*28+after*115+contact*9;
    const y=239+sin(time*1.55)*5+audio.beatPulse*3+fall*525+after*24;
    c.save(); c.translate(x,y);
    c.save(); c.rotate(fall*.4-open*.028); layers.torso(); c.restore();
    c.save();
    c.translate(-20-58*profile-open*12,menu?28:6);
    c.rotate(-.12+sin(time*.75)*.02-.12*profile-.26*fall);
    layers.head();
    const shine=(1-fall)*(.7+audio.beatPulse*.3);
    c.globalAlpha=shine;
    glow(-91,50,83,'#ff7700bd');
    poly('#ff951b',-127,51,-50,29,-78,52,-111,62);
    poly('#fff2bc',-123,52,-64,37,-89,50,-111,56);
    poly(gold,-183,25,-169,35,-180,42);
    line('#ffcb6e99',1.4,-180,70,-78,42,-34,26);
    c.restore();
    c.restore();
    target=[x-82-66*profile,y+275-open*13];
    jaws(g,t,open,audio.beatPulse);
    const lift=rock?sin(PI*clamp((rock.t-t)/rock.lead)):0;
    const drag=wave?clamp((wave.t-t)/wave.lead):0;
    const fx=1432-360*drag-134*lift+after*345;
    const fy=590-354*lift+fall*390;
    c.save(); c.translate(fx,fy); c.rotate(.12+lift*.52);
    layers.fist();
    if ((wave||rock) && !menu) {
      glow(-34,65,134,'#df29357b');
      line(red,4,-131,19,-83,47,-60,27,-39,51,-6,30,22,53,60,19);
    }
    c.restore();
    if (!menu) shatter(g,t);
  }
  function hazards(g,t) {
    for (const e of g.events) {
      const dt=e.t-t;
      if (e.kind==='open' || dt>e.lead || dt<-.29) continue;
      const p=clamp(1-dt/e.lead);
      const active=dt<=g.win;
      c.save(); c.globalAlpha=clamp(1+dt/.29);
      if (e.kind==='heel') {
        const raise=smooth(p*2.15)*(1-smooth((p-.79)/.21));
        const x=heroX+20+645*(1-smooth(p*1.45));
        const y=ground-487*raise-115*smooth(-dt/.27);
        c.globalAlpha*=smooth(p*6);
        const width=55+130*p;
        glow(heroX,ground,155*p,'#e5122888');
        poly('#950f1d',heroX-width,ground,heroX-65,ground-6,heroX+width,ground-1,heroX+55,ground+10);
        line(red,3,heroX-width,ground,heroX-5,ground-2,heroX+width,ground);
        c.translate(x,y);
        // Deeply foreshortened heel and greave descend over the entire spur.
        facet('#111015','#965139',-66,-28,-82,-420,65,-489,116,-22);
        facet('#232125','#78503d',-86,-158,-115,-420,-61,-436,-24,-217,-45,-110);
        facet('#181519','#65503c',-112,-110,-60,-173,111,-190,133,-76,89,-5,-136,-30);
        facet('#292427','#a24b36',-157,-21,-141,-77,-72,-125,54,-107,137,-49,144,1,-134,1);
        poly('#09090b',-156,-16,-104,-47,96,-44,142,-14,135,1,-140,1);
        for (let i=-3;i<=3;i++) {
          const x=i*38;
          line('#5b3834',3,x-8,-76,x+7,-58,x+4,-37,x+10,-9);
          poly(red,x-17,-12,x,-5,x+14,-17,x,0);
        }
        glow(-11,-14,139,'#f51128aa');
        line(active?'#ffb39e':red,5,-144,-2,-68,1,8,-3,135,1);
        for (let i=0;i<3;i++) {
          const b=(t*175+i*60)%180;
          if (y+b<ground-10) line('#df2935aa',3,-22,b,0,b+13,22,b);
        }
      } else if (e.kind==='front') {
        const x=heroX+22+(dt/e.lead)*(e.extra?747:932);
        c.translate(x,ground);
        glow(24,-44,139,'#ed162399');
        poly('#960e19',0,0,1,-58,39,-167,36,-70,89,-115,76,-32,159,-62,148,-12,318,0);
        poly('#1c0e14',15,0,21,-55,35,-99,33,-38,67,-67,58,-23,109,-39,95,-8,200,0);
        line('#ff3542',5,-4,1,3,-63,39,-167,30,-58,89,-115,72,-30,159,-62);
        line('#ffb2a0',2,1,-2,5,-63,33,-145);
        for (let i=0;i<7;i++) {
          const a=35+i*18,b=35+26*sin(26*t+i);
          poly('#d72936',a,-b,a+10,-b-12,a+6,-b+4);
        }
        line(red,3,-14,0,104,-4,439,0);
      } else {
        // The first fist telegraphs before the bridge. Keep its stone aloft
        // until the sub accent releases it onto the floor.
        const bridge=analysis.sections[2].start;
        const flight=e.t===analysis.beats[35].t ? clamp((t-bridge)/(e.t-bridge)) : p;
        const x=heroX+(dt<0 ? dt/e.lead : 1-flight)*839;
        const y=ground-38-385*(1-smooth(flight/.68))-Math.abs(sin(p*27))*7;
        glow(x,ground,105,'#ff452067');
        line('#dd3443',3,x-52,ground,x+71,ground);
        if (flight>.61) {
          for (let i=0;i<7;i++) line('#f7344188',2,x+18,ground-i*8,x+176-i*16,ground-5-i*7);
        }
        c.translate(x,y);
        c.rotate(-p*7);
        facet('#161419','#ff8976',-48,-13,-20,-44,22,-42,47,-22,39,22,8,41,-36,29);
        poly('#4e3332',-48,-13,-20,-44,22,-42,1,-14);
        poly('#302528',-48,-13,1,-14,11,28,-36,29);
        line(red,4,-48,-13,-20,-44,22,-42,47,-22,39,22,8,41,-36,29,-48,-13);
        line('#ff5651',3,-28,31,-9,9,-16,2,12,-12,9,-40);
        if (e.t>52 && p<.72) {
          poly('#161317',54,-33,84,-28,75,12,49,15);
          line(red,3,54,-33,84,-28,75,12);
        }
      }
      c.restore();
    }
  }
  function projectiles(g,t) {
    for (const s of g.shots) {
      for (let i=0;i<(s.volley?3:1);i++) {
        const dt=t-s.t-i*.045;
        if (dt<0) continue;
        const p=clamp(dt/.12),x=heroX-51*i,y=ground-85-s.h*151;
        const tx=target[0],ty=target[1]+(s.volley?i-1:s.jaw)*36;
        const px=mix(x,tx,p),py=mix(y,ty,p);
        c.save(); c.globalAlpha=clamp(1-(dt-.12)*3.5);
        glow(px,py,102,'#ffba41c9');
        const a=Math.atan2(ty-y,tx-x);
        bolt(x,y,px,py,'#ffd46f',2.5,t*190|0);
        lance(px-141*cos(a),py-141*sin(a),a,141,bone);
        if (p===1 && (s.linked || s.volley)) {
          bolt(tx-112,ty-95,tx-119,ty+95,'#fff3ad',3,t*70|0);
          bolt(tx+115,-130,tx,ty,'#fff1be',4,t*38|0);
        }
        c.restore();
      }
    }
  }
  function gauges(g,sdk,t) {
    const x=heroX-109, y=ground+40;
    for (let i=0;i<7;i++) {
      const a=x+i*25;
      poly(i<Math.ceil(sdk.health/15)?bone:'#3d3632',a,y,a+21,y-2,a+17,y+10,a+11,y+8,a+8,y+12,a-3,y+11);
    }
    for (let i=0;i<sdk.riskMultiplier;i++) {
      const a=x+i*21;
      poly(gold,a,y+24,a+19,y+24,a+6,y+32,a+2,y+32,a+5,y+28,a-2,y+28);
    }
    const top=portrait?(h*.25-oy)/unit:52;
    const progress=clamp(t/sdk.duration);
    const stages=[0,.22,.48,.78,1];
    for (let i=0;i<4;i++) {
      const a=550+500*stages[i],b=550+500*stages[i+1]-9;
      line('#746757',3,a,top,b,top);
      if (progress>=stages[i]) line(gold,3,a,top,Math.min(b,550+progress*500),top);
      poly(g.phase>i?gold:'#71645a',a,top-5,a+4,top,a,top+5,a-4,top);
    }
    // Each bar advances the chiseled marks on the progress rail.
    for (const b of analysis.beats) {
      if (b.beatInBar!==0) continue;
      const x=550+500*b.t/sdk.duration;
      line(b.bar<=g.bar?'#ffbf69':'#645947',1.5,x,top+5,x,top+9);
    }
  }
  function burst(where,color,count,power=1) {
    const [x,y]=({shield:[heroX+25,lastHeroY-65],feet:[heroX,ground],
      sky:[926,338],jaw:target,ground:[heroX+37,ground]})[where];
    const fill=({chalk:bone,gold,red,dust:'#b5a186',rock:'#2b2525'})[color];
    for (let i=0;i<count;i++) {
      const a=Math.random(),b=Math.random();
      sparks.push({x,y,fill,vx:(a-(where==='shield'?.8:.5))*570*power,
        vy:-(b*330+52)*power,life:.22+Math.random()*.51,size:(1+Math.random()*3)*(color==='rock'?4:1)});
    }
    if (sparks.length>430) sparks=sparks.slice(-430);
  }
  function particles(dt,time,ash) {
    for (let i=0;i<107;i++) {
      const x=((i*857+time*(19+i%23))%2071)-196;
      const y=930-((i*719+time*(13+i%31))%940);
      const a=x+sin(time*1.2+i)*15;
      const size=i%5===0?3:1.3;
      c.globalAlpha=.53+.35*sin(i+time*2);
      if (size>2) glow(a,y,11,'#ff8c207d');
      poly(ash?'#ddd2bf':gold,a,y,a+size,y+size,a+size*2.8,y-size*1.7);
    }
    for (const s of sparks) {
      s.life-=dt; s.x+=s.vx*dt; s.y+=s.vy*dt; s.vy+=740*dt;
      c.globalAlpha=clamp(s.life*4);
      poly(s.fill,s.x,s.y,s.x-s.vx*.023,s.y-s.vy*.022,s.x+s.size,s.y+s.size*.7);
    }
    sparks=sparks.filter(s=>s.life>0);
    c.globalAlpha=1;
  }
  function paint(g,sdk,audio,dt,now) {
    const home=sdk.state==='ready';
    if (sdk.state==='paused' && menu===home && paintedTime===sdk.songTime) return;
    if (menu!==home) layout(home);
    paintedTime=sdk.songTime;
    const defeated=sdk.state==='failed';
    const t=sdk.songTime+(defeated?elapsed-(g.deathTime??0):0);
    const frozen=t-g.impact<.05 && sdk.state==='playing';
    if (!frozen) elapsed+=dt;
    const time=home?now:elapsed;
    const shake=g.shake*clamp(1-(t-g.impact)/.36)**2;
    const pulse=audio.beatPulse*g.pulse;
    const dip=home?0:pulse*(1+2*audio.sub);
    c.setTransform(dpr,0,0,dpr,0,0);
    c.fillStyle=ink; c.fillRect(0,0,w,h);
    c.save(); c.translate(ox,oy); c.scale(unit,unit);
    const camera=shake*sin(time*99);
    c.translate(camera*.24,shake*.27*cos(time*103));
    c.save(); c.translate(sin(time*.15)*9,0);
    sky(); c.restore();
    if (!home) {
      const ash=smooth((t-analysis.sections[4].start)/1.65);
      c.fillStyle='rgba(23,21,27,'+(.08*g.cut+ash*.35)+')';
      c.fillRect(-850,-840,3300,2350);
      if (audio.dropPulse || t-g.drop<2.2) {
        c.globalAlpha=Math.max(audio.dropPulse,clamp((2.2-t+g.drop)/2.2));
        bolt(893,40,756,656,'#ffb338',3.4,7);
        glow(782,370,530,'#ffbe6d77'); c.globalAlpha=1;
      }
    }
    c.translate(camera*.65,shake*sin(time*80)*.52+dip);
    const pose=frozen?g.impact:t;
    titan(g,pose,time,audio);
    c.fillStyle=grad(0,574,0,947,'#08080a00','#100e10ab','#08080a');
    c.fillRect(-830,574,3300,1060);
    if (!home) {
      // The shock path visually connects the feet, the spur and the far bank.
      poly('#141216',heroX+32,ground,997,ground+3,1260,ground-12,2500,ground-45,2500,1150,heroX,1150);
      line('#c0874b80',1.6,heroX+32,ground,997,ground+3,1260,ground-12,1800,ground-27);
    }
    c.save();
    if (defeated) {
      const fall=clamp((time-(g.deathTime??0))/.64);
      c.translate(0,fall**2*252); c.rotate(.045*fall);
    }
    spur();
    if (!home && !defeated) hazards(g,pose);
    warrior(g,pose,time,pulse);
    c.restore();
    if (!home) projectiles(g,t);
    veil();
    if (!home && sdk.health>0) gauges(g,sdk,t);
    particles(frozen?0:dt,time,g.cut===4);
    c.restore();
    if (portrait && home) {
      c.fillStyle=grad(0,h*.25,0,h*.64,'#08080a00','#08080aa8','#08080afc');
      c.fillRect(0,h*.25,w,h*.75);
    }
    if (!home && t-g.hurt<.35) {
      c.globalAlpha=clamp(1-(t-g.hurt)/.35);
      const ring=c.createRadialGradient(w*.32,h*.64,0,w*.32,h*.64,w*.67);
      ring.addColorStop(.35,'#df293500'); ring.addColorStop(1,'#df293568');
      c.fillStyle=ring; c.fillRect(0,0,w,h); c.globalAlpha=1;
    }
    c.fillStyle=grain; c.fillRect(0,0,w,h);
    if (sdk.health>0) g.deathTime=elapsed;
  }
  resize();
  buildTitan();
  window.addEventListener('resize',resize);
  return {paint, burst, reset(){ sparks=[]; elapsed=0; lastHeroY=700; }};
}
