import { BeatSDK } from '../../../harness/core/sdk/BeatSDK.js'
import { Press } from './press.js'
import { K, P, B, R, Y, poster, playfield, proof, paper } from './art.js'

const $=id=>document.getElementById(id)
const [manifest,analysis,blueprint]=await Promise.all(
  ['manifest','analysis','design/blueprint'].map(async name=>{
    const r=await fetch('../'+name+'.json')
    if(!r.ok)throw new Error('Cannot load '+name)
    return r.json()
  })
)
const sdk=new BeatSDK({audioUrl:'../audio.mp3',analysis,manifest})
document.title=blueprint.title
const world=$('world'),ctx=world.getContext('2d'),keys=[...document.querySelectorAll('.key')]
const tiers=[...document.querySelectorAll('[data-diff]')]
const press=new Press(sdk,effect)
let view,impacts,particles,damageAt,flipAt,ended=false,muted=false
let mode='',held=new Map(),lastTime=performance.now(),frozenUntil=0,frozenPos=0
const money=n=>Math.round(n).toLocaleString('en-US')
const setText=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
const updateAuto=()=>$('auto').setAttribute('aria-pressed',String(sdk.autoPlay))

function resetEffects(){
  impacts=Array.from({length:3},()=>({t:-5}))
  particles=[]
  damageAt=flipAt=-5
  frozenUntil=0
  held.clear()
}
function clearHands(){
  press.release()
  held.clear()
}
function reset(t){
  press.reset(t)
  resetEffects()
  ended=false
  dismiss()
}
function choose(diff){
  sdk.setDifficulty(diff)
  for(const btn of tiers)btn.setAttribute('aria-pressed',String(btn.dataset.diff===sdk.difficulty))
  const best=sdk.getBestRecord()
  setText('best',best?money(best.score):'—')
}
function layout(){
  const width=innerWidth,height=innerHeight,dpr=Math.min(devicePixelRatio||1,2.5)
  const mobile=width/height<.9
  const w=mobile?640:1360,h=mobile?1160:800
  const top=mobile?Math.max(46,height*.07):0,bottom=mobile&&sdk.state==='ready'?Math.max(55,height*.068):0
  const s=Math.min(width/w,(height-top-bottom)/h)
  const x=(width-w*s)/2,y=top+(height-top-bottom-h*s)/2
  view={w,h,x,y,s,dpr,mobile}
  document.body.classList.toggle('portrait',mobile)
  Object.assign($('frame').style,{width:w+'px',height:h+'px',transform:'translate('+x+'px,'+y+'px) scale('+s+')'})
  world.width=Math.round(width*dpr);world.height=Math.round(height*dpr)
  world.style.width=width+'px';world.style.height=height+'px'
  ctx.lineJoin=ctx.lineCap='round'
  keys.forEach((el,i)=>el.style.left=(mobile?10+i*210:140+i*395)+'px')
  const grain=$('grain')
  grain.width=width;grain.height=height
  const g=grain.getContext('2d'),tile=document.createElement('canvas')
  paper(tile)
  g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(0,0,width,height)
}
function showCover(visible){
  $('cover').hidden=!visible
  document.querySelector('footer').hidden=!visible
  $('desk').hidden=visible
  $('pause').hidden=$('restart').hidden=visible
  layout()
}
function effect(kind,t,n){
  const fx=sdk.fx
  const after=(ms,fn)=>setTimeout(()=>{if(sdk.state==='playing'&&Math.abs(sdk.songTime-t)<.3)fn()},ms)
  const chip=(hz,vol=.06)=>fx.playChip(hz,.08,'triangle',vol)
  if(kind==='fold'){fx.playWhoosh(.08,.12);return}
  if(kind==='fever'){
    flipAt=t;fx.playWhoosh(.12,.22)
    ;[294,349,440].forEach((f,i)=>after(i*55,()=>chip(f)))
    return
  }
  const i=n.tool
  impacts[i]={kind,t}
  if(kind==='dry'){fx.playDrum(130,.035);return}
  if(kind==='miss'){damageAt=t;fx.playDamage(.10)}
  else if(i===0){fx.playWhoosh(.08,.09);chip(440,.04);after(42,()=>chip(294,.04))}
  else if(i===1){fx.playDrum(73,.17);after(35,()=>fx.playSlash(.025))}
  else{chip(kind==='hit'?349:440,.07);fx.playWhoosh(.07,.11)}
  frozenUntil=t+.034;frozenPos=press.position(t)
  const rand=Math.random
  for(let j=0;j<19;j++){
    particles.push({i,time:t,x:i===2?88:0,y:-29,dx:rand()*510-255,dy:-rand()*410-55,
      life:.25+rand()*.35,size:3+rand()*7,star:j%6===0,
      color:kind==='miss'?R:[R,B,Y,P][(i+j)%4]})
  }
}
function dialog(kind){
  mode=kind
  $('overlay').hidden=false
  $('guide').hidden=kind!=='guide'
  $('results').hidden=kind!=='results'
  $('close').hidden=sdk.state==='ready'
  if(kind!=='results')setText('headline',kind==='guide'?'How to play':'Press paused')
  setText('continue',kind==='results'?'PLAY AGAIN':sdk.state==='ready'?'GOT IT':'RESUME')
  $('continue').focus({preventScroll:true})
}
function dismiss(){
  mode=''
  $('overlay').hidden=true
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()
}
function title(){
  if(sdk.state==='playing')sdk.pause()
  sdk.state='ready';sdk.songTime=0
  reset(0);choose(sdk.difficulty);showCover(true)
}
function finish(){
  if(ended)return
  ended=true
  const survived=sdk.health>0
  if(sdk.state==='playing')sdk.pause()
  sdk.state=survived?'finished':'failed'
  const grade=sdk.computeGrade(sdk.getAccuracy(),survived)
  const assisted=press.assisted||sdk.autoPlay
  const record=assisted?{best:sdk.getBestRecord()}:sdk.saveRunRecord({
    grade,echoCatches:press.echoes,fevers:press.feverCount,ghosts:press.ghosts
  })
  $('results').classList.toggle('eject',survived)
  setText('headline',(survived?'Final proof':'Press jam')+' · '+grade)
  proof($('proof').getContext('2d'),press)
  const stats=[['SCORE',money(sdk.score)],[record.isNewBest?'NEW BEST':'PERSONAL BEST',record.best?money(record.best.score):'—'],
    ['MAX COMBO',sdk.maxCombo],['PEAK MULTIPLIER','×'+sdk.peakMultiplier],
    ['ECHO CATCHES',press.echoes],['ACCURACY',sdk.getAccuracy()+'%']]
  $('summary').innerHTML=stats.map(([name,value])=>'<div>'+name+'<b>'+value+'</b></div>').join('')
  setText('highlight',sdk.difficulty.toUpperCase()+' · '+press.ghosts+' ghosts · '+press.feverCount+' Fever runs'+(assisted?' · Unranked':''))
  dialog('results')
}
function togglePause(){
  if(mode==='guide'){proceed();return}
  if(sdk.state==='playing')sdk.pause()
  else if(sdk.state==='paused')sdk.resume()
}
function proceed(){
  dismiss()
  if(ended)sdk.restart()
  else if(sdk.state==='paused')sdk.resume()
}
function auto(on){
  clearHands()
  sdk.autoPlay=on
  if(on&&sdk.state!=='ready')press.assisted=true
  updateAuto()
}
function mute(){
  muted=!muted
  if(sdk.analyser){
    if(muted)sdk.analyser.disconnect()
    else sdk.analyser.connect(sdk.audioCtx.destination)
    sdk.fx.attach(muted?null:sdk.audioCtx)
  }
  $('sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound')
  $('waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-12q8 8 0 16')
}
function clock(){
  if(sdk.audioCtx?.state==='running'&&!sdk.useSyntheticClock)return sdk.audioCtx.currentTime-sdk.startCtxTime
  return performance.now()/1000-sdk.fallbackStart
}
function down(id,i){
  if(sdk.state!=='playing'||sdk.autoPlay||held.has(id)||[...held.values()].includes(i))return
  const t=clock()
  press.update(t)
  if(!sdk.health){finish();return}
  held.set(id,i)
  if(i===3)press.queue(t)
  else press.strike(i,t,true)
}
function release(id){
  if(held.get(id)===2&&!sdk.autoPlay){
    if(sdk.state==='playing')press.update(clock())
    press.release()
  }
  held.delete(id)
}
const mapping={KeyA:0,ArrowLeft:0,Space:1,ArrowDown:1,KeyD:2,ArrowRight:2,KeyE:3,ShiftLeft:3,ShiftRight:3}
function keyboard(event){
  const k=event.code
  if(event.altKey||event.metaKey||event.ctrlKey)return
  if(k in mapping||['Escape','KeyR','KeyP'].includes(k))event.preventDefault()
  if(event.repeat||sdk.state==='loading')return
  if(k==='KeyR'){sdk.restart();return}
  if(k==='Escape'||k==='KeyP'){togglePause();return}
  if(mode){if(k==='Space')proceed();return}
  if(sdk.state==='ready'){
    if(k==='Space')sdk.start()
    if(k==='ArrowLeft'||k==='ArrowRight'){
      const i=tiers.findIndex(el=>el.dataset.diff===sdk.difficulty)
      choose(tiers[(i+(k==='ArrowLeft'?2:1))%3].dataset.diff)
    }
  }else if(k in mapping)down(k,mapping[k])
}
function input(e){
  if(sdk.state!=='playing'||e.button!==0)return
  const {s,x,y,mobile,w}=view
  const px=(e.clientX-x)/s,py=(e.clientY-y)/s
  const target=keys.indexOf(e.currentTarget)
  const i=target>=0?target:e.currentTarget===$('fever')||py>(mobile?936:688)?3:
    Math.min(2,Math.max(0,Math.floor(px/(w/3))))
  if(py<(mobile?220:165))return
  e.preventDefault()
  e.currentTarget.setPointerCapture(e.pointerId)
  down(e.pointerId,i)
}
function hud(t,phase,section){
  setText('score',String(sdk.score).padStart(7,'0'))
  setText('chain',sdk.combo+' COMBO  /  ×'+sdk.riskMultiplier)
  setText('section','0'+phase+'   ·   '+section.label)
  const label=press.fever?'FEVER ×8':press.queued!==Infinity?'QUEUED':press.ready?'FIRE ×8':'FEVER'
  if($('fever').dataset.state!==label){
    $('fever').dataset.state=label
    $('fever').innerHTML=(press.fever?'':'<kbd>E</kbd>')+label
  }
  const next=press.notes.find(n=>!n.skip&&!n.hit)
  let tip=''
  if(t<1.69)tip='Scratch as the red tab reaches the mark'
  else if(t<analysis.sections[1].start-1)tip='Scratch when the needle lands'
  else if(t<10)tip='Stamp the raised label to pump air'
  else if(t<12)tip='Toot when the ghost opens wide'
  else if(next?.pair&&next.t-t<1.1)tip=press.air||press.echo?'Hold the horn for an echo':'No air · Tap the horn twice'
  else if(press.ready)tip='Spend your strip on the next downbeat'
  else if(phase===4)tip='Break all four staples with a horn and echo'
  setText('tip',tip)
}
function draw(now){
  const dt=Math.min(.1,(now-lastTime)/1000)
  lastTime=now
  const {x,y,s,dpr,mobile}=view
  if(sdk.state==='playing'){
    sdk.tick(dt)
    press.update(sdk.songTime)
    if(!sdk.health||sdk.songTime>=analysis.beats.at(-1).t||sdk.state==='finished')finish()
  }
  const cover=sdk.state==='ready'||sdk.state==='loading'
  const reverse=!cover&&press.fever
  document.body.classList.toggle('reverse',reverse)
  ctx.setTransform(1,0,0,1,0,0)
  ctx.fillStyle=reverse?K:P;ctx.fillRect(0,0,world.width,world.height)
  ctx.setTransform(dpr*s,0,0,dpr*s,dpr*x,dpr*y)
  ctx.save()
  if(cover){
    ctx.translate(mobile?34:635,mobile?348:94)
    const size=mobile?.824:.936
    ctx.scale(size,size)
    poster(ctx,now/1000)
  }else{
    const t=sdk.songTime,phase=sdk.getIntensityPhase().tier,section=sdk.getCurrentSection()
    const pos=press.position(t),pulse=Math.max(0,1-(pos-Math.floor(pos))*3)
    const damage=Math.max(0,1-(t-damageAt)/.32)
    particles=particles.filter(q=>t-q.time<q.life)
    if(damage)ctx.translate(damage*8*Math.sin(t*95),damage*5*Math.cos(t*87))
    playfield(ctx,{press,t,pos:t<frozenUntil?frozenPos:pos,pulse,phase,section,drops:analysis.drops,mobile,
      impacts,particles,flip:Math.max(0,1-(t-flipAt)/.23),damage})
    hud(t,phase,section)
  }
  ctx.restore()
  requestAnimationFrame(draw)
}

resetEffects()
layout()
choose(sdk.difficulty)
updateAuto()
requestAnimationFrame(draw)
window.addEventListener('resize',layout)
await sdk.init()
sdk.on('start',t=>{
  if(t===0||ended||!$('cover').hidden)reset(t)
  dismiss()
  if(!$('cover').hidden)showCover(false)
}).on('pause',()=>{
  clearHands()
  if(!ended)dialog('pause')
})
  .on('seek',t=>{
    reset(t)
    press.assisted=true
    sdk.score=sdk.hits=sdk.misses=sdk.combo=sdk.maxCombo=0
    sdk.health=100;sdk.peakMultiplier=1
    if(sdk.state==='paused')dialog('pause')
    else if(sdk.state==='finished'||sdk.state==='failed'){
      sdk.state='paused'
      dialog('pause')
    }
  })
  .on('drop',()=>{sdk.fx.playWhoosh(.055,.16)})
const api=window.__BA_GAME__
api.setAutoPlay=v=>auto(Boolean(v))
const state=api.getState
api.getState=()=>({...state(),difficulty:sdk.difficulty,phase:sdk.getIntensityPhase().tier,
  ink:press.ink,air:press.air,echoCatches:press.echoes,fever:press.fever,strip:press.strip,
  riskMultiplier:sdk.riskMultiplier,peakMultiplier:sdk.peakMultiplier,staples:[...press.staples]})
$('ba-start-btn').disabled=false
$('ba-start-btn').onclick=()=>sdk.start()
$('auto').onclick=()=>auto(!sdk.autoPlay)
$('pause').onclick=togglePause
$('restart').onclick=()=>sdk.restart()
$('sound').onclick=mute
$('help').onclick=()=>{
  if(sdk.state==='playing')sdk.pause()
  dialog('guide')
}
$('continue').onclick=proceed
$('close').onclick=title
tiers.forEach(b=>b.onclick=()=>choose(b.dataset.diff))
for(const target of [world,...keys,$('fever')]){
  target.addEventListener('pointerdown',input)
  target.addEventListener('click',e=>{
    if(e.detail===0&&target!==world){
      const i=target===$('fever')?3:keys.indexOf(target)
      down('assist',i);release('assist')
    }
  })
}
window.addEventListener('keydown',keyboard)
window.addEventListener('keyup',e=>release(e.code))
for(const type of ['pointercancel','pointerup','lostpointercapture'])
  window.addEventListener(type,e=>release(e.pointerId))
window.addEventListener('blur',clearHands)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&sdk.state==='playing'&&!sdk.autoPlay)sdk.pause()
})
