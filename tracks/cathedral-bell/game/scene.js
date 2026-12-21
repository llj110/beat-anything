const tau=Math.PI*2;
const ink='#160e0b', gold='#edbb61', pale='#fff4ca';
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
const frac=x=>x-Math.floor(x);
const rand=i=>frac(Math.sin(i*234.27+2)*13259.234);
const pathCache=new Map();
function vector(d) {
  if(!pathCache.has(d)) pathCache.set(d,new Path2D(d));
  return pathCache.get(d);
}

export function createScene(canvas, nave, sdk, ui) {
  const c=canvas.getContext('2d');
  let W,H,X,Y,L,A,S,dpr,screen,targets,game;
  let angle=0,velocity=0,swing=-10,goal=0,crack=-10,beam=null;
  let sparks=[],hits=[],trail=[];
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
    trail=[];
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
    const drop=sdk.getCurrentSection().label==='drop';
    const dark=phase===3?.26:.07;
    c.fillStyle=gradient(0,0,0,H,['#01090787','#03100f74','#0209085c','#00070542','#000606c0']);
    c.fillRect(0,0,W,H);
    glow(X,Y,L*.97,'#01080b',dark+eclipse*.79);
    const relight=clamp((t-sdk.analysis.beats[112].t)*5);
    const light=.11+beat*.07+(drop?.32:0)+sdk.dropPulse*.85+toll*1.4+relight*.55;
    shafts(t,light*(1-eclipse));
    c.save();c.globalCompositeOperation='lighter';
    glow(X,Y,L*1.35,'#ffbc43',light*.49);
    if(phase===3 || eclipse>0) {
      for(const side of [-1,1]) {
        c.globalAlpha=.35+beat*.17;
        const p=new Path2D();p.arc(X,Y,L*.58,side===1?-.45:Math.PI-.98,side===1?.98:Math.PI+.45);
        paint(p,null,'#f6ce7c',4);
        glow(X+side*L*.55,Y,L*.4,'#61dae4',.5);
      }
    }
    c.restore();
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
      const held=game.anchor?.lane===j;
      const next=game.events.find(e=>!e.done && e.arrival-.21<=t &&
        (e.lane===j || (e.reflection===j && !e.suppress)));
      const f=next?clamp(1-(next.t-t)/1.5):0;
      const ready=next && Math.abs(next.t-t)<=game.window;
      local(x,y,0,S,()=>{
        glow(0,0,100,held?'#ffbb26':next?'#ff2242':'#057b69',held?.82:.21+.43*f);
        for(const side of [-1,1]) {
          c.save();c.scale(side,1);
          shape('M12 15C29 1 56 6 67 -20C76 -4 52 26 30 25Q45 40 68 25Q55 51 11 28Z','#102621',gold,2);
          shape('M30 23Q60 8 67 -20M36 27L58 33',null,'#be893f',2);
          local(22,4,.88,1,()=>leaf(held?'#cc7117':'#226854'));
          local(20,20,1.78,.88,()=>leaf(held?'#ffbe41':'#194437'));
          c.restore();
        }
        shape('M0 -39C8 -21 29 -19 31 3Q30 25 0 49Q-30 25 -31 3C-29 -19 -8 -21 0 -39Z',brass(34),ink,3);
        shape('M0 -31Q51 2 0 41Q-51 2 0 -31Z',held?'#ef941b':next?'#561023':'#073127',pale,1.8);
        shape('M0 -24L16 2 0 31 -16 2Z',held?'#fff6ad':next?'#b9213b':'#257768',ready?pale:gold,ready?4:1.6);
        star(0,2,10+beat*4,held?'#fff':pale);
        if(ready) glow(0,0,52,'#fff696',.67);
        if(held) star(0,-38,24);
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
  function censer(t,beat) {
    const a=angle;
    const push=clamp(1-(t-swing)/.045);
    const length=L-(game.anchor?0:35*S)*(1-clamp(1-(t-swing)*3));
    const x=X+length*Math.sin(a),y=Y+length*Math.cos(a);
    trail.push({x,y,t});
    trail=trail.filter(p=>t-p.t<.15).slice(-22);
    if(Math.abs(velocity)>.3) {
      const p=new Path2D();trail.forEach(pt=>p.lineTo(pt.x,pt.y));
      paint(p,null,'#ffbd3933',38*S);paint(p,null,'#ffdb8080',6*S);
    }
    local(X,Y,-a,1,()=>{
      const n=Math.round((length-46*S)/(17*S));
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
    local(x,y,-a*.48,S,()=>{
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
      for(let i=0;i<6;i++) {
        const dx=(i-2.5)*10, lit=i<game.charge;
        local(dx,-3+dx*dx*.004,dx*.005,1,()=>{
          shape('M0 -13Q10 -1 0 15Q-10 -1 0 -13Z',lit?'#fff49d':'#2c180c','#7b3909',1.6);
          if(lit)glow(0,0,17,'#ffb717',.74);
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
  function gargoyle(n) {
    for(const side of [-1,1]) {
      c.save();c.scale(side,1);
      shape('M9 -25Q38 -58 76 -53L48 -29 66 -33 45 -1 53 -5 26 26 11 17Z','#142032','#ffc281',2.2);
      shape('M15 -19L65 -48 34 -18 55 -26 27 6 44 -5 24 17Z',brass(62),'#0d070a',2);
      shape('M4 -12L23 -46 25 -26 16 2Z','#616979',pale,1.6);
      c.restore();
    }
    shape('M-24 -22L0 -14 24 -22 20 12 0 36 -20 12Z','#323547',gold,2);
    shape('M-21 -14L-4 -3 -7 3 -16 -1ZM21 -14L4 -3 7 3 16 -1Z','#ff123d','#ff9477',2);
    shape('M0 -11L9 11 0 25 -9 11Z',gold,ink,1.5);
    const other=targets[n.target], here=targets[n.lane];
    local(0,0,Math.atan2(other.y-here.y,other.x-here.x),1,()=>{
      shape('M70 -12L95 0 70 12 77 0Z','#ffdc75',ink,2);
      star(89,0,8);
    });
  }
  function threats(t) {
    for(let i=game.events.length-1;i>=game.cursor;i--) {
      const n=game.events[i];
      if(n.done || t<n.arrival || t>n.t+game.window+.03) continue;
      const pair=n.reflection!=null && !n.suppress;
      for(const lane of pair?[n.reflection,n.lane]:[n.lane]) {
        if(n.partial===lane) continue;
        const {x,y,u}=flight(n,lane,t);
        const bonus=n.kind==='echo' && lane===n.reflection;
        const color=bonus?'#67ffcd':'#ff1135';
        const p=new Path2D();
        for(let i=0;i<=18;i++) {
          const a=flight(n,lane,t+(n.t-t)*i/18);p.lineTo(a.x,a.y);
        }
        paint(p,null,'#130817a0',6*S);
        paint(p,null,bonus?'#7afbd994':'#ff8789a8',1.5*S);
        for(let j=8;j>0;j--) {
          const a=flight(n,lane,t-j*.024);
          c.save();c.globalAlpha=.55*(1-j/9);
          local(a.x,a.y,j*.65,S*(1-j/9),()=>shape('M0 -29L10 -1 0 26 -10 0Z',color));
          c.restore();
        }
        glow(x,y,90*S,color,.78);
        local(x,y,Math.sin(u*tau)*.2,S*(.68+.37*u),()=>{
          if(n.kind==='armor') return gargoyle(n);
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
    const {x,y}=type==='crystal'?flight(o.event,lane,t):targets[lane];
    if(type==='miss')crack=t;
    if(type==='parry')beam={...o};
    if(type==='hit') {
      angle=(lane-1)*A; velocity=0;swing=t;
    }
    const col=type==='miss'?'#e62140':type==='crystal'||type==='parry'?gold:'#ff2a4a';
    hits.push({x,y,t,col: type==='miss'?col:pale});
    burst(x,y,t,col,type==='miss'?19:36);
  }
  function effects(t) {
    if(beam && t-beam.t<.4) {
      const a=targets[beam.lane],b=targets[beam.from];
      const path=new Path2D();path.moveTo(a.x,a.y);path.lineTo(b.x,b.y);
      c.save();c.globalAlpha=clamp(1-(t-beam.t)/.4);
      paint(path,null,'#ffad2466',36*S);paint(path,null,gold,12*S);paint(path,null,pale,5*S);
      star(b.x,b.y,85*S);c.restore();
    }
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
      glow(p.x,p.y,124*S,p.col,f*.82);star(p.x,p.y,71*f*S,p.col);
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
      const anchored=game.anchor;
      const next=game.events[game.cursor];
      const anticipate=sdk.autoPlay && next && next.t-t<.19 && next.t>t;
      const aim=anticipate?(next.lane-1)*A:anchored?(anchored.lane-1)*A:t-swing<.12?goal:Math.sin(t*3.3)*A*.145;
      for(let left=Math.min(dt,.07);left>0;left-=.008) {
        const h=Math.min(.008,left);
        const stiff=anticipate||anchored||t-swing<.12;
        velocity+=((aim-angle)*(stiff?400:18)-velocity*(stiff?33:3.4))*h;
        angle+=velocity*h;
        if(Math.abs(angle)>A+.04){angle=Math.sign(angle)*(A+.04);velocity*=-.3}
      }
    }
    background(t,phase.tier,beat,clamp(1-(t-game.lastToll)/1.1));
    altar(t,beat,phase);
    censer(t,beat);
    threats(t);
    effects(t);
  }
  resize();
  return {draw,reset,resize,effect,laneFor(x){return x/screen<X-L*Math.sin(A)*.5?0:x/screen>X+L*Math.sin(A)*.5?2:1}};
}
