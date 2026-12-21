import {stamp,box,disc,glow,line,jewel,star,gold,ivory,teal,red,amber,ink,round,sin,cos,tau} from './art.js';

const colors={
  '#':'#0c0a18',w:'#fff5cb',i:'#cbd6e4',b:'#8693b1',s:'#464564',d:'#24213a',
  T:'#a8fff1',t:teal,c:'#168b90',v:'#10505e',g:gold,a:'#c47029',r:red,
  f:'#ff8871',m:'#922444',p:'#633155',l:'#c17ce4',u:'#8b4fa0',y:'#ffb34a',
};
const knight=[
'.....######.......',
'....#TTtttc##.....',
'....##t###ttc#....',
'.....#c#..#ccv##..',
'...##aga##.###vc#.',
'..#wiigibb#...##..',
'.#wiibgibbs#......',
'.#iibbgbbss#......',
'.#b#######s#......',
'.#s#T#T#dbs#......',
'..#d###dss#.......',
'..#bgtTttc##......',
'.#is#ctc#ib#......',
'.#sdbggbs#s#......',
'..#bbdsbs#vc#.....',
'..#is##bs####.....',
'.####..####.......'];
const guard=[
'....######......',
'...#wiiiwb#.....',
'..#wwwwiiib#....',
'..#wwwwwiib#....',
'..###wi###b#....',
'..#r#ii#r#b#....',
'..#ib##iib#.....',
'...#w#i#b#......',
'.###mmrrmm##....',
'#bs#iibib#is#...',
'.##di#bi#d##....',
'..#bbgabb#......',
'...#ib#ib#......',
'..#wi##wi#......',
'..###.###.......'];
const ghost=[
'..#.......#.....',
'.#l#.....#l#....',
'.#ul#####lu#....',
'..#ullwllu#.....',
'..#lllguss#.....',
'..#u##g###......',
'..#s#r#r#u#.....',
'...#s###u#......',
'.##ullgulu##....',
'#lu#ugag#uul#...',
'.##uulluu###....',
'..#ul#u#uu#.....',
'..#u##u##lu#....',
'.#u#.#l#.##u#...',
'..#...#....#....'];
const slime=[
'....######....',
'..##fffrrr##..',
'.#fwwfrrrrrm#.',
'.#ffrrrrrrrm#.',
'#fr##rr##rrrm#',
'#rr#wrm#wrrrm#',
'#rmrrrrrrrrmm#',
'.#mmmmrmmmm#..',
'..#########...'];
const beetle=[
'....#....#.....',
'...#g#..#g#....',
'..##a####a##...',
'..#br####rb#...',
'.##saaaaaas##..',
'#agaggwwggaga#.',
'.#amrraarrma#..',
'##amrfagfrma##.',
'ga#mmragrmm#ag.',
'..#pmraarmp#...',
'.#a#pmmmmp#a#..',
'.g..######..g..'];
const sword=[
'.........wg',
'........wga',
'.......wga.',
'......wga..',
'.g...wga...',
'.ag.wga....',
'..agwa.....',
'...ggg.....',
'..a..ag....',
'.a....a....',
'g..........'];
const crown=[
'..g...g...g..',
'..ag.gwg.ga..',
'..agggrggga..',
'...aggggga...',
'..##wwwwi##..',
'.#dwwwwwwid#.',
'.#dw##i##id#.',
'.#di#rbr#bd#.',
'.#dsib#ibsd#.',
'..#dsbibsd#..',
'...#srrrs#...',
'..#pmgagmp#..',
'.#pmggaggmp#.',
'#pdgsdddsgdp#'];
export const life=[
'.rrr.rrr.',
'rwfrrfffr',
'rfrrrrrrr',
'rrrrrrrrm',
'.rrrrrrm.',
'..rrrrm..',
'...rrm...',
'....m....'];
export function heart(x,y,full=true) {
  stamp(life,full?colors:{r:'#5a3749',w:'#996273',f:'#75455a',m:'#392336'},x-4,y-4);
}
export function coin(x,y,t){
  const w=round(1+2*Math.abs(cos(t*6)));
  disc(x,y,w+1,'#522531',4);disc(x,y,w,amber,3);
  if(w>1)box(x-1,y-2,2,5,'#b96223');
  box(x-w+1,y-2,1,4,ivory); box(x-1,y-3,2,1,ivory);
}
export function relic(kind,x,y,t){
  const v=y+round(1.5*sin(t*5+x));
  glow(x,v,12,'#ffb11c',.42);
  jewel(x,v,8,'#562934');jewel(x,v,7,ink);
  if(kind==='crown')stamp(crown.slice(0,4),colors,x-6,v-2);
  else stamp(sword,colors,x-5,v-5);
  if(sin(t*6)>.36)star(x+4,v-5,ivory,1);
}
export function shield(x,y,face){
  const dx=face%9,dy=Math.trunc(face/9);
  for(let j=0;j<4;j++){
    const r=7-j, u=x+dx*(7+j),v=y+dy*(7+j);
    line(u-dy*r,v-dx*r,u+dy*r,v+dx*r,[ink,'#b26728',gold,ink][j],2);
  }
  jewel(x+dx*9,y+dy*9,2,amber);jewel(x+dx*9,y+dy*9,1,ivory);
}
const gilt={...colors,w:'#fff6ab',i:'#f7c551',b:'#c07829',s:'#864525'};
export function actor(kind,x,y,t,{left=false,flash=false,wind=false,squash=false,d=0,reach=0}={}){
  const hero=kind==='knight',slimy=kind==='slime';
  const rows=hero?knight:slimy?slime:kind==='beetle'?beetle:kind==='phantom'?ghost:guard;
  const dy=round(y-rows.length+1);
  const shift=hero?(left?-6:-11):-7;
  if (slimy && squash) {
    for(let j=0;j<7;j++)stamp([rows[[0,1,3,4,5,7,8][j]]],colors,x-7,dy+j+2,left,flash);
    return;
  }
  if(hero){
    const dir=left?1:-1;
    for(let j=0;j<5;j++) {
      const u=x+dir*(6+j),v=y-5+round(sin(t*8+j*.74));
      box(u,v,1,5-j%2,'#0d3143');box(u,v,1,3,j<3?teal:'#228d92');
    }
  }
  stamp(rows,kind==='gold'?gilt:colors,x+shift,dy,hero?!left:left,flash);
  if(kind==='beetle'){
    const v=dy-2+round(sin(t*11));
    line(x,dy+2,x+2,v,'#ebb555');
    star(x+2,v,'#ff6232',2);box(x+2,v,1,1,ivory);
    return;
  }
  if(slimy)return;
  const side=left?-1:1;
  const dx=d===9||d===-9?0:d||side,dySword=d===9?1:d===-9?-1:0;
  const u=x+(reach?dx*5:side*6),v=y-4;
  const bx=reach?u+dx*reach:u+side*(wind?1:4),by=reach?v+dySword*reach:v-(wind?14:8);
  if (hero) {
    line(x+side*3,y-5,u,v,'#171527',2);
    line(x+side*3,y-5,u,v,'#8299b5');
  }
  const blade=hero?ivory:kind==='phantom'?'#d99cff':wind?'#ff5d56':'#afafca';
  line(u-1,v-1,bx-1,by-1,'#100d1d',3);
  line(u,v,bx,by,blade);
  line(u+1,v,bx+1,by,hero?'#a4e9e6':'#804462');
  box(u-1,v-1,4,1,gold);box(u,v,2,2,'#996134');
  if(wind)star(bx,by,'#ff8f75',1);
}

export function lich(x,y,t,state,phase,flash){
  const open=state.broken===12 && phase===3;

  const side=state.broken%4;
  glow(x,y,21,open?'#ff2539':'#f89a12',.3);
  disc(x,y,11,'#160f1d');
  for(let j=0;j<48;j++){
    const a=j*tau/48, dx=-sin(a),dy=cos(a);
    if((state.broken<12 && Math.abs((j-12*side+72)%48-24)<5)||open)continue;
    box(x+dx*10-1,y+dy*10-1,2,2,'#ad5c24');
    box(x+dx*10,y+dy*10,1,1,gold);
  }
  for(let j=0;j<12;j++){
    const tooth=(j-side*3+12)%12;
    const gap=state.broken<12 ? (tooth===0 ? .3 : tooth===11 ? -.3 : 0) : 0;
    const a=(j+.5+gap)*tau/12,dx=-sin(a),dy=cos(a);
    const lit=tooth<12-state.broken;
    const u=x+dx*12,v=y+dy*12;
    if(!open) {
      box(u-1,v-1,3,3,lit?'#e39536':'#492738');
      box(u-1,v-1,2,2,lit?'#fff0a0':'#764337');
    }
  }
  const lift=round(sin(t*5));
  if(open){
    glow(x,y,16,'#ff1833',.6);heart(x,y+lift);
    for(let j=0;j<4;j++)jewel(x+sin(j*tau/4)*9,y+cos(j*tau/4)*9,1,ivory);
  } else {
    stamp(crown,colors,x-6,y-8+lift,false,flash);
  }
}
