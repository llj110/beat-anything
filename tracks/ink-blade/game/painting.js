import { ronin, line, dot } from './figures.js';

const day = { body:'#151412', fold:'#63584b', red:'#c42b1b', gold:'#ba8324', light:'#fff1db' };
const night = { body:'#fff0d2', fold:'#94856f', red:'#fd5438', gold:'#ffcb5a', light:'#30261d' };
const clamp = v => Math.max(0,Math.min(1,v));
function random(seed) {
  return () => ((seed = Math.imul(1664525,seed)+1013904223 >>> 0) / 4294967296);
}
const TAU = Math.PI*2;

function texture() {
  const tile = document.createElement('canvas');
  tile.width=tile.height=384;
  const g=tile.getContext('2d'), rand=random(902);
  for(let i=0;i<9000;i++) {
    const x=rand()*384, y=rand()*384;
    line(g,i%2?'#3c301724':'#fffbe950',rand()*.8,x,y,x+rand()*7-3,y+rand()*5-2);
  }
  return tile;
}

function eclipse(image) {
  const c=document.createElement('canvas');
  c.width=image.width; c.height=image.height;
  const g=c.getContext('2d');
  g.filter='grayscale(1) invert(1) contrast(.86)';
  g.drawImage(image,0,0);
  g.filter='none';
  g.fillStyle='#20191252';
  g.fillRect(0,0,c.width,c.height);
  return c;
}

function sunDisk() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=520;
  const g=canvas.getContext('2d'), rand=random(223);
  dot(g,'#c7311c',260,260,250);
  for(let i=0;i<5200;i++){
    const a=rand()*TAU, radius=rand()*8+245;
    dot(g,'#bc361983',260+radius*Math.cos(a),260+radius*Math.sin(a),rand()*3);
  }
  g.globalCompositeOperation='destination-out';
  for(let j=0;j<17500;j++) {
    dot(g,'#fff4',rand()*520,rand()*520,rand()*3,rand()*.95);
  }
  return canvas;
}

export class Painting {
  constructor(canvas, valley, duel, stamp, combo) {
    this.canvas=canvas;
    this.g=canvas.getContext('2d');
    this.valley=valley;
    this.dark=eclipse(valley);
    this.sun=sunDisk();
    this.grain=this.g.createPattern(texture(),'repeat');
    this.duel=duel;
    this.sdk=duel.sdk;
    this.stamp=stamp;
    this.combo=combo;
    this.storms=this.sdk.analysis.drops.map(d=>({
      ...d, end:this.sdk.analysis.sections.find(s=>s.start===d.t).end
    }));
    this.resize();
    this.reset();
  }
  resize() {
    const dpr=Math.min(devicePixelRatio||1,2);
    this.w=innerWidth;
    this.h=innerHeight;
    this.scale=Math.min(this.h/885,this.w/865);
    this.canvas.width=Math.round(this.w*dpr);
    this.canvas.height=Math.round(this.h*dpr);
    this.g.setTransform(dpr,0,0,dpr,0,0);
    this.base=this.h*.746;
  }
  reset() {
    this.events=[];
    this.last=null;
    this.stamp.hidden=this.combo.hidden=true;
    this.face=-1;
  }
  effect(e) {
    if(e.type==='cue')return;
    if(e.note){
      e.dir=e.note.dir;
      this.events.push(e);
    }
    this.last=e;
    if(e.dir) this.face=e.dir;
  }
  petals(t,wind,p,opening) {
    const g=this.g, rand=random(675);
    const w=this.w,h=this.h;
    const gust=wind*84;
    for(let i=0;i<42;i++){
      const depth=.35+rand()*.75;
      const x=((rand()*w+t*depth*35+gust*depth)%(w+60))-30;
      const y=((rand()*h+depth*t*28-2*gust+12*Math.sin(t+i)+h+60)%(h+60))-30;
      if(opening && x<w*.53 && y<h*.76) continue;
      g.save();
      g.translate(x,y);
      g.scale(depth,depth*(.6+Math.sin(t*2+i)*.38));
      g.rotate(i+t*1.3+wind);
      g.globalAlpha=.24+depth*.45;
      g.fillStyle=i%3===0 ? p.red : p.body;
      g.beginPath();
      g.moveTo(-9,0);g.quadraticCurveTo(2,-6,10,1);g.quadraticCurveTo(1,4,-9,0);g.fill();
      g.restore();
    }
  }
  landscape(t,wind,eclipse,p,pulse) {
    const {g,w,h,base}=this;
    const dx=(3+wind*7)*Math.sin(t*.9);
    g.drawImage(this.valley,-13+dx,0,w+26,h);
    if(eclipse>0){
      g.globalAlpha=eclipse;
      g.drawImage(this.dark,-13+dx,0,w+26,h);
      g.globalAlpha=1;
    }
    const radius=Math.min(h*.143,w*.13)*(1+.027*pulse);
    const sx=w*.5, sy=h*.307;
    g.save();
    g.globalAlpha=.82;
    g.globalCompositeOperation=eclipse>.5?'screen':'multiply';
    g.drawImage(this.sun,sx-radius,sy-radius,2*radius,2*radius);
    g.restore();
    if(eclipse>.5) {
      dot(g,'#211d19',sx-radius*.12,sy-radius*.085,radius*.843);
      if(this.sdk.dropPulse>.05) {
        g.globalAlpha=this.sdk.dropPulse*.13;
        g.fillStyle=p.gold; g.fillRect(0,0,w,h);g.globalAlpha=1;
      }
    }
    // Narrow banks of mist drift at different depths across the red disk.
    for(let j=0;j<5;j++){
      const x=w*(.5+.23*Math.sin(t*.15+j*1.2)), y=h*(.35+.062*j);
      g.save(); g.translate(x,y); g.scale(w*.35,h*.021);
      const mist=g.createRadialGradient(0,0,0,0,0,1);
      mist.addColorStop(0,eclipse>.5?'#161513c2':'#fff1dba0');
      mist.addColorStop(1,eclipse>.5?'#16151300':'#fff1db00');
      g.fillStyle=mist;g.fillRect(-1,-1,2,2);g.restore();
    }
    // Swaying bamboo leaves on the two sides of the pass.
    for(const side of [-1,1]) {
      g.save();
      g.translate(side===1?w:0,side===1?h*.29:h*.36);
      g.scale(-side*this.scale*.84,this.scale*.84);
      g.globalAlpha=.65;
      g.rotate(.035*Math.sin(1.8*t+side)+wind*.18);
      line(g,p.body,2,0,0,81,41,137,93);
      for(let k=0;k<11;k++){
        g.save();
        g.translate(19+k*11,k*6.9);
        g.rotate((k%2?1.25:-.2)+Math.sin(2*t+k)*.09);
        g.fillStyle=p.body;
        g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(25,-8,62-k*2,21);g.quadraticCurveTo(23,4,0,0);g.fill();g.restore();
      }
      g.restore();
    }
    g.save();
    g.translate(w*.5,base);
    g.scale(this.scale,this.scale);
    dot(g,p.body+'57',-6,1,104,5);
    g.restore();
  }
  seal() {
    const unit=Math.max(.67,Math.min(this.w/1370,this.h/785,1.65));
    return {x:this.w*.056+158*unit,y:this.h-Math.max(27,this.h*.062),r:25*unit};
  }
  inkSeal(t,p,pulse) {
    const {g,duel}=this;
    const {x,y,r}=this.seal();
    const full=duel.charge===4;
    g.save();
    g.translate(x,y);
    g.scale(r/25,r/25);
    g.rotate(.17);
    if (full) {
      const k=1+.11*pulse+.04*Math.sin(t*8);
      g.scale(k,k);
      g.shadowColor='#ffc148';
      g.shadowBlur=10;
    }
    for (let i=0;i<4;i++) {
      g.rotate(Math.PI/2);
      g.beginPath();
      g.moveTo(0,-2);
      g.bezierCurveTo(-6,-6,-14,-15,-3,-24);
      g.lineTo(0,-21);
      g.bezierCurveTo(7,-29,17,-14,0,-2);
      g.fillStyle=i<duel.charge ? full?p.gold:p.red : p.body+'28';
      g.fill();
      g.strokeStyle=full ? '#fff2b2' : p.body+'99';
      g.lineWidth=1.15;
      g.stroke();
      line(g,i<duel.charge?p.light:p.fold,1,0,-6,2,-16);
    }
    dot(g,p.red,0,0,4);
    g.restore();
  }
  margins(t,p,pulse) {
    const {g,w,h,sdk}=this;
    g.save();
    const unit=Math.max(.67,Math.min(w/1370,h/785,1.65));
    const y=h-Math.max(27,h*.062);
    g.translate(w*.056,y); g.scale(unit,unit);
    for(let j=0;j<5;j++){
      g.save();g.translate(j*24,0);
      g.globalAlpha=j*20<sdk.health?1:.19;
      g.rotate(.28);
      const color=sdk.health<=40?p.red:p.body;
      for(let k=0;k<5;k++)line(g,color,1+k*.7,3+k*1.7,-16+k%3*3,-6+k*2,12+k%3*3);
      g.restore();
    }
    g.restore();
    this.inkSeal(t,p,pulse);
    const end=w*.945, start=Math.max(w*.22,w*.056+200*unit);
    line(g,p.body+'49',1.2,start,y,end,y);
    const x=start+(end-start)*clamp(t/sdk.duration);
    line(g,p.body,1.6,start,y,x,y);
    for(const s of this.storms) {
      const a=start+(end-start)*s.t/sdk.duration;
      line(g,p.red,2,a,y-4,a,y+4);
    }
    dot(g,p.red,x,y,4+pulse*2);
    this.combo.hidden=sdk.combo===0;
    this.combo.textContent=sdk.combo;
  }
  render(time) {
    const {g,w,h,base,scale,duel,sdk,last}=this;
    g.clearRect(0,0,w,h);
    this.stamp.hidden=true;
    if(sdk.state==='ready'){
      this.petals(time,0,day,true);
      return;
    }
    const age=last ? time-last.time : 99;
    const hit=last?.type==='cut', hurt=last?.type==='wound';
    const freeze=hit && age<.055;
    const t=freeze?last.time:time;
    const storm=this.storms.find(s=>t>=s.preBuildStart && t<s.end+1.25);
    const wind=storm ? clamp((t-storm.preBuildStart)/(storm.t-storm.preBuildStart))*clamp((storm.end+1.25-t)/1.25):0;
    const shade=storm && t>=storm.t ? clamp((storm.end+1.25-t)/1.25) : 0;
    const p=shade>.5?night:day;
    const beat=sdk.analysis.beats[Math.max(0,sdk.nextBeatIdx-1)];
    const pulse=clamp(1-(t-beat.t)*4)*(.5+beat.strength*.5+(beat.beatInBar===0?.25:0));
    this.landscape(t,wind,shade,p,pulse);
    this.petals(t,wind,p,false);
    const recoil=hurt ? clamp(1-age/.42) : 0;
    g.save();
    g.translate(w*.5+recoil*9*Math.sin(age*62),base);
    g.scale(scale,scale);
    const live=duel.live(t);
    for (let i=live.length-1;i>=0;i--) this.threat(live[i],t,p);
    this.events=this.events.filter(e=>t-e.time<e.note.fade+.055);
    for(const e of this.events) {
      const elapsed=Math.max(0,t-e.time-(e.type==='cut'?.055:0));
      if (elapsed<.29 && !e.deflect && !(e.note.returnBeat && duel.next===e.note.returnBeat))
        this.threat(e.note,e.note.t,p,e.type,elapsed);
      this.slash(e,elapsed,p,shade>.5);
    }
    const attacking=last && !hurt && (age<.32 || duel.wet);
    const focus=duel.next;
    if(!attacking && focus?.dir && t>=focus.enter)this.face=focus.dir;
    const dir=this.face;
    const sweep=clamp((age-.055)/.23);
    const recoilGuard=last?.clash ? .54*(1-sweep) : 0;
    const guard=last?.type==='surge' && age<.55 ? -1.7+2.1*clamp(age/.42) : attacking ? (last.dir ? -.09-.5*Math.sin(sweep*Math.PI)-recoilGuard : -1.59) : .32+pulse*.07;
    const sheathe=clamp((t-75.03)/.72);
    const lean=attacking ? 1-.68*sweep : pulse*.16;
    const world=hit && (duel.wet || last.from!=null) && g.getTransform();
    ronin(g,p,t,dir,guard*(1-sheathe)+sheathe*2.86,1-sheathe,lean,wind,recoil,duel.wet?.stroke.length,
      world ? blade=>this.ribbon(blade,world,t) : undefined);
    this.accents(t,p);
    if(hit && age>=.055 && age<.295) {
      this.stamp.hidden=false;
      this.stamp.textContent=last.deflect?'貫':last.clash?'碎':last.note.kind==='arrow'?'破':last.dir?'斬':'雷';
      this.stamp.style.left=w/2+(last.dir?last.dir*228:111)*scale+'px';
      this.stamp.style.top=base-(last.dir?205:314)*scale+'px';
      this.stamp.style.opacity=clamp((.295-age)/.07);
      this.stamp.style.transform='translate(-50%,-50%) rotate(-10deg) scale('+(1+.32*clamp((.11-age)/.055))+')';
    }
    if(sheathe>0){
      g.globalAlpha=sheathe;
      for(let i=0;i<7;i++) {
        const x=-200+i*28,y=-248-i*8;
        line(g,p.body,6-i*.7,x,y,x+30,y-8);
        for(let k=0;k<20;k++)line(g,p.body,1,x,y,x+Math.sin(k*8)*27,y-9-Math.cos(k*11)*17);
      }
      g.globalAlpha=1;
    }
    g.restore();
    if(recoil) {
      const v=g.createRadialGradient(w/2,h/2,h*.15,w/2,h/2,Math.hypot(w,h)/2);
      v.addColorStop(0,'#bd221300');v.addColorStop(1,'#bd2213ba');
      g.globalAlpha=recoil;g.fillStyle=v;g.fillRect(0,0,w,h);g.globalAlpha=1;
    }
    if(sdk.state==='failed'){
      const rand=random(72);
      for(let y=0;y<h;y+=7) {
        const x=w*(.64-.27*y/h)+rand()*15;
        line(g,p.body,rand()*10,x,y,x-8,y+9);
      }
    }
    this.margins(t,p,pulse);
    g.fillStyle=this.grain;g.fillRect(0,0,w,h);
  }
}
