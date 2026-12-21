// Local coordinates in brush units. The planted foot is y = 0, the
// cutting hand is at (42,-97). Mirror the whole pose to change stance.
const paths = new Map();
function paint(g, color, d) {
  let p = paths.get(d);
  if (!p) paths.set(d,p = new Path2D(d));
  g.fillStyle = color;
  g.fill(p);
}
export function line(g, color, w, ...xy) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(xy[0],xy[1]);
  for (let i=2;i<xy.length;i+=2) g.lineTo(xy[i],xy[i+1]);
  g.stroke();
}
export function dot(g, color, x,y,rx,ry=rx,a=0) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x,y,rx,ry,a,0,Math.PI*2);
  g.fill();
}

function silk(g,t,x,y,red,wind) {
  g.save();
  g.translate(x,y);
  for (let j=0;j<2;j++) {
    g.beginPath();
    for (let k=0;k<=64;k++) {
      const f = Math.min(k,64-k)/32;
      const lift = Math.sin(t*4-7*f+j*1.5);
      const v = f*(-24-25*wind+28*j + (14+7*wind)*lift);
      const w = (1-f*.88)*(k<32 ? -1:1)*(7-j*3);
      g.lineTo(-f*(122+wind*35-23*j),v+w);
    }
    g.fillStyle = red;
    g.fill();
  }
  g.restore();
}

// A moving hem with a loaded leading edge and dry, separating bristles.
function drape(g,p,t,x,y,length,wind) {
  g.save();
  g.translate(x,y);
  for (let j=0;j<9;j++) {
    const d=length*(1-.043*j+.12*Math.sin(j*9));
    const wave=Math.sin(5*t+j*.42)*9+Math.cos(j*13)*4;
    const end=wave+15-j*5-wind*23;
    g.fillStyle=j===1 || j===6 ? p.fold : p.body;
    g.beginPath();
    g.moveTo(0,-j*3);
    g.bezierCurveTo(-d*.34,29-j*4,-d*.63,end-16,-d,end);
    g.bezierCurveTo(-d*.6,end-9,-d*.42,45-j*4,3,10-j*3);
    g.fill();
  }
  for (let j=0;j<6;j++) {
    const dy=Math.sin(4*t+j*.5)*10-j*5-13*wind;
    g.beginPath();
    g.moveTo(-6,-j*3);
    g.bezierCurveTo(-length*.5,25-j*4,-length*.68,dy-24,-length*(1+j*.027),dy);
    g.strokeStyle=j%3?p.body:p.fold;
    g.lineWidth=.8+j*.13;
    g.stroke();
  }
  g.restore();
}

function katana(g,p,angle,reach,enemy,ink=0,trail) {
  g.save();
  g.translate(42,-97);
  g.rotate(angle);
  g.scale(reach,1);
  trail?.(g);
  const edge = enemy ? p.red : p.body;
  paint(g,edge,'M4 -4 Q104 -2 147 -15 Q129 -3 106 -2 L4 3Z');
  paint(g,enemy ? p.red : p.light,'M8 1 Q118 0 147 -15 Q124 -3 102 -1 L8 2Z');
  line(g,p.body,7,-25,0,7,0);
  for(let i=-23;i<0;i+=5) line(g,p.fold,2,i,-3,i+3,3);
  dot(g,p.body,5,0,3,12);
  line(g,p.gold,1.7,6,-10,6,9);
  if(ink) {
    paint(g,'#efad34','M53 0 Q112 -4 147 -15 Q131 -4 115 -3Z');
    line(g,'#fff3b8',ink>1?2.8:1.6,117,-5,144,-14);
  }
  g.restore();
}

export function ronin(g,p,t,dir,angle,reach,lean,wind,wound,ink,trail) {
  g.save();
  g.scale(dir,1);
  const {body:b, fold:f,red:r,light:l} = p;
  const fill = (color,d)=>paint(g,color,d);
  // Sandals, gaiters and wide pleated hakama.
  fill(b,'M-42 -38L-35 -19 -44 -7 -38 -3 -39 0 -68 0 -64 -6 -57 -8 -54 -37ZM22 -31L39 -27 44 -10 59 -5 60 -1 32 0 30 -6Z');
  for(let j=0;j<4;j++) {
    line(g,f,1.3,29+j,-21+j*4,40+j,-24+j*4);
    line(g,f,1.2,-56-j,-24+j*4,-41-j,-18+j*4);
  }
  g.transform(1,0,-lean*.11,1-wound*.17,0,0);
  drape(g,p,t,-25,-41,99,wind*.65);
  fill(b,'M-24 -91 C-45 -57 -59 -45 -97 -32 Q-62 -37 -94 -20 Q-61 -29 -70 -16 C-42 -16 -31 -30 -14 -23 Q-4 -18 6 -24 C18 -33 37 -12 63 -24 Q46 -32 42 -51 Q28 -76 12 -94Z');
  fill(f,'M-14 -83Q-43 -40 -81 -29 Q-44 -37 -14 -83 M-11 -70 Q-20 -42 -50 -26 Q-23 -32 -11 -70 M-3 -67 Q-7 -34 -22 -25 Q-8 -27 -3 -67 M7 -70 Q11 -35 26 -27 Q14 -42 7 -70 M15 -73 Q31 -32 54 -25 Q37 -35 15 -73');
  fill(l,'M-15 -80Q-35 -50 -62 -40 Q-37 -52 -15 -80M-3 -67Q-9 -37 -18 -33Q-11 -40 -3 -67 M19 -64Q27 -43 43 -31 Q31 -39 19 -64');
  g.translate(0,Math.sin(3*t)*2+3*wind);
  g.translate(0,-84);
  g.rotate(lean*.15-wound*.66);
  g.translate(0,84);
  drape(g,p,t+.6,-22,-98,79,wind);
  // Scabbard, trailing sleeve, belt and cords.
  fill(b,'M24 -92Q-63 -80 -145 -46L-143 -41Q-40 -77 24 -84ZM-5 -153Q-28 -147 -36 -131Q-46 -111 -76 -96 C-60 -92 -45 -87 -29 -74 Q-1 -76 21 -85 Q43 -133 15 -145Z');
  fill(f,'M-28 -139L-25 -126 -58 -95 -42 -103 -20 -130ZM-17 -138L8 -100 3 -122ZM9 -140L4 -106 20 -137ZM-38 -99L-59 -88 -29 -94Z');
  fill(l,'M-15 -141L2 -111 -3 -119ZM-19 -138L-35 -124 -33 -129ZM-23 -85L23 -93 -17 -87Z');
  line(g,r,3,-26,-84,17,-90);
  line(g,b,4,-27,-79,18,-86);
  fill(b,'M-8 -177L22 -175 21 -163 26 -157 21 -156 18 -144 10 -145 3 -133 -12 -142Z');
  g.save();
  g.translate(0,-160);
  g.rotate(.09+lean*.07);
  g.translate(0,160);
  fill(b,'M-15 -173Q-59 -187 -63 -162Q-51 -179 -41 -168Q-68 -166 -79 -179Q-66 -158 -39 -162L-58 -157 -12 -157Z');
  fill(b,'M-55 -159Q-23 -183 -3 -196L7 -197Q16 -194 61 -166L70 -158Q15 -162 -55 -159Z');
  fill(f,'M-45 -163L-1 -193 8 -193 52 -166 17 -169 -31 -163Z');
  for(let i=-43;i<59;i+=5) line(g,i%3 ? b : l,1.1,3+i*.17,-192,i,-164+(i%4));
  fill(b,'M-57 -159L-27 -166 40 -165 71 -158 52 -158 40 -154 -33 -155Z');
  line(g,l,1,-36,-163,5,-164,58,-161);
  g.restore();
  silk(g,t,-8,-144,r,wind);
  fill(r,'M-15 -150L20 -145 13 -137 -3 -136 -21 -145Z');
  // An articulated shoulder rotates the grip into an overhead guard.
  g.save();
  g.translate(0,-126);
  const raise = Math.max(0, -angle-.2);
  g.rotate(-raise*.56);
  g.translate(0,126);
  fill(b,'M-15 -136Q2 -148 20 -125Q31 -106 46 -104 L48 -94 Q26 -95 8 -81 Q-3 -75 -29 -84 Q-16 -95 -15 -136Z');
  fill(f,'M-12 -131L10 -121 -2 -122 25 -100 -5 -114 -15 -100ZM13 -92L34 -103 28 -98Z');
  fill(l,'M-12 -133L5 -128 -1 -129 25 -109 0 -125ZM32 -105L26 -92 35 -103Z');
  if(reach>.01) katana(g,p,angle+raise*.56,reach,false,ink,trail);
  dot(g,b,39,-97,8,6);
  line(g,l,1.2,36,-101,42,-100);
  g.restore();
  g.restore();
}

export function raider(g,p,t,run,lunge,bob) {
  const b=p.body, f=p.fold, r=p.red, l=p.light;
  const step=Math.sin(run*19)*(1-lunge);
  g.save();
  const stride=.56+step*.57+lunge*.27;
  // The leading sandal stays on the ground as the stride opens. The
  // rear leg can leave the ground without either ankle sinking through it.
  const planted=81*Math.cos(stride)+18*Math.abs(Math.sin(stride));
  for(const s of [-1,1]) {
    g.save();
    g.translate(-9,-64);
    g.scale(1,64/planted);
    g.rotate(s*stride);
    paint(g,b,'M-17 -10L14 -7 10 33 5 71 18 77 16 81 -8 81 -13 52 -22 36 -10 33 -22 22Z');
    paint(g,f,'M-10 2L-17 24 2 40 -6 21Z');
    for(let j=0;j<4;j++)line(g,f,1.4,-11,47+j*6,5,52+j*6);
    g.restore();
  }
  g.translate(0,bob);
  drape(g,p,t,-19,-61,84,.2+lunge);
  paint(g,b,'M-32 -78Q-9 -120 7 -123Q41 -132 35 -106 Q19 -72 35 -51 C-14 -73 -21 -31 -69 -44 Q-39 -60 -32 -78Z');
  paint(g,f,'M-44 -62L-5 -89 -8 -76 14 -80 -5 -72ZM-22 -58L11 -71 -2 -63Z');
  paint(g,b,'M15 -121Q4 -145 27 -147Q45 -148 48 -130L53 -120 44 -123 41 -109 17 -113ZM14 -138C-24 -128 -43 -156 -84 -136 C-53 -145 -33 -112 18 -128Z');
  paint(g,r,'M12 -135L52 -132 40 -119 31 -123 21 -121ZM25 -113L30 -107 39 -109 41 -116Z');
  paint(g,l,'M30 -129L44 -127 41 -124Z');
  paint(g,b,'M13 -113Q-12 -124 -35 -94 Q-68 -112 -96 -101 Q-63 -99 -45 -80 Q-18 -65 13 -113Z');
  paint(g,f,'M-2 -111L-29 -88 -14 -93Z');
  g.save();
  g.translate(8,-106);
  g.rotate((lunge-1)*.7);
  g.translate(-8,106);
  paint(g,b,'M3 -115L44 -106 44 -91 10 -78 -2 -90Z');
  line(g,f,2,7,-108,33,-101);
  katana(g,p,0,.86,true);
  dot(g,b,39,-97,8,7);
  g.restore();
  g.restore();
}

// Lamellar plates overlap the shoulders. The broken guard keeps its
// horned kabuto so the second beat reads as the same opponent.
export function warlord(g,p,t,armored,phantom) {
  const lacquer=phantom ? '#ad1c20' : '#95231d';
  const trim=phantom ? '#ffca62' : '#e6ad59';
  if (phantom) {
    drape(g,{body:lacquer,fold:p.red},t,-9,-112,172,1.85);
    drape(g,{body:p.red,fold:lacquer},t+.48,-20,-77,147,1.2);
  }
  paint(g,p.body,'M-5 -119 Q-8 -171 23 -173 Q54 -175 58 -131 L70 -117 Q37 -132 -5 -119Z');
  paint(g,lacquer,'M-15 -123Q7 -147 62 -137 L69 -131 Q23 -135 -15 -116Z');
  paint(g,trim,'M28 -141 Q-16 -152 -22 -200 Q-4 -165 31 -159 Q58 -158 78 -194 Q72 -155 36 -141 L32 -132Z');
  paint(g,p.red,'M13 -127Q46 -119 53 -126L47 -106 28 -105Z');
  line(g,'#fff0ac',3,27,-124,45,-121);
  if (!armored) return;
  for (let j=0;j<5;j++) {
    g.save();
    g.translate(-5-j*3,-109+j*14);
    g.rotate(-.12+j*.04);
    paint(g,lacquer,'M-35 -4Q-10 -13 29 -4L35 13 Q-4 5 -47 15Z');
    paint(g,p.red,'M-39 5 Q-20 -6 29 0 L32 5 Q-8 -2 -39 8Z');
    line(g,trim,1.4,-41,11,-10,7,32,10);
    for (const x of [-27,-13,4,18]) dot(g,trim,x,1,1.65,2.4);
    g.restore();
  }
  paint(g,lacquer,'M-58 -97Q-54 -139 -10 -131 L9 -107 Q-27 -106 -58 -86Z');
  line(g,trim,2,-56,-90,-37,-106,6,-110);
  line(g,p.red,4,-54,-103,-37,-117,-1,-119);
}
