// Breakable structures. Each one is cut into a grid of cells: the visible shell is sorted
// so that a cell is one contiguous run of triangles, and removing a cell blanks that run.
import * as T from 'three'
const {floor,min,max,hypot,abs,random}=Math

export function insidePoly(x,z,pts){
  let b=false
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [a,c]=pts[i],[d,e]=pts[j]
    if((c>z)!=(e>z)&&x<(d-a)*(z-c)/(e-c)+a)b=!b
  }
  return b
}
// Room for cutting one triangle at the planes of the grid, axis by axis.
const room=()=>new Float64Array(3*24),work=[0,1,2].map(()=>[room(),room(),room()]),first=room()

// For every vertex the first equal one shortly before it, so that a graphics chip need not work
// out the same corner again. `start` gives the first triangle of each run that stands by itself.
export function share(pos,col,start=null){
  const n=pos.length/3,out=new Uint32Array(n),bits=new Int32Array(pos.buffer,pos.byteOffset,pos.length),table=new Int32Array(8192).fill(-1)
  let from=0,run=0,next=start?start[1]*3:n
  for(let i=0,p=0;i<n;i++,p+=3){
    while(i>=next&&i<n){from=next;run++;next=start[run+1]*3}
    const x=bits[p],y=bits[p+1],z=bits[p+2];let h=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);h=(h^h>>>15)&8191
    const e=table[h]
    if(e>=from&&bits[e*3]===x&&bits[e*3+1]===y&&bits[e*3+2]===z&&col[e]===col[i])out[i]=e
    else out[i]=table[h]=i
  }
  return out
}

// Keeps every shared corner once: `own` lists the vertices to keep, `index` the corners of all faces.
export function compact(same){
  const n=same.length,index=new Uint32Array(n),own=new Uint32Array(n);let size=0
  for(let i=0;i<n;i++)if(same[i]===i){own[size]=i;index[i]=size++}else index[i]=index[same[i]]
  return {own:own.slice(0,size),index:narrow(index,size)}
}
// Two bytes a corner are enough for most meshes.
const narrow=(index,size)=>size<65535?Uint16Array.from(index):index

export class Structure{
  // poly is the footprint of a building; without one the structure is a prop, which
  // breaks but neither blocks the player nor carries load.
  constructor(name,meshes,{poly=null,ground,size=3.2,height=3.4}){
    Object.assign(this,{name,poly,ground,size,height})
    const box=new T.Box3()
    for(const m of meshes){m.geometry.computeBoundingBox();box.union(m.geometry.boundingBox)}
    this.box=box
    const o=this.o=[box.min.x-.01,box.min.y-.01,box.min.z-.01]
    this.nx=floor((box.max.x-o[0])/size)+1
    this.ny=floor((box.max.y-o[1])/height)+1
    this.nz=floor((box.max.z-o[2])/size)+1
    this.count=this.nx*this.ny*this.nz
    this.cut(meshes)
    this.fill()
    this.saved=[]
    this.touched=new Set()
    this.dead=0
    this.fallen=false
  }
  id(i,j,k){return i+this.nx*(k+this.nz*j)}
  split(c){return [c%this.nx,floor(c/(this.nx*this.nz)),floor(c/this.nx)%this.nz]}
  center(c){
    const [i,j,k]=this.split(c),s=this.size
    return [this.o[0]+(i+.5)*s,this.o[1]+(j+.5)*this.height,this.o[2]+(k+.5)*s]
  }
  cellAt(x,y,z){
    const i=floor((x-this.o[0])/this.size),j=floor((y-this.o[1])/this.height),k=floor((z-this.o[2])/this.size)
    return i<0||j<0||k<0||i>=this.nx||j>=this.ny||k>=this.nz?-1:this.id(i,j,k)
  }
  cut(meshes){
    const step=[this.size,this.height,this.size],o=this.o,{nx,ny,nz,count,size,height}=this,ox=o[0],oy=o[1],oz=o[2]
    let cap=1024,n=0
    for(const m of meshes)cap+=m.geometry.attributes.position.count
    let P=new Float32Array(cap*9),C=new Uint32Array(cap),I=new Int32Array(cap)
    const grow=()=>{
      cap=floor(cap*1.6)
      const p=new Float32Array(cap*9),c=new Uint32Array(cap),i=new Int32Array(cap)
      p.set(P);c.set(C);i.set(I);P=p;C=c;I=i
    }
    const flat=this.flat=new Float32Array(count),flatY=this.flatY=new Float32Array(count)
    // The fourth colour channel says how a face shines at night: 255 not at all, 128 like a
    // lamp, 190 like a lantern, below 100 like a lit room. Every room is on or off as a whole.
    let shine=0,paint=0
    const lit=cell=>{const h=Math.sin(cell*12.9898+count)*43758.5453,f=h-floor(h);return f<.72?20+f*110:255}
    const put=(a,i,b,j,c,k)=>{
      const ax=a[i],ay=a[i+1],az=a[i+2],bx=b[j],by=b[j+1],bz=b[j+2],cx=c[k],cy=c[k+1],cz=c[k+2]
      const u=min(nx-1,max(0,floor(((ax+bx+cx)/3-ox)/size))),v=min(ny-1,max(0,floor(((ay+by+cy)/3-oy)/height))),w=min(nz-1,max(0,floor(((az+bz+cz)/3-oz)/size))),cell=u+nx*(w+nz*v)
      if(n===cap)grow()
      const e=n*9;P[e]=ax;P[e+1]=ay;P[e+2]=az;P[e+3]=bx;P[e+4]=by;P[e+5]=bz;P[e+6]=cx;P[e+7]=cy;P[e+8]=cz
      C[n]=paint|(shine>1?shine:shine?lit(cell):255)<<24;I[n++]=cell
      // Area seen from above finds the roof of each column.
      const area=abs((bx-ax)*(cz-az)-(bz-az)*(cx-ax))/2
      if(area>.02){flat[cell]+=area;flatY[cell]+=area*(ay+by+cy)/3}
    }
    // Slices a convex polygon at every grid plane it crosses, one axis after the other.
    const slice=(poly,len,x)=>{
      if(x===3){for(let i=2;i<len;i++)put(poly,0,poly,i*3-3,poly,i*3);return}
      let lo=1e9,hi=-1e9
      for(let i=x;i<len*3;i+=3){const v=poly[i];if(v<lo)lo=v;if(v>hi)hi=v}
      let [low,high,spare]=work[x]
      for(let e=floor((lo-o[x])/step[x])+1;o[x]+e*step[x]<hi-1e-4;e++){
        const v=o[x]+e*step[x];let a=0,b=0
        for(let i=0;i<len;i++){
          const p=i*3,q=(i+1)%len*3,da=poly[p+x]-v,db=poly[q+x]-v
          if(da<=0){low[a]=poly[p];low[a+1]=poly[p+1];low[a+2]=poly[p+2];a+=3}
          if(da>=0){high[b]=poly[p];high[b+1]=poly[p+1];high[b+2]=poly[p+2];b+=3}
          if(da*db<0){
            const t=da/(da-db)
            for(let k=0;k<3;k++)low[a+k]=high[b+k]=k===x?v:poly[p+k]+(poly[q+k]-poly[p+k])*t
            a+=3;b+=3
          }
        }
        if(a>6)slice(low,a/3,x+1)
        poly=high;len=b/3;const t=high;high=spare;spare=t
        if(len<3)return
      }
      slice(poly,len,x+1)
    }
    for(const m of meshes){
      const kind=m.name.split(' · ').at(-1);shine=kind==='windows'?1:kind==='lamp'?128:kind==='lantern'||kind.startsWith('sign-')?190:0
      const p=m.geometry.attributes.position.array,q=m.geometry.attributes.color.array
      for(let t=0;t<p.length;t+=9){
        paint=min(255,q[t]*255+.5)|min(255,q[t+1]*255+.5)<<8|min(255,q[t+2]*255+.5)<<16
        let big=false
        for(let x=0;x<3&&!big;x++){const a=p[t+x],b=p[t+x+3],c=p[t+x+6];big=max(a,b,c)-min(a,b,c)>step[x]*.7}
        if(!big){put(p,t,p,t+3,p,t+6);continue}
        for(let i=0;i<9;i++)first[i]=p[t+i]
        slice(first,3,0)
      }
    }
    // Counting sort by cell.
    const start=this.start=new Int32Array(count+1)
    for(let t=0;t<n;t++)start[I[t]+1]++
    for(let c=0;c<count;c++)start[c+1]+=start[c]
    const at=start.slice(),pos=new Float32Array(n*9),col32=new Uint32Array(n*3)
    for(let t=0;t<n;t++){
      const e=at[I[t]]++,a=e*9,b=t*9
      for(let v=0;v<9;v++)pos[a+v]=P[b+v]
      col32[e*3]=col32[e*3+1]=col32[e*3+2]=C[t]
    }
    // The corners of a cell lie together, so blanking a cell still means one run of vertices.
    const {own,index}=compact(share(pos,col32,start)),size1=own.length,P1=new Float32Array(size1*3),C1=new Uint32Array(size1)
    for(let i=0;i<size1;i++){const e=own[i];P1[i*3]=pos[e*3];P1[i*3+1]=pos[e*3+1];P1[i*3+2]=pos[e*3+2];C1[i]=col32[e]}
    const first1=this.first=new Int32Array(count+1)
    for(let c=0,i=0;c<=count;c++){while(i<size1&&own[i]<start[c]*3)i++;first1[c]=i}
    this.faces=n;this.pos=P1;this.col=new Uint8Array(C1.buffer);this.index=index
    const geo=new T.BufferGeometry()
    this.attr=new T.BufferAttribute(P1,3)
    this.attr.setUsage(T.DynamicDrawUsage)
    geo.setAttribute('position',this.attr)
    geo.setAttribute('color',new T.BufferAttribute(this.col,4,true))
    geo.boundingBox=this.box.clone()
    geo.boundingSphere=this.box.getBoundingSphere(new T.Sphere())
    this.geometry=geo
    geo.setIndex(new T.BufferAttribute(index,1))
    // Seen from afar, fittings smaller than a hand's breadth are left out. Both versions share
    // the same vertices, so damage shows in either.
    const area=new Float32Array(n);let some=0
    for(let t=0;t<n;t++){
      const q=t*9,ax=pos[q+3]-pos[q],ay=pos[q+4]-pos[q+1],az=pos[q+5]-pos[q+2],bx=pos[q+6]-pos[q],by=pos[q+7]-pos[q+1],bz=pos[q+8]-pos[q+2]
      const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,a=area[t]=Math.sqrt(x*x+y*y+z*z)
      if(a>.12)some++
    }
    this.far=this.distant=geo
    const light=(least,size)=>{
      const list=new index.constructor(size*3)
      for(let t=0,e=0;t<n;t++)if(area[t]>least){list[e++]=index[t*3];list[e++]=index[t*3+1];list[e++]=index[t*3+2]}
      const far=new T.BufferGeometry()
      far.setAttribute('position',this.attr);far.setAttribute('color',geo.attributes.color)
      far.setIndex(new T.BufferAttribute(list,1))
      far.boundingBox=geo.boundingBox;far.boundingSphere=geo.boundingSphere
      return far
    }
    if(some>n*.15&&some<n*.85)this.far=this.distant=light(.12,some)
    // Finely carved halls have few large faces, so they keep somewhat smaller ones too.
    for(const least of [.7,.45,.3,.2]){
      let few=0;for(let t=0;t<n;t++)if(area[t]>least)few++
      if(few>n*.1){if(few<n*.7&&few<some*.9)this.distant=light(least,few);break}
    }
  }
  // Marks what is standing: shell cells, plus the mass between the ground and the roof.
  fill(){
    const {nx,ny,nz,size,height,o,poly}=this
    this.occ=new Uint8Array(this.count)    // 1 standing
    this.solid=new Uint8Array(this.count)  // 1 blocks and carries, 2 also has a room inside
    this.hp=new Float32Array(this.count).fill(1)
    this.roof=new Float32Array(nx*nz).fill(-1e3)
    this.base=new Int16Array(nx*nz).fill(-1)
    this.keep=new Uint8Array(this.count)   // below ground
    for(let c=0;c<this.count;c++)if(this.start[c+1]>this.start[c])this.occ[c]=1
    this.total=0
    for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
      const x=o[0]+(i+.5)*size,z=o[2]+(k+.5)*size,g=this.ground(x,z),q=i+nx*k
      for(let j=0;j<ny;j++)if(o[1]+(j+1)*height<g+.15)this.keep[this.id(i,j,k)]=1
      if(!poly)continue
      const h=size*.49
      const corners=[[-h,-h],[h,-h],[h,h],[-h,h]].filter(([a,b])=>insidePoly(x+a,z+b,poly)).length
      const mid=insidePoly(x,z,poly)
      if(!corners&&!mid)continue
      const need=size*size*(corners===4?.4:.12)
      let top=-1
      for(let j=ny-1;j>=0;j--){
        const c=this.id(i,j,k)
        if(this.flat[c]>need){top=j;this.roof[q]=this.flatY[c]/this.flat[c];break}
      }
      if(top<0)for(let j=ny-1;j>=0;j--)if(this.occ[this.id(i,j,k)]){top=j;this.roof[q]=o[1]+(j+.6)*height;break}
      const base=max(0,floor((g+.15-o[1])/height))
      if(top<base)continue
      this.base[q]=base
      for(let j=base;j<=top;j++){
        const c=this.id(i,j,k)
        this.occ[c]=1;this.solid[c]=mid&&corners===4&&j<top?2:1;this.total++
      }
    }
    delete this.flat;delete this.flatY
    this.layer=new Int32Array(ny);this.layer0=new Int32Array(ny)
    for(let c=0;c<this.count;c++)if(this.solid[c])this.layer0[floor(c/(nx*nz))]++
    this.layer.set(this.layer0)
    this.occ0=this.occ.slice()
    // Decorations that hang clear of the frame from the start only fall with their neighbours.
    this.loose=new Uint8Array(this.count)
    if(poly)for(const c of this.unsupported())this.loose[c]=1
  }
  // Load reaches the ground straight down for free; every sideways step costs one, and a
  // cell more than REACH steps from a standing column comes down.
  unsupported(){
    const {nx,ny,nz}=this,REACH=4,cost=new Uint8Array(this.count).fill(255)
    let now=[]
    for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
      const b=this.base[i+nx*k]
      if(b<0)continue
      const c=this.id(i,b,k)
      if(this.occ[c]){cost[c]=0;now.push(c)}
    }
    const L=nx*nz
    for(let d=0;d<=REACH;d++){
      const next=[]
      for(let q=0;q<now.length;q++){
        const c=now[q]
        if(cost[c]!==d)continue
        const [i,j,k]=this.split(c)
        if(j+1<ny&&this.occ[c+L]&&cost[c+L]>d){cost[c+L]=d;now.push(c+L)}
        for(const [ok,e] of [[i>0,c-1],[i<nx-1,c+1],[k>0,c-nx],[k<nz-1,c+nx],[j>0,c-L]])
          if(ok&&this.occ[e]&&cost[e]>d+1){cost[e]=d+1;next.push(e)}
      }
      now=next
    }
    const out=[]
    for(let c=0;c<this.count;c++)if(this.occ[c]&&cost[c]>REACH&&!this.keep[c]&&!this.loose?.[c])out.push(c)
    return out
  }
  blocks(x,y,z){
    if(!this.poly)return false
    const c=this.cellAt(x,y,z)
    return c>=0&&this.occ[c]&&this.solid[c]>0&&y<this.roof[c%(this.nx*this.nz)]&&insidePoly(x,z,this.poly)
  }
  // Height of the highest standing surface at or below y.
  top(x,z,y){
    if(!this.poly)return -1e3
    const c=this.cellAt(x,this.o[1]+.01,z)
    if(c<0||this.base[c]<0||!insidePoly(x,z,this.poly))return -1e3
    const L=this.nx*this.nz
    for(let j=min(this.ny-1,floor((y-this.o[1])/this.height));j>=this.base[c];j--){
      const e=c+j*L
      if(!this.occ[e]||!this.solid[e])continue
      const h=min(this.o[1]+(j+1)*this.height,this.roof[c])
      if(h<=y)return h
    }
    return -1e3
  }
  // Returns the cells that break within r of a point.
  hit(x,y,z,r,power){
    const b=this.box
    if(x+r<b.min.x||x-r>b.max.x||y+r<b.min.y||y-r>b.max.y||z+r<b.min.z||z-r>b.max.z)return []
    const {o,size,height,nx,ny,nz}=this,out=[]
    const range=(v,a,s,n)=>[max(0,floor((v-r-a)/s)),min(n-1,floor((v+r-a)/s))]
    const [i0,i1]=range(x,o[0],size,nx),[j0,j1]=range(y,o[1],height,ny),[k0,k1]=range(z,o[2],size,nz)
    const gap=(v,a,s,e)=>max(0,a+e*s-v,v-a-(e+1)*s),L=nx*nz,gx=[],gz=[]
    for(let i=i0;i<=i1;i++)gx.push(gap(x,o[0],size,i)**2)
    for(let k=k0;k<=k1;k++)gz.push(gap(z,o[2],size,k)**2)
    for(let j=j0;j<=j1;j++){
      const dy=gap(y,o[1],height,j)**2
      for(let k=k0;k<=k1;k++){
        const dz=dy+gz[k-k0]
        if(dz>=r*r)continue
        for(let i=i0,c=i0+nx*k+L*j;i<=i1;i++,c++){
          if(!this.occ[c]||this.keep[c])continue
          const d2=dz+gx[i-i0]
          if(d2>=r*r)continue
          if((this.hp[c]-=power*(1-.6*Math.sqrt(d2)/r))<=0)out.push(c)
        }
      }
    }
    return out
  }
  // Clears cells and returns [cell, positions, colours] for the debris.
  remove(cells){
    const out=[],L=this.nx*this.nz
    for(const c of cells){
      if(!this.occ[c])continue
      this.occ[c]=0
      if(!this.poly)this.touched.add(c%L)
      if(this.solid[c]){this.dead++;this.layer[floor(c/L)]--}
      const a=this.first[c]*3,b=this.first[c+1]*3
      if(b>a){
        // The pieces fly apart, so each face gets corners of its own.
        const {pos,col,index}=this,from=this.start[c]*3,n=this.start[c+1]*3-from,p=new Float32Array(n*3),q=new Uint8Array(n*4)
        for(let i=0;i<n;i++){
          const v=index[from+i],e=i*3,g=v*3,h=i*4,k=v*4
          p[e]=pos[g];p[e+1]=pos[g+1];p[e+2]=pos[g+2];q[h]=col[k];q[h+1]=col[k+1];q[h+2]=col[k+2];q[h+3]=col[k+3]
        }
        this.saved.push([a,pos.slice(a,b)])
        pos.fill(0,a,b)
        this.attr.addUpdateRange(a,b-a)
        out.push([c,p,q])
      }else out.push([c,null,null])
    }
    this.attr.needsUpdate=true
    return out
  }
  // Cells that can no longer stand after the last removal.
  collapse(){
    if(!this.poly){
      // A prop falls together with whatever its column was holding up.
      const out=[],L=this.nx*this.nz
      for(const q of this.touched){
        let gone=false
        for(let j=0;j<this.ny;j++){
          const c=q+j*L
          if(this.occ0[c]&&!this.occ[c])gone=true
          else if(gone&&this.occ[c])out.push(c)
        }
      }
      this.touched.clear()
      return out
    }
    const L=this.nx*this.nz
    // A storey that has lost most of its mass gives way under everything above it.
    let weak=-1
    for(let j=0;j<this.ny;j++)if(this.layer0[j]>=6&&this.layer[j]<this.layer0[j]*.42&&this.layer[j]>0){weak=j;break}
    const set=new Set(this.unsupported())
    if(weak>=0)for(let c=weak*L;c<this.count;c++)if(this.occ[c]&&!this.keep[c])set.add(c)
    if(this.dead+set.size>this.total*.8)for(let c=0;c<this.count;c++)if(this.occ[c]&&!this.keep[c])set.add(c)
    return [...set]
  }
  get ruin(){return this.total?this.dead/this.total:0}
  restore(){
    const any=this.saved.length>0;this.touched.clear()
    for(const [a,slice] of this.saved)this.pos.set(slice,a)
    this.saved=[];this.dead=0;this.fallen=false
    this.occ.set(this.occ0);this.hp.fill(1);this.layer.set(this.layer0)
    // Buildings nobody touched need no new upload.
    if(any){this.attr.clearUpdateRanges();this.attr.needsUpdate=true}
  }
}
