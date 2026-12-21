const gold='#ff9e28', chalk='#ece6db', red='#ef3038', black='#08080a';
const sat=x=>Math.min(1,Math.max(0,x));
const rand=n=>{const a=Math.sin(n*237.77+353.8)*37139;return a-Math.floor(a)};
const sky=new Image();
sky.src='./foundry.png';

export class Foundry {
  constructor(canvas,sdk){
    this.canvas=canvas;
    this.c=canvas.getContext('2d');
    this.sdk=sdk;
    this.reset();
    this.resize();
    addEventListener('resize',()=>this.resize());
  }
  reset(){
    this.sparks=[];this.shock=0;this.pulse=0;this.flare=0;this.impact=0;this.fragments=[];
  }
  resize(){
    const d=Math.min(devicePixelRatio||1,2);
    this.w=innerWidth;this.h=innerHeight;
    this.canvas.width=this.w*d;this.canvas.height=this.h*d;
    this.c.setTransform(d,0,0,d,0,0);
    this.u=Math.min(this.h/800,this.w/790);
    // Reuse one print-grain tile across the basalt faces and iron.
    const tile=document.createElement('canvas');tile.width=tile.height=256;
    const g=tile.getContext('2d');
    for(let i=0;i<17000;i++) {
      g.fillStyle=i%2?'#fff4d317':'#00000042';
      g.fillRect(Math.random()*256,Math.random()*256,1+Math.random()**12*7,1);
    }
    this.grain=this.c.createPattern(tile,'repeat');
  }
  poly(color,...points){
    const c=this.c;
    c.fillStyle=color;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath(); c.fill();
  }
  line(color,width,...points){
    const c=this.c;
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.stroke();
  }
  light(x,y,w,h,color){
    const c=this.c;
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  beat(b,game){
    this.pulse=.45+.55*b.strength;
    this.burst('beat',game);
  }
  burst(type,game){
    const wound=type==='wound',small=type==='beat',drop=type==='drop';
    const force=small?.2:drop || type==='split'?1.6:type==='tooth'?.58:1;
    this.shock=force;
    if(type==='split' || type==='wound' || type==='slam'){
      this.fragments.push({time:game.now,x:game.angle*179,type});
    }
    if(!small)this.flare=force;
    if(type==='slam' || type==='split')this.impact=1;
    for(let i=0;i<Math.ceil(50*force);i++){
      const v=Math.random(),s=i%2?1:-1;
      this.sparks.push({x:game.angle*179+s*v*68,y:0,dx:s*(80+Math.random()*520),
        dy:-80-Math.random()*520*force,age:0,life:.13+Math.random()*.48,
        color:wound?red:i%4?gold:chalk,size:1+2*v});
    }
  }
  embers(t,num,menu){
    const {w,h,c}=this;
    for(let i=0;i<num;i++){
      const a=rand(i+109),f=(rand(i)+t*(.035+a*.065))%1;
      const x=(menu ? .32+.7*rand(i+234) : rand(i+234)-.5)*w+Math.sin(i+f*3)*f*55;
      const y=(1-f)*h;
      c.globalAlpha=Math.sin(f*Math.PI)*(.25+a*.7);
      this.line(a>.86?'#ffcc6e':'#ff690c',.55+a*1.3,x,y,x+a*3,y-a*5);
    }
    c.globalAlpha=1;
  }
  draw(game,ms,dt,audio){
    const {w,h,c,u,sdk}=this;
    if(sdk.state==='ready'){
      c.clearRect(0,0,w,h);
      this.embers(ms,87,true);
      return;
    }
    if (sdk.state!=='playing')dt=0;
    this.shock=Math.max(0,this.shock-dt*6);
    this.pulse=Math.max(0,this.pulse-dt*3.7);
    this.flare=Math.max(0,this.flare-dt*3.4);
    this.impact=Math.max(0,this.impact-dt*5.5);
    const {progress,tier}=sdk.getIntensityPhase();
    const t=game.now, sections=sdk.analysis.sections,drop=sdk.analysis.drops[0];
    const crush=sat((t-drop.preBuildStart)/(drop.t-drop.preBuildStart))*(t<drop.t);
    this.t=t;
    this.tier=tier;
    this.zSpeed=sdk.getDifficultyScale().speedMult*(.94+.06*tier);
    this.horizon=h*(w<h?.35:.405);
    this.contact=h*(w<h?.72:.785);
    const turn=(t-sections[1].start)*Math.PI/1.88;
    const roll=turn>=0 && turn<Math.PI?Math.sin(turn)*.19:0;
    c.fillStyle=black;c.fillRect(0,0,w,h);
    c.save();c.translate(w*.5+u*this.shock*Math.sin(ms*175)*6,h*.5+u*(this.pulse*(3+audio.sub*7)+this.shock*5));
    c.rotate(roll-game.angle*.044);c.translate(0,-h*.5);
    this.sky(game,crush,drop);
    this.cliffs(t,crush);
    this.embers(t,Math.floor((95+tier*24)*(1-crush*.85)),false);
    this.rail(game);
    this.events(game);
    this.contactMarks(game);
    this.hammer(game,dt);
    c.restore();
    const shade=c.createRadialGradient(w/2,h*.5,h*.24,w/2,h*.5,Math.hypot(w,h)*.53);
    shade.addColorStop(0,'transparent');shade.addColorStop(1,'#000000b3');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    c.fillStyle=this.grain;c.globalAlpha=.45;c.fillRect(0,0,w,h);c.globalAlpha=1;
    if(t-game.damage<.48 && !game.broken){
      const wound=sat(1-(t-game.damage)/.48);
      c.strokeStyle=`rgba(223,41,53,${wound})`;c.lineWidth=18*wound;c.strokeRect(0,0,w,h);
      c.fillStyle=`rgba(223,41,53,${wound*.21})`;c.fillRect(0,0,w,h);
    }
    this.gauges(game,progress);
  }
  sky(game,crush,drop){
    const {h,w,c,t,horizon:y}=this;
    const finale=sat((t-game.bars.at(-1).t)/1.48);
    const split=h*(finale*(.075+game.cores*.009)+(.004+.003*Math.sin(t*4))*(t>=drop.t)+.012*this.impact*game.hot);
    const ht=y*1.68,wide=ht*1.777;
    const cx=wide*.681;
    this.light(0,y,w,.65*h,'#f45e12');
    if(sky.naturalWidth){
      for(const sign of [-1,1]){
        c.save();
        c.beginPath();c.moveTo(sign*split,0);
        for(let j=0;j<=24;j++) c.lineTo(sign*split+(rand(j)-.5)*wide*.015,y*j/24);
        c.lineTo(sign*w,y);c.lineTo(sign*w,-h);c.lineTo(0,-h);c.clip();
        c.drawImage(sky,-cx+sign*split,y-ht*.61,wide,ht);
        c.restore();
      }
    }
    if(split>0) {
      const seam=[];
      for (let j=0;j<=24;j++)seam.push(-split+(rand(j)-.5)*wide*.015,y*j/24);
      for (let j=24;j>=0;j--)seam.push(split+(rand(j)-.5)*wide*.015,y*j/24);
      this.poly('#ffba31',...seam);
      this.light(0,y*.52,split*4,y,'#fff392');
    }
    const shadow=c.createLinearGradient(0,0,0,y);
    shadow.addColorStop(0,'#08080ac9');shadow.addColorStop(.38,'#08080a00');shadow.addColorStop(1,'#09080a22');
    c.fillStyle=shadow;c.fillRect(-w,-h,w*2,y+h);
    if(t<drop.t){
      c.fillStyle=`rgba(22,22,28,${.32+crush*.43})`;c.fillRect(-w,0,w*2,y);
    }
    this.light(0,y,w*.53,h*.29,game.hot?'#ffba39':'#f76219b0');
    // Foothills break up the horizon, leaving a glowing slit at the rail head.
    for(let layer=0;layer<3;layer++) {
      const ridge=[-w,h];
      for(let j=-60;j<=60;j++){
        const x=j*h*.008;
        const height=.012*(2-layer)+Math.abs(j)*.003+rand(j+layer*67)*(.017+Math.abs(j)*.0006);
        ridge.push(x,y+h*(.028+layer*.018-height));
      }
      this.poly(['#632b1d','#351917','#120e12'][layer],...ridge,w,h);
    }
    this.light(0,y,h*.16,h*.09,'#ff8914eb');
    for(let j=0;j<42;j++){
      const x=(rand(541+j)-.5)*wide*.63;
      const sy=y*(rand(j+89)+.03*Math.sin(t+j));
      const size=(1+rand(j+234)*6)*this.u;
      this.poly(black,x,sy,x-size,sy-size,x+size*.2,sy-size*3,x+size*.8,sy-size);
    }
    if(game.hot || t>=drop.t) {
      for(let k=0;k<Math.min(7,2+game.cores);k++){
        const s=k%2?1:-1,cy=y*(.87-.095*k);
        this.line('#ffae46',1.2,0,cy,s*wide*.025,cy-y*.09,s*wide*.04,cy-y*.075,s*wide*.063,cy-y*.23);
      }
    }
  }
  cliffs(t,crush){
    const {w,h,c,horizon:y,tier}=this;
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      for(let i=21;i>=0;i--){
        const z=(i-t*.95*this.zSpeed%1)/21;
        const d=(1.1-z)**2, n=i+Math.floor(t*.95*this.zSpeed)+s*53;
        const x=(.058+d*.61-crush*.06)*Math.min(w,h*1.98);
        const high=y-h*(.078+rand(n)*.94)*d;
        const width=h*(.065+d*.32),dx=d*h*(.15+rand(n+2)*.38);
        const edge=x+width*.17;
        this.poly(n%2?'#100e11':'#161419',x,high,edge,high-width*.1,x+width*1.4,high-width*.3,x+width+dx,h*1.4,x+dx,h*1.4);
        this.poly('#08080b',edge,high-width*.1,x+width,high-width*.23,x+dx+width,h*1.4,x+dx+width*.08,h*1.4);
        this.poly('#514034',x,high,edge,high-width*.1,x+width*.03,high+width*.24,x+dx,h*1.4);
        this.line(n%3?'#835237':'#dc791e',1.2,x,high,x+dx,h*1.4);
        for(let j=0;j<5;j++){
          const f=rand(n*51+j), tx=x+width*f;
          this.poly('#00000059',tx,high,tx+width*.09,high,tx+dx*.75,high+(h*1.4-high)*.76);
        }
        if(n%3===0 || tier===4){
          const low=high+width*.38;
          const lip=x+width*.18;
          this.poly('#e76519',lip,low,lip+width*.046,low-width*.16,lip+width*.024,low,x+dx+width*.15,h*1.4);
          this.line('#fe942c',.6+1.2*d,lip,low,lip+width*.024,low+width*.14,lip,low+width*.22);
          this.light(lip,low,width*.23,width*.62,'#fb5a0b30');
        }
      }
      c.restore();
    }
  }
  pos(time){
    const z=(time-this.t)*this.zSpeed;
    const f=1/Math.max(.33,1+1.65*z);
    const y=this.horizon+(this.contact-this.horizon)*f;
    return {f,y,x:this.u*75*(1-f)*sat(f*5)*Math.sin(.83*time),r:this.u*302*f};
  }
  rail(game){
    const {t,c,u}=this;
    const bars=game.bars.filter(b=>b.gap && b.end>t-.45 && b.tail<t+6);
    const strip=(a,b,l,r,color)=>{
      this.poly(color,a.x+l*a.r,a.y,a.x+r*a.r,a.y,b.x+r*b.r,b.y,b.x+l*b.r,b.y);
    };
    const top=Math.floor(t*9)+56;
    const vanishing=this.pos(top/9);
    this.poly('#181318',0,this.horizon,vanishing.x-vanishing.r,vanishing.y+1,vanishing.x+vanishing.r,vanishing.y+1);
    for(const s of [-1,1]) this.line('#fd9829',1,0,this.horizon,vanishing.x+s*vanishing.r,vanishing.y);
    for(let j=top;j>=top-60;j--){
      const time=j/9,a=this.pos(time), b=this.pos(time-1/9);
      const br=bars.find(q=>q.tail<time && time<=q.end);
      const s=br?.side||0, l=s<0?.35:-1,r=s>0?-.35:1;
      strip(a,b,l,r,j%2?'#28262a':'#232126');
      strip(a,b,l,(l+r)*.5,'#ffffff09');
      this.line('#09090d',Math.max(.5,u*a.f*3),a.x+a.r*l,a.y,a.x+a.r*r,a.y);
      for(const side of [-1,1]){
        const edge=side===1?r:l;
        strip(a,b,edge,edge-side*.08,'#0c0b0e');
        strip(a,b,edge,edge-side*.018,br?chalk:'#bd9773');
        strip(a,b,edge-side*.12,edge-side*.16,j%4?'#625044':'#987255');
        strip(a,b,edge-side*.165,edge-side*.195,black);
        if(j%2)strip(a,b,edge-side*.096,edge-side*.112,gold);
      }
      if(!s) {
        strip(a,b,-.16,.16,'#17161a');
        strip(a,b,-.006,.006,game.hot?gold:'#655a50');
        if(j%4===0)this.line('#ada294',u*a.f*2,a.x-a.r*.13,a.y,a.x,a.y-4*a.f,a.x+a.r*.13,a.y);
      }else if(br.shortcut){
        const cast=game.flight===br;
        strip(a,b,s*(cast?.39:.70),s*(cast?1:.74),cast?gold:'#e48a25');
        if(cast)strip(a,b,s*.58,s*.64,'#ffec9a');
      }
    }
    const edge=this.pos(t+1.25);
    const bank=game.angle;
    const x=bank*179*u, y=this.contact;
    if (game.ribbonUntil>t || game.flight) {
      this.poly('#ff5f07',x-45*u,y,x+45*u,y,x+78*u+bank*120*u,this.h*1.1,x-78*u+bank*120*u,this.h*1.1);
      this.light(x,y,155*u,112*u,'#ff9900d9');
    }
    this.line('#ece6dbbd',2.3*u,x,y,edge.x+bank*edge.r*.84,edge.y);
  }
  events(game){
    const {c,t,u}=this;
    const events=[];
    for(const b of game.bars){
      if(b.t>t+4 || b.end<t-.2)continue;
      if(!b.struck)events.push([b.t,b.landing?'core':'ingot',b]);
      if (b.closed) continue;
      if (b.wall){
        events.push([b.tooth,'wall',b],[b.tail,'tail',b]);
        if(b.second)events.push([b.second,'wall',b]);
      }
      if(b.gap)events.push([b.tail,'lip',b]);
      if(b.core)events.push([b.end,'core',b]);
    }
    for(const [at,type,b] of events.sort((a,b)=>b[0]-a[0])){
      if(at<t-.14 || at>t+3.6)continue;
      const {x,y,f}=this.pos(at);
      c.save();c.translate(x,y);c.scale(f*u,f*u);
      if(type==='wall'){
        this.light(0,-25,490,225,'#f0142fb0');
        this.poly('#610913',-351,0,-327,-64,327,-64,351,0);
        for(let j=-4;j<=4;j++){
          const p=j*73;
          this.poly(red,p-35,0,p-29,-53,p+9,-112,p+30,-38,p+34,0);
          this.poly('#aa111f',p+9,-112,p+30,-38,p+34,0,p+6,-15);
          this.line('#ffb6a6',3,p-29,-53,p+9,-112,p+17,-85);
        }
        this.line('#ffccc3',4,-51,-133,0,-107,51,-133);
      }else if(type==='tail'){
        this.poly(gold,-323,-18,323,-18,335,0,-335,0);
        this.line('#ffedba',5,-320,-18,320,-18);
      }else if(type==='lip'){
        c.scale(-b.side,1);
        for(let i=0;i<2;i++)this.line(chalk,12,148+i*53,-98,189+i*53,-69,148+i*53,-40);
        if(b.shortcut)this.line(gold,9,-185,-103,-160,-70,-185,-37,-210,-70,-185,-103);
      }else if(type==='core'){
        const owner=b.landing && at===b.t ? game.bars[b.i-1] : b;
        c.translate(owner.side*178,0);
        this.light(0,-75,162,203,'#f99228cf');
        for(let s of [-1,1]){
          c.save();c.scale(s,1);
          const offset=owner.jaws?sat((at-t-1)/.45)*32*Math.sin(t*8)*s:0;
          c.translate(0,offset);
          this.poly('#141316',7,0,7,-159,52,-187,101,-80,83,0);
          this.poly('#433833',7,-159,52,-187,43,-51,11,0);
          this.line(gold,8,7,0,7,-63,20,-88,7,-159);
          this.line('#d3913d',3,7,-159,52,-187,101,-80);
          c.restore();
        }
      }else{
        this.light(0,-33,260,155,'#ff8813db');
        this.poly('#ce550d',-135,0,-118,-50,118,-50,135,0);
        this.poly(gold,-118,-50,-84,-75,84,-75,118,-50);
        this.poly('#ffbf43',-119,-49,118,-49,103,-9,-105,-9);
        this.line('#fff5b1',5,-118,-50,118,-50);
        this.line('#4b2307',6,-24,-38,0,-20,24,-38);
        this.line(gold,4,-286,0,286,0);
        for(const s of [-1,1])this.poly('#ffbb49',s*278,-14,s*318,-14,s*318,4,s*278,4);
      }
      c.restore();
    }
  }
  contactMarks(game){
    const {c,t,u,contact}=this;
    const timing=game.bars.some(b=>!b.struck && Math.abs(t-b.t)<=game.window
        || !b.closed && b.wall && Math.abs(t-b.tail)<=game.window);
    c.save();c.translate(0,contact);c.scale(u,u);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      if(timing)this.light(302,0,116,45,'#ffb337');
      this.poly('#0b0a0a',252,0,296,-15,344,-15,351,15,296,15);
      this.poly(timing?gold:chalk,264,0,298,-10,338,-10,342,10,298,10);
      this.line('#251d17',4,317,-10,321,10);
      if(timing)this.line('#fff7c8',4,150,0,335,0);
      c.restore();
    }
    for(const part of this.fragments){
      const age=t-part.time;
      const k=sat((age-.05)/.38);
      c.save();c.translate(part.x,0);
      for(const sign of [-1,1]){
        c.save();c.scale(sign,1);
        if(part.type==='split'){
          c.translate(12+k*350,-k*(1-k)*310+155*k*k);c.rotate(k*1.5);
          this.poly('#171317',0,0,8,-162,58,-183,105,-63,85,0);
          this.line(gold,6,0,0,3,-58,21,-82,8,-162,58,-183);
        } else if(part.type==='slam'){
          this.poly('#ffbd44',0,-6,96+100*k,-10,165+128*k,45*k,0,17);
        } else {
          this.line(red,5,0,-4,75*k,-22,106*k,3,210*k,-14);
        }
        c.restore();
      }
      c.restore();
    }
    this.fragments=this.fragments.filter(p=>t-p.time<(p.type==='split'?.42:.20));
    c.restore();
  }
  hammer(game,dt){
    const {c,u,t,contact:y}=this;
    const age=t-game.impact;
    const crush=age<.05?1:Math.max(0,1-(age-.05)*11);
    const lift=age<.05?0:Math.max(0,1-(age-.05)*3.8);
    const hit=sat(1-(t-game.damage)*2.8);
    const down=game.lockUntil>t;
    const x=game.angle*179*u;
    c.save();c.translate(x,y);c.scale(u,u);
    this.light(0,4,195,42,'#000000');
    if(game.brace){
      this.poly('#ece6db44',-165,-142,0,-173,165,-142,141,-38,0,14,-141,-38);
      this.line(game.clampBar?gold:chalk,6,-145,-32,-165,-142,0,-173,165,-142,145,-32);
      this.line(chalk,2,-151,-135,0,-160,151,-135);
    }
    c.translate(0,crush*9-44*Math.sin(Math.PI*lift)+hit*27-(down?20:0));
    c.rotate(game.angle*.19+hit*.3);
    c.scale(1+crush*.12,1-crush*.19);
    // Long foreshortened haft, metal bindings and a double-bevel striking face.
    this.poly('#100f12',-16,-31,16,-31,31,210,-31,210);
    this.poly('#786958',-13,-10,-6,-10,-9,210,-24,210);
    this.poly('#383338',0,-10,13,-10,24,210,0,210);
    for(let j=0;j<8;j++){
      const i=26+j*22,r=17+j;
      this.line('#928574',3,-r,i+6,r,i);
    }
    if(game.hot || game.cuts===3)this.light(0,-46,210,180,'#ffad29be');
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      const face=hit>.7?red:game.hot?'#ffbc49':chalk;
      this.poly(black,0,-104,91,-104,126,-85,134,-15,116,0,0,0);
      this.poly('#898379',0,-100,89,-100,122,-83,0,-80);
      this.poly(face,0,-80,122,-83,128,-19,112,-8,0,-8);
      this.poly('#b2aa9c',107,-77,122,-83,128,-19,110,-28);
      this.poly('#453e38',0,-20,108,-24,128,-19,112,-7,0,-7);
      this.poly('#161519',37,-100,48,-100,61,-80,63,-8,49,-8,46,-80);
      this.line('#fffbdf',3,54,-79,120,-82,126,-22);
      this.poly('#776c5b',75,-72,99,-73,102,-32,83,-31);
      this.poly('#272328',80,-67,96,-68,98,-36,86,-36);
      this.line(gold,3,85,-63,92,-64,94,-42);
      c.restore();
    }
    this.poly('#131215',-37,-89,32,-89,43,-73,43,-12,0,5,-43,-12,-43,-73);
    this.line('#bdb09b',2,-34,-74,34,-74,34,-18,0,-4,-34,-18,-34,-74);
    for(let j=0;j<3;j++){
      const a=j*16-15;
      this.poly(j<game.cuts || game.hot?gold:'#675d50',a-8,-27,a,-61,a+9,-61,a+1,-27);
    }
    if(game.broken){
      this.line(black,14,-43,-104,-14,-75,-24,-47,12,-29,24,-7);
      this.line(red,5,-43,-104,-14,-75,-24,-47,12,-29,24,-7);
    }
    c.restore();
    if(this.flare>0)this.light(x,y,u*270*this.flare,u*90*this.flare,hit?'#ff243597':'#ffae3698');
    for(const p of this.sparks){
      if(age>.05){
        p.age+=dt;p.x+=dt*p.dx;p.y+=dt*p.dy;p.dy+=dt*850;
      }
      c.globalAlpha=sat(1-p.age/p.life);
      this.line(p.color,p.size*u,p.x*u,y+p.y*u,(p.x+p.dx*.032)*u,y+(p.y+p.dy*.032)*u);
    }
    c.globalAlpha=1;
    this.sparks=this.sparks.filter(p=>p.age<p.life);
  }
  gauges(game,progress){
    const {w,h,c,sdk,u}=this;
    const bar=Math.min(w*.33,370*u), y=h*.042;
    c.save();c.translate(0,w<700?h*.086:y);
    for(let j=0;j<4;j++){
      const s=[0,.22,.48,.78,1];
      const x=w*.5+bar*(s[j]-.5),len=bar*(s[j+1]-s[j])-4;
      c.fillStyle='#736556';c.fillRect(x,0,len,3);
      c.fillStyle=gold;c.fillRect(x,0,sat((progress-s[j])/(s[j+1]-s[j]))*len,3);
    }
    c.restore();
    const k=Math.max(.72,u),x=Math.max(20,w*.043);
    c.save();c.translate(x,Math.max(h*(w<h?.178:.215),h*(w<h?.11:.135)+46));c.scale(k,k);
    for(let j=0;j<9;j++){
      const a=j*15;
      this.poly(j<Math.ceil(sdk.health/12)?sdk.health>30?chalk:red:'#4b4141',a,0,a+10,0,a+7,10,a-3,10);
    }
    c.translate((w-x*2)/k,0);
    for(let j=0;j<4;j++){
      const a=-13-j*21;
      this.poly(sdk.riskMultiplier>=2**j?gold:'#544a40',a,0,a+14,0,a+10,10,a-4,10);
    }
    c.restore();
  }
}
