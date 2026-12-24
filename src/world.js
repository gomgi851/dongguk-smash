// Turns the diorama into a playable campus: a height map to walk on, breakable structures,
// trees that can be felled, and the light.
import * as T from 'three'
import {buildings,campus as border} from './campus/footprints.js'
import {Structure,share,compact} from './smash.js'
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
function shade(meshes,shadows){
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
// A lighter tree for the distance: only its largest faces, swollen to close the gaps.
export function sparse(geo,keep,swell){
  const src=geo.index?geo.toNonIndexed():geo,p=src.attributes.position.array,n=p.length/9,size=[]
  for(let t=0;t<n;t++){
    const q=t*9,ax=p[q+3]-p[q],ay=p[q+4]-p[q+1],az=p[q+5]-p[q+2],bx=p[q+6]-p[q],by=p[q+7]-p[q+1],bz=p[q+8]-p[q+2]
    size.push([hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx),t])
  }
  const list=size.sort((a,b)=>b[0]-a[0]).slice(0,keep).map(s=>s[1]),out=new T.BufferGeometry()
  for(const [k,a] of Object.entries(src.attributes)){
    const w=a.itemSize*3,o=new a.array.constructor(list.length*w)
    list.forEach((t,i)=>o.set(a.array.subarray(t*w,t*w+w),i*w))
    if(k==='position')for(let i=0;i<o.length;i+=9)for(let c=0;c<3;c++){const m=(o[i+c]+o[i+c+3]+o[i+c+6])/3;for(let j=0;j<9;j+=3)o[i+c+j]=m+(o[i+c+j]-m)*swell}
    out.setAttribute(k,new T.BufferAttribute(o,a.itemSize,a.normalized))
  }
  return out
}
// Keeps equal corners of neighbouring faces once.
function index(g){
  const c=g.attributes.color.array,n=c.length/3,k=new Uint32Array(n)
  for(let i=0;i<n;i++)k[i]=c[i*3]*1023<<20|c[i*3+1]*1023<<10|c[i*3+2]*1023
  const {own,index}=compact(share(g.attributes.position.array,k))
  for(const [name,a] of Object.entries(g.attributes)){
    const w=a.itemSize,o=new Float32Array(own.length*w)
    for(let i=0;i<own.length;i++)for(let j=0;j<w;j++)o[i*w+j]=a.array[own[i]*w+j]
    g.setAttribute(name,new T.BufferAttribute(o,w))
  }
  g.setIndex(new T.BufferAttribute(index,1))
}
const weigh=list=>list.reduce((n,m)=>n+m.geometry.attributes.position.count,0)
export const grid={heights,w:NX}
// Runs to the end at once. `raise` gives way between the buildings, so that a page can stay
// responsive; `source` is a campus from a file or from scratch; a coarse one is cut into larger cells.
export function world(source,coarse){const job=raise(source,coarse);let r;while(!(r=job.next()).done);return r.value}
export function* raise(source,coarse=false){
  const {model,glows,shadows,routes}=source,group=new T.Group(),polys=new Map(buildings.map(b=>[b[0],b[2]]))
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
  if(source.heights)heights.set(source.heights)
  else{
  raster(soil,99)
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)if(Number.isNaN(heights[i+NX*j])){
    const x=min(329,max(-269,X0+i*CELL)),z=min(269,max(-299,Z0+j*CELL)),h=source.grade(x,z)
    heights[i+NX*j]=Number.isFinite(h)?h:0
  }
  for(const m of still)if(m!==soil&&!/lamp|성상|가을 숲/.test(m.name))raster(m,m.name.endsWith('ground')?1.6:.95)
  for(const m of model.children)if(/^(대운동장|만해광장) · solid/.test(m.name))raster(m,.6)
  }
  yield .1

  const skin=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}),night={value:0},bulbs=[]
  skin.onBeforeCompile=s=>{
    s.uniforms.night=night
    s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`if(night>0.&&vColor.a<.9)totalEmissiveRadiance+=night*(vColor.a<.42?mix(vec3(1.05,.66,.27),vec3(.8,.85,.8),step(.3,vColor.a))*(.55+vColor.a):vColor.a<.6?vColor.rgb*1.4+vec3(.2,.12,.04):vColor.rgb*.75);`)
  }
  if(typeof document!=='undefined')shade(still.filter(m=>m.name.endsWith('ground')),shadows)
  for(const m of still){
    m.geometry.deleteAttribute('normal')
    m.material.flatShading=true
    const kind=m.name.split(' · ').at(-1)
    if(kind==='lamp'||kind==='windows'||kind==='lantern')bulbs.push(m.material)
    // The ground itself needs no shadow of its own; that saves a third of the shadow pass.
    if(m.name.endsWith('ground'))m.castShadow=false
    for(const o of m.name.endsWith('ground')&&m.geometry.attributes.position.count>9e4?tiles(m):[m]){if(!m.name.startsWith('남산 자락'))index(o.geometry);o.matrixAutoUpdate=false;group.add(o)}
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
  let done=0;const work=jobs.reduce((n,j)=>n+weigh(j[1]),0)
  for(const [name,list] of jobs){
    const poly=polys.get(name)??null
    const s=new Structure(name,list,{poly,ground:groundAt,size:coarse?poly?4:4.4:poly?3.2:2.2,height:coarse&&!poly?4.4:poly?3.4:2.2})
    s.mesh=new T.Mesh(s.geometry,skin)
    s.mesh.name=name;s.mesh.castShadow=s.mesh.receiveShadow=true;s.mesh.matrixAutoUpdate=false
    group.add(s.mesh);structures.push(s)
    done+=weigh(list);for(const m of list){m.geometry.dispose();m.geometry=null}
    yield .1+.8*done/work
  }
  yield .92
  // Regroup trees by zone so that those out of view are skipped.
  const trees=[],matrix=new T.Matrix4(),tint=new T.Color(),grid=new Map()
  for(const m of woods){
    const zones=new Map(),bush=m.name==='관목',steps=[m.geometry,sparse(m.geometry,120,1.35),sparse(m.geometry,44,1.9)]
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
      piece.userData.steps=steps;piece.userData.reach=bush?115:m.name==='소나무'?260:300
      piece.computeBoundingSphere();piece.boundingSphere.radius+=8
      group.add(piece)
    }
  }
  // Halos around the lamps and pools of light under them, all in two draw calls.
  const halo=(()=>{
    const tall={value:900}
    const list=glows.map(([p,size,c,flat,name])=>{
      const own=structures.filter(s=>s.name===name.split(' · ')[0]&&s.box.distanceToPoint(new T.Vector3(...p))<.5);let hold=null
      for(const s of own)for(let j=1;j>=-2&&!hold;j--)for(let i=-1;i<2&&!hold;i++)for(let k=-1;k<2&&!hold;k++){
        const c=s.cellAt(p[0]+i*s.size*.6,p[1]+j*s.height*.6,p[2]+k*s.size*.6);if(c>=0&&s.occ[c])hold=[s,c]
      }
      return {p,size,c:new T.Color(c),flat,name,hold}
    })
    for(const g of list)g.c.multiplyScalar(g.flat?(/팔정도/.test(g.name)?.07:.13):/연등|팔정도/.test(g.name)?.1:.34)
    const air=list.filter(g=>!g.flat),floors=list.filter(g=>g.flat),look=(vertex,at)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{night,tall},
      vertexShader:`attribute vec3 tint;attribute float size;uniform float tall;varying vec3 c;varying vec2 q;void main(){c=tint;q=vec2(0.);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float px=projectionMatrix[1][1]*tall*.5/max(1.,-p.z);c*=1.-smoothstep(120.,330.,-p.z);${vertex}}`,
      fragmentShader:`uniform float night;varying vec3 c;varying vec2 q;void main(){float d=length(${at});if(d>1.)discard;float a=(1.-d)*(1.-d);gl_FragColor=vec4(c*a*night,1.);
#include <colorspace_fragment>
}`})
    const geo=(gs,n)=>{
      const g=new T.BufferGeometry(),p=new Float32Array(gs.length*n*3),c=new Float32Array(gs.length*n*3),z=new Float32Array(gs.length*n),uv=new Float32Array(gs.length*n*2)
      gs.forEach((o,i)=>{for(let k=0;k<n;k++){
        const [u,v]=n===1?[0,0]:[[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]][k],e=i*n+k
        p.set([o.p[0]+u*o.size*.5,o.p[1]+(n>1?.05:0),o.p[2]+v*o.size*.5],e*3);c.set([o.c.r,o.c.g,o.c.b],e*3);z[e]=o.size;uv.set([u,v],e*2)
      }})
      g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('tint',new T.BufferAttribute(c,3));g.setAttribute('size',new T.BufferAttribute(z,1));g.setAttribute('at',new T.BufferAttribute(uv,2))
      return g
    }
    const a=new T.Points(geo(air,1),look('gl_PointSize=min(260.,size*px);if(size<=0.)gl_Position=vec4(2.,2.,2.,1.);','(gl_PointCoord-.5)*2.')),b=new T.Mesh(geo(floors,6),look('q=at;if(size<=0.)gl_Position=vec4(2.,2.,2.,1.);','q'))
    b.material.vertexShader='attribute vec2 at;'+b.material.vertexShader;b.material.side=T.DoubleSide;b.material.polygonOffset=true;b.material.polygonOffsetFactor=b.material.polygonOffsetUnits=-3
    a.frustumCulled=b.frustumCulled=false;a.renderOrder=b.renderOrder=2;a.visible=b.visible=false
    return {tall,parts:[[a,air,1],[b,floors,6]]}
  })()
  let checked=0
  function shine(k,now,tall=900){
    halo.tall.value=tall
    if(k!==night.value){
      night.value=k
      for(const m of bulbs)m.emissive.setRGB(1,.62,.28).multiplyScalar(k*.9)
      for(const [m] of halo.parts)m.visible=k>0
    }
    if(!k||now-checked<250)return
    checked=now
    // A lamp that has been knocked down goes dark.
    for(const [m,gs,n] of halo.parts){
      const z=m.geometry.attributes.size;let any=false
      gs.forEach((g,i)=>{const v=!g.hold||g.hold[0].occ[g.hold[1]]?g.size:0;if(z.array[i*n]!==v){z.array.fill(v,i*n,i*n+n);any=true}})
      if(any)z.needsUpdate=true
    }
  }
  const blockers=structures.filter(s=>s.poly)
  const near=(s,x,z)=>x>=s.box.min.x&&x<=s.box.max.x&&z>=s.box.min.z&&z<=s.box.max.z
  // Picks the light version of far structures and skips what the haze hides anyway.
  const drawn=group.children.map(m=>{if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();return [m,m.isInstancedMesh?m.boundingSphere:m.geometry.boundingSphere,m.userData.reach||345,structures.find(s=>s.mesh===m)]})
  function thin(p,near=60,k=1){
    for(const [m,b,reach,s] of drawn){
      const d=b.center.distanceTo(p)-b.radius,steps=m.userData.steps
      m.userData.turn=1+max(0,floor(d/40))+(m.name.endsWith('ground')?3:0)
      m.visible=d<reach*k
      if(steps){const g=steps[d<22*min(1,k)?0:d<75*min(1,k)?1:2];if(m.geometry!==g)m.geometry=g}
      if(s&&s.far!==s.geometry){const q=s.box.distanceToPoint(p)/min(1,k)*(s.poly?1:near/60),g=q>near*2.4?s.distant:q>near?s.far:s.geometry;if(m.geometry!==g)m.geometry=g}
    }
  }
  // The shadow map needs no window frames: while it is drawn, the meshes stand in as their light
  // versions. The renderer asks this object to pick its level of detail after the campus has been
  // listed for the picture and before the shadows are, which is just the moment to change them.
  const cue=new T.Object3D(),swapped=[],casting={due:()=>false};cue.isLOD=true;cue.autoUpdate=true
  cue.update=()=>{
    if(swapped.length||!casting.due())return
    for(const [m,,,s] of drawn){
      const g=s?coarse?s.distant:s.far:m.userData.steps?.[1]
      if(m.visible&&m.castShadow&&g&&m.geometry!==g&&m.geometry!==m.userData.steps?.[2]){swapped.push([m,m.geometry]);m.geometry=g}
    }
  }
  const whole=()=>{for(const [m,g] of swapped)m.geometry=g;swapped.length=0}
  group.add(cue)
  for(const [m] of halo.parts)group.add(m)
  return {
    casting,whole,group,thin,shine,structures,statue,buildings:blockers,trees,routes,border,groundAt,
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

// Everything stands at the origin of the scene, so the renderer cannot tell near from far. Drawing
// near things first, and the ground after the buildings, spares the chip pixels nobody sees.
export const inTurn=(a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||(a.object.userData.turn||0)-(b.object.userData.turn||0)||a.material.id-b.material.id||a.id-b.id
// The two lights of explosions are off most of the time and then cost nothing.
{
  const k='lights_fragment_begin',s=T.ShaderChunk[k],at=s.indexOf('pointLight = pointLights[ i ];'),end=s.indexOf('RE_Direct(',at),stop=s.indexOf(';',end)+1,cut=at+'pointLight = pointLights[ i ];'.length
  if(at>0&&end>0)T.ShaderChunk[k]=s.slice(0,cut)+'if(pointLight.color.r+pointLight.color.g+pointLight.color.b>0.){'+s.slice(cut,stop)+'}'+s.slice(stop)
}

export function lighting(scene,renderer,fine=2048,stride=9){
  const sun=new T.DirectionalLight(0xffe3bb,3.1),dir=new T.Vector3(.62,.72,-.5).normalize()
  const sky=new T.HemisphereLight(0xcfe0ff,0xdfb79d,1.75);scene.add(sun,sun.target,sky)
  const fill=new T.DirectionalLight(0xffe2c4,.6);fill.position.set(-.5,.35,1);scene.add(fill)
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
  sun.castShadow=true;sun.shadow.mapSize.setScalar(fine)
  sun.shadow.normalBias=.12;sun.shadow.bias=-.0003
  Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:10,far:420})
  const haze=new T.Color(0xf4dfc6)
  scene.fog=new T.Fog(haze,100,345);scene.background=haze
  const dome=new T.Mesh(new T.SphereGeometry(430,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{low:{value:new T.Vector3(.904,.737,.565)},up:{value:new T.Vector3(.33,.55,.83)}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
    fragmentShader:`varying vec3 d;uniform vec3 low,up;void main(){float h=normalize(d).y;
vec3 c=mix(low,up,smoothstep(-.02,.55,h));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}))
  dome.renderOrder=1;dome.frustumCulled=false;scene.add(dome)
  let last=0,lx=1e9,lz=1e9,stale=true
  let wide=0,night=0
  // Day, sunset, night and dawn: sun colour and strength, sky light, haze, upper sky.
  const moods=[[0xffe3bb,3.1,0xcfe0ff,0xdfb79d,1.75,.6,0xf4dfc6,[.33,.55,.83]],[0xff9a52,3,0xf2b8b0,0xb0705a,1.35,.7,0xf6b28a,[.36,.3,.55]],
    [0x9db8ff,1.25,0x6f86c8,0x4a4668,1.5,.25,0x34406c,[.012,.022,.075]],[0xffd2dc,2.1,0xc9d4f5,0xb9a3b8,1.7,.45,0xe3cfdc,[.42,.52,.78]]]
  return {
    refresh(){stale=true},
    get night(){return night},
    mood(n){
      night=[0,.5,1,.35][n%4]
      const [a,b,c,d,e,f,h,u]=moods[n%moods.length]
      sun.color.set(a);sun.intensity=b;sky.color.set(c);sky.groundColor.set(d);sky.intensity=e;fill.intensity=f
      haze.set(h);scene.fog.color.set(h);dome.material.uniforms.low.value.set(haze.r,haze.g,haze.b);dome.material.uniforms.up.value.set(...u)
    },
    // k: 0 on the ground, 1 at the highest viewpoint.
    reach(k){
      scene.fog.near=100+k*260;scene.fog.far=345+k*520;dome.scale.setScalar(1+k)
      if(abs(k-wide)>.12||(k===0&&wide)){wide=k;const c=sun.shadow.camera,r=75+k*130;c.left=c.bottom=-r;c.right=c.top=r;c.updateProjectionMatrix();sun.shadow.normalBias=.0016*r;stale=true;last=min(last,performance.now()-900)}
    },
    // Only the still world casts mapped shadows, so the map is redrawn when it changes.
    update(p,now){
      dome.position.copy(p)
      if(!(stale||hypot(p.x-lx,p.z-lz)>stride)||now-last<1000)return
      last=now;lx=p.x;lz=p.z;stale=false
      sun.target.position.set(p.x,min(p.y,groundAt(p.x,p.z)+6),p.z);sun.position.copy(sun.target.position).addScaledVector(dir,210)
      renderer.shadowMap.needsUpdate=true
    }
  }
}
