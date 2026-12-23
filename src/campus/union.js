import {local,box,cyl,tube,glow,max,min,PI} from './mesh.js'
import {universitySign} from './sign.js'

// 학생회관 as the school photograph shows it from the north: the salmon tower carries an
// overhanging lookout storey under a deep roof slab, an aerial mast stands on the main
// roof beside it, and the name 동국대학교 with the university's flower stands on a steel
// frame at the west end of the roof, facing the slope below.
const steel=0x6f7377
export function studentUnion(blocks){
  const tower=blocks.find(b=>b.n===7),main=blocks.find(b=>b.roof==='garden')
  if(!tower||!main)return
  // The lookout storey and its roof slab over the tower.
  const X=tower.pts.map(p=>p[0]),Z=tower.pts.map(p=>p[1])
  const cx=(min(...X)+max(...X))/2,cz=(min(...Z)+max(...Z))/2,w=max(...X)-min(...X),d=max(...Z)-min(...Z),t=tower.top
  box(cx,t,cz,w+1.6,3.3,d+1.6,0xd8a18a)
  for(const [sx,sz,L,ang] of [[0,-1,w+1.6,0],[0,1,w+1.6,PI],[-1,0,d+1.6,-PI/2],[1,0,d+1.6,PI/2]]){
    local(cx+sx*(w/2+.8),t,cz+sz*(d/2+.8),ang,()=>{
      for(let u=-L/2+.9;u<L/2-.6;u+=1.5)box(u,1,-.05,1.25,1.55,.1,0x3a4d58,'windows')
      box(0,.85,-.08,L,.12,.18,0xe3c3b2)
    })
  }
  box(cx,t+3.3,cz,w+4.6,.7,d+4.6,0xe2d2c4)
  // The dark glazed strip up the tower's north-west face.
  const F=tower.top-main.top,y0=tower.top-7*F
  local(-183.75,y0,-168.45,Math.atan2(-2.3,2.9),()=>{
    box(0,F*.6,-.06,1.7,7*F-F*.9,.14,0x2c3a42,'windows')
    for(let j=1;j<7;j++)box(0,j*F,-.14,1.8,.1,.1,0x55504c)
  })
  box(cx,t+4,cz,w+4.7,.12,d+4.7,0xb7aba0)
  // An aerial mast with two arms on the main roof by the tower.
  const mx=-188.6,mz=-160.5,mt=main.top
  box(mx,mt,mz,1.4,.4,1.4,0xa9a49b)
  cyl(mx,mt+.4,mz,.09,9,steel,6)
  for(const h of [6.5,8.4])box(mx,mt+h,mz,2.2,.06,.06,steel)
  for(const h of [6.5,8.4])for(const s of [-1,1])box(mx+s*1.05,mt+h-.5,mz,.05,.55,.05,steel)
  // The name sign: a steel frame along the north parapet near the west end, its grey
  // letters reading from the east, and the flower at the west end.
  local(-201.6,mt,-168.9,Math.atan2(2.6,28.1),()=>{
    for(const u of [5.4,2.7,0,-2.7,-5.4,-8.1])box(u,0,.3,.11,4.28,.14,steel)
    for(const h of [1.2,2.66,4.12])box(-1.3,h,.3,14.2,.075,.1,steel)
    for(const u of [5.4,0,-5.4])tube([u,0,1.6],[u,3.55,.36],.05,steel,5)
    universitySign(-1.32,3,.24,15.46,.24)
    for(const x of [5.45,3.43,1.41,-.61,-2.63,-6.3])
      glow(x,2.7,-.12,4.5,x<-4?0x914112:0x575048)
  })
}
