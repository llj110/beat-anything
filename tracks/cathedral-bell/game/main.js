import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js';
import { Defense } from './score.js';

// Canvas choreography shares the transport and the scored events below.
const tau=Math.PI*2;
const ink='#160e0b', gold='#edbb61', pale='#fff4ca';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{ const u=clamp(x); return u*u*(3-2*u) };
const mix=(a,b,t)=>a+(b-a)*t;
const frac=x=>x-Math.floor(x);
const rand=i=>frac(Math.sin(i*234.27+2)*13259.234);
const pathCache=new Map();
function vector(d) {
  if(!pathCache.has(d)) pathCache.set(d,new Path2D(d));
  return pathCache.get(d);
}

function createScene(canvas, nave, sdk, ui) {
  const c=canvas.getContext('2d');
  let W,H,X,Y,L,A,S,dpr,screen,targets,game;
  let angle=0,velocity=0,swing=-10,goal=0,crack=-10,beam=null;
  let sparks=[],hits=[],trail=[];
  const drops=sdk.analysis.sections.filter(s=>s.label==='drop');
  const beatLength=sdk.analysis.meta.beatInterval || 60/sdk.analysis.meta.bpm;
  const resonance=t=>beam?smooth(1-(t-beam.t)/(beatLength*1.65)):0;
  const echoLight=t=>beam?smooth((beam.t+beatLength*1.72-t)/(.92*beatLength)):0;
  const at=a=>({x:X+L*Math.sin(a),y:Y+L*Math.cos(a)});
  function resize() {
    const w=innerWidth,h=innerHeight;
    dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    H=900; W=w/h*H; X=W/2; screen=h/H;
    c.setTransform(dpr*screen,0,0,dpr*screen,0,0);
    c.lineCap='round';c.lineJoin='round';
    const narrow=clamp((1040-W)/650);
    S=Math.min(1.1,Math.max(.55,W/990));
    Y=138+narrow*90; L=542-narrow*60;
    A=Math.asin(Math.min(.776,W*.318/L));
    targets=[at(-A),at(0),at(A)];
    targets.forEach(({x,y},j)=>{
      ui.keys[j].style.left=x/W*100+'%';
      ui.keys[j].style.top=(y+77*S)/9+'%';
    });
    trail=[];sparks=[];hits=[];
  }
  function local(x,y,a,s,fn) {
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);fn();c.restore();
  }
  function paint(p,fill,line,width=1) {
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p)}
  }
  const shape=(d,...args)=>paint(vector(d),...args);
  function oval(x,y,rx,ry,fill,line,width) {
    const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,tau);paint(p,fill,line,width);
  }
  function gradient(x,y,u,v,colors) {
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((col,j)=>g.addColorStop(j/(colors.length-1),col)); return g;
  }
  const brass=w=>gradient(-w,0,w,0,['#613407','#c18131','#fff2a4','#bb7421','#6e350e','#eead4b','#ffe5a0']);
  function glow(x,y,r,color,alpha=1) {
    if(alpha<=0)return;
    c.save(); c.globalAlpha*=clamp(alpha);
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  function star(x,y,r,col=pale) {
    local(x,y,0,r,()=>shape('M0 -1 L.1 -.1 1 0 .1 .1 0 1 -.1 .1 -1 0 -.1 -.1Z',col));
  }
  function dust(t,title=false,pulse=0) {
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<134;i++) {
      const x=rand(i)*W+16*Math.sin(t*.37+i);
      const y=H*frac(rand(i+230)-t*(.005+.016*rand(i+450)));
      c.globalAlpha=(title && x<W*.49?.22:.78)*(.52+.46*Math.sin(i+t*1.3));
      const r=.5+1.45*rand(i+13)+pulse;
      if(i%6===0) glow(x,y,6*r,'#ffa329',.45);
      if(i%8===0) star(x,y,r*3); else oval(x,y,r*.8,r,'#ffde86');
    }
    c.restore();
  }
  function shafts(t,power) {
    c.save();c.globalCompositeOperation='lighter';
    for(let j=0;j<12;j++) {
      const x=X+rand(j)*860-300+Math.sin(t*.56+j)*24;
      const w=7+rand(j+45)*92;
      c.globalAlpha=clamp(power*(.23+rand(j+53)*.58));
      c.fillStyle=gradient(x,0,x-445,850,['#ffc15f00','#ffd67774','#ffc56900']);
      c.beginPath();c.moveTo(x,-5);c.lineTo(x+w,-5);c.lineTo(x-445+w*2,870);c.lineTo(x-445-w,870);c.fill();
    }
    c.restore();
  }
  // Bake one amber exposure of the painted nave. The masonry keeps its carving,
  // and the floor can reflect the actual tracery, including the dark lead seams.
  function gildedNave() {
    const map=document.createElement('canvas');
    map.width=1672;map.height=660;
    const ctx=map.getContext('2d');
    ctx.drawImage(nave,0,0);
    const pixels=ctx.getImageData(0,0,map.width,map.height), p=pixels.data;
    for(let y=0;y<map.height;y++) {
      const foot=smooth((660-y)/114);
      for(let x=0;x<map.width;x++) {
        const i=(y*map.width+x)*4, r=Math.abs(x-map.width/2);
        const l=Math.max(0,.3*p[i]+.56*p[i+1]+.14*p[i+2]-16);
        p[i]=l*2.7;p[i+1]=l*1.43;p[i+2]=l*.39;
        p[i+3]=255*foot*(r>460?smooth((r-508)/49):smooth((416-r)/120));
      }
    }
    ctx.putImageData(pixels,0,0);
    return map;
  }
  const sunlit=gildedNave();
  function floodNave(t,w,top,power) {
    if(power<=0)return;
    c.save();c.globalCompositeOperation='lighter';
    // Register the light with the two pairs of columns in the 1672×941 plate.
    c.save();c.translate(X,top);c.scale(w/1672,w/1672);
    c.globalAlpha=power*.86;
    c.drawImage(sunlit,0,0,328,660,-836,0,328,660);
    c.drawImage(sunlit,1344,0,328,660,508,0,328,660);
    c.restore();
    for(const side of [-1,1]) {
      c.save();c.translate(X,top);c.scale(side*w/1672,w/1672);
      c.globalAlpha=power;
      glow(562,193,221,'#ff961d',.56);
      glow(775,479,210,'#ff8b19',.48);
      // Fans of diffuse light and narrow slits through the outer lancets.
      for(let j=0;j<11;j++) {
        const x=433+rand(j+6)*94,y=90+rand(j+87)*133;
        const spread=j%3===0?62:4+rand(j)*17;
        local(x,y,.49+j*.076+.022*Math.sin(t*1.7+j),1,()=>{
          c.globalAlpha=power*(j%3===0?.23:.135);
          c.scale(1,spread);
          shape('M0 -.14L665 -1.7V1.7L0 .14Z',
            gradient(0,0,665,0,['#ffb23900','#ffc04b','#ffac33ac','#ff972000']));
        });
      }
      c.restore();
    }
    // Foreshorten and ripple the mirrored rose across the marble.
    c.translate(X,810);c.scale(Math.min(W/1520,1.36),1);
    c.globalAlpha=power;
    c.save();c.scale(1,.175);glow(0,0,706,'#ff930f',.5);c.restore();
    for(let j=0;j<54;j++) {
      const u=j/54, half=516+u*165;
      const ripple=2*Math.sin(j*2.7+t*3)+rand(j+31)*3;
      c.globalAlpha=power*(.52+.31*rand(j+8))*smooth(j/10)*(1-.48*smooth((j-34)/14));
      c.drawImage(sunlit,420,144+Math.abs(31-j)*12,832,12,-half+ripple,-54+j*3,half*2,3.1);
    }
    for(let i=0;i<78;i++) {
      const x=(rand(i+18)-.5)*1080,y=rand(i+51)*117-34;
      c.globalAlpha=power*(.31+.28*Math.sin(i+t*4));
      oval(x,y,3+rand(i+11)*38,.45+rand(i),'#ffcf60');
    }
    c.restore();
    glow(X,817,161*S,'#03100f',power*.89);
  }
  // Relight the painted glass itself. Three pointed lancets open on each side
  // of the dark hub, then the lead seams catch a travelling amber highlight.
  function rose(t,r,level,flash) {
    if(level<=0)return;
    glow(X,Y,r*1.16,'#010810',level*.97);
    c.save();
    c.translate(X,Y);
    const opening=.83+.17*level;
    c.scale(r/360,r/360);
    const panes=vector('M48 0Q142 -31 202 -18Q270 -55 345 0Q270 55 202 18Q142 31 48 0Z');
    for(const side of [-1,1]) {
      c.save();c.scale(side,1);
      for(let j=-1;j<=1;j++) {
        c.save();c.rotate(.68+j*.29*opening);
        const strength=level*(j===0?1:.78);
        c.globalAlpha=strength;
        c.globalCompositeOperation='overlay';
        paint(panes,gradient(40,0,340,0,['#07283b','#11edcc','#48eaff','#ffce56']));
        c.globalCompositeOperation='lighter';
        c.globalAlpha=strength*(.42+.49*flash);
        paint(panes,gradient(48,0,345,0,['#003445','#12b8a7','#229696','#ffb137']),
          '#f7c46a',1.65);
        shape('M77 0Q185 -4 219 -1Q289 -20 345 0Q292 20 219 1ZM199 0L237 -28 279 0 237 28Z',
          null,'#ffe19d',1.1);
        shape('M340 0L360 -8 371 0 360 8Z','#ffe599','#fff9d1',1);
        const d=beam?t-beam.t:0;
        const point=80+263*clamp(d/.24);
        glow(point,0,78,'#ffb137',flash*.68);
        if(flash)star(point,0,flash*(j?15:28),'#ffe599');
        c.restore();
      }
      c.save();c.rotate(.68);
      c.globalCompositeOperation='lighter';
      c.globalAlpha=level*(.48+flash*.5);
      for(const radius of [352,360]) {
        const rim=new Path2D();rim.arc(0,0,radius,-.456,.456);
        paint(rim,null,'#f0be60',radius===352?2:1);
      }
      for(let k=-4;k<=4;k++)local(0,0,k*.109,1,()=>{
        star(356,0,k%2?3:6);
      });
      c.restore();c.restore();
    }
    c.restore();
  }
  function background(t,phase,beat,toll) {
    const h=Math.max(H,W*941/1672),w=h*1672/941;
    c.fillStyle='#04100f';c.fillRect(0,0,W,H);
    const top=Y-h*(144/941);
    c.drawImage(nave,X-w/2,top,w,h);
    if(top>0) {
      c.fillStyle=gradient(0,top,0,top+85,['#04100f','#04100f00']);
      c.fillRect(0,top,W,85);
    }
    const eclipse=Math.max(...sdk.analysis.drops.map(d=>clamp((t-d.preBuildStart)/(d.t-d.preBuildStart))*clamp((d.t+.2-t)*5)));
    const inDrop=Math.max(0,...drops.map(s=>smooth((t-s.start)/.58)*smooth((s.end-t)/.78)));
    const downbeat=Math.max(0,...drops.map(s=>t<s.start?0:smooth((s.start+beatLength*2-t)/.58)));
    const flash=resonance(t);
    const fork=game.events[game.cursor];
    const gathering=fork?.reflection!=null && !fork.suppress ? smooth((t-fork.arrival)/.68) : 0;
    const dark=phase===3?.26:.07;
    c.fillStyle=gradient(0,0,0,H,['#01090787','#03100f74','#0209085c','#00070542','#000606c0']);
    c.fillRect(0,0,W,H);
    glow(X,Y,L*.97,'#01080b',dark+eclipse*.79);
    const relight=clamp((t-sdk.analysis.beats[112].t)*5);
    const light=.11+beat*.07+inDrop*.16+sdk.dropPulse*.7+toll*1.4+relight*.55;
    shafts(t,light*(1-eclipse)*(1-gathering*.65));
    c.save();c.globalCompositeOperation='lighter';
    glow(X,Y,L*1.35,'#ffbc43',light*.49);
    c.restore();
    floodNave(t,w,top,Math.max(downbeat,inDrop*(.72+.15*beat)));
    const level=Math.max(inDrop*(.69+.09*beat),flash,phase===3?.31:0);
    rose(t,Math.min(h*.403,W*.5),level,flash);
    glow(X,Y,L*.82,'#000915',gathering*.9);
    if(phase===4) chandelier(t,beat);
    dust(t,false,beat*.4);
  }
  function chandelier(t,pulse) {
    const loose=sdk.analysis.beats[90].t, end=sdk.analysis.beats[106].t;
    const fall=clamp((t-end)/.85);
    if(fall>=1)return;
    c.save(); c.globalAlpha=1-fall;
    local(X,Y-64+clamp((t-loose)*3)*62+fall*fall*480,Math.sin(t*4)*.035+fall*.75,S,()=>{
      const p=new Path2D();
      p.moveTo(-340,-100);p.quadraticCurveTo(0,188,340,-100);
      paint(p,null,ink,12);paint(p,null,gold,5);
      for(let i=-4;i<=4;i++) {
        const n=Math.abs(i);
        if(t>sdk.analysis.sections[6].start+(4-n)*1.6)continue;
        const x=i*76,y=44-144*(x/340)**2;
        local(x,y,.06*Math.sin(t*4+i),1,()=>{
          shape('M0 0V47M-7 6L0 16 7 6',null,gold,2);
          glow(0,49,36,'#ffa72a',.4+pulse*.3);
          shape('M0 34L8 47 0 69 -8 47Z','#ffb234',pale,1.5);
        });
      }
    });
    c.restore();
  }
  function arc(a,b,r,col,width) {
    const p=new Path2D();p.arc(X,Y,r,Math.PI/2-a,Math.PI/2-b);
    paint(p,null,col,width);
  }
  function leaf(fill,line=gold) {
    shape('M0 0Q-20 -17 0 -47Q20 -17 0 0Z',fill,line,2);
    shape('M0 0L0 -39M0 -10L-6 -21M0 -21L5 -29',null,line,1.1);
  }
  function altar(t,beat,phase) {
    const edge=A+.104*S;
    arc(edge,-edge,L+7*S,'#060807',10*S);
    arc(edge,-edge,L+7*S,'#aa762d',4*S);
    arc(edge,-edge,L+5*S,'#ffe599',1.25*S);
    arc(edge,-edge,L+17*S,'#c69149',1.1*S);
    arc(-edge+2*edge*phase.progress,-edge,L+17*S,'#ffedb3',3*S);
    for(let i=-16;i<=16;i++) {
      const a=edge*i/16, v=at(a);
      local(v.x,v.y,-a,S,()=>{
        shape('M0 5L3 12 0 19 -3 12Z',i%4?'#c18b43':'#ffe7a1');
      });
    }
    targets.forEach(({x,y},j)=>{
      const held=prism()?.lane===j;
      const shine=beam && (beam.from===j || beam.lane===j) ? echoLight(t) : 0;
      const next=game.events.find(e=>!e.done && e.arrival-.21<=t &&
        (e.lane===j || (e.reflection===j && !e.suppress)));
      const f=next?clamp(1-(next.t-t)/1.5):0;
      const ready=next && Math.abs(next.t-t)<=game.window;
      local(x,y,0,S,()=>{
        glow(0,0,108,held||shine?'#ffc74c':next?'#ff2242':'#057b69',held?.72:.21+.43*f+shine*.6);
        for(const side of [-1,1]) {
          c.save();c.scale(side,1);
          shape('M12 15C29 1 56 6 67 -20C76 -4 52 26 30 25Q45 40 68 25Q55 51 11 28Z','#102621',gold,2);
          shape('M30 23Q60 8 67 -20M36 27L58 33',null,'#be893f',2);
          local(22,4,.88-.27*shine,1+.23*shine,()=>leaf(held?'#cc7117':'#226854'));
          local(20,20,1.78+.15*shine,.88+.22*shine,()=>leaf(held?'#ffbe41':'#194437'));
          c.restore();
        }
        shape('M0 -39C8 -21 29 -19 31 3Q30 25 0 49Q-30 25 -31 3C-29 -19 -8 -21 0 -39Z',brass(34),ink,3);
        shape('M0 -31Q51 2 0 41Q-51 2 0 -31Z',held?'#ef941b':next?'#561023':'#073127',pale,1.8);
        shape('M0 -24L16 2 0 31 -16 2Z',held?'#fff6ad':next?'#b9213b':'#257768',ready?pale:gold,ready?4:1.6);
        star(0,2,10+beat*4,held?'#fff':pale);
        if(ready) glow(0,0,52,'#fff696',.67);
        if(shine) {
          c.globalAlpha=shine;
          glow(0,0,119,'#ffad13',.82);
          for(const side of [-1,1]) {
            local(20*side,8,.91*side,1.38,()=>leaf('#ffbd35',pale));
            star(67*side,-20,13+22*resonance(t),'#fffde3');
          }
          shape('M0 -35L22 0 0 38 -22 0Z','#fffbd0','#ffb41d',3);
          star(0,0,55,'white');
        }
      });
    });
    // A five-petal reliquary sits just below the center leaf.
    local(X,826,0,Math.min(1,S*1.23),()=>{
      for(let i=-2;i<=2;i++) {
        const live=i+2<sdk.health/20;
        local(i*22,0,i*.43,.88,()=>{
          if(live)glow(0,-22,33,'#47ffa4',.37+beat*.2);
          leaf(live?'#4ce3ac':'#221817',live?'#ffe8a4':'#92534a');
          if(!live)shape('M-7 -31L3 -23 -4 -16 6 -10',null,'#f04642',2);
        });
      }
      for(const side of [-1,1]) {
        c.save();c.scale(side,1);
        shape('M6 -2Q44 7 80 -16Q94 -27 95 -17C95 -8 82 -12 90 -16M78 -15L162 -15',null,gold,1.3);
        star(103,-15,6);c.restore();
      }
    });
    for(let j=0;j<4;j++) local(X+(j-1.5)*19,W<=H?105:32,0,.85,()=>{
      shape('M0 -8L6 0 0 8 -6 0Z',j<phase.tier?'#ffc64b':'#061210',gold,1.4);
    });
  }
  function prism() {
    const held=game.anchor;
    if(!held)return null;
    const next=game.events[game.cursor];
    return next?.kind==='heart' && next.i===held.i+1 ? null : held;
  }
  function floatingPrism(t,beat) {
    const held=prism(), echo=echoLight(t);
    if(!held && !echo)return;
    const lane=echo?beam.from:held.lane;
    const {x,y}=targets[lane];
    // Keep the cut crystal above the bell's bail and outside the returning drop.
    const age=echo?beatLength:t-sdk.analysis.beats[held.i].t;
    const offset=W<1000?76:-54*(1-smooth((age-.08)/.23));
    const dx=(lane-1)*offset, rise=209+6*Math.sin(t*6);
    local(x,y,0,S,()=>{
      c.globalAlpha=echo || 1;
      const shaft=new Path2D();
      shaft.moveTo(0,-12);shaft.lineTo(dx-14,-rise);shaft.lineTo(dx+14,-rise);shaft.closePath();
      paint(shaft,gradient(0,-12,dx,-rise,['#ffca3a00','#ffb410b0','#fff7a2']));
      c.translate(dx,-rise);
      glow(0,0,86,'#ff9200',.86);glow(0,0,53,'#ffcc28',.91);
      shape('M0 -47L27 -6 19 19 0 46 -19 19 -27 -6Z','#b94405','#361909',6);
      shape('M0 -47L27 -6 19 19 0 46 -19 19 -27 -6Z','#ff980c','#fff5a7',2.7);
      shape('M0 -47L-27 -6 -10 5 0 -21ZM10 5L27 -6 0 -47Z','#ffe765');
      shape('M-27 -6L-10 5 0 46 -19 19ZM10 5L27 -6 19 19 0 46Z','#e26104',gold);
      shape('M0 -35L11 3 0 38 -11 3Z','#fffde3','#fff5a7',2);
      shape('M-34 3L-22 25 -5 44M34 3L22 25 5 44',null,pale,1.7);
      star(-13,-23,15+beat*7,'white');star(0,46,12+echo*11);
    });
  }
  function tether(t,x,y) {
    const flash=echoLight(t);
    const anchor=flash ? null : prism();
    if(!anchor && !flash)return;
    const a=targets[anchor?anchor.lane:beam.from];
    const b=anchor?{x,y}:targets[beam.lane];
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    if(length<42*S)return;
    local(a.x,a.y,Math.atan2(dy,dx),1,()=>{
      c.globalAlpha=anchor?smooth((length/S-42)/55):flash;
      const line=new Path2D();
      line.moveTo(0,0);line.lineTo(length,0);
      if(flash) {
        const r=50*S;
        c.fillStyle=gradient(0,-r,0,r,['#ff940000','#ff920443','#ffb50fd9','#ff920443','#ff940000']);
        c.fillRect(0,-r,length,2*r);
        const front=length*(1-clamp((t-beam.t)/.21));
        glow(front,0,98*S,'#ffcb33',.89);
        star(front,0,44*S,'white');
      }
      paint(line,null,'#07100f99',S*(5+flash*7));
      paint(line,null,'#ffb63255',S*(8+flash*22));
      paint(line,null,flash?'#ffb119':gold,S*(3+flash*12));
      paint(line,null,'#fffdf1',S*(1.3+flash*5));
      if(flash) {
        const u=clamp((t-beam.t)/beatLength);
        for(const side of [-1,1]) {
          const ripple=new Path2D();
          const h=side*S*(5+42*Math.sin(Math.PI*u));
          ripple.moveTo(0,0);
          ripple.bezierCurveTo(.32*length,h,.68*length,h,length,0);
          paint(ripple,null,'#ffda86',1.5*S);
          star(length*(side>0?u:1-u),h*3*u*(1-u),14*S);
        }
      }
    });
  }
  function bob(t) {
    const next=game.events[game.cursor];
    const retract=sdk.autoPlay && next ? smooth((next.t-t)/.21) : 1;
    const length=L-35*S*smooth((t-swing)*3)*retract;
    return {length,x:X+length*Math.sin(angle),y:Y+length*Math.cos(angle)};
  }
  function censer(t,beat,{x,y,length}) {
    const a=angle;
    const push=clamp(1-(t-swing)/.045);
    trail.push({x,y,t,a});
    trail=trail.filter(p=>t-p.t<.15).slice(-22);
    if(trail.length>1 && Math.abs(velocity)>.3) {
      // A single tapered ribbon avoids bright joints at high refresh rates.
      const start=trail[0],ribbon=new Path2D(),spine=new Path2D();
      for(const p of trail) {
        const w=S*15*smooth((p.t-start.t)/.15);
        ribbon.lineTo(p.x+w*Math.sin(p.a),p.y+w*Math.cos(p.a));
        spine.lineTo(p.x,p.y);
      }
      for(let i=trail.length-1;i>=0;i--) {
        const p=trail[i],w=S*15*smooth((p.t-start.t)/.15);
        ribbon.lineTo(p.x-w*Math.sin(p.a),p.y-w*Math.cos(p.a));
      }
      paint(ribbon,gradient(start.x,start.y,x,y,['#ffbc3600','#ffbb3854']));
      paint(spine,null,gradient(start.x,start.y,x,y,['#ffdb8000','#ffe198ab']),3*S);
    }
    local(X,Y,-a,1,()=>{
      const n=Math.round((L-46*S)/(17*S));
      const dy=(length-46*S)/n;
      const metal=brass(7*S);
      for(let i=0;i<=n;i++) {
        const w=(i%2===0?5.4:2.4)*S;
        oval(0,i*dy,w,dy*.73,null,'#160f08',6*S);
        oval(0,i*dy,w,dy*.73,null,metal,3.6*S);
      }
    });
    local(X,Y,0,S,()=>{
      glow(0,0,100,'#ffcb4e',.31+beat*.36);
      for(let j=0;j<8;j++) local(0,0,j*tau/8,.77,()=>leaf('#965111'));
      oval(0,0,18,18,brass(19),ink,2);
      oval(0,0,12,12,'#8c1424',pale,2);
      star(0,0,8+beat*4);
    });
    local(x,y,-a*.48,S*1.15,()=>{
      c.scale(1+push*.14,1-push*.15);
      glow(0,0,110,'#ffad17',.36+beat*.12+game.charge*.05);
      const metal=brass(45);
      oval(0,-57,10,15,null,ink,8);oval(0,-57,10,15,null,gold,4);
      shape('M-12 -51L-9 -60H9L12 -51M-7 29V53H6V29Z',metal,ink,2);
      oval(0,45,10,10,metal,ink,2);
      shape('M-48 25Q-29 7 -31 -15Q-30 -41 0 -50Q30 -41 31 -15Q29 7 48 25L48 32Q0 43 -48 32Z',metal,ink,4);
      shape('M-30 -17Q0 -25 30 -17M-27 -30Q0 -38 27 -30M-43 19Q0 10 43 19M-47 26Q0 17 47 26',null,'#673409',4);
      shape('M-30 -19Q0 -27 30 -19M-27 -32Q0 -40 27 -32M-43 17Q0 8 43 17M-47 24Q0 15 47 24',null,pale,1.7);
      for(let i=-2;i<=2;i++) local(i*9,-28+Math.abs(i),i*.21,1,()=>{
        shape('M0 -5L3 0 0 5 -3 0Z','#431e0c',gold);
      });
      shape('M-32 -15Q0 -23 32 -15L36 13Q0 5 -36 13Z','#1b100a','#ffdf86',1.3);
      const amber=gradient(0,-12,0,12,['#fffde2','#ffde59','#f5830c']);
      for(let i=0;i<6;i++) {
        const dx=(i-2.5)*10.8, lit=i<game.charge;
        local(dx,-5+dx*dx*.004,-dx*.002,1,()=>{
          shape('M-4 10V-5L0 -11 4 -5V10Z',lit?amber:'#351e15',lit?'#ffed9c':'#976438',1);
          if(lit)shape('M-3 5V-5L0 -10V1Z','#fffbd4');
        });
      }
      oval(0,32,46,6,'#6b3108',gold,2);
      oval(0,31,39,3,'#ffd54d');
      glow(0,32,38,'#ffbd23',.65);
      star(-28,-19,8+beat*7);
    });
  }
  function flight(n,lane,t) {
    const target=targets[lane], u=clamp((t-n.arrival)/(n.t-n.arrival));
    if(n.kind==='heart') {
      const from=targets[n.origin];
      return {x:mix(from.x,target.x,u),y:mix(from.y,target.y,u)-Math.sin(Math.PI*u)*L*.44,u};
    }
    const side=lane-1 || (n.bar%2?1:-1);
    const x0=lane===1?X+side*Math.min(L*.48,W*.21):X+side*Math.min(W*.42,L*.99);
    return {
      x:mix(x0,target.x,u)+Math.sin(tau*u)*S*side*43,
      y:mix(Y+35*S,target.y,u*(.65+.35*u)),u
    };
  }
  function jewel(bonus) {
    const colors=bonus?['#fffbc1','#83ffd6','#197668','#439f99','#defff3']:['#ff9676','#ff2549','#76031d','#cf042a','#ffeedb'];
    shape('M0 -39L21 -11 15 12 0 42 -20 -5Z',colors[2],'#260719',5);
    shape('M0 -39L21 -11 15 12 0 42 -20 -5Z',colors[1],colors[0],2);
    shape('M0 -39L-5 -9 -20 -5Z',colors[4]);
    shape('M0 -39L21 -11 -5 -9Z',colors[0]);
    shape('M-5 -9L21 -11 0 42Z',colors[3]);
    shape('M-5 -9L10 6 0 42Z',colors[2]);
    shape('M-20 -5L-5 -9 0 42Z',null,colors[0],1.3);
    star(-6,-11,9);
  }
  // Reuse each lead casting and half of the bill as a tumbling fragment.
  function wing() {
    shape('M9 -23Q56 -74 108 -59Q82 -41 81 -19L93 -23Q67 -5 64 17L72 14 39 43 12 24Z',
      '#090b16','#ffce80',2.5);
    shape('M34 -29Q57 -51 92 -54L61 -32 42 -5ZM46 2L76 -32 59 -6 42 23Z',
      '#243150','#77748a',1.6);
    shape('M39 -26L72 -46 47 -19ZM43 16L58 1 41 32Z','#49748a');
    shape('M20 -37L42 -59 34 -24 40 -14 28 21 11 9Z','#10131e',gold,2);
    shape('M25 -35L37 -49 29 -21Z','#748095');
  }
  function bill(side) {
    shape('M0 -7L21 10 15 26 0 62Z',side<0?'#ffcd54':'#ae4c09','#100913',4);
    shape('M0 -5L19 11 12 14 0 55Z',side<0?'#fff6b0':'#ffad1e');
    shape('M1 -3L19 11 14 24 1 57',null,'#ffe183',1.6);
  }
  function gargoyle(n,tilt) {
    c.translate(0,-59);
    for(const side of [-1,1]) {
      c.save();c.scale(side,1);wing();c.restore();
    }
    shape('M-35 -32L-16 -28 0 -37 16 -28 35 -32 30 16 0 45 -30 16Z','#090b14','#d49c55',2);
    for(const side of [-1,1]) {
      c.save();c.scale(side,1);
      shape('M0 -32L30 -46 24 -26 0 -8Z','#30374b','#726675',1.6);
      shape('M4 -10L29 -21 21 -5 9 0Z','#ff1c39','#ff9b55',2);
      shape('M9 -10L24 -16 15 -8Z','#fff9bd');
      shape('M22 8L30 2 23 20 13 27Z','#404560');
      bill(side);c.restore();
    }
    star(-6,8,10);
    const other=targets[n.target], here=targets[n.lane];
    local(0,0,Math.atan2(other.y-here.y,other.x-here.x)-tilt,1.24,()=>{
      shape('M91 -15L110 0 91 15 97 0ZM109 -15L130 0 109 15 115 0Z','#ffdc75',ink,3);
      star(125,0,8);
    });
  }
  function breakArmor(t) {
    for(const hit of hits) {
      if(!hit.armor)continue;
      const u=clamp((t-hit.t)/.34), f=1-u;
      local(hit.x,hit.y-62*S,0,S,()=>{
        c.globalAlpha=smooth(f*2);
        for(const side of [-1,1]) {
          c.save();c.scale(side,1);
          local(158*u,-245*u+315*u*u,2.7*u,1-.64*u,wing);
          local(143*u,45*u+99*u*u,-4.5*u,1-.43*u,()=>bill(side));
          c.restore();
        }
        star(0,35,65*clamp(1-u*4),'#fffddd');
      });
    }
  }
  function rubyCore() {
    glow(0,0,101,'#ff002d',.96);
    shape('M0 -41L28 -16 24 13 0 43 -24 13 -28 -16Z','#630019','#210812',6);
    shape('M0 -41L28 -16 24 13 0 43 -24 13 -28 -16Z','#be0025','#ffb26b',2.5);
    shape('M0 -40L-27 -16 -12 -10 9 -19ZM27 -16L12 -10 0 42 23 13Z','#ff5060');
    shape('M-12 -10L0 -28 13 -9 0 25Z','#fff1bd','#ff9392',3);
    star(-11,-14,13,'white');
  }
  function threats(t) {
    const backlit=drops.some(s=>t>=s.start && t<s.end);
    for(let i=game.events.length-1;i>=game.cursor;i--) {
      const n=game.events[i];
      const redirect=n.kind==='heart';
      if(n.done || t>n.t+game.window+.03)continue;
      // The heart stays inside the casting until the opener actually breaks.
      if(redirect ? !game.events[i-1].done : t<n.arrival)continue;
      const pair=n.reflection!=null && !n.suppress;
      for(const lane of pair?[n.reflection,n.lane]:[n.lane]) {
        if(n.partial===lane) continue;
        const {x,y,u}=flight(n,lane,t);
        const bonus=n.kind==='echo' && lane===n.reflection;
        const color=bonus?'#67ffcd':'#ff1135';
        const p=new Path2D();
        for(let i=0;i<=18;i++) {
          const a=flight(n,lane,t+(n.t-t)*i/18);
          if(Math.hypot(a.x-targets[lane].x,a.y-targets[lane].y)<34*S)break;
          p.lineTo(a.x,a.y);
        }
        paint(p,null,backlit?'#130817e6':'#130817a0',6*S);
        paint(p,null,redirect?'#ffdb7f':bonus?'#7afbd994':'#ff8789a8',redirect?2.6*S:1.5*S);
        if(redirect && u<.84) {
          const pos=flight(n,lane,t+(n.t-t)*.58);
          const ahead=flight(n,lane,t+(n.t-t)*.6);
          local(pos.x,pos.y,Math.atan2(ahead.y-pos.y,ahead.x-pos.x),S,()=>{
            shape('M-12 -11L5 0 -12 11 -8 0ZM0 -11L17 0 0 11 4 0Z',gold,ink,2);
          });
        }
        for(let j=8;j>0;j--) {
          const a=flight(n,lane,t-j*.024);
          c.save();c.globalAlpha=.55*(1-j/9);
          local(a.x,a.y,j*.65,S*(1-j/9),()=>shape('M0 -29L10 -1 0 26 -10 0Z',color));
          c.restore();
        }
        glow(x,y,90*S,color,.78);
        if(n.kind==='armor') {
          // Pivot around the beak tip so it follows the scored contact point.
          const to=targets[lane];
          const tilt=Math.atan2(x-to.x,Math.max(90*S,to.y-y))*.72;
          local(x,y,tilt,S*(.68+.37*u),()=>gargoyle(n,tilt));
          continue;
        }
        local(x,y,Math.sin(u*tau)*.2,S*(.68+.37*u),()=>{
          if(redirect)return rubyCore();
          if(n.kind==='seed'||pair) {
            shape('M-31 -39Q0 -13 31 -39M0 -29V-58M-31 -39V-21M31 -39V-21',null,ink,6);
            shape('M-31 -39Q0 -13 31 -39M0 -29V-58M-31 -39V-21M31 -39V-21',null,pale,3);
            for(const side of [-1,1])local(31*side,-14,0,.37,()=>jewel(bonus));
          }
          jewel(bonus);
        });
      }
    }
  }
  function burst(x,y,t,color,count) {
    for(let j=0;j<count;j++) {
      const a=Math.random()*tau, speed=(90+Math.random()*465)*S;
      sparks.push({x,y,t,dx:Math.cos(a)*speed,dy:Math.sin(a)*speed-110,
        r:S*(2+Math.random()*9),color:j%3===0?pale:color,life:.25+Math.random()*.54});
    }
  }
  function effect(type,o) {
    const {lane,t}=o;
    if(type==='swing') {
      swing=t;goal=(lane-1)*A;
      velocity=(goal-angle)*16;return;
    }
    if(type==='toll') {
      burst(X,Y,t,gold,76);return;
    }
    const {x,y}=type==='crystal'?flight(o.event,lane,t):targets[type==='parry'?o.from:lane];
    if(type==='miss')crack=t;
    if(type==='parry')beam={...o};
    if(type==='hit') {
      angle=goal=(lane-1)*A; velocity=0;swing=t;
      trail=[];
    }
    const col=type==='miss'?'#e62140':type==='crystal'||type==='parry'?gold:'#ff2a4a';
    hits.push({x,y,t,col: type==='miss'?col:pale,armor:o.armor});
    burst(x,y,t,o.armor?gold:col,type==='miss'?15:24);
  }
  function effects(t) {
    sparks=sparks.filter(p=>t-p.t<p.life);
    for(const p of sparks) {
      const d=t-p.t;
      local(p.x+p.dx*d,p.y+p.dy*d+540*d*d,d*8+p.dx,p.r*(1-d/p.life),()=>{
        shape('M0 -1.65L.65 .24 -.3 1.5 -.6 0Z',p.color);
      });
    }
    hits=hits.filter(p=>t-p.t<.34);
    for(const p of hits) {
      const f=clamp(1-(t-p.t)/.34);
      glow(p.x,p.y,133*S,p.col,f*.66);
      for(const side of [-1,1]) {
        star(p.x+side*(92-f*32)*S,p.y-8*S,31*f*S,p.col);
      }
    }
    if(t-crack<.52) {
      c.save(); c.globalAlpha=.65*clamp(1-(t-crack)/.52);
      c.fillStyle=gradient(0,460,0,900,['#d70c2600','#dd0e39']);c.fillRect(0,460,W,440);
      c.restore();
    }
  }
  function reset() {
    angle=goal=velocity=0;swing=crack=-10;beam=null;
    sparks=[];hits=[];trail=[];
  }
  function draw(defense,clock,dt) {
    game=defense;
    c.clearRect(0,0,W,H);
    if(sdk.state==='ready') { dust(clock,true); return; }
    const t=sdk.songTime,phase=sdk.getIntensityPhase(),beat=sdk.beatPulse;
    if(sdk.state==='playing') {
      const next=game.events[game.cursor];
      const held=game.anchor;
      const linked=held && next?.i===held.i+1 && next.reflection===held.lane;
      const anticipate=sdk.autoPlay && next && next.t-t<.24 && next.t>t;
      // The prism stays anchored. Let the brass depart on its own arc.
      const aim=anticipate?(next.lane-1)*A:t-swing<.095?goal:Math.sin(t*3.3)*A*.145;
      const follow=sdk.autoPlay && beam && next && next.t>beam.t &&
        next.t-beam.t<beatLength*1.15 && swing===beam.t;
      if((linked || follow) && !game.pending) {
        // Linger at the receiving leaf, then accelerate into the next downstroke.
        // This leaves the approaching armor visible until it reaches the rail.
        const start=follow?beam.t:sdk.analysis.beats[held.i].t;
        const origin=((follow?beam.lane:held.lane)-1)*A,end=(next.lane-1)*A;
        const u=smooth((t-start)/(next.t-start));
        const travel=follow?u**5:smooth((t-start-.055)/(next.t-start-.055));
        const prev=angle;
        angle=mix(origin,end,travel*(sdk.autoPlay?1:.54));
        velocity=(angle-prev)/Math.max(.001,dt);
      } else for(let left=Math.min(dt,.07);left>0;left-=.008) {
        const h=Math.min(.008,left);
        const stiff=anticipate||t-swing<.095;
        velocity+=((aim-angle)*(stiff?400:18)-velocity*(stiff?33:3.4))*h;
        angle+=velocity*h;
        if(Math.abs(angle)>A+.04){angle=Math.sign(angle)*(A+.04);velocity*=-.3}
      }
    }
    background(t,phase.tier,beat,clamp(1-(t-game.lastToll)/1.1));
    const bell=bob(t);
    effects(t);
    tether(t,bell.x,bell.y);
    altar(t,beat,phase);
    censer(t,beat,bell);
    floatingPrism(t,beat);
    breakArmor(t);
    threats(t);
  }
  resize();
  return {draw,reset,resize,effect,laneFor(x){return x/screen<X-L*Math.sin(A)*.5?0:x/screen>X+L*Math.sin(A)*.5?2:1}};
}


const el=id=>document.getElementById(id);
const json=async path=>(await fetch(path)).json();
const [manifest,analysis,blueprint]=await Promise.all([
  json('../manifest.json'),json('../analysis.json'),json('../design/blueprint.json').catch(()=>null)
]);
const sdk=new BeatSDK({audioUrl:'../audio.mp3',analysis,manifest});
const nave=new Image();
nave.src='nave.webp';
await Promise.all([sdk.init(),nave.decode()]);
document.title=blueprint?.title || manifest.title;
const scene=createScene(el('scene'),nave,sdk,{keys:[...el('keys').children]});
const api=window.__BA_GAME__;
const tiers=[...document.querySelectorAll('[data-diff]')];
const panes=[...el('toll').querySelectorAll('.pane')];
const number=n=>n.toLocaleString('en-US');
let muted=false, modal='', resultShown=false, running=false, generation=0;
const pointers=new Map(), down=new Set();
const fx=sdk.fx;

function chime(step,delay=0) {
  const token=generation;
  const ring=()=>{if(!muted && token===generation && sdk.state==='playing')fx.playChime(step,.095)};
  if(delay) setTimeout(ring,delay);else ring();
}
function tollSound() {
  fx.playDrum(55,.22);
  const ctx=sdk.audioCtx;
  if(!ctx || ctx.state!=='running')return;
  for(const freq of [220,330]){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
    osc.frequency.value=freq;
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(.12,t+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,t+2.7);
    osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+2.8);
  }
  chime(2,85);chime(4,204);chime(5,342);
}
function event(type,o) {
  scene.effect(type,o);
  if(muted) return;
  switch(type) {
    case 'swing':fx.playWhoosh(.055,.14);break;
    case 'hit':
      fx.playDrum(o.armor?82:110,.13);
      if(!o.armor) chime(2*o.lane);
      break;
    case 'parry':chime(o.from*2,38);fx.playSlash(.043);break;
    case 'miss':fx.playDamage(.14);break;
    case 'toll':tollSound();break;
  }
}
const game=new Defense(sdk,event);
function select(diff) {
  sdk.setDifficulty(diff);
  for(const b of tiers) b.setAttribute('aria-pressed',String(b.dataset.diff===sdk.difficulty));
  const best=sdk.getBestRecord();
  el('best').textContent=best?number(best.score):'—';
}
function clearInput() {
  pointers.clear();down.clear();game.anchor=game.arm=game.pending=null;
}
function auto(v) {
  const next=game.events[game.cursor];
  if(!v && game.anchor?.restored && next?.reflection!=null)next.suppress=true;
  if(sdk.autoPlay!==!!v)clearInput();
  sdk.autoPlay=!!v;
  if(sdk.autoPlay && sdk.state!=='ready')game.assisted=true;
  el('auto').setAttribute('aria-pressed',String(sdk.autoPlay));
}
function closePanel() {
  modal='';
  el('veil').hidden=true;
  el('title').inert=false;
  document.querySelector('nav').inert=false;
  el('toll').inert=false;
  document.activeElement?.blur();
}
function panel(kind,heading,chapter,action) {
  modal=kind;
  el('veil').hidden=false;
  el('instructions').hidden=kind==='end';
  el('results').hidden=kind!=='end';
  el('heading').textContent=heading;
  el('chapter').textContent=chapter;
  el('continue').textContent=action;
  el('menu').hidden=kind==='help';
  el('title').inert=true;
  document.querySelector('nav').inert=true;
  el('toll').inert=true;
  el('continue').focus({preventScroll:true});
}
function title() {
  generation++;
  sdk.pause();
  sdk.state='ready';
  running=false;
  clearInput();closePanel();select(sdk.difficulty);
  document.body.dataset.screen='title';
  el('hud').hidden=true;
}
function begin(at=0) {
  generation++;clearInput();scene.reset();game.reset(at);
  if(at>0) {
    sdk.nextBeatIdx=analysis.beats.filter(b=>b.t<at).length;
    sdk.nextDropIdx=analysis.drops.filter(b=>b.t<at).length;
  }
  sdk.dropPulse=sdk.beatPulse=0;
  resultShown=false;
  running=true;
  document.body.dataset.screen='game';
  el('hud').hidden=false;
  closePanel();refresh();
}
function finish() {
  if(resultShown)return;
  resultShown=true;running=false;
  const survived=sdk.health>0;
  const grade=sdk.computeGrade(sdk.getAccuracy(),survived);
  const record=game.assisted?{best:sdk.getBestRecord()}:sdk.saveRunRecord({grade,...game.stats});
  const results=el('results');
  results.replaceChildren();
  const rank=document.createElement('p');
  rank.className='ba-text-hud';rank.textContent=grade;results.append(rank);
  for(const [label,value] of [
    ['Score',number(sdk.score)],[record.isNewBest?'New personal best':'Personal best',record.best?number(record.best.score):'—'],
    ['Peak multiplier','×'+sdk.peakMultiplier],['Max combo',sdk.maxCombo],
    ['Precision strikes',game.stats.precise],['Prism parries',game.stats.parries],
    ['Largest toll',game.stats.largestToll+(game.stats.largestToll===1?' crystal':' crystals')]
  ]) {
    const row=document.createElement('div'),v=document.createElement('strong');
    v.className=row.className='ba-text-hud';
    row.textContent=label;v.textContent=value;row.append(v);results.append(row);
  }
  panel('end',survived?'The rose endures':'Glass shattered',sdk.difficulty+(game.assisted?' · Practice':''),'Play again');
}
function pause() {
  if(sdk.state==='playing') sdk.pause();
  else if(sdk.state==='paused')sdk.resume();
}
function proceed() {
  if(modal==='help')closePanel();
  else if(modal==='pause')sdk.resume();
  else sdk.restart();
}

sdk.on('start',t=>{
  if(!running || t===0)begin(t);
  else closePanel();
}).on('pause',()=>{
  if(sdk.health>0)panel('pause','Paused',sdk.difficulty,'Resume');
}).on('seek',t=>{
  clearInput();scene.reset();game.position(t);game.assisted=true;
  // Rehearse the skipped beats in isolation. Keep the live score and hit counts
  // untouched, but carry the charge, toll cooldown and grip across auto seeks.
  if(sdk.autoPlay && t>0) {
    const rehearsal=new Defense(new BeatSDK({analysis,difficulty:sdk.difficulty,autoPlay:true}),()=>{});
    rehearsal.update(t-.000001);
    game.panes(rehearsal.charge);
    game.lastToll=rehearsal.lastToll;
    const next=game.events[game.cursor],held=rehearsal.anchor;
    if(held && next?.i===held.i+1 && next.reflection===held.lane) {
      next.suppress=false;
      game.anchor={...held,restored:true};
    }
  }
  sdk.beatPulse=sdk.dropPulse=0;
});
const getState=api.getState;
api.getState=()=>({...getState(),difficulty:sdk.difficulty,riskMultiplier:sdk.riskMultiplier,
  peakMultiplier:sdk.peakMultiplier,charge:game.charge,phase:sdk.getIntensityPhase().tier,
  ...game.stats,assisted:game.assisted});
api.setAutoPlay=auto;
api.start=async (t=0)=>{
  if(t>0) {await sdk.restart();sdk.seek(t)}
  else await sdk.restart();
};

el('auto').onclick=()=>auto(!sdk.autoPlay);
el('audio').onclick=()=>{
  muted=!muted;
  if(sdk.analyser) {
    if(muted)sdk.analyser.disconnect();else sdk.analyser.connect(sdk.audioCtx.destination);
  }
  const b=el('audio');
  b.title=muted?'Unmute':'Mute';
  b.setAttribute('aria-label',b.title);
  b.querySelector('use').setAttribute('href',muted?'#mute':'#sound');
};
for(const b of tiers)b.onclick=()=>select(b.dataset.diff);
el('ba-start-btn').onclick=()=>sdk.start();
el('pause').onclick=pause;
el('restart').onclick=()=>sdk.restart();
el('help').onclick=()=>panel('help','How to play','Crusade','Back');
el('continue').onclick=proceed;
el('menu').onclick=title;

const arcs={KeyA:0,ArrowLeft:0,Space:1,ArrowDown:1,KeyD:2,ArrowRight:2};
const bells=['ShiftLeft','ShiftRight','KeyW'];
const now=()=>sdk.useSyntheticClock?performance.now()/1000-sdk.fallbackStart:sdk.audioCtx.currentTime-sdk.startCtxTime;
function press(lane,key) {
  if(sdk.state!=='playing'||sdk.autoPlay||down.has(key))return;
  down.add(key);
  if(lane===-1)game.armBell(key,now());
  else game.press(lane,key,now());
}
function release(key) {
  down.delete(key);
  game.release(key);
}
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  const k=e.code;
  if(!(k in arcs) && !bells.includes(k) && !['KeyP','Escape','KeyR'].includes(k))return;
  e.preventDefault();
  if(e.repeat)return;
  if(modal==='help') {
    if(k==='Escape'||k==='Space')closePanel();
    return;
  }
  if(k==='KeyR'){sdk.restart();return}
  if(k==='Escape'||k==='KeyP'){pause();return}
  if(k==='Space' && sdk.state!=='playing'){proceed();return}
  if(k in arcs || bells.includes(k))press(arcs[k]??-1,k);
});
window.addEventListener('keyup',e=>release(e.code));
function pointer(e,lane) {
  if(sdk.state!=='playing'||sdk.autoPlay || e.button!==0)return;
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  const key='p'+e.pointerId;
  pointers.set(e.pointerId,{key,lane});
  press(lane,key);
}
el('scene').onpointerdown=e=>pointer(e,scene.laneFor(e.clientX));
el('toll').onpointerdown=e=>pointer(e,-1);
el('scene').onpointermove=e=>{
  const p=pointers.get(e.pointerId);
  if(!p || p.drag || e.pointerType!=='mouse' || game.anchor?.key!==p.key)return;
  const lane=scene.laneFor(e.clientX);
  const next=game.events.find(n=>n.i===game.anchor.i+1);
  if(next && lane===next.lane && lane!==p.lane && Math.abs(now()-next.t)<=game.window) {
    p.drag=p.key+'drag';press(lane,p.drag);
  }
};
function up(e) {
  const p=pointers.get(e.pointerId);
  if(!p)return;
  release(p.key);if(p.drag)release(p.drag);
  pointers.delete(e.pointerId);
}
window.addEventListener('pointerup',up);
window.addEventListener('pointercancel',up);
window.addEventListener('resize',scene.resize);
window.addEventListener('blur',()=>{
  if(sdk.state==='playing'&&!sdk.autoPlay)sdk.pause();
  clearInput();
});
function put(id,text) {const target=el(id);if(target.textContent!==text)target.textContent=text}
function refresh() {
  const phase=sdk.getIntensityPhase(),t=sdk.songTime;
  put('level',sdk.difficulty+' · '+['I','II','III','IV'][phase.tier-1]);
  put('score',number(sdk.score));
  put('combo',sdk.combo>1?sdk.combo+' combo':'');
  put('risk','×'+sdk.riskMultiplier);
  const toll=el('toll'),full=game.charge===6;
  if(toll.dataset.charge!==String(game.charge)) {
    toll.dataset.charge=game.charge;
    panes.forEach((p,i)=>p.classList.toggle('lit',i<game.charge));
    toll.classList.toggle('charged',full);
    el('risk').classList.toggle('full',full);
    toll.setAttribute('aria-label',full?'Spend ×8 by holding the Choir Bell through a beat':
      'Choir Bell, '+game.charge+' of 6 panes lit');
  }
  toll.classList.toggle('armed',!!game.arm);
  let hint='';
  if(t<5.4)hint='Strike as the ruby touches a leaf';
  else if(t>15.4 && t<18.1)hint='Break the armor · Follow the arrow';
  else if(t>31.65 && t<34.04 || t>35.7 && t<38.06)hint='Hold the first leaf · Strike the other';
  else if(game.arm)hint='Choir Bell armed';
  else if(full)hint='Keep ×8 or hold Shift to toll';
  else if(phase.tier===4 && t<61.35)hint='The final peal';
  put('tip',hint);
}
let last=performance.now();
function frame(ms) {
  const dt=Math.max(0,(ms-last)/1000);last=ms;
  if(sdk.state==='playing') {
    sdk.tick(dt);
    game.update(sdk.songTime);
    refresh();
    if(!sdk.health){sdk.pause();sdk.state='failed'}
    if(sdk.state==='finished'||sdk.state==='failed')finish();
  }
  if(!modal || modal==='help' || modal==='end') scene.draw(game,ms/1000,dt);
  requestAnimationFrame(frame);
}
select(sdk.difficulty);
auto(sdk.autoPlay);
el('ba-start-btn').disabled=false;
requestAnimationFrame(frame);
