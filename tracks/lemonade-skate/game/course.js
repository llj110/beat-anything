// Geometry is measured in recorded beats, never in frames or assumed BPM.
// A fractional beat interpolates between the two actual adjacent transients.
export function makeCourse(sdk) {
  const beats=sdk.analysis.beats, scale=sdk.getDifficultyScale();
  const time=b=>{
    const i=Math.max(0,Math.min(beats.length-2,Math.floor(b)));
    return beats[i].t+(beats[i+1].t-beats[i].t)*(b-i);
  };
  function position(t) {
    let lo=0,hi=beats.length-1;
    while(hi-lo>1){const m=(lo+hi)>>1;if(beats[m].t<=t)lo=m;else hi=m;}
    return lo+(t-time(lo))/(time(lo+1)-time(lo));
  }
  const hazards=[],walls=[],wires=[],moves=[],gaps=[];
  const add=(type,b,extra={})=>hazards.push({type,b,...extra});
  const leap=a=>moves.push({a,key:'leap'});
  function gap(start,end){
    gaps.push({start,end});
    add('gap',end,{start});
  }
  function hop(a,type) {
    leap(a);
    if(type==='gap') gap(a+.38,a+1.59);
    else add(type,a+1);
  }
  // a = takeoff, d = low route, e = leap off the live wire.
  function spread(a,d,e,bracket=false,chain=false,practice=false) {
    if(!chain) leap(a);
    const w={a,start:a+1,end:d-.26,d,e,bracket};
    walls.push(w);
    if(!e)return;
    // Broad signs offer a fork. Peel a beat early for an extra bead, or
    // ride through the last stencil to bank another slice for Overdrive.
    const fork=d-a>=4&&!bracket;
    const low=fork?d-1:d;
    moves.push({a:low,key:'dive',late:d});
    leap(e);
    wires.push({start:low-.44,d:low,late:d,e,end:e+.66*scale.windowScale,bracket,practice});
    if(bracket)add('bracket',d+.69);
    if(!practice)gap(a+.45,e+1.35);
    else {
      add('fan',a+1);
      // On an awning the live end also protrudes through the safe lane.
      add('post',e+.66*scale.windowScale);
    }
  }
  hop(2,'curb');hop(5,'fan');hop(9,'fan');hop(13,'gap');hop(17,'fan');
  spread(21,26,0);hop(28,'gap');
  spread(33,37,40,false,false,true);
  spread(43,47,50,false,false,true);
  hop(53,'gap');spread(57,61,64,false,false,true);
  spread(66,70,72);
  spread(74,77,79,true);spread(82,86,89,true);
  spread(89,93,96,true,true);spread(98,103,106);
  spread(106,110,113,true,true);hop(116,'gap');
  spread(119,122,125,true);spread(125,128,130,true,true);
  spread(130,134,136,true,true);spread(136,139,142,true,true);
  spread(142,145,148,true,true);
  // Each outro face drops its last slat just before the jump marker.
  // On faster tiers it stays in the line of travel for longer.
  const outro=sdk.analysis.sections.find(s=>s.label==='outro');
  for(const wire of wires){
    if(outro&&time(wire.late)>=outro.start){
      add('shutter',wire.e-.58*scale.windowScale,{exit:wire.e});
    }
  }

  // Where a new jump would interfere with a transfer, put a second vent
  // under the arc or a second hanging sign above the cable instead.
  if(scale.id!=='standard') {
    for(const [i,beat] of beats.entries()){
      if(beat.beatInBar!==0||i<10||i>146||(scale.id==='master'&&beat.bar%2))continue;
      const wire=wires.find(w=>w.late+1.3>=i&&w.late+1.3<i+4);
      if(wire) {
        add('bracket',wire.late+1.32,{extra:true});
        wire.bracket=true;
        continue;
      }
      const jump=moves.find(m=>m.key==='leap'&&m.a+.68>=i&&m.a+.68<i+4);
      if(jump)add('fan',jump.a+.65,{extra:true});
      else {
        const wall=walls.find(w=>w.start<i+4&&w.end>i);
        if(wall)add('fan',Math.max(i,wall.start)+.25,{extra:true});
        else hop(i,'fan');
      }
    }
  }
  moves.sort((a,b)=>a.a-b.a);
  return {time,position,hazards,walls,wires,gaps,moves,scale,beats,
    gapAt:b=>gaps.find(g=>b>=g.start&&b<g.end)};
}

export const cableY=(w,b)=>16+46*Math.sin(Math.PI*Math.max(0,Math.min(1,(b-w.start)/(w.end-w.start))));
export const signY=(w,b)=>-153-29*Math.sin(Math.PI*(b-w.start)/(w.end-w.start));

export function createRun(sdk,course,from=0) {
  const {position,time,hazards,walls,wires,moves,beats,scale,gapAt}=course;
  const fx=sdk.fx, onset=position(from);
  const p={b:onset,y:0,state:'roof',held:false,wet:0,gauge:0,pending:false,until:-10,
    chain:0,longest:0,prints:0,sprays:0,exits:0,drives:0,protected:-10,land:-10,smear:-10,
    stamps:[],effects:[],trail:[],history:[],assisted:sdk.autoPlay||from>0,freeze:-1};
  let action=0, start=0, origin=0, wall=null,wire=null,contact=true;
  let nextBeat=Math.max(0,Math.ceil(p.b)), nextTrace=p.b, buffer=-5;
  const paid=new Set();
  const near=(b,target)=>Math.abs(time(b)-time(target))<=.125*scale.windowScale+1e-6;
  const effect=type=>p.effects.push({type,b:p.b,y:p.y});
  const win=(id,points)=>{
    if(paid.has(id))return;
    paid.add(id);sdk.recordSuccess(points,0.6);
  };
  function bail(){
    if(p.b<p.protected||p.state==='bail')return;
    sdk.recordMiss(12);sdk.setRiskMultiplier(1);
    fx.playDamage(.12);effect('bail');
    p.smear=p.b;p.freeze=p.b+.085;
    p.state='bail';start=p.b;origin=p.y;p.wet=p.chain=0;p.pending=false;p.until=-10;
    p.gauge=Math.max(0,p.gauge-2);wall=wire=null;buffer=-5;
  }
  function land(){
    if(p.state!=='roof'){
      fx.playDrum(115,.11);
      setTimeout(()=>{if(sdk.state==='playing')fx.playDrum(86,.07);},32);
      p.land=p.b;effect('land');
      sdk.setRiskMultiplier(Math.max(1,sdk.riskMultiplier/2));
      p.wet=p.chain=0;
    }
    p.state='roof'; p.y=0;wall=wire=null;
    if(buffer>p.b&&p.held) jump();
  }
  function jump(){
    if(p.state==='wire'){
      if(near(p.b,wire.e)){
        win(wire,p.b<p.until?400:200);p.exits++;fx.playChime(5,.09);effect('seal');
      }
      p.chain=0;
    }else if(p.state!=='roof'&&p.state!=='rescue'){
      if(p.state==='air'&&p.b-start>1.65)buffer=p.b+.32;
      return;
    }
    start=p.b;origin=p.y;contact=near(start,Math.round(start));
    p.state='air';fx.playWhoosh(.08,.11);effect('jump');wire=null;buffer=-5;
  }
  function fall(mode) {
    start=p.b;origin=p.y;wall=null;p.state=mode;
  }
  function input(key,down=true){
    if(key==='leap'){
      if(down&&!p.held)jump();
      p.held=down;
      if(!down&&p.state==='wall')fall('fall');
    }
    if(!down)return;
    if(key==='power'&&p.gauge===6&&!p.pending&&p.b>=p.until){
      p.pending=true;p.gauge=0;
    }
    if(key==='dive'&&['air','wall','fall'].includes(p.state)){
      const target=wires.find(w=>p.b>=w.start-.12&&p.b<=w.e-.38&&p.y<cableY(w,p.b));
      fall('dive');wire=target;contact=!!wire&&(near(p.b,wire.d)||near(p.b,wire.late));
      fx.playWhoosh(.09,.09);
    }
  }
  function auto(m){
    if(m.key==='leap'){
      input('leap',false);input('leap');
    } else {
      input('leap',false);input('dive');
    }
  }
  function accent(i){
    if(p.pending){
      p.pending=false;p.until=i+8;p.drives++;
      fx.playWhoosh(.24,.36);fx.playDrum(76,.22);effect('drive');
    }
    if(p.state==='wall'&&i>=wall.start&&i<=wall.end){
      p.sprays++;p.wet++;p.stamps.push({b:i,y:p.y,wall:true});
      if(i>=p.until)p.gauge=Math.min(6,p.gauge+1);
      fx.playChip(700,.022,'triangle',.05);fx.playWhoosh(.15,.09);effect('paint');
      if(contact)win('s'+i,100);
    }
    if(p.state==='wire'&&i>wire.d&&i<wire.e){
      if(p.wet>0||i<p.until){
        if(i>=p.until)p.wet--;
        p.prints++;p.chain++;p.longest=Math.max(p.longest,p.chain);
        p.stamps.push({b:i,y:p.y,wall:false});effect('stamp');
        if(contact)sdk.setRiskMultiplier(sdk.riskMultiplier*2);
        fx.playChime([0,2,3,5][Math.log2(sdk.riskMultiplier)],.105);
      } else {fx.playChip(920,.028,'triangle',.06);effect('tick');}
      if(contact)win('b'+i,75);
    }
    if(sdk.autoPlay&&p.gauge===6)input('power');
  }
  function step(b){
    const prev=p.b;p.b=b;
    if(sdk.autoPlay)p.assisted=true;
    while(action<moves.length&&moves[action].a<=b){
      if(sdk.autoPlay)auto(moves[action]);
      action++;
    }
    if(p.state==='bail'){
      const age=b-start;
      p.y=Math.min(155,origin+570*age*age);
      if(age>.62&&!gapAt(b)){p.protected=b+1;land();}
      else if(age>1.16){
        // A folded safety sheet carries a fallen courier across a long
        // shaft. It allows a fresh launch midway through a linked spread.
        p.state='rescue';p.y=32;contact=false;
      }
    } else {
      if(p.state==='rescue'){
        // The sheet expires at the next takeoff so idling cannot carry
        // the player through the final chain of open shafts.
        if(moves.some(m=>m.key==='leap'&&prev<m.a+.42&&b>=m.a+.42&&m.a>start)){
          p.state='fall';start=b;origin=p.y;
        }
        p.y=32+6*Math.sin(b*3);
        if(!gapAt(b)){p.protected=b+1;land();}
      }
      if(p.state==='roof'&&gapAt(b))fall('fall');
      const u=b-start;
      if(p.state==='air'){
        p.y=origin*(1-u/2)-166*u*(2-u);
        if(p.held){
          wall=walls.find(w=>b>=w.start-.06&&b<w.end&&p.y<-66);
          if(wall){p.state='wall';fx.playSlash(.06);}
        }
        if(u>=2-1e-6&&p.state==='air'){
          if(gapAt(b))fall('fall');else land();
        }
      }
      if(p.state==='wall'){
        p.y=signY(wall,b);
        if(b>=wall.end)fall('fall');
      }
      if(p.state==='dive'||p.state==='fall'){
        const age=b-start;
        p.y=origin+190*age*age+(p.state==='dive'?650:30)*age;
        if(wire&&p.y>=cableY(wire,b)&&b<wire.end){
          p.state='wire';p.chain=0;fx.playSlash(.07);effect('catch');
        }else if(p.y>=0&&!gapAt(b)&&!wire&&origin<=0&&p.y<12)land();
        else if(p.y>105)bail();
      }
      if(p.state==='wire'){
        p.y=cableY(wire,b);if(b>=wire.end)bail();
      }
      for(const h of hazards){
        if(h.b<=prev||h.b>b||p.state==='bail'||p.state==='rescue'||b<p.protected)continue;
        const overhead=h.type==='bracket'||h.type==='shutter';
        const height=h.type==='curb'?24:h.type==='post'?34:58;
        const fail=overhead?p.y<-10:h.type==='gap'?p.y>0:p.y>-height;
        if(fail)bail();
        else if(contact&&p.state!=='roof'){win(h,50);effect('clear');}
      }
    }
    while(nextBeat<beats.length&&nextBeat<=b)accent(nextBeat++);
    if(b>=nextTrace){
      const dot={b,y:p.y,state:p.state,over:b<p.until};
      p.trail.push(dot);if(p.trail.length>90)p.trail.shift();
      if(p.history.length===0||b-p.history.at(-1).b>.13)p.history.push(dot);
      nextTrace=b+.035;
    }
    p.effects=p.effects.filter(f=>b-f.b<1.5);
  }
  function update(t){
    const target=position(t);
    // Split at real musical boundaries even when a frame is late.
    while(target-p.b>1e-7&&sdk.health>0){
      step(Math.min(target,p.b+1/120,Math.floor(p.b+1e-7)+1));
    }
  }
  // Seeking starts a local practice run. Restore the incoming physical
  // trajectory without paying for any skipped obstacles.
  if(from>0){
    while(action<moves.length&&moves[action].a<onset)action++;
    p.assisted=true;
    const last=moves[action-1];
    if(sdk.autoPlay&&last){
      const face=walls.find(w=>w.start<=onset&&w.end>onset);
      const line=wires.find(w=>w.d<=onset&&w.e>onset);
      if(line){p.state='wire';wire=line;p.y=cableY(line,onset);p.wet=2;}
      else if(face){p.state='wall';wall=face;p.held=true;p.y=signY(face,onset);}
      else if(last.key==='leap'&&onset-last.a<2){p.state='air';start=last.a;p.held=true;}
      else if(gapAt(onset)) {p.state='fall';start=onset;origin=p.y=-150;}
    }else if(gapAt(onset)){p.state='bail';start=onset-.62;}
  }
  return {p,update,input};
}
