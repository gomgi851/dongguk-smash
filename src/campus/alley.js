import {group,local,box,quad,slab,cyl,tube,tone,rand,P,glow,max,min,hypot,clamp,smooth,abs,cos,sin,PI} from './mesh.js'
import {grade,inside} from './land.js'

// The lane between 신공학관, 중앙도서관 and 원흥관, from the Kakao skyview and roadview and
// the school's photos. 신공학관's ninth-floor entrance opens east onto a stone plaza. Its
// northern half is a deck over the top of the 108 stairs and the lane to the 학군단, with
// a short bridge into 원흥관 2. From the plaza a paved walk runs east along the library's
// north side to 팔정도, nearly level, broken by three short flights. A waterfall garden and
// a long stair face the end of the service road below.
export const plazaLevel=-10.6+5*4.14
const mix=(a,b,t)=>a+(b-a)*t
const Y=plazaLevel
// The solid terrace, south of the lane, and the deck over the lane.
const terrace=[[-110.3,17.4],[-86.4,17],[-84.4,23.2],[-88.3,27.5],[-104,29.7],[-110.4,30.3]]
const deck=[[-110.3,13.2],[-89.8,6.8],[-86.4,17],[-110.3,17.4]]
// Walk centreline points and their levels; flights of nine 16 cm risers sit between the
// pairs of points 2 m 72 apart.
const rise=(15-.5-Y)/27
const walk=[[-37,23.2,15],[-57.5,22.6,14.5],[-60.22,22.5,14.5-9*rise],[-70,22.2,14.5-9*rise],
  [-72.72,22.1,14.5-18*rise],[-78,21.9,14.5-18*rise],[-80.72,21.8,Y],[-85.4,21.6,Y]]
const flightAt=new Set([2,4,6])
// The stair from the road up to the walk, rising east along a retaining wall.
const stairFoot=[-79.5,16.6,6.45],stairHead=[-63.9,16.6,walk[2][2]]
// The library's north wall, and the walk's centre line beside it. Between the three
// flights the walk is paved right across to that wall, as the roadview shows, so the
// steps run the full width instead of a ramp of perimeter paving beside them.
const libFace=x=>28.3+(x+88)*2.8/40.9
const walkZ=x=>mix(22.6,21.6,clamp((-57.5-x)/28))
const toWall=x=>x<-57.4&&x>-80.8?libFace(x)-walkZ(x)+.6:2.2
// The ground under each flight is kept below its treads, so the bank beside a stair
// cannot reach across it between the points of the terrain mesh.
const beds=[...flightAt].map(i=>{
  const [x0,z0,y0]=walk[i-1],[x1,z1,y1]=walk[i]
  return [x0,z0,y0,x1,z1,y1,3.6,toWall((x0+x1)/2)+1,.4]
}).concat([[stairFoot[0],stairFoot[1],stairFoot[2],stairHead[0],stairHead[1],stairHead[2],2.6,1.4,.65]])
function underFlight(x,z){
  let low=Infinity
  for(const [x0,z0,y0,x1,z1,y1,north,south,drop] of beds){
    const dx=x1-x0,dz=z1-z0,L2=dx*dx+dz*dz,t=((x-x0)*dx+(z-z0)*dz)/L2
    if(t<-.06||t>1.06)continue
    const o=z-(z0+dz*t)
    if(o<-north||o>south)continue
    low=min(low,y0+(y1-y0)*clamp(t)-drop)
  }
  return low
}
export const alleyCorridors=[
  [walk.map(p=>[p[0],p[1]]),walk.map(p=>p[2])],
  [[[stairFoot[0],stairFoot[1]],[stairHead[0],stairHead[1]]],[stairFoot[2],stairHead[2]]],
  [[[-111,6.2],[-90.5,6.2]],[4.7,6.3]],
]
function edgeDistance(x,z,pts){
  let d=1e9
  for(let i=0;i<pts.length;i++){
    const [a,b]=pts[i],[c,e]=pts[(i+1)%pts.length],dx=c-a,dz=e-b
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
    d=min(d,hypot(a+dx*t-x,b+dz*t-z))
  }
  return d
}
// The terrace holds the plaza level, and the planted bank south of it falls away between
// the two buildings instead of the deep cut the old ground made there.
export function alleyGround(x,z,h){
  if(inside(x,z,terrace))return Y-.3
  const d=edgeDistance(x,z,terrace)
  if(d<1.2&&!inside(x,z,deck))h=mix(Y,h,d/1.2)
  if(x>-107.4&&x<-88&&z>29&&z<66)h=mix(Y-.35-(z-29)*.08,h,smooth(32,62,z))
  // The library's north side is paved flat to the walk, its lowest storey showing above it.
  if(x<-46&&x>-88.6){
    const wz=mix(22.6,21.6,clamp((-57.5-x)/28)),u=z-wz
    if(u>2&&u<11)h=mix(walkY(x),h,smooth(8.6,11,u))
  }
  return min(h,underFlight(x,z))
}
function walkY(x){
  for(let i=1;i<walk.length;i++){
    const [a,,ya]=walk[i-1],[b,,yb]=walk[i]
    if(x<=a&&x>=b)return mix(ya,yb,(a-x)/(a-b))
  }
  return x>walk[0][0]?walk[0][2]:Y
}
const stone=0xcfc6b6,granite=0xb9b0a1,concrete=0xbdb7ac,glassRail=0xa8cfc9,steel=0x6c7476
// Toughened glass panels between slim posts, with a steel top rail.
function balustrade(pts,y,skip){
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[a,b]=pts[i],L=hypot(a-x,b-z)
    local(x,y,z,Math.atan2(b-z,a-x),()=>{
      const n=max(1,Math.round(L/1.5)),w=L/n
      for(let k=0;k<n;k++){
        const u=(k+.5)*w
        if(skip&&skip(x+(a-x)*u/L,z+(b-z)*u/L))continue
        box(u,.06,0,w-.06,.98,.028,glassRail)
        box(u,1.04,0,w,.05,.07,steel)
        box(k*w,0,0,.06,1.08,.06,steel)
      }
      box(L,0,0,.06,1.08,.06,steel)
      box(L/2,-.12,0,L,.12,.26,granite)
    })
  }
}
// A flight of n risers from (x0,z0) at y0 to (x1,z1), w wide and centred off its line by
// off, built solid down to the ground, with granite cheeks on the sides given that rise
// to the bank beside them.
function flight(x0,z0,y0,x1,z1,y1,w,cheeks=[-1,1],off=0){
  const L=hypot(x1-x0,z1-z0),n=Math.round(abs(y1-y0)/.165),r=(y1-y0)/n,t=L/n
  const ang=Math.atan2(z1-z0,x1-x0)
  local(x0,0,z0,ang,()=>{
    for(let i=0;i<n;i++){
      const y=y0+r*(i+(r>0?1:0)),u=t*(i+.5)
      const [gx,gz]=[x0+(x1-x0)*u/L,z0+(z1-z0)*u/L]
      const foot=min(grade(gx,gz),y)-.8
      box(u,foot,off,t+.004,y-foot,w,i%2?0xd3cbbd:0xcbc2b2)
      box(u-t*.42*Math.sign(r),y,off,.05,.012,w-.04,0x9c9283)
      for(const s of cheeks){
        const o=off+s*(w/2+.15),bank=grade(gx-sin(ang)*o,gz+cos(ang)*o)
        box(u,foot,o,t+.01,max(y+.32,bank+.1)-foot,.3,granite)
      }
    }
  })
}
export function alley(exclude){
  group('신공학관 광장과 도서관 길')
  exclude(terrace,.8,true)
  exclude(deck,.8,true)
  // Terrace and deck, paved in large granite slabs.
  let low=1e9
  for(const [x,z] of terrace)low=min(low,grade(x+.5,z+.5)-1)
  slab(terrace,low,Y-low,concrete,0xcbc4b6)
  slab(deck,Y-.62,.62,concrete,0xcbc4b6)
  for(const pts of [terrace,deck]){
    const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1])
    for(let x=Math.ceil(min(...xs)/1.5)*1.5;x<max(...xs);x+=1.5){
      let z0=null
      for(let z=min(...zs);z<=max(...zs)+.25;z+=.25){
        const inn=inside(x,z,pts)&&inside(x,z+.25,pts)
        if(inn&&z0===null)z0=z
        if(!inn&&z0!==null){box(x,Y+.002,(z0+z)/2,.035,.012,z-z0,0xa79f92);z0=null}
      }
    }
    for(let z=Math.ceil(min(...zs)/1.5)*1.5;z<max(...zs);z+=1.5){
      let x0=null
      for(let x=min(...xs);x<=max(...xs)+.25;x+=.25){
        const inn=inside(x,z,pts)&&inside(x+.25,z,pts)
        if(inn&&x0===null)x0=x
        if(!inn&&x0!==null){box((x0+x)/2,Y+.002,z,x-x0,.012,.035,0xa79f92);x0=null}
      }
    }
  }
  // Square columns and an edge beam carry the deck's open sides.
  for(const [[x,z],[a,b]] of [[deck[0],deck[1]],[deck[1],deck[2]]]){
    const L=hypot(a-x,b-z)
    for(let u=1.2;u<L-.5;u+=6.2){
      const cx=x+(a-x)*u/L,cz=z+(b-z)*u/L,g=grade(cx,cz)
      box(cx,g-.3,cz,.55,Y-.6-g+.3,.55,0xc4beb2)
    }
    local(x,Y-.95,z,Math.atan2(b-z,a-x),()=>box(L/2,0,-.1,L,.95,.5,0xc7c1b5))
  }
  // Under the deck, the lane to the 학군단 and the 108 stairs, with its sign on the back wall.
  local(-94,grade(-94,15.5)+.9,17.1,0,()=>{
    box(0,0,-.05,2.4,1.5,.1,0xf1efe9)
    box(-.6,.3,-.11,.62,.62,.03,0xd2402f)
    box(.35,.95,-.11,1.1,.2,.03,0x2b2b2b)
    box(0,1.75,-.04,1.4,.4,.06,0x4b6fae,'lamp')
  })
  for(let x=-108;x<-89;x+=4.2)box(x,Y-.66,16,.9,.05,.9,0xfff0cf,'lamp')
  // Glass balustrades round the open edges; a gap where the bridge leaves the deck.
  balustrade([deck[0],deck[1],deck[2],[-85.75,19.2]],Y,(x,z)=>x>-101.8&&x<-98.2&&z<11)
  balustrade([[-88.3,27.5],[-104,29.7],[-110.4,30.3]],Y)
  local(-84.4,Y,23.2,Math.atan2(27.5-23.2,-88.3+84.4),()=>box(2.9,0,0,5.8,.55,.9,granite))
  // The bridge into 원흥관 2's upper floor, under its 연결통로 sign.
  box(-100,Y-.55,6.55,3.4,.55,7.2,concrete)
  box(-100,Y,6.55,3.1,.012,7.2,0xcbc4b6)
  for(const s of [-1,1]){
    box(-100+s*1.62,Y+.06,6.55,.03,.98,7,glassRail)
    box(-100+s*1.62,Y+1.04,6.55,.07,.05,7.2,steel)
  }
  box(-100,Y,3.05,2.8,2.6,.25,0x3c4a50)
  box(-100,Y+2.75,3.0,2.2,.42,.08,0xb8323a)
  box(-100,Y+2.82,2.95,1.6,.12,.03,0xf3e6d8)
  // 신공학관's forecourt: low granite planters with clipped pines in black pots, a yellow
  // tactile strip to the doors, benches by the south rail, and slim lamps.
  for(const [x,z] of [[-104.6,20.6],[-104.6,27.4]]){
    box(x,Y,z,3.6,.52,1.5,granite)
    box(x,Y+.52,z,3.4,.03,1.3,0x5c4a36)
    for(const u of [-1,1]){
      cyl(x+u*.9,Y+.55,z,.34,.42,0x2e2d2b,12,.52)
      cyl(x+u*.9,Y+.97,z,.42,.85,tone(0x47603a,rand(.9,1.1)),8,.12)
      cyl(x+u*.9,Y+1.2,z,.5,.32,tone(0x52703f,rand(.9,1.1)),8,.42)
    }
  }
  for(const [x,z] of [[-96,25.6],[-90.6,23]])box(x,Y,z,2.4,.45,.55,0xd2c8b6)
  for(let x=-108.4;x<-85.4;x+=.6)box(x,Y+.004,mix(24.2,21.6,(x+108.4)/23),.62,.012,.42,0xdfb43c)
  for(const [x,z] of [[-107.6,18.6],[-96.5,18.2],[-88.2,18.1],[-107.4,29.4],[-94,28.4]]){
    cyl(x,Y,z,.07,3.8,0x4f585a,6)
    box(x,Y+3.8,z,.34,.14,.34,0x3e4648)
    box(x,Y+3.66,z,.26,.14,.26,0xfff0cc,'lamp')
    glow(x,Y+3.6,z,3,0xffcf8a)
  }
  // The walk along the library: granite paving on gentle slopes, kerbs on both sides, and
  // flights of nine steps where it drops.
  for(let i=1;i<walk.length;i++){
    const [x0,z0,y0]=walk[i-1],[x1,z1,y1]=walk[i]
    exclude([[x0,z0],[x1,z1]],3)
    if(flightAt.has(i)){
      const south=toWall((x0+x1)/2)
      flight(x0,z0,y0,x1,z1,y1,2.2+south,south>2.2?[1]:[-1,1],(2.2-south)/2)
      continue
    }
    const L=hypot(x1-x0,z1-z0),n=max(1,Math.ceil(L/2))
    local(x0,0,z0,Math.atan2(z1-z0,x1-x0),()=>{
      for(let k=0;k<n;k++){
        const u0=k*L/n,u1=(k+1)*L/n,ya=mix(y0,y1,u0/L)+.05,yb=mix(y0,y1,u1/L)+.05
        const sa=toWall(mix(x0,x1,u0/L)),sb=toWall(mix(x0,x1,u1/L))
        quad(P(u0,ya,-sa),P(u1,yb,-sb),P(u1,yb,2.2),P(u0,ya,2.2),tone(0xd0c7b7,rand(.96,1.04)),'ground')
        for(const s of sa>2.2?[1]:[-1,1]){
          const um=(u0+u1)/2,[gx,gz]=[x0+(x1-x0)*um/L-(z1-z0)/L*s*2.4,z0+(z1-z0)*um/L+(x1-x0)/L*s*2.4]
          const foot=min(grade(gx,gz),ya)-.5
          box(um,foot,s*2.35,u1-u0+.01,(ya+yb)/2+.12-foot,.3,granite)
        }
      }
    })
  }
  for(const x of [-52,-66,-75.5,-83]){
    const y=walkY(x),z=mix(22.6,21.6,clamp((-57.5-x)/28))-2.6
    cyl(x,y,z,.07,3.8,0x4f585a,6)
    box(x,y+3.8,z,.34,.14,.34,0x3e4648)
    box(x,y+3.66,z,.26,.14,.26,0xfff0cc,'lamp')
    glow(x,y+3.6,z,3,0xffcf8a)
  }
  // The stair from the road: five flights of eight with short landings, a retaining wall
  // and a planted bed between it and the walk above, and a steel handrail.
  const [fx,fz,fy]=stairFoot,[hx,,hy]=stairHead,count=5,step=(hy-fy)/(count*8),land=1.1
  const run=(hx-fx-(count-1)*land)/count
  exclude([[fx,fz],[hx,fz]],2.4)
  let x=fx,y=fy
  for(let k=0;k<count;k++){
    flight(x,fz,y,x+run,fz,y+8*step,2.4,[-1])
    x+=run;y+=8*step
    if(k<count-1){
      const g=min(grade(x+land/2,fz),y)-.8
      box(x+land/2,g,fz,land,y-g,2.4,0xcbc2b2)
      box(x+land/2,g,fz-1.35,land+.01,max(y+.32,grade(x+land/2,fz-1.35)+.1)-g,.3,granite)
      x+=land
    }
  }
  box(hx+1,min(grade(hx+1,fz),hy)-.8,fz+.6,2,hy-min(grade(hx+1,fz),hy)+.8,3.6,0xcbc2b2)
  for(let u=fx;u<hx;u+=1){
    const yy=walkY(u+.5),g=min(grade(u+.5,fz-1.5),fy)-.6
    box(u+.5,g,fz+1.35,1.01,yy+.1-g,.3,granite)
    const gb=min(grade(u+.5,fz+2.6),yy)-.6
    box(u+.5,gb,fz+2.6,1.01,yy-.1-gb,2.1,0x6f6a4d)
    if(rand()<.7)cyl(u+.5+rand(-.3,.3),yy-.1,fz+2.6+rand(-.6,.6),rand(.35,.6),rand(.5,.9),tone(0x4c6a3a,rand(.85,1.15)),7,.15)
  }
  tube([fx+.2,fy+.95,fz-1.1],[hx,hy+.95,fz-1.1],.035,steel,6)
  tube([fx+.2,fy+.95,fz+1.1],[hx,hy+.95,fz+1.1],.035,steel,6)
  // The waterfall garden below the plaza: a rock face with a sheet of water into a pool,
  // boulders and clipped shrubs, kept by a granite wall along the road.
  const gy=grade(-82.2,15.2)
  box(-82.3,gy-.3,15.15,5.4,.75,.5,granite)
  box(-82.3,gy+.2,15.9,4.2,.08,1.1,0x3f6a78)
  for(let i=0;i<26;i++){
    const u=rand(-85.6,-79.6),z=rand(15.7,19.6),top=mix(gy+.4,walkY(u)-.15,(z-15.7)/3.9)
    cyl(u,top-rand(.6,1.4),z,rand(.45,.9),rand(.7,1.5),tone(0x8c8579,rand(.85,1.15)),5,rand(.25,.5))
    if(rand()<.6)cyl(u+rand(-.4,.4),top,z+rand(-.3,.3),rand(.3,.55),rand(.4,.8),tone(0x3f5f34,rand(.85,1.2)),7,.12)
  }
  box(-82.3,gy+.28,16.35,1.1,walkY(-82.3)-gy-.4,.06,0xe4f1f3)
  box(-82.3,walkY(-82.3)-.15,16.7,1.3,.12,.7,0x9aa3a0)
}
