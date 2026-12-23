// The player and the students share one instanced, jointed figure. Instance 0 is the player.
import * as T from 'three'
import {block,join} from './fx.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {insidePoly} from './smash.js'
import {talks,eyes,toRole,ruins,cries} from './roles.js'
const {random,sin,cos,PI,floor,hypot,atan2,min,max,abs}=Math
const rnd=(a,b)=>a+(b-a)*random(),any=a=>a[floor(random()*a.length)]
const white=0xffffff
const parts={
  torso:[join([block(.46,.6,.28,0,0,0,white),block(.4,.14,.26,0,-.33,0,0x9a9a9a)]),[0,1.1,0]],
  head:[join([block(.35,.36,.34,0,.18,0,white)]),[0,1.42,0]],
  face:[join([block(.05,.075,.02,-.085,.2,.176,0x2a2020),block(.05,.075,.02,.085,.2,.176,0x2a2020),block(.1,.025,.02,0,.085,.176,0x9c4a3c)]),[0,1.42,0]],
  hair:[join([block(.4,.14,.4,0,.37,-.01,white),block(.4,.26,.12,0,.2,-.16,white)]),[0,1.42,0]],
  bag:[join([block(.35,.44,.17,0,0,-.23,white),block(.24,.17,.06,0,-.08,-.34,0xc8c8c8)]),[0,1.13,0]],
  legL:[join([block(.18,.74,.2,0,-.37,0,white),block(.19,.09,.3,0,-.76,.04,0xf2f2f2)]),[-.115,.82,0]],
  legR:[join([block(.18,.74,.2,0,-.37,0,white),block(.19,.09,.3,0,-.76,.04,0xf2f2f2)]),[.115,.82,0]],
  armL:[join([block(.14,.5,.16,0,-.22,0,white),block(.12,.12,.13,0,-.52,0,0xffd2ae)]),[.31,1.36,0]],
  armR:[join([block(.14,.5,.16,0,-.22,0,white),block(.12,.12,.13,0,-.52,0,0xffd2ae)]),[-.31,1.36,0]]
}
// Varsity jacket: striped knit cuffs on white sleeves; the front and back are drawn below.
const cuff=join([block(.155,.11,.175,0,-.42,0,0x121214),block(.16,.018,.18,0,-.395,0,white),block(.16,.018,.18,0,-.445,0,white)])
parts.cuffL=[cuff,[.31,1.36,0]];parts.cuffR=[cuff,[-.31,1.36,0]]
parts.collar=[join([block(.3,.09,.3,0,.035,0,0x121214),block(.31,.016,.31,0,.02,0,white),block(.31,.016,.31,0,.055,0,white)]),[0,1.36,0]]
// Lab coats and suits, and what else tells the three roles apart.
parts.coat=[join([block(.5,.62,.3,0,-.02,-.004,white),block(.5,.34,.04,0,-.49,-.135,white),block(.12,.34,.3,-.19,-.49,-.004,white),block(.12,.34,.3,.19,-.49,-.004,white),block(.16,.5,.012,0,.05,.149,0xe9edf2)]),[0,1.1,0]]
parts.tie=[join([block(.07,.4,.02,0,.03,.163,white),block(.1,.07,.03,0,.26,.163,white)]),[0,1.1,0]]
parts.glasses=[join([block(.13,.1,.02,-.085,.2,.186,0x1b1b20),block(.13,.1,.02,.085,.2,.186,0x1b1b20),block(.09,.06,.022,-.085,.2,.188,0xcfe6f2),block(.09,.06,.022,.085,.2,.188,0xcfe6f2),block(.05,.02,.02,0,.21,.186,0x1b1b20)]),[0,1.42,0]]
parts.tired=[join([block(.09,.03,.02,-.085,.145,.177,0x8f6d78),block(.09,.03,.02,.085,.145,.177,0x8f6d78)]),[0,1.42,0]]
parts.messy=[join([block(.12,.16,.12,-.12,.48,-.02,white),block(.1,.13,.1,.1,.47,.06,white),block(.13,.1,.12,.04,.48,-.12,white)]),[0,1.42,0]]
const extras=new Set(['coat','tie','glasses','tired','messy'])
function jacketArt(){
  const c=document.createElement('canvas');c.width=1024;c.height=640
  const g=c.getContext('2d'),gold='#c79a3c'
  g.fillStyle='#121214';g.fillRect(0,0,1024,640)
  g.fillStyle='#fff';for(const y of [548,580,612])g.fillRect(0,y,1024,14)
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
  const word=(t,x,y,size,line)=>{
    g.font='900 '+size+'px "Rockwell","Roboto Slab","Courier New",serif'
    g.lineWidth=line;g.strokeStyle=gold;g.strokeText(t,x,y);g.fillStyle='#fff';g.fillText(t,x,y)
  }
  // Front, on the left half: placket, snaps, chest letter, pockets.
  g.fillStyle='#2a2a2e';g.fillRect(252,0,8,540)
  g.fillStyle='#fff';for(let i=0;i<5;i++){g.beginPath();g.arc(256,50+i*112,13,0,7);g.fill()}
  word('D',385,150,150,14)
  g.strokeStyle=gold;g.lineWidth=5;for(const q of [44,33]){g.beginPath();g.arc(128,145,q,0,7);g.stroke()}
  g.strokeStyle='#fff';g.lineWidth=13;for(const k of [-1,1]){g.beginPath();g.moveTo(256+k*120,390);g.lineTo(256+k*165,490);g.stroke()}
  // Back, on the right half: arched name and a gold elephant.
  const name='DONGGUK'
  for(let i=0;i<7;i++){
    const a=(i-3)*.27
    g.save();g.translate(768+Math.sin(a)*235,315-Math.cos(a)*215);g.rotate(a);word(name[i],0,0,92,9);g.restore()
  }
  word('UNIV.',768,218,86,9)
  g.fillStyle=gold;g.beginPath();g.ellipse(768,335,48,50,0,0,7);g.fill()
  for(const k of [-1,1]){g.beginPath();g.ellipse(768+k*76,325,46,54,k*.35,0,7);g.fill()}
  g.beginPath();g.moveTo(738,360);g.lineTo(798,360);g.lineTo(778,500);g.lineTo(758,500);g.fill()
  g.strokeStyle='#121214';g.lineWidth=5
  for(let y=400;y<495;y+=20){g.beginPath();g.moveTo(745,y);g.lineTo(791,y);g.stroke()}
  g.fillStyle='#121214';for(const k of [-1,1]){g.beginPath();g.arc(768+k*22,328,6,0,7);g.fill()}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  return t
}
function jacketGeometry(){
  const front=new T.PlaneGeometry(.47,.62),back=new T.PlaneGeometry(.47,.62).rotateY(PI)
  const shift=(g,u)=>{const a=g.attributes.uv;for(let i=0;i<4;i++)a.setX(i,a.getX(i)*.5+u)}
  shift(front,0);shift(back,.5)
  front.translate(0,0,.146);back.translate(0,0,-.146)
  return mergeGeometries([front,back])
}
const tops=[0xf2ede2,0x2d3a55,0x8a9a78,0xc9c4ba,0x3a3a3f,0xb34a3a,0x6d87a8,0xd9b46a,0xe8661f,0xe8661f,0x5b4636]
const pants=[0x33384a,0x23242a,0x7b8ba6,0xb9a888,0x52504c],hairs=[0x1d1715,0x2b1d17,0x4b2f20,0x171718,0x7a4d2a]
const skins=[0xffd9b8,0xf6c79f,0xe9b48a],bags=[0x23242a,0x5a6a52,0x374766,0xd8d0c0,0x9a3d2e]
const panic=['뭐야 뭐야','도망쳐!','이거 실화냐','에타에 올려!','건물이…?!']
const cheer=['휴강이다!!','종강이다!!','등록금 돌려줘!','와 과제 없다!']

// above: seen from high up without perspective, as in the diorama view.
export function people(scene,world,count,above=false){
  const N=count+1,mesh={},root=new T.Matrix4(),local=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),one=new T.Vector3(1,1,1),c=new T.Color()
  const material=new T.MeshLambertMaterial({vertexColors:true})
  for(const [k,[geo]] of Object.entries(parts)){
    const m=mesh[k]=new T.InstancedMesh(geo,material,N)
    m.frustumCulled=false;scene.add(m)
  }
  const jacket=mesh.jacket=new T.InstancedMesh(jacketGeometry(),new T.MeshLambertMaterial({map:jacketArt()}),N)
  jacket.frustumCulled=false;scene.add(jacket)
  const worn=new Set(['jacket','cuffL','cuffR','collar']),places=Object.fromEntries(Object.entries(parts).map(([k,p])=>[k,p[1]]))
  places.jacket=places.torso
  const disc=new T.CircleGeometry(.42,12).rotateX(-PI/2)
  const blob=new T.InstancedMesh(disc,new T.MeshBasicMaterial({color:0x2a1a24,transparent:true,opacity:.34,depthWrite:false}),N)
  blob.frustumCulled=false;scene.add(blob)
  // Only figures in view are sent to the graphics card, packed from slot 1; slot 0 is the player.
  const colors={},plain=new Set(['face','cuffL','cuffR','collar','glasses','tired','jacket']),small=new Set(['face','cuffL','cuffR','collar','tie','glasses','tired','messy'])
  for(const k in mesh){mesh[k].count=1;mesh[k].instanceMatrix.setUsage(T.DynamicDrawUsage);if(!plain.has(k)){colors[k]=new Float32Array(N*3);mesh[k].setColorAt(0,c.set(white));mesh[k].instanceColor.setUsage(T.DynamicDrawUsage)}}
  blob.count=1;blob.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const order=Object.keys(places)
  function dress(i,look){
    for(const [k,h] of Object.entries({torso:look.top,armL:look.sleeve||look.top,armR:look.sleeve||look.top,legL:look.pants,legR:look.pants,hair:look.hair,head:look.skin,bag:look.bag,coat:look.coat||white,tie:look.tie||0x8a2f2a,messy:look.hair})){
      c.set(h).toArray(colors[k],i*3)
      if(i===0){mesh[k].instanceColor.array.set(colors[k].subarray(0,3));mesh[k].instanceColor.needsUpdate=true}
    }
  }
  // What each part needs when it is drawn, and whose colour each slot holds.
  const LIMB={legL:1,legR:2,armL:3,cuffL:3,armR:4,cuffR:4}
  const recs=order.map(k=>({k,m:mesh[k],at:places[k],limb:LIMB[k]||0,col:colors[k],own:new Int32Array(N).fill(-1),hi:0}))
  const lacks=(p,k)=>(k==='bag'&&p.nobag)||(worn.has(k)&&!p.jacket)||(extras.has(k)&&!p[k])
  function tint(t,slot,i){
    if(!t.col||t.own[slot]===i)return
    const a=t.col,b=t.m.instanceColor.array
    t.own[slot]=i;b[slot*3]=a[i*3];b[slot*3+1]=a[i*3+1];b[slot*3+2]=a[i*3+2];t.hi=max(t.hi,slot+1)
  }
  // Someone upright on their feet: the part matrices are written out directly.
  function stand(i,p,far){
    const kit=far?p.few??=recs.filter(t=>!lacks(p,t.k)&&!small.has(t.k)):p.kit??=recs.filter(t=>!lacks(p,t.k))
    const w=one.x,c=cos(p.yaw)*w,s=sin(p.yaw)*w,a=p.amp*sin(p.phase)
    for(const t of kit){
      const [x,y,z]=t.at,o=t.limb,b=o?o===1?a:o===2?-a:o===3?p.armL??-a*.8:p.armR??a*.8:0,cb=b?cos(b):1,sb=b?sin(b):0,slot=t.m.count++,m=t.m.instanceMatrix.array,e=slot*16
      m[e]=c;m[e+1]=0;m[e+2]=-s;m[e+3]=0;m[e+4]=s*sb;m[e+5]=cb*w;m[e+6]=c*sb;m[e+7]=0;m[e+8]=s*cb;m[e+9]=-sb*w;m[e+10]=c*cb;m[e+11]=0
      m[e+12]=p.x+c*x+s*z;m[e+13]=p.y+y*w;m[e+14]=p.z-s*x+c*z;m[e+15]=1
      tint(t,slot,i)
    }
    if(!far)local.makeScale(w,1,w).setPosition(p.x,p.y+.04,p.z).toArray(blob.instanceMatrix.array,blob.count++*16)
  }
  const zero=new T.Matrix4().makeScale(0,0,0),bend={}
  // pose: x,y,z, yaw, pitch/roll tumble, stride phase, and the two arm angles
  function pose(i,p,hand,far=false){
    q.setFromEuler(e.set(p.tx||0,p.yaw+(p.twist||0),p.tz||0,'YXZ'))
    // Tumble about the hips rather than the feet.
    const lift=p.tx||p.tz?.95:0
    root.compose(v.set(p.x,p.y+lift*(p.drop??1),p.z),q,one)
    const s=p.amp*sin(p.phase)
    bend.legL=p.legL??s;bend.legR=p.legR??-s;bend.armL=bend.cuffL=p.armL??-s*.8;bend.armR=bend.cuffR=p.armR??s*.8
    for(const t of recs){
      const k=t.k,gone=lacks(p,k),m=t.m
      if(i&&(gone||(far&&small.has(k))))continue
      const slot=i?m.count++:0
      if(gone){m.setMatrixAt(0,zero);m.instanceMatrix.addUpdateRange(0,16);m.instanceMatrix.needsUpdate=true;continue}
      const [x,y,z]=places[k],left=k==='armL'||k==='cuffL',right=k==='armR'||k==='cuffR'
      if((left||right)&&p.swing)local.makeRotationFromEuler(e.set(bend[k],left?p.swing[0]:p.swing[1],left?p.swing[2]:p.swing[3],'YXZ')).setPosition(x,y-lift,z)
      else if(bend[k])local.makeRotationX(bend[k]).setPosition(x,y-lift,z)
      else local.makeTranslation(x,y-lift,z)
      local.premultiply(root)
      if(k==='armR'&&hand)hand.copy(local)
      local.toArray(m.instanceMatrix.array,slot*16)
      if(i)tint(t,slot,i)
      else{m.instanceMatrix.addUpdateRange(0,16);m.instanceMatrix.needsUpdate=true}
    }
    const g=i===0||p.state==='fly'||p.state==='down'?world.floorAt(p.x,p.z,p.y+.5):p.y,r=max(.2,1-(p.y-g)*.12)
    local.makeScale(r,1,r).setPosition(p.x,g+.04,p.z)
    if(!far)local.toArray(blob.instanceMatrix.array,(i?blob.count++:0)*16)
    if(!i){blob.instanceMatrix.addUpdateRange(0,16);blob.instanceMatrix.needsUpdate=true}
  }
  // A walking graph from the diorama's mapped routes.
  const nodes=[],bucket=new Map(),key=(x,z)=>floor(x/4)+1000*floor(z/4)
  // The map leaves out the paths of the plaza, the pavement around it and the front of the old hall.
  const line=(...p)=>{
    const points=[]
    for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],n=max(1,Math.round(hypot(c-a,d-b)/5));for(let k=i>1?1:0;k<=n;k++)points.push([a+(c-a)*k/n,0,b+(d-b)*k/n])}
    return {kind:'walk',points}
  }
  const more=[line([-17,-38],[13,-41],[43,-38],[45,-8],[43,22],[13,24],[-17,22],[-19,-8],[-17,-38]),line([-36,28],[-17,27],[13,28],[43,27],[72,28]),line([-17,22],[-17,27]),line([43,22],[43,27]),line([-32,-1],[-19,-1])]
  for(let i=0;i<8;i++){
    const a=i*PI/4,at=(r,d=0)=>[13+cos(a)*r-sin(a)*d,-8+sin(a)*r+cos(a)*d]
    if(i%4===2)for(const k of [-1,1])more.push(line(at(8),at(18,9.6*k),at(32,5*k)))
    else more.push(line(at(8),at(i%2?41:31)))
  }
  for(const {points,kind} of [...world.routes,...more]){
    // On campus the roads are walked as well, over their whole width.
    const road=kind==='road',gap=road?4:1.6
    let prev=-1
    for(let i=0;i<points.length;i++){
      const [x,,z]=points[i],n=nodes.length
      if(prev>=0&&hypot(nodes[prev].x-x,nodes[prev].z-z)<gap&&i<points.length-1)continue
      nodes.push({x,z,road,to:[]})
      if(prev>=0){nodes[n].to.push(prev);nodes[prev].to.push(n)}
      prev=n
      const k=key(x,z);if(!bucket.has(k))bucket.set(k,[]);bucket.get(k).push(n)
    }
  }
  nodes.forEach((a,n)=>{
    for(let i=-1;i<2;i++)for(let k=-1;k<2;k++)for(const m of bucket.get(key(a.x,a.z)+i+1000*k)??[])
      if(m!==n&&!a.to.includes(m)&&hypot(nodes[m].x-a.x,nodes[m].z-a.z)<3)a.to.push(m)
  })
  // Loose ends are joined to the next path, so that nobody paces up and down a short piece.
  const clear=(a,b)=>{
    const n=Math.ceil(hypot(a.x-b.x,a.z-b.z));let y=world.groundAt(a.x,a.z)
    for(let k=1;k<=n;k++){
      const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n,g=world.groundAt(x,z)
      if(abs(g-y)>.7||world.blocked(x,g+1,z))return false
      y=g
    }
    return true
  }
  {
    const part=nodes.map(()=>-1),mark=(n,id)=>{const l=[n];while(l.length){const i=l.pop();if(part[i]===id)continue;part[i]=id;l.push(...nodes[i].to)}}
    const tie=(n,m)=>{nodes[n].to.push(m);nodes[m].to.push(n)}
    // From a walk onto the road beside it, and across, every few steps.
    nodes.forEach((a,n)=>{
      if(a.road||n%5&&a.to.length>1)return
      let best=9,at=-1
      for(let i=-3;i<4;i++)for(let k=-3;k<4;k++)for(const m of bucket.get(key(a.x,a.z)+i+1000*k)??[])if(nodes[m].road&&!a.to.includes(m)){
        const d=hypot(nodes[m].x-a.x,nodes[m].z-a.z);if(d<best&&clear(a,nodes[m])){best=d;at=m}
      }
      if(at>=0)tie(n,at)
    })
    nodes.forEach((a,n)=>{if(part[n]<0)mark(n,n)})
    for(let n=0;n<nodes.length;n++)if(nodes[n].to.length<2){
      const a=nodes[n],near=nodes.map((b,m)=>[hypot(b.x-a.x,b.z-a.z),m]).filter(([d,m])=>d<24&&part[m]!==part[n]).sort((u,v)=>u[0]-v[0]).slice(0,12).find(([,m])=>clear(a,nodes[m]))
      if(near){tie(n,near[1]);mark(near[1],part[n])}
    }
    // An end beside another stretch of the same network opens onto it.
    for(let n=0;n<nodes.length;n++)if(nodes[n].to.length<2){
      const a=nodes[n],known=new Set([n]);let rim=[n]
      for(let k=0;k<6;k++){rim=rim.flatMap(i=>nodes[i].to).filter(i=>!known.has(i));for(const i of rim)known.add(i)}
      const near=nodes.map((b,m)=>[hypot(b.x-a.x,b.z-a.z),m]).filter(([d,m])=>d<14&&!known.has(m)).sort((u,v)=>u[0]-v[0]).slice(0,8).find(([,m])=>clear(a,nodes[m]))
      if(near)tie(n,near[1])
    }
  }
  // The open plaza has no mapped walks, so give it two rings to stroll around.
  {
    const first=nodes.length,n=12
    for(let i=0;i<n;i++){const k=i%2?1:.55;nodes.push({x:14+13*k*cos(i*PI/6),z:-7+9*k*sin(i*PI/6),to:[]})}
    for(let i=0;i<n;i++){
      const a=nodes[first+i];a.to.push(first+(i+1)%n,first+(i+n-1)%n,first+(i+5)%n)
      const near=nodes.slice(0,first).map((q,m)=>[hypot(q.x-a.x,q.z-a.z),m]).sort((u,v)=>u[0]-v[0])[0]
      if(i%3===0&&near&&near[0]<40){a.to.push(near[1]);nodes[near[1]].to.push(first+i)}
    }
  }
  // Nobody leaves the campus.
  const home=nodes.map(n=>insidePoly(n.x,n.z,world.border));nodes.forEach(n=>n.to=n.to.filter(m=>home[m]))
  const usable=nodes.map((n,i)=>i).filter(i=>nodes[i].to.length&&home[i]&&!world.blocked(nodes[i].x,world.groundAt(nodes[i].x,nodes[i].z)+1,nodes[i].z))
  const students=[]
  let out=students // those who are out and about
  // How many people stand in each 9 m square; new arrivals and turnings favour the empty ones.
  const heads=new Map(),area=(x,z)=>floor(x/9)+500*floor(z/9),full=n=>heads.get(area(n.x,n.z))||0
  function census(){heads.clear();for(const s of out){const k=area(s.x,s.z);heads.set(k,(heads.get(k)||0)+1)}}
  // The emptiest of a few random spots.
  function quiet(from){
    let best=any(from),least=1e9
    for(let k=0;k<14&&least>0;k++){const i=any(from),d=full(nodes[i]);if(d<least){least=d;best=i}}
    const k=area(nodes[best].x,nodes[best].z);heads.set(k,(heads.get(k)||0)+1)
    return best
  }
  const wide=()=>rnd(-2.6,2.6)
  function place(s,at=quiet(usable)){
    const n=nodes[at]
    Object.assign(s,{x:n.x+rnd(-1.8,1.8),z:n.z+rnd(-1.8,1.8),from:at,goal:any(n.to),state:'walk',tx:0,tz:0,t:0,phase:rnd(0,6),amp:.6,drop:1,side:wide(),speed:rnd(.95,2.1),px:0,pz:0,vx:0,vy:0,vz:0,hits:0})
    if(world.blocked(s.x,world.groundAt(s.x,s.z)+1,s.z)){s.x=n.x;s.z=n.z}
    s.y=world.groundAt(s.x,s.z)
  }
  // Start a good share of them around the plaza, where the player begins.
  const central=usable.filter(i=>hypot(nodes[i].x-15,nodes[i].z+2)<58)
  for(let i=0;i<count;i++){
    // Mostly undergraduates, some graduate students in lab coats, a few professors.
    const kind=random()<.8?'student':random()<.72?'grad':'prof',jacket=kind==='student'&&random()<.6,s={i:i+1,yaw:0,kind,jacket,nobag:kind!=='student'||random()<(jacket?.85:.3)}
    if(kind==='grad')Object.assign(s,{coat:random()<.7,tired:true,messy:true,glasses:random()<.4})
    if(kind==='prof')Object.assign(s,{coat:true,tie:true,glasses:random()<.8})
    const suit=any([0x3b4256,0x5a4a3c,0x2f3336,0x6b6257])
    dress(i+1,{top:jacket?0x121214:kind==='prof'?0xf2f0ea:any(tops),sleeve:jacket?0xf6f4ee:kind==='prof'?suit:s.coat?0xf4f5f2:0,coat:kind==='prof'?suit:0xf4f5f2,tie:any([0x8a2f2a,0x2f5a8a,0xe8571a]),
      pants:kind==='prof'?0x2c3140:any(pants),hair:kind==='prof'?any([0x9a9a9e,0xc9c9cc,0x4a4543]):any(hairs),skin:any(skins),bag:any(bags)})
    place(s,central.length&&i<count*.16?quiet(central):quiet(usable));students.push(s)
  }
  if(above)students.sort(()=>random()-.5) // so that the few of the night are not all in the plaza
  let say=()=>{}
  function knock(s,dx,dz,power,up=.6){
    const d=hypot(dx,dz)||1
    Object.assign(s,{armL:undefined,armR:undefined,state:'fly',vx:dx/d*power+rnd(-1,1),vz:dz/d*power+rnd(-1,1),vy:power*up+rnd(0,2),t:0,spin:rnd(5,9)*(random()<.5?-1:1),roll:rnd(-4,4),bounced:false,drop:1})
    s.y+=.1
    if(random()<.6)say(s,any(cries[s.kind]))
  }
  const chat=(s,weapon,ruined,role)=>{const r=random();say(s,any(r<.25?eyes[weapon]:r<.42?toRole[role]:ruined&&r<.55?ruins:talks[s.kind]),true)}
  function scare(x,z,r,happy){
    let said=0
    for(const s of students){
      if(s.state!=='walk'&&s.state!=='flee')continue
      const d=hypot(s.x-x,s.z-z)
      if(d>r)continue
      s.state='flee';s.t=rnd(4,8);s.dir=atan2(s.x-x,s.z-z)+rnd(-.5,.5)
      if(said<4&&random()<.5){say(s,any(happy?cheer:panic));said++}
    }
  }
  // Keeps company around the player: walkers from far off rejoin on a nearby path,
  // out of sight or at a distance.
  let gather=0
  function company(dt,px,pz,lx,lz,want){
    if((gather-=dt)>0)return
    gather=.25
    let near=0;const far=[]
    for(const s of students){const d=hypot(s.x-px,s.z-pz);if(d<48)near++;else if(d>95&&s.state==='walk')far.push(s)}
    if(near>=want||!far.length)return
    const spots=usable.filter(i=>{const dx=nodes[i].x-px,dz=nodes[i].z-pz,d=hypot(dx,dz);return d<70&&d>(dx*lx+dz*lz<0?14:42)&&full(nodes[i])<3})
    if(spots.length)for(let k=0;k<2&&far.length;k++)place(far.splice(floor(random()*far.length),1)[0],quiet(spots))
  }
  const turnTo=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*min(1,k)
  // People keep an arm's length apart: neighbours are found in 1.5 m squares.
  const cells=new Map(),GAP=1.5,spot=(x,z)=>floor(x/GAP)+4000*floor(z/GAP)
  function apart(dt){
    cells.clear()
    for(const s of out){
      if(s.state!=='walk'&&s.state!=='flee')continue
      const k=spot(s.x,s.z),l=cells.get(k);s.px=s.pz=0
      if(l)l.push(s);else cells.set(k,[s])
    }
    for(const list of cells.values())for(const s of list)for(let i=-1;i<2;i++)for(let k=-1;k<2;k++)for(const o of cells.get(spot(s.x+i*GAP,s.z+k*GAP))??[]){
      if(o.i<=s.i)continue
      let dx=s.x-o.x,dz=s.z-o.z,d=hypot(dx,dz)
      if(d>=GAP)continue
      if(d<.01){dx=rnd(-1,1);dz=rnd(-1,1);d=hypot(dx,dz)||1}
      const f=(GAP-d)/d;s.px+=dx*f;s.pz+=dz*f;o.px-=dx*f;o.pz-=dz*f
    }
    for(const list of cells.values())for(const s of list)if(s.px||s.pz){
      const l=hypot(s.px,s.pz),m=min(1,l)*2.4*dt/l,x=s.x+s.px*m,z=s.z+s.pz*m
      if(!world.blocked(x,s.y+1,z)&&abs(world.groundAt(x,z)-s.y)<.6){s.x=x;s.z=z}
    }
  }
  let count9=0,frozen=0,tick=0,push=0
  const all=[...Object.values(mesh),blob]
  function update(dt,px,pz,lx=0,lz=0,cam){
    if((count9-=dt)<0){count9=.6;census()}
    frozen=max(0,frozen-dt)
    tick++;push+=dt
    if(!frozen&&tick&1){apart(push);push=0}
    const whole=dt
    for(const s of out){
      // Walkers who are out of sight or far away take one long step now and then.
      dt=whole
      if(s.state==='walk'&&!frozen){s.debt=(s.debt||0)+dt;if(tick+s.i&s.rest)continue;dt=min(.25,s.debt)}
      s.debt=0
      if(frozen&&s.state!=='fly'&&s.state!=='down'){s.amp=.05;s.armL=s.armR=-2.9}
      else if(s.state==='walk'){
        s.armL=s.armR=undefined
        const n=nodes[s.goal],a=nodes[s.from],l=hypot(n.x-a.x,n.z-a.z)||1
        const side=s.side*(n.road&&a.road?1.35:1),gx=n.x-(n.z-a.z)/l*side,gz=n.z+(n.x-a.x)/l*side,dx=gx-s.x,dz=gz-s.z
        if(hypot(dx,dz)<.7){
          const ways=n.to.filter(m=>m!==s.from)
          const old=s.from;s.from=s.goal
          // At a junction the emptier way is likelier.
          let sum=0;const odds=ways.map(m=>sum+=1/(1+full(nodes[m]))**2),r=random()*sum
          s.goal=ways.length?ways[max(0,odds.findIndex(o=>o>=r))]:old
          if(random()<.12)s.side=wide()
        }
        s.yaw=turnTo(s.yaw,atan2(dx,dz),dt*7)
        const x=s.x+sin(s.yaw)*s.speed*dt,z=s.z+cos(s.yaw)*s.speed*dt
        // Walk back towards the middle of the path where its edge is walled.
        if(world.blocked(x,s.y+1,z)&&!world.blocked(s.x,s.y+1,s.z)){s.side*=.5;s.stuck=(s.stuck||0)+dt;if(s.stuck>2){s.stuck=0;s.x=a.x;s.z=a.z;s.side=0}}
        else{s.x=x;s.z=z;s.stuck=0}
        s.phase+=dt*s.speed*4.6;s.amp=.55
        s.y=world.groundAt(s.x,s.z)
      }else if(s.state==='flee'){
        s.t-=dt
        const nx=s.x+sin(s.dir)*5.2*dt,nz=s.z+cos(s.dir)*5.2*dt
        if(world.blocked(nx+sin(s.dir)*.6,s.y+1,nz+cos(s.dir)*.6)||abs(world.groundAt(nx,nz)-s.y)>.7||!insidePoly(nx,nz,world.border))s.dir+=rnd(1,2.4)
        else{s.x=nx;s.z=nz}
        s.yaw=turnTo(s.yaw,s.dir,dt*10);s.phase+=dt*15;s.amp=1
        s.y=world.groundAt(s.x,s.z)
        if(s.t<0){
          // Rejoin the nearest route.
          let best=1e9
          for(const i of usable){const d=hypot(nodes[i].x-s.x,nodes[i].z-s.z);if(d<best){best=d;s.goal=i}}
          s.from=nodes[s.goal].to[0];s.state='walk'
        }
      }else if(s.state==='fly'){
        s.t+=dt;s.vy-=20*dt
        const nx=s.x+s.vx*dt,nz=s.z+s.vz*dt
        if(world.blocked(nx,s.y+.9,nz)){s.vx*=-.35;s.vz*=-.35}else{s.x=nx;s.z=nz}
        s.y+=s.vy*dt;s.tx+=s.spin*dt;s.tz+=s.roll*dt;s.amp=1;s.phase+=dt*16
        const g=world.floorAt(s.x,s.z,s.y+1)
        if(s.y<=g&&s.vy<0){
          s.y=g
          if(!s.bounced&&s.vy<-5){s.bounced=true;s.vy*=-.35;s.vx*=.5;s.vz*=.5}
          else{s.state='down';s.t=rnd(2,3.6);s.tx=-PI/2;s.tz=0;s.amp=.15;s.drop=.18}
        }
      }else if(s.state==='down'){
        s.t-=dt;s.y=world.floorAt(s.x,s.z,s.y+.5)
        if(s.t<.5){const k=max(0,s.t/.5);s.tx=-PI/2*k;s.drop=1-.82*k}
        if(s.t<=0){s.tx=0;s.drop=1;s.y=world.groundAt(s.x,s.z);s.state='flee';s.t=rnd(3,6);s.dir=atan2(s.x-px,s.z-pz)}
      }
    }
    // Draw those in view. Nobody stands right in front of the lens, and small parts are left off far figures.
    for(const m of Object.values(mesh))m.count=1
    blob.count=1
    if(solo)return
    const eye=cam?.position
    if(cam)frustum.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    for(const s of out){
      let d=0;s.rest=3
      if(cam){
        d=hypot(s.x-eye.x,s.y+1-eye.y,s.z-eye.z)
        if((!above&&(d<1.9||d>300))||!frustum.intersectsSphere(ball.set(v.set(s.x,s.y+1,s.z),1.8)))continue
      }
      const far=above?tiny:d>48
      s.rest=above?tiny?1:0:d>90?1:0
      if(s.tx||s.tz||s.state==='fly'||s.state==='down')pose(s.i,s,null,far);else stand(s.i,s,far)
    }
    for(const {instanceMatrix:a,count} of all){a.clearUpdateRanges();a.addUpdateRange(0,count*16);a.needsUpdate=true}
    // Colours are sent only for slots that changed hands.
    for(const t of recs)if(t.hi){const a=t.m.instanceColor;a.clearUpdateRanges();a.addUpdateRange(0,t.hi*3);a.needsUpdate=true;t.hi=0}
  }
  let solo=false,tiny=false
  const frustum=new T.Frustum(),clip=new T.Matrix4(),ball=new T.Sphere()
  return {students,layers(f){for(const m of all)f(m.layers)},limit(n,scale=1,far=false){out=students.slice(0,n);one.setScalar(scale);tiny=far},alone(on){solo=on},get shown(){return mesh.torso.count},spot(p,a,b){const l=usable.filter(i=>{const d=hypot(nodes[i].x-p.x,nodes[i].z-p.z);return d>a&&d<b});return l.length?nodes[any(l)]:null},company,pose,dress,freeze(t){frozen=t},get frozen(){return frozen},knock,scare,chat,update,reset(){frozen=0;heads.clear();for(const s of students){place(s);s.armL=s.armR=undefined}},onSay(f){say=f},get graph(){return [nodes.length,usable.length,nodes.filter(n=>n.to.length<2).length,nodes.filter(n=>n.road).length]}}
}
