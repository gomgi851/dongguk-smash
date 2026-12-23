import * as T from 'three'
export const { sin, cos, PI, hypot, abs, min, max } = Math
export const tau = PI*2
export const clamp = (v,a=0,b=1)=>max(a,min(b,v))
export const smooth = (a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
let state = 19961006
export function rand(a=0,b=1) {
  state = (Math.imul(1664525,state)+1013904223)>>>0
  return a+(b-a)*state/4294967296
}
export const pick = a=>a[Math.floor(rand(0,a.length))]
const palette = new Map()
export function color(c){
  if(c.isColor)return c
  if(!palette.has(c))palette.set(c,new T.Color(c))
  return palette.get(c)
}
export const tone=(c,s)=>color(c).clone().multiplyScalar(s)
export const model=new T.Group()
model.name='동국대학교 서울캠퍼스 · 가을'
export const lights=[], glows=[]
const batches=new Map()
let section='terrain', offset=[0,0,0],cs=1,sn=0
export function group(label){section=label}
export function local(x,y,z,a,fn){
  const old=[offset,cs,sn]
  offset=P(x,y,z)
  const b=cs*cos(a)-sn*sin(a)
  sn=sn*cos(a)+cs*sin(a);cs=b
  fn()
  ;[offset,cs,sn]=old
}
export const P=(x,y,z)=>[offset[0]+cs*x-sn*z,offset[1]+y,offset[2]+sn*x+cs*z]
export function glow(x,y,z,size,c,ground=0){glows.push([P(x,y,z),size,c,ground,section])}
function batch(mat){
  const key=section+'/'+mat
  if(!batches.has(key)) batches.set(key,{name:section,mat,p:[],c:[]})
  return batches.get(key)
}
export function tri(a,b,d,col,mat='solid'){
  const t=batch(mat),k=color(col)
  t.p.push(...a,...b,...d)
  t.c.push(k.r,k.g,k.b,k.r,k.g,k.b,k.r,k.g,k.b)
}
export function quad(a,b,c,d,col,mat){
  tri(a,b,c,col,mat);tri(c,d,a,col,mat)
}
export function box(x,y,z,w,h,d,col,mat){
  const l=x-w/2,r=x+w/2,f=z-d/2,b=z+d/2,t=y+h
  const A=P(l,y,f),B=P(r,y,f),C=P(r,y,b),D=P(l,y,b),
    E=P(l,t,f),F=P(r,t,f),G=P(r,t,b),H=P(l,t,b)
  quad(E,H,G,F,col,mat);quad(A,B,C,D,col,mat)
  quad(A,E,F,B,col,mat);quad(D,C,G,H,col,mat)
  quad(A,D,H,E,col,mat);quad(B,F,G,C,col,mat)
}
export function slab(points,y,h,col,top=col,mat,holes=[]){
  const v=pts=>pts.map(([x,z])=>new T.Vector2(x,z))
  const faces=T.ShapeUtils.triangulateShape(v(points),holes.map(v))
  const all=points.concat(...holes)
  const bottom=all.map(([x,z])=>P(x,y,z)),cap=all.map(([x,z])=>P(x,y+h,z))
  for(const [a,b,c] of faces){
    tri(cap[a],cap[c],cap[b],top,mat)
    if(h)tri(bottom[a],bottom[b],bottom[c],col,mat)
  }
  if(!h)return
  let start=0
  for(const ring of [points,...holes]){
    ring.forEach((_,i)=>{
      const a=start+i,j=start+(i+1)%ring.length
      quad(bottom[a],bottom[j],cap[j],cap[a],col,mat)
    })
    start+=ring.length
  }
}
export function tube(a,b,r,col,n=6,r2=r,mat){
  const start=new T.Vector3(...a),end=new T.Vector3(...b)
  const axis=end.clone().sub(start).normalize()
  if(!axis.lengthSq())return
  const u=axis.clone().cross(abs(axis.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
  const v=axis.clone().cross(u)
  let A,B
  for(let i=0;i<=n;i++){
    const d=u.clone().multiplyScalar(cos(i*tau/n)).addScaledVector(v,sin(i*tau/n))
    const C=P(...start.clone().addScaledVector(d,r).toArray()),D=P(...end.clone().addScaledVector(d,r2).toArray())
    if(i){
      quad(A,C,D,B,col,mat)
      tri(P(...a),C,A,col,mat);tri(P(...b),B,D,col,mat)
    }
    A=C;B=D
  }
}
export const cyl=(x,y,z,r,h,c,n=16,r2=r,mat)=>tube([x,y,z],[x,y+h,z],r,c,n,r2,mat)
export function ring(x,y,z,r,w,c,n=64,mat,scale=1){
  const p=(i,l)=>P(x+cos(tau*i/n)*l,y,z+sin(tau*i/n)*l*scale)
  for(let i=0;i<n;i++)quad(p(i,r),p(i+1,r),p(i+1,r+w),p(i,r+w),c,mat)
}
export function orb(x,y,z,w,h,d,c,n=9,mat){
  const p=(a,b)=>P(x+w*cos(a)*sin(b),y+h*cos(b),z+d*sin(a)*sin(b))
  const m=Math.ceil(n*.65)
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=i*tau/n,b=(i+1)*tau/n,u=j*PI/m,v=(j+1)*PI/m
    if(j>0)tri(p(a,u),p(b,u),p(a,v),c,mat)
    if(j<m-1)tri(p(b,u),p(b,v),p(a,v),c,mat)
  }
}
export function finish(){
  for(const {name,mat,p,c} of batches.values()){
    // At the tips of a swept roof, a pair of corners can converge.
    // Remove zero-area faces at the precision used by the GPU.
    const geo=new T.BufferGeometry()
    const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3()
    const positions=new Float32Array(p)
    let end=0
    for(let j=0;j<positions.length;j+=9){
      a.fromArray(positions,j)
      b.fromArray(positions,j+3).sub(a)
      d.fromArray(positions,j+6).sub(a)
      if(b.cross(d).lengthSq()===0)continue
      if(j!==end){
        positions.copyWithin(end,j,j+9)
        c.copyWithin(end,j,j+9)
      }
      end+=9
    }
    c.length=end
    geo.setAttribute('position',new T.BufferAttribute(positions.subarray(0,end),3))
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
    geo.computeVertexNormals()
    const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    if(mat.startsWith('sign-')||mat==='windows'||mat==='lamp'||mat==='lantern')lights.push([m,mat])
    const mesh=new T.Mesh(geo,m)
    mesh.name=name+' · '+mat
    mesh.castShadow=mat!=='ground'&&mat!=='lamp';mesh.receiveShadow=true
    model.add(mesh)
    p.length=c.length=0
  }
  batches.clear()
  return model
}
