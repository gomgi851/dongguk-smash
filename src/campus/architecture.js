import {buildingName} from './letters.js'
import {namsan} from './namsan.js'
import {buildings,entrances,streets,paths,bridges} from './footprints.js'
import {grade,inside,exclude,walkway,traceRoute} from './land.js'
import {parts} from './massing.js'
import {styleOf,facade} from './facades.js'
import {sangnokwon} from './sangnok.js'
import {studentUnion} from './union.js'
import {lettering} from './hangul.js'
import {group,local,box,tri,quad,P,slab,cyl,tube,orb,tone,pick,rand,sin,cos,abs,min,max,hypot,clamp,PI,tau,glow} from './mesh.js'
const cream=0xf0e7d4,slate=0x46505a,sill=0xd3cbbc,stone=0xb7a18d
const walks=streets.concat(paths).map(([,pts])=>pts)
// The bridge reaches Hyehwa Hall on its fourth floor, as the campus map describes.
const bridgeFloors={'혜화관':3}
const levels=new Map()
// Entrances that OpenStreetMap does not carry: the library's recessed main door.
// 사회과학관's main door faces the plaza on its west front, as the roadview shows.
// 문화관's theatre door is in the drum at its north end, under the 이해랑예술극장 sign.
const extraDoors={'중앙도서관':[[-54,37]],'사회과학관.경영관':[[230.44,18]],'문화관':[[274,-109.5,'이해랑예술극장']]}
function pathDistance(x,z){
  let best=Infinity
  for(const pts of walks)for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,d]=pts[i],dx=c-a,dz=d-b,k=dx*dx+dz*dz||1
    const t=clamp(((x-a)*dx+(z-b)*dz)/k)
    best=min(best,hypot(a+dx*t-x,b+dz*t-z))
  }
  return best
}
// Where a mapped walkway ends at a door, it gives the direction people arrive from.
function approach(x,z){
  for(const pts of walks)for(let i=0;i<pts.length;i++){
    if(hypot(pts[i][0]-x,pts[i][1]-z)>1.5)continue
    const q=pts[i===0?1:i-1]
    if(!q)continue
    const L=hypot(q[0]-x,q[1]-z)||1
    return [(q[0]-x)/L,(q[1]-z)/L]
  }
  return null
}
// Each door is placed on the facade it opens from: the edge through the mapped
// entrance whose outward side meets the arriving path, else the longest edge.
function doorSites(name,pts,area){
  const sites=new Map(),add=(i,u,floor)=>{if(!sites.has(i))sites.set(i,[]);sites.get(i).push([u,floor])}
  const edge=i=>{
    const [x,z]=pts[i],[a,b]=pts[(i+1)%pts.length],dx=a-x,dz=b-z,L=hypot(dx,dz)
    const ang=Math.atan2(dz,dx)+(area<0?PI:0)
    return {x,z,dx,dz,L,nx:sin(ang),nz:-cos(ang)}
  }
  const mapped=entrances.filter(e=>e[0]===name)
  for(const [,ex,ez] of mapped){
    const dir=approach(ex,ez)
    let best=null
    for(let i=0;i<pts.length;i++){
      const e=edge(i)
      if(e.L<6.6)continue
      const t=clamp(((ex-e.x)*e.dx+(ez-e.z)*e.dz)/(e.L*e.L))
      if(hypot(e.x+e.dx*t-ex,e.z+e.dz*t-ez)>1.6)continue
      const score=(dir?dir[0]*e.nx+dir[1]*e.nz:0)*10+e.L*.01
      if(!best||score>best.score)best={i,t,L:e.L,score}
    }
    if(!best)continue
    const u=(area<0?.5-best.t:best.t-.5)*best.L,room=best.L/2-3.2
    add(best.i,clamp(u,-room,room),bridges.some(b=>hypot(b.at(-1)[0]-ex,b.at(-1)[1]-ez)<1)?bridgeFloors[name]:undefined)
  }
  if(mapped.length)return sites
  // Unmapped buildings get one door on the facade closest to a walkway.
  const faces=[]
  for(let i=0;i<pts.length;i++){
    const e=edge(i)
    if(e.L<8)continue
    faces.push([pathDistance(e.x+e.dx/2+e.nx*4,e.z+e.dz/2+e.nz*4)-e.L*.04,i])
  }
  faces.sort((a,b)=>a[0]-b[0])
  if(faces.length&&faces[0][0]<14)add(faces[0][1],0)
  return sites
}
// The building's name in raised letters on a dark plate over its main entrance, as the
// campus buildings carry it; the letters are lit from behind after dark.
function nameplate(name,u,floor,n,ground,st){
  const text=name.replace(/\(.*\)/,'').replace(/^동국대 /,'').split('.')[0]
  if(!/^[가-힣]+$/.test(text))return
  // The same floor the doorway below picks, and the plate stands proud of its canopy panel.
  let G=-Infinity
  for(const s of [-1,0,1])for(const z of [-.7,-3])G=max(G,ground(u+s*2.7,z))
  const level=min(n-1,Math.ceil((G-.3)/floor))*floor,size=text.length>4?.78:.9
  const width=text.length*size*1.16-size*.16,y=level+3.84,z=st.porch==='cube'?-3.84:-.84
  box(u,y-.18,z+.04,width+.7,size+.36,.08,0x2c3338)
  box(u,y-.22,z+.02,width+.78,.05,.12,0x8d9396)
  if(text==='신공학관')buildingName(text,u,y+size/2,z,width,.085)
  else lettering(text,u,y,z,size,0xf6ecd6,'lamp',.07)
}
// A glazed entry, its canopy, and the landing and steps down to the outside grade.
// Local frame: x runs along the facade, -z points outward, y is relative to the floor base.
function doorway(u,floor,n,ground,st,bridgeFloor){
  const trim=st.trim
  const W=4.2,depth=bridgeFloor===undefined?3.2:2.2
  const samples=[]
  for(const s of [-1,0,1])for(const z of [-.7,-depth+.2])samples.push(ground(u+s*(W/2+.6),z))
  const G=max(...samples)
  const j=bridgeFloor??min(n-1,Math.ceil((G-.3)/floor))
  const level=j*floor,top=bridgeFloor===undefined?max(level,G+.04):level
  const base=bridgeFloor===undefined?min(...samples,level)-.8:level-.6
  box(u,base,-depth/2,W+1.8,top-base,depth,0xcfc5b3)
  box(u,top,-depth/2,W+1.5,.012,depth-.3,0xdcd3c3)
  box(u,top,-1.05,2.5,.016,1.2,0x3e3b36)
  // Surround, dark reveal, then glass doors, sidelights and transom.
  box(u,level-.06,-.3,W+1,3.66,.62,trim)
  box(u,level+.02,-.62,W,3.02,.04,0x253038)
  for(const [x,w] of [[-1.56,.98],[-.52,1.04],[.52,1.04],[1.56,.98]])box(u+x,level+.04,-.66,w-.08,2.4,.04,0x5d8794,'windows')
  box(u,level+2.54,-.66,W-.1,.42,.04,0x5d8794,'windows')
  for(const x of [-2.07,-1.04,0,1.04,2.07])box(u+x,level+.02,-.68,.075,2.98,.07,0x2a3034)
  box(u,level+2.44,-.68,W,.08,.07,0x2a3034)
  for(const s of [-1,1])box(u+s*.14,level+.82,-.72,.045,.72,.05,0xd9dcdc)
  // Flat canopy with downlights and a lit name panel above it.
  box(u,level+3.22,-1.6,W+2.1,.24,3.2,0xf3eee3)
  box(u,level+3.12,-3.17,W+2.1,.44,.09,st.fascia||0x4a545b)
  // A stone cube that frames the entry (다향관), or dark timber slats around it (반야관).
  if(st.porch==='cube'){
    for(const s of [-1,1])box(u+s*(W/2+1.55),level-.05,-1.9,1.1,floor*1.45,3.8,st.porchColor)
    box(u,level+3.46,-1.9,W+4.2,floor*1.45-3.51,3.8,st.porchColor)
    for(let y=level+1.2;y<level+floor*1.4;y+=1.2)for(const s of [-1,1])box(u+s*(W/2+1.55),y,-3.81,1.12,.03,.03,0xb9ad96)
  }
  if(st.porch==='glass'){
    for(let i=0;i<5;i++)box(u-W/2-.9+i*(W+1.8)/4,level+3.46,-1.75,.08,.14,3.5,0x6f7b80)
    box(u,level+3.6,-1.75,W+2.8,.04,3.5,0x9fcfd2,'windows')
    for(const s of [-1,1])tube([u+s*(W/2+.9),level+3.6,-3.4],[u+s*(W/2+.9),level+5.2,-.1],.04,0x6f7b80,5)
  }
  // 신공학관's entry sits inside a tall orange portal frame.
  if(st.porch==='frame'){
    for(const s of [-1,1])box(u+s*(W/2+1.35),level-.05,-1,.6,floor*2,.8,st.porchColor)
    box(u,level+floor*2-.65,-1,W+3.3,.65,.8,st.porchColor)
  }
  if(st.porch==='slats')for(let x=-W/2-.9;x<=W/2+.9;x+=.3)box(u+x,level+3.34,-.75,.09,floor-3.4,.16,0x3a3532)
  for(const s of [-1,1]){
    box(u+s*1.25,level+3.18,-2.05,.42,.04,.42,0xffe2a6,'lamp')
    box(u+s*(W/2+.72),level+2.05,-.66,.16,.42,.14,0xffe6b4,'lamp')
  }
  box(u,level+3.56,-.64,3,.56,.08,0x39424a)
  box(u,level+3.69,-.69,2.4,.28,.03,0xf3e8cf,'lamp')
  glow(u,level+2.9,-2,6,0xffc679)
  glow(u,top+.06,-2.1,6.4,0xffb663,1)
  if(bridgeFloor!==undefined)return
  // Flight down the slope until the treads meet the terrain.
  let y=top,z=-depth,k=0
  while(k<40){
    const g=max(ground(u-W/2,z-.32),ground(u,z-.32),ground(u+W/2,z-.32))
    if(y-.165<g+.04)break
    y-=.165
    const foot=min(g,y)-.7
    box(u,foot,z-.16,W+.5,y-foot,.33,k%2?0xd5cbbb:0xcbc0ae)
    box(u,y,z-.035,W+.44,.012,.05,0xa39784)
    for(const s of [-1,1])box(u+s*(W/2+.42),foot,z-.16,.32,y+.24-foot,.34,0xb3a998)
    z-=.32;k++
  }
  if(k>1)for(const s of [-1,1]){
    const x=u+s*(W/2+.2)
    tube([x,top+.92,-depth+.1],[x,y+.92,z+.2],.035,0x4f5a5c,6)
    for(const [q,h] of [[-depth+.1,top],[z+.2,y]])cyl(x,h,q,.03,.92,0x4f5a5c,6)
  }
}
function pane(x,y,z,w,h,c){
  box(x,y,z,w,h,.095,c,rand()<.46?'windows':'solid')
}
function roofTech(x,y,z,w){
  box(x,y,z,w,.24,2.4,0x77736b)
  for(let i=0;i<Math.floor(w/1.6);i++){
    const a=x-w*.5+1+i*1.6
    box(a,y+.24,z,1.38,1.1,1.82,0xc1c5bc)
    cyl(a,y+1.34,z,.5,.07,slate,12)
    cyl(a,y+1.41,z,.22,.03,0xbfc3ba,8)
    for(let j=0;j<3;j++)box(a,y+.5+j*.2,z-.922,.97,.07,.04,0x737a79)
  }
}
function sign(x,y,z,ang){
  const letters={D:['1110','1001','1001','1001','1110'],O:['0110','1001','1001','1001','0110'],
    N:['1001','1101','1111','1011','1001'],G:['0111','1000','1011','1001','0111'],
    U:['1001','1001','1001','1001','0110'],K:['1001','1010','1100','1010','1001']}
  local(x,y,z,ang,()=>{
    for(const a of [-6,-3,0,3,6])box(a,0,0,.1,2.7,.12,slate)
    for(let i=0;i<4;i++)box(0,.77+i*.53,0,14.6,.066,.12,slate)
    Array.from('DONGGUK').forEach((l,j)=>letters[l].forEach((row,i)=>Array.from(row).forEach((v,k)=>{
      if(v==='1')box(5.1-(j*5+k)*.34,2.22-i*.34,-.18,.35,.35,.23,cream,'lamp')
    })))
    for(let i=-2;i<=2;i++)tube([-5.05,1,-.2],[-5.05+i*.72,2.91-i*i*.29,-.2],.35,0xe67017,6,.03,'lantern')
  })
}
// Roof treatments of the lower wings: a planted deck, a field of solar panels, or glazed roof lights.
const within=(x,z,pts,m)=>[[0,0],[-m,0],[m,0],[0,-m],[0,m]].every(([a,b])=>inside(x+a,z+b,pts))
const extent=pts=>{const X=pts.map(p=>p[0]),Z=pts.map(p=>p[1]);return [min(...X),max(...X),min(...Z),max(...Z)]}
// Concrete pavers over the roof membrane, in a grid square to the longest edge, with drains
// and vent stacks between them.
function roofPavers(pts,top,c){
  let ang=0,best=0
  pts.forEach(([x,z],i)=>{const [a,b]=pts[(i+1)%pts.length],L=hypot(a-x,b-z);if(L>best){best=L;ang=Math.atan2(b-z,a-x)}})
  const C=cos(ang),S=sin(ang),U=pts.map(([x,z])=>x*C+z*S),V=pts.map(([x,z])=>z*C-x*S),g=2.4
  const at=(u,v)=>[u*C-v*S,u*S+v*C]
  for(let u=min(...U)+.8;u+g<max(...U)-.6;u+=g)for(let v=min(...V)+.8;v+g<max(...V)-.6;v+=g){
    const q=[at(u+.03,v+.03),at(u+g-.03,v+.03),at(u+g-.03,v+g-.03),at(u+.03,v+g-.03)]
    if(!q.every(([x,z])=>inside(x,z,pts)))continue
    quad(...q.map(([x,z])=>P(x,top+.025,z)),tone(c,rand(.92,1.08)))
  }
  for(let k=0;k<10;k++){
    const x=rand(min(...pts.map(p=>p[0])),max(...pts.map(p=>p[0]))),z=rand(min(...pts.map(p=>p[1])),max(...pts.map(p=>p[1])))
    if(!within(x,z,pts,1.5))continue
    if(k%2)cyl(x,top,z,.2,.08,0x4e5357,8)
    else{cyl(x,top,z,.08,.75,0x9a9d99,6);cyl(x,top+.75,z,.16,.12,0x9a9d99,6)}
  }
}
function roofGarden({pts,top}){
  slab(pts,top,.3,0x86755f,0x62794a)
  const [x0,x1,z0,z1]=extent(pts),long=x1-x0>z1-z0
  // A paved walk down the middle with benches, and planting either side in autumn colour.
  for(let t=0;t<1;t+=.02){
    const x=long?x0+(x1-x0)*t:(x0+x1)/2,z=long?(z0+z1)/2:z0+(z1-z0)*t
    if(within(x,z,pts,1.3))box(x,top+.3,z,long?(x1-x0)*.02+.02:1.6,.03,long?1.6:(z1-z0)*.02+.02,0xc9bfae)
  }
  for(let k=0;k<70;k++){
    const x=rand(x0,x1),z=rand(z0,z1),r=rand(.45,1.05)
    if(!within(x,z,pts,r+.5)||(long?abs(z-(z0+z1)/2):abs(x-(x0+x1)/2))<1.4)continue
    orb(x,top+.3,z,r,r*rand(.6,.9),r,pick([0x5b7a3c,0x6f8a42,0x4d6a35,0xa8742f,0x9b4a2b,0xc39a3a]),7)
  }
  for(let k=0;k<4;k++){
    const t=(k+.5)/4,x=long?x0+(x1-x0)*t:(x0+x1)/2+1.3,z=long?(z0+z1)/2+1.3:z0+(z1-z0)*t
    if(within(x,z,pts,1.6))box(x,top+.3,z,long?1.6:.5,.45,long?.5:1.6,0x8a6a4c)
  }
}
function solarRoof({pts,top}){
  const [x0,x1,z0,z1]=extent(pts)
  for(let z=z0+1.8;z<z1-1;z+=2.5)for(let x=x0+1.4;x<x1-.9;x+=1.06){
    if(!within(x,z,pts,1.2))continue
    const c=tone(0x26364d,rand(.9,1.12))
    quad(P(x-.5,top+1.1,z-.8),P(x+.5,top+1.1,z-.8),P(x+.5,top+.5,z+.75),P(x-.5,top+.5,z+.75),c)
    box(x,top+.05,z+.55,1.04,.5,.1,0x8d9396)
    box(x,top+.05,z-.65,1.04,1.06,.1,0x8d9396)
  }
}
function roofLights({pts,top}){
  const [x0,x1,z0,z1]=extent(pts),long=x1-x0>z1-z0,count=max(1,Math.floor((long?x1-x0:z1-z0)/22))
  for(let k=0;k<count;k++){
    const t=(k+.5)/count,x=long?x0+(x1-x0)*t:(x0+x1)/2,z=long?(z0+z1)/2:z0+(z1-z0)*t
    if(!within(x,z,pts,3.6))continue
    box(x,top,z,6.4,.55,5.2,cream)
    box(x,top+.55,z,5.8,1.5,4.6,0x7aa3ac,'windows')
    for(let i=-2;i<=2;i++)box(x+i*1.45,top+.55,z,.08,1.55,4.66,0xe8e2d4)
    box(x,top+2.05,z,6.1,.16,4.9,0xe8e2d4)
  }
}
function campusBlock(name,n,pts){
  group(name)
  if(name==='상록원 학생식당')return sangnokwon(pts)
  if(name==='남산학사')return namsan(pts)
  const X=pts.map(p=>p[0]),Z=pts.map(p=>p[1]),cx=(max(...X)+min(...X))/2,cz=(max(...Z)+min(...Z))/2
  const low=min(...pts.map(p=>grade(...p))),high=max(...pts.map(p=>grade(...p)))
  const isMain=name==='본관',law=name==='법학관'||name==='만해관',lib=name==='중앙도서관'
  const social=name==='사회과학관.경영관'
  const glass=isMain||law||lib||social||name==='다향관'||name==='신공학관'
  if(law||lib||name==='과학관')n=4
  if(isMain)n=5
  if(name.startsWith('카페'))n=1
  const floor=isMain?4.16:name==='체육관'?5.7:glass?4.14:3.63
  const hillside=high-low>5
  const y0=(isMain?6.94:lib||law?15.25:name==='신공학관'?-10.6:social?-4.4:hillside?.26*high+.74*low:high+.2)
  const blocks=parts(name,n,pts).map(b=>({...b,top:y0+b.n*floor}))
  const top=max(...blocks.map(b=>b.top))
  const blockAt=(x,z)=>blocks.find(b=>inside(x,z,b.pts))
  const topAt=(x,z)=>(blockAt(x,z)||{top}).top
  for(const b of blocks)b.style=styleOf(name,b.style)
  const style=blocks[0].style,wall=style.wall,trim=style.trim
  for(const b of blocks)slab(b.pts,low-5,b.top-low+5,b.style.wall,b.style.roof)
  let area=0
  pts.forEach(([x,z],i)=>{const [a,b]=pts[(i+1)%pts.length];area+=x*b-a*z})
  const sites=doorSites(name,pts,area),doors=[]
  levels.set(name,{y0,floor})
  for(const [i,list] of sites){
    const [x,z]=pts[i],[a,b]=pts[(i+1)%pts.length],ang=Math.atan2(b-z,a-x)+(area<0?PI:0)
    for(const [u,bridgeFloor] of list)doors.push({x:(x+a)/2+u*cos(ang),z:(z+b)/2+u*sin(ang),bridgeFloor})
  }
  for(const [x,z,plate] of extraDoors[name]||[])doors.push({x,z,plate})
  const entries=[]
  let named=false
  for(const block of blocks){
    const q=block.pts,n=block.n,st=block.style
    for(let i=0;i<q.length;i++){
      const [x,z]=q[i],[a,b]=q[(i+1)%q.length],L=hypot(a-x,b-z)
      if(L<.35)continue
      const ang=Math.atan2(b-z,a-x)+(area<0?PI:0),mx=(x+a)/2,mz=(z+b)/2
      // A face shared with a wing behind it shows only the storeys that rise above that wing;
      // one facing an open recess is glazed as the recess is.
      const next=blocks.find(o=>o!==block&&inside(mx+sin(ang)*.6,mz-cos(ang)*.6,o.pts))
      const nb=next?next.n:0,face=next&&next.open?{...st,...st.recess}:st
      if(nb>=n)continue
      local(mx,y0,mz,ang,()=>{
        box(0,n*floor-.15,0,L+.15,.7,.49,st.trim)
        box(0,n*floor+.55,0,L+.18,.09,.58,slate)
        // Where the ground falls away below the main floor, the storeys under it are
        // dressed as the rest of the face; the plinth only fills what is left at the foot.
        const faceGround=lib?min(grade(x,z),grade(a,b),grade(mx,mz)):grade(mx,mz),below=!nb&&L>=2.2?Math.floor(max(0,y0-faceGround-.6)/floor):0
        if(!nb)box(0,low-y0-1,0,L,.91+y0-low-below*floor,.29,0x9e9482)
        if(L<2.2)return
        if(below)local(0,-below*floor,0,0,()=>facade({...face,top:undefined,base:undefined},L,0,below,floor))
        facade(face,L,nb,n,floor)
        if(!nb&&st.canopy&&L>10){
          box(0,floor-.42,-st.canopy/2,L,.42,st.canopy,st.trim)
          for(let k=-L/2+2.5;k<L/2-1;k+=6)box(k,-.4,-st.canopy+.35,.34,floor-.02,.34,st.trim)
        }
        if(nb)return
        // Doors mapped on the whole footprint open from whichever wing holds that stretch of wall.
        const ground=(lu,lz)=>{const [gx,gy,gz]=P(lu,0,lz);return grade(gx,gz)-gy}
        const room=max(0,L/2-3.2)
        for(const d of doors){
          if(d.used)continue
          const dx=d.x-mx,dz=d.z-mz,u=dx*cos(ang)+dz*sin(ang)
          if(abs(dx*sin(ang)-dz*cos(ang))>.3||abs(u)>L/2+.01)continue
          d.used=true
          const du=clamp(u,-room,room)
          doorway(du,floor,n,ground,st,d.bridgeFloor)
          // A door that carries its own sign (문화관's theatre) is lettered whatever else is.
          if(d.bridgeFloor===undefined&&(d.plate||!named)&&!lib){if(!d.plate)named=true;nameplate(d.plate||name,du,floor,n,ground,st)}
          if(d.bridgeFloor===undefined)entries.push({x:mx+du*cos(ang),z:mz+du*sin(ang),nx:sin(ang),nz:-cos(ang)})
        }
      })
    }
  }
  for(const b of blocks){
    if(b.roof==='garden')roofGarden(b)
    if(b.roof==='solar')solarRoof(b)
    if(b.roof==='lantern')roofLights(b)
    if(!b.roof&&!b.open&&b.n)roofPavers(b.pts,b.top,b.style.roof)
  }
  if(!isMain&&!lib&&!law&&name!=='다향관'&&name!=='체육관')for(let k=0;k<6;k++){
    const x=rand(min(...X),max(...X)),z=rand(min(...Z),max(...Z)),b=blockAt(x,z)
    if(!b||b.roof||![[-4,-3],[4,-3],[-4,3],[4,3]].every(([a,c])=>inside(x+a,z+c,b.pts)))continue
    if(!k||k===2){
      box(x,b.top,z,6.4,2.12,5,wall)
      box(x,b.top+2.12,z,6.7,.26,5.4,sill)
      box(x,b.top+.12,z-2.51,1,1.9,.12,slate)
    }else roofTech(x,b.top,z,5.1)
  }
  if(name==='법학관'){
    sign(64,topAt(66,-12)+.6,-12,-PI/2)
    // Glazed stair tower and recessed central entry on the Paljeongdo side.
    box(62.1,y0,-30,2.95,17.6,5,0x5e8892)
    box(62.1,top+1,-30,3.34,.35,5.45,cream)
    for(let i=0;i<12;i++)box(62.1,y0+i*1.48,-30,3,.089,5.08,0xc2ccc9)
    for(let j=0;j<8;j++)roofTech(94,top,-17+j*2.53,9)
    box(114,top,-12,13.2,1.05,17,sill)
    for(let i=0;i<4;i++)roofTech(114,top+1.05,-18+i*3.5,10)
    for(let i=0;i<3;i++)box(70+i*4,topAt(70,-11)+.02,-11,.14,.12,60,0x918779)
  }
  if(name==='만해관'){
    box(95,top,34,7.66,.45,65,0xbbbbae)
    for(let k=0;k<21;k++)roofTech(95,top+.45,4+k*3.04,6.5)
    for(let i=0;i<4;i++){
      box(92,y0+i*floor+.29,70.85,19.68,.32,1.5,cream)
      box(92,y0+i*floor+.48,71.32,19.4,1.13,.22,0x3f768e)
    }
  }
  if(name==='다향관'){
    box(1,top,-63,9,.34,8,0xc8cac1)
    roofTech(1,top+.34,-62,6.6)
    for(let j=0;j<11;j++)box(22,top+.05,-66+j*.95,31,.05,.051,0x716556)
  }
  if(name==='체육관')local(-33,top,-177,-.09,()=>{
    for(let i=-16;i<=16;i++){
      const h=1.9*(1-(i/17)**2)
      box(i,0,0,1,h,43.7,0xe0dfd6)
      box(i,h,0,.11,.06,43.7,0x959a9e)
    }
  })
  if(isMain){
    box(-53,top,-21,20,.74,38.6,0x6f8285)
    for(let i=0;i<25;i++)box(-53,top+.74,-39.5+i*1.51,19.6,.12,1.43,i%2?0x476d91:0x446e90)
    box(-39,top,-20,7,.52,40,0xbcbeb9)
    for(let i=0;i<3;i++)roofTech(-66,top,-30+i*8,4.94)
    for(let i=0;i<5;i++)box(-30+i*.44,14.95,-20,1.4,.66-i*.093,23,trim)
    for(let i=0;i<3;i++){
      cyl(-29,15,-12-i*4,.082,14,0xc5c4bf,8)
      box(-29,27,-13.5-i*4,.08,1.9,3,i===1?0xe96829:cream)
    }
  }
  if(lib)libraryPortal(y0,top,floor)
  if(name==='학생회관')studentUnion(blocks)
  // Keep trees off each entrance and pave a walk to the nearest mapped path or road.
  for(const e of entries){
    const front=[e.x+e.nx*4.2,e.z+e.nz*4.2]
    exclude([[e.x,e.z],[e.x+e.nx*10,e.z+e.nz*10]],5.5)
    let best=null
    for(const w of walks)for(let i=1;i<w.length;i++){
      const [a,b]=w[i-1],[c,d]=w[i],dx=c-a,dz=d-b,L2=dx*dx+dz*dz||1
      const t=clamp(((front[0]-a)*dx+(front[1]-b)*dz)/L2),q=[a+dx*t,b+dz*t],dist=hypot(q[0]-front[0],q[1]-front[1])
      if(!best||dist<best.dist)best={q,dist}
    }
    if(!best||best.dist<2.5||best.dist>45)continue
    const blocked=buildings.some(([, ,q])=>{for(let t=.1;t<=1;t+=.05)if(inside(front[0]+(best.q[0]-front[0])*t,front[1]+(best.q[1]-front[1])*t,q))return true;return false})
    if(!blocked)walkway([[e.x+e.nx*2.4,e.z+e.nz*2.4],best.q],2.6)
  }
}
// The library's entry court at its north-east corner, as street view shows it: a square stone
// pier at the corner, a deep stone beam with an oval oculus over the recessed glass wall, the
// white steel pergola running back along the roof, and sloped glass roof lights at the foot of
// the east wall.
function libraryPortal(y0,top,floor){
  group('중앙도서관')
  const stone=0xe2d9c7,joint=0xc6bca8,white=0xf2f3ef
  box(-48.4,y0-.5,32.45,2.7,top-y0+2.1,2.7,stone)
  for(let y=y0+1.2;y<top+1.5;y+=1.2)box(-48.4,y,32.45,2.76,.035,2.76,joint)
  const beamY=y0+2.25*floor,beamH=3.3,ring=[]
  for(let i=0;i<32;i++){const t=-i/32*PI*2;ring.push([-50.5+1.75*cos(t),38.4+2.7*sin(t)])}
  slab([[-54,33.8],[-47.05,33.8],[-47.05,43],[-54,43]],beamY,beamH,stone,0xcfc6b4,undefined,[ring])
  for(const y of [beamY+1.1,beamY+2.2])box(-50.5,y,38.4,7.02,.035,9.24,joint)
  local(-47.04,beamY+1.08,38.4,PI/2,()=>lettering('중앙도서관',0,0,0,1.06,0x423c34))
  for(let i=0;i<8;i++){const t=i/8*PI*2;box(-50.5+2.6*cos(t),beamY-.03,38.4+3.6*sin(t),.3,.04,.3,0xffe6b8,'lamp')}
  glow(-50.5,beamY-.6,38.4,7,0xffcf8a)
  // Granite forecourt between the entry and the road, edged with stone bollards.
  slab([[-47.2,28.6],[-40.6,28.6],[-40.6,47],[-54,47],[-54,43.2],[-47.2,43.2]],y0-.8,.83,0xcfc6b6,0xd6cec0)
  for(let z=29.8;z<47;z+=1.2)box(-47.6,y0+.03,z,13,.006,.04,0xb7ad9c)
  for(let x=-53.4;x<-40.6;x+=1.2)box(x,y0+.03,38,.04,.006,18,0xb7ad9c)
  for(let z=29.6;z<46.6;z+=1.9)if(z<35||z>40.5)box(-41.1,y0+.03,z,.42,.58,.42,0xd9d1c2)
  box(-42.8,y0+.03,30.3,.5,2.1,.9,0xd2c9b9)
  box(-42.8,y0+1.2,30.74,.36,.8,.03,0x3d4a4c)
  for(const z of [45.2,31.5])box(-45.6,y0+.03,z,2.4,.62,1.6,0xbfb6a6),orb(-45.6,y0+.65,z,2,1,1.3,0x5d7a3d,6)
  // Pergola: two white girders from the pier top back along the east roof edge, with ribs.
  const py=top+1.6
  for(const x of [-48.6,-52.6])box(x,py,55,.3,.45,46,white)
  for(let z=33;z<78;z+=1.5)box(-50.6,py+.45,z,4.4,.22,.14,white)
  for(let z=48;z<78;z+=9)for(const x of [-48.6,-52.6])box(x,top,z,.22,1.6,.22,white)
  // Sloped glass roof lights over the lower floor, along the foot of the east wall.
  local(-47.1,y0,31.1,Math.atan2(66,1.8),()=>{
    box(39,0,-1.6,50,.62,3.3,0xb4ad9f)
    quad(P(14,1.75,-.05),P(64,1.75,-.05),P(64,.68,-3.15),P(14,.68,-3.15),0x86b8b1,'windows')
    for(let x=14;x<=64;x+=2)tube([x,1.8,-.05],[x,.72,-3.15],.045,0x4c5559,4)
    tube([14,.72,-3.15],[64,.72,-3.15],.06,0x4c5559,4)
  })
  // Two glazed ridges down the roof, as the satellite shows.
  for(const [z,d] of [[47.5,21],[74.5,17]]){
    box(-75,top,z,3.8,.35,d+.6,0xd9d4c7)
    box(-75,top+.35,z,3.2,.9,d,0x8fbdb8,'windows')
  }
  for(let i=0;i<3;i++)roofTech(-80,top,40+i*3,6)
}
function myeongjin(){
  group('명진관')
  local(13,15.23,48,0,()=>{
    const ash=0xb9aea0,dark=0x424959,rim=0xe1d0b7
    function masonry(w,d,h,kind){
      box(0,-.5,0,w,h+.5,d,ash)
      box(0,0,0,w+.28,.66,d+.3,0x91816f)
      box(0,h-.27,0,w+.43,.36,d+.43,rim)
      box(0,h+.09,0,w+.26,.11,d+.26,slate)
      for(let s of [-1,1]){
        local(0,0,-s*d/2,s===1?0:PI,()=>face(w,h,kind))
        local(s*w/2,0,0,s*PI/2,()=>face(d,h,'side'))
      }
    }
    // Staggered granite courses made of individual faces. Give these a local
    // pattern so changing a wall does not randomize the trees across campus.
    function courses(w,h,z){
      for(let j=0;j<h/.31;j++){
        const y=.31*j
        for(let i=0;i<w/.85+1;i++){
          const l=Math.max(0,i*.85-(j%2)*.425),r=Math.min(w,(i+1)*.85-(j%2)*.425)
          if(r-l<.035)continue
          const x=l-w/2,u=r-w/2-.013,t=min(h,y+.3)
          quad(P(x,y,z),P(x,t,z),P(u,t,z),P(u,y,z),tone(0xbdb5aa,1+.087*sin(i*71+j*513)))
        }
      }
    }
    function face(w,h,kind){
      courses(w,h,-.038)
      const end=kind==='end',wing=kind==='wing'
      const n=wing?6:end?3:Math.max(1,Math.floor(w/4.2))
      const step=(w-1.6)/n
      for(let i=0;i<n;i++){
        // A central triplet and two single lights in each gabled end.
        const x=end?(i-1)*3.72:(i-(n-1)/2)*step
        const k=end&&i!==1?1:3,ww=end?1.19:(step-1.1)/k
        const width=ww*k
        for(let j=0;j<3;j++){
          const y=.98+j*4.07
          box(x,y-.08,-.062,width+.14,2.64,.092,0x736b61)
          for(let m=0;m<k;m++){
            const u=x+(m-(k-1)/2)*ww
            pane(u,y,-.135,ww-.17,2.45,tone(dark,rand(.8,1.38)))
            for(const dy of [.72,1.65])box(u,y+dy,-.2,ww-.09,.06,.07,0x232c35)
            for(const side of [-1,1])box(u+side*(ww/2-.08),y,-.19,.045,2.46,.07,0x24282a)
            if(m<k-1)box(u+ww/2,y-.07,-.159,.145,2.63,.304,ash)
          }
          for(const side of [-1,1])box(x+side*(width/2+.045),y-.09,-.14,.15,2.65,.27,ash)
          box(x,y-.19,-.16,width+.39,.14,.38,0xd1c7bb)
          box(x,y+2.47,-.14,width+.37,.13,.29,ash)
        }
        if(wing&&i>0&&i%2===0){
          cyl(x-step/2,.12,-.2,.085,h-.04,0x7c7c73,8)
          for(let j=0;j<5;j++)box(x-step/2,1+j*2.55,-.16,.22,.074,.3,0x928d81)
        }
      }
    }
    for(const s of [-1,1]){
      local(s*17.7,0,8.72,0,()=>{
        masonry(26.4,11.45,13,'wing')
        box(0,13.2,0,26.45,.12,11.45,0x668478)
        for(let j=0;j<13;j++)box(-12+j*2,13.32,0,.08,.06,11.4,0x536f68)
        box(0,13.34,.96,25.84,.17,.29,0x89968a)
      })
      local(s*36.45,0,10.25,0,()=>{
        masonry(11.1,23.3,13.6,'end')
        for(const z of [-11.65,11.65]){
          tri(P(-5.8,13.6,z),P(0,17,z),P(5.8,13.6,z),ash)
          for(let k=-1;k<=1;k++){
            box(k*.73,14.23,z,.67,1.26,.18,rim)
            box(k*.73,14.35,z,.48,1.05,.21,0x293335)
          }
        }
        for(const k of [-1,1]){
          const a=Math.atan2(3.4,5.8)
          const beam=(z,d,h,c,y=15.3)=>{
            const x=k*3
            const p=(l,t,b)=>P(x+cos(a)*l+k*sin(a)*t,y-k*sin(a)*l+cos(a)*t,z+b)
            const v=(l,t,b)=>p(l*3.56,t*h,b*d/2)
            const A=v(-1,0,-1),B=v(1,0,-1),C=v(1,0,1),D=v(-1,0,1)
            const E=v(-1,1,-1),F=v(1,1,-1),G=v(1,1,1),H=v(-1,1,1)
            for(const f of [[E,H,G,F],[A,E,F,B],[D,C,G,H],[A,D,H,E],[B,F,G,C]])tri(...f.slice(0,3),c),tri(f[2],f[3],f[0],c)
          }
          beam(0,24.15,.34,0x47585b)
          for(const j of [-1,1])beam(j*12.11,.35,.56,rim)
          for(let j=0;j<26;j++)beam(-11.5+j*.92,.065,.4,0x62707a)
        }
      })
    }
    box(0,0,7.5,9.4,22,17,0xb7aa9a)
    for(const s of [-1,1]){
      for(const x of [2.85,4.26]){
        box(s*x,0,-1.27,1.06,21.9,.84,ash)
        box(s*x,0,-1.51,1.38,3.3,1.22,stone)
        box(s*x,3.3,-1.51,1.47,.35,1.24,rim)
      }
      local(s*3.42,0,-1.705,0,()=>courses(2.66,21.91,0))
      local(s*4.82,0,7.5,s*PI/2,()=>courses(17,21.95,0))
      box(s*.97,5.25,-1.05,1.74,14.2,.2,slate,'windows')
      box(s*.97,5.25,-1.22,.072,14.2,.12,0x202c32)
      for(let k=-2;k<=2;k++)box(s*.97+k*.35,19.55,-1.34,.28,.95,.73,ash)
      box(s*.97,19.39,-1.36,1.86,.16,.84,rim)
      box(s*3.43,14.15,-1.8,2.61,.2,.29,rim)
      for(let j=0;j<15;j++)box(s*.97,5.24+j,-1.18,1.72,.085,.12,0x202c32)
      for(let j=0;j<4;j++){
        const z=2.7+j*3.6
        box(s*4.83,14,z,.16,4,1.39,slate)
        for(let i=0;i<4;i++)box(s*4.91,14+i,z,.16,.095,1.39,0x242728)
        box(s*4.86,13.74,z,.29,.27,1.72,rim)
      }
      for(let j=0;j<4;j++){
        box(s*3.42,4.04+j*4.02,-1.75,.18,.28,.23,0x918a7c)
      }
      for(let j=0;j<10;j++)box(s*4.42,22,.1+j*1.7,.62,.68,1,ash)
    }
    for(const x of [-2,0,2])box(x,5,-1.16,.23,14.73,.43,rim)
    box(0,0,-1.19,4.1,3.35,.21,0x322d2b)
    for(let i=0;i<16;i++){
      const a=i*PI/16,b=(i+1)*PI/16,p=(r,t)=>[r*cos(t),3.33+r*sin(t)*.83,-1.36]
      tri(P(0,3.3,-1.33),P(...p(2,a)),P(...p(2,b)),0x322d2b)
      tube(p(2.15,a),p(2.15,b),.21,rim,6)
    }
    // Align the door threshold with the eighth tread and bridge to the facade.
    box(0,0,-1.44,10.95,1.125,1.39,cream)
    for(const s of [-1,1]){
      pane(s*.78,1.125,-1.41,1.5,2.22,0x65402a)
      box(s*.78,1.56,-1.47,1.22,1.62,.048,0x39505c,'windows')
      box(s*.78,2.33,-1.51,1.23,.085,.07,0x5b3926)
      tube([s*.27,1.85,-1.57],[s*.27,2.42,-1.57],.034,0xb59961,8)
      box(s*1.66,1.125,-1.51,.18,2.36,.25,0x59422e)
      box(s*3.21,2.05,-2.16,1.35,1.14,.085,0x584831)
      for(let i=0;i<6;i++)box(s*3.21,2.2+i*.132,-2.21,i===5?.6:1,.032,.016,0xd0b785)
    }
    for(let k=1;k<8;k++){
      const a=k*PI/8
      tube([0,3.35,-1.52],[1.95*cos(a),3.35+1.58*sin(a),-1.52],.036,0x785d42)
    }
    box(0,3.24,-1.51,3.96,.14,.18,0x775336)
    for(let j=0;j<8;j++)box(0,.111+j*.145,-6.32+j*.52,10.95,.012,.058,0xc9bfad)
    box(0,21.18,7.5,9.77,.36,17.72,rim)
    box(0,22,7.5,9.42,.1,17,0x736f6a)
    for(const z of [-.56,15.55])for(let j=-3;j<=3;j++)box(j*1.39,22,z,.93,.81,1,ash)
    for(const x of [-2.4,2.4])box(x,22.08,7.5,.12,.14,14,0x4b5156)
    for(let j=0;j<7;j++)box(0,22.08,1.1+j*2.15,5,.12,.13,0x555e67)
    for(let i=0;i<8;i++)box(0,-.16,-5.82+i*.52,11,.27+i*.145,1.04,cream)
    for(const s of [-1,1]){
      box(s*6.2,0,-3.6,1.45,1.42,5.04,stone)
      cyl(s*6.2,1.42,-5.4,.41,1,0x605949,8,.27)
      cyl(s*6.2,2.42,-5.4,.38,.68,0xffe6a2,8,.45,'lamp')
    }
    glow(0,3,-3,9,0xffb449)
  })
}
// The Jeonggak footbridge: a gently sloping deck from the Manhae Hall walk to Hyehwa Hall.
function footbridge(){
  group('정각교')
  for(const pts of bridges){
    const [x,z]=pts[0],[a,b]=pts.at(-1),L=hypot(a-x,b-z)
    const end=levels.get('혜화관'),y0=grade(x,z)+.26
    const y1=end?end.y0+bridgeFloors['혜화관']*end.floor:grade(a,b)+.26
    traceRoute([[x,y0,z],[a,y1,b]])
    const len=L-2.1,n=Math.ceil(len/1.6),h=t=>y0+(y1-y0)*t/len
    exclude([[x,z],[a,b]],2.4)
    local(x,0,z,Math.atan2(b-z,a-x),()=>{
      for(let i=0;i<n;i++){
        const t0=i*len/n,t1=(i+1)*len/n,A=h(t0),B=h(t1)
        const strip=(y,s0,s1,c)=>quad(P(t0,A+y,s0),P(t1,B+y,s0),P(t1,B+y,s1),P(t0,A+y,s1),c)
        strip(0,-1.45,1.45,0xcdc4b4)
        strip(-.62,-1.45,1.45,0x8f887c)
        for(let k=-2;k<=2;k++)strip(.004,k*.5-.02,k*.5+.02,0xb3a998)
        for(const s of [-1,1]){
          quad(P(t0,A-.62,s*1.45),P(t1,B-.62,s*1.45),P(t1,B+.14,s*1.45),P(t0,A+.14,s*1.45),0xe9e4d9)
          quad(P(t0,A+.14,s*1.36),P(t1,B+.14,s*1.36),P(t1,B+1.08,s*1.36),P(t0,A+1.08,s*1.36),0x86a8ac)
        }
      }
      for(const s of [-1,1]){
        tube([0,y0+1.12,s*1.36],[len,y1+1.12,s*1.36],.05,0xc3c7c4,6)
        for(let i=0;i<=n;i++){const t=i*len/n;cyl(t,h(t)+.12,s*1.36,.032,1,0x5f686a,5)}
        for(let i=1;i<n;i+=2)box(i*len/n,h(i*len/n)+.15,s*1.3,.12,.08,.12,0xffe3ad,'lamp')
      }
      for(const t of [len*.36,len*.72]){
        const [gx,,gz]=P(t,0,0),g=grade(gx,gz)
        if(h(t)-.62>g+.2)box(t,g-.6,0,.7,h(t)-g,1.6,0xb8b1a4)
      }
      glow(len/2,h(len/2)+.3,0,7,0xffcf8a,1)
    })
  }
}
export function architecture(){
  for(const [name,n,pts] of buildings){
    if(['명진관','동국대종각','정각원'].includes(name))continue
    campusBlock(name,n,pts)
  }
  myeongjin()
  footbridge()
}
