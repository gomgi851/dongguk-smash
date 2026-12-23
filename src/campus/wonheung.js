import {group,local,box,quad,tri,cyl,tube,orb,tone,rand,pick,P,glow,max,min,hypot,clamp,smooth,abs,cos,sin,PI} from './mesh.js'
import {grade,inside,car} from './land.js'
import {lettering} from './hangul.js'
import {parts} from './massing.js'
import {buildings} from './footprints.js'

// 원흥관's east front on the service road from 팔정도, from the Kakao roadview and a photo
// from the road: a paved forecourt level with the road, where cars park; a glazed lobby the
// width of the front under a long grey canopy; white stacked blocks above it, the lower one
// with a green glass rail round its roof; a stair tower in tan panels with a dark glazed
// strip, rising above the rest; and at the north end a café under a red awning, its tables
// out on the paving behind a timber fence and a bank of boulders by the road.
// 원흥관's base and storey height as campusBlock sets them; its third storey meets the road.
const floor=3.63,y0=-4.07,level=y0+2*floor
const court=[[-100.8,-36.8],[-91.5,-37.0],[-91.1,-22.0],[-85.3,-22.0],[-85.2,-50.6],[-89.8,-60.4],
  [-99.6,-63.2],[-108.8,-61.3],[-108.5,-59.2],[-100.9,-56.4],[-103.3,-49.3],[-104.2,-47.0],[-98.9,-45.0]]
// The paving rises a metre from the lobby to the road's edge, and another along 원흥관 2's
// east face, where cars park against the wall.
const courtY=(x,z)=>level+(x+98)/13+clamp((z+37)/13)
const mix=(a,b,t)=>a+(b-a)*t
function edgeDistance(x,z,pts){
  let d=1e9
  for(let i=0;i<pts.length;i++){
    const [a,b]=pts[i],[c,e]=pts[(i+1)%pts.length],dx=c-a,dz=e-b
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
    d=min(d,hypot(a+dx*t-x,b+dz*t-z))
  }
  return d
}
// The bank the old ground made below the road is filled to the paving; to the north the
// terrace ends at a retaining wall above the lower ground.
export function wonheungGround(x,z,h){
  if(x<-112||x>-80||z<-68||z>-17)return h
  const y=courtY(x,z)-.02
  if(inside(x,z,court))return y
  if(z<-59.5)return h
  const d=edgeDistance(x,z,court)
  return d<2.5?mix(y,h,smooth(0,2.5,d)):h
}
// A run of boxes along the line a→b, in the frame where local −z faces out.
function along([x,z],[a,b],fn){
  const L=hypot(a-x,b-z)
  local((x+a)/2,0,(z+b)/2,Math.atan2(b-z,a-x),()=>fn(L))
}
const wonheung=()=>{
  const [,,pts]=buildings.find(b=>b[0]==='원흥관')
  return parts('원흥관',6,pts).map(p=>{
    const cx=p.pts.reduce((s,q)=>s+q[0],0)/p.pts.length,cz=p.pts.reduce((s,q)=>s+q[1],0)/p.pts.length
    return {...p,cx,cz,top:y0+p.n*floor}
  })
}
// Whether the edge p→q of block b is shared with a wing as tall or taller.
function shared(b,blocks,p,q){
  const mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2,L=hypot(q[0]-p[0],q[1]-p[1])||1,nx=(q[1]-p[1])/L,nz=-(q[0]-p[0])/L
  return [1,-1].some(s=>{
    const x=mx+nx*s*.6,z=mz+nz*s*.6
    return !inside(x,z,b.pts)&&blocks.some(o=>o!==b&&o.n>=b.n&&inside(x,z,o.pts))
  })
}
// Steel pipe rails round a roof, posts every metre and a half.
function pipeRail(pts,y,col=0xc9cdcf,skip=()=>false){
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length]
    if(skip(p,q))continue
    along(p,q,L=>{
      const n=max(1,Math.round(L/1.5))
      for(let k=0;k<=n;k++)box(-L/2+k*L/n,y,.25,.05,1.1,.05,col)
      box(0,y+1.06,.25,L,.05,.06,col)
      box(0,y+.55,.25,L,.035,.04,col)
    })
  }
}
function glassRail(pts,y,skip=()=>false){
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length]
    if(skip(p,q))continue
    along(p,q,L=>{
      const n=max(1,Math.round(L/1.4)),w=L/n
      for(let k=0;k<n;k++)box(-L/2+(k+.5)*w,y+.06,.25,w-.05,1,.03,0x92cdb9)
      for(let k=0;k<=n;k++)box(-L/2+k*w,y,.25,.05,1.12,.05,0x8b9597)
      box(0,y+1.08,.25,L,.05,.08,0x8b9597)
    })
  }
}
export function wonheungFront(exclude){
  group('원흥관 앞마당')
  exclude(court,.6,true)
  // Grey-beige concrete pavers in half-metre cells that follow the paving's two slopes.
  const X=court.map(p=>p[0]),Z=court.map(p=>p[1]),c=.5
  for(let x=Math.floor(min(...X)/c)*c;x<max(...X);x+=c)for(let z=Math.floor(min(...Z)/c)*c;z<max(...Z);z+=c){
    const q=[[x,z],[x+c,z],[x+c,z+c],[x,z+c]]
    if(!q.every(p=>inside(...p,court)))continue
    const v=([u,w])=>P(u,courtY(u,w)+.03,w),k=(Math.round(x/1.5)+Math.round(z/1.5))&1
    quad(v(q[0]),v(q[3]),v(q[2]),v(q[1]),tone(k?0xc8c1b3:0xbfb8aa,rand(.97,1.03)),'ground')
  }
  // Cars parked nose in along the road side.
  for(const z of [-25.4,-28,-33.2,-39.2,-41.8,-47])if(z!==-41.8||rand()<.5)car(-88.4,z,PI+rand(-.04,.04))

  const blocks=wonheung()
  const lobbyFront=[[-97.0,-55.0],[-97.2,-36.8]]
  // The lobby: one glazed storey across the front, its floor at the paving.
  const ly=courtY(-97.1,-46)+.04
  box(-99.4,ly-.6,-45.9,4.2,4.2,18.2,0xe9e8e3)
  along(...lobbyFront,L=>{
    // Viewed from the road, left to right runs south to north, here from +L/2 to −L/2.
    box(L/2-2.1,ly,-.02,4.2,3.05,.12,0x8d969b)
    for(let u=L/2-.3;u>L/2-4.1;u-=.82)box(u,ly+.9,-.1,.62,rand(.7,1.1),.02,pick([0xd9483b,0x3f7fc1,0xe8c23d,0x6ab06a,0xf3efe6]))
    for(let u=L/2-4.4;u>-3;u-=1.2){
      box(u-.6,ly,-.06,1.16,2.95,.03,0x34444c,'windows')
      box(u,ly,-.1,.07,3.05,.08,0x2d3236)
    }
    box(-.6,ly+2.4,-.1,2*(L/2-4.4)+.4,.07,.08,0x2d3236)
    box(-3-(L/2-3)/2,ly,-.02,L/2-3,3.05,.12,0xf0eee8)
    box(-5.6,ly+1.1,-.1,1.4,1.2,.03,0x3b4a52,'windows')
    box(-7.6,ly,-.1,1.1,2.3,.03,0x4f5559)
    // A long flat canopy with a grey fascia, and the term's banner hung along it.
    box(0,ly+3.05,1.2,L+1,.22,4.6,0xeeece6)
    box(0,ly+2.98,-1.12,L+1,.62,.12,0x7f8f9a)
    box(0,ly+3.6,-1.1,L+1,.06,.16,0x6c7b85)
    box(2,ly+3.02,-1.2,9,.46,.02,0xf4f0e4)
    box(2,ly+3.12,-1.215,8.6,.18,.01,0x3d6db3)
    for(let u=-L/2+1.5;u<L/2;u+=4.5){box(u,ly+2.96,-.9,.3,.06,.3,0xfff3d1,'lamp');glow(u,ly+2.8,-1.1,2.2,0xffd9a0)}
  })
  // "원흥관" in grey letters high on 원흥관 2's north end.
  const two=blocks.find(b=>b.cz>-37.5&&b.cx>-119)
  along([-100.8,-36.8],[-91.5,-37],()=>lettering('원흥관',1.6,two.top-2.4,-.68,1.25,0x596066,'solid',.09))
  pipeRail(two.pts,two.top+.64,0xc9cdcf,(p,q)=>shared(two,blocks,p,q))
  // The lower block's roof is a terrace inside a green glass rail, with its stair house.
  const low=blocks.find(b=>b.n===5&&b.cx>-108)
  glassRail(low.pts,low.top+.64,(p,q)=>shared(low,blocks,p,q))
  box(-105.6,low.top,-51.2,3.2,2.7,3.6,0xeceae4)
  box(-105.6,low.top+2.7,-51.2,3.5,.14,3.9,0xd9d7cf)
  box(-104,low.top,-51.2,.03,2.2,1.6,0x3c4b52,'windows')
  for(const b of blocks.filter(b=>b.n===4&&b.cx>-119))pipeRail(b.pts,b.top+.64,0x7c5a3d,(p,q)=>shared(b,blocks,p,q))
  // The stair tower at the north-east corner, clad in tan panels, a dark glazed strip up its
  // east face and a radio mast on top.
  const tx=-102.74,tz=-58.36,ta=Math.atan2(-2.8,-7.6),tb=min(grade(tx,tz),courtY(tx,tz))-.6,tt=21.2
  local(tx,0,tz,ta,()=>{
    box(0,tb,0,4.6,tt-tb,4.4,0xbca88a)
    box(0,tt,0,4.75,.35,4.55,0xa99678)
    for(let y=tb+1.2;y<tt;y+=1.2)box(0,y,0,4.63,.03,4.43,0xa08d71)
    for(const u of [-1.15,0,1.15])box(u,tb,0,.03,tt-tb,4.43,0xa08d71)
    box(-2.31,ly+.4,0,.03,tt-ly-1.6,1.5,0x27343b,'windows')
    for(let y=ly+floor-.4;y<tt-1;y+=floor)box(-2.33,y,0,.03,.08,1.5,0x6f6a62)
    box(.8,ly,2.21,1.3,2.3,.03,0x3a4247)
    tube([0,tt+.35,0],[0,tt+4.6,0],.05,0x8c9396,5)
    for(const h of [2.4,3.4])tube([-.7,tt+h,0],[.7,tt+h,0],.025,0x8c9396,4)
    box(1.6,tt+.35,1.5,.6,.5,.6,0x9aa0a2)
  })
  // The café's kiosk against the north wall, under a red awning, with tables on the paving.
  const cx=-97.6,cz=-61.6,cy=courtY(cx,cz)
  local(cx,cy,cz,Math.atan2(2.8,9.8)+PI,()=>{
    box(0,0,0,5.2,2.7,2.2,0xf1eee6)
    box(0,.95,-1.11,3.6,1.3,.03,0x3f5058,'windows')
    box(0,2.7,0,5.4,.14,2.4,0x7a5c40)
    quad(P(-2.9,2.6,-1.1),P(2.9,2.6,-1.1),P(2.9,2.15,-3),P(-2.9,2.15,-3),0xb3262e)
    box(0,1.9,-3,5.8,.25,.03,0xa1222a)
    for(const s of [-1,1])tube([s*2.8,0,-2.95],[s*2.8,2.15,-2.95],.03,0x5b5f61,5)
  })
  for(const [x,z] of [[-92.2,-55.6],[-95.4,-57.4],[-91.4,-58.6],[-98.6,-58.4]]){
    const y=courtY(x,z)
    cyl(x,y,z,.05,.72,0xe7e6e1,6)
    cyl(x,y+.72,z,.42,.03,0xf2f1ec,12)
    for(let k=0;k<3;k++){
      const a=k*2.1+rand(-.3,.3),u=x+cos(a)*.72,v=z+sin(a)*.72
      box(u,y,v,.42,.45,.42,0xf0efea)
      box(u+cos(a)*.19,y+.45,v+sin(a)*.19,.06,.42,.06,0xf0efea)
    }
  }
  // Timber fence along the terrace's north wall, and the wall below it.
  const north=[[-89.8,-60.4],[-99.6,-63.2],[-108.8,-61.3]]
  for(let i=1;i<north.length;i++)along(north[i-1],north[i],L=>{
    const n=Math.ceil(L)
    for(let k=0;k<n;k++){
      const u=-L/2+(k+.5)*L/n,[gx,,gz]=P(u,0,.2),[ox,,oz]=P(u,0,-1.2)
      const top=courtY(gx,gz)+.12,foot=min(grade(ox,oz),top)-.6
      box(u,foot,.1,L/n+.01,top-foot,.5,0xbdb4a4)
      box(u,top,.05,L/n+.01,.06,.9,0xcfc7b8)
    }
    for(let u=-L/2;u<=L/2;u+=1.6){const [gx,,gz]=P(u,0,0);box(u,courtY(gx,gz)+.18,.2,.09,1.15,.09,0x6e4f35)}
    for(const h of [.45,.85,1.18]){const [ga,,za]=P(-L/2,0,0),[gb,,zb]=P(L/2,0,0),ya=courtY(ga,za)+.18+h,yb=courtY(gb,zb)+.18+h;quad(P(-L/2,ya,.16),P(L/2,yb,.16),P(L/2,yb+.09,.16),P(-L/2,ya+.09,.16),0x7a5a3c)}
  })
  // Boulders and clipped shrubs between the paving and the road's bend.
  for(let i=0;i<14;i++){
    const t=rand(),x=mix(-85.6,-90.2,t)+rand(-.5,.5),z=mix(-51.2,-60.1,t)+rand(-.4,.4),y=courtY(x,z)
    orb(x,y-.15,z,rand(.5,.9),rand(.45,.8),rand(.5,.85),tone(0x8f897d,rand(.8,1.15)),6)
    if(rand()<.5)orb(x+rand(-.6,.6),y,z+rand(-.6,.6),.55,.5,.55,tone(0x4a6a3a,rand(.85,1.15)),7)
  }
  for(const [x,z] of [[-93.8,-52.2],[-95.6,-53.2]]){
    const y=courtY(x,z)
    box(x,y,z,1.8,.42,.5,0x8a6a4c)
    for(const s of [-1,1])box(x+s*.75,y,z,.12,.4,.46,0x4c5356)
  }
  // A street lamp at the forecourt's south corner.
  const lx=-90.0,lz=-38.2,lyy=courtY(lx,lz)
  cyl(lx,lyy,lz,.08,4.6,0x4f585a,6)
  box(lx,lyy+4.6,lz,.36,.16,.36,0x3e4648)
  box(lx,lyy+4.45,lz,.28,.15,.28,0xfff0cc,'lamp')
  glow(lx,lyy+4.4,lz,3.2,0xffcf8a)
}
