import {local,box,slab,cyl,tone,rand,pick,glow,max,min,hypot,cos,sin,PI,tau} from './mesh.js'
import {grade,inside,exclude} from './land.js'

// 상록원, the student restaurant behind 과학관, from the Kakao skyview, its roadview and the
// school's photograph. A drum of bare board-marked concrete on the foot of 남산: stacked
// curved balconies with solid parapets round its south and east, a white eave round the
// planted roof, and a ribbed canopy over the court on its north, where the second-floor
// cafeteria opens towards 과학관. The food court below opens east towards the sports ground,
// a service block with plant on its roof holds the west, and the open spiral stair climbs
// round a column at the north-east corner.
const concrete=0xbcb7ad,light=0xd3cfc6,white=0xe8e6df,glassC=0x34434a,frame=0x5f6568
export const sangnokFloor=3.85,sangnokBase=19.5-3.85
export function sangnokwon(pts){
  const y0=sangnokBase,F=sangnokFloor,n=3,top=y0+n*F,court=y0+F
  let area=0
  pts.forEach(([x,z],i)=>{const [a,b]=pts[(i+1)%pts.length];area+=x*b-a*z})
  const low=min(...pts.map(p=>grade(...p)))
  slab(pts,low-4,top-low+4,concrete,0x6f7344)
  const edges=pts.map(([x,z],i)=>{
    const [a,b]=pts[(i+1)%pts.length],ang=Math.atan2(b-z,a-x)+(area<0?PI:0)
    return {i,x,z,a,b,L:hypot(a-x,b-z),ang,mx:(x+a)/2,mz:(z+b)/2,nx:sin(ang),nz:-cos(ang)}
  })
  const south=e=>e.i>=2&&e.i<=10,north=e=>e.i>=14&&e.i<=20,west=e=>e.i<=1||e.i===21
  for(const e of edges){
    if(e.L<.4)continue
    local(e.mx,y0,e.mz,e.ang,()=>{
      const L=e.L
      box(0,low-y0-1,0,L+.05,1+y0-low,.32,0xa8a296)
      if(west(e)){
        // Board-marked concrete with its tie holes, a high window band and a loading bay.
        for(let j=0;j<n;j++)box(0,j*F+F-.04,-.02,L,.04,.04,0xa7a297)
        for(let y=.5;y<n*F-.3;y+=.9)for(let u=-L/2+.4;u<L/2-.2;u+=.6)box(u,y,-.02,.07,.07,.02,0x8e897f)
        for(let u=-L/2+1.2;u<L/2-1;u+=1.9)box(u,n*F-1.6,-.03,1.5,.9,.06,glassC,'windows')
        if(e.i===0){
          box(-3,0,-.06,3.4,3,.1,0xd8d2bf)
          box(-3,3.1,-.7,4.4,.16,1.5,light)
          for(const u of [3,6.5,10])box(u,1.8,-.45,.9,.75,.6,0xcfd2cf)
        }
        return
      }
      if(e.i>=11&&e.i<=13)return
      for(let j=0;j<n;j++){
        const y=j*F
        // Recessed glazing in long bands between the slab edges.
        box(0,y,-.02,L+.05,.95,.34,concrete)
        box(0,y+.95,.05,L+.05,F-1.45,.1,glassC,rand()<.5?'windows':'solid')
        for(let u=-L/2;u<=L/2;u+=1.6)box(u,y+.95,-.06,.07,F-1.45,.1,frame)
        box(0,y+F-.5,-.02,L+.05,.5,.34,concrete)
      }
      if(south(e)){
        // Balconies whose depth swells and narrows from bay to bay, as the photograph shows.
        for(let j=1;j<=n;j++){
          const d=j===n?1.9:1.15+.55*sin(e.i*1.1+j*1.7),y=j*F,c=j===n?white:concrete
          box(0,y-.28,-d/2,L+.6,.28,d,c)
          box(0,y,-d+.09,L+.6,j===n?.85:1.05,.18,j===n?white:light)
          box(0,y+(j===n?.85:1.05),-d+.09,L+.62,.06,.24,j===n?0xf2f0ea:0xdcd8cf)
        }
        if(e.i%3===0)for(const u of [-L/4,L/4])cyl(u,-.1,-1.4,.22,F-.3,light,10)
      }
      if(north(e)){
        // The court's ribbed canopy: white ribs from the second-floor head out to a curved
        // beam on slender columns.
        const ribs=max(1,Math.round(L/2.4))
        for(let k=0;k<ribs;k++){
          const u=-L/2+(k+.5)*L/ribs
          box(u,F+3.25,-2.6,.16,.3,5.2,white)
          box(u,F+3.55,-1.6,.12,.18,3,white)
        }
        box(0,F+3.05,-5.2,L*1.3+.2,.5,.3,white)
        box(0,F+3.48,-5.2,L*1.3+.2,.08,.36,0xf3f1ec)
        if(e.i%2===0)cyl(0,F-.05,-5.2,.14,3.1,white,10)
        box(0,F+3.35,-2.6,L*1.15,.03,5,0xbcd3d4)
      }
    })
  }
  // The court under the canopy, paved at the cafeteria floor.
  const ring=edges.filter(north)
  const outer=ring.map(e=>[e.x+e.nx*5.4,e.z+e.nz*5.4]).concat([[ring.at(-1).a+ring.at(-1).nx*5.4,ring.at(-1).b+ring.at(-1).nz*5.4]])
  const inner=ring.map(e=>[e.x,e.z]).concat([[ring.at(-1).a,ring.at(-1).b]])
  const courtPts=outer.concat(inner.reverse())
  slab(courtPts,min(...courtPts.map(p=>grade(...p)))-1.5,court-min(...courtPts.map(p=>grade(...p)))+1.5,0xb3ab9c,0xcdc4b4)
  exclude(courtPts,1,true)
  // Doors: the cafeteria from the court, the food court from the east.
  for(const [e,y,w] of [[edges[17],court,6],[edges[7],y0,5]]){
    local(e.mx,y,e.mz,e.ang,()=>{
      box(0,0,-.2,w+1,3.2,.3,frame)
      box(0,.05,-.36,w,2.9,.05,0x5c7f86,'windows')
      for(let u=-w/2;u<=w/2;u+=w/4)box(u,.05,-.4,.06,2.9,.06,0x9aa1a3)
      box(0,3.2,-1.2,w+2.4,.22,2.4,light)
      box(0,3.42,-.5,w-1,.42,.08,0x2f6b3b)
      box(0,3.5,-.55,w-1.6,.26,.03,0xf1eadb,'lamp')
      glow(0,2.6,-1.6,6,0xffc679)
    })
    exclude([[e.mx,e.mz],[e.mx+e.nx*9,e.mz+e.nz*9]],4)
  }
  // The service block's roof: a raised deck with chillers, ducts and a stair hatch.
  const sx=-5.6,sz=137
  box(sx,top,sz,7.6,.9,25,0xc7c2b8)
  for(let k=0;k<4;k++){
    box(sx-1.2,top+.9,sz-9+k*5.2,2.4,1.5,3.6,0xcfd2cf)
    for(const s of [-.8,.8])cyl(sx-1.2+s*.6,top+2.4,sz-9+k*5.2+s,.48,.08,0x494d4f,12)
  }
  box(sx+2.2,top+.9,sz,.9,.8,22,0x9da2a2)
  box(sx+1.8,top+.9,sz+9.5,2.4,2.3,2.6,light)
  // The planted roof: a white eave round the drum, then shrubs and young trees.
  for(let k=0;k<70;k++){
    const x=rand(-1,30),z=rand(118,158)
    if(!inside(x,z,pts)||!inside(x+2,z,pts)||!inside(x-2,z,pts)||!inside(x,z+2,pts)||!inside(x,z-2,pts)||x<sx+4.4)continue
    if(k%4===0){
      cyl(x,top,z,.12,2.2,0x5b4636,6)
      const c=pick([0xc2502c,0xd99b2b,0x9a6a2a,0x6d7b39,0xb3772e])
      cyl(x,top+1.6,z,rand(1,1.5),rand(1.6,2.4),tone(c,rand(.9,1.1)),7,.25)
    }else cyl(x,top,z,rand(.5,.95),rand(.5,.9),tone(pick([0x55703c,0x6c7b3a,0x8f7a35]),rand(.85,1.1)),7,.3)
  }
  // The open spiral stair at the north-east: a round core with a ramp and its solid
  // parapet winding up round it, on slender columns, under a round crown.
  {
    const x=33.2,z=125.5,base=grade(x,z),h=top+1.2-base,R=2.45
    cyl(x,base-1,z,.95,h+1.4,concrete,16)
    for(let k=0;k<6;k++){const t=k/6*tau;cyl(x+cos(t)*(R+.75),base-1,z+sin(t)*(R+.75),.13,h+1,0xc7c2b8,8)}
    const step=.28,rise=F*step/tau
    for(let k=0,y=base+.2;y<base+h;k++,y+=rise){
      const t=k*step
      local(x+cos(t)*R,y,z+sin(t)*R,t+PI/2,()=>{
        box(0,0,0,R*step+.06,.24,1.9,concrete)
        box(0,.24,-.89,R*step+.12,.95,.14,tone(concrete,1.04))
        box(0,1.19,-.89,R*step+.12,.07,.2,0xcfcac0)
      })
    }
    for(let k=0;k<24;k++){
      const t=k/24*tau
      local(x+cos(t)*(R+.9),top+1.6,z+sin(t)*(R+.9),t+PI/2,()=>box(0,0,0,(R+.9)*tau/24+.05,1.3,.22,white))
    }
    cyl(x,top+1.6,z,.3,1.3,light,10)
    exclude([[x-.1,z],[x+.1,z]],5)
  }
}
