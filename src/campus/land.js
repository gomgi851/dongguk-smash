import {buildings,streets,paths,parking,gates,outerRoads} from './footprints.js'
import {group,local,box,quad,tri,P,tube,slab,cyl,ring,tone,color,rand,pick,cos,sin,abs,max,min,hypot,clamp,smooth,tau,PI,glow} from './mesh.js'

import {relief} from './relief.js'
import {manhae,courtPose} from './manhae.js'
import {stadium,fieldGround,nearField} from './stadium.js'
import {alley,alleyGround,alleyCorridors} from './alley.js'
import {wonheungFront,wonheungGround} from './wonheung.js'
import {restGarden} from './garden.js'
export const shadows=[], exclusions=[]
// Centre lines in world coordinates, recorded after the walks have been
// extended, divided into flights, or replaced by custom geometry.
export const routeLines=[]
export function traceRoute(points,kind='walk'){
  routeLines.push({kind,points})
}
const mix=(a,b,v)=>a+(b-a)*v
// Tie each junction to a common height. These are local design elevations,
// interpolated between the terraces rather than individual survey readings.
const roadProfiles=[
  [17,18],
  [-19,-15,-13.6,-6,-3,1.7,9.1,10.8,11.2,11.7,13.3,14,15,15,15,15,15,15,15,15,15,15,15,15],
  [-2,-5,-6,-7],
  [-1,2.3,6.1,10.1,13,14,15,15],
  [9.1,7.4,5.7,.4,-2,0,0,-1,-17,-18],
  [1.7,4,11],
  [15,13.9,13,7.6,7,6.8,6.4,2,2.3,4,4.2,4.4,6.2,6.4,6.5],
  [2,2.1,1.8,-1.3,-1.9,-5.2,-5.4,-6],
  [18,16.2,15.6,15,15],
  [1.8,1.8,1.5,1],
  [-3,-2.5]
]
const beds=new Map()
function corridor(pts,profile,road=true,cap=false){
  if(profile.length!==pts.length)throw Error('Incorrect grade profile')
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[a,b]=pts[i],dx=a-x,dz=b-z
    const inner=road?4.15:2.75,outer=road?10:5
    const line={x,z,dx,dz,len:dx*dx+dz*dz,start:profile[i-1],rise:profile[i]-profile[i-1],inner,outer,
      head:cap&&i===1,tail:cap&&i===pts.length-1}
    for(let u=Math.floor((min(x,a)-outer)/16);u<=Math.floor((max(x,a)+outer)/16);u++)
      for(let v=Math.floor((min(z,b)-outer)/16);v<=Math.floor((max(z,b)+outer)/16);v++){
        const id=u+100*v
        if(!beds.has(id))beds.set(id,[])
        beds.get(id).push(line)
      }
  }
}
streets.filter(([k])=>k==='service').forEach(([,pts],i)=>corridor(pts,roadProfiles[i]))
// Nine flights with level landings fit the mapped stair axis beside Engineering.
const stairStart=[-169.6,12.4],stairEnd=[-113.6,13.5]
const stairLength=hypot(56,1.1),landing=(stairLength-108*.34)/10
const stairProfile=[]
let run=0
for(let j=0;j<9;j++){
  const y=-11+j*1.74
  stairProfile.push([run,run+landing,y,y])
  run+=landing
  stairProfile.push([run,run+4.08,y,y+1.74])
  run+=4.08
}
stairProfile.push([run,stairLength,4.66,4.66])
// The short mapped link below the 108 stairs is a sloped drive with a side path.
function dormDrive(){
  group('남산학사 · 진입 차도')
  exclude([[-193.8,12.8],stairStart],5)
  const y=x=>-14.33+3.62*clamp((x+189.6)/20)
  const z=x=>12.4-(x+169.6)*.4/24.2
  const drive=[-193.8,-189.6,-169.6]
  traceRoute(drive.map(x=>[x,y(x),z(x)]),'road')
  traceRoute([[-193.8,y(-193.8),z(-193.8)],...drive.map(x=>[x,y(x)+.065,z(x)+2.34]),
    [-169.6,y(-169.6),z(-169.6)]])
  function strip(a,b,left,right,h,c){
    const p=(x,t)=>P(x,y(x)+h,z(x)+t)
    quad(p(a,left),p(a,right),p(b,right),p(b,left),c)
  }
  for(const [a,b] of [[-193.8,-189.6],[-189.6,-169.6]]){
    strip(a,b,-3.1,3.1,0,0x696771)
    strip(a,b,1.58,3.1,.065,0xc4b6a4)
    for(const v of [-2.82,1.38])strip(a,b,v,v+.1,.014,0xf3e5b1)
    for(const t of [-3.1,1.58,3.1]){
      const p=(x,h)=>P(x,y(x)+h,z(x)+t)
      quad(p(a,-.43),p(a,.084),p(b,.084),p(b,-.43),0xa5998e)
      strip(a,b,t,t+.14,.085,0xded3c9)
    }
  }
  for(let x=-188.7;x<-170.5;x+=.82)strip(x,x+.025,1.72,3.1,.07,0x988c7c)
  strip(-187.5,-187.22,-2.8,1.4,.018,0xf6efe1)
  local(-186.4,y(-186.4),z(-186.4),0,()=>{
    box(0,-.09,-2.71,.57,1.26,.44,0xffad25)
    box(0,1.17,-2.71,.58,.12,.46,0x333940)
    box(-.32,.93,-.58,.09,.143,4.28,0xfff9ed)
    for(let j=0;j<8;j++)box(-.32,.922,-2.49+j*.525,.1,.16,.23,0xd3422e)
    box(-.301,.33,-2.71,.058,.4,.23,0x333940)
    box(-.34,.63,-2.71,.05,.052,.17,0xff882a,'lamp')
    for(const x of [-1.3,0,1.3]){
      cyl(x,x*.181,2.97,.072,1.05,0x4e5758,8)
      cyl(x,x*.181+.86,2.97,.077,.1,0xffc74a,8)
    }
  })
}
function engineeringStairs(){
  group('신공학관 108계단')
  exclude([stairStart,stairEnd],6.4)
  local(-169.6,0,12.4,Math.atan2(1.1,56),()=>{
    // Keep the two walking lines clear of the centre handrail.
    for(const z of [-1.4,1.4]){
      traceRoute([P(0,-10.71,0),...stairProfile.map(([x,,y])=>P(x,y+.29,z)),
        P(stairLength,4.95,z),P(stairLength,4.95,0)])
    }
    const metal=0x495953
    for(const [a,b,y,h] of stairProfile){
      const count=h===y?1:12,w=(b-a)/count
      for(let i=0;i<count;i++){
        const v=mix(y,h,(i+1)/count)+.29,x=a+w*(i+.5)
        box(x,v-.85,0,w+.003,.85,5.6,0xd0c5b8)
        if(h!==y)box(x-w*.44,v,0,.039,.009,5.58,0x887b70)
        for(const s of [-1,1])if(s>0||b<stairLength-.01)box(x,v-1.39,s*2.97,w+.006,1.62,.34,0x978c7b)
      }
      for(const z of [-2.84,0,2.84]){
        if(z<0&&b>=stairLength-.01)continue
        for(const q of [.78,1.3])tube([a,y+q,z],[b,h+q,z],.045,metal,7)
        const n=h===y?1:3
        for(let j=0;j<n;j++)cyl(mix(a,b,j/n),mix(y,h,j/n)+.27,z,.042,1.06,metal,7)
      }
      if(h===y){
        for(const s of [-1,1]){
          box(a+.25,y+.3,s*1.37,.38,.018,2.5,0xd6a44b)
          if(s<0&&b>=stairLength-.01)continue
          box(a+.53,y+.56,2.96*s,.27,.49,.26,metal)
          box(a+.53,y+1.05,2.96*s,.23,.15,.22,0xffdd95,'lamp')
          glow(a+.53,y+1.11,2.96*s,2.6,0xffad53)
        }
      }
    }
  })
}
const joints=stairProfile.map(q=>q[0]/stairLength).concat(1)
corridor(joints.map(t=>[-169.6+56*t,12.4+1.1*t]),stairProfile.map(q=>q[2]).concat(4.66),false)
corridor([[-113.6,13.5],[-103,13.9]],[4.66,4.66],false)
corridor([[-103,13.9],[-87.3,7.9]],[4.66,6.35],false)
for(const [pts,profile] of alleyCorridors)corridor(pts,profile,false)
corridor([[-49,-104],[-64,-108],[-69,-106]],[6.9,2.65,1.88],false)
corridor([[15,83],[15,89.7]],[16.6,19.4],false)
function roadElevation(x,z,h){
  const candidates=beds.get(Math.floor(x/16)+100*Math.floor(z/16))
  if(!candidates)return h
  let w=0,total=0,elevation=0
  for(const q of candidates){
    const raw=((x-q.x)*q.dx+(z-q.z)*q.dz)/q.len,t=clamp(raw)
    const d2=(x-q.x-q.dx*t)**2+(z-q.z-q.dz*t)**2
    if(d2>=q.outer*q.outer)continue
    // A flight on a walk fades out past its open ends instead of leaving a level shelf there.
    const beyond=raw<0&&q.head?-raw:raw>1&&q.tail?raw-1:0
    const influence=(1-smooth(q.inner,q.outer,Math.sqrt(d2)))*(1-smooth(0,2.2,beyond*Math.sqrt(q.len)))
    const weight=influence/(.03+d2)
    w=max(w,influence)
    elevation+=(q.start+q.rise*t)*weight
    total+=weight
  }
  return total?mix(h,elevation/total,w):h
}

export function grade(x,z){
  // Resample the regional elevation field. Keep the building courts level.
  const u=(x+270)/30,v=(z+300)/30,i=Math.floor(u),j=Math.floor(v)
  const row=k=>mix(relief[k][i],relief[k][i+1],u-i)
  let h=mix(row(j),row(j+1),v-j)-71
  function pad(cx,cz,a,w,d,y,margin=14){
    const dx=x-cx,dz=z-cz
    const edge=max(abs(dx*cos(a)+dz*sin(a))-w,abs(dz*cos(a)-dx*sin(a))-d)
    h=mix(y,h,smooth(0,margin,edge))
  }
  pad(15,5,0,48,60,15,24)
  pad(14,60,0,45,17,15,13)
  pad(-49,-20,0,19,31,15,15)
  pad(-66,60,0,20,32,15,14)
  pad(24,101,0,34,10,19.4,15)
  pad(79,11,0,16,40,15,14)
  pad(122,48,-.17,16,16,14.5,16)
  pad(87,81,0,5,5,15,14)
  pad(114,159,-.02,40,30,10.8,10)
  pad(-33,-177,-.09,17,21,-4.7,10)
  pad(-99,-213,0,33,10,-9,11)
  pad(-142,51,0,29,32,-11,18)
  pad(-153,-56,.31,25,12,-1,12)
  pad(-42,-80,.65,5,5,11,9)
  const [cx,cz,angle]=courtPose
  pad(cx,cz,angle,38,24,1.85,12)
  const depth=(z-cz)*cos(angle)-(x-cx)*sin(angle)
  const span=(z-cz)*sin(angle)+(x-cx)*cos(angle)
  const radius=hypot(span,40-depth)
  if(abs(span)<46&&depth<3){
    const bank=smooth(55,64,radius)*(1-smooth(64,73,radius))*(1-smooth(37,46,abs(span)))
    h=mix(h,5.6,bank)
  }
  const graded=wonheungGround(x,z,alleyGround(x,z,roadElevation(x,z,h)))
  // The sports ground keeps its level platform, and the ground under its stands steps up with them.
  const ground=fieldGround(x,z,graded)
  if(ground!==undefined)return ground
  if(radius<64&&depth<20)return mix(min(graded,h+.06),graded,smooth(0,4,max(abs(span)-34,depth-14,radius-57)))
  if(x>=-198&&x<=-169.6&&abs(z-12.6)<9){
    const y=-14.7+3.7*clamp((x+189.6)/20)
    const w=smooth(-198,-193.8,x)*(1-smooth(4.2,9,abs(z-12.6)))
    return mix(graded,y,w)
  }
  // Level the cut beneath the street-facing end of the dormitory.
  if(x < -170 && x > -235 && z > 2 && z < 65){
    const u=(x+186.4)*.572-(z-20.6)*.82
    const v=(x+186.4)*.82+(z-20.6)*.572
    return mix(-14.7,graded,smooth(0,5,max(abs(u+18)-14,abs(v-1)-11)))
  }
  return graded
}
export function inside(x,z,pts){
  let b=false
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [a,c]=pts[i],[d,e]=pts[j]
    if((c>z)!=(e>z)&&x<(d-a)*(z-c)/(e-c)+a)b=!b
  }
  return b
}
export function exclude(pts,r,loop=false){
  const xx=pts.map(p=>p[0]),zz=pts.map(p=>p[1])
  const segs=pts.slice(loop?0:1).map(([a,b],i)=>{
    const [x,z]=pts[(i+pts.length-(loop?1:0))%pts.length],dx=a-x,dz=b-z
    return [x,z,dx,dz,dx*dx+dz*dz||1]
  })
  exclusions.push([min(...xx)-r,max(...xx)+r,min(...zz)-r,max(...zz)+r,loop?pts:null,segs,r*r])
}
export function allowed(x,z){
  for(const [l,r,f,b,poly,segs,r2] of exclusions){
    if(x<l||x>r||z<f||z>b)continue
    if(poly&&inside(x,z,poly))return false
    for(const [a,c,dx,dz,k] of segs){
      const t=clamp(((x-a)*dx+(z-c)*dz)/k)
      if((x-a-dx*t)**2+(z-c-dz*t)**2<r2)return false
    }
  }
  return true
}
// Points on the graded surface in a frame that runs along a path at angle ang.
const frame=(x,z,ang)=>(a,o,y)=>{
  const u=x+cos(ang)*a-sin(ang)*o,v=z+sin(ang)*a+cos(ang)*o
  return P(u,grade(u,v)+y,v)
}
const patch=(f,a0,a1,o0,o1,y,c)=>quad(f(a0,o0,y),f(a0,o1,y),f(a1,o1,y),f(a1,o0,y),c,'ground')
const lanes=streets.filter(([k])=>k==='service').map(([,pts])=>pts).concat(outerRoads.map(([,pts])=>pts))
const walkways=streets.concat(paths).filter(([k])=>k!=='service').map(([,pts])=>pts)
function nearest(x,z,lines){
  let best={d:Infinity}
  for(const pts of lines)for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,e]=pts[i],dx=c-a,dz=e-b,L=hypot(dx,dz)
    if(!L)continue
    const t=clamp(((x-a)*dx+(z-b)*dz)/(L*L)),d=hypot(a+dx*t-x,b+dz*t-z)
    if(d<best.d)best={d,x:a+dx*t,z:b+dz*t,ang:Math.atan2(dz,dx),pts}
  }
  return best
}
// Distance to the centre line of any service road other than the one given.
const carriageway=(x,z,own)=>nearest(x,z,lanes.filter(p=>p!==own)).d
// Zebra crossings where a mapped walkway ends at a service road.
const crossings=[]
for(const pts of walkways)for(const [x,z] of [pts[0],pts.at(-1)]){
  const q=nearest(x,z,lanes)
  if(q.d>4.6||crossings.some(c=>hypot(c.x-q.x,c.z-q.z)<9))continue
  crossings.push(q)
}
// Where one road ends on another or crosses it, the asphalt is joined in a single patch
// and the lane markings, curbs and humps stop at its edge instead of running on into it.
const junctions=[]
const addJunction=(x,z)=>{if(!junctions.some(j=>hypot(j.x-x,j.z-z)<4.5))junctions.push({x,z})}
function cross([a,b],[c,d],[e,f],[g,h]){
  const r=[c-a,d-b],s=[g-e,h-f],den=r[0]*s[1]-r[1]*s[0]
  if(abs(den)<1e-9)return null
  const t=((e-a)*s[1]-(f-b)*s[0])/den,u=((e-a)*r[1]-(f-b)*r[0])/den
  return t>0&&t<1&&u>0&&u<1?[a+r[0]*t,b+r[1]*t]:null
}
for(const a of lanes){
  for(const [x,z] of [a[0],a.at(-1)]){
    const q=nearest(x,z,lanes.filter(p=>p!==a))
    if(q.d<9)addJunction(q.x,q.z)
  }
  for(const b of lanes)if(b!==a)for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++){
    const p=cross(a[i-1],a[i],b[j-1],b[j])
    if(p)addJunction(...p)
  }
}
const atJunction=(x,z,r)=>junctions.some(j=>hypot(j.x-x,j.z-z)<r)
// A road or walk that stops just short of another is carried on to meet it.
function reach(pts,lines,gap){
  const out=pts.slice()
  for(const end of [0,1]){
    const [x,z]=end?out.at(-1):out[0],q=nearest(x,z,lines.filter(p=>p!==pts))
    if(q.d>.3&&q.d<gap)end?out.push([q.x,q.z]):out.unshift([q.x,q.z])
  }
  return out
}
// Where a mapped walk climbs faster than a ramp allows, the steep stretch becomes flights of
// steps long enough for 16 cm risers on 34 cm treads, and the ground along every flight is
// graded to its line, so the turf beside it no longer shows through the treads.
const plans=new Map(),planKey=pts=>pts.map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join(';')
let frozen=false
function walkPlan(pts){
  // Reserve the full width of the upper landing for the turn towards Wonheung.
  if(pts[0][0]===stairEnd[0]&&pts[0][1]===stairEnd[1]&&pts[1][1]<10){
    const edge=[-113.76,10.25]
    return [{steep:false,pts:[stairEnd,edge]},...walkPlan([edge,...pts.slice(1)])]
  }
  const k=planKey(pts)
  if(plans.has(k))return plans.get(k)
  const S=[],vs=[0]
  let s=0
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[a,b]=pts[i],L=hypot(a-x,b-z),n=max(1,Math.ceil(L))
    for(let j=i===1?0:1;j<=n;j++){
      const u=x+(a-x)*j/n,v=z+(b-z)*j/n
      const road=carriageway(u,v,null)<3.6
      S.push({u,v,s:s+L*j/n,h:grade(u,v),road,keep:road||buildings.some(([, ,q])=>inside(u,v,q)||nearest(u,v,[q.concat([q[0]])]).d<6)})
    }
    s+=L;vs.push(s)
  }
  const runs=[]
  for(let i=2;i<S.length;i++){
    const ds=S[i].s-S[i-2].s
    if(!ds||S[i].road||S[i-2].road||abs(S[i].h-S[i-2].h)/ds<.22)continue
    const last=runs.at(-1)
    if(last&&S[i-2].s-S[last[1]].s<3)last[1]=i
    else runs.push([i-2,i])
  }
  // Lengthen each flight until its risers fit, out over the lower ground first, so it
  // stands on fill at the foot of a bank rather than cutting back into a level terrace,
  // and never into the ground beside a building or onto a road.
  for(const r of runs){
    for(let n=0;n<80;n++){
      const H=abs(S[r[1]].h-S[r[0]].h),risers=Math.round(H/.16)
      const need=risers*.32+max(0,Math.ceil(risers/8)-1)*1+.8
      if(S[r[1]].s-S[r[0]].s>=need)break
      const back=r[0]>0&&!S[r[0]-1].keep,ahead=r[1]<S.length-1&&!S[r[1]+1].keep
      const down=S[r[0]].h<S[r[1]].h?'back':'ahead'
      if(back&&(down==='back'||!ahead))r[0]--
      else if(ahead)r[1]++
      else break
    }
  }
  const merged=[]
  for(const r of runs){
    const last=merged.at(-1)
    if(last&&r[0]<=last[1]+1)last[1]=max(last[1],r[1])
    else merged.push(r.slice())
  }
  const steep=merged.filter(([a,b])=>abs(S[b].h-S[a].h)>.6)
  const cut=(a,b)=>{
    const at=t=>{
      let i=1
      while(i<vs.length-1&&vs[i]<t)i++
      const f=(t-vs[i-1])/(vs[i]-vs[i-1]||1),[x,z]=pts[i-1],[c,d]=pts[i]
      return [x+(c-x)*f,z+(d-z)*f]
    }
    return [at(a)].concat(pts.filter((p,i)=>vs[i]>a+.05&&vs[i]<b-.05),[at(b)])
  }
  const pieces=[]
  let from=0
  for(const [a,b] of steep){
    const s0=S[a].s,s1=S[b].s
    if(s0-from>.3)pieces.push({steep:false,pts:cut(from,s0)})
    const q=cut(s0,s1),h0=S[a].h,h1=S[b].h
    if(!frozen){
      let t=0
      const prof=q.map((p,i)=>{if(i)t+=hypot(p[0]-q[i-1][0],p[1]-q[i-1][1]);return h0+(h1-h0)*t/(s1-s0)})
      corridor(q,prof,false,true)
    }
    pieces.push({steep:true,pts:q})
    from=s1
  }
  if(s-from>.3)pieces.push({steep:false,pts:cut(from,s)})
  plans.set(k,pieces)
  return pieces
}
// Grade the ground to the mapped flights first, then plan the walks as land() lays them.
const flights=streets.concat(paths).filter(([k,pts])=>k==='steps'&&pts[0][0]!==-113.6&&pts[0][0]!==-56.9).map(([,pts])=>pts)
  .concat([[[-33,75],[-28,84],[-22,88]]])
for(const pts of flights)corridor(pts,pts.map(p=>grade(...p)),false)
for(const [type,pts] of streets.concat(paths)){
  if(pts[0][0]===-169.6||type==='service'||type==='steps'||type==='footway'&&pts[0][0]===-64.6)continue
  walkPlan(type==='footway'&&pts[0][0]===-36.8?pts.slice(0,2):reach(pts,walkways.concat(lanes),5))
}
walkPlan([[124,62],[126,74],[125,95]]);walkPlan([[102,74],[126,74],[154,75]])
// Plan again on the graded ground when drawing, so each walk sees the flights of the others.
plans.clear()
frozen=true
function junction({x,z}){
  const r=4.2,ring=(rad,y,c)=>{
    const p=t=>{const a=x+rad*cos(t),b=z+rad*sin(t);return P(a,grade(a,b)+y,b)}
    for(let j=0;j<24;j++)tri(P(x,grade(x,z)+y,z),p((j+1)*tau/24),p(j*tau/24),c,'ground')
  }
  ring(r,.254,0x797777)
}
function zebra({x,z,ang}){
  const f=frame(x,z,ang)
  for(let o=-2.48;o<2.6;o+=.9)patch(f,-1.5,1.5,o,o+.46,.262,0xf1eee4)
  for(const s of [-1,1])patch(f,s*1.75-.1,s*1.75+.1,-2.9,2.9,.262,0xf1eee4)
}
export function car(x,z,ang){
  const body=pick([0xf2f2ee,0xf2f2ee,0xe9e8e2,0xc9ccce,0xa6aaae,0x5a5f65,0x2b2e33,0x1f2b3f,0x8b2420,0x6f7d72])
  local(x,grade(x,z)+.21,z,ang,()=>{
    box(0,.3,0,4.45,.6,1.78,body)
    box(-.18,.88,0,2.55,.5,1.6,0x27323b)
    box(-.28,1.36,0,2,.07,1.52,body)
    box(1.55,.88,0,.52,.04,1.5,body)
    for(const s of [-1,1]){
      box(2.21,.6,s*.58,.06,.15,.36,0xf3f2e6)
      box(-2.21,.62,s*.6,.06,.15,.32,0xa52a22)
      for(const w of [1.42,-1.42])tube([w,.33,s*.7],[w,.33,s*.91],.33,0x1c1d1f,8)
    }
  })
}
// Marked bays inside the mapped car parks, perpendicular where they are deep enough.
function carParks(){
  group('주차장')
  for(const poly of parking){
    exclude(poly,.8,true)
    let ang=0,best=0
    poly.forEach(([x,z],i)=>{const [a,b]=poly[(i+1)%poly.length],L=hypot(a-x,b-z);if(L>best){best=L;ang=Math.atan2(b-z,a-x)}})
    const c=cos(ang),s=sin(ang),at=(u,v)=>[u*c-v*s,u*s+v*c]
    const U=poly.map(([x,z])=>x*c+z*s),V=poly.map(([x,z])=>z*c-x*s)
    const u0=min(...U),u1=max(...U),v0=min(...V),v1=max(...V)
    const rows=v1-v0>=10.5?[[v0,v0+5,1],[v1-5,v1,-1]]:[[v0,v1,1]]
    for(const [a,b,side] of rows){
      const across=b-a>=4.4,len=across?2.5:6,count=Math.floor((u1-u0)/len),start=(u0+u1-count*len)/2,half=(b-a)/2
      for(let i=0;i<count;i++){
        const uc=start+(i+.5)*len,vc=(a+b)/2,[x,z]=at(uc,vc)
        if(![-1,1].every(k=>inside(...at(uc+k*(len/2-.4),vc),poly)))continue
        const f=frame(x,z,ang)
        patch(f,-len/2,len/2,-half,half,.2,0x6d6c69)
        for(const e of [-1,1])patch(f,e*len/2-.05,e*len/2+.05,-half+.15,half-.15,.212,0xe9e6dc)
        if(rand()<.64)car(x,z,across?ang+side*PI/2+rand(-.05,.05):ang+rand(-.03,.03))
      }
    }
  }
}
// Campus gates: two lit pillars and a name lintel across the walk.
function gateway(x,z){
  const q=nearest(x,z,walkways.concat(lanes)),y=grade(x,z)
  exclude([[x-1,z],[x+1,z]],4.6)
  local(x,y,z,q.ang+PI/2,()=>{
    for(const s of [-1,1]){
      const [gx,,gz]=P(s*3.3,0,0),g=grade(gx,gz)-y
      box(s*3.3,g-.6,0,.95,4.7-g,.95,0xc2b6a3)
      box(s*3.3,g,0,1.12,.45,1.12,0x9e9381)
      box(s*3.3,4.1,0,1.18,.22,1.18,0xece3d2)
      cyl(s*3.3,4.32,0,.2,.5,0xffebbc,8,.25,'lamp')
      cyl(s*3.3,4.82,0,.32,.12,0x3d4240,8,.05)
      glow(s*3.3,4.55,0,3.6,0xffb451)
    }
    box(0,3.18,0,5.7,.8,.55,0x3a4148)
    for(const k of [-1,1]){
      box(0,3.36,k*.29,3.4,.44,.03,0xf3e8cf,'lamp')
      box(-2.2,3.36,k*.29,.38,.38,.03,0xe2621b,'lantern')
    }
    for(let i=0;i<10;i++)cyl(-2.82+i*.17,0,.42,.022,1.55,0x535d5d,4)
    box(-2.05,1.5,.42,1.75,.06,.06,0x535d5d);box(-2.05,.06,.42,1.75,.06,.06,0x535d5d)
  })
}
// The short links from doors to the nearest walk follow the ground as ramps.
export function walkway(pts,width=2.4){road(pts,width,false,true,pts,false)}
function road(pts,width,service,lane=true,own=pts,split=true){
  exclude(pts,width*.5+1.4)
  if(!service&&split){
    const pieces=walkPlan(pts)
    if(pieces.some(p=>p.steep)){
      for(const p of pieces)p.steep?stairway(p.pts,width+.6):road(p.pts,width,false,lane,own,false)
      return
    }
  }
  // Exclude off-campus residential streets. Keep the service road beside
  // Information and Culture Hall and the short approach to the dormitory.
  if(lane||outerRoads.some(([type,line])=>type==='service'&&line===own)){
    const line=[]
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[a,b]=pts[i],n=Math.ceil(hypot(a-x,b-z)/1.5)
      for(let k=i===1?0:1;k<=n;k++){
        const u=mix(x,a,k/n),v=mix(z,b,k/n)
        line.push([u,grade(u,v)+.251,v])
      }
    }
    traceRoute(line,service?'road':'walk')
  }
  const layer=(w,y,c)=>{
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[a,b]=pts[i],dx=a-x,dz=b-z,L=hypot(dx,dz)
      if(!L)continue
      const n=Math.ceil(L/1.5)
      for(let k=0;k<n;k++){
        const p=(t,s)=>{
          const u=x+dx*t-dz*s*w*.5/L,v=z+dz*t+dx*s*w*.5/L
          return P(u,grade(u,v)+y,v)
        }
        const mu=x+dx*(k+.5)/n,mv=z+dz*(k+.5)/n
        if(!service&&carriageway(mu,mv,null)<3.4)continue
        for(let j=0;j<4;j++)
          quad(p(k/n,j*.5-1),p(k/n,j*.5-.5),p((k+1)/n,j*.5-.5),p((k+1)/n,j*.5-1),c,'ground')
      }
    }
    for(const [x,z] of pts.slice(1,-1)){
      if(!service&&carriageway(x,z,null)<3.4)continue
      const p=t=>{const a=x+w*.5*cos(t),b=z+w*.5*sin(t);return P(a,grade(a,b)+y,b)}
      for(let j=0;j<16;j++)tri(P(x,grade(x,z)+y,z),p((j+1)*tau/16),p(j*tau/16),c,'ground')
    }
  }
  layer(width+1.6,.185,0xd9cbb5)
  layer(width,.251,service?0x797777:0xc0a991)
  if(!service){
    // Joints between the paving units of the walk.
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[a,b]=pts[i],L=hypot(a-x,b-z),f=frame(x,z,Math.atan2(b-z,a-x))
      for(let t=.6;t<L-.3;t+=1.1)patch(f,t,t+.05,-width/2,width/2,.256,0xab9a82)
    }
    return
  }
  // Granite curbs on both edges, dropped where a crossing or another road meets this one.
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[a,b]=pts[i],L=hypot(a-x,b-z),ang=Math.atan2(b-z,a-x),f=frame(x,z,ang)
    const n=Math.ceil(L/1.5)
    for(let k=0;k<n;k++){
      const t0=k*L/n,t1=(k+1)*L/n
      for(const s of [-1,1]){
        const [u,v]=[x+cos(ang)*(t0+t1)/2-sin(ang)*s*(width/2+.1),z+sin(ang)*(t0+t1)/2+cos(ang)*s*(width/2+.1)]
        if(crossings.some(q=>hypot(q.x-u,q.z-v)<3.4)||carriageway(u,v,own)<width/2+.3||atJunction(u,v,5))continue
        // Drop the street curb across both entrances.
        if(u>-195&&u<-184&&v>8.8&&v<16.8)continue
        if(u<-198&&u>-210&&v>24&&v<41)continue
        patch(f,t0,t1,s*width/2,s*(width/2+.22),.39,0xc9c4ba)
        quad(f(t0,s*width/2,.251),f(t1,s*width/2,.251),f(t1,s*width/2,.39),f(t0,s*width/2,.39),0xa9a49b,'ground')
      }
    }
  }
  // Where the road is cut into the hill or carried on a bank, a granite wall holds the
  // ground beside it, with planting above a cutting and a railing along a bank.
  const near=(u,v,r)=>parking.some(q=>inside(u,v,q)||nearest(u,v,[q.concat([q[0]])]).d<r)||
    buildings.some(([, ,q])=>inside(u,v,q)||nearest(u,v,[q.concat([q[0]])]).d<r)
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[a,b]=pts[i],L=hypot(a-x,b-z),ang=Math.atan2(b-z,a-x)
    if(!L)continue
    const n=Math.ceil(L/1.5),o1=width/2+1.3,o2=width/2+3.7
    for(const s of [-1,1]){
      let run=[]
      const flush=()=>{if(run.length>1)exclude(run,1.6);run=[]}
      const at=(t,o)=>[x+cos(ang)*t-sin(ang)*s*o,z+sin(ang)*t+cos(ang)*s*o]
      for(let k=0;k<n;k++){
        const t0=k*L/n,t1=(k+1)*L/n,tm=(t0+t1)/2,mid=at(tm,(o1+o2)/2)
        const e=grade(...at(tm,width/2)),g=grade(...at(tm,o2+.2))
        if(abs(g-e)<.9||tm<4||tm>L-4||crossings.some(q=>hypot(q.x-mid[0],q.z-mid[1])<8)||
          carriageway(...mid,own)<o2+3||atJunction(...mid,10)||nearest(...mid,walkways).d<3||near(...mid,2.5)||nearField(...mid,1.5)){flush();continue}
        if(!run.length)run.push(mid)
        run.push(at(t1,(o1+o2)/2))
        local(x,0,z,ang,()=>{
          const w=t1-t0+.03,c=s*(o1+o2)/2
          if(g>e){
            const top=min(g,e+6)+.05,bottom=e-.3
            box(tm,bottom,c,w,top-bottom,o2-o1,0xb3aa9a)
            box(tm,top,s*(o1+o2+.4)/2,w,.03,o2-o1-.4,0x6f7a3f)
            box(tm,top,s*(o1+.17),w,.14,.36,0xcbc2b2)
            for(let y=e+.65;y<top-.2;y+=.65)box(tm,y,s*(o1-.005),w,.035,.02,0x958c7d)
          }else{
            const top=e+.2,bottom=g-.4
            box(tm,bottom,c,w,top-bottom,o2-o1,0xb3aa9a)
            box(tm,top,c,w,.02,o2-o1,0xc9bfae)
            for(let y=top-.65;y>bottom+.2;y-=.65)box(tm,y,s*(o2+.005),w,.035,.02,0x958c7d)
            cyl(t0,top,s*(o2-.2),.035,1.05,0x89949a,6)
            tube([t0,top+1.02,s*(o2-.2)],[t1,top+1.02,s*(o2-.2)],.035,0x89949a,5)
            tube([t0,top+.55,s*(o2-.2)],[t1,top+.55,s*(o2-.2)],.025,0x89949a,5)
          }
        })
      }
      flush()
    }
  }
  // As on the campus roads in street view: a red walking lane behind a yellow line along
  // one edge, and yellow-and-black speed humps across the cars' part of the road.
  if(lane)for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[a,b]=pts[i],L=hypot(a-x,b-z),ang=Math.atan2(b-z,a-x),f=frame(x,z,ang)
    const n=Math.ceil(L/1.5),o=width/2-.75,at=t=>[x+cos(ang)*t-sin(ang)*o,z+sin(ang)*t+cos(ang)*o]
    for(let k=0;k<n;k++){
      const t0=k*L/n,t1=(k+1)*L/n,[u,v]=at((t0+t1)/2)
      if(crossings.some(q=>hypot(q.x-u,q.z-v)<3)||carriageway(u,v,own)<width/2+.3||atJunction(u,v,5.2))continue
      patch(f,t0,t1,width/2-1.45,width/2-.02,.256,0xa65a4b)
      patch(f,t0,t1,width/2-1.62,width/2-1.48,.258,0xe7c23f)
    }
    for(let t=17;t<L-10;t+=43){
      const [u,v]=at(t)
      if(crossings.some(q=>hypot(q.x-u,q.z-v)<6)||carriageway(u,v,own)<width/2+2||atJunction(u,v,12))continue
      for(let j=0;j*.6<width-1.7;j++){
        const o0=-width/2+.05+j*.6
        patch(f,t-.28,t+.28,o0,min(o0+.6,width/2-1.65),.3,j%2?0x2d2b29:0xe9be2f)
      }
    }
  }
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[a,b]=pts[i],L=hypot(a-x,b-z),ang=Math.atan2(b-z,a-x)
    // Centre line dashes laid on the road surface, up and down the slopes as well.
    const f=frame(x,z,ang)
    if(lane)for(let t=1;t<L-2.5;t+=4){
      const u=x+(a-x)*(t+1)/L,v=z+(b-z)*(t+1)/L
      if(atJunction(u,v,5.2)||crossings.some(q=>hypot(q.x-u,q.z-v)<3.5)||carriageway(u,v,own)<width/2+.5)continue
      patch(f,t,t+2,-.06,.06,.259,0xffe5a3)
    }
    for(let t=9;t<L-3;t+=19){
      const u=x+cos(ang)*t-sin(ang)*4.2,v=z+sin(ang)*t+cos(ang)*4.2
      lamp(u,v)
    }
  }
}
export function lamp(x,z,h=4.2){
  const y=grade(x,z)
  cyl(x,y,z,.19,.68,0x353f42,8,.13)
  cyl(x,y+.62,z,.085,h-.62,0x333a3a,8,.055)
  cyl(x,y+h-.16,z,.14,.15,0x403b37,8,.27)
  cyl(x,y+h,z,.195,.46,0xffebbc,8,.26,'lamp')
  cyl(x,y+h+.46,z,.34,.17,0x3d4240,8,.055)
  glow(x,y+h+.22,z,3.5,0xffb451);glow(x,y+.29,z,8,0xffae53,1)
}
export function land(){
  group('남산 자락')
  const size=2
  function corner(x,z){
    const u=x===-260||x===360?x:x+rand(-.25,.25),v=z===-272||z===268?z:z+rand(-.25,.25)
    return [u,grade(u,v),v]
  }
  const grid=[]
  for(let x=-260;x<=360;x+=size){
    let row=[]
    for(let z=-272;z<=268;z+=size)row.push(corner(x,z))
    grid.push(row)
  }
  for(let i=1;i<grid.length;i++)for(let j=1;j<grid[i].length;j++){
    const a=grid[i-1][j-1],b=grid[i-1][j],c=grid[i][j],d=grid[i][j-1]
    const [x,,z]=a
    const g=color(0x9d9f55).clone().lerp(color(0x626c38),clamp(.5+sin(.08*x)*.23+sin(.09*z)*.3))
    tri(a,b,c,tone(g,rand(.91,1.07)),'ground');tri(a,c,d,tone(g,rand(.91,1.07)),'ground')
  }
  for(const edge of [grid[0],grid.at(-1),grid.map(q=>q[0]),grid.map(q=>q.at(-1))]){
    for(let i=1;i<edge.length;i++){
      const [x,y,z]=edge[i],[a,b,c]=edge[i-1]
      quad(P(x,y,z),P(a,b,c),P(a,-38,c),P(x,-38,z),0xa07752)
    }
  }
  box(50,-40,-2,620,3,540,0xc89e69);box(50,-47,-2,620.2,7,540.2,0x44362f)
  group('캠퍼스 도로')
  for(const [, ,pts] of buildings){exclude(pts,4.4,true);shadows.push([pts,6])}
  exclude([[-224,36],[-209,-6],[-183,1],[-165,8],[-168,22],[-191,25],[-206,54]],2,true)
  for(const [type,pts] of streets){
    if(pts[0][0]===-169.6)continue
    if(type==='steps'&&pts[0][0]===-113.6)continue
    // The new stair and the level walk by the library replace these mapped links.
    if(type==='steps'&&pts[0][0]===-56.9||type==='footway'&&pts[0][0]===-64.6)continue
    if(type==='footway'&&pts[0][0]===-36.8){road(pts.slice(0,2),2,false);continue}
    if(type==='steps')stairway(pts,3.65)
    else if(type==='service')road(reach(pts,lanes,9),6,true,true,pts)
    else road(reach(pts,walkways.concat(lanes),5),2,false)
  }
  // The streets of the neighbourhood around the campus, without the campus road markings.
  for(const [,pts] of outerRoads)road(reach(pts,lanes,9),6,true,false,pts)
  junctions.forEach(junction)
  crossings.forEach(zebra)
  aprons()
  dormDrive()
  engineeringStairs()
  group('교문')
  for(const [,x,z] of gates)gateway(x,z)
  carParks()
  group('계단과 보행로')
  for(const [type,pts] of paths){
    if(type==='steps')stairway(pts,2.8)
    else road(reach(pts,walkways.concat(lanes),5),2,false)
  }
  stairway([[-49,-104],[-64,-108],[-69,-106]],4.4)
  stairway([[-33,75],[-28,84],[-22,88]],4.5)
  stairway([[15,83],[15,89.7]],5.4)
  alley(exclude)
  wonheungFront(exclude)
  restGarden(exclude)
  group('계단과 보행로')
  exclude([[-55,-88],[-40,-91],[-31,-70],[-48,-67]],1,true)
  local(-44,11.1,-81,.68,()=>{
    box(0,-1.8,0,10,1.9,11,0xbdb5a0)
    cyl(0,.1,0,1.6,.13,0x807a6e)
    cyl(0,.23,0,1.02,3.6,0x968c77,7,.76)
    for(const s of [-1,1])box(4.3*s,.1,0,.75,.5,8.5,0xaca59b)
  })
  exclude([[-28,-52],[60,-52],[60,78],[-28,78]],1,true)
  exclude([[103,22],[144,22],[144,77],[103,77]],1,true)
  exclude([[-45,23],[-31,23],[-31,98],[-45,98]],1,true)
  road([[124,62],[126,74],[125,95]],3.7,false)
  road([[102,74],[126,74],[154,75]],2.6,false)
  sports()
}
// Paving round the foot of every building, as the satellite shows between the blocks, laid
// on the slope in short bays and kept clear of the other buildings.
function aprons(){
  group('건물 둘레 포장')
  for(const [name,,pts] of buildings){
    if(name==='정각원'||name==='동국대종각'||name==='남산학사')continue
    let area=0
    pts.forEach(([x,z],i)=>{const [a,b]=pts[(i+1)%pts.length];area+=x*b-a*z})
    for(let i=0;i<pts.length;i++){
      const [x,z]=pts[i],[a,b]=pts[(i+1)%pts.length],L=hypot(a-x,b-z)
      if(L<1)continue
      // The stair has its own side curbs at the foot of the two tall blocks.
      if(name==='신공학관'&&max(z,b)<18)continue
      // The library's north wall between the flights is met by the walk's own paving.
      if(name==='중앙도서관'&&(z+b)/2<32&&(x+a)/2<-56)continue
      const ang=Math.atan2(b-z,a-x)+(area<0?PI:0),nx=sin(ang),nz=-cos(ang)
      const dx=(a-x)/L,dz=(b-z)/L,n=Math.ceil(L/1.6),wide=3.2
      for(let k=0;k<n;k++){
        const t0=k*L/n-.6,t1=(k+1)*L/n+.6
        const pt=(t,o)=>[x+dx*t+nx*o,z+dz*t+nz*o]
        const [ox,oz]=pt((t0+t1)/2,wide)
        if(buildings.some(([m,,q])=>m!==name&&inside(ox,oz,q)))continue
        if(abs(grade(...pt((t0+t1)/2,.2))-grade(ox,oz))>1.4)continue
        const y=(t,o)=>{const [u,v]=pt(t,o);return P(u,grade(u,v)+.17,v)}
        quad(y(t0,0),y(t1,0),y(t1,wide),y(t0,wide),tone(0xcbbfab,rand(.94,1.05)),'ground')
        quad(y(t0,wide-.01),y(t1,wide-.01),y(t1,wide+.2),y(t0,wide+.2),0xa79d8d,'ground')
      }
    }
  }
}
function sports(){
  group('대운동장')
  stadium(exclude)
  group('만해광장')
  manhae(exclude)
}
// Flights of even granite steps (16 cm risers, 34 cm treads, at most eight to a flight)
// with level landings between them, set into the slope between granite cheek walls that
// rise to the ground beside them, and steel handrails at both edges.
function stairway(pts,width=3.65){
  exclude(pts,width/2+1)
  const steel=0x89949a,cheek=0xa29889,coping=0xc2b8a8
  for(let j=1;j<pts.length;j++){
    const [x,z]=pts[j-1],[a,b]=pts[j],L=hypot(a-x,b-z)
    if(L<.5)continue
    const ang=Math.atan2(b-z,a-x),y0=grade(x,z)+.3,H=grade(a,b)+.3-y0
    const risers=max(1,Math.round(abs(H)/.16)),rise=H/risers,tread=min(.34,L/risers)
    const flights=Math.ceil(risers/8),land=(L-risers*tread)/(flights+1)
    const steps=[]
    let t=0,y=y0,k=0
    for(let f=0;f<flights;f++){
      steps.push([t,t+land,y,true]);t+=land
      const m=Math.round((f+1)*risers/flights)-Math.round(f*risers/flights)
      for(let i=0;i<m;i++){y+=rise;steps.push([t,t+tread,y,false]);t+=tread}
    }
    steps.push([t,L,y,true])
    const at=(c,o)=>[x+cos(ang)*c-sin(ang)*o,z+sin(ang)*c+cos(ang)*o]
    local(x,0,z,ang,()=>{
      const rail=[]
      traceRoute(steps.flatMap(([t0,t1,top,flat])=>flat?[P(t0,top,0),P(t1,top,0)]:[]))
      for(const [t0,t1,top,flat] of steps){
        const w=t1-t0,c=(t0+t1)/2
        if(w<.01)continue
        const g=grade(...at(c,0)),bottom=min(g,top)-1
        box(c,bottom,0,w+.004,top-bottom,width,flat?0xd3c7b5:(k++)%2?0xd8cbb9:0xcfc2af)
        if(!flat)box(c-w/2+.03,top,0,.06,.01,width-.1,0xa99d8a)
        else for(let q=t0+1.2;q<t1-.3;q+=1.2)box(q,top,0,.04,.008,width-.1,0xb9ad9a)
        for(const s of [-1,1]){
          const side=grade(...at(c,s*(width/2+.45)))
          const wall=max(top+.45,side+.1)
          box(c,bottom,s*(width/2+.12),w+.01,wall-bottom,.24,cheek)
          box(c,wall,s*(width/2+.12),w+.01,.06,.34,coping)
        }
        if(flat)rail.push([t0,top],[t1,top])
      }
      for(const s of [-1,1]){
        const o=s*(width/2-.12)
        for(let i=1;i<rail.length;i++){
          const [t0,h0]=rail[i-1],[t1,h1]=rail[i]
          if(t1-t0<.05)continue
          tube([t0,h0+.92,o],[t1,h1+.92,o],.035,steel,6)
          const n=Math.max(1,Math.round((t1-t0)/1.6))
          for(let q=0;q<n;q++){
            const v=q/n
            cyl(t0+(t1-t0)*v,h0+(h1-h0)*v,o,.028,.92,steel,6)
          }
        }
      }
    })
  }
}
