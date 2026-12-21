import {use,g,box,glow,disc,jewel,line,star,machinery,architecture,flame,embers,titleArt,round,floor,sin,cos,min,max,tau,teal,red,amber,ivory,gold,ink} from './art.js';
import {actor,coin,heart,lich,relic,shield} from './sprites.js';
import {altar,cross,LUNGE} from './dungeon.js';

const X=p=>(p%9-4)*25, Y=p=>(floor(p/9)-3)*25;
function tile(x,y,p,warm,pulse,phase){
  const drop=phase===1||phase===2;
  const face=warm ? (drop?'#674048':phase===3?'#693547':'#503444') : '#251f33';
  box(x-12,y-12,24,24,'#161220');
  box(x-11,y-11,23,22,face);
  box(x-10,y-11,20,1,warm?'#875055':'#483858');
  box(x-11,y-10,1,19,warm?'#644452':'#372d47');
  box(x-10,y+10,21,1,'#1912207a');
  box(x+10,y-9,1,19,'#20152c58');
  g.globalAlpha=pulse*(drop ? .28 : .21);
  box(x-11,y-10,22,20,warm?'#ff9b36':'#6246ad');
  g.globalAlpha=1;
  // Inclusions and occasional chipped edges give each flagstone its own grain.
  for(let n=1;n<6;n++) {
    const v=p*33+n*51;
    box(x+(v*v%19)-9,y+(v%17)-8,1+(v%3),1,n%2?'#0f0d1430':'#efc58412');
  }
  if(p%7===1||p%11===0){
    const u=p%2?1:-1;
    for(let i=0;i<5;i++)box(x+u*(9-i),y-10+i+(i===3?-2:0),2,1,'#1b15245c');
  }
  if(warm) {
    box(x-10,y-10,2,1,'#c48d6950');
    box(x+8,y+9,2,1,'#ffaf6850');
  }
}

function hazard(p,remaining,phase){
  const x=X(p),y=Y(p),ignite=remaining===0;
  const depth=ignite?4:2+round(2-remaining+phase);
  box(x-11,y-11,23,23,ignite?amber:'#a04a21');
  box(x-10,y-10,21,21,ignite?'#ff9418':ink);
  for(const side of [-1,1]){
    for(let j=-8;j<=8;j+=4){
      for(let k=0;k<=depth;k++){
        const c=ignite?ivory:k===0?'#fff4ac':k===1?gold:'#ff8723';
        const off=side*(10-depth+k),width=min(k,2);
        box(x+j-width,y+off,width*2+1,1,c);
        box(x+off,y+j-width,1,width*2+1,c);
      }
    }
  }
  if(ignite){
    glow(x,y,22,'#ff5b0f',.64);
    jewel(x,y,7,'#ffb32c');jewel(x,y,5,'#fffbe4');star(x,y,ivory,9);
  }
}

function clockHands(s,phase,pulse,armed){
  g.save();
  // Leave two clear pixels of stone between a lit corner and the brass fan.
  g.beginPath();g.rect(-40,-40,80,80);
  for(const p of armed)g.rect(X(p)-13,Y(p)-13,27,27);
  g.clip('evenodd');
  g.rotate(s.broken%4*tau/4);
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    for(let n=0;n<3;n++){
      // Long prongs trace the seams between tiles.
      const r=round(28+3*sin(phase*Math.PI));
      const x=[r,14,12][n],y=[-12,-14,-r][n];
      line(4,-8,x-2,y-2,'#140e1a',5);
      line(5,-7,x-1,y-1,'#82393a',3);
      line(6,-6,x,y,'#db8133');
      jewel(x,y,3,ink);jewel(x,y,2,amber);jewel(x,y,1,'#7a2f26');
      box(x,y-1,1,1,ivory);
      glow(x,y,7,'#ee7b16',.24+.18*pulse);
    }
    g.restore();
  }
  g.restore();
}

function blast(center,active,pulse){
  for(const p of cross(center)){
    const x=X(p),y=Y(p);
    box(x-11,y-11,23,23,active?'#e73740b0':'#ba083e69');
    for(const k of [-1,1]){
      box(x-8,y+9*k,17,1,'#ff4666');
      box(x+9*k,y-8,1,17,'#ff4666');
    }
    if(active){glow(x,y,17,'#ff3623',.58);star(x,y,ivory,7);jewel(x,y,3,ivory)}
    else star(x,y,'#fa4262',4);
  }
  if(!active){
    const x=X(center),y=Y(center);
    disc(x,y,7,ink);disc(x,y,5,'#a12040');jewel(x,y,3,'#ff6943');
    line(x+2,y-4,x+5,y-8,amber);star(x+5,y-8,ivory,2+round(pulse));
  }
}

function sweep(ray,active,phase){
  const p=ray.at(-1),x=X(p),y=Y(p);
  for(const q of ray){
    box(X(q)-10,Y(q)-10,21,21,active?'#f5444466':'#a01b4055');
    jewel(X(q),Y(q),4,'#ec4357');jewel(X(q),Y(q),2,ink);
  }
  if(active){
    line(-2,-2,x-2,y-2,ink,5);line(-1,-1,x-1,y-1,red,3);
    line(0,0,x,y,ivory);jewel(x,y,5,amber);jewel(x,y,2,ivory);
  }else{
    line(0,0,x,y,'#d63953');
    jewel(x*phase,y*phase,2,'#ff7b69');
  }
}

function telegraph(e,p,t){
  const x=X(p),y=Y(p),phantom=e.kind==='phantom';
  const c=e.kind==='slime'?'#f35c6a':'#ff4356';
  g.globalAlpha=.68+.2*sin(t*11);
  if(phantom){
    box(x-11,y-11,23,23,e.wait===1?'#c8114266':'#a6103b4a');
    const dx=e.face%9,dy=Math.trunc(e.face/9);
    for(const k of [-1,1])line(x+dx*4,y+dy*4,x-dx*2+k*dy*5,y-dy*2+k*dx*5,'#fb455e',2);
  }else{
    disc(x,y+3,7,'#9b153fc0',4);
    if(e.kind==='guard' || e.kind==='gold') {
      line(x-3,y-4,x+3,y+2,c,2);line(x+3,y-4,x-3,y+2,c,2);
    } else box(x-4,y+3,9,1,c);
  }
  g.globalAlpha=1;
}
export function createScene(canvas,logo) {
  use(canvas);
  const ctx=logo.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.drawImage(titleArt(),0,0);
  let w,h,cx,cy,pixel,art,intro,burst=null,face=false;
  function resize(title){
    intro=title;
    const dpr=window.devicePixelRatio||1;
    pixel=max(1,floor(min(innerWidth*dpr/264,innerHeight*dpr/232)))/dpr;
    pixel=min(pixel,innerWidth/264,innerHeight/232);
    w=2*Math.ceil(innerWidth/(pixel*2));h=2*Math.ceil(innerHeight/(pixel*2));
    cx=w/2;cy=h/2;
    canvas.width=w;canvas.height=h;
    canvas.style.width=w*pixel+'px';canvas.style.height=h*pixel+'px';
    document.documentElement.style.setProperty('--p',pixel+'px');
    use(canvas);
    art=architecture(w,h,title);
  }
  function point(x,y,s) {
    const dx=x-innerWidth/2-X(s.hero)*pixel,dy=y-innerHeight/2-Y(s.hero)*pixel;
    if(Math.max(Math.abs(dx),Math.abs(dy))<11*pixel)return LUNGE;
    return Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*9;
  }
  function animate(ev,s,before,now){
    if(ev.d===1 || ev.d===-1) face=ev.d<0;
    burst={...ev,now,before,frames:0};
  }
  function draw(s,t,sdk,dungeon,audio){
    const {songTime:time,beatPulse:pulse,analysis}=sdk;
    g.drawImage(art.layer,0,0);
    if(intro) {
      for(let sign of [-1,1]) flame(cx+sign*art.torch,cy+20,t+sign*1.3,2);
      glow(cx,cy+47,23,'#56f6ee',.16);
      actor('knight',cx,cy+55,t);
      embers(w,h,t,0);
      if(!sdk.noText){
        for(let [i,j] of [[-91,-62],[63,-29],[99,-64],[-36,-9]]){
          const z=sin(t*2.7+j);
          if(z>.9)star(cx+i,cy+j,ivory,round((z-.9)*38));
        }
      }
      return;
    }
    const sync=sdk.getBeatSyncInfo();
    const phase=sync.phase,beat=max(0,sdk.nextBeatIdx-1),part=dungeon.phase[beat];
    const drop=part>0;
    if(drop)machinery(cx,cy,beat,phase,pulse,part===3);
    const pre=time>=analysis.drops[0].preBuildStart && time<analysis.drops[0].t;
    for(let side of [-1,1])for(let row of [-1,1]){
      const x=cx+art.torch*side,y=cy+row*54;
      flame(x,y,t+side*row,drop?1.65:1.25,drop?-side*1.85:pre?-side*.5:0);
      if(drop)glow(x,y,65,'#fb390c',.14+audio.rms*.20);
    }
    embers(w,h,t,audio.rms);
    const age=burst?t-burst.now:10;
    const shake=age<.115 && (burst?.hurt||burst?.tooth);
    const hitstop=burst?.hits.length ? .036 : 0;
    const progress=min(1,max(0,(age-hitstop)/(burst?.lunge ? .15 : .09)));
    const flash=burst && burst.frames<2 && age<.1;
    if(burst && sdk.state!=='paused')burst.frames++;
    const spark=pulse*(analysis.beats[beat].beatInBar===0?1:.78);
    g.save();g.translate(cx+(shake?round(sin(age*135)):0),cy+(shake?round(cos(age*143)):0));
    for(let p=0;p<63;p++)tile(X(p),Y(p),p,(p+sdk.nextBeatIdx)%2===0,spark,part);
    for(const side of [-1,1]){
      glow(side*113,-51,49,'#ff7725',.17+spark*.08);
      glow(side*113,51,49,'#ff7725',.17+spark*.08);
    }
    if(drop)glow(0,0,113,'#ec4111',.08+.18*sdk.dropPulse);
    const armed=new Set(s.won?[]:dungeon.fires.slice(beat,beat+3).flat());
    if(!s.won){
      if(drop && part!==3)clockHands(s,phase,pulse,armed);
      for(let j=2;j>=0;j--){
        const ray=dungeon.sweeps[beat+j];
        if(ray?.length)sweep(ray,j===0,phase);
        for(const p of dungeon.fires[beat+j]||[])hazard(p,j,phase);
      }
      for(const e of s.enemies)for(const p of e.path){
        if(!armed.has(p))telegraph(e,p,t);
      }
      for(const b of s.bombs)blast(b.p,false,pulse);
      if(age<.23)for(const p of burst.blasts)blast(p,true,pulse);
      for(const e of s.gates){
        const u=X(e.p),v=Y(e.p);
        if(armed.has(e.p)){
          jewel(u,v-9,4,ink);jewel(u,v-9,2,red);
          continue;
        }
        glow(u,v,16,'#fc5834',.7);jewel(u,v,6,amber);jewel(u,v,4,ink);
        box(u-2,v-1,1,2,red);box(u+1,v-1,1,2,red);
      }
      lich(0,0,t,s,part,flash && burst.tooth);
    }else{
      for(let k=0;k<12;k++) {
        const a=k*tau/12;
        jewel(sin(a)*12,cos(a)*12,1,gold);
      }
      for(let j=0;j<72;j++){
        box((j*67+round(sin(t*3+j)*6))%213-106,(j*23+t*(23+j%15))%169-85,1,2,[gold,teal,ivory,red][j%4]);
      }
    }
    // Loot on a live hazard moves aside so the fuse and sawtooth core read first.
    const danger=armed;
    for(const b of s.bombs)for(const p of cross(b.p))danger.add(p);
    if(age<.23)for(const center of burst.blasts)for(const p of cross(center))danger.add(p);
    for(const p of s.coins){
      if(danger.has(p))jewel(X(p)+8,Y(p)-8,2,gold);
      else coin(X(p),Y(p)+round(2*sin(t*6+p)),t+p);
    }
    for(const r of s.relics){
      if(danger.has(r.p))jewel(X(r.p)-8,Y(r.p)-8,2,ivory);
      else relic(r.kind,X(r.p),Y(r.p),t);
    }
    if(age<.17 && burst.swing.length>1){
      for(const p of burst.swing){
        glow(X(p),Y(p),14,'#ffac29',.44);
        const dx=burst.d%9,dy=Math.trunc(burst.d/9);
        line(X(p)-dy*11,Y(p)-dx*11,X(p)+dy*11,Y(p)+dx*11,ivory,2);
      }
    }
    if(age<.19 && burst.lunge){
      g.globalAlpha=1-age/.19;
      for(const k of [-3,0,3]){
        const dx=burst.dir%9,dy=Math.trunc(burst.dir/9);
        line(X(burst.from)+dy*k,Y(burst.from)+dx*k,X(s.hero)+dy*k,Y(s.hero)+dx*k,k?teal:ivory);
      }
      g.globalAlpha=1;
    }
    const drawActor=(kind,p,prev,e)=>{
      const hero=kind==='knight',moved=p!==prev;
      const hop=moved?round(sin(progress*Math.PI)*(hero && burst?.lunge?10:5)):0;
      let x=X(prev)+(X(p)-X(prev))*progress,y=Y(prev)+(Y(p)-Y(prev))*progress;
      const dash=hero && burst?.d && burst.d!==LUNGE && !moved && age<.16;
      if(dash) {
        const kick=round(4*sin(age*22));
        x+=Math.sign(burst.d%9)*kick;
        y+=Math.trunc(burst.d/9)*kick;
      }
      x=round(x);y=round(y);
      disc(x,y+6,8,'#100d1aab',3);
      if(hero){
        glow(x,y,16,'#22ecdb',.24+pulse*.12);
        box(x-6,y+9,13,1,teal);
        if(s.won){
          y-=round(7*sin(phase*Math.PI));
          face=beat%4>=2;
        }
      }
      const wind=e?.path.length>0 && e.kind!=='slime';
      const aiming=wind && kind==='phantom';
      const left=hero?face:aiming?e.face<0:X(s.hero)<x;
      const hurt=flash && (hero?burst.hurt:burst.hits.includes(p));
      const stomp=e && burst?.attacker===e.id && age<.14;
      if(stomp) {
        x+=round((X(s.hero)-x)*.32*sin(age*22));
        y+=round((Y(s.hero)-y)*.32*sin(age*22));
      }
      actor(kind,x,y+6-hop-(kind==='phantom'?round(2+sin(t*7)):0),t,
        {left,flash:hurt,wind,squash:phase>.72,d:dash?burst.d:aiming?e.face:0,reach:dash?round(15*sin(age*19)):aiming?10:0});
      if(kind==='gold')shield(x,y,e.face);
      if(hero && !s.won){
        const dx=s.face%9,dy=Math.trunc(s.face/9);
        const u=x+dx*10,v=y+dy*10;
        jewel(u,v,3,ink);jewel(u,v,2,s.i>=s.readyAt?teal:'#265054');
        if(s.i>=s.readyAt)jewel(u,v,1,'#c9ffef');
        else for(let j=0;j<4-(s.readyAt-s.i);j++)box(u-1+j,v,1,1,teal);
        if(s.cleaveUntil>s.i){
          box(x-7,y+8,15,2,ink);
          for(let j=0;j<s.cleaveUntil-s.i;j++)box(x-7+j*2,y+9,1,1,gold);
          star(x+7,y-7,gold,2);
        }
      }
      if(e && kind!=='slime' && kind!=='beetle' && e.hp===1)box(x-1,y-11,3,1,red);
    };
    if(flash) for(const e of burst.dead) actor(e.kind,X(e.p),Y(e.p)+6,t,{flash:true});
    for(const e of s.enemies)drawActor(e.kind,e.p,burst?.before.get(e.id)??e.p,e);
    drawActor('knight',s.hero,burst?.from??s.hero);
    if(age<.18 && burst.blocked!=null){
      const p=burst.blocked;
      star(X(p),Y(p),ivory,5);
      glow(X(p),Y(p),14,'#ffb137',.45);
    }
    if(age<.38){
      for(const p of [...burst.hits,...(burst.hurt?[s.hero]:[])]){
        const x=X(p),y=Y(p);
        for(let k=0;k<9;k++){
          const a=k*tau/9,r=age*49+3;
          box(x+cos(a)*r,y+sin(a)*r+age*age*28,2,1,k%2?ivory:p===altar?gold:red);
        }
        if(!sdk.noText){
          const v=y-10-round(age*30);
          box(x-4,v-1,9,7,ink);box(x-3,v+2,3,1,ivory);
          if(burst.critTiles.includes(p)){
            for(const j of [0,2,4])box(x+1,v+j,3,1,teal);
            box(x+3,v+1,1,1,teal);box(x+1,v+3,1,1,teal);
          }else{
            box(x+2,v,1,5,ivory);box(x+1,v+1,1,1,ivory);box(x+1,v+4,3,1,ivory);
          }
        }
      }
      if(burst.hurt)box(-113,-88,226,176,'#f7223527');
    }
    if(s.won && burst?.tooth && age<.65){
      for(let n=0;n<36;n++){
        const a=n*tau/36,r=age*148;
        jewel(cos(a)*r,sin(a)*r,2,n%2?gold:ivory);
      }
      glow(0,0,85,'#ff7422',.6*(1-age/.65));
    }
    if(s.won){
      for(let k=-2;k<=2;k++)flame(k*36,-77,t+k,1.1);
      for(let k=0;k<8;k++){
        const a=tau*(k+(beat+phase)/4)/8;
        const x=round(sin(a)*66),y=round(cos(a)*50);
        coin(x,y,t+k);
        if(spark>.6)star(x-4,y-5,ivory);
      }
    }
    g.restore();
    for(let i=0;i<5;i++)heart(cx-48+11*i,cy-106,s.hp>i);
    coin(cx+7,cy-106,t);
  }
  return {resize,point,animate,draw,reset(){burst=null;face=false}};
}
