// Spot plates shared by the sleeve and the live kitchen.
export const ink='#18181F', paper='#F5EFE2', blue='#1E4DD8', red='#FF4858', gold='#F5B427', shade='#E5DBC6'
export const tau=Math.PI*2
export let c
const paths = new Map(), screens = new Map()
export function use(ctx){ c=ctx; c.lineCap='round'; c.lineJoin='round' }
export function group(x,y,angle,sx,sy,draw){
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(sx,sy); draw(); c.restore()
}
export function dots(color,step=6,r=1.45){
  const key=[color,step,r].join()
  if(!screens.has(key)){
    const tile=document.createElement('canvas')
    tile.width=tile.height=step*4
    const pen=tile.getContext('2d')
    pen.fillStyle=color
    for(let i=0;i<2;i++){
      pen.beginPath(); pen.arc(step*(1+2*i),step*(1+2*i),r*2,0,tau); pen.fill()
    }
    const p=c.createPattern(tile,'repeat')
    p.setTransform(new DOMMatrix().scale(.5))
    screens.set(key,p)
  }
  return screens.get(key)
}
function paint(p,fill,stroke,width){
  if(fill){ c.fillStyle=fill; c.fill(p,'evenodd') }
  if(stroke && width){ c.lineWidth=width; c.strokeStyle=stroke; c.stroke(p) }
}
export function path(d,f=null,s=ink,w=5){
  if(!paths.has(d)) paths.set(d,new Path2D(d))
  paint(paths.get(d),f,s,w)
}
export function oval(x,y,rx,ry,f,s=null,w=4,angle=0){
  const p=new Path2D(); p.ellipse(x,y,rx,ry,angle,0,tau); paint(p,f,s,w)
}
export function box(x,y,w,h,r,f,s=null,l=4){
  const p=new Path2D(); p.roundRect(x,y,w,h,r); paint(p,f,s,l)
}
export function line(x,y,u,v,s=ink,w=4){
  c.strokeStyle=s; c.lineWidth=w; c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.stroke()
}
export function burst(x,y,r,n,f,s=null,w=3,ratio=.53,a=0){
  const p=new Path2D()
  for(let i=0;i<2*n;i++){
    const t=i*Math.PI/n+a, len=i%2?r*ratio:r
    p.lineTo(x+Math.cos(t)*len,y+Math.sin(t)*len)
  }
  p.closePath(); paint(p,f,s,w)
}
export function glint(x,y,r,col=ink,angle=0){
  group(x,y,angle,r/30,r/30,()=>path('M0 -35Q4 -4 26 0Q4 4 0 35Q-4 4 -26 0Q-4 -4 0 -35',col,null))
}
export function music(x,y,a,k,col=ink){
  group(x,y,a,k,k,()=>{
    path('M-19 16V-24L24 -34V7H18V-18L-13 -11V16Z',col,null)
    oval(-25,17,13,9,col,null,0,-.4); oval(12,9,13,9,col,null,0,-.4)
  })
}
export function vinyl(x,y,r,h,t,label=red){
  group(x,y,0,r/300,h/104,()=>{
    oval(1,12,301,104,ink,ink,5)
    oval(0,3,300,104,paper,ink,5)
    oval(0,-2,300,104,ink)
    for(let i=0;i<17;i++){
      const z=288-i*10.5
      oval(0,-2,z,z*.342,null,i%4?'#50505a':'#85828a',i%4?1.1:2)
    }
    group(0,-2,0,1,.342,()=>{
      for(const a of [.18,Math.PI+.18]){
        group(0,0,a+Math.sin(t)*.11,1,1,()=>{
          path('M102 -8L283 -66L292 -18L108 4Z M117 10L292 1L291 12Z','#ffffff60',null)
        })
      }
      group(0,0,t,1,1,()=>{
        oval(0,0,108,108,label,paper,4)
        oval(0,0,90,90,null,ink,3)
        oval(0,0,41,41,gold,ink,4)
        oval(0,0,13,13,paper,ink,4)
        for(let i=0;i<8;i++)burst(67*Math.cos(i*tau/8),67*Math.sin(i*tau/8),11,5,ink,null,0,.45,i)
      })
    })
  })
}
function sneaker(){
  path('M-37 -29Q-34 -44 -12 -47L13 -46Q34 -47 36 -30L43 -10Q65 -19 82 -5Q102 9 98 29Q94 46 59 49L-29 48Q-53 47 -48 24Z',ink,ink,6)
  path('M-42 17L-36 -32Q-30 -41 -13 -42L18 -40Q28 -39 31 -27L39 -5Q73 -18 88 4L95 23L-15 34Z',blue,ink,5)
  path('M-41 -27Q-25 -13 6 -22L3 -40Q-29 -50 -37 -38Z M39 21Q52 -2 69 -6Q94 -4 95 21Z',paper,ink,4)
  path('M-46 13C-21 19 11 24 42 18Q82 11 96 21L97 31Q87 46 46 44L-42 39Q-50 35 -46 13Z',paper,ink,5)
  path('M-44 24Q-4 34 49 30Q80 24 95 28 M-20 29V37M-10 30V38M0 31V39M10 31V39',null,ink,2.5)
  for(let j=0;j<3;j++){
    line(9+j*8,-24+j*11,29+j*6,-31+j*10,ink,10)
    line(9+j*8,-24+j*11,29+j*6,-31+j*10,paper,5)
  }
  burst(-18,-1,14,5,paper,null,0,.45,-1.4)
}
function cuff(){
  path('M-31 18Q-42 11 -34 -2Q-24 -14 9 -14Q38 -12 37 6Q36 19 24 19Q-3 9 -31 18Z',paper,ink,6)
  path('M-28 6Q-5 -2 22 4',null,ink,3)
}
function point(){
  path('M-29 7C-50 -7 -63 -44 -45 -58Q-38 -65 -26 -58C-25 -73 -9 -76 1 -66L5 -125C6 -150 32 -151 33 -127L32 -61Q53 -61 53 -35Q54 -6 25 6Z',paper,ink,7)
  path('M-26 -56Q-14 -35 1 -46Q9 -52 1 -66 M-47 -47Q-25 -15 -16 -38 M32 -61Q-7 -53 -2 -31Q1 -20 23 -32Q11 -24 15 -11',null,ink,4.5)
  path('M-43 -27Q-28 -9 -4 -8L20 3L-22 3Z',dots(ink,4,1.15),null); cuff()
}
function fist(){
  path('M-26 10Q-57 -4 -53 -38Q-51 -58 -34 -58Q-32 -73 -13 -71Q-4 -82 10 -76Q22 -87 34 -73Q56 -47 48 -31Q55 -3 24 11Z',paper,ink,7)
  path('M-34 -58Q-14 -46 -16 -25M-13 -71L-2 -53M10 -76L22 -58M45 -35Q34 -59 -4 -50Q-23 -45 -12 -28Q-6 -22 11 -28Q-1 -21 4 -10',null,ink,4.5)
  path('M-43 -33Q-38 -16 -8 -6L18 3L-25 5Q-45 -8 -43 -33',dots(ink,4,1),null); cuff()
}
function pepper(x,y,r){
  oval(x+2,y+2,r,r*.94,red,ink,4)
  oval(x+r*.28,y+r*.27,r*.62,r*.54,dots(ink,4,.9))
  oval(x-r*.4,y-r*.39,r*.18,r*.1,paper,null,0,-.55)
  oval(x+r*.22,y-r*.48,r*.1,r*.1,ink)
}
export function dancer(x,y,k,t,ouch=false){
  const b=Math.sin(t),lift=Math.cos(t)
  group(x,y,0,k,k,()=>{
    // Rubber-hose limbs, high kick and a planted heel.
    path('M-28 73C-134 213 -112 87 -199 140 M5 84Q116 136 82 236',null,ink,31)
    group(-193,147-.5*b,-.32+.09*lift,-1.06,1.06,sneaker)
    group(83,235,-.05-.035*b,1.1,1.1,sneaker)
    group(0,5*b,.04*b,1+.014*b,1-.022*b,()=>{
      path('M-93 -27Q-181 64 -237 -44 M97 -36Q214 -10 238 -121',null,ink,27)
      group(-237,-43,-.42-.08*b,.94,.94,fist)
      group(239,-125,.43+.06*lift,1,1,point)
      group(-3,0,-.125,1,1,()=>{
        // Crust, stretched cheese, and overprinted salami.
        path('M-161 -158Q-9 -203 167 -155L-12 134Q-30 169 -55 131Z',ink,ink,10)
        path('M-163 -155Q7 -207 164 -154L118 -73L112 -33C112 -7 88 -10 89 -31L87 -24L-23 131Q-39 157 -55 124L-88 44Q-93 34 -94 54C-95 77 -119 77 -119 52L-118 -20Z',gold,ink,7)
        path('M-153 -138L-107 -20L-98 0L-75 44L-104 -44L-131 -146Z M-44 97L-32 126L79 -28L67 -37Z',dots(red,5,1.75),null)
        path('M-126 -125Q-106 -107 -82 -120Q-66 -133 -51 -121C-27 -101 -13 -137 19 -120Q59 -103 79 -119Q97 -132 128 -117L147 -159L-137 -166Z',red,ink,4)
        pepper(-90,-92,24); pepper(82,-103,24); pepper(-35,74,24); pepper(55,-8,20)
        path('M-149 -124C-186 -113 -197 -157 -170 -177Q-145 -199 -109 -195C-77 -214 -31 -202 -14 -205Q30 -216 62 -199C90 -202 154 -195 176 -167C198 -138 174 -111 150 -119C129 -125 118 -136 96 -134C58 -134 65 -154 18 -143C-15 -132 -24 -156 -66 -139C-94 -129 -104 -150 -149 -124Z',gold,ink,8)
        path('M-176 -150Q-166 -127 -127 -148Q-90 -164 -51 -153Q-21 -172 10 -156Q67 -171 92 -148Q150 -149 178 -132L163 -119Q107 -140 89 -134Q52 -148 20 -142Q-9 -142 -42 -146Q-80 -134 -107 -142Q-170 -110 -176 -150',dots(ink,5,1.25),null)
        path('M-159 -161Q-140 -183 -110 -179M-87 -183Q-71 -191 -55 -185M45 -182Q55 -181 62 -176M109 -172Q138 -171 153 -155',null,paper,7)
        path('M-122 -158L-113 -161M-26 -169L-17 -171M72 -157L78 -156 M-75 13L-72 20M3 52L9 42M-108 38L-109 49M-46 111L-42 117',null,ink,3.8)
        // Swept shades and a wide singing mouth.
        path('M-145 -94Q-86 -100 -21 -87Q56 -105 138 -95L137 -76L121 -70C104 16 1 10 -9 -60Q-18 -66 -27 -60C-44 13 -125 -3 -132 -69L-145 -75Z',ink,ink,5)
        path('M-118 -80L-97 -80L-116 -51Z M-86 -80L-77 -79L-107 -36L-112 -41Z M12 -76L39 -80L19 -47Z M51 -80L61 -80L28 -32L24 -37Z',paper,null)
        glint(106,-92,22,paper)
        path('M-30 -27Q-18 -43 -6 -28Q-1 -20 -14 -18',gold,ink,4)
        if(ouch) oval(-23,15,17,22,ink)
        else{
          path('M-67 -6Q-24 15 22 -15Q-5 82 -67 -6Z',ink,ink,6)
          path('M-44 19Q-26 9 -12 24Q-26 37 -44 19Z',red,null)
          path('M-58 -1Q-20 11 11 -7Q-9 15 -48 8Z',paper,null)
          path('M-72 -2Q-72 -11 -62 -12M16 -20Q23 -22 29 -13',null,ink,4)
        }
      })
    })
  })
}

// Hand-cut display type. The same outlines print the keyline and offset plates.
const glyphs={
 D:[99,'M2 2Q26 -1 48 0C85 1 100 19 99 51Q99 104 42 100L1 99Z M40 26L40 74Q61 76 61 50Q61 25 40 26Z'],
 I:[42,'M2 0L42 0L40 100H0Z'],
 S:[94,'M91 33L54 36Q54 20 43 22Q34 23 37 30C41 40 96 34 94 68C93 94 69 103 43 102Q-1 100 0 67L37 64Q36 80 49 80Q59 78 56 71C52 62 0 66 2 32C3 9 24 -3 51 -2Q91 -1 91 33Z'],
 C:[99,'M98 43L59 44Q61 24 50 24Q39 23 39 51Q38 77 50 77Q60 77 60 57L99 59Q97 103 48 102Q-2 101 0 48Q1 -3 52 -2Q100 0 98 43Z'],
 O:[103,'M52 -2Q103 -2 103 50Q103 103 50 102Q-2 102 0 49Q0 -2 52 -2Z M52 24Q39 23 40 51Q39 76 50 76Q63 78 63 50Q64 24 52 24Z'],
 P:[90,'M1 0H49Q93 -2 90 36Q91 72 38 70V100H0Z M38 23V48Q54 49 54 35Q54 22 38 23Z'],
 Z:[86,'M2 0H86L85 24L47 71L85 69V100H0V74L36 28L1 30Z'],
 E:[80,'M1 0H80L79 28L38 27V38H72L71 62H37V73L80 72L79 100H0Z'],
 R:[94,'M1 0H50Q93 0 91 33Q91 55 72 60L95 100H53L38 67V100H0Z M38 23V46Q55 47 54 34Q55 22 38 23Z'],
 A:[100,'M23 0H80L101 100H61L59 85H39L37 100H-1Z M49 24L42 63H56Z']
}
function titleLine(word,y,width,h,color){
  let left=0
  const run=[...word].map((letter,i)=>{
    const [w,d]=glyphs[letter], x=left
    left+=w+4
    return {d,x,w,a:[-.035,.02,-.018,.025,-.023,.018,-.03,.032][i]}
  })
  group(-width/2,y,0,width/(left-4),h/100,()=>{
    c.transform(1,0,-.055,1,3,0)
    for(const [dx,dy,f,s,w] of [[-6,10,ink,ink,8],[-3,6,ink,ink,8],[0,0,paper,ink,6],[0,0,color,paper,2]]){
      for(const g of run)group(g.x+g.w/2+dx,50+dy,g.a,1,1,()=>{
        c.translate(-g.w/2,-50); path(g.d,f,s,w)
      })
    }
  })
}
export function logo(x,y,k){
  group(x,y,-.095,k,k,()=>{
    titleLine('DISCO',-164,538,153,blue)
    titleLine('PIZZERIA',4,638,122,red)
    group(0,180,.035,1,1,()=>{
      path('M-153 -24L-217 -19L-199 6L-213 34L-133 28L-134 13H144L143 28L213 33L199 6L217 -19L154 -24Z',gold,ink,5)
      box(-165,-30,330,60,3,ink)
      box(-163,-33,328,56,3,gold,ink,4)
      for(const i of [-1,1])burst(135*i,-5,14,5,ink,null,0,.45,-Math.PI/2)
      c.fillStyle=ink; c.textAlign='center'; c.font='1000 30px Impact, "Arial Black", sans-serif'
      c.letterSpacing='2px'; c.fillText('CRUST ON 45',0,6,222)
    })
  })
}
export function sleeve(x,y,k,t){
  group(x,y,0,k,k,()=>{
    oval(13,298,301,78,dots(ink,5,1.18))
    group(2,0,0,1,.96,()=>{
      oval(0,0,257,257,dots(red,5,1.8))
      burst(-3,-7,296,17,gold,null,0,.69,.04)
      burst(-3,-7,294,17,dots(red,6,1.4),null,0,.7,.04)
    })
    vinyl(0,235,325,102,t*.25)
    path('M-292 149Q-341 168 -350 201M-321 184L-329 192M267 334Q312 319 340 289M289 340L310 331',null,ink,5)
    dancer(-7,-17,1,t)
    music(-242,-194,.24+.09*Math.sin(t),1.03,blue)
    music(279,65,-.21+.05*Math.sin(t),.9,red)
    glint(-311,-142,16,ink,.12); glint(89,-282,27,red,.14)
    glint(-157,-253,13,ink); glint(322,-49,22,blue)
    glint(-295,66,33,red,-.18); glint(199,133,27,ink,.2)
    glint(232,109,12,ink)
    path('M237 -272L222 -302M267 -284L268 -326M298 -274L314 -302',null,ink,7)
  })
}
