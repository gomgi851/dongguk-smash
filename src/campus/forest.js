import * as T from 'three'
import {group,model,local,box,tube,cyl,tone,color,rand,pick,sin,cos,hypot,abs,PI,tau,P} from './mesh.js'
import {grade,allowed,shadows,inside} from './land.js'
import {campus} from './footprints.js'
const trees=new Map()
const reds=[0xb92b12,0xe14416,0xc43d1a,0xbd3215,0xe76d22]
const golds=[0xf9b413,0xffca28,0xe89c14,0xed8023,0xfaba26]
const greens=[0x85902d,0x98a23d,0x75843b,0xb79e35,0x698239]
const pines=[0x27533a,0x254733,0x425f30,0x3d6030]
function treeMesh(kind,detail){
  const pos=[],rgb=[],normals=[]
  let seed=1937
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function foliage(x,y,z,w,h,d,tint){
    const num=detail?22:shrub?9:6
    for(let j=0;j<num;j++){
      const a=noise()*tau,b=noise()*1.8-.78,dx=cos(a)*cos(b),dz=sin(a)*cos(b),dy=sin(b)
      const X=x+w*dx*.91,Y=y+h*dy*.88,Z=z+d*dz*.91
      const s=(.08+noise()*.16)*(detail?1:1.5),v=s*(.73+noise()*.67)
      const k=tint*(.65+.58*(Y-.5)+.48*dy)*(.79+noise()*.53)
      const end=[X+dx*w*.29,Y+h*(v*2.3+dy*.3),Z+dz*d*.29]
      const start=[X-dx*w*.32,Y-v*h*.9,Z-dz*d*.32]
      for(const l of [-1,1]){
        pos.push(...start,...end,X-dz*l*w*s,Y,Z+dx*l*s*d)
        const nx=dx*.84+dz*l*.31,nz=dz*.84-dx*l*.31,ny=.45+dy*.6
        for(let i=0;i<3;i++){
          const t=k*(i===1?1.44:.88)
          rgb.push(t,t,t*.94);normals.push(nx,ny,nz)
        }
      }
    }
  }
  const ico=new T.IcosahedronGeometry(1,0).attributes.position
  const p=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  function tuft(x,y,z,w,h,d,tint){
    const twist=rand(0,tau)
    foliage(x,y,z,w,h,d,tint)
    function point(out,i){
      p.fromBufferAttribute(ico,i)
      const r=1+.19*sin(p.x*15+p.y*46+twist+p.z*182)
      out.set(x+r*w*(p.x*cos(twist)-p.z*sin(twist)),y+p.y*r*h,z+r*d*(p.x*sin(twist)+p.z*cos(twist)))
    }
    for(let i=0;i<ico.count;i+=3){
      point(a,i);point(b,i+1);point(c,i+2)
      const n=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a)).normalize()
      const brightness=rand(.77,1.18)*tint
      for(const v of [a,b,c]){
        const k=brightness*(.63+.47*(v.y-.45)+.45*(v.y-y)/h)
        pos.push(v.x,v.y,v.z);rgb.push(k,k,k*.94)
        normals.push(n.x,n.y,n.z)
      }
    }
  }
  const pine=kind==='pine',shrub=kind==='bush'
  const N=shrub?9:detail?21:10
  for(let i=0;i<N;i++){
    const t=i/N,theta=i*2.4+rand(-.24,.24)
    const width=pine?.29*(1-t*.75):.37*(1-t*t)
    const r=width*rand(.48,.93)
    const x=r*cos(theta),y=.39+t*.57+rand(-.048,.048),z=r*sin(theta)
    const w=width*.53+.055,h=pine?.195:.18
    tuft(x,y,z,w,h,w,rand(.81,1.15))
    if(detail)for(let j=0;j<5;j++){
      let l=rand(0,tau),m=rand(-.6,1.34)
      tuft(x+w*.8*cos(l)*cos(m),y+h*.89*sin(m),z+w*.8*sin(l)*cos(m),w*.44,h*rand(.29,.64),w*.42,rand(.84,1.26))
    }
  }
  // The trunk belongs to the instance, so a felled tree goes down in one piece.
  if(!shrub)for(let i=0;i<6;i++){
    const at=(k,y,r)=>[r*cos(k*tau/6),y,r*sin(k*tau/6)]
    const A=at(i,-.06,.026),B=at(i+1,-.06,.026),C=at(i,.72,.01),D=at(i+1,.72,.01),n=at(i+.5,0,1)
    for(const v of [A,C,B,B,C,D]){pos.push(...v);rgb.push(.1,.11,.13);normals.push(...n)}
  }
  const g=new T.BufferGeometry()
  for(const [key,data] of [['position',pos],['color',rgb],['normal',normals]])g.setAttribute(key,new T.Float32BufferAttribute(data,3))
  g.normalizeNormals()
  return g
}
export function tree(x,z,h,type='mix',ground=grade(x,z),width=1){
  // The game draws every tree with the light mesh to keep the frame rate up.
  const detail=false
  const k=type==='mix'?pick(['red','gold','green','green','pine','pine','red','gold','green']):type
  const bush=type==='bush'
  const c=pick(({red:reds,gold:golds,green:greens,pine:pines,bush:[0x3e5c2c,0x667932,0x526f31]})[k])
  const kind=bush?'bush':k==='pine'?'pine':'broad'
  const id=kind+Number(detail)
  if(!trees.has(id))trees.set(id,{kind,detail,items:[]})
  const y=ground-(bush?.25*h:0)
  const m=new T.Matrix4().makeRotationY(rand(0,tau)).scale(new T.Vector3(h*width*1.09,h,h*width*1.09)).setPosition(x,y,z)
  trees.get(id).items.push([m,tone(c,rand(.81,1.12))])
  shadows.push([x,z,h*width*.63,bush?.42:.67])
}
export function forest(){
  group('가을 숲')
  for(const s of [-1,1]){
    for(let j=0;j<10;j++){
      const x=123+s*rand(8,17),z=rand(62,75)
      tree(x,z,j%3===0?rand(5,8):rand(1.3,3.2),j%3===0?(s>0?'gold':'red'):'bush')
    }
    for(let j=0;j<16;j++)tree(124+s*5+rand(-.65,.65),62+j*.7,rand(1.3,2.4),'bush')
    for(let j=0;j<4;j++)tree(114+j*6,31+s*rand(1,3),rand(6,10),pick(['red','pine','gold']))
  }
  const used=[]
  for(let i=0;i<16500;i++){
    let x=rand(-255,355),z=rand(-267,263)
    if(!allowed(x,z))continue
    // Planted campus trees are kept smaller than the Namsan woods around them, and none
    // leans its crown over a wall, a walk or an entrance.
    const oncampus=inside(x,z,campus)
    let h=oncampus?(rand()<.35?rand(3.2,5.2):rand(5.2,9.4)):rand(6.4,13.5)
    const r=h*rand(.235,.355)
    if(x> -188&&x< -100&&z<10&&z> -8)h=Math.min(h,5.7+.5*Math.max(0,5-z))
    if(oncampus&&![[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>allowed(x+a*r*.8,z+b*r*.8)))continue
    if(used.some(([u,v,l])=>(u-x)**2+(v-z)**2<(r+l)**2))continue
    used.push([x,z,r])
    const s=sin(x*.073+cos(z*.12))+cos(z*.069)+rand(-1.3,1.3)
    tree(x,z,h,s>1.35?'gold':s< -1.46?'pine':s>.65?'red':'mix')
  }
  for(let i=0;i<900;i++){
    const x=rand(-115,175),z=rand(-105,129)
    if(allowed(x,z))tree(x,z,rand(.8,2.9),'bush')
  }
  for(const {kind,detail,items} of trees.values()){
    const mesh=new T.InstancedMesh(treeMesh(kind,detail),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),items.length)
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    mesh.name=kind==='pine'?'소나무':kind==='bush'?'관목':'단풍과 은행나무'
    mesh.castShadow=true;mesh.receiveShadow=true
    model.add(mesh)
  }
}
