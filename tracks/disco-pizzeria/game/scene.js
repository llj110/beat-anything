import {c,ink,paper,blue,red,gold,shade,tau,group,dots,path,box,oval,line,burst,glint,music,dancer,vinyl} from './art.js'
const clamp=v=>Math.max(0,Math.min(1,v))
const beatColor={T:blue,S:red,D:gold,'-':ink}
const X=644
function pie(x,y,k,angle,spin,top=true,stretch=1){
  group(x,y,angle,k*stretch,k/stretch,()=>{
    oval(1,9,99,39,gold,ink,6)
    oval(-1,0,100,40,top?gold:paper,ink,5)
    if(top){
      oval(-1,0,87,32,red,ink,3)
      oval(0,-1,80,30,gold)
    }
    group(0,-1,0,1,.38,()=>{
      group(0,0,spin,1,1,()=>{
        for(let i=0;i<12;i++){
          c.rotate(tau/12)
          oval(0,-92,6,2.7,ink)
          if(top && i%2===0)oval(0,-54,16,16,red,ink,3)
        }
        if(top)oval(0,0,19,19,red,ink,3)
        else oval(26,12,45,41,dots(gold,6,2))
      })
    })
    if(top)path('M-57 28Q-49 27 -49 48Q-43 62 -38 49L-35 34M32 33Q39 33 39 44Q44 54 49 40L52 29',gold,ink,3)
    path('M-90 -3Q-84 -16 -67 -19M74 17L85 12',null,paper,4)
  })
}
function olive(x,y,k,t){
  group(x,y,t,k,k,()=>{
    burst(0,0,49,11,ink,ink,3,.63)
    oval(0,0,26,26,ink,paper,2)
    oval(7,-8,12,10,red,paper,3,-.5)
    path('M-19 -7Q-13 -20 -6 -19',null,paper,4)
  })
}
function chili(x,y,k,filled){
  group(x,y,.12,k,k,()=>{
    path('M5 -11Q5 -26 18 -25',null,ink,4)
    path('M-4 -11C-9 0 -6 11 -24 16C-5 24 17 11 17 -5Q14 -16 -4 -11Z',filled?red:paper,ink,3)
    path('M-4 -10L3 -6L8 -10L15 -5M-14 16L-8 14',null,ink,2)
  })
}
function tray(x,y,k,cracked,star){
  group(x,y,0,k,k,()=>{
    path('M-94 -29H81L98 14L91 29H-99L-111 14Z',paper,ink,5)
    path('M-109 12H97L90 29H-99Z',cracked?red:gold,ink,4)
    if(cracked)path('M-20 -32L2 -13L-13 -7L21 12L0 15L9 31H-26L-41 7L-24 0L-43 -14L-36 -31',ink,ink,4)
    else if(star)burst(-3,-7,25,5,blue,null,0,.48,-.3)
    else line(-48,-7,37,-7,ink,3)
  })
}
function grinder(x,y,pulse,teeth){
  group(x,y,.14+pulse*.045,1,1,()=>{
    path('M-63 -86Q-124 -107 -109 -148C-89 -217 84 -217 104 -149Q122 -108 65 -86L57 -48L94 -12V51H-94V-12L-56 -48Z',gold,ink,7)
    path('M-90 -113L-64 -75H63L85 -109Q21 -84 -90 -113M-58 -54L-87 -20L87 -20L57 -54Z',dots(red,5,2),null)
    box(-21,-209,42,21,7,ink)
    box(-90,-96,180,32,13,red,ink,5)
    box(-108,-28,216,35,8,red,ink,5)
    box(-99,4,198,66,12,ink,ink,4)
    for(const i of [-1,1]){
      group(i*37,-132,-i*.36,1,1,()=>{
        oval(0,0,29,16,paper,ink,4); oval(-5,0,11,13,ink)
        line(-32,-14,32,-14,ink,10)
      })
    }
    for(let i=0;i<teeth;i++)group(-65+43*i,9,0,1,1+pulse*.22,()=>path('M-20 0H20L0 46Z',paper,ink,3))
  })
}
function cue(move,x,y,k){
  group(x,y,0,k,k,()=>{
    const color=move==='T'||move==='-'?paper:ink
    if(move==='-'){burst(0,0,30,11,paper,null,0,.63);olive(0,0,.47,0);return}
    if(move==='D')path('M-20 -1H20M7 -14L20 -1L7 13M-19 8H-8M-19 -10H-8',null,color,5)
    else{
      oval(0,15,19,5,null,color,4)
      path(move==='T'?'M0 6V-20M-13 -7L0 -20L13 -7':'M0 -20V4M-12 -8L0 4L12 -8',null,color,5)
    }
  })
}
// A continuous order spindle. Contact is the notch between the two paper triangles.
function tickets(g,b,portrait){
  group(portrait?370:680,portrait?325:143,0,portrait?1.06:1,portrait?1.06:1,()=>{
    box(-294,-39,588,86,13,ink)
    box(-295,-46,588,86,12,paper,ink,4)
    c.save(); c.beginPath(); c.rect(-289,-43,577,80); c.clip()
    for(let i=Math.floor(b)-2;i<=b+6;i++){
      const x=(i-b)*78-107
      if(i<0 || i>=g.beats.length)continue
      if(g.beats[i].beatInBar===0)line(x-39,-42,x-39,37,ink,2)
      const order=g.orders.find(o=>o.start<=i && i<=o.end)
      if(!order || g.cancelled.has(order)){
        oval(x,-3,7,7,shade,ink,2); continue
      }
      const route=order===g.order?g.route:order.stars
      const move=route[i-order.start]
      const choice=order.pair && i===order.start+2
      c.globalAlpha=i<g.due&&i<=b?.35:1
      box(x-32,-35,64,64,8,beatColor[move],ink,3)
      cue(move,x,-3,1)
      if(choice && order.cracked)tray(x+21,-24,.19,true,false)
      if(choice && !order.cracked && move==='T')burst(x+23,-25,13,5,gold,ink,2,.5)
      if(i===order.end && order.fuse)burst(x+24,-24,15,9,red,ink,2,.62)
      c.globalAlpha=1
    }
    c.restore()
    group(-107,0,0,1,1,()=>{
      path('M-17 -62H17L0 -35Z M-17 56H17L0 30Z',gold,ink,4)
      box(-37,-44,74,84,9,null,ink,5)
    })
  })
}
function meters(g,b,portrait,phase){
  const y=portrait?223:183
  group(portrait?42:85,y,0,1,1,()=>{
    path('M13 11L-2 -4C-14 -21 7 -25 13 -14C20 -25 40 -20 28 -4Z',red,ink,3)
    for(let i=0;i<10;i++)group(49+i*19,-4,.18,1,1,()=>box(-6,-11,12,22,2,i*10<g.sdk.health?red:paper,ink,2.5))
  })
  group(portrait?580:1220,y-2,0,1,1,()=>{
    if(g.feverEnd){
      for(let i=0;i<8;i++)group(-90+i*23,0,0,1,1,()=>path('M-9 -10L-3 -7L0 -23L9 -9L8 14L-9 14Z',g.feverEnd-b>i?red:paper,ink,2.5))
    }else for(let i=0;i<3;i++)chili(56*(i-1),0,1.1,i<g.heat)
  })
  const w=portrait?630:1130
  group(portrait?370:700,portrait?1181:819,0,1,1,()=>{
    line(-w/2,0,w/2,0,shade,6); line(-w/2,0,w*(phase.progress-.5),0,blue,6)
    for(const f of [0,.22,.48,.78,1])oval(w*(f-.5),0,6,6,phase.progress>=f?blue:paper,ink,2)
  })
}
function oven(b,pulse,hot,phase){
  // Enamel deck and firebox
  box(313,511,670,152,31,ink,ink,5)
  box(304,506,670,145,30,hot?red:blue,ink,7)
  box(303,475,671,123,45,paper,ink,6)
  box(353,525,569,66,23,dots(blue,5,1.5))
  for(let i=0;i<4;i++)oval(356+i*29,624,9,9,Math.floor(b)%4===i?red:gold,ink,3)
  for(let i=0;i<9;i++)line(719+i*17,612,712+i*17,634,ink,6)
  oval(914,622,23,23,paper,ink,4)
  line(914,622,914+16*Math.cos(b*1.57),622+16*Math.sin(b*1.57),ink,5)
  box(513,604,172,42,16,ink)
  for(let i=0;i<8;i++)oval(530+i*20,625,7,5+9*Math.abs(Math.sin(b*2+i)),i%2?red:gold)
  if(hot || phase>=3){
    for(let i=0;i<9;i++){
      group(398+i*59,474,0,.8,(.45+.45*Math.sin(i+b*3)**2+.3*pulse)*(hot?1.7:1),()=>{
        path('M-30 15Q-55 -26 -19 -63L-15 -38Q5 -48 -2 -112Q33 -79 24 -45L40 -63Q54 -21 29 15Z',red,ink,4)
        path('M-20 13Q-14 -8 6 -40L25 14Z',gold,null)
      })
    }
  }
  vinyl(X,516,313,79,b*tau/4)
}
function belt(b,hot){
  for(let j=0;j<(hot?2:1);j++){
    group(0,hot?j*106-74:0,0,1,1,()=>{
      box(874,523,537,86,40,ink,ink,6)
      box(874,513,537,78,39,j?red:gold,ink,6)
      box(891,525,503,54,27,ink)
      for(let i=0;i<9;i++){
        const x=921+i*55
        oval(x,552,22,22,paper)
        line(x,552,x+13*Math.cos(-b*4),552+13*Math.sin(-b*4),ink,6)
      }
    })
  }
}
function fork(g,b,show){
  if(!show)return
  const up=g.fork?clamp((b-g.pie.toss)*(g.order.bridge?1.15:3)):0
  oval(337,503,49,48,ink)
  oval(337,493,46,46,blue,ink,5); oval(337,493,27,27,paper,ink,5)
  group(337,493,-.13*up,1,1,()=>{
    path('M0 0L-23 -112Q-29 -143 7 -159L80 -178',null,ink,27)
    path('M0 0L-23 -112Q-29 -143 7 -159L80 -178',null,paper,15)
    path('M60 -185H102L143 -215L129 -196L155 -195L134 -181L152 -172L104 -166H60Z',paper,ink,5)
  })
  if(g.fork)pie(439+(1-up)*205,268+(1-up)*212,.79,-.14,b)
}
function stage(g,b,tier,pulse,events){
  const hot=!!g.feverEnd, speed=g.scale.speedMult
  const o=g.order, dist=g.due-b
  const last=events.at(-1)
  const miss=events.findLast(e=>e.type==='miss')
  const hurt=miss && b-miss.b<1.4
  const sec=g.sdk.getCurrentSection()
  const [drop1,drop2]=g.sdk.analysis.drops
  const time=g.sdk.songTime
  const open=time>=drop1.t-.001, rush=time>=drop2.t-.001
  const turn=g.sdk.analysis.drops.find(d=>time>=d.preBuildStart&&time<d.t)
  const shift=turn?(time-turn.preBuildStart)/(turn.t-turn.preBuildStart):0
  group(0,0,0,1,1,()=>{
    if(rush)c.transform(1,0,-.16,1,69,0)
    if(open || shift){
      const width=open?442:120*shift
      box(1397-width,235,width,402,0,hot?gold:blue,ink,5)
      box(1397-width,235,width,402,0,dots(ink,6,1.4))
      for(let i=0;i<5;i++)glint(1453-width+i*75,275+(i%3)*46,16+i*3,paper,.1*i)
      if(shift)group(1397,235,0,shift,shift,()=>path('M0 0L-130 0L0 125Z',paper,ink,5))
    }
    if(hot || rush){
      burst(572,449,345+13*pulse,24,hot?gold:dots(red,5,1.5),null,0,.67)
    }
  })
  if(g.sdk.dropPulse>0)burst(X,450,300+130*(1-g.sdk.dropPulse),21,dots(blue,7,2),null,0,.55)
  oval(683,650,528,38,dots(ink,5,1.15))
  // The DJ keeps the quarter-note pulse throughout the shift.
  group(158,457,0,.49,.49,()=>{
    oval(-4,-18,276,276,dots(blue,6,1.7))
    vinyl(0,228,290,89,b*tau/4)
    dancer(-5,-12,1,b*tau-Math.PI/2,hurt)
    music(-158,-302,.16+.14*pulse,1.4,red)
    glint(94,-280,38,ink)
  })
  if(tier===4)group(1188,hot?352:382,0,.83,.76,()=>grinder(0,0,pulse,4-g.stats.teeth))
  else if(open){
    group(1183,354,.13,1,1,()=>{
      box(-110,-78,220,156,12,paper,ink,5)
      for(let j=0;j<2;j++)tray(0,-30+j*64,.84,j===0 && o?.cracked,j===1 && o?.pair)
      for(const dx of [-84,84])oval(dx,-61,6,6,ink)
    })
  }else{
    music(1123,339,.2+.1*pulse,1.45,blue); glint(1018,283,36,red,.19)
    glint(1223,417,27,ink);glint(1080,427,15,gold)
  }
  oven(b,pulse,hot,tier)
  belt(b,hot)
  fork(g,b,open)
  if(o){
    // Physical trays track their own deadline. Before a choice the early
    // single is available as well as the two star trays.
    const slots=o.pair && !g.parked && g.due<=o.start+2?[o.start+2,o.end-1,o.end]:
      g.route.flatMap((v,i)=>v==='D'&&o.start+i>=g.due?[o.start+i]:[])
    for(const i of slots){
      const d=i-b
      if(d>2.6) continue
      const x=931+Math.max(-.18,d)*165*speed
      for(const y of hot?[414,520]:[485])tray(x,y,.85,o.cracked&&i===o.start+2,o.pair&&i>o.start+2&&(g.parked||g.due<=o.start+2))
    }
    if(o.fuse && o.start-b<2.5){
      const d=o.end-b
      group(805+clamp(d*.4)*81,273+204*(1-clamp(d*speed/2))**2,.12*Math.sin(b*6),1,1,()=>{
        path('M0 -23Q-12 -46 16 -50',null,ink,6)
        burst(16,-50,16+6*pulse,8,red,ink,2)
        oval(0,0,32,32,ink,red,4)
        path('M-21 -10L-6 -5M21 -10L6 -5',null,paper,5)
        path('M-11 13L-4 5L3 12L13 5',null,red,4)
      })
    }
  }
  const delivered=events.findLast(e=>e.type==='serve')
  const slide=delivered?clamp(1-(b-delivered.b)*2.5):0
  const swipe=slide>0?Math.sin(slide*Math.PI):0
  const peelX=X+swipe*99-(delivered?.dodge?Math.sin(Math.PI*clamp((b-delivered.b)*1.48))*106:0)
  group(peelX,510,-.04-.16*swipe,1,1,()=>{
    box(-303,-14,270,31,12,gold,ink,5)
    oval(-278,1,7,7,paper,ink,3)
    path('M-127 -37Q-168 0 -124 41L108 44Q165 12 129 -35Z',paper,ink,6)
    path('M-128 30L117 33M-135 20L-98 20',null,ink,3)
  })
  if(o && g.move==='T' && dist<2.2){
    const x=g.pie?463:X, y=460-34*Math.abs(Math.sin(dist*Math.PI))
    group(x,y,0,1+pulse*.2,1-pulse*.2,()=>{
      path('M-46 11C-61 -13 -31 -39 -7 -35C19 -42 53 -14 47 7C42 32 -37 32 -46 11Z',paper,ink,5)
      path('M-44 9Q-10 26 46 3Q32 39 -37 19Z',dots(ink,5,1.1),null)
      path('M-27 -12Q-20 -22 -8 -20',null,gold,5)
    })
    for(let i=0;i<7;i++)oval(x+(i%2?-1:1)*(51+i*5),y+14-Math.sin(i+b*5)*9,3+i*.5,4,paper,ink,1.8)
    group(x,y-73-10*pulse,0,1,1,()=>path('M-19 0L0 -19L19 0',null,blue,8))
  }
  if(g.pie){
    const p=g.pie, air=p.top===null
    const rise=clamp((b-p.toss)*speed), fall=air?0:clamp((b-p.top)*speed)
    const height=air?1-(1-rise)**2:1-Math.sin(fall*Math.PI/2)
    const y=464-191*height
    if(o.olive && b<o.start+o.rest+.7 && b>=o.start+o.rest-1.3){
      for(let i=0;i<5;i++)box(X-76+i*11,396-i*17,152-i*22,16,4,i%2?paper:red,ink,3)
      const until=o.start+o.rest-b
      olive(X+until*444*speed,259+(tier===4?68*until:0),.98,b*3)
    }
    const squash=air?1:.96+.23*Math.sin(fall*Math.PI)
    pie(X,y,.97+.09*height,.09*Math.sin(b*4)*height,b*4,!air,squash)
    if(air && dist<1.15 && g.move==='S'){
      for(let i=0;i<4;i++){
        const dx=(i%2?1:-1)*(38+Math.max(0,dist)*speed*(260+i*49))
        group(X+dx,y-19-28*Math.sin(Math.PI*dist+i),b*3+i,1,1,()=>{
          if(i<2)oval(0,0,21,19,red,ink,4)
          else path('M-28 -8L-5 -3L2 -12L29 -8L29 6L7 3L0 14L-27 6Z',gold,ink,3)
        })
      }
    }
    if(!air && fall>.6)for(let i=-1;i<=1;i++)group(X+i*37,y-69+6*Math.sin(b*6+i),0,1,1,()=>path('M0 14Q10 3 1 -6Q-8 -13 3 -25',null,ink,3))
  }
  if(hurt){
    const age=b-miss.b
    const scorch=miss.reason==='late'&&miss.order.fuse&&miss.beat===miss.order.end
    if(miss.reason==='tray'){
      group(886,466+age*age*99,age*1.12,1,1,()=>{
        tray(0,0,.83,true,false)
        if(miss.pie)pie(0,-43,.8,0,b)
      })
    }
    group(X,472,0,1,.55,()=>{
      burst(0,0,130,13,scorch?ink:miss.move==='T'?paper:red,ink,4,.55,b*.07)
      path('M-28 -28L28 28M28 -28L-28 28',null,miss.move==='T'?red:paper,14)
    })
    if(scorch)for(let i=0;i<6;i++)oval(X+Math.sin(i+age*3)*48,440-age*87-i*14,13+i*2,15+i*2,dots(ink,4,1.55))
    if(miss.reason==='olive')olive(X,421,1,b)
  }
  for(const e of events){
    const u=clamp((b-e.b)/1.13)
    if(e.type==='serve'){
      const x=(e.fork?439:X)+(1510-(e.fork?439:X))*u
      for(const y of e.fever?[368,474]:[443]){
        const py=y-(e.fork?180:0)*(1-u)**4-56*Math.sin(u*Math.PI)
        if(u>.34)tray(x,py+37,.83,false,e.pair)
        pie(x,py,.8,-.15*(1-u),u*6)
        if(e.pair)glint(x,py-78,38,blue)
      }
    }
    if(u>=1)continue
    const y=e.type==='S'?274:457
    for(let i=0;i<14;i++){
      const a=i*2.4, r=(49+u*160)*(i%3===0?1.2:.76)
      const x=X+Math.cos(a)*r, yy=y+Math.sin(a)*r*.74+u*u*55
      if(i%4===0)glint(x,yy,26*(1-u),ink,u)
      else oval(x,yy,7*(1-u),5*(1-u),[red,gold,blue][i%3],ink,2,a)
    }
  }
  if(last?.type==='fever' && b-last.b<.4)burst(X,385,100,12,dots(red,5,2))
  if(sec.label==='outro' && b>=147){
    group(X,455,-.06,1,1,()=>{
      box(-140,-75,280,158,6,paper,ink,6)
      box(-140,57,280,36,5,gold,ink,5)
      const fold=clamp((b-147)*1.8)
      group(0,-75,0,1,fold*2-1,()=>{
        box(-140,0,280,132,5,paper,ink,5)
        if(b>=148){
          burst(0,68,52,11,red,ink,5,.8)
          burst(0,68,29,5,gold,ink,4,.44,-1.57)
        }
      })
    })
  }
}
export function drawKitchen(g,b,portrait,events){
  const phase=g.sdk.getIntensityPhase()
  const pulse=clamp(1-(b-Math.floor(b))*2.15)
  group(portrait?-1:0,portrait?388:0,0,portrait?.53:1,portrait?.61:1,()=>{
    stage(g,b,phase.tier,pulse,events)
  })
  tickets(g,b,portrait)
  meters(g,b,portrait,phase)
}
