// Three spot inks on uncoated stock. All geometry is in print coordinates.
export const K='#18181F', P='#F5EFE2', S='#E5DBC6', B='#1E4DD8', R='#FF4858', Y='#F5B427'
const colors=[R,B,Y], tau=2*Math.PI, {sin,cos}=Math
const clamp=x=>Math.max(0,Math.min(1,x))
let c
const inks=new Map(), paths=new Map()
function dots(color,pitch=6,r=1.55){
  const key=color+':'+pitch+':'+r
  if(!inks.has(key)){
    const tile=document.createElement('canvas')
    tile.width=tile.height=pitch*4
    const g=tile.getContext('2d')
    g.fillStyle=color
    for(const p of [pitch,3*pitch]){
      g.beginPath();g.arc(p,p,r*2,0,tau);g.fill()
    }
    const pat=c.createPattern(tile,'repeat')
    pat.setTransform(new DOMMatrix().scale(.5))
    inks.set(key,pat)
  }
  return inks.get(key)
}
function paint(fill,stroke,width,shape){
  if(fill){c.fillStyle=fill;shape?c.fill(shape):c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;shape?c.stroke(shape):c.stroke()}
}
function path(d,f=K,s=null,w=5){
  if(!paths.has(d))paths.set(d,new Path2D(d))
  paint(f,s,w,paths.get(d))
}
function line(d,s=K,w=4){path(d,null,s,w)}
function oval(x,y,a,b,f,s=null,w=4,rotation=0){
  c.beginPath();c.ellipse(x,y,a,b,rotation,0,tau);paint(f,s,w)
}
function disk(x,y,r,f,s=null,w=4){oval(x,y,r,r,f,s,w)}
function box(x,y,w,h,f,s=null,t=4,r=0){
  c.beginPath();c.roundRect(x,y,w,h,r);paint(f,s,t)
}
function at(x,y,rot=0,sx=1,sy=sx){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(sx,sy)
}
function end(){c.restore()}
function burst(x,y,rad,n,f,inner=.64,rot=0,uneven=0){
  c.beginPath()
  for(let i=0;i<2*n;i++){
    const th=rot+Math.PI*i/n, r=rad*(i%2?inner:1+uneven*sin(751*i+3))
    c.lineTo(x+cos(th)*r,y+sin(th)*r)
  }
  c.closePath();paint(f)
}
function spark(x,y,s,f=K,rot=.18){
  at(x,y,rot,s/30)
  path('M0 -34 Q4 -4 27 0 Q4 3 0 34 Q-4 3 -27 0 Q-4 -4 0 -34Z',f)
  end()
}
function note(x,y,s,rot,f,duo=false){
  at(x,y,rot,s)
  if(duo){
    path('M0 0V-53L48 -64V-9H40V-46L8 -38V0Z',f)
    oval(34,-8,15,10,f,null,0,-.4)
  }else path('M0 0V-61H8C10 -42 39 -44 23 -14Q23 -28 8 -30V0Z',f)
  oval(-6,0,15,10,f,null,0,-.38)
  end()
}
function gloveCuff(){
  path('M-29 4Q-37 -6 -24 -12L22 -12Q35 -8 30 4L26 13Q2 19 -26 13Z',P,K,6)
  line('M-19 8Q-6 11 10 8',K,2.4)
}
function peace(){
  path('M-28 1C-52 -16 -64 -49 -49 -65Q-44 -73 -33 -69C-37 -91 -57 -139 -38 -146C-17 -154 -17 -113 -7 -89C-4 -121 3 -170 25 -162C45 -155 24 -105 23 -80Q47 -84 48 -57Q66 -38 28 -1Z',P,K,6.5)
  path('M-38 -68C-26 -79 5 -54 6 -43Q5 -29 -13 -35L-28 -44Q-9 -30 -16 -16',P,K,5.2)
  path('M21 -80C2 -81 -18 -52 1 -45Q11 -42 21 -58C-3 -30 29 -26 35 -45L47 -57',P,K,5)
  line('M-9 -83Q-2 -76 5 -82M-28 -112L-26 -103M13 -108L17 -127M-9 -16Q3 -29 21 -20',K,3)
  gloveCuff()
}
function point(){
  path('M20 -20Q-13 -51 -34 -47C-45 -64 -69 -65 -76 -50Q-80 -41 -66 -30C-89 -32 -149 -35 -148 -13C-147 6 -96 -2 -78 3Q-104 12 -87 30Q-92 48 -67 51Q-53 67 -34 53Q-7 48 12 21Z',P,K,6)
  line('M-87 30Q-74 36 -58 30Q-47 24 -53 14Q-56 7 -76 4M-68 51Q-28 48 -51 29M-65 -30Q-43 -22 -39 -9Q-35 2 -52 10M-116 -13L-104 -13M-10 -16L-22 -22M-15 -4L-29 -7',K,4)
  at(9,1,Math.PI/2);gloveCuff();end()
}
function shoe(){
  // Ridged soles, cap toes and crossed laces
  path('M-23 -22L-34 -53L16 -66L29 -22Z',P,K,6)
  line('M-30 -40L18 -53M-27 -32L21 -45',B,4)
  path('M-28 -32Q-46 -39 -54 -23L-76 -10C-124 -23 -155 5 -149 36L-144 49Q-107 66 48 43L46 -4Q42 -43 21 -35Q-4 -16 -28 -32Z',R,K,7)
  path('M-146 35Q-156 -2 -97 -10Q-78 -1 -79 35Z',P,K,5)
  path('M-73 1Q-42 15 -19 -9L-12 -1Q-29 24 -62 16Z',P,K,3)
  path('M-23 33Q-6 3 43 -8L47 39Z',dots(K,5,1.7))
  path('M-151 27C-115 43 5 29 48 22L53 42Q33 57 -119 57Q-158 55 -151 27Z',P,K,6)
  line('M-144 42Q-109 55 48 34',K,2.7)
  for(let i=0;i<3;i++){
    at(-78+i*14,-9-i*8,-.45)
    disk(4,9,6,K);box(-2,-7,11,22,P,K,3,6);end()
  }
  disk(19,5,12,P,K,3);burst(19,5,9,5,B,.44,-1.55)
  line('M-132 13Q-128 5 -115 3',K,3)
}
function face(time){
  disk(3,4,175,R)
  disk(0,0,175,K)
  at(0,0,time*.34)
  for(let i=0;i<13;i++){
    const r=110+i*4.4
    c.beginPath();c.arc(0,0,r,0,tau);paint(null,i%4?'#36353b':'#565458',1.4)
    for(const a of [.06,3.16]){
      c.beginPath();c.arc(0,0,r,a+i*.014,a+.38+i*.017);paint(null,i%3?'#888584':P,i%3?1.4:2.8)
    }
  }
  end()
  // A spindle label under the face
  disk(-9,0,91,R,K,5);disk(-9,0,80,null,K,2)
  at(-18,-4,-.04)
  const blink=Math.pow(Math.max(0,cos(time*1.69)),160)
  for(const i of [-1,1]){
    at(i*40,-39,.12+i*.08,1,1-.94*blink)
    oval(0,0,39,66,P,K,6)
    oval(-8,8,20,40,K)
    path('M-31 -7L-7 2L-31 10Z',P)
    end()
  }
  path('M-76 26Q-9 65 82 13Q69 98 -6 98Q-54 97 -76 26Z',K,K,5)
  path('M-67 33Q-2 65 73 21Q63 51 24 59Q-48 72 -67 33Z',P)
  path('M-35 82Q-20 65 0 74Q20 61 40 77Q7 106 -35 82Z',R)
  line('M-86 32Q-85 22 -69 19M70 8Q84 7 90 20',K,5)
  oval(-7,17,24,17,Y,K,5,-.13);oval(-14,12,7,3,P)
  end()
}
export function poster(ctx,time){
  c=ctx
  const bob=sin(time*5.2),swing=sin(time*2.6)
  at(347,298,-.19,1.09,.96)
  burst(0,0,295,21,Y,.68,.06,.13)
  burst(7,7,290,21,dots(K,6,1.15),.68,.06,.13)
  end()
  oval(340,613,248,27,dots(B,5,1.65))
  oval(350,612,159,12,K)
  // Loose black noodle limbs and big, mismatched strides
  at(340,275+bob*5,-.16+swing*.027)
  line('M91 88C125 137 125 224 211 252',K,37)
  line('M-43 104Q-76 252 -170 222',K,42)
  at(216,268,.82,-.96,.96);shoe();end()
  at(-173,265,.70+bob*.06,1.04);shoe();end()
  line('M124 31Q251 64 252 -49',K,32)
  at(251,-46,.36+swing*.1,.98);peace();end()
  line('M-135 -8C-276 -50 -248 58 -210 78',K,32)
  at(-211,82,-.63+bob*.035,.91);point();end()
  face(time)
  end()
  note(142,128+bob*7,1.06,-.38,B,true)
  note(487,100-bob*6,.82,.35,K)
  note(627,387+bob*7,.91,.32,B)
  spark(257,57,23,R);spark(666,315,28,K)
  spark(88,186,19,K);spark(422,518,29,B);spark(464,494,13,B)
  spark(40,364,27,B);spark(586,433,22,R)
  at(340,274,-.17)
  line('M-177 -75Q-164 -127 -96 -163M-182 -111L-156 -143M155 108Q173 87 177 65',K,4)
  end()
  line('M64 574l-34 -3M91 590L15 595M569 522l37 -9M583 538l62 -1',K,5)
  path('M292 36L306 3L315 3L309 38ZM326 40L346 11L359 18L336 44Z',B)
}
export function paper(canvas){
  canvas.width=480;canvas.height=480
  const g=canvas.getContext('2d'),im=g.createImageData(480,480)
  for(let i=0;i<im.data.length;i+=4){
    const grain=Math.random(),v=grain<.003?60:grain<.04?180:210+Math.random()*45
    im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255
  }
  g.putImageData(im,0,0)
}

function screw(x,y,r=9){
  disk(x,y,r,P,K,3)
  at(x,y,-.7)
  box(-r*.7,-1.5,r*1.4,3,K);end()
}
function ghost(x,y,scale,mouth,jacket=false,ang=0,body=P){
  at(x,y,ang,scale*(1+mouth*.08),scale*(1-mouth*.04))
  const d='M-62 48C-53 9 -87 -66 -10 -76C63 -84 48 -25 86 12Q99 27 71 26Q76 59 37 43Q28 74 -4 47Q-24 78 -36 44Q-60 71 -62 48Z'
  at(5,6);path(d,R);end()
  path(d,body,K,6)
  path('M24 -66Q46 -60 54 -22Q63 4 83 17L62 13Q62 51 34 31Q22 56 5 38Q46 16 24 -66',dots(K,5,1.4))
  for(const i of [-1,1]){
    oval(i*19-15,-29,8,17,K,null,0,.12)
    line(i<0?'M-48 -55L-27 -49':'M-7 -49L12 -57',K,5)
  }
  oval(-16,9,12+mouth*14,5+mouth*21,K)
  if(mouth>.45)oval(-13,12+mouth*9,13*mouth,6*mouth,R)
  if(jacket){
    path('M-66 -4L-22 23L52 -14L69 47L-51 73Z',B,K,6)
    path('M-66 -4L-8 30L-37 50ZM52 -14L-7 30L22 39Z',P,K,4)
    screw(-10,48,6)
  }
  end()
}
function deck(pos,pulse,reverse){
  // The record is projected after rotation so the grooves stay on the table.
  box(88,406,1194,295,K,K,7,45)
  box(80,389,1194,291,reverse?R:B,K,6,45)
  box(64,359,1228,316,S,K,6,43)
  box(64,365,1228,285,P,K,6,41)
  box(69,540,1216,126,dots(K,5,1.1),null,0,33)
  for(const x of [100,1257]){
    screw(x,394);screw(x,634)
    for(let i=0;i<7;i++)box(x-10,454+i*10,20,5,K,null,0,2)
  }
  oval(680,461,548,132,K,K,5)
  oval(680,449,548,132,S,K,5)
  for(let i=0;i<74;i++){
    const th=i*Math.PI/74
    oval(680+540*cos(th),451+125*sin(th),5,4,K)
  }
  oval(680,436,541,127,P,K,5)
  oval(680,434,522,120,K)
  at(680,434,0,1,.224)
  at(0,0,pos*tau/4)
  for(let i=0;i<19;i++){
    const r=222+i*15
    disk(0,0,r,null,i%3?'#414047':'#625f60',4)
    for(const a of [0,Math.PI]){
      c.beginPath();c.arc(0,0,r,a+.013*i,a+.013*i+.35)
      paint(null,i%3?'#89857f':P,4)
    }
  }
  disk(0,0,210,R);disk(0,0,184,P,K,7)
  burst(0,0,166,12,Y,.52,.3);disk(0,0,63,K);disk(0,0,26,P)
  end();end()
  // Four white registration windows count the bar.
  for(let i=0;i<4;i++){
    const active=((Math.floor(pos)%4)+4)%4===i
    box(592+i*46,512,35,active?10+9*pulse:10,active?Y:P,null,0,4)
  }
}
function stylus(progress,impact,pulse,second,moved,leader){
  // Pivot, counterweight and a bent leaf spring
  at(-114,-68)
  oval(0,9,62,40,K)
  oval(0,0,62,40,S,K,6)
  oval(0,-7,47,31,R,K,5)
  const angle=-.97+(leader?0:progress*.97)-impact*.42
  at(0,-10,angle)
  path('M-12 -16H72L145 36L127 58L61 14H-12Z',P,K,6)
  path('M9 7H62L126 50L130 44L63 1H9Z',S)
  box(-63,-22,51,46,K,K,4,5)
  for(let i=0;i<5;i++)box(-56+i*9,-18,3,37,P)
  line('M-12 3H38',K,3)
  at(120,38,-.1)
  path('M-11 11L-3 42L10 11Z',P,K,4)
  path('M-37 -24L23 -26L41 11L-26 18Z',R,K,6)
  path('M-26 6L36 0L41 11L-26 18Z',K)
  for(let i=0;i<3;i++)box(-17+i*11,-17,5,15,P)
  end();end()
  disk(0,-11,24,P,K,4);screw(0,-11,13)
  end()
  oval(3,0,43,8,R,K,3)
  if(progress>0){
    at(2,-6,0,1,-1)
    burst(0,0,12+progress*21,8,Y,.42)
    end()
  }
  if(leader){
    at(-126*(1-progress),-35*(1-progress),-.26)
    path('M-48 -22H32L12 0L32 22H-48Z',R,K,5)
    line('M-20 -10L-33 0L-20 10M0 -10L-13 0L0 10',P,5)
    end()
  }
  if(second)note(38,-169,.62,.2,R,true)
  if(moved)line('M-39 -30Q-65 -63 -32 -82M-47 -82H-32V-68',R,6)
  // A mitten sits on the rim, then flicks the platter backwards.
  at(108-impact*55,48-pulse*4,.56+impact*.32,.68)
  line('M2 4Q51 14 64 -15',K,25);point();end()
}
function press(progress,impact,pulse){
  at(0,0)
  if(progress>0){
    at(0,0,0,1,.13+.87*progress)
    path('M-129 6L-93 -41L-6 -70L109 -45L139 3L26 25Z',P,K,5)
    path('M-129 6L-93 -41L-6 -70L-28 -14Z',S,K,3)
    path('M-6 -70L109 -45L63 -20Z',B,K,3)
    line('M-65 -19L1 -37M-73 -9L4 -27',K,3)
    end()
  }
  const y=-90+impact*85+pulse*5
  at(0,y,0,1+impact*.12,1-impact*.25)
  box(-40,-134,80,98,P,K,6,10)
  box(8,-125,24,81,dots(K,5,1.5))
  path('M-48 -57C-51 -94 -82 -92 -71 -129C-60 -165 59 -165 71 -129C82 -92 51 -94 48 -57Z',B,K,6)
  path('M25 -62Q25 -103 68 -126Q68 -96 48 -57Z',dots(K,5,1.8))
  line('M-51 -123Q-38 -136 -7 -135',P,7)
  box(-99,-57,198,41,K,K,4,10)
  box(-118,-49,236,43,B,K,6,9)
  box(-108,-4,216,14,R,K,5,4)
  for(const x of [-93,93])screw(x,-28,8)
  path('M-39 -32H-12L-3 -44L8 -18L18 -31H40',null,P,5)
  end();end()
}
function horn(kick,charge,pulse){
  at(-32+kick*23,-29-pulse*3,-.2+kick*.16,1+kick*.09,1-kick*.09)
  line('M-91 -16H-18C42 -16 42 52 -16 52H-77C-137 52 -137 -4 -78 -4H35',K,27)
  line('M-91 -16H-18C42 -16 42 52 -16 52H-77C-137 52 -137 -4 -78 -4H35',Y,16)
  for(let i=0;i<3;i++){
    const x=-80+i*30
    box(x,-39,13,71,Y,K,4,6)
    box(x-5,-45-kick*4,23,10,P,K,4,3)
  }
  box(-132,-24,55,17,Y,K,4,6)
  box(-142,-32,17,33,P,K,5,6)
  path('M-13 -25Q28 -23 72 -88L81 68Q36 15 -13 4Z',Y,K,6)
  path('M-9 -9Q27 -8 68 22L81 68Q35 13 -9 4Z',dots(K,5,1.6))
  line('M5 -19Q28 -24 48 -45',P,5)
  oval(77,-11,32,83,Y,K,6)
  oval(80,-11,20,66,K)
  oval(87,-11,11,50,charge?R:B)
  if(kick>.07){
    for(let i=0;i<3;i++){
      at(122+i*25+(1-kick)*68,-8,0,1,.68+i*.29)
      line('M0 -44Q26 0 0 44',i%2?R:Y,9);end()
    }
  }
  end()
}
function reserves(x,y,ink,air){
  at(x,y)
  box(-113,-26,226,52,P,K,4,26)
  for(let i=0;i<2;i++){
    at(-76+i*43,0,0,.78)
    path('M0 -23Q-31 15 0 21Q31 15 0 -23Z',i<ink?R:S,K,4)
    line('M-7 6Q-8 11 -3 12',P,3);end()
    at(32+i*44,0)
    for(let j=-1;j<=1;j++){
      const h=i<air?16:8
      box(-15+j*3,-h+j*3,30,2*h,i<air?Y:S,K,3,3)
    }
    line('M-7 -4H9M-7 2H9',K,2);end()
  }
  box(-1,-15,2,30,K)
  end()
}
function badge(tool,x,y,lit,scale=1){
  at(x,y,0,scale)
  disk(0,0,16,lit?colors[tool]:S,K,2.5)
  if(tool===0){disk(0,0,9,K);disk(0,0,4,P)}
  if(tool===1)path('M-10 4H10V9H-10ZM-6 -8H6L3 2H-3Z',P)
  if(tool===2)path('M-10 -2H-4L8 -10V10L-4 2H-10Z')
  end()
}
function meter(x,y,press,pos){
  at(x,y)
  box(-164,-24,336,57,K,K,4,6)
  box(-168,-30,336,57,press.ready||press.fever?Y:P,K,4,6)
  if(!press.fever){
    for(let i=0;i<3;i++)badge(i,-143+i*37,-2,press.strip&(1<<i))
    if(Number.isFinite(press.expires))box(-157,17,104*clamp((press.expires-pos)/8),4,R)
  }else{
    for(let i=0;i<Math.ceil(press.feverEnd-pos);i++){
      box(-157+i*13,-18,10,32,K)
      box(-155+i*13,-14,6,4,P)
    }
  }
  if(press.queued!==Infinity)path('M-166 24L-123 -27H-166Z',R,K,3)
  end()
}
function toolGlyph(tool,x,y){
  at(x,y)
  if(tool===0){
    disk(0,0,23,K);disk(0,0,11,P);disk(0,0,4,K)
    line('M-17 -3Q-16 -13 -6 -16M17 3Q16 13 6 16',P,3)
  }else if(tool===1){
    path('M-10 4Q-6 0 -13 -10Q-18 -24 0 -24Q18 -24 13 -10Q6 0 10 4Z',P)
    box(-23,6,46,10,P,null,0,3);box(-19,19,38,4,P)
  }else{
    path('M-26 -6H-12L12 -21V21L-12 6H-26Z')
    line('M19 -8Q26 0 19 8M26 -15Q38 0 26 15',K,4)
  }
  end()
}
function keybed(x,y,w,h,color,progress,hit,locked){
  at(x,y)
  const offset=hit*9
  box(-w/2+3,-h/2+11,w,h,K,K,5,12)
  box(-w/2,-h/2+offset,w,h,locked?S:color,K,6,12)
  if(progress>0){
    const span=w*.46
    box(-span,-h/2+offset+5,span*2,12,K,null,0,4)
    box(-span,-h/2+offset+5,span*2*progress,12,P,null,0,4)
    for(const s of [-1,1]){
      at(s*(w/2+15),offset,0,-s,1)
      path('M0 0L25 -17V17Z',progress>=.87?K:color,K,3)
      end()
    }
  }else{
    box(-w/2+14,-h/2+offset+8,w*.54,4,'#ffffff77',null,0,2)
  }
  end()
}
function scenery(t,pos,phase,section,drops,fever,flip,pulse,width,height,mobile){
  const fg=fever?P:K
  const base=mobile?200:185, bottom=mobile?780:537
  const panel=t>=drops[0].t, bleed=t>=drops[1].t
  const build=drops.find(d=>t>=d.preBuildStart&&t<d.t)
  const stock=fever?K:P
  if(panel){
    for(let i=0;i<3;i++){
      const x=width*(i+.5)/3
      const top=base+((i+section.id)%3)*10
      at(x,top)
      c.transform(1,0,-.08,1,0,0)
      const w=width/3-(bleed?0:14),h=bottom-top
      box(-w/2,0,w,h,fever?K:bleed?colors[i]:P,fg,4)
      c.clip()
      if(fever||!bleed)box(-w/2,0,w,h,dots(fever?P:colors[i],fever?8:5,fever?1.55:1.25))
      at(0,h*.6,pos*.025)
      burst(0,0,h*.98,14,fever?colors[i]:bleed?dots(K,6,1.45):colors[i],.15,.14,.23)
      end();end()
    }
  }else{
    at(width/2,bottom-92,0,width/1360,mobile?1.6:1)
    oval(0,0,602,211,dots(fever?P:B,6,1.35))
    oval(0,0,527,172,stock)
    note(-495,-145-pulse*11,.83,-.3,fg,true)
    note(467,-140+pulse*6,.9,.21,fg)
    spark(-320,-195,23,R);spark(317,-194,30,Y)
    end()
  }
  if(build){
    const w=width*.24*clamp((t-build.preBuildStart)/(build.t-build.preBuildStart))
    at(width,base,0,w/200)
    path('M-200 0H0V200Z',S,K,4)
    path('M-200 0Q-105 65 0 200L-155 157Z',P,K,4)
    path('M-200 0L-155 157L0 200Z',dots(K,6,1.7))
    end()
  }
  if(flip>0){
    const x=width*(1-flip)
    at(x,0,0,1,height/800)
    path('M-130 0H40L-9 800H-170Z',Y)
    path('M-70 0H40L-9 800H-170Z',dots(K,7,2))
    end()
  }
  if(phase===4){
    const grow=clamp((t-59.28)/5)
    at(width*.73,base+183,0,(.1+grow*.9)*(mobile?.64:1))
    ghost(0,-31,1.95+pulse*.13,.7, t<drops[1].preBuildStart,-.09)
    end()
  }
}
export function playfield(ctx,v){
  c=ctx
  const {press:p,t,pos,pulse,phase,section,drops,mobile,impacts,particles,flip,damage}=v
  const w=mobile?640:1360,h=mobile?1160:800,fg=p.fever?P:K
  scenery(t,pos,phase,section,drops,p.fever,flip,pulse,w,h,mobile)
  const pad=mobile?30:75
  // Hand-stamped progress line, four phase marks, ten life ticks
  const top=mobile?9:78
  box(pad,top,w-2*pad,2,fg)
  box(pad,top-3,(w-2*pad)*clamp(t/76),7,p.fever?Y:B)
  for(const [i,k] of [0,.22,.48,.78].entries())disk(pad+k*(w-2*pad),top,6,i<phase?R:P,fg,2)
  for(let i=0;i<10;i++){
    at(pad+5+i*(mobile?16:20),top+65,.17)
    box(-5,0,mobile?11:14,15,p.sdk.health>i*10?R:S,fg,2);end()
  }
  for(let i=0;i<4;i++){
    at(w-pad-13-i*31,top+71)
    burst(0,0,13,7,2**i<=p.sdk.riskMultiplier?Y:S,.69)
    if(2**i<=p.sdk.riskMultiplier)disk(0,0,4,K)
    end()
  }
  if(phase===4)for(let i=0;i<4;i++){
    at(w*(mobile?.64:.685)+i*34,mobile?246:167)
    if(p.staples[i])spark(0,0,13,Y)
    else path('M-11 10V-9H11V10H5V-2H-5V10Z',P,K,3)
    end()
  }
  const centers=mobile?[110,320,530]:[285,680,1075], floor=mobile?634:436
  const sc=mobile?.60:1
  at(w/2,floor,0,mobile?.502:1,mobile?.87:1)
  at(-680,-436);deck(pos,pulse,p.fever);end();end()
  const upcoming=p.notes.filter(n=>!n.hit&&!n.skip&&n.t-t<=p.approach)
  const active=centers.map((x,i)=>upcoming.filter(n=>n.tool===i))
  for(let i=0;i<3;i++){
    const x=centers[i],n=active[i][0],evt=impacts[i]
    const age=t-evt.t,hit=clamp(1-(age-.042)/.17)**2
    const prog=n?clamp(1-(n.t-t)/p.approach):0
    const locked=t<p.locks[i]
    const hot=n&&n.t-t<=p.window
    at(x,floor,0,sc)
    if(prog>0){
      at(0,-66,0,1,.96)
      burst(0,0,107+prog*67,13,hot?Y:colors[i],.58,pos*.032,.22)
      burst(0,0,106+prog*67,13,dots(K,6,1.4),.58,pos*.032,.22)
      end()
      // Three descending chevrons strike the equipment on the attack.
      at(i===1?-122:0,mobile?-455+prog*275:-238+prog*89,0,.84)
      for(let k=0;k<3;k++){
        at(0,k*19)
        path('M-34 -15L0 -1L34 -15V1L0 16L-34 1Z',prog>k/3?colors[i]:P,K,4)
        end()
      }
      end()
    }
    if(i===0)stylus(n?prog**1.55:0,hit,pulse,active[i].length>1,n?.moved,n?.bar===0)
    if(i===1)press(prog**1.25,hit,pulse)
    if(i===2){
      for(const g of active[i].slice().reverse()){
        const a=clamp(1-(g.t-t)/p.approach)
        if(g.tail&&g.kind!=='T'&&!g.pair.head.hit&&!g.pair.head.skip)continue
        const mouth=clamp(1-(g.t-t)/.23)
        ghost(98+(mobile?31:74)*(1-a),-47-(mobile?346:184)*(1-a),.63+a*.21,mouth,g.kind==='J'&&!g.tail,-.16+.28*a)
        if(g.kind==='F'&&!g.tail)screw(100+(mobile?31:74)*(1-a),-85-(mobile?346:184)*(1-a),13)
      }
      horn(hit,p.echo,pulse)
    }
    if(evt.kind==='miss'&&age<.46){
      at(0,-8,0,1-clamp((age-.25)/.23))
      if(i===0){
        line('M-84 -22L-43 2L-17 -12L24 16L46 3L91 23',P,8)
        line('M-84 -22L-43 2L-17 -12L24 16L46 3L91 23',R,4)
      }else if(i===1){
        path('M-90 9L-114 -65L-54 -32L-15 -84L15 -46L94 -69L83 14Z',P,K,5)
        line('M-54 -32L-37 0L15 -46L36 4',R,4)
      }else{
        ghost(40-age*215,-60+18*sin(age*30),.84,Math.abs(sin(age*24)),false,-.32)
      }
      end()
    }
    if(hit>0&&evt.kind!=='dry'){
      if(evt.kind==='miss'){
        at(0,-55,.18)
        line('M-56 -56L56 56M-56 56L56 -56',P,31)
        line('M-56 -56L56 56M-56 56L56 -56',R,20);end()
      }else{
        for(let j=0;j<4;j++)spark(-110+j*70,-105-60*sin(j),hit*(22+j*5),j%2?Y:P)
      }
    }
    end()
    keybed(x,mobile?859:623,mobile?186:290,mobile?105:83,colors[i],prog,hit,locked)
  }
  if(p.sdk.noText){
    for(const [i,x] of centers.entries())toolGlyph(i,x,mobile?864:628)
  }
  reserves(w/2,mobile?168:148,p.ink,p.air)
  meter(w/2,mobile?994:734,p,pos)
  if(p.sdk.noText){
    at(w/2+52,mobile?994:734)
    for(let i=-1;i<=1;i++){
      at(i*33,0)
      path('M-8 -17H5L16 0L5 17H-8L3 0Z',p.ready||p.fever?R:K)
      end()
    }
    end()
  }
  for(const q of particles){
    const age=t-q.time
    if(age<0||age>q.life)continue
    const x=centers[q.i]+sc*(q.dx*age+q.x)
    const y=floor+sc*(q.y+q.dy*age+610*age*age)
    const r=q.size*(1-age/q.life)
    if(q.star)spark(x,y,r*2,q.color,age*5)
    else disk(x,y,r,q.color,K,1.2)
  }
  if(damage>0){
    c.globalAlpha=damage
    box(0,0,w,h,null,R,34);c.globalAlpha=1
  }
}
export function proof(ctx,p){
  c=ctx
  const saved=c.getTransform()
  c.setTransform(1,0,0,1,0,0)
  c.lineJoin=c.lineCap='round'
  box(0,0,450,450,Y,K,14)
  box(10,10,430,430,dots(K,6,1.6))
  burst(225,225,228,17,B,.75,p.sdk.score*.001)
  at(222,227,-.1,.97);face(1);end()
  const count=p.ghosts
  for(let i=0;i<count;i++){
    const angle=i*tau/Math.max(1,count)
    const r=192/Math.max(Math.abs(cos(angle)),Math.abs(sin(angle)))
    ghost(225+r*cos(angle),225+r*sin(angle),Math.min(.32,7.8/count),.7,false,angle*.2)
  }
  c.setTransform(saved)
}
