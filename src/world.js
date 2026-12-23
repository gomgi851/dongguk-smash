// Turns the diorama into a playable campus: a height map to walk on, breakable structures,
// trees that can be felled, and the light.
import * as T from 'three'
import {campus} from './campus/model.js'
import {buildings,campus as border} from './campus/footprints.js'
import {grade,shadows,routeLines} from './campus/land.js'
import {Structure} from './smash.js'
const {floor,ceil,min,max,abs,hypot}=Math

export const bounds={x0:-250,x1:350,z0:-262,z1:258}
const CELL=.5,X0=-262,Z0=-274,NX=1250,NZ=1090
const heights=new Float32Array(NX*NZ).fill(NaN)
export function groundAt(x,z){
  const u=min(NX-2,max(0,(x-X0)/CELL)),v=min(NZ-2,max(0,(z-Z0)/CELL)),i=floor(u),j=floor(v),a=u-i,b=v-j
  const q=i+NX*j
  return (heights[q]*(1-a)+heights[q+1]*a)*(1-b)+(heights[q+NX]*(1-a)+heights[q+NX+1]*a)*b
}
// Draws the upward faces of a mesh into the height map, keeping to within `lift` of what is there.
function raster(mesh,lift){
  const p=mesh.geometry.attributes.position.array
  for(let t=0;t<p.length;t+=9){
    const ax=p[t],ay=p[t+1],az=p[t+2],bx=p[t+3],by=p[t+4],bz=p[t+5],cx=p[t+6],cy=p[t+7],cz=p[t+8]
    const det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz)
    if(abs(det)<.04)continue
    // Skip steep faces: they are walls and risers.
    const rise=max(ay,by,cy)-min(ay,by,cy)
    if(lift<9&&rise>1.2*hypot(max(ax,bx,cx)-min(ax,bx,cx),max(az,bz,cz)-min(az,bz,cz)))continue
    const i0=max(0,ceil((min(ax,bx,cx)-X0)/CELL)),i1=min(NX-1,floor((max(ax,bx,cx)-X0)/CELL))
    const j0=max(0,ceil((min(az,bz,cz)-Z0)/CELL)),j1=min(NZ-1,floor((max(az,bz,cz)-Z0)/CELL))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const x=X0+i*CELL,z=Z0+j*CELL
      const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/det,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/det
      if(u<-1e-5||v<-1e-5||u+v>1.00001)continue
      const y=u*ay+v*by+(1-u-v)*cy,q=i+NX*j,h=heights[q]
      if(h!==h||(y>h&&y<h+lift))heights[q]=y
    }
  }
}
// Soft contact shade under trees and buildings, as in the diorama.
function shade(meshes){
  const c=document.createElement('canvas');c.width=c.height=2048
  const ctx=c.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,2048,2048)
  ctx.setTransform(3.2,0,0,3.2,864,1024)
  for(const [x,z,r,s] of shadows){
    if(Array.isArray(x)){
      ctx.beginPath();x.forEach(([u,v])=>ctx.lineTo(u,v));ctx.closePath()
      ctx.fillStyle='#8a8482';ctx.fill()
    }else{
      const g=ctx.createRadialGradient(x,z,0,x,z,r)
      g.addColorStop(0,'rgba(24,14,30,'+s*.8+')');g.addColorStop(1,'rgba(34,19,36,0)')
      ctx.fillStyle=g;ctx.fillRect(x-r,z-r,2*r,2*r)
    }
  }
  const map=new T.CanvasTexture(c);map.flipY=false
  for(const m of meshes){
    const p=m.geometry.attributes.position,uv=new Float32Array(p.count*2)
    for(let i=0;i<p.count;i++){uv[i*2]=(p.getX(i)+270)/640;uv[i*2+1]=(p.getZ(i)+320)/640}
    m.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    m.material.map=map
  }
}
const props=new Set(['캠퍼스 도로','교문','주차장','신공학관 광장과 도서관 길','원흥관 앞마당','명진관 뒤뜰 쉼터',
  '대운동장','만해광장','정각교','보현보살 코끼리상','팔정도 조경','팔정도 연등'])

// The Buddha in the plaza is never breakable: it stays out of the structures and simply blocks.
export const buddha={name:'부처님 성상',x:13,z:10,r:2.4,low:14,high:25,sacred:true}
// Cuts a wide mesh into square tiles, so that what is out of view is not drawn.
function tiles(m,size=130){
  const p=m.geometry.attributes.position.array,c=m.geometry.attributes.color.array,uv=m.geometry.attributes.uv?.array,sets=new Map()
  for(let t=0;t<p.length;t+=9){
    const k=floor((p[t]+p[t+3]+p[t+6])/3/size)+','+floor((p[t+2]+p[t+5]+p[t+8])/3/size)
    if(!sets.has(k))sets.set(k,[])
    sets.get(k).push(t/9)
  }
  return [...sets.values()].map(list=>{
    const g=new T.BufferGeometry(),take=(a,n)=>{const o=new Float32Array(list.length*n);list.forEach((t,i)=>o.set(a.subarray(t*n,t*n+n),i*n));return o}
    g.setAttribute('position',new T.BufferAttribute(take(p,9),3));g.setAttribute('color',new T.BufferAttribute(take(c,9),3))
    if(uv)g.setAttribute('uv',new T.BufferAttribute(take(uv,6),2))
    const o=new T.Mesh(g,m.material);o.name=m.name;o.castShadow=m.castShadow;o.receiveShadow=m.receiveShadow
    return o
  })
}
export function world(){
  const model=campus(),group=new T.Group(),polys=new Map(buildings.map(b=>[b[0],b[2]]))
  const parts=new Map(),still=[],woods=[]
  for(const m of model.children){
    if(m.isInstancedMesh){woods.push(m);continue}
    const names=m.name.split(' · '),mat=names.at(-1),key=names[0]
    const breakable=mat!=='ground'&&names[1]!=='진입 차도'&&(polys.has(key)||props.has(key))
    if(!breakable){still.push(m);continue}
    if(!parts.has(key))parts.set(key,[])
    parts.get(key).push(m)
  }
  const soil=still.find(m=>m.name==='남산 자락 · ground')
  raster(soil,99)
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)if(Number.isNaN(heights[i+NX*j])){
    const x=min(329,max(-269,X0+i*CELL)),z=min(269,max(-299,Z0+j*CELL)),h=grade(x,z)
    heights[i+NX*j]=Number.isFinite(h)?h:0
  }
  for(const m of still)if(m!==soil&&!/lamp|성상|가을 숲/.test(m.name))raster(m,m.name.endsWith('ground')?1.6:.95)
  for(const m of model.children)if(/^(대운동장|만해광장) · solid/.test(m.name))raster(m,.6)

  const skin=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
  if(typeof document!=='undefined')shade(still.filter(m=>m.name.endsWith('ground')))
  for(const m of still){
    m.geometry.deleteAttribute('normal')
    m.material.flatShading=true
    // The ground itself needs no shadow of its own; that saves a third of the shadow pass.
    if(m.name.endsWith('ground'))m.castShadow=false
    for(const o of m.name.endsWith('ground')&&m.geometry.attributes.position.count>9e4?tiles(m):[m]){o.matrixAutoUpdate=false;group.add(o)}
  }
  const statue=still.filter(m=>m.name.startsWith(buddha.name))
  if(!statue.length)throw Error('The Buddha statue is missing')
  const structures=[]
  const roads=parts.get('캠퍼스 도로');parts.delete('캠퍼스 도로')
  const jobs=[...parts]
  if(roads){
    const by=new Map()
    for(const m of roads)for(const o of tiles(m,110)){
      o.geometry.computeBoundingSphere();const c=o.geometry.boundingSphere.center,k=Math.round(c.x/110)+','+Math.round(c.z/110)
      if(!by.has(k))by.set(k,[]);by.get(k).push(o)
    }
    for(const l of by.values())jobs.push(['캠퍼스 도로',l])
  }
  for(const [name,list] of jobs){
    const poly=polys.get(name)??null
    const s=new Structure(name,list,{poly,ground:groundAt,size:poly?3.2:2.2,height:poly?3.4:2.2})
    s.mesh=new T.Mesh(s.geometry,skin)
    s.mesh.name=name;s.mesh.castShadow=s.mesh.receiveShadow=true;s.mesh.matrixAutoUpdate=false
    for(const m of list)m.geometry.dispose()
    group.add(s.mesh);structures.push(s)
  }
  // Regroup trees by zone so that those out of view are skipped.
  const trees=[],matrix=new T.Matrix4(),tint=new T.Color(),grid=new Map()
  for(const m of woods){
    const zones=new Map(),bush=m.name==='관목'
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,matrix)
      const e=matrix.elements,key=floor(e[12]/60)+','+floor(e[14]/60)
      if(!zones.has(key))zones.set(key,[])
      zones.get(key).push(i)
    }
    for(const list of zones.values()){
      const piece=new T.InstancedMesh(m.geometry,m.material,list.length)
      piece.castShadow=!bush;piece.receiveShadow=true
      list.forEach((i,j)=>{
        m.getMatrixAt(i,matrix);m.getColorAt(i,tint)
        piece.setMatrixAt(j,matrix);piece.setColorAt(j,tint)
        const e=matrix.elements,t={mesh:piece,i:j,home:matrix.clone(),x:e[12],y:e[13],z:e[14],h:hypot(e[4],e[5],e[6]),bush,fall:0,down:false}
        trees.push(t)
        const g=floor(t.x/8)+1000*floor(t.z/8)
        if(!grid.has(g))grid.set(g,[])
        grid.get(g).push(t)
      })
      piece.userData.reach=bush?115:m.name==='소나무'?260:300
      piece.computeBoundingSphere();piece.boundingSphere.radius+=8
      group.add(piece)
    }
  }
  const blockers=structures.filter(s=>s.poly)
  const near=(s,x,z)=>x>=s.box.min.x&&x<=s.box.max.x&&z>=s.box.min.z&&z<=s.box.max.z
  // Picks the light version of far structures and skips what the haze hides anyway.
  const drawn=group.children.map(m=>{if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();return [m,m.isInstancedMesh?m.boundingSphere:m.geometry.boundingSphere,m.userData.reach||345,structures.find(s=>s.mesh===m)]})
  function thin(p,near=85,k=1){
    for(const [m,b,reach,s] of drawn){
      m.visible=b.center.distanceTo(p)-b.radius<reach*k
      if(s&&s.far!==s.geometry){const g=s.box.distanceToPoint(p)>near*k?s.far:s.geometry;if(m.geometry!==g)m.geometry=g}
    }
  }
  return {
    group,thin,structures,statue,buildings:blockers,trees,routes:routeLines,border,groundAt,
    treesNear(x,z,r){
      const out=[]
      for(let i=floor((x-r)/8);i<=floor((x+r)/8);i++)for(let k=floor((z-r)/8);k<=floor((z+r)/8);k++)
        for(const t of grid.get(i+1000*k)??[])if(!t.down&&hypot(t.x-x,t.z-z)<r)out.push(t)
      return out
    },
    blocked(x,y,z){
      if(y>buddha.low&&y<buddha.high&&hypot(x-buddha.x,z-buddha.z)<buddha.r)return buddha
      for(const s of blockers)if(near(s,x,z)&&s.blocks(x,y,z))return s;return null},
    floorAt(x,z,y){
      let h=groundAt(x,z)
      for(const s of blockers)if(near(s,x,z))h=max(h,s.top(x,z,y))
      return h
    }
  }
}

export function lighting(scene,renderer){
  const sun=new T.DirectionalLight(0xffe3bb,3.1),dir=new T.Vector3(.62,.72,-.5).normalize()
  scene.add(sun,sun.target,new T.HemisphereLight(0xcfe0ff,0xdfb79d,1.75))
  const fill=new T.DirectionalLight(0xffe2c4,.6);fill.position.set(-.5,.35,1);scene.add(fill)
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
  sun.castShadow=true;sun.shadow.mapSize.setScalar(2048)
  sun.shadow.normalBias=.12;sun.shadow.bias=-.0003
  Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:10,far:420})
  const haze=new T.Color(0xf4dfc6)
  scene.fog=new T.Fog(haze,100,345);scene.background=haze
  const dome=new T.Mesh(new T.SphereGeometry(430,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;void main(){float h=normalize(d).y;
vec3 c=mix(vec3(.904,.737,.565),vec3(.33,.55,.83),smoothstep(-.02,.55,h));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}))
  dome.renderOrder=-1;dome.frustumCulled=false;scene.add(dome)
  let last=0,lx=1e9,lz=1e9,stale=true
  return {
    refresh(){stale=true},
    // Only the still world casts mapped shadows, so the map is redrawn when it changes.
    update(p,now){
      dome.position.copy(p)
      if(!(stale||hypot(p.x-lx,p.z-lz)>9)||now-last<420)return
      last=now;lx=p.x;lz=p.z;stale=false
      sun.target.position.copy(p);sun.position.copy(p).addScaledVector(dir,210)
      renderer.shadowMap.needsUpdate=true
    }
  }
}
