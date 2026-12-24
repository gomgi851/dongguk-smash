// Fewer triangles for phones, by meshoptimizer (MIT, https://github.com/zeux/meshoptimizer).
import * as T from 'three'
import {MeshoptSimplifier as simplifier} from 'meshoptimizer'
await simplifier.ready
// The surface moves by at most `error` metres. Vertices of different colour stay apart.
export function simplify(geometry,error){
  const p=geometry.attributes.position.array,c=geometry.attributes.color.array,n=p.length/3,known=new Map(),first=[],index=new Uint32Array(n)
  for(let i=0;i<n;i++){
    const k=[0,1,2].map(a=>Math.round(p[i*3+a]*1000)+'/'+Math.round(c[i*3+a]*1000)).join();let e=known.get(k)
    if(e===undefined){e=first.length;known.set(k,e);first.push(i)}
    index[i]=e
  }
  const points=Float32Array.from(first.flatMap(i=>[p[i*3],p[i*3+1],p[i*3+2]])),[out]=simplifier.simplify(index,points,3,0,error,['ErrorAbsolute'])
  const pos=new Float32Array(out.length*3),col=new Float32Array(out.length*3)
  out.forEach((v,i)=>{for(let a=0;a<3;a++){pos[i*3+a]=points[v*3+a];col[i*3+a]=c[first[v]*3+a]}})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3))
  return g
}
