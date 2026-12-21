import {BeatSDK} from '../../../harness/core/sdk/BeatSDK.js'
import {use,group,logo,sleeve,glint,red,blue,ink,paper,gold,shade,tau,
  dots,path,box,oval,line,burst,music,dancer,vinyl} from './art.js'
import {beatAt,Kitchen} from './kitchen.js'

const $=id=>document.getElementById(id)
const json=async url=>(await fetch(url)).json()
const [manifest,analysis,blueprint]=await Promise.all([
  json('../manifest.json'),json('../analysis.json'),json('../design/blueprint.json').catch(()=>null)
])
document.title=blueprint?.title || manifest.title
const sdk=new BeatSDK({audioUrl:'../audio.mp3',analysis,manifest})
const canvas=$('art'),ctx=canvas.getContext('2d')
const pads=[...document.querySelectorAll('.pad')], tiers=[...document.querySelectorAll('[data-tier]')]
const moves={toss:'T',slap:'S',slide:'D',fever:'E'}
const keys={KeyA:'T',ArrowLeft:'T',Space:'S',KeyW:'S',KeyD:'D',ArrowRight:'D',KeyE:'E',ShiftLeft:'E',ShiftRight:'E'}
const fmt=n=>Math.round(n||0).toLocaleString('en-US')
let width,height,scale,portrait,dpr
function resize(){
  portrait=innerWidth/innerHeight<.91
  width=portrait?740:1400
  height=portrait?1270:860
  dpr=Math.min(2.5,devicePixelRatio||1)
  scale=Math.min(innerWidth/width,innerHeight/height)
  document.body.classList.toggle('portrait',portrait)
  $('stage').style.setProperty('--scale',scale)
  canvas.width=Math.round(innerWidth*dpr)
  canvas.height=Math.round(innerHeight*dpr)
  use(ctx)
}
function paperGrain(){
  const tile=document.createElement('canvas')
  tile.width=tile.height=256
  const p=tile.getContext('2d'),data=p.createImageData(256,256)
  for(let i=0;i<data.data.length;i+=4){
    const value=Math.random()**.34*255
    data.data.set([value,value,value,255],i)
  }
  p.putImageData(data,0,0)
  $('grain').style.backgroundImage='url('+tile.toDataURL()+')'
}
resize()
paperGrain()
window.addEventListener('resize',resize)
const peppers=[...document.querySelectorAll('.peppers svg')]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let events=[]
function effect(type,detail){
  const fx=sdk.fx,b=beatAt(analysis.beats,sdk.songTime)
  // Keep both halves of a delivery after Kitchen advances to its next ticket.
  const event={type,...detail,b:sdk.autoPlay?detail.beat:b}
  if(type==='serve'){
    // Transport is tied to the ticket, even if the next ticket is spoiled.
    const next=game.orders[game.index]
    event.fast=next && next.start-game.order.end===1
    event.early=game.order.pair && detail.beat===game.order.start+2
  }
  events.push(event)
  if(type==='T'){
    fx.playDrum(98,.16);fx.playWhoosh(.08,.13)
    if(detail.park)fx.playChip(293.66,.084,'triangle',.06)
  }else if(type==='S'){
    fx.playDrum(196,.13);fx.playChip(392,.035,'triangle',.045)
  }else if(type==='serve'){
    fx.playWhoosh(.09,.1);fx.playChime(3,.085)
    if(detail.pair)fx.playChime(6,.09)
    if(detail.fever)fx.playChip(392,.09,'sine',.05)
  }else if(type==='miss')fx.playDamage(.1)
  else if(type==='fever'){fx.playSlash(.065);fx.playDrum(98,.14)}
}
sdk.setDifficulty(sdk.difficulty)
const game=new Kitchen(sdk,effect)
let dialog='',live=false,ended=false,prepared=false,starting=false
function choose(name){
  sdk.setDifficulty(name)
  for(const btn of tiers)btn.setAttribute('aria-pressed',btn.dataset.tier===sdk.difficulty)
  $('best').textContent=fmt(sdk.getBestRecord()?.score)
}
for(const btn of tiers)btn.onclick=()=>choose(btn.dataset.tier)
choose(sdk.difficulty)
function showLive(value){
  live=value
  if(!live)document.body.classList.toggle('chili-heat',false)
  $('live').hidden=$('pause').hidden=$('restart').hidden=!value
  $('credit').hidden=$('menu').hidden=value
}
function closeDialog(){
  dialog=''
  $('shade').hidden=true
}
function showDialog(kind,title,content,go,action,other,second){
  dialog=kind
  $('heading').textContent=title
  $('details').innerHTML=content
  $('go').textContent=go
  $('go').onclick=action
  $('other').textContent=other
  $('other').onclick=second
  $('other').hidden=!other
  $('shade').hidden=false
  $('go').focus({preventScroll:true})
}
function menu(){
  sdk.pause()
  sdk.state='ready'
  sdk.songTime=sdk.pauseSongTime=0
  ended=false
  events=[]
  showLive(false)
  choose(sdk.difficulty)
  closeDialog()
}
function instructions(){
  if(sdk.state==='playing')sdk.pause()
  showDialog('help','HOW TO PLAY',`
    <p>Follow the order strip. Tap as each symbol passes between the yellow pointers.</p>
    <div><strong>A / ←</strong><span>Toss the dough.</span></div>
    <div><strong>Space / W</strong><span>Slap on the toppings.</span></div>
    <div><strong>D / →</strong><span>Slide onto a tray.</span></div>
    <p>Two empty stars? Toss again to park the first pie on the fork. Slap, then slide twice to turn both stars gold for the pair bonus. You can slide early for singles only if the first tray is intact.</p>
    <p>Leave the spiked olive beat empty. Slide as the burning fuse reaches the peel.</p>
    <p>Three clean pies fill your chili ticket. Press <strong>E / Shift</strong> on a beat for eight beats of double servings at ×8.</p>
    <p>Pause with P or Esc. Restart with R.</p>`,live?'RESUME':'GOT IT',live?resume:closeDialog,live?'Back to sleeve':'',menu)
}
function paused(){
  showDialog('pause','ON BREAK',`<div>Score <strong>${fmt(sdk.score)}</strong></div>
    <div>Served <strong>${sdk.hits}</strong></div><div>Combo <strong>${sdk.combo}</strong></div>
    <p>A · Toss &nbsp; / &nbsp; Space · Slap &nbsp; / &nbsp; D · Slide</p>`,'RESUME',resume,'How to play',instructions)
}
function finish(){
  if(ended)return
  ended=true
  if(sdk.health<=0){sdk.pause();sdk.state='failed'}
  const grade=sdk.computeGrade()
  const record=game.assisted?{best:sdk.getBestRecord()}:sdk.saveRunRecord({...game.stats,grade})
  const rows=[
    ['Score',fmt(sdk.score)],['Personal best',fmt(record.best?.score)],['Peak multiplier','×'+sdk.peakMultiplier],
    ['Max combo',sdk.maxCombo],['Clean pies',game.stats.cleanPies],['Star pairs',game.stats.starPairs],['Fever pies',game.stats.feverPies]
  ]
  showDialog('end',sdk.health?'SHIFT COMPLETE':'SHOP CLOSED',
    '<div>'+sdk.difficulty.toUpperCase()+' <big>'+grade+'</big></div>'+
    rows.map(([label,v])=>'<div>'+label+'<strong>'+v+'</strong></div>').join('')+
    (game.assisted?'<p>Practice run · Personal best unchanged</p>':record.isNewBest?'<p>New personal best!</p>':''),
    'PLAY AGAIN',restart,'Back to sleeve',menu)
}
function resetScene(){events=[];ended=false}
sdk.on('start',t=>{
  if(t===0 || !live || ended){
    game.reset(t)
    resetScene()
  }
  showLive(true)
  closeDialog()
})
sdk.on('pause',()=>{if(!ended)paused()})
sdk.on('seek',t=>{
  resetScene()
  game.seek(t)
  // A seek between Slides restores the first tray without replaying the hit.
  if(game.parked && game.delivered===1){
    events.push({type:'serve',fork:true,b:game.order.end-1,fast:game.orders[game.index]?.start===game.order.end+1})
  }
})
sdk.on('restart',resetScene)
function auto(value){
  sdk.autoPlay=!!value
  if(live && sdk.autoPlay)game.assisted=true
  $('auto').setAttribute('aria-pressed',sdk.autoPlay)
}
auto(sdk.autoPlay)
$('auto').onclick=()=>auto(!sdk.autoPlay)
async function restart(){
  if(!prepared||starting)return
  starting=true
  try{await sdk.restart()}finally{starting=false}
}
function resume(){ if(sdk.state==='paused')sdk.resume() }
function togglePause(){
  if(dialog==='help' && !live){closeDialog();return}
  if(sdk.state==='playing')sdk.pause()
  else resume()
}
$('ba-start-btn').onclick=restart
$('restart').onclick=restart
$('pause').onclick=togglePause
$('help').onclick=instructions
function press(key){
  if(!key||sdk.state!=='playing'||sdk.autoPlay)return
  // Sample WebAudio on the input event, independently of the render cadence.
  sdk.tick(0)
  if(sdk.state==='finished'){finish();return}
  game.input(key,sdk.songTime)
}
for(const btn of pads){
  btn.onpointerdown=e=>{
    if(e.button!==0)return
    e.preventDefault()
    press(moves[btn.dataset.move])
  }
  btn.onclick=e=>{if(e.detail===0)press(moves[btn.dataset.move])}
}
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return
  const k=e.code
  if(!keys[k] && !['Escape','KeyP','KeyR'].includes(k))return
  e.preventDefault()
  if(e.repeat)return
  if(k==='KeyR')restart()
  else if(k==='KeyP'||k==='Escape')togglePause()
  else if(k==='Space' && dialog)$('go').click()
  else if(k==='Space' && !live)restart()
  else press(keys[k])
})
function stamp(id,text){
  if($(id).textContent!==text)$(id).textContent=text
}
function hud(b){
  stamp('score',fmt(sdk.score))
  stamp('combo',String(sdk.combo))
  stamp('risk','×'+sdk.riskMultiplier)
  peppers.forEach((el,i)=>el.classList.toggle('filled',i<game.heat))
  for(const btn of pads){
    const key=moves[btn.dataset.move]
    const due=game.due-b
    const next=(game.move===key || (game.choice && key==='D')) && due<=.8
    btn.classList.toggle('approaching',next && due>.25)
    btn.classList.toggle('lit',next && Math.abs(analysis.beats[game.due].t-sdk.songTime)<=game.window)
    btn.classList.toggle('ready',key==='E' && game.heat===3)
    btn.classList.toggle('burning',key==='E' && !!game.feverEnd)
    const last=events.findLast(e=>e.type===key || (key==='D' && e.type==='serve') || (key==='E' && e.type==='fever'))
    btn.classList.toggle('pressed',!!last && b-last.b<.24)
  }
}
// The live print is composed here so the arm, route, and stamped copies
// share the same beat-space coordinates and the same delivery history.
const c=ctx
const clamp=v=>Math.max(0,Math.min(1,v))
const beatColor={T:blue,S:red,D:gold,'-':ink}
const dropBeats=analysis.drops.map(d=>Math.round(beatAt(analysis.beats,d.t)))
const X=644, handleX=430
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const mix=(a,b,t)=>a+(b-a)*t
function pie(x,y,k,angle,spin,top=true,stretch=1,highlight=false){
  group(x,y,angle,k*stretch,k/stretch,()=>{
    if(highlight)oval(0,4,101,46,paper,paper,13)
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
        else oval(10,10,69,64,dots(gold,6,2.4))
      })
    })
    if(top)path('M-57 28Q-49 27 -49 48Q-43 62 -38 49L-35 34M32 33Q39 33 39 44Q44 54 49 40L52 29',gold,ink,3)
    path('M-90 -3Q-84 -16 -67 -19M74 17L85 12',null,paper,4)
  })
}
function olive(x,y,k,t){
  group(x,y,t,k,k,()=>{
    burst(0,0,53,9,red,paper,12,.62)
    burst(0,0,53,9,red,ink,5,.62)
    oval(0,0,29,29,ink)
    oval(6,-4,14,13,red,paper,4,-.5)
    path('M-19 3Q-21 -10 -11 -16',null,paper,5)
  })
}
function chili(x,y,k,filled){
  group(x,y,.12,k,k,()=>{
    path('M5 -11Q5 -26 18 -25',null,ink,4)
    path('M-4 -11C-9 0 -6 11 -24 16C-5 24 17 11 17 -5Q14 -16 -4 -11Z',filled?red:paper,ink,3)
    path('M-4 -10L3 -6L8 -10L15 -5M-14 16L-8 14',null,ink,2)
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
    if(move==='-'){olive(0,0,.5,0);return}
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
    // Keep the action at full size. Hang its hazard on the same beat column.
    c.save(); c.beginPath(); c.rect(-289,-117,577,232); c.clip()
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
      const linked=order.pair && route===order.stars
      if(linked && (choice || move==='D')){
        burst(x+22,-24,14,5,gold,ink,2.5,.5,-Math.PI/2)
        if(move==='D' && i<order.end)box(x+29,-9,20,12,5,blue,ink,2)
      }
      // Reveal the warning with its physical tray, never over a prior delivery.
      const crack=choice && order===g.order && crackedApproach(g,b)
      if(crack || (i===order.end && order.fuse)){
        const y=portrait?86:-84
        line(x,y*.5,x,y,ink,6)
        box(x-32,y-28,64,56,9,paper,ink,4)
        if(crack)crackedTray(x,y+5,.26)
        else cinder(x-3,y+7,.38)
      }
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
      flameTicket(g.feverEnd-b)
    }else{
      const end=events.findLast(e=>e.type==='fever')?.beat+8
      if(end<=b && b-end<.48)flameTicket(end-b)
      else for(let i=0;i<3;i++)chili(56*(i-1),0,1.1,i<g.heat)
    }
  })
  const w=portrait?630:1130
  group(portrait?370:700,portrait?1181:819,0,1,1,()=>{
    line(-w/2,0,w/2,0,shade,6); line(-w/2,0,w*(phase.progress-.5),0,blue,6)
    for(const f of [0,.22,.48,.78,1])oval(w*(f-.5),0,6,6,phase.progress>=f?blue:paper,ink,2)
  })
}
function oven(b,hot){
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
  if(hot){
    // The upper record unfolds above the original spindle.
    const lift=deckLift(b)
    group(X,516-122*lift,0,1,lift,()=>{
      box(-313,-7,626,76,33,ink,ink,6)
      box(-313,-14,626,71,33,gold,ink,6)
      for(let i=-5;i<=5;i++)box(i*50-13,30,26,11,5,red,ink,3)
      vinyl(0,-8,312,66,b*tau/4,gold)
    })
  }
  vinyl(X,516,313,79,b*tau/4)
}

function crackedTray(x,y,k){
  group(x,y,0,k,k,()=>{
    // The same high-contrast lightning gap at ticket and conveyor scale.
    const halves='M-89 -49L-10 -42L-39 -4L-14 2L-47 46L-99 32L-108 8Z M39 -42L87 -54L108 2L101 26L-1 46L35 -2L12 -8Z'
    path('M-24 -42H49L10 44H-54Z',paper,null)
    path(halves,null,paper,17)
    path(halves,red,ink,8)
    path('M-108 8L-31 24L-47 46L-99 32Z M17 22L108 2L101 26L-1 46Z',ink,ink,5)
    path('M-81 -30L-52 -27M50 -26L76 -31',null,paper,9)
    const rays='M-29 -65L-43 -87M1 -63L8 -92M32 -66L52 -84'
    path(rays,null,paper,17)
    path(rays,null,ink,9)
  })
}
function flame(x,y,k){
  group(x,y,0,k,k,()=>{
    path('M0 23Q-24 17 -16 -7L-9 1Q-2 -9 -5 -26Q12 -18 11 -3L17 -9Q26 16 0 23Z',red,ink,3)
    path('M0 19Q-10 15 -1 -2Q12 14 0 19Z',gold,null)
  })
}
function flameTicket(left){
  const n=Math.ceil(clamp(left/8)*8)
  const age=n-left
  for(let i=0;i<8;i++){
    const torn=i===n && age<.48
    const u=torn?smooth(age/.48):0
    const x=(i-3.5)*27
    if(i>=n && !torn){line(x-7,-17,x+7,-17,ink,3);continue}
    group(x+15*u,46*u,u*.75,1,1,()=>{
      c.globalAlpha=1-u
      path('M-13 -21H13V17L7 22L0 17L-7 22L-13 17Z',gold,ink,2.5)
      flame(0,-1,.55)
    })
  }
}
function tray(x,y,k,broken=false,star=false){
  if(broken)return crackedTray(x,y,k)
  group(x,y,0,k,k,()=>{
    path('M-85 -39H85L104 14L93 32H-93L-104 14Z',paper,ink,5)
    path('M-104 14H104L93 32H-93Z',star?blue:gold,ink,5)
    if(star){
      burst(0,-9,36,5,gold,ink,4,.51,-Math.PI/2)
      path('M-76 -9H-48M48 -9H76',null,blue,5)
    }else path('M-33 -10H32M19 -22L32 -10L19 2',null,ink,5)
  })
}
function cinder(x,y,k,b){
  group(x,y,0,k,k,()=>{
    burst(0,0,55,10,red,paper,12,.68)
    burst(0,0,55,10,red,ink,6,.68)
    path('M-32 -16L-5 -6Q-18 16 -32 -16M32 -16L5 -6Q18 16 32 -16',ink,ink,4)
    path('M-15 19L-5 10L4 18L16 9',null,ink,6)
    path('M-6 -36Q-13 -68 27 -65',null,ink,10)
    path('M-6 -36Q-13 -68 27 -65',null,gold,4)
    if(b!==undefined)for(let i=0;i<3;i++){
      const t=(b*1.25+i/3)%1
      const sx=35+33*t+8*Math.sin(t*8),sy=-85-67*t,r=6+8*t
      group(sx,sy,0,1,1,()=>{
        c.globalAlpha=1-t*t
        oval(0,0,r,r,paper,paper,6)
        oval(0,0,r,r,dots(ink,4,1.45),ink,2)
      })
    }
    burst(30,-66,29,8,gold,paper,5,.54)
    burst(30,-66,26,8,gold,ink,4,.54)
    oval(30,-66,10,10,paper)
  })
}
function burningFuse(o,b){
  const left=clamp((o.end-b)/2)
  const x=758+(o.cracked?8:29)*left, y=465-19*left
  oval(758,502,28,8,dots(ink,4,1.5))
  cinder(x,y,1.04-.19*left+.045*Math.sin(b*tau),b)
}
function rollers(b,y,color){
  group(0,y,0,1,1,()=>{
    box(863,35,536,83,40,ink,ink,5)
    box(863,27,536,76,38,color,ink,6)
    box(879,39,504,52,26,ink)
    for(let i=0;i<9;i++){
      const x=911+i*55
      oval(x,65,21,21,paper)
      line(x,65,x+13*Math.cos(-b*4),65+13*Math.sin(-b*4),ink,5)
    }
  })
}

const rows=hot=>hot?[408,542]:[486]
function deckLift(b){
  if(!game.feverEnd)return 0
  const start=events.findLast(e=>e.type==='fever')?.b ?? game.feverEnd-8
  return smooth((b-start)/.38)
}
// Early and late taps start an animation immediately. A seek has no
// input history, so use the corresponding beat on the recording instead.
function contactBeat(i){
  return events.findLast(e=>e.beat===i && (e.type==='T'||e.type==='S'))?.b ?? i
}
const armX=864, armY=305, forkDepth=58, parkedSize=1.22
const starDocks=[978,1194]
function steam(x,y,b,k=1){
  for(let i=-1;i<=1;i++)group(x+i*39*k,y-64*k+5*Math.sin(b*6+i),0,k,k,()=>{
    const curl='M0 11C15 -6 -14 -11 3 -31'
    path(curl,null,paper,10)
    path(curl,null,ink,4)
  })
}
// Follow the fork through the first Slide. Its loaded tip and the delivered
// pie use one trajectory, including when Fever prints the second copy.
function handoff(age){
  // Accentuate the first Slide with an inward lift. Keep the tines under
  // the crust for the beat between Slides, then tip onto the waiting tray.
  const wind=Math.sin(Math.PI*clamp(age/1.12))
  const swing=smooth((age-.86)/.46)
  const drop=smooth((age-1.08)/.34)
  const x=mix(armX,starDocks[1],swing)-36*wind
  const y=armY-20*wind+51*smooth((age-.9)/.24)
  return {x,y,drop}
}
function tonearm(g,b,opened,preview){
  const o=g.order
  const release=events.findLast(e=>e.type==='serve' && e.fork)
  const age=release?b-release.b:Infinity
  const carry=handoff(age)
  const rise=g.fork?smooth((b-contactBeat(g.pie.toss))/(o.bridge?.85:.62)):0
  const rest=preview?885:1045
  let x=rest,y=352
  if(g.fork){
    x=mix(X,armX,rise)
    y=mix(464+forkDepth,armY+forkDepth,rise)-34*Math.sin(rise*Math.PI)
  }else if(age<1.89){
    const back=smooth((age-1.32)/.57)
    x=mix(carry.x,rest,back)
    y=mix(carry.y+forkDepth+20*carry.drop,352,back)
  }else if(preview){
    const scoop=smooth((b-o.start-1.48)/.34)
    x=mix(rest,X,scoop)
    y=mix(y,464+forkDepth,scoop)
  }
  const pivotY=g.feverEnd?308:389
  group(1320,pivotY,(opened-1)*.66,1,1,()=>{
    c.globalAlpha=opened
    const dx=x-1320,dy=y-pivotY
    for(const [color,w] of [[ink,32],[paper,19]]){
      c.beginPath()
      c.moveTo(0,0)
      const elbow=Math.min(352,y)-pivotY
      c.bezierCurveTo(-14,-55,-38,elbow,-90,elbow)
      c.bezierCurveTo(-144,elbow,dx+175,elbow,dx+85,dy)
      c.lineWidth=w;c.strokeStyle=color;c.stroke()
    }
    group(dx,dy,0,1,1,()=>{
      const fork='M107 -15L62 -25L-139 -27L-114 -14L32 -11L32 -7L-135 -6L-113 6L32 8L32 12L-135 17L-107 28L62 25L107 14Z'
      path(fork,null,paper,11)
      path(fork,paper,ink,5)
      box(89,-20,40,40,7,gold,ink,5)
      line(103,-11,103,11,ink,4)
      if(preview){
        oval(0,-forkDepth,98,38,null,ink,19)
        oval(0,-forkDepth,98,38,null,paper,11)
        c.setLineDash([15,9])
        oval(0,-forkDepth,98,38,null,blue,5)
      }
    })
    oval(0,7,46,45,ink)
    oval(0,0,44,44,blue,ink,5)
    oval(0,0,26,26,paper,ink,5)
    line(-9,10,9,-10,ink,6)
  })
  if(g.fork){
    const k=mix(1,parkedSize,rise)
    pie(x,y-forkDepth,k,-.14*Math.sin(rise*Math.PI),b*2,true,1,true)
    steam(x,y-forkDepth,b,1)
  }
}
function pairBadges(filled,k){
  group(1094,247,-.06,k*.85,k*.85,()=>{
    for(let i=0;i<2;i++){
      const x=i?47:-47
      oval(x,5,44,44,ink)
      oval(x,0,44,44,i<filled?blue:paper,ink,5)
      burst(x,0,36,5,i<filled?gold:paper,ink,4,.52,-Math.PI/2)
      if(i<filled)glint(x+29,-28,14,paper)
    }
  })
}

// A decision always has its own physical tray. Both star cuts are already
// visible at the first toss, even on Overclock and across an olive rest.
function crackedApproach(g,b){
  const o=g.order
  return o?.cracked && g.due<=o.start+2 && b>=o.start-.55
}
function route(g,b,hot){
  const o=g.order
  if(!o || b<o.start-.55)return
  const d=o.start+2-b, choice=o.pair && g.due<=o.start+2
  const stars=o.pair && g.route===o.stars
  const arrive=smooth((b-o.start+.55)/.55)
  // With back-to-back orders, clear the output side before feeding the next tray.
  const latest=events.findLast(e=>e.type==='serve')
  const occupied=latest && !latest.fork && b-latest.b<(latest.pair?1.88:1.32)
  if(occupied && b<o.start && !o.cracked)return
  if(!stars && occupied && b<o.end-2)return
  const shift=16*(1-arrive)
  const ramp=clamp((stars?d:o.end-b)/2)**g.scale.speedMult
  for(const y of rows(hot)){
    if((choice && !o.cracked) || !stars){
      const x=choice?909+10*ramp:940+268*ramp
      tray(x+shift,y,.79)
    }
    if(stars){
      const move=g.parked?smooth((b-contactBeat(g.pie.toss))*1.35):0
      const near=mix(1098,starDocks[0],move)+shift
      const far=mix(1280,starDocks[1],move)+shift
      if(!g.delivered){
        line(near+70,y,far-70,y,ink,17)
        line(near+70,y,far-70,y,gold,8)
        tray(far,y,.79,false,true)
      }
      tray(near,y,.79,false,true)
    }
  }
}

function deliveries(b){
  for(const e of events){
    if(e.type!=='serve')continue
    const age=b-e.b, paired=e.fork||e.pair
    // Keep the first tray docked until its partner lands, then dispatch both.
    const fast=e.fast
    const depart=(e.fork?1:0)+(fast?.54:paired?1.16:.68)
    const exit=smooth((age-depart)/(fast?.46:.72))
    if(exit>=1)continue
    const target=e.fork?starDocks[1]:e.pair?starDocks[0]:e.early?909:940
    const carry=e.fork?handoff(age):null
    const u=carry?carry.drop:clamp(age/.55)
    const travel=1-(1-u)**2
    const stamp=Math.sin(Math.PI*clamp((u-.82)/.18))
    const offset=exit*550
    const lanes=e.fever?rows(true):[486+56*deckLift(b)]
    for(const [j,y] of lanes.entries()){
      const fromX=carry?carry.x:X
      const fromY=carry?carry.y:e.fever?348+j*116:464
      const x=mix(fromX,target,travel)+offset
      const py=mix(fromY,y-44,carry?u:u*u)-Math.sin(Math.PI*u)*(carry?0:54)
      tray(target+offset,y+stamp*5,.79,false,paired)
      if(!carry || !j || u>0){
        pie(x,py,mix(carry?parkedSize:.95,.79,u),carry?0:(1-u)*-.15,b*(carry?2:3),true,1+.16*stamp,!!carry && u<.8)
        if(carry && !j && age<1.18)steam(x,py,b,1-smooth((age-.94)/.24))
      }
      if(paired && u>.76)burst(target+offset,y+11,21,5,gold,ink,3,.52,-Math.PI/2)
      if(stamp>0)for(const side of [-1,1])line(x+side*91,py,x+side*(91+26*stamp),py-stamp*16,ink,5)
    }
  }
}

function doughBall(x,y,pulse,b,forced){
  group(x,y,0,1+pulse*.15,1-pulse*.15,()=>{
    path('M-46 11C-61 -13 -31 -39 -7 -35C19 -42 53 -14 47 7C42 32 -37 32 -46 11Z',paper,ink,5)
    path('M-44 9Q-10 26 46 3Q32 39 -37 19Z',dots(ink,5,1.1),null)
    path('M-27 -12Q-20 -22 -8 -20',null,gold,5)
  })
  for(let i=0;i<7;i++)oval(x+(i%2?-1:1)*(51+i*5),y+14-Math.sin(i+b*5)*9,3+i*.5,4,paper,ink,1.8)
  if(forced){
    group(x,y-47-7*pulse,0,1,1,()=>{
      const arrow='M-13 42V-2H-39L0 -44L39 -2H13V42Z'
      path(arrow,null,ink,14)
      path(arrow,blue,paper,7)
      line(-5,-13,0,-19,paper,4)
    })
  }else{
    group(x,y-73-10*pulse,0,1,1,()=>{
      path('M-19 0L0 -19L19 0',null,paper,15)
      path('M-19 0L0 -19L19 0',null,blue,8)
    })
  }
}

// A full-width, die-cut spread leaves the order strip and pads on paper.
function dropSpread(pulse){
  const half=portrait?710:Math.max(710,innerWidth/(2*scale))
  group(700,432,0,half/700,1,()=>{
    const panel='M-710 -211L-242 -190L-187 -212L224 -192L710 -225V225L218 206L136 228L-310 207L-710 232Z'
    group(0,12,0,1,1,()=>path(panel,ink,null))
    path(panel,blue,ink,7)
    path('M-710 -201L-250 -181L-710 -83Z M710 -215L240 -185L710 -143Z M-710 222L-242 197L-710 125Z M710 215L293 199L710 14Z',dots(ink,6,1.6),null)
    for(const side of [-1,1])group(0,0,0,side,1,()=>{
      path('M710 -165L305 -76L710 -114Z M710 123L367 66L710 171Z',red,ink,5)
      path('M710 -81L430 -55L710 -62Z M710 80L476 44L710 59Z',gold,null)
    })
  })
  group(701,412,-.065,1.94,.93,()=>{
    burst(0,0,230+5*pulse,16,red,ink,4,.7,.08)
    burst(0,0,209+4*pulse,16,gold,ink,3,.7,.08)
    burst(0,0,179+3*pulse,16,ink,null,0,.7,.08)
    burst(0,0,165,16,dots(blue,5,1.55),null,0,.7,.08)
  })
  glint(347,287,25,paper,.12)
  glint(970,234,18,gold)
}
function stage(g,b,tier,pulse,drop){
  const hot=!!g.feverEnd, speed=g.scale.speedMult
  const o=g.order, dist=g.due-b
  const miss=events.findLast(e=>e.type==='miss')
  const hurt=miss && b-miss.b<1.15
  const sec=g.sdk.getCurrentSection()
  const [first,rush]=analysis.drops
  const time=sdk.songTime
  const opened=smooth((time-first.preBuildStart)/(first.t-first.preBuildStart))
  const pair=o?.pair && g.route===o.stars
  const lastPair=events.findLast(e=>e.type==='serve' && e.pair)
  const payoff=lastPair?1-smooth((b-lastPair.b-(lastPair.fast?.54:1.15))/.64):0
  const glow=pair?Math.max(payoff,smooth((b-o.start+.55)/.55)):payoff
  const preview=pair && !g.parked && b>=o.start-.55
  if(drop){
    dropSpread(pulse)
  }else if(opened){
    group(1147,357,-.12,opened,opened,()=>{
      path('M-264 59L-196 14L-276 -19L-181 -28L-218 -105L-124 -75L-98 -153L-35 -93L22 -146L39 -87L142 -120L115 -67L249 -72L174 -19L248 3L178 23L241 101L61 55L38 85Z',dots(blue,5,1.55),null)
    })
    if(glow>0){
      group(756,384,-.055,1.96,.82,()=>{
        c.globalAlpha=glow
        burst(0,0,242+5*pulse,19,dots(red,4,1.65),null,0,.68)
        burst(0,0,209+4*pulse,17,gold,null,0,.68,.11)
        burst(0,0,180+3*pulse,17,blue,null,0,.66,.11)
        burst(0,0,159,17,dots(ink,4,1.3),null,0,.69,.11)
      })
      glint(387,316,26,red,.15)
      glint(958,249,21,gold)
    }
  }else if(!o?.fuse){
    music(1123,339,.2+.1*pulse,1.45,blue);glint(1018,283,36,red,.19)
    glint(1223,417,27,ink)
  }
  if(!drop && (hot || time>=rush.t) && !glow){
    group(606,448,-.1,1.34,.86,()=>{
      burst(0,0,262+7*pulse,18,hot?gold:dots(red,5,1.45),null,0,.69)
    })
  }
  oval(683,650,528,38,dots(ink,5,1.15))
  // The DJ keeps the quarter-note pulse throughout the shift.
  group(158,457,0,.49,.49,()=>{
    if(drop)oval(-4,-18,276,276,paper,ink,9)
    oval(-4,-18,276,276,dots(blue,6,1.7))
    vinyl(0,228,290,89,b*tau/4)
    dancer(-5,-12,1,b*tau-Math.PI/2,hurt)
    music(-158,-302,.16+.14*pulse,1.4,red)
    glint(94,-280,38,drop?paper:ink)
  })
  if((hot || tier>=3) && !glow){
    for(let i=0;i<7;i++){
      const k=.9+.25*Math.sin(tau*b+i*2)+pulse*.14
      flame(381+i*73,hot?345:433,k*(hot?2.28:1.45))
    }
  }
  if(tier===4)group(1248,337,0,.64,.57,()=>grinder(0,0,pulse,4-g.stats.teeth))
  oven(b,hot)
  rows(hot).forEach((y,j)=>rollers(b,y,j?red:gold))
  const delivered=events.findLast(e=>e.type==='serve')
  const slide=delivered && !delivered.fork?clamp(1-(b-delivered.b)*2.5):0
  const swipe=slide>0?Math.sin(slide*Math.PI):0
  const peelX=X+swipe*99-(delivered?.dodge?Math.sin(Math.PI*clamp((b-delivered.b)*1.48))*106:0)
  group(peelX,510,-.04-.16*swipe,1,1,()=>{
    box(-303,-14,270,31,12,gold,ink,5)
    oval(-278,1,7,7,paper,ink,3)
    path('M-127 -37Q-168 0 -124 41L108 44Q165 12 129 -35Z',paper,ink,6)
    path('M-128 30L117 33M-135 20L-98 20',null,ink,3)
  })
  if(hot){
    const lift=deckLift(b)
    group(peelX,510-123*lift,-.04-.1*swipe,1,.83*lift,()=>{
      box(-274,-16,230,30,11,red,ink,6)
      path('M-127 -37Q-168 0 -124 41L108 44Q165 12 129 -35Z',paper,ink,6)
      path('M-118 26L110 28',null,ink,3)
    })
  }
  if(opened)tonearm(g,b,opened,preview)
  route(g,b,hot)
  const cracked=crackedApproach(g,b)
  if(o && g.move==='T' && dist<1.6 && !(cracked && g.pie)){
    doughBall(g.pie?handleX:X,460-34*Math.abs(Math.sin(dist*Math.PI)),pulse,b,false)
  }
  if(cracked)doughBall(handleX,460-24*Math.abs(Math.sin(b*Math.PI)),pulse,b,true)
  if(g.pie){
    const p=g.pie, air=p.top===null
    const rise=clamp((b-contactBeat(p.toss))*speed)
    const fall=air?0:clamp((b-contactBeat(p.top))*speed)
    const height=air?1-(1-rise)**2:1-Math.sin(fall*Math.PI/2)
    const y=464-191*height
    const doughX=g.parked?(air?mix(handleX,552,smooth(rise*1.65)):mix(X,552,height)):X
    if(o.olive && b<o.start+o.rest+.7 && b>=o.start+o.rest-1.3){
      for(let i=0;i<5;i++)box(doughX-76+i*11,396-i*17,152-i*22,16,4,i%2?paper:red,ink,3)
    }
    const squash=air?1:1+.19*Math.sin(clamp(fall*2)*Math.PI)
    if(hot && !air){
      const split=smooth(fall*1.8)*deckLift(b)
      pie(doughX,y-116*split,.93,0,b*4,true,squash)
    }
    const size=g.parked?1.09:.97
    pie(doughX,y,size+.09*height,.09*Math.sin(b*4)*height,b*4,!air,squash,drop && g.parked)
    if(o.olive && air){
      const until=o.start+o.rest-b
      if(until<=1 && until>-.7)olive(doughX-until*295*speed,249,1,b*3)
    }
    if(air && dist<1.1 && g.move==='S'){
      // Keep the topping streams clear of the arm, bomb and tray faces.
      for(let i=0;i<4;i++){
        const approach=clamp(dist*speed)
        const dx=(i%2?1:-1)*(38+approach*(i<2?153:224))
        const py=mix(y-17,239,approach)+19*Math.sin(Math.PI*dist+i)
        group(doughX+dx,py,b*3+i,1,1,()=>{
          c.globalAlpha=smooth((1.1-dist)*4)
          if(i<2)oval(0,0,21,19,red,ink,4)
          else path('M-28 -8L-5 -3L2 -12L29 -8L29 6L7 3L0 14L-27 6Z',gold,ink,3)
        })
      }
    }
    if(!air && !hot && fall>.6)steam(doughX,y,b)
  }
  if(o?.fuse && b>=o.start-.4)burningFuse(o,b)
  if(delivered?.dodge && b-delivered.b<.72){
    const t=clamp((b-delivered.b)/.72)
    group(758+128*t,465-135*Math.sin(Math.PI*t)+128*t*t,t*4,1-t,1-t,()=>cinder(0,0,1))
  }
  if(glow>0)pairBadges(pair && b>=o.start-.55?g.delivered:2,glow)
  deliveries(b)
  // In a run of consecutive doubles, the outgoing tray passes behind
  // this one. The crack and lift stay readable for the entire two beats.
  if(cracked){
    const x=906+20*clamp((o.start+2-b)/2)**speed
    for(const y of rows(hot))crackedTray(x,y,.78)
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
    if(u>=1 || e.type!=='S' && e.type!=='T')continue
    const y=e.type==='S'?274:457
    for(let i=0;i<9;i++){
      const a=i*2.4, r=(39+u*119)*(i%3===0?1.2:.76)
      const x=(e.park?handleX:X)+Math.cos(a)*r, yy=y+Math.sin(a)*r*.74+u*u*55
      if(i%4===0)glint(x,yy,17*(1-u),ink,u)
      else oval(x,yy,7*(1-u),5*(1-u),[red,gold,blue][i%3],ink,2,a)
    }
  }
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

function drawKitchen(g,b,portrait,events){
  const phase=g.sdk.getIntensityPhase()
  const pulse=(1-clamp((b-Math.floor(b))*1.65))**2
  // Print heat tabs at the viewport edges, independent of stage letterboxing.
  const drop=dropBeats.some(start=>b>=start && b<start+8)
  const heat=drop || !!g.feverEnd
  document.body.classList.toggle('chili-heat',heat)
  if(heat && !drop && !g.parked && !crackedApproach(g,b)){
    const edge=innerWidth/(2*scale)
    for(const side of [-1,1])group(width/2+side*edge,height/2,0,-side,1,()=>{
      const inset=portrait?16:Math.min(30,19+(edge-700)*.25)
      for(let i=-4;i<=4;i++){
        const y=i*(portrait?93:69)
        if(Math.abs(i)===4)chili(36,y,1.18,true)
        else group(inset,y,Math.PI/2,1,1,()=>flame(0,0,.93+.13*pulse))
      }
    })
  }
  const hit=events.at(-1)
  const age=hit?b-hit.b:1
  const recoil=reduced.matches?0:Math.sin(Math.PI*clamp(age/.32))
  const shake=hit?.type==='miss'?Math.sin(age*27)*recoil*7:0
  const kick=hit?.type==='S'?4*recoil:hit?.type==='T'?-3*recoil:0
  group(portrait?-1:0,portrait?416:0,0,portrait?.53:1,portrait?.63:1,()=>{
    group(shake,kick,0,1,1,()=>stage(g,b,phase.tier,pulse,drop))
  })
  tickets(g,b,portrait)
  meters(g,b,portrait,phase)
}

let previous=0
function frame(now){
  const dt=Math.min(.1,(now-previous)/1000)
  previous=now
  if(prepared && sdk.state==='playing'){
    sdk.tick(dt)
    game.step(sdk.songTime)
    if(sdk.health<=0||sdk.state==='finished')finish()
  }
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.translate(canvas.width/2,canvas.height/2)
  ctx.scale(dpr*scale,dpr*scale)
  ctx.translate(-width/2,-height/2)
  if(!live){
    const beat=now/1000*analysis.meta.bpm/60
    if(!sdk.noText)logo(portrait?370:389,portrait?247:302,portrait?.77:.975)
    sleeve(portrait?370:1026,portrait?642:417,portrait?.71:.97,beat*Math.PI)
    if(!portrait){
      glint(71,196,30,red,-.15);glint(54,241,15,ink)
      glint(690,137,31,blue,.15);glint(660,105,13,ink)
    }
  }else{
    const b=beatAt(analysis.beats,sdk.songTime)
    events=events.filter(e=>b-e.b<(e.type==='fever'?8.5:3.5))
    hud(b)
    drawKitchen(game,b,portrait,events)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
await sdk.init()
prepared=true
$('ba-start-btn').disabled=false
const api=window.__BA_GAME__,getState=api.getState
api.setAutoPlay=auto
// SDK resume emits 'start' too. An explicit start at a new offset, unlike
// resume, also needs to reposition the SDK's beat and drop cursors.
api.start=async(t=0)=>{
  await sdk.start()
  if(t>0)sdk.seek(t)
}
api.getState=()=>({...getState(),difficulty:sdk.difficulty,riskMultiplier:sdk.riskMultiplier,
  peakMultiplier:sdk.peakMultiplier,phase:sdk.getIntensityPhase().tier,heat:game.heat,
  feverEnd:game.feverEnd,nextAction:game.move,nextBeat:game.due,...game.stats})
