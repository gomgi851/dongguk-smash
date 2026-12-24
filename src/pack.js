// The finished campus as a small file, so that a visitor's device need not build it.
// Vertices are kept to the millimetre (four in the light file) and shared between faces; numbers are stored as steps
// from the one before, byte by byte, which is what makes them compress well.
import * as T from 'three'
const FORMAT=1
const zig=v=>((v<<1)^(v>>31))>>>0,zag=v=>(v>>>1)^-(v&1)
// Marks the faces of all pieces larger than a size. A piece goes or stays as a whole, so that
// nothing round is left with holes.
function sizable(p,size){
  const n=p.length/3,up=new Int32Array(n),at=new Map(),box=new Float32Array(n*6),out=new Uint8Array(n/3)
  const top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i}
  for(let i=0;i<n;i++){
    up[i]=i;const k=[0,1,2].map(a=>Math.round(p[i*3+a]*1000)).join(),e=at.get(k)
    if(e===undefined)at.set(k,i);else up[i]=top(e)
    if(i%3){const a=top(i),b=top(i-1);if(a!==b)up[a]=b}
  }
  box.fill(1e9)
  for(let i=0;i<n;i++){const e=top(i)*6;for(let a=0;a<3;a++){const v=p[i*3+a];box[e+a]=Math.min(box[e+a],v);box[e+3+a]=Math.min(box[e+3+a],-v)}}
  for(let t=0;t<n/3;t++){const e=top(t*3)*6;out[t]=Math.hypot(...[0,1,2].map(a=>-box[e+3+a]-box[e+a]))>=size?1:0}
  return out
}
export function pack({model,glows,shadows,routes,heights},small=0,unit=1000){
  const blocks=[],tidy=a=>JSON.parse(JSON.stringify(a,(k,v)=>typeof v==='number'?Math.round(v*1e3)/1e3:v)),head={format:FORMAT,unit,meshes:[],glows:tidy(glows),shadows:tidy(shadows),routes:tidy(routes)}
  const planes=(a,b)=>{for(let k=0;k<b;k++){const u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a[i]>>>(8*k);blocks.push(u)}}
  const steps=(a,b)=>{let r=0;planes(a.map(v=>{const d=zig(v-r);r=v;return d}),b)}
  // Indices and colours mostly count up as new ones appear.
  const fresh=a=>{let top=0;planes(a.map(e=>{const d=top-e;if(e===top)top++;return d}),3)}
  const palette=new Map(),paint=(...c)=>{const k=c.map(v=>Math.round(Math.sqrt(v)*1020)).join();if(!palette.has(k))palette.set(k,palette.size);return palette.get(k)}
  const mm=v=>Math.round(v*unit)
  for(const m of model.children){
    const info={name:m.name,shadow:m.castShadow};head.meshes.push(info)
    if(m.isInstancedMesh){
      const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry,e=m.instanceMatrix.array,c=m.instanceColor.array,list=[...Array(m.count).keys()]
      Object.assign(info,{count:m.count,shape:g.attributes.position.count,attrs:Object.keys(g.attributes).map(k=>[k,g.attributes[k].itemSize])})
      for(const k in g.attributes)blocks.push(new Uint8Array(Float32Array.from(g.attributes[k].array).buffer))
      for(const k of [12,13,14])steps(list.map(i=>mm(e[i*16+k])),3)
      for(const k of [0,2,5])steps(list.map(i=>Math.round(e[i*16+k]*1000)),3)
      for(const k of [0,1,2])planes(list.map(i=>Math.round(c[i*3+k]*20000)),2)
      continue
    }
    const p=m.geometry.attributes.position.array,c=m.geometry.attributes.color.array,V=[[],[],[]],I=[],C=[],known=new Map()
    const kept=small&&!/ground|sign-|lantern|lamp|연등|성상|코끼리/.test(m.name)?sizable(p,small):null
    for(let t=0;t<p.length;t+=9){
      if(kept&&!kept[t/9])continue
      for(let v=0;v<9;v+=3){
        const q=[mm(p[t+v]),mm(p[t+v+1]),mm(p[t+v+2])],k=q.join();let e=known.get(k)
        if(e===undefined){e=known.size;known.set(k,e);for(let a=0;a<3;a++)V[a].push(q[a])}
        I.push(e)
      }
      C.push(paint(c[t],c[t+1],c[t+2]))
    }
    info.points=known.size;info.faces=C.length
    for(const v of V)steps(v,3)
    fresh(I);steps(C,3)
  }
  head.colors=palette.size
  {const c=[...palette.keys()].map(k=>k.split(',').map(Number));for(const a of [0,1,2])steps(c.map(v=>v[a]),2)}
  if(heights){
    const {data,w}=heights,h=Array.from(data,v=>Math.round(v*50));head.heights=[w,h.length/w]
    planes(h.map((v,i)=>zig(v-(i%w?h[i-1]:0)-(i>=w?h[i-w]-(i%w?h[i-w-1]:0):0))),2)
  }
  const text=new TextEncoder().encode(JSON.stringify(head)),size=blocks.reduce((s,b)=>s+b.length,0),out=new Uint8Array(4+text.length+size)
  new DataView(out.buffer).setUint32(0,text.length,true);out.set(text,4)
  let at=4+text.length;for(const b of blocks){out.set(b,at);at+=b.length}
  return out
}
export function unpack(bytes){const job=unpacking(bytes);let r;while(!(r=job.next()).done);return r.value}
// Gives way after every mesh, so that a page can stay responsive.
export function* unpacking(bytes){
  const n=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+n)))
  if(head.format!==FORMAT)throw Error('Unknown campus file')
  let at=4+n;const unit=head.unit
  const planes=(len,b)=>{const a=new Int32Array(len);for(let k=0;k<b;k++){const s=8*k;for(let i=0;i<len;i++)a[i]|=bytes[at+i]<<s;at+=len}return a}
  const steps=(len,b)=>{const a=planes(len,b);let r=0;for(let i=0;i<len;i++)a[i]=r+=zag(a[i]);return a}
  const fresh=len=>{const a=planes(len,3);let top=0;for(let i=0;i<len;i++){const d=a[i];a[i]=top-d;if(!d)top++}return a}
  const floats=len=>{const a=new Float32Array(bytes.slice(at,at+len*4).buffer);at+=len*4;return a}
  const model=new T.Group(),late=[]
  for(const o of head.meshes){
    let m
    const g=new T.BufferGeometry(),look=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    if(o.count){
      for(const [k,size] of o.attrs)g.setAttribute(k,new T.BufferAttribute(floats(o.shape*size),size))
      m=new T.InstancedMesh(g,look,o.count)
      const [x,y,z,a,b,h]=[0,1,2,3,4,5].map(()=>steps(o.count,3)),[r,s,t]=[0,1,2].map(()=>planes(o.count,2)),e=m.instanceMatrix.array,c=new Float32Array(o.count*3)
      for(let i=0;i<o.count;i++){
        const q=i*16;e.fill(0,q,q+16)
        e[q]=e[q+10]=a[i]/1000;e[q+2]=b[i]/1000;e[q+8]=-b[i]/1000;e[q+5]=h[i]/1000;e[q+12]=x[i]/unit;e[q+13]=y[i]/unit;e[q+14]=z[i]/unit;e[q+15]=1
        c[i*3]=r[i]/20000;c[i*3+1]=s[i]/20000;c[i*3+2]=t[i]/20000
      }
      m.instanceColor=new T.InstancedBufferAttribute(c,3)
    }else{
      const x=steps(o.points,3),y=steps(o.points,3),z=steps(o.points,3),I=fresh(o.faces*3),C=steps(o.faces,3),p=new Float32Array(o.faces*9)
      for(let i=0,e=0;i<I.length;i++,e+=3){const v=I[i];p[e]=x[v]/unit;p[e+1]=y[v]/unit;p[e+2]=z[v]/unit}
      g.setAttribute('position',new T.BufferAttribute(p,3));m=new T.Mesh(g,look);late.push([g,C])
    }
    m.name=o.name;m.castShadow=o.shadow;m.receiveShadow=true;model.add(m)
    yield at/bytes.length
  }
  const pal=[0,1,2].map(()=>Float32Array.from(steps(head.colors,2),v=>(v/1020)**2))
  for(const [g,C] of late){
    const c=new Float32Array(C.length*9)
    for(let t=0,e=0;t<C.length;t++){const q=C[t],r=pal[0][q],s=pal[1][q],b=pal[2][q];for(let v=0;v<3;v++){c[e++]=r;c[e++]=s;c[e++]=b}}
    g.setAttribute('color',new T.BufferAttribute(c,3))
    yield 1
  }
  let heights=null
  if(head.heights){
    const [w,rows]=head.heights,d=planes(w*rows,2);heights=new Float32Array(w*rows)
    for(let j=0,i=0;j<rows;j++)for(let k=0,run=0;k<w;k++,i++){run+=zag(d[i]);d[i]=run+(j?d[i-w]:0);heights[i]=d[i]/50}
  }
  return {model,glows:head.glows,shadows:head.shadows,routes:head.routes,heights}
}
