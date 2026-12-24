import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {raise,lighting,inTurn,bounds,groundAt,buddha} from './world.js'
import {effects,sounds,block,join,paint} from './fx.js'
import {people} from './people.js'
import overview from './overview.jpg'
import {load,turns} from './load.js'
import {roles,missions,gradeOf,TERMS,termName} from './roles.js'
import {cars as makeCars} from './cars.js'
const {sin,cos,PI,min,max,hypot,atan2,random,floor,abs}=Math
const $=s=>document.querySelector(s)
const rnd=(a,b)=>a+(b-a)*random(),clamp=(v,a,b)=>max(a,min(b,v))
const touch=matchMedia('(pointer: coarse)').matches
if(touch)document.body.classList.add('touch')

let role=roles[0],weapons=role.weapons,weapon=0

const canvas=$('#view')
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
// Very large windows are drawn a little softer rather than slower.
let scaling=1
const ratioNow=()=>max(.5,min(1.5,devicePixelRatio,Math.sqrt(2.4e6/(innerWidth*innerHeight)))*scaling)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.15,480)
// The glow around explosions costs more than the campus itself, so only high quality has it.
let composer=null
function makeComposer(){
  composer=new EffectComposer(renderer,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:2}))
  composer.addPass(new RenderPass(scene,camera))
  const bloom=new UnrealBloomPass(new T.Vector2(4,4),.55,.6,1.65),full=bloom.setSize
  bloom.setSize=(w,h)=>full.call(bloom,w/2,h/2) // glow is soft anyway
  composer.addPass(bloom);composer.addPass(new OutputPass())
}
// Resizing blanks the canvas, so it waits until just before the next frame is drawn.
let dirty=false
function resize(){
  dirty=false
  const ratio=ratioNow();renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false)
  if(composer){composer.setPixelRatio(ratio);composer.setSize(innerWidth,innerHeight)}
  // A tall screen would see the campus through a slit, so it gets a wider lens.
  camera.aspect=innerWidth/innerHeight;camera.fov=62+26*clamp((1-camera.aspect)/.5,0,1);camera.updateProjectionMatrix()
}
addEventListener('resize',()=>dirty=true);resize()

function choose(i){
  weapon=(i+weapons.length)%weapons.length
  for(const host of ['#pick-list','#slots'])[...$(host).children].forEach((b,k)=>b.setAttribute('aria-pressed',k===weapon))
  $('#weapon').textContent=weapons[weapon].name;$('#hit i').textContent=weapons[weapon].icon
}
let onRole=()=>{}
function setRole(r){
  role=r;weapons=r.weapons
  for(const e of $('#roles').children)e.setAttribute('aria-pressed',e.dataset.id===r.id)
  $('#slots').innerHTML=$('#pick-list').innerHTML=''
  $('#about').innerHTML=r.text+`<span>${r.weapons.map(w=>w.icon).join('')}</span>`
  weapons.forEach((w,i)=>{
    const b=document.createElement('button');b.type='button';b.title=w.name;b.setAttribute('aria-label',`${i+1}번 ${w.name}`);b.className=w.big?'big':''
    b.innerHTML=`<kbd>${i+1}</kbd><i>${w.icon}</i><s></s>`
    b.onclick=()=>choose(i);$('#slots').append(b)
    const c=document.createElement('button');c.type='button';c.className='card'+(w.big?' big':'')
    c.innerHTML=`<kbd>${i+1}</kbd><i>${w.icon}</i><b>${w.name}</b><small>${w.text}</small>`
    c.onclick=()=>{choose(i);picker(false)};$('#pick-list').append(c)
  })
  choose(0);onRole()
}
roles.forEach((r,i)=>{
  const b=document.createElement('button');b.type='button';b.className='role';b.dataset.id=r.id
  b.innerHTML=`<canvas width="260" height="220" aria-hidden="true"></canvas><b>${r.icon} ${r.name}</b><small>${r.text}</small><span class="arms">${r.weapons.map(w=>`<i title="${w.name}">${w.icon}</i>`).join('')}</span><em id="best-${r.id}"></em>`
  b.onclick=()=>setRole(r);$('#roles').append(b)
})
// Beside the roles: a look at the whole campus, as in the diorama this game grew from.
let tourOpen=()=>{}
{
  const b=document.createElement('button');b.type='button';b.className='role look'
  b.innerHTML=`<img src="${overview}" alt=""><b>🗺️ <span class="desk">캠퍼스 </span>둘러보기</b><small>부수기 전의 동국대 캠퍼스를 하늘에서 3D 디오라마로 구경합니다.</small><em>3D 전경 · 낮과 밤</em>`
  b.onclick=()=>tourOpen();$('#roles').append(b)
}
setRole(role)

// Let the title paint first. Fetching and building the campus happens in short turns, so that a
// role can be chosen meanwhile.
const told=k=>{const p=Math.round(k*100)+'%';$('#go').textContent='캠퍼스 짓는 중… '+p;$('#go').style.setProperty('--done',p)}
requestAnimationFrame(()=>setTimeout(async()=>{
  try{
    const source=await load(touch?'campus-lite':'campus',self.parcel,k=>told(k*.4))
    await boot(await turns(raise(source||(await import('./scratch.js')).built(),touch),k=>told(.4+k*.5)))
  }catch(e){console.error(e);$('#go').textContent='불러오지 못했어요: '+e.message}
}))

let picker=()=>{}
async function boot(campus){
  const sound=sounds()
  scene.add(campus.group)
  // Nothing in the campus ever moves as a whole, so its places are worked out only this once.
  campus.group.updateMatrixWorld(true);campus.group.updateMatrixWorld=()=>{}
  renderer.setOpaqueSort(inTurn)
  campus.casting.due=()=>renderer.shadowMap.needsUpdate;scene.onAfterRender=campus.whole
  const light=lighting(scene,renderer,touch?1536:2048,touch?16:9),fx=effects(scene,groundAt)
  const crowd=people(scene,campus,touch?140:340),traffic=makeCars(scene,campus,touch?6:10,touch?10:18),buzz=n=>{if(touch)try{navigator.vibrate?.(n)}catch{}}
  const total=campus.buildings.length
  const me={x:21,y:0,z:-7,vy:0,vx:0,vz:0,yaw:0,phase:0,amp:0,jumps:0,ground:true}
  me.y=campus.floorAt(me.x,me.z,60)
  let yaw=.05,pitch=-.06,running=false,cool=0,swing=1,shake=0,power=0,score=0,hits=0,wrecked=0,razed=0,wrecks=0,time=0,blessed=-9
  const keys=new Set(),stick={x:0,y:0},look=new T.Vector3(),eye=new T.Vector3(),hand=new T.Matrix4()
  const shots=[],feed=[]

  // Held weapons and the charging elephant.
  const cyl=(a,b,h,x,y,z,c,n=10)=>paint(new T.CylinderGeometry(a,b,h,n).translate(x,y,z),c)
  const tube=(a,b,h,y,z,c)=>paint(new T.CylinderGeometry(a,b,h,12).rotateX(PI/2).translate(0,y,z),c)
  const upright=list=>join(list).rotateX(PI/2).translate(0,-.35,.35) // carried level by a raised arm
  const flat=(w,h,...rest)=>join([block(w,h,.1,0,-.75,.1,...rest)])
  // A little person: the freeloader who gets thrown and the graduate students who run.
  const buddy=(top,skin=0xffd9b8,hair=0x1d1715)=>join([block(.46,.62,.28,0,.2,0,top),block(.35,.36,.34,0,.7,0,skin),block(.4,.14,.4,0,.9,0,hair),block(.4,.24,.12,0,.74,-.15,hair),
    block(.18,.7,.2,-.115,-.5,.12,0x33384a),block(.18,.7,.2,.115,-.5,-.12,0x33384a),block(.14,.5,.16,-.32,.3,.16,top),block(.14,.5,.16,.32,.3,-.16,top),block(.05,.07,.02,-.085,.72,.176,0x2a2020),block(.05,.07,.02,.085,.72,.176,0x2a2020)])
  const horn=c=>join([paint(new T.CylinderGeometry(.28,.07,.6,14,1,true).rotateX(PI/2).translate(0,-.55,.4),0xf4f1ea),paint(new T.CylinderGeometry(.3,.28,.08,14,1,true).rotateX(PI/2).translate(0,-.55,.72),c),block(.1,.12,.2,0,-.55,.06,c)]).rotateX(PI/2)
  const gradeSheet=join([block(.42,.56,.03,0,-.75,.1,0xffffff),block(.06,.34,.05,-.08,-.75,.1,0xd01818),block(.2,.06,.05,.0,-.61,.1,0xd01818),block(.15,.06,.05,-.02,-.75,.1,0xd01818)])
  const stampShape=k=>join([block(.5*k,.16*k,.5*k,0,-.95,.05,0xc8281c),block(.4*k,.08*k,.4*k,0,-.83,.05,0x3a2a22),cyl(.08*k,.12*k,.34*k,0,-.66,.05,0x8a5a33)])
  const held={
    bat:join([block(.06,.5,.06,0,-.78,0,0x2b2320),block(.09,.3,.09,0,-1.15,0,0xc99a5b),block(.13,.55,.13,0,-1.55,0,0xd9ae72)]),
    hammer:join([block(.08,1.5,.08,0,0,0,0x8a5a33),block(.5,.48,.95,0,.75,0,0x4b4f57),block(.54,.52,.12,0,.75,.42,0xd9812a),block(.54,.52,.12,0,.75,-.42,0xd9812a)]).rotateX(PI*.5).translate(0,-.55,.62),
    ice:upright([tube(.1,.1,.8,-.5,.6,0x5b3a22),block(.2,.24,.7,0,-.5,.1,0x2f7a4f),cyl(.17,.13,.42,0,-.2,.15,0x7a4a2a),cyl(.18,.18,.05,0,.02,.15,0xffffff),cyl(.02,.02,.3,.05,.15,.15,0x2f7a4f)]),
    zip:flat(.5,.4,0xf2c14b),
    rider:buddy(0x8a9a78).scale(.7,.7,.7).rotateX(PI).translate(0,-1.15,.1),
    click:join([block(.3,.14,.46,0,-.68,.1,0xf6f6f6),block(.02,.02,.2,0,-.6,.22,0x4a4a4a),block(.03,.03,.5,0,-.68,-.35,0x4a4a4a)]),
    end:horn(0xe0522a),
    paper:join([block(.42,.56,.12,0,-.78,.05,0xffffff),block(.3,.04,.14,0,-.62,.05,0xd01818),block(.3,.02,.14,0,-.72,.05,0x8a8a8a),block(.3,.02,.14,0,-.8,.05,0x8a8a8a),block(.3,.02,.14,0,-.88,.05,0x8a8a8a)]),
    pipette:upright([tube(.035,.09,.9,-.5,.75,0xe8f4ff),block(.16,.2,.5,0,-.48,.1,0xf4f5f2),tube(.06,.06,.2,-.48,-.22,0x5ac83a),block(.08,.26,.1,0,-.66,.05,0x3a3f4a)]),
    can:upright([tube(.16,.16,.55,-.5,.3,0x2b3a8a),tube(.161,.161,.14,-.5,.3,0xd8ff3a),tube(.12,.15,.05,-.5,.6,0xd0d4d8)]),
    review:upright([-.12,0,.12].map(x=>paint(new T.CylinderGeometry(.045,.045,.8,8).rotateX(PI/2).translate(x,-.5,.4),0xd62a22)).concat([block(.4,.12,.2,0,-.5,.1,0x2b3140)])),
    final:join([block(.44,.44,.07,0,-.75,.1,0x26355f),block(.22,.15,.08,0,-.61,.1,0xc9ced6),block(.32,.17,.08,0,-.85,.1,0xffffff)]),
    hole:join([paint(new T.SphereGeometry(.22,14,10).translate(0,-.72,.1),0x120a20),paint(new T.TorusGeometry(.32,.035,6,24).rotateX(1.1).translate(0,-.72,.1),0xb06bff)]),
    gpu:join([block(.55,.3,.1,0,-.72,.1,0x1d1f24),paint(new T.CylinderGeometry(.11,.11,.04,14).rotateX(PI/2).translate(-.13,-.72,.17),0x49e6ff),paint(new T.CylinderGeometry(.11,.11,.04,14).rotateX(PI/2).translate(.13,-.72,.17),0x49e6ff),block(.04,.4,.04,.24,-.45,.1,0xc9ced6)]),
    chalk:join([block(.07,.26,.07,0,-.66,.05,0xffffff)]),
    roll:join([block(.52,.95,.09,0,-1.05,0,0x23262e),block(.42,.74,.1,.02,-1.05,0,0xf6efe0),block(.18,.06,.12,0,-.62,0,0xc9a24a)]),
    stamp:stampShape(1),
    pointer:upright([tube(.04,.04,.5,-.5,.25,0x26282b),tube(.03,.03,.05,-.5,.52,0xff3b2f)]),
    lab:horn(0x3b4256),
    rain:gradeSheet,
    close:stampShape(1.6).translate(0,.3,0)
  }
  const heldMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  for(const k in held){const m=held[k]=new T.Mesh(held[k],heldMat);m.matrixAutoUpdate=false;m.frustumCulled=false;scene.add(m)}
  // What each weapon throws or fires.
  const arrow=new T.Shape([[0,1],[.62,.28],[.24,.24],[.44,-.3],[.24,-.4],[.02,.14],[-.24,-.12]].map(p=>new T.Vector2(...p)))
  const missileShape=join([paint(new T.CylinderGeometry(.12,.12,.7,8).rotateX(PI/2),0xd5d5cd),paint(new T.ConeGeometry(.14,.3,8).rotateX(PI/2).translate(0,0,.5),0xd0432a),block(.5,.03,.2,0,0,-.3,0x44484c),block(.03,.5,.2,0,0,-.3,0x44484c)])
  const ammo={
    ice:block(.3,.3,.3,0,0,0,0xd8f4ff),zip:join([block(.7,.52,.12,0,0,0,0xf2c14b),block(.26,.1,.13,-.18,.3,0,0xf2c14b),block(.05,.5,.14,.12,0,0,0x5a4a2a)]),
    rider:buddy(0x8a9a78),click:paint(new T.ExtrudeGeometry(arrow,{depth:.16,bevelEnabled:false}).rotateX(PI/2).scale(.8,.8,.8),0xffffff),
    pipette:paint(new T.SphereGeometry(.14,8,6).scale(1,1,2),0x7dff5a),review:join([paint(new T.CylinderGeometry(.09,.09,.9,8).rotateX(PI/2),0xd62a22),paint(new T.ConeGeometry(.09,.24,8).rotateX(PI/2).translate(0,0,.56),0x26282b)]),
    final:join([block(.6,.6,.1,0,0,0,0x26355f),block(.3,.2,.11,0,.19,0,0xc9ced6),block(.44,.24,.11,0,-.14,0,0xffffff)]),
    chalk:paint(new T.CylinderGeometry(.06,.06,.42,7).rotateX(PI/2),0xffffff),lab:buddy(0xf4f5f2,0xf0d2b4)
  }
  // Glowing pieces: values above one feed the bloom.
  const glow=(h,k,o=1)=>new T.MeshBasicMaterial({color:new T.Color(h).multiplyScalar(k),transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,fog:false})
  const beam=new T.Group(),rod=new T.CylinderGeometry(1,1,1,10,1,true).rotateX(PI/2).translate(0,0,.5)
  const beamCore=new T.Mesh(rod,glow(0xffe0d8,3)),beamHalo=new T.Mesh(rod,glow(0xff2a1a,1.6,.45))
  beam.add(beamCore,beamHalo);beam.visible=false;scene.add(beam);beam.traverse(o=>o.frustumCulled=false)
  const pillar=new T.Group(),pillarCore=new T.Mesh(rod,glow(0xe4fcff,3.2)),pillarHalo=new T.Mesh(rod,glow(0x20c8ff,1.5,.4))
  pillar.add(pillarCore,pillarHalo);pillar.rotation.x=PI/2;pillar.visible=false;scene.add(pillar);pillar.traverse(o=>o.frustumCulled=false)
  let beamTime=0,orbit=null,nova=null
  const holes=[0,1,2].map(()=>{
    const g=new T.Group(),disk=new T.Mesh(new T.RingGeometry(1.15,2.6,48,1),new T.MeshBasicMaterial({color:new T.Color(0xa050ff).multiplyScalar(2.4),transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
    const rim=new T.Mesh(new T.RingGeometry(1.02,1.22,48),new T.MeshBasicMaterial({color:new T.Color(0xffd9a0).multiplyScalar(3),side:T.DoubleSide}))
    g.add(new T.Mesh(new T.SphereGeometry(1,28,20),new T.MeshBasicMaterial({color:0,fog:false})),disk,rim)
    disk.rotation.x=rim.rotation.x=1.2;g.visible=false;scene.add(g)
    return {g,disk,pull:null}
  })
  const meteorShape=new T.IcosahedronGeometry(3.4,1),letter=join([block(.9,4.2,.7,-1,0,0,0xff3018),block(3,.9,.7,.05,1.7,0,0xff3018),block(2.2,.9,.7,-.3,.1,0,0xff3018)])
  {const p=meteorShape.attributes.position;for(let i=0;i<p.count;i++){const k=1+.13*sin(p.getX(i)*2.1+p.getY(i)*3.3)*cos(p.getZ(i)*2.7);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}meteorShape.computeVertexNormals()}
  const meteorMat=new T.MeshLambertMaterial({color:0x4a3730,emissive:0xff4a10,emissiveIntensity:.8,flatShading:true}),letterMat=glow(0xff4a20,3)
  const falls=[]
  const letters=(size,m)=>{const g=new T.Group(),f=new T.Mesh(letter,m),b=f.clone();f.position.z=size;b.position.z=-size;b.rotation.y=PI;g.add(f,b);return g}
  function meteorMesh(k){const g=letters(3.6,letterMat);g.add(new T.Mesh(meteorShape,meteorMat));g.rotation.y=yaw+PI;g.scale.setScalar(k);g.visible=false;scene.add(g);return g}
  function stampMesh(){const g=new T.Group(),f=letters(.4,letterMat);f.position.y=2.6;g.add(new T.Mesh(stampBig,heldMat),f);g.rotation.y=yaw+PI;scene.add(g);return g}
  const stampBig=join([block(4.6,1,4.6,0,.5,0,0xc8281c),block(3.6,.5,3.6,0,1.2,0,0x3a2a22)])
  // The cancellation stamp is as wide as a lecture building.
  const pressMesh=(()=>{
    const c=document.createElement('canvas');c.width=512;c.height=256
    const g=c.getContext('2d');g.fillStyle='#c8281c';g.fillRect(0,0,512,256);g.strokeStyle='#fff';g.lineWidth=14;g.strokeRect(22,22,468,212)
    g.fillStyle='#fff';g.font='180px NeoDGM,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('폐강',256,136)
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
    const o=new T.Group(),face=new T.MeshLambertMaterial({map:t})
    o.add(new T.Mesh(new T.BoxGeometry(32,14,32).translate(0,7,0),face),new T.Mesh(join([block(27,4,27,0,16,0,0x3a2a22),cyl(3.6,6,20,0,28,0,0x8a5a33,18),paint(new T.SphereGeometry(6.4,18,12).translate(0,40,0),0x9a6a3d)]),heldMat))
    o.visible=false;scene.add(o);return o
  })()
  const ball=(x,y,z,a,b,c,h)=>paint(new T.SphereGeometry(1,10,8).scale(a,b,c).translate(x,y,z),h).toNonIndexed()
  const cube=(...a)=>block(...a).toNonIndexed()
  const grey=0x8f8b91,elephant=new T.Group()
  const elephantBody=new T.Mesh(join([ball(0,3,-.4,1.7,1.6,2.4,grey),ball(0,3.7,2.2,1.15,1.2,1.15,0x9a969c),ball(-1.5,3.7,2,.8,1.15,.18,0xa79a9f),ball(1.5,3.7,2,.8,1.15,.18,0xa79a9f),
    cube(.5,1.5,.5,0,2.6,3.3,grey),cube(.4,1.2,.42,0,1.5,3.55,grey),cube(.16,.16,1.1,-.6,2.9,3.6,0xfff4dc),cube(.16,.16,1.1,.6,2.9,3.6,0xfff4dc),
    ball(-.62,4,3.1,.13,.16,.1,0x1d1a20),ball(.62,4,3.1,.13,.16,.1,0x1d1a20),cube(2.6,.14,2,0,4.55,-.5,0xe8571a),cube(2.7,1.3,.12,0,3.9,-1.5,0xe8571a)]),new T.MeshLambertMaterial({vertexColors:true}))
  elephant.add(elephantBody);elephant.visible=false;scene.add(elephant)
  const legs=[[-.95,1.1],[.95,1.1],[-.95,-1.7],[.95,-1.7]].map(([x,z])=>{
    const l=new T.Mesh(block(.75,2.1,.75,0,-1.05,0,0x7f7b82),elephantBody.material);l.position.set(x,2.1,z);elephant.add(l);return l
  })
  let charge=null

  // --- destruction ---
  const word=$('#toast');let wordTimer
  function toast(t,sub=''){word.innerHTML='';const b=document.createElement('b');b.textContent=t;word.append(b);if(sub){const e=document.createElement('span');e.textContent=sub;word.append(e)};word.classList.add('on');clearTimeout(wordTimer);wordTimer=setTimeout(()=>word.classList.remove('on'),2600)}
  const key=(s,c)=>s.name+c
  function openRooms(s,c){
    const [i,j,k]=s.split(c),L=s.nx*s.nz
    for(const [ok,e] of [[i>0,c-1],[i<s.nx-1,c+1],[k>0,c-s.nx],[k<s.nz-1,c+s.nx],[j>0,c-L],[j<s.ny-1,c+L]])
      if(ok&&s.occ[e]&&s.solid[e]===2){const [x,y,z]=s.center(e);fx.open(key(s,e),x,y-s.height/2,z)}
  }
  function breakCells(s,cells,from,push,falling,low=1e9){
    const live=cells.filter(c=>s.occ[c])
    if(!live.length)return 0
    if(falling&&low===1e9)for(const c of live)low=min(low,s.center(c)[1])
    const chunks=[],many=live.length
    for(const [c,pos,col] of s.remove(live)){
      const center=s.center(c),delay=falling?(center[1]-low)*.045+random()*.18:0
      if(s.poly)fx.shut(key(s,c))
      chunks.push({pos,col,center,size:s.size,delay})
      if(s.solid[c]){
        if(random()<min(1,420/many))fx.litter(center,col,delay)
        if(random()<min(1,(falling?50:14)/many))fx.puff(...center,{n:falling?5:4,r:2,size:falling?7:4.5,speed:falling?3:2.4,life:falling?3:1.9,delay,alpha:.42})
      }else if(random()<min(1,8/many))fx.puff(...center,{n:3,r:1,size:2,life:1,delay})
    }
    fx.debris(chunks,from,push)
    if(s.poly)for(const c of live)openRooms(s,c)
    return live.filter(c=>s.solid[c]).length
  }
  let slowmo=0,lastSlow=-9
  const linger=t=>{if(time-lastSlow>7){lastSlow=time;slowmo=t}}
  // Large collapses are spread over several frames, lowest cells first.
  const queue=[]
  let turn1=0,cost=.03 // milliseconds one cell takes on this machine
  function crumble(){
    if(!queue.length)return
    const full=floor(clamp((queue.length>3?5:4)/cost,24,260)),from=performance.now();let budget=full
    while(queue.length&&budget>0){
      // Each waiting building gets a share, so that they come down together.
      turn1=(turn1+1)%queue.length
      const q=queue[turn1],part=q.cells.splice(0,min(budget,max(16,floor(full/min(4,queue.length)))))
      budget-=part.length
      const live=part.filter(c=>q.s.occ[c]).length
      gain(q.s,breakCells(q.s,part,q.from,q.push||1.2,true,q.low),live)
      if(!q.cells.length){queue.splice(turn1,1);if(!queue.some(o=>o.s===q.s))q.s.doom=null}
    }
    cost+=((performance.now()-from)/(full-budget)-cost)*.3
    light.refresh()
  }
  let spent=0 // cells broken so far in this frame
  const settling=new Map() // structures waiting for a stability check
  function damage(x,y,z,r,amount,push){
    let broke=0
    for(const s of campus.structures){
      let cells=s.hit(x,y,z,r,amount)
      if(s.doom)cells=cells.filter(c=>!s.doom.has(c))
      if(!cells.length)continue
      broke+=cells.length
      if((spent+=cells.length)>70){
        // Heavy blows, and many in one frame, are worked off over the next frames.
        s.doom??=new Set();for(const c of cells)s.doom.add(c)
        const L=s.nx*s.nz;cells.sort((a,b)=>floor(a/L)-floor(b/L))
        queue.push({s,cells,low:s.center(cells[0])[1],from:[x,y,z],push:min(8,push)})
        if(!settling.has(s))settling.set(s,.22)
        continue
      }
      gain(s,breakCells(s,cells,[x,y,z],push,false),cells.length)
      if(!settling.has(s))settling.set(s,.22)
    }
    for(const t of campus.treesNear(x,z,r*.8+.6))if(y-r<t.y+t.h&&!t.down)fell(t,t.x-x,t.z-z)
    if(broke){light.refresh();bump(1)}
    return broke
  }
  function settle(dt){
    for(const [s,t] of settling){
      if(t>dt){settling.set(s,t-dt);continue}
      if(queue.some(q=>q.s===s))continue
      const cells=s.collapse()
      if(!cells.length){settling.delete(s);continue}
      const n=s.poly?cells.length:0,L=s.nx*s.nz
      cells.sort((a,b)=>floor(a/L)-floor(b/L))
      queue.push({s,cells,low:s.center(cells[0])[1],from:[(s.box.min.x+s.box.max.x)/2,s.box.min.y,(s.box.min.z+s.box.max.z)/2]})
      if(n>25){
        if(n>150)linger(.6)
        sound.collapse();shake=max(shake,min(1.5,.35+n/500))
        const c=s.box.getCenter(new T.Vector3())
        crowd.scare(c.x,c.z,70,s.ruin>.6)
      }else if(n)sound.crack()
      settling.set(s,.45)
    }
  }
  function gain(s,solid,cells){
    score+=(solid*.32+(cells-solid)*.02)*mult()
    power=min(100,power+solid*.16+(cells-solid)*.02)
    if(s.poly&&!s.fallen&&s.ruin>.7){
      s.fallen=true;wrecked++;razed++
      if(timed)left+=1
      toast(s.name+' 철거 완료',`${razed} / ${total}동`+(timed?' · +1초':''));track('building');sound.good();buzz(45)
      if(razed===total)renew=3.2
    }
  }
  const falling=[],hidden=new Set()
  function fell(t,dx,dz){t.down=true;t.fall=.001;t.dir=atan2(dx,dz);falling.push(t);track('tree');fx.puff(t.x,t.y+t.h*.6,t.z,{n:7,r:t.h*.25,size:.5,speed:3,life:1.6,color:0xe08a24,alpha:.95})}
  const m=new T.Matrix4(),m2=new T.Matrix4(),axis=new T.Vector3(),v=new T.Vector3()
  function timber(dt){
    for(let i=falling.length-1;i>=0;i--){
      const t=falling[i];t.fall+=dt
      const a=min(PI*.47,t.fall*t.fall*2.6),sink=max(0,t.fall-9)*.8
      m.makeRotationAxis(axis.set(cos(t.dir),0,-sin(t.dir)),a)
      m2.copy(t.home).setPosition(0,0,0).premultiply(m).setPosition(t.x,t.y+.15-sink,t.z)
      if(sink>4){m2.makeScale(0,0,0);falling.splice(i,1)}
      t.mesh.setMatrixAt(t.i,m2);t.mesh.instanceMatrix.needsUpdate=true
    }
  }
  function strikePeople(x,y,z,r,fling,test){
    let n=0
    for(const s of crowd.students){
      if(!standing(s))continue
      const dx=s.x-x,dy=s.y+.9-y,dz=s.z-z
      if(hypot(dx,dy,dz)>r||(test&&!test(dx,dz)))continue
      crowd.knock(s,dx+rnd(-.2,.2),dz+rnd(-.2,.2),fling*rnd(.7,1.1));n++;struck(1,s)
      fx.puff(s.x,s.y+1.2,s.z,{n:n<12?8:2,r:.2,size:.4,speed:7,life:.4,color:0xffc83a,alpha:1,hot:true,drop:6})
    }
    for(const c of traffic.list){
      if(c.state==='gone')continue
      const dx=c.x-x,dy=c.y+.7-y,dz=c.z-z
      if(hypot(dx,dy,dz)>r+1.3||(test&&!test(dx,dz)))continue
      traffic.strike(c,dx,dz,fling*.62,fling>18?1.2:.5);n++;struck(1);sound.crack()
      fx.puff(c.x,c.y+1,c.z,{n:16,r:.6,size:.35,speed:9,life:.7,color:0xffa03a,alpha:1,hot:true,drop:14})
    }
    return n
  }
  function bless(sub='마음이 평온해졌어요'){
    if(time-blessed<4)return
    blessed=time;sound.bell();toast('부처님은 부술 수 없습니다',sub)
  }
  let heat=0,heatAt=0
  function explode(x,y,z,w){
    if(w.id)source=w.id
    if(hypot(x-buddha.x,z-buddha.z)<w.r+buddha.r&&y<buddha.high+w.r)bless()
    damage(x,y,z,w.r,w.power,9)
    strikePeople(x,y,z,w.r+2.5,w.fling)
    // Overlapping blasts share their smoke and sparks.
    heat=min(6,heat*Math.exp(-(time-heatAt)*3)+1);heatAt=time
    const k=min(2.5,w.r/6.4),few=1/max(1,heat*.6),dim=max(.18,few)
    fx.puff(x,y,z,{n:22*k*few,r:1.5*k,size:3.6*k,speed:9*k,life:.6,color:w.tint||0xff7a1c,alpha:.75*dim,hot:true})
    fx.puff(x,y,z,{n:10*few,r:k,size:3*k,speed:5*k,life:.3,color:0xffe6a0,alpha:.9*dim,hot:true})
    fx.puff(x,y,z,{n:30*k*few,r:.6*k,size:.42,speed:19*k**.5,life:1.5,color:w.tint||0xffb040,alpha:1,hot:true,drop:15,up:1.3})
    fx.puff(x,y,z,{n:12*k*few,r:2.5*k,size:5.5*k**.6,speed:4*k,life:2.8,color:0x4d4540,alpha:.5})
    fx.puff(x,y+3,z,{n:5*k*few,r:1.5*k,size:6*k**.6,speed:7*k**.5,life:3.6,color:0x6b625a,alpha:.4,delay:.15})
    fx.wave(x,y,z,w.r*1.25,w.tint||0xffa048);fx.burn(x,y,z,min(15,w.r*.9))
    sound.boom();crowd.scare(x,z,38)
    shake=max(shake,clamp(1.5-hypot(x-me.x,z-me.z)/45,.1,1.2))
    // Standing on your own blast launches you instead of hurting you.
    const d=hypot(me.x-x,me.y+1-y,me.z-z)
    if(d<min(w.r,11)+1){me.vy=max(me.vy,11);me.ground=false;me.vx+=(me.x-x)/(d+.5)*9;me.vz+=(me.z-z)/(d+.5)*9}
  }
  traffic.onBoom((x,y,z)=>{wrecks++;track('car');explode(x,y,z,{r:4.6,power:2.2,fling:18})})

  // --- aiming and attacks ---
  // Where the pointer cannot be locked, the visible cursor aims; otherwise the middle of the view.
  const ray=new T.Vector3()
  function aim(reach=220){
    camera.getWorldDirection(look)
    const p=camera.position
    if(refused&&!locked&&cursor)ray.set(cursor.x/innerWidth*2-1,1-cursor.y/innerHeight*2,.5).unproject(camera).sub(p).normalize()
    else ray.copy(look)
    aim.hit=true
    for(let d=hypot(p.x-me.x,p.y-me.y-1.4,p.z-me.z);d<reach;d+=d<30?.35:1){
      const x=p.x+ray.x*d,y=p.y+ray.y*d,z=p.z+ray.z*d
      if(y<groundAt(x,z)||campus.blocked(x,y,z))return v.set(x,y,z)
    }
    aim.hit=false
    return v.copy(p).addScaledVector(ray,reach)
  }
  // The super weapons land exactly there, however far. Aimed at the sky they come down ahead.
  function target(){
    const g=aim(620)
    if(!aim.hit){const l=hypot(ray.x,ray.z)||1;g.x=me.x+ray.x/l*110;g.z=me.z+ray.z/l*110}
    g.x=clamp(g.x,bounds.x0,bounds.x1);g.z=clamp(g.z,bounds.z0,bounds.z1)
    if(!aim.hit)g.y=groundAt(g.x,g.z)+4
    return g
  }
  const ready={}
  const fling=(shape,w,x,y,z,vx,vy,vz,more)=>{
    const mesh=new T.Mesh(shape,heldMat);mesh.position.set(x,y,z);scene.add(mesh)
    const s={mesh,w,vx,vy,vz,t:0,...more};shots.push(s);return s
  }
  function attack(){
    const w=weapons[weapon],rate=boost>0?.5:1
    if(cool>0||charge?.riding||time<(ready[w.id]||0))return
    cool=min(w.wait,.3)*rate;ready[w.id]=time+w.wait*rate;swing=0;source=w.id
    const goal=(w.big?target():aim()).clone(),cx=me.x,cy=me.y+1.35,cz=me.z
    const d=new T.Vector3(goal.x-cx,goal.y-cy,goal.z-cz).normalize()
    me.yaw=atan2(d.x,d.z);me.face=.5
    const hx=cx+d.x*.9,hy=cy+.15,hz=cz+d.z*.9
    shoot[w.kind](w,{goal,d,cx,cy,cz,hx,hy,hz})
  }
  // One function per kind of weapon.
  // A streak from the hand to the spot shows where a super weapon went.
  function trail(g,w){
    const n=min(40,floor(g.distanceTo(me)/3))
    for(let i=1;i<=n;i++){const k=i/n;fx.puff(me.x+(g.x-me.x)*k,me.y+1.5+(g.y-me.y-1.5)*k,me.z+(g.z-me.z)*k,{n:1,r:.2,size:1.6,speed:.6,life:.3,color:w.tint,alpha:1,hot:true,delay:k*.12})}
  }
  const shoot={
    shot(w,{d,hx,hy,hz}){
      const j=.012
      fling(ammo[w.id],w,hx,hy,hz,(d.x+rnd(-j,j))*w.speed,(d.y+rnd(-j,j))*w.speed,(d.z+rnd(-j,j))*w.speed)
      fx.puff(hx+d.x*.5,hy,hz+d.z*.5,{n:2,r:.08,size:.6,speed:.8,life:.1,color:w.tint,alpha:.8,hot:true})
      w.id==='chalk'?sound.swing():sound.zap();shake=max(shake,.1)
    },
    lob(w,{d,hx,hy,hz}){fling(ammo[w.id],w,hx,hy,hz,d.x*22,d.y*22+5,d.z*22);sound.swing()},
    split(w,p){shoot.lob(w,p)},
    bounce(w,{d,hx,hy,hz}){const s=fling(ammo[w.id],w,hx,hy+.6,hz,d.x*25,d.y*25+4,d.z*25,{left:3});sound.swing();sound.yelp();cry(w.id,s.mesh.position,1)},
    swarm(w,{goal,d}){
      sound.launch()
      const side=new T.Vector3(cos(yaw),0,-sin(yaw)),n=w.count
      for(let i=0;i<n;i++){
        const a=(i-(n-1)/2)*34/n,e=w.spread
        fling(ammo[w.id],w,0,-90,0,d.x*16+side.x*a,d.y*16+rnd(9,16),d.z*16+side.z*a,{fast:max(1,goal.distanceTo(me)/70),home:goal.clone().add(new T.Vector3(rnd(-e,e),rnd(-3,e*.8),rnd(-e,e))),t:-i*.045}).mesh.visible=false
      }
      if(w.big){toast('수강신청 시작!','정원 0명 남음');shake=max(shake,.4)}
    },
    beam(w,{goal}){laser(goal,w)},
    hole(w,{goal,d,cx,cy,cz}){
      const slot=holes.find(h=>!h.pull)
      if(!slot)return
      slot.pull={x:goal.x,y:max(goal.y,groundAt(goal.x,goal.z)+10),z:goal.z,t:0,step:0,w};sound.warp();trail(goal,w)
    },
    drop(w,{goal}){
      const y=max(goal.y,groundAt(goal.x,goal.z))
      falls.push({mesh:stampMesh(),x:goal.x,y,z:goal.z,ox:0,oz:0,high:38,time:.3,t:0,w,tail:false});sound.swing()
    },
    rain(w,{goal}){
      for(let i=0;i<w.count;i++){
        const a=i*2.4,l=w.spread*Math.sqrt(i/w.count),x=goal.x+cos(a)*l,z=goal.z+sin(a)*l
        const y=i?groundAt(x,z)+rnd(2,14):max(goal.y,groundAt(x,z))
        falls.push({mesh:meteorMesh(.95),x,y,z,ox:-look.x*18+rnd(-24,24),oz:-look.z*18+rnd(-18,18),high:120,time:1,t:-i*.06,w,tail:true})
      }
      sound.fall();toast('전원 F','이의신청은 받지 않습니다');crowd.scare(goal.x,goal.z,40)
    },
    press(w,{goal}){
      const y=groundAt(goal.x,goal.z)
      const mesh=pressMesh;mesh.visible=true;mesh.scale.setScalar(2);mesh.rotation.y=yaw+PI
      falls.push({mesh,x:goal.x,y,z:goal.z,ox:0,oz:0,high:210,time:.75,t:0,w,keep:.9})
      sound.fall();toast('폐강','수강 인원이 미달되었습니다');crowd.scare(goal.x,goal.z,45)
    },
    orbit(w,{goal}){
      orbit={x:goal.x,z:goal.z,y:groundAt(goal.x,goal.z),t:0,step:0,w};sound.warp();sound.launch();toast('GPU 100% 가동','랩실 전기가 나갔습니다')
    },
    nova(w,{goal}){
      const {x,z}=goal,y=groundAt(x,z)
      nova={x,y,z,t:0,step:0,r:4,w};trail(goal,w)
      fx.wave(x,y+1,z,w.r,w.tint,1.1);fx.wave(x,y+1,z,w.r*.6,0xfff4c8,.8)
      sound.trumpet();sound.quake();shake=1.2;linger(.45);toast('종강!!!','모든 수업이 끝났습니다')
      for(let i=0;i<7;i++)fx.puff(x,y+3,z,{n:16,r:1.5,size:.5,speed:26,life:2.2,color:[0xff5a5a,0xffd34d,0x5ad1ff,0x7dff8a,0xff8ae0,0xffffff,0xff9a3a][i],alpha:1,hot:i%2===0,drop:11,up:1.6})
    },
    runners(w,{goal,cx,cz}){
      const a=atan2(goal.x-cx,goal.z-cz)
      for(let i=0;i<w.count;i++){
        const b=a+(i-(w.count-1)/2)*.17,x=cx+sin(b)*1.6,z=cz+cos(b)*1.6
        const s=fling(ammo.lab,w,x,groundAt(x,z)+.95,z,sin(b)*17,0,cos(b)*17,{run:true,phase:i*1.7})
        if(i%2)cry('lab',s.mesh.position,1)
      }
      sound.whistle()
    },
    cone(w,{d,cx,cy,cz}){
      sound.launch();shake=max(shake,.22)
      const cone=(dx,dz)=>(dx*look.x+dz*look.z)/(hypot(dx,dz)*hypot(look.x,look.z)||1)>.72
      strikePeople(cx,cy,cz,w.reach,w.fling,cone)
      for(const q of [3,7,11,15]){
        const x=cx+d.x*q,y=max(cy+d.y*q,groundAt(cx+d.x*q,cz+d.z*q)+1),z=cz+d.z*q
        fx.puff(x,y,z,{n:5,r:q*.2,size:.7+q*.12,speed:4,life:.35,color:w.tint,alpha:.55,hot:true})
        damage(x,y,z,w.r,w.power,11)
      }
      if(random()<.2)crowd.scare(cx,cz,26)
    },
    melee(w,{d,cx,cy,cz}){
      sound.swing()
      const heavy=w.id==='hammer'
      setTimeout(()=>{
        source=w.id
        // A melee blow lands on the first thing in reach.
        let hit=null,x=cx+d.x*w.reach*.6,y=cy+d.y*w.reach*.6,z=cz+d.z*w.reach*.6
        for(let q=.3;q<=w.reach;q+=.15){
          hit=campus.blocked(cx+d.x*q,cy+d.y*q,cz+d.z*q)
          if(hit){x=cx+d.x*q;y=cy+d.y*q;z=cz+d.z*q;break}
        }
        const front=(dx,dz)=>(dx*look.x+dz*look.z)>-.3
        const n=strikePeople(cx+look.x*1.2,cy,cz+look.z*1.2,w.reach*.72,w.fling,front)
        if(n){sound.punch();sound.yelp();shake=max(shake,.16);if(n>2)linger(.12)}
        const broke=damage(x,y,z,w.r,w.power,heavy?7:4)
        if(hit===buddha){bless();return}
        if(broke){
          sound.crack();shake=max(shake,heavy?.45:.18)
          fx.puff(x,y,z,{n:heavy?16:6,r:.3,size:.28,speed:9,life:.5,color:0xffb050,alpha:1,hot:true,drop:12})
          if(heavy)fx.wave(x,y,z,3.4,0xffd8a0,.3)
        }
        else if(hit){sound.punch();fx.puff(x,y,z,{n:6,r:.3,size:.9,speed:2,life:.7})}
      },heavy?70:35)
    }
  }
  function laser(goal,w){
    // The beam starts at the muzzle and burns whatever lies along it.
    const from=new T.Vector3(me.x-cos(yaw)*.35+look.x*.9,me.y+1.5,me.z+sin(yaw)*.35+look.z*.9),to=goal.clone().sub(from),far=min(170,to.length())
    to.normalize()
    const end=from.clone().addScaledVector(to,far)
    beam.position.copy(from);beam.lookAt(end);beamTime=.12;beam.visible=true;beam.userData.far=far
    if(damage(end.x,end.y,end.z,w.r,w.power,5)&&random()<.3)sound.crack()
    if(campus.blocked(end.x+to.x*.4,end.y+to.y*.4,end.z+to.z*.4)===buddha)bless()
    fx.puff(end.x,end.y,end.z,{n:9,r:.4,size:.4,speed:10,life:.7,color:0xff8a5a,alpha:1,hot:true,drop:14})
    fx.puff(end.x,end.y,end.z,{n:2,r:.3,size:2.6,speed:1,life:.2,color:w.tint,alpha:.9,hot:true})
    if(random()<.35)fx.burn(end.x,end.y,end.z,1.5)
    if(random()<.03)cry(w.id,end)
    sound.zap();shake=max(shake,.17)
    const along=(o,h)=>{
      const t=(o.x-from.x)*to.x+(o.y+h-from.y)*to.y+(o.z-from.z)*to.z
      return t>0&&t<far+1&&hypot(from.x+to.x*t-o.x,from.y+to.y*t-o.y-h,from.z+to.z*t-o.z)
    }
    for(const s of crowd.students){const q=standing(s)&&along(s,.9);if(q!==false&&q<1){crowd.knock(s,to.x,to.z,15);struck(1,s)}}
    for(const c of traffic.list){const q=c.state!=='gone'&&c.state!=='fly'&&along(c,.7);if(q!==false&&q<1.8){traffic.strike(c,to.x,to.z,8,.7);struck(1)}}
  }
  function wonders(dt){
    beamTime-=dt;beam.visible=beamTime>0
    if(beam.visible){const k=.7+random()*.5,f=beam.userData.far;beamCore.scale.set(.09*k,.09*k,f);beamHalo.scale.set(.34*k,.34*k,f)}
    for(let i=falls.length-1;i>=0;i--){
      const q=falls[i];q.t+=dt
      q.mesh.visible=q.t>0
      if(q.t<0)continue
      const k=1-min(1,q.t/q.time),x=q.x+q.ox*k,z=q.z+q.oz*k
      let y=q.y+q.high*k
      if(q.done){
        // The giant stamp rests for a moment, then is lifted off again.
        const up=max(0,q.t-q.time-q.keep);y=q.y+up*up*160
        if(up>1){q.mesh.visible=false;falls.splice(i,1);continue}
      }
      q.mesh.position.set(x,y,z)
      if(q.tail){
        fx.puff(x,y+2,z,{n:3,r:1.6,size:4,speed:3,life:.5,color:0xff6a18,alpha:.7,hot:true})
        if(random()<.5)fx.puff(x,y+4,z,{n:1,r:2,size:4.5,speed:2,life:1.4,color:0x4a403a,alpha:.5})
      }
      if(k===0&&!q.done){
        if(q.keep)q.done=true
        else{scene.remove(q.mesh);falls.splice(i,1)}
        explode(q.x,q.y+1,q.z,q.w);cry(q.w.id,q)
        if(q.w.big){
          sound.quake();shake=1.3;linger(.4)
          if(q.keep){
            damage(q.x,q.y+20,q.z,q.w.r*.8,q.w.power,2);fx.wave(q.x,q.y+2,q.z,85,q.w.tint,1.2)
            for(let a=0;a<20;a++){const X=q.x+cos(a*.314)*40,Z=q.z+sin(a*.314)*40;fx.puff(X,groundAt(X,Z)+1,Z,{n:2,r:2,size:7,speed:6,life:2.6,alpha:.45})}
          }
        }
      }
    }
    for(const h of holes)if(h.pull)swallow(h,dt)
    if(nova){
      const n=nova;n.t+=dt;n.step+=dt
      if(n.step>.09){
        n.step=0;n.r=min(n.w.r,n.r+n.w.r*.1);source=n.w.id
        damage(n.x,n.y+2,n.z,n.r,n.w.power,10);strikePeople(n.x,n.y+1,n.z,n.r,n.w.fling)
        if(hypot(n.x-buddha.x,n.z-buddha.z)<n.r)bless('부처님은 종강이 없으십니다')
        for(let a=0;a<14;a++){const b=a*.449+n.r,X=n.x+cos(b)*n.r,Z=n.z+sin(b)*n.r;fx.puff(X,groundAt(X,Z)+1,Z,{n:1,r:1,size:5,speed:4,life:1.2,alpha:.4});fx.puff(X,groundAt(X,Z)+1,Z,{n:1,r:1,size:1.6,speed:5,life:.6,color:n.w.tint,alpha:1,hot:true})}
        if(n.r>=n.w.r){crowd.scare(n.x,n.z,150,true);nova=null}
      }
    }
    pillar.visible=!!orbit
    if(orbit){
      const o=orbit,g=target(),dx=g.x-o.x,dz=g.z-o.z,l=hypot(dx,dz)||1,m=min(l,max(70,l*3)*dt);o.t+=dt;o.step+=dt
      o.x+=dx/l*m;o.z+=dz/l*m;o.y=groundAt(o.x,o.z)
      const k=min(1,o.t*4)*min(1,max(0,3.4-o.t)*4)*(.88+random()*.24)
      pillar.position.set(o.x,o.y+170,o.z);pillarCore.scale.set(3.6*k,3.6*k,170);pillarHalo.scale.set(10*k,10*k,170)
      fx.puff(o.x,o.y+1,o.z,{n:6,r:8,size:3,speed:18,life:.6,color:o.w.tint,alpha:.9,hot:true,drop:10})
      shake=max(shake,clamp(.7-hypot(o.x-me.x,o.z-me.z)/160,.15,.6))
      if(o.step>.1){
        o.step=0;source=o.w.id
        for(const h of [4,26])damage(o.x,o.y+h,o.z,o.w.r,o.w.power*.5,6)
        strikePeople(o.x,o.y+1,o.z,o.w.r+1.5,o.w.fling)
        fx.burn(o.x,o.y,o.z,10);fx.puff(o.x,o.y+1,o.z,{n:2,r:3,size:5,speed:5,life:1.8,color:0x4d4540,alpha:.45})
        if(random()<.4)fx.wave(o.x,o.y+1,o.z,26,o.w.tint,.4)
        if(hypot(o.x-buddha.x,o.z-buddha.z)<o.w.r+2)bless('위성도 비켜 갔습니다')
        sound.boom()
      }
      if(o.t>3.4)orbit=null
    }
  }
  function swallow(slot,dt){
    const {g:hole,disk,pull:p}=slot;p.t+=dt;p.step+=dt;source=p.w.id
    const size=min(1,p.t*2)*(6+.5*sin(p.t*17))*(p.t>2.7?max(.05,(3.1-p.t)/.4):1)
    hole.visible=true;hole.position.set(p.x,p.y,p.z);hole.scale.setScalar(size);disk.rotation.z+=dt*7;hole.rotation.y+=dt*.8
    const R=p.w.r*1.3,drag=(s,h)=>{
      const dx=p.x-s.x,dy=p.y-s.y-h,dz=p.z-s.z,l=hypot(dx,dy,dz)
      if(l>R)return
      if(s.state!=='fly')Object.assign(s,{armL:undefined,armR:undefined,state:'fly',vx:0,vy:3,vz:0,t:0,spin:rnd(4,9),roll:rnd(-4,4),bounced:false,drop:1,sx:rnd(-4,4),sz:rnd(-4,4)}),s.y+=.2,struck(1,s)
      const f=(1.3-l/R)*62*dt,k=max(0,1-dt*2.2)
      s.vx=s.vx*k+dx/(l+.5)*f-dz/(l+1)*f*.5;s.vz=s.vz*k+dz/(l+.5)*f+dx/(l+1)*f*.5;s.vy=s.vy*k+(dy/(l+.5)*f+20*dt)
    }
    for(const s of crowd.students)drag(s,.9)
    for(const c of traffic.list)if(c.state!=='gone')drag(c,.7)
    for(let i=0;i<4;i++){
      // Sparks start on a circle and stream inwards.
      const a=random()*6.3,r=rnd(16,60),x=p.x+cos(a)*r,z=p.z+sin(a)*r
      fx.puff(p.x+cos(a)*9,p.y+rnd(-1,1),p.z+sin(a)*9,{n:1,r:.2,size:.9,speed:1,life:.35,color:0xb070ff,alpha:1,hot:true})
      fx.puff(x,max(p.y+rnd(-6,6),groundAt(x,z)+.5),z,{n:1,r:.3,size:1.8,speed:1,life:.7,color:0x8f7fa8,alpha:.35})
    }
    shake=max(shake,clamp(.6-hypot(p.x-me.x,p.z-me.z)/110,.12,.55))
    if(p.step>.18&&p.t<2.7){p.step=0;if(damage(p.x,p.y,p.z,min(p.w.r*.8,3+p.t*21),9,-7)&&random()<.6)sound.crack()}
    if(p.t>=3.1){
      slot.pull=null;hole.visible=false
      explode(p.x,p.y,p.z,p.w);fx.wave(p.x,p.y,p.z,70,0xc090ff,1);sound.quake();linger(.4);shake=1.3
    }
  }
  function flyShots(dt){
    for(let i=shots.length-1;i>=0;i--){
      const s=shots[i],p=s.mesh.position,kind=s.w.kind;s.t+=dt
      if(s.t<0)continue
      if(s.home){
        if(!s.mesh.visible){s.mesh.visible=true;p.set(me.x-cos(yaw)*.4,me.y+1.7,me.z+sin(yaw)*.4)}
        const dx=s.home.x-p.x,dy=s.home.y-p.y,dz=s.home.z-p.z,l=hypot(dx,dy,dz)||1,k=min(1,dt*(1+s.t*5)),v=(22+s.t*46)*s.fast
        s.vx+=(dx/l*v-s.vx)*k;s.vy+=(dy/l*v-s.vy)*k;s.vz+=(dz/l*v-s.vz)*k
        if(l<2.2)s.t=9
      }
      const heavy=kind==='lob'||kind==='split'||kind==='bounce',n=5
      if(heavy)s.vy-=20*dt
      let done=false
      for(let k=0;k<n&&!done;k++){
        const x=p.x+s.vx*dt/n,z=p.z+s.vz*dt/n,g=groundAt(x,z)
        const y=s.run?g+.95+abs(sin(s.t*13+s.phase))*.18:p.y+s.vy*dt/n
        const wall=campus.blocked(x,y,z)
        if(heavy){
          if(wall||y<g+.3){
            if(kind==='bounce'){
              // The freeloader goes off at every bounce.
              explode(p.x,p.y,p.z,s.w)
              if(--s.left<=0){done='quiet';break}
            }
            if(wall){s.vx*=-.4;s.vz*=-.4;s.vy*=.6;if(kind==='bounce')s.vy=9;break}
            p.set(x,g+.3,z);s.vy=kind==='bounce'?10:abs(s.vy)*.42;s.vx*=.75;s.vz*=.75;break
          }
        }else if(wall||(!s.run&&y<g)||traffic.list.some(c=>c.state!=='gone'&&hypot(c.x-x,c.y+.7-y,c.z-z)<1.9)||(!s.run&&crowd.students.some(c=>abs(c.x-x)<.6&&abs(c.z-z)<.6&&y>c.y&&y<c.y+1.8)))done=true
        p.set(x,y,z)
      }
      if(s.run){
        s.mesh.rotation.set(.25,atan2(s.vx,s.vz),sin(s.t*13+s.phase)*.16,'YXZ')
        if(random()<.3)fx.puff(p.x,p.y-.8,p.z,{n:1,r:.2,size:.9,speed:.6,life:.5,alpha:.4})
        if(s.t>3.2)done=true
      }else if(heavy){s.mesh.rotation.x+=dt*9;s.mesh.rotation.y+=dt*4;if(s.t>(s.fuse||s.w.fuse||6))done=done||true}
      else{
        s.mesh.lookAt(p.x+s.vx,p.y+s.vy,p.z+s.vz)
        if(kind==='shot'){if(random()<.6)fx.puff(p.x,p.y,p.z,{n:1,r:.05,size:.5,speed:.3,life:.16,color:s.w.tint,alpha:.8,hot:true})}
        else{
          if(random()<.5)fx.puff(p.x,p.y,p.z,{n:1,r:.1,size:1,speed:.5,life:.7,color:0xe8e0d4,alpha:.4})
          if(!s.w.big||random()<.35)fx.puff(p.x,p.y,p.z,{n:1,r:.1,size:s.w.big?.7:.9,speed:.8,life:.18,color:s.w.tint||0xff9030,alpha:s.w.big?.6:1,hot:true})
        }
        if(s.t>4)done=true
      }
      if(!done)continue
      scene.remove(s.mesh);shots.splice(i,1)
      if(done==='quiet')continue
      if(kind==='shot'){pop(p.x,p.y,p.z,s.w);continue}
      explode(p.x,p.y,p.z,s.w);cry(s.w.id,p)
      if(kind==='split'&&!s.child)for(let a=0;a<4;a++){
        const b=a*PI/2+rnd(0,1)
        fling(ammo.final,s.w,p.x,p.y+.6,p.z,cos(b)*9,rnd(8,12),sin(b)*9,{child:true,fuse:.65+a*.13})
      }
    }
  }
  // A small burst for the rapid-fire guns.
  function pop(x,y,z,w){
    source=w.id
    if(campus.blocked(x,y,z)===buddha||hypot(x-buddha.x,z-buddha.z)<buddha.r+.4&&y<buddha.high)bless()
    if(damage(x,y,z,w.r,w.power,6)&&random()<.5)sound.crack()
    strikePeople(x,y,z,w.r*.85,w.fling)
    fx.puff(x,y,z,{n:7,r:.3,size:.35,speed:9,life:.5,color:w.tint,alpha:1,hot:true,drop:12})
    fx.puff(x,y,z,{n:2,r:.4,size:1.8,speed:2,life:.2,color:w.tint,alpha:.7,hot:true})
    if(random()<.25)fx.burn(x,y,z,1.4)
    if(random()<.1)crowd.scare(x,z,18)
  }

  // --- the Q move, one per role ---
  function special(){
    if(power<100||charge)return
    if(role.id==='student')return callElephant()
    power=0;track('special')
    if(role.id==='grad'){boost=9;sound.trumpet();toast('카페인 각성!','9초 동안 연사 두 배, 이동 1.5배');fx.wave(me.x,me.y+1,me.z,14,0xc8ff3d,.7)}
    else{crowd.freeze(9);sound.bell();toast('기습 퀴즈!','9초 동안 모두 손 들고 정지 · 맞히면 점수 3배');fx.wave(me.x,me.y+1,me.z,60,0xfff0b0,1)}
  }
  function callElephant(){
    if(power<100||charge)return
    power=0;track('special');camera.getWorldDirection(look)
    const l=hypot(look.x,look.z)||1,dx=look.x/l,dz=look.z/l
    charge={x:me.x-dx*9,z:me.z-dz*9,dx,dz,t:0,step:0}
    charge.y=groundAt(charge.x,charge.z)
    elephant.visible=true;elephant.rotation.y=atan2(dx,dz)
    sound.trumpet();toast('코끼리 돌진!')
  }
  function stampede(dt){
    if(!charge)return
    const c=charge;c.t+=dt;c.step+=dt
    c.x+=c.dx*25*dt;c.z+=c.dz*25*dt
    c.y+=(groundAt(c.x,c.z)-c.y)*min(1,dt*9)
    elephant.position.set(c.x,c.y+abs(sin(c.t*11))*.35,c.z);elephant.rotation.x=sin(c.t*11)*.05
    legs.forEach((l,i)=>l.rotation.x=sin(c.t*11+(i%3?PI:0))*.7)
    if(c.step>.11){
      c.step=0;source='elephant'
      if(damage(c.x+c.dx*3,c.y+3.2,c.z+c.dz*3,5.2,4,8))sound.crack()
      strikePeople(c.x+c.dx*2,c.y+1.5,c.z+c.dz*2,4,25)
      fx.puff(c.x,c.y+.3,c.z,{n:4,r:1.4,size:3,speed:2,life:1.1})
      shake=max(shake,clamp(.6-hypot(c.x-me.x,c.z-me.z)/80,0,.5))
    }
    const bow=hypot(c.x+c.dx*4-buddha.x,c.z+c.dz*4-buddha.z)<6
    if(bow)blessed=-9,bless('코끼리도 절을 올리고 돌아갔어요')
    if(bow||c.t>4.2||c.x<bounds.x0||c.x>bounds.x1||c.z<bounds.z0||c.z>bounds.z1){
      fx.puff(c.x,c.y+2,c.z,{n:26,r:2.5,size:5,speed:3,life:1.5,color:0xfff0dc});elephant.visible=false;charge=null
    }
  }

  // --- the game: combo, missions, items, clock ---
  const LENGTH=300
  let left=LENGTH,timed=true,over=false,combo=0,comboTime=0,best=0,boost=0,source='',begun=false
  let mission=null,progress=0,done=0
  let term=1,renew=0;const works=[]
  const CEILING=300 // metres a player can jump
  // The last few buildings are marked for the ground and the air alike: a pillar of light taller
  // than anyone can jump, a glowing roof, and rings that spread from it. Pink, as nothing else is.
  const LAST=3,marks=new Map(),PINK=0xff2f9e,beat={value:0}
  const shaft=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{beat,tint:{value:new T.Color(PINK)}},
    vertexShader:'varying vec3 n,w;varying float h;void main(){n=normal;h=uv.y;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform float beat;uniform vec3 tint;varying vec3 n,w;varying float h;void main(){float f=abs(dot(normalize(n.xz),normalize(cameraPosition.xz-w.xz)));
float a=(.12+.5*f*f)*(1.-.75*h)*(.85+.15*sin(h*70.-beat*7.));gl_FragColor=vec4(mix(tint,vec3(1.),pow(f,10.)*.75),a);
#include <colorspace_fragment>
}`})
  const mat=()=>new T.MeshBasicMaterial({color:PINK,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,fog:false})
  const roofMat=mat(),ringShape=new T.RingGeometry(.93,1,56).rotateX(PI/2),HIGH=CEILING+120
  let few=false
  function mark(s){
    const g=new T.Group(),c=s.box.getCenter(new T.Vector3()),wide=hypot(s.box.max.x-s.box.min.x,s.box.max.z-s.box.min.z)/2
    const roof=new T.Mesh(new T.ShapeGeometry(new T.Shape(s.poly.map(p=>new T.Vector2(...p)))).rotateX(PI/2),roofMat);roof.position.y=s.box.max.y+.6
    const tower=new T.Mesh(new T.CylinderGeometry(4.5,4.5,HIGH,28,1,true).translate(0,HIGH/2,0),shaft);tower.position.set(c.x,s.box.min.y,c.z)
    const rings=[0,.5].map(off=>{const m=new T.Mesh(ringShape,mat());m.position.set(c.x,s.box.max.y+.8,c.z);m.userData={off,wide};return m})
    g.add(roof,tower,...rings);Object.assign(g.userData,{rings,roof});g.traverse(o=>{o.frustumCulled=false;o.renderOrder=5});scene.add(g)
    return g
  }
  {const s=campus.buildings[0],g=mark(s);g.visible=false;marks.set(s,g)} // so that its shaders are ready
  function beacons(){
    const on=renew<=0&&total-razed<=LAST&&razed<total
    if(on&&!few)toast(`남은 건물 ${total-razed}개`,'분홍 빛기둥을 찾으세요')
    few=on
    beat.value=time%1e3;roofMat.opacity=.42+.2*sin(time*5)
    if(on||marks.size)for(const s of campus.buildings){
      const show=on&&!s.fallen
      if(show&&!marks.has(s))marks.set(s,mark(s))
      const g=marks.get(s);if(!g)continue
      g.visible=show
      if(!show)continue
      // From below, the roof and the rings would only smear pink over the sky.
      const above=camera.position.y>s.box.max.y+2;g.userData.roof.visible=above
      for(const m of g.userData.rings){m.visible=above;const k=(time*.6+m.userData.off)%1;m.scale.setScalar(m.userData.wide*(.3+1.2*k));m.material.opacity=.9*(1-k)}
    }
  }
  const standing=s=>s.state!=='fly'
  const mult=()=>1+min(4,floor(combo/20)*.5)
  function bump(n){combo+=n;comboTime=3.2;best=max(best,combo);track('combo',combo)}
  function struck(n,s){
    hits+=n;score+=n*.4*mult()*(crowd.frozen?3:1);power=min(100,power+n*1.2);bump(n)
    if(s){
      track('people',n);track('w:'+source,n)
      if(!me.ground&&me.jumps>1)track('air',n)
      if(random()<.25)cry(source,s)
    }
  }
  function track(type,n=1){
    if(!mission||over||mission.type!==type)return
    progress=mission.peak?max(progress,n):progress+n
    if(progress<mission.n)return
    done++;const bonus=timed?'+10초 · 게이지 +40%':'게이지 +40%'
    if(timed)left+=10
    power=min(100,power+40);score+=20*mult();sound.good();toast('미션 완료',bonus)
    nextMission()
  }
  function nextMission(){
    const last=mission,list=missions.filter(m=>m!==last&&(!m.role||m.role===role.id)&&!(m.type==='building'&&total-razed<m.n))
    mission=last?list[floor(random()*list.length)]:missions[0];progress=0
  }
  // Short words that pop out of the world.
  const words={bat:['홈런!','장외!'],hammer:['쾅!'],rider:['저 발표만 할게요','자료조사 했어요…','카톡 이제 봤어요'],zip:['제출 완료!','지각 제출 -10점'],click:['마감!','정원 초과','다음 기회에'],end:['종강!'],
    paper:['리젝!','Major!','다시 쓰세요'],can:['각성!'],review:['추가 실험!','영어 교정!','인용 누락!'],final:['진짜최종','찐최종','최종v27','이게최종','최종_수정'],hole:['졸업이…'],
    chalk:['거기 졸지 마!','딱!'],roll:['결석!','지각!'],stamp:['F!','재수강!'],pointer:['중요!','시험에 나옴'],lab:['네 교수님!','넵!','주말 괜찮습니다…'],rain:['F!'],close:['폐강!']}
  const pops=[];let popAt=0
  for(let i=0;i<14;i++){const e=document.createElement('b');e.hidden=true;$('#pops').append(e);pops.push({e,t:0})}
  function cry(id,p,sure){
    const w=words[id];if(!w||(!sure&&time-popAt<.12))return
    popAt=time
    const o=pops.reduce((a,b)=>b.t<a.t?b:a);o.t=.9;o.x=p.x;o.y=p.y+2;o.z=p.z;o.e.textContent=w[floor(random()*w.length)]
  }
  function drawPops(dt){
    for(const o of pops){
      if(o.t<=0){o.e.hidden=true;continue}
      o.t-=dt;o.y+=dt*2.4;v.set(o.x,o.y,o.z).project(camera)
      o.e.hidden=v.z>1||abs(v.x)>1||abs(v.y)>1
      if(!o.e.hidden){o.e.style.opacity=min(1,o.t*3);o.e.style.transform=`translate(${(v.x*.5+.5)*innerWidth}px,${(-v.y*.5+.5)*innerHeight}px) translate(-50%,-50%) scale(${1+max(0,o.t-.75)*4})`}
    }
  }
  // Things to pick up.
  const goods=[['🍱','학식 +10초',()=>{if(timed)left+=10;else power=min(100,power+30)}],['☕','커피 · 7초 동안 연사 두 배',()=>boost=max(boost,7)],['🔋','게이지 +50%',()=>power=min(100,power+50)]]
  const items=[0,1,2,3,4].map(i=>{
    const c=document.createElement('canvas');c.width=c.height=128
    const g=c.getContext('2d'),good=goods[i%3];g.fillStyle='#fff8ea';g.strokeStyle='#e8571a';g.lineWidth=8;g.beginPath();g.arc(64,64,56,0,7);g.fill();g.stroke()
    g.font='64px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(good[0],64,70)
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
    const o=new T.Sprite(new T.SpriteMaterial({map:t,fog:false}));o.scale.setScalar(1.5);o.visible=false;scene.add(o)
    return {o,good,wait:i*2}
  })
  function gather(dt){
    for(const it of items){
      const p=it.o.position
      if(!it.o.visible){
        if((it.wait-=dt)>0)continue
        const s=crowd.spot(me,14,70);if(!s){it.wait=2;continue}
        p.set(s.x,groundAt(s.x,s.z)+1.3,s.z);it.y=p.y;it.o.visible=true
      }
      p.y=it.y+sin(time*3+it.wait)*.18
      const d=hypot(p.x-me.x,p.z-me.z)
      if(d>130)it.o.visible=false
      else if(d<1.8&&abs(p.y-me.y-1)<2.2){
        it.o.visible=false;it.wait=rnd(8,16);it.good[2]();sound.good();track('item');toast(it.good[0]+' '+it.good[1])
        fx.puff(p.x,p.y,p.z,{n:18,r:.3,size:.4,speed:6,life:.6,color:0xffd34d,alpha:1,hot:true})
      }
    }
  }
  // The next semester: the campus is rebuilt one structure at a time under another sky.
  function nextTerm(){
    if(timed&&term===TERMS){finish();return}
    term++;razed=0
    if(timed)left+=30
    power=min(100,power+50);light.mood(term-1);sound.bell()
    toast(termName(term)+' 개강','캠퍼스를 다시 지었습니다'+(timed?' · +30초':''))
    works.push(...campus.structures.filter(s=>s.ruin>0||s.dead||s.saved.length).sort((a,b)=>hypot(a.box.min.x-me.x,a.box.min.z-me.z)-hypot(b.box.min.x-me.x,b.box.min.z-me.z)))
    for(const t of campus.trees)if(t.down)stand(t)
    falling.length=0;fx.clear()
  }
  const stand=t=>{t.down=false;t.mesh.setMatrixAt(t.i,t.home);t.mesh.instanceMatrix.needsUpdate=true}
  function rebuild(){
    const s=works.shift();if(!s)return
    for(let i=queue.length-1;i>=0;i--)if(queue[i].s===s)queue.splice(i,1)
    s.doom=null;settling.delete(s);s.restore();light.refresh()
    if(!s.poly)return
    const b=s.box
    for(let i=0;i<6;i++)fx.puff(rnd(b.min.x,b.max.x),b.min.y+3,rnd(b.min.z,b.max.z),{n:2,r:2,size:6,speed:4,life:1.1,alpha:.4})
    sound.punch()
    // Whoever stands where a building returns ends up on its roof.
    if(!free(me.x,me.y,me.z)){me.y=campus.floorAt(me.x,me.z,90);me.vy=4;me.ground=false;me.jumps=me.style=1;me.air=0}
  }
  let lastTick=99
  function rules(dt){
    if((comboTime-=dt)<0)combo=0
    if(boost>0){boost-=dt;fx.puff(me.x,me.y+.5,me.z,{n:1,r:.4,size:.5,speed:2,life:.5,color:0xc8ff3d,alpha:.9,hot:true})}
    gather(dt);rebuild()
    if(renew>0&&(renew-=dt)<=0)nextTerm()
    if(!timed||renew>0)return
    const was=left;left-=dt
    if(was>60&&left<=60)toast('1분 남았습니다','종강이 코앞이에요')
    if(left<10&&Math.ceil(left)!==lastTick){lastTick=Math.ceil(left);sound.tick()}
    if(left<=0)finish()
  }
  const store=(()=>{try{return JSON.parse(localStorage.getItem('dongguk-smash')||'{}')||{}}catch{return {}}})()
  function finish(){
    if(over)return
    over=true;running=false;firing=false;keys.clear();letGo();document.body.classList.remove('playing')
    if(document.pointerLockElement)document.exitPointerLock()
    const graduate=wrecked>=total*TERMS,[,g,basic]=gradeOf(wrecked),line=graduate?'8학기 조기 졸업! 총장님이 울면서 졸업장을 주셨습니다':term>1?`${termName(term)}까지 다녔습니다. 재건축만 ${term-1}번`:basic,old=store[role.id],record=wrecked>0&&(!old||wrecked>old.n||(wrecked===old.n&&score>old.score))
    if(record){store[role.id]={n:wrecked,score};try{localStorage.setItem('dongguk-smash',JSON.stringify(store))}catch{}}
    $('#grade').textContent=g;$('#grade-line').textContent=line
    $('#card-role').textContent=role.icon+' '+role.name+(record?' · 최고 기록':'')
    $('#card').innerHTML=[['다닌 학기',termName(term)],['철거한 건물',wrecked+'동'],['피해액',money(score)],['때린 횟수',hits+'번'],['최고 콤보',best],['끝낸 미션',done+'개']].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')
    $('#result').hidden=false;sound.bell();records()
  }
  const money=s=>s<1e4?s.toFixed(1)+'억 원':(s/1e4).toFixed(2)+'조 원'
  function records(){for(const r of roles){const b=store[r.id],e=$('#best-'+r.id);if(e)e.textContent=b?`최고 ${gradeOf(b.n)[1]} · ${b.n}동`:'기록 없음'}}

  // --- movement ---
  let leap=0 // counts down to the next jump while the button is held
  function jump(){
    // Any number of jumps, up to a ceiling from which the whole campus can be seen.
    const count=++me.jumps,n=count<6?count:2+(count-2)%4,room=max(0,CEILING-me.y)
    me.style=n;me.vy=min([9.2,10.5,11,11.8,17][n-1]+(count>5?3:0)+min(20,max(0,me.y-groundAt(me.x,me.z)-20)/7),Math.sqrt(44*room)+1.5);me.ground=false;me.y+=.02;me.air=0
    if(room<4&&time-(me.told||-99)>12){me.told=time;toast('여기가 최고 높이','아래를 내려다보세요 · 착지하면 내려찍기')}
    if(n>1){
      sound.swing()
      fx.puff(me.x,me.y+.1,me.z,{n:9,r:.4,size:.9,speed:2.4,life:.5,color:0xffffff,up:.3,alpha:.7})
      fx.puff(me.x,me.y+.2,me.z,{n:6*n,r:.3,size:.35,speed:3+n,life:.6,color:[0,0x7fd4ff,0x8dff9c,0xffe066,0xff7a30][n-1],alpha:1,hot:true})
    }
    if(n>3)fx.wave(me.x,me.y+.3,me.z,n===5?6:3,n===5?0xff8030:0xffe066,.4)
    if(n===5){sound.launch();shake=max(shake,.35)}
  }
  const free=(x,y,z)=>{
    for(const h of [.75,1.55])for(let a=0;a<6;a++)if(campus.blocked(x+.38*cos(a*PI/3),y+h,z+.38*sin(a*PI/3)))return false
    return true
  }
  function move(dt){
    let f=(keys.has('KeyW')||keys.has('ArrowUp'))-(keys.has('KeyS')||keys.has('ArrowDown'))-stick.y
    let r=(keys.has('KeyD')||keys.has('ArrowRight'))-(keys.has('KeyA')||keys.has('ArrowLeft'))+stick.x
    const l=hypot(f,r);if(l>1){f/=l;r/=l}
    let speed=keys.has('ShiftLeft')||keys.has('ShiftRight')||hypot(stick.x,stick.y)>.92?13:7.2
    if(leap&&(leap-=dt)<=0){jump();leap=.3}
    if(boost>0)speed*=1.5
    if(!me.ground)speed*=1+min(2.4,max(0,me.y-groundAt(me.x,me.z))/50)
    const tx=(sin(yaw)*f-cos(yaw)*r)*speed,tz=(cos(yaw)*f+sin(yaw)*r)*speed,k=min(1,dt*(me.ground?12:3.2))
    me.vx+=(tx-me.vx)*k;me.vz+=(tz-me.vz)*k
    // Small steps keep fast movement from passing through a wall.
    const n=1+floor(hypot(me.vx,me.vz)*dt/.25),stuck=!free(me.x,me.y,me.z)
    for(let i=0;i<n;i++){
      const nx=clamp(me.x+me.vx*dt/n,bounds.x0,bounds.x1),nz=clamp(me.z+me.vz*dt/n,bounds.z0,bounds.z1)
      const ok=(x,z)=>(stuck||free(x,me.y,z))&&groundAt(x,z)-me.y<1.1
      if(ok(nx,nz)){me.x=nx;me.z=nz}
      else if(ok(nx,me.z)){me.x=nx;me.vz=0}
      else if(ok(me.x,nz)){me.z=nz;me.vx=0}
      else{me.vx=me.vz=0;break}
    }
    me.vy-=22*dt
    let ny=me.y+me.vy*dt
    if(me.vy>0&&!stuck&&campus.blocked(me.x,ny+1.8,me.z)){me.vy=0;ny=me.y}
    const floorY=campus.floorAt(me.x,me.z,me.y+.65)
    if(ny<=floorY||(me.ground&&me.vy<=0&&ny-floorY<.45)){
      if(!me.ground&&me.vy<-13){fx.puff(me.x,floorY,me.z,{n:10,r:.7,size:1.6,speed:3,life:.8,up:.3});shake=max(shake,.25)}
      const drop=(me.top??floorY)-floorY,slam=!me.ground&&drop>11;me.top=undefined
      ny=floorY;me.vy=0;me.ground=true;me.jumps=0
      if(slam){
        // Coming down from high up ends in a ground slam, harder the longer the fall.
        const f=min(1,drop/110),r=3.4+f*9
        sound.boom();if(f>.5){sound.quake();linger(.35)}shake=max(shake,.8+f*.5);fx.wave(me.x,floorY+.4,me.z,9+f*26,0xffa040,.5+f*.4);fx.burn(me.x,floorY,me.z,r)
        fx.puff(me.x,floorY+.3,me.z,{n:16+f*20,r:1.6+f*4,size:2.6+f*3,speed:6+f*8,life:1.1+f,up:.4})
        source='slam';track('slam');strikePeople(me.x,floorY+1,me.z,7+f*13,19+f*14);damage(me.x,floorY+.2,me.z,r,2+f*5,7)
      }
    }else{if(me.ground&&me.jumps===0)me.jumps=me.style=1;me.ground=false;me.top=max(me.top??ny,ny)}
    me.y=ny
    const v=hypot(me.vx,me.vz)
    me.face=max(0,(me.face||0)-dt)
    if(me.face)me.yaw=atan2(look.x,look.z)
    else if(v>.6){const a=atan2(me.vx,me.vz);me.yaw+=atan2(sin(a-me.yaw),cos(a-me.yaw))*min(1,dt*12)}
    me.phase+=v*dt*1.75;me.amp=me.ground?min(1,v/8):.75
    me.air=(me.air||0)+dt
    if(me.style===5&&!me.ground&&me.vy>0)fx.puff(me.x,me.y+.2,me.z,{n:2,r:.12,size:.5,speed:1.2,life:.28,color:0xff7a20,alpha:.55,hot:true})
  }
  // Each jump of the five has a move of its own.
  function airPose(busy){
    const t=min(1,me.air/.55),e=t*t*(3-2*t),n=me.style
    me.amp=0
    if(n===1){me.legL=-.9*(1-t*.6);me.legR=.45;if(!busy)me.armL=-2.2}
    else if(n===2){me.tx=e*PI*2;me.legL=me.legR=-1.7*sin(t*PI)}                 // front flip
    else if(n===3){me.twist=e*PI*4;me.legL=.12;me.legR=-.5*sin(t*PI);if(!busy){me.armL=me.armR=0;me.swing=[0,0,1.45,-1.45]}} // twirl
    else if(n===4){me.tx=-e*PI*2;me.legL=-1.1*sin(t*PI);me.legR=1.1*sin(t*PI);if(!busy)me.armL=me.armR=-3}   // split backflip
    else{                                                                        // rocket dive
      const down=clamp(-me.vy/14,0,1)
      me.tx=.35+1.25*min(1,me.air*4)+down*1.1;me.tz=min(1,me.air/.7)*PI*4;me.legL=.12;me.legR=-.12
      if(!busy){me.armR=-3;me.armL=.2}
    }
  }
  function drawMe(){
    const w=weapons[weapon],id=w.id,s=min(1,swing/min(.3,w.wait*.95)),blow=sin(s*PI)
    const side=id==='bat'||id==='roll'||id==='paper',level=['shot','beam','cone'].includes(w.kind)||id==='review'
    me.armR=me.armL=me.legL=me.legR=me.swing=undefined;me.twist=0;me.tx=me.tz=0
    if(level)me.armR=-1.5-blow*(w.kind==='beam'?0:.2)
    else if(id==='hammer'){me.armR=s<1?-2.9+2.4*s*s:-.45;me.armL=me.armR}
    else if(side){
      // A flat swing across the body, the hips leading; blows alternate sides.
      if(swing<(id==='paper'?.12:.34)){
        const k=min(1,swing/(id==='paper'?.09:.17)),t=(1-(1-k)**2)*2-1,way=me.left?-1:1
        me.armR=me.armL=-1.5;me.swing=[(t*1.7+.15)*way,(t*1.7-.1)*way,0,0];me.twist=t*.75*way
      }else me.armR=-.85
    }
    else if(id==='end'||id==='lab')me.armR=swing<.7?-1.75:-.5
    else me.armR=s<1?-2.8+2.6*s:-.35
    if(!me.ground&&me.jumps)airPose(side&&swing<.34)
    crowd.pose(0,me,hand)
    for(const k in held){held[k].visible=k===id;held[k].matrix.copy(hand);held[k].matrixWorldNeedsUpdate=true}
  }
  function view(dt){
    const d=touch?6.2:5.4,h=1.65,side=camera.aspect<1?.6:.75
    const fx0=sin(yaw)*cos(pitch),fy=sin(pitch),fz=cos(yaw)*cos(pitch)
    eye.set(me.x-cos(yaw)*side,me.y+h,me.z+sin(yaw)*side)
    let far=.6
    for(;far<d;far+=.25){
      const x=eye.x-fx0*far,y=eye.y-fy*far,z=eye.z-fz*far
      if(campus.blocked(x,y,z)||y<groundAt(x,z)+.3){far-=.3;break}
    }
    view.far=(view.far??d)+(far-(view.far??d))*(far<view.far?1:min(1,dt*6))
    // Trees whose crown would cover the view are left out while they do.
    const cx=eye.x-fx0*view.far,cy=eye.y-fy*view.far,cz=eye.z-fz*view.far
    for(const t of hidden)if(t.down||hypot(t.x-cx,t.z-cz)>t.h*.5+2.2){
      hidden.delete(t)
      if(!t.down){t.mesh.setMatrixAt(t.i,t.home);t.mesh.instanceMatrix.needsUpdate=true}
    }
    for(const t of campus.treesNear(cx,cz,8)){
      if(hidden.has(t)||t.y+t.h<cy-1)continue
      if(hypot(t.x-cx,t.z-cz)<t.h*.42+1||hypot(t.x-(cx+me.x)/2,t.z-(cz+me.z)/2)<1.2){hidden.add(t);t.mesh.setMatrixAt(t.i,m2.makeScale(0,0,0));t.mesh.instanceMatrix.needsUpdate=true}
    }
    const j=shake*shake*.55
    camera.position.set(eye.x-fx0*view.far+rnd(-j,j),eye.y-fy*view.far+rnd(-j,j),eye.z-fz*view.far+rnd(-j,j))
    camera.lookAt(eye.x+fx0*30,eye.y+fy*30,eye.z+fz*30)
    shake=max(0,shake-dt*1.5)
  }

  // --- speech, map, HUD ---
  const talk=[]
  for(let i=0;i<16;i++){const e=document.createElement('p');$('#talk').append(e);talk.push({e,t:0})}
  crowd.onSay((s,text,calm)=>{
    if(hypot(s.x-me.x,s.z-me.z)>45)return
    const b=talk.reduce((a,c)=>c.t<a.t?c:a);b.s=s;b.t=calm?2.8:1.9;b.e.textContent=text;b.e.className=calm?'calm':'';if(!calm)sound.yelp()
  })
  // Students near the player keep up a steady chatter, some of it about the weapon.
  let chat=1
  function chatter(dt){
    if((chat-=dt)>0)return
    chat=rnd(.25,.7)
    if(talk.filter(b=>b.t>0).length>(touch?3:8))return
    const near=crowd.students.filter(s=>s.state==='walk'&&hypot(s.x-me.x,s.z-me.z)<26&&!talk.some(b=>b.s===s&&b.t>0)
      &&(s.x-me.x)*sin(yaw)+(s.z-me.z)*cos(yaw)>-3)
    if(near.length)crowd.chat(near[floor(random()*near.length)],weapons[weapon].id,wrecked>0,role.id)
  }
  function speech(dt){
    const placed=[]
    for(const b of talk){
      b.t-=dt
      if(b.t<=0||!b.s){b.e.hidden=true;continue}
      v.set(b.s.x,b.s.y+2.3,b.s.z).project(camera)
      b.e.hidden=v.z>1||abs(v.x)>1.1||abs(v.y)>1.1
      if(b.e.hidden)continue
      // Bubbles that would cover one another stack upwards.
      const w=b.e.textContent.length*8+18,half=min(innerWidth/2,b.e.textContent.length*6.5+12),x=clamp((v.x*.5+.5)*innerWidth,half,innerWidth-half);let y=(-v.y*.5+.5)*innerHeight
      for(let n=0;n<6&&placed.some(p=>abs(p[0]-x)<p[2]+w&&abs(p[1]-y)<34);n++)y-=35
      placed.push([x,y,w])
      b.e.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`
    }
  }
  const map=$('#map'),ctx=map.getContext('2d'),S=.42
  map.width=map.height=320
  function drawMap(){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,320,320)
    ctx.translate(160,160);ctx.scale(S*2,S*2);ctx.rotate(yaw+PI);ctx.translate(-me.x,-me.z)
    const path=p=>{ctx.beginPath();p.forEach(([x,z])=>ctx.lineTo(x,z));ctx.closePath()}
    path(campus.border);ctx.fillStyle='#f3e7cf';ctx.fill()
    for(const s of campus.buildings){path(s.poly);const k=min(1,s.ruin/.7);ctx.fillStyle=k>=1?'#c9bda9':`rgb(${70+165*k},${84+20*k},${100-60*k})`;ctx.fill();if(few&&!s.fallen){ctx.strokeStyle='#ff2f9e';ctx.lineWidth=9;ctx.stroke()}}
    ctx.fillStyle='#e8571a';for(const s of crowd.students)ctx.fillRect(s.x-1,s.z-1,2.4,2.4)
    ctx.fillStyle='#12a150';for(const it of items)if(it.o.visible){ctx.beginPath();ctx.arc(it.o.position.x,it.o.position.z,4,0,7);ctx.fill()}
    ctx.fillStyle='#2c6fb3';for(const c of traffic.list)if(c.state!=='gone')ctx.fillRect(c.x-2,c.z-2,4,4)
    ctx.setTransform(1,0,0,1,160,160);ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(9,10);ctx.lineTo(0,5);ctx.lineTo(-9,10);ctx.closePath()
    ctx.fillStyle='#fff';ctx.strokeStyle='#241a18';ctx.lineWidth=4;ctx.stroke();ctx.fill()
  }
  // Writing the same text again would make the browser lay the page out for nothing.
  const say=(q,t)=>{const e=$(q);if(e.textContent!==(t=String(t)))e.textContent=t}
  let hudTick=0
  function hud(dt){
    if((hudTick-=dt)>0)return
    hudTick=.1
    say('#score',money(score))
    const sec=max(0,Math.ceil(left));say('#clock',timed?floor(sec/60)+':'+String(sec%60).padStart(2,'0'):'자유');$('#clock').classList.toggle('late',timed&&left<30)
    say('#now',gradeOf(wrecked)[1])
    $('#combo').hidden=combo<5;say('#combo b',combo);say('#combo span','콤보 · 점수 ×'+mult())
    if(mission){say('#mission b',mission.text);say('#mission small',`${min(progress,mission.n)} / ${mission.n}`);$('#mission i').style.width=min(100,progress/mission.n*100)+'%'}
    ;[...$('#slots').children].forEach((b,i)=>{const w=weapons[i];if(w.wait>.4)b.lastChild.style.height=clamp(((ready[w.id]||0)-time)/w.wait,0,1)*100+'%'})
    say('#wrecked',razed+' / '+total);say('#term',termName(term))
    say('#hits',hits+'번')
    $('#gauge i').style.width=power+'%'
    $('#special').classList.toggle('ready',power>=100)
    $('#special').style.setProperty('--full',floor(power)+'%')
    say('#special span',touch?role.sign:power>=100?'Q · '+role.special:role.special+' '+floor(power)+'%')
    let s=null,near=30
    for(const b of campus.buildings){
      const d=hypot(max(b.box.min.x-me.x,0,me.x-b.box.max.x),max(b.box.min.z-me.z,0,me.z-b.box.max.z))
      if(d<near){near=d;s=b}
    }
    $('#place').hidden=!s
    if(s){say('#place b',s.name);$('#place i').style.width=max(0,100-s.ruin/.7*100)+'%';say('#place small',s.fallen?'철거 완료':'남은 내구도 '+max(0,floor(100-s.ruin/.7*100))+'%')}
    drawMap()
  }

  // --- input ---
  let locked=false,firing=false,open=false
  const start=$('#start')
  // Raw input avoids the pointer acceleration that makes a locked mouse lurch on Windows.
  // Where the browser refuses to lock the pointer, the view follows the visible cursor and
  // keeps turning while it rests near the edge of the window.
  let refused=false,settleMoves=0,pace=0,cursor=null
  const deny=()=>{if(!refused){refused=true;cursor=null;toast('마우스 고정이 안 되는 창이에요','커서를 화면 가장자리에 두면 계속 돌아갑니다')}}
  function edgeTurn(dt){
    if(!refused||locked||!cursor)return
    const x=cursor.x/innerWidth*2-1,y=cursor.y/innerHeight*2-1,k=v=>Math.sign(v)*max(0,abs(v)-.78)/.22
    yaw-=k(x)*2.4*dt;pitch=clamp(pitch-k(y)*1.1*dt,-1.2,1.25)
  }
  document.documentElement.addEventListener('mouseleave',()=>cursor=null)
  function lock(){
    if(touch||locked)return
    const plain=()=>{try{canvas.requestPointerLock()?.catch?.(deny)}catch{deny()}}
    try{
      const q=canvas.requestPointerLock({unadjustedMovement:true})
      q?.catch?.(e=>e.name==='NotSupportedError'?plain():deny())
    }catch{plain()}
  }
  let picking=true,letGo=()=>{}
  function sheet(pick){
    picking=pick;start.hidden=false;start.classList.toggle('pick',pick);$('#roles').hidden=$('#lead').hidden=!pick;$('#paused').hidden=pick
    $('#go').textContent=pick?'부수러 가기':'계속하기';$('#reset').hidden=$('#swap').hidden=pick
  }
  function play(){start.hidden=$('#result').hidden=true;document.body.classList.add('playing');running=true;over=false;sound.wake();lock()}
  function begin(){
    if(begun)restore()
    begun=true;mission=null;nextMission();play();toast(role.icon+' '+role.name,timed?'5분 안에 캠퍼스를 부수세요':'')
  }
  function pause(){if(over)return;running=false;keys.clear();firing=false;letGo();document.body.classList.remove('playing');sheet(false);if(document.pointerLockElement)document.exitPointerLock()}
  picker=on=>{
    if(!running&&on)return
    open=on;$('#pick').hidden=!on;firing=false;letGo()
    if(on){if(document.pointerLockElement)document.exitPointerLock()}else if(running)lock()
  }
  // The tour brings a campus of its own, so even its code waits for the first visit.
  let tour={on:false,ready:false,crowd:null}
  tourOpen=()=>{
    start.hidden=true;$('#tour').hidden=false;$('#building').hidden=tour.ready
    // Let the notice show before the diorama is built.
    if(tour.ready){tour.enter();return}
    const note=$('#building');coming=true;note.textContent='디오라마 불러오는 중…'
    load('campus-tour',null,k=>note.textContent=`디오라마 불러오는 중… ${Math.round(k*100)}%`).then(async source=>{
      const {makeTour}=await import('./tour.js')
      if(!coming)return
      if(!tour.enter)tour=makeTour({renderer,canvas,resize,campus})
      note.textContent='디오라마 만드는 중…'
      setTimeout(()=>{if(!coming)return;coming=false;tour.enter(source);note.hidden=true},40)
    })
  }
  let coming=false
  const leave=()=>{if(coming){coming=false;$('#tour').hidden=true;sheet(true);return}if(!tour.on)return;tour.leave();light.refresh();$('#tour').hidden=true;sheet(true)}
  $('#leave').onclick=leave
  $('#go').onclick=()=>picking?begin():play()
  $('#again').onclick=begin
  $('#swap').onclick=$('#other').onclick=()=>{$('#result').hidden=true;sheet(true)}
  // After the bell the campus stays open without a clock.
  $('#on').onclick=()=>{timed=false;play();toast('자유 시간','시간제한 없이 부수세요')}
  $('#pause').onclick=pause;$('#choose').onclick=()=>picker(!open)
  $('#pick').onclick=e=>{if(e.target===$('#pick'))picker(false)}
  document.addEventListener('pointerlockchange',()=>{
    const was=locked;locked=document.pointerLockElement===canvas
    if(locked){refused=false;settleMoves=2;pace=0}
    if(was&&!locked&&running&&!open)pause()
  })
  const turn=(dx,dy,k)=>{yaw-=dx*k;pitch=clamp(pitch-dy*k,-1.2,1.25)}
  addEventListener('mousemove',e=>{
    if(!running||open||touch)return
    if(!locked){
      if(!refused)return
      const p=cursor;cursor={x:e.clientX,y:e.clientY}
      if(p&&hypot(cursor.x-p.x,cursor.y-p.y)<220)turn(cursor.x-p.x,cursor.y-p.y,.0034)
      return
    }
    // The first events after locking, and lone spikes, carry jumps that nobody made by hand.
    if(settleMoves>0){settleMoves--;return}
    const d=hypot(e.movementX,e.movementY)
    if(d>140&&d>pace*5+60){pace+=20;return}
    pace+=(d-pace)*.3
    turn(clamp(e.movementX,-260,260),clamp(e.movementY,-260,260),.0022)
  })
  canvas.addEventListener('mousedown',e=>{if(!running||touch)return;if(!locked)lock();if(e.button===0){firing=true;attack()}})
  addEventListener('mouseup',()=>{if(!touch)firing=false})
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  addEventListener('wheel',e=>{if(running&&!open)choose(weapon+(e.deltaY>0?1:-1))},{passive:true})
  addEventListener('keydown',e=>{
    if(e.code==='Tab'&&running){e.preventDefault();if(!e.repeat)picker(!open);return}
    const n=+(/^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1]||0)
    if(tour.on||coming){if(e.code==='Escape')leave();return}
    if(!running){if(n===roles.length+1&&picking&&!start.hidden)tourOpen();if(n&&roles[n-1]&&picking&&!start.hidden)setRole(roles[n-1]);return}
    if(n){if(n<=weapons.length)choose(n-1);if(open)picker(false);return}
    if(open){if(e.code==='Escape')picker(false);return}
    keys.add(e.code)
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump()}
    if(e.code==='KeyF'){firing=true;attack()}
    if(e.code==='KeyQ')special()
    if(e.code==='KeyM')toast(sound.mute()?'소리 끔':'소리 켬')
    if(e.code==='KeyP')pause()
  })
  addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyF')firing=false})
  addEventListener('blur',()=>{keys.clear();firing=false})
  $('#reset').onclick=begin
  function restore(){
    for(const s of campus.structures)s.restore()
    for(const t of campus.trees)if(t.down)stand(t)
    term=1;razed=renew=works.length=0;light.mood(0)
    falling.length=0;settling.clear();queue.length=0;fx.clear();crowd.reset();traffic.reset()
    for(const s of shots.splice(0))scene.remove(s.mesh)
    for(const q of falls.splice(0))if(q.mesh===pressMesh)pressMesh.visible=false;else scene.remove(q.mesh)
    for(const o of pops)o.t=0;for(const b of talk)b.t=0
    orbit=nova=null;pillar.visible=false;for(const s of campus.structures)s.doom=null
    for(const k in ready)delete ready[k]
    for(const it of items){it.o.visible=false;it.wait=rnd(1,6)}
    left=LENGTH;timed=true;combo=best=boost=done=0;lastTick=99
    for(const h of holes){h.pull=null;h.g.visible=false}
    beam.visible=false;slowmo=cool=0
    charge=null;elephant.visible=false
    score=hits=wrecked=wrecks=power=0
    Object.assign(me,{x:21,z:-7,vx:0,vy:0,vz:0});me.y=campus.floorAt(me.x,me.z,60)
    yaw=.05;pitch=-.06;light.refresh()
  }
  // Phones may take the graphics chip away from a page in the background. Nothing is drawn until it
  // is back, and the shadows are then drawn anew.
  canvas.addEventListener('webglcontextlost',()=>{if(running)pause()})
  canvas.addEventListener('webglcontextrestored',()=>{light.refresh();dirty=true})
  // Touch: the left part of the screen moves, the rest looks. The buttons can be held and
  // dragged, so that one thumb fires and aims at once.
  if(touch){
    const pad=$('#pad'),knob=$('#pad i');let mv=null,lk=null,seen=0
    const glance=(dx,dy)=>{turn(dx,dy,.0055);if(seen<160&&(seen+=abs(dx)+abs(dy))>=160)document.body.classList.add('looked')}
    canvas.addEventListener('pointerdown',e=>{
      if(!running)return
      canvas.setPointerCapture(e.pointerId)
      if(e.clientX<innerWidth*.45&&e.clientY>innerHeight*.3&&!mv){mv={id:e.pointerId,x:e.clientX,y:e.clientY};pad.style.left=e.clientX+'px';pad.style.top=e.clientY+'px';pad.classList.add('held')}
      else if(!lk)lk={id:e.pointerId,x:e.clientX,y:e.clientY}
    })
    canvas.addEventListener('pointermove',e=>{
      if(mv?.id===e.pointerId){
        const dx=e.clientX-mv.x,dy=e.clientY-mv.y,l=max(1,hypot(dx,dy)/48)
        stick.x=dx/l/48;stick.y=dy/l/48;knob.style.transform=`translate(${stick.x*38}px,${stick.y*38}px)`
        // The ring follows a thumb that slides on, so that turning round stays quick.
        if(l>1.35){mv.x=e.clientX-dx/l*1.35;mv.y=e.clientY-dy/l*1.35;pad.style.left=mv.x+'px';pad.style.top=mv.y+'px'}
        if(l>.9)document.body.classList.add('moved')
      }else if(lk?.id===e.pointerId){glance(e.clientX-lk.x,e.clientY-lk.y);lk.x=e.clientX;lk.y=e.clientY}
    })
    const rest=()=>{mv=null;stick.x=stick.y=0;pad.classList.remove('held');pad.style.left=pad.style.top=knob.style.transform=''}
    const end=e=>{if(mv?.id===e.pointerId)rest();if(lk?.id===e.pointerId)lk=null}
    canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end)
    const hold=(b,press,release)=>{
      let id=null,x=0,y=0
      b.addEventListener('pointerdown',e=>{if(!running||id!==null)return;id=e.pointerId;x=e.clientX;y=e.clientY;b.setPointerCapture(id);b.classList.add('down');press()})
      b.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;glance(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY})
      const up=()=>{if(id===null)return;id=null;b.classList.remove('down');release()}
      for(const k of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,e=>{if(e.pointerId===id)up()})
      return up
    }
    const ups=[hold($('#hit'),()=>{firing=true;attack()},()=>firing=false),hold($('#jump'),()=>{jump();leap=.34},()=>leap=0)]
    letGo=()=>{rest();lk=null;ups.forEach(f=>f())}
    addEventListener('contextmenu',e=>e.preventDefault())
    // A call or another app stops the clock.
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()})
    const root=document.documentElement,full=$('#full')
    if(root.requestFullscreen){
      full.hidden=false
      full.onclick=()=>{(document.fullscreenElement?document.exitFullscreen():root.requestFullscreen({navigationUI:'hide'}))?.catch?.(()=>{})}
      document.addEventListener('fullscreenchange',()=>full.textContent=document.fullscreenElement?'전체 화면 끄기':'전체 화면')
    }
  }
  $('#special').onclick=special

  // --- quality ---
  // Automatic mode steps down while the frame rate stays under 50.
  let quality=0,level=0,sight=1
  function setLevel(n){
    level=n;scaling=[1,.85,.72,.6][n];sight=(touch?[.85,.75,.65,.5]:[1,.85,.7,.55])[n];fx.limit.pieces=(touch?[50000,36000,26000,18000]:[120000,90000,60000,40000])[n]
    dirty=true
  }
  setLevel(0)
  const names=['자동','높음 (빛 번짐)','낮음']
  $('#quality').onclick=()=>{
    quality=(quality+1)%3;frames=0;before=least=0;setLevel(quality===2?2:0);$('#quality').textContent='화질: '+names[quality]
    if(quality===1&&!composer)makeComposer()
  }
  $('#quality').hidden=false

  // --- loop ---
  let before=0,least=0,lift=0,prev=performance.now(),thinned=0,frames=0,fps=60,lag=.01
  function step(dt){
    spent=0
    time+=dt;cool-=dt;swing+=dt
    if(firing&&cool<=0){me.left=!me.left;attack()}
    move(dt);flyShots(dt);wonders(dt);stampede(dt);settle(dt);crumble();timber(dt);rules(dt);beacons()
    traffic.update(dt,me,crowd.students,(s,x,z)=>crowd.knock(s,x,z,9))
    crowd.company(dt,me.x,me.z,sin(yaw),cos(yaw),touch?18:38);crowd.update(dt,me.x,me.z,sin(yaw),cos(yaw),camera);fx.update(dt,renderer.domElement.height*.8,camera)
  }
  function frame(now){
    requestAnimationFrame(frame)
    // Behind the menus half the pictures will do, which keeps a phone cool.
    if(touch&&!running&&!tour.on&&now-prev<30)return
    const real=(now-prev)/1000,dt=min(.05,real);prev=now
    if(tour.on){tour.frame(now,dirty);return}
    if(unseen.length&&!start.hidden&&picking&&!begun)portrait()
    slowmo=max(0,slowmo-real)
    // The crosshair sits where shots go.
    {const free=refused&&!locked&&cursor;$('#aim').style.transform=free?`translate(${cursor.x-innerWidth/2}px,${cursor.y-innerHeight/2}px)`:''}
    // Machines that fall behind get fewer pieces and clouds at once, before the picture suffers.
    lag+=(min(.1,real)-lag)*.15;fx.limit.ease=clamp((.036-lag)/.016,.25,1)
    if(running&&!open)edgeTurn(dt)
    if(running&&!open)step(dt*(slowmo>0?.32:1))
    drawMe();view(dt);if(running&&!open)chatter(dt);speech(running?dt:0);drawPops(running?dt:0);hud(dt)
    // The higher the player, the farther the view reaches through the haze.
    const up=camera.position.y-groundAt(me.x,me.z),high=clamp((up-12)/70,0,1)+clamp((up-90)/160,0,.6);lift+=(high-lift)*min(1,real*3)
    light.reach(lift);camera.far=(few?800:480)+lift*480;camera.updateProjectionMatrix()
    light.update(camera.position,now);campus.shine(light.night,now,canvas.height)
    if(dirty)resize()
    if(now-thinned>150){thinned=now;campus.thin(camera.position,touch?34:60,sight*(1+lift*.95))}
    composer&&quality===1?composer.render():unsent.length?send():renderer.render(scene,camera)
    // Trade resolution for speed when the frame rate stays low.
    fps+=(1/max(.001,real)-fps)*.05
    if(quality===0&&running&&before>=0&&++frames>70&&(before||fps<50&&level<3)){
      frames=0
      // Phones that save power stop at thirty pictures a second; a poorer picture would not help them.
      if(before>27&&before<34&&fps<34&&level){setLevel(least);before=-1}
      else if(fps<50&&level<3){if(fps<27)least=level+1;before=fps;setLevel(level+1)}
      else before=0
    }
  }
  const wears=['jacket','nobag','coat','tired','messy','tie','glasses']
  onRole=()=>{for(const k of wears)me[k]=!!role.wear[k];crowd.dress(0,role.look)}
  onRole();records()
  crowd.update(0,0,0);traffic.update(0,me,[],()=>{})
  // Draw everything once now, so that no shader has to be built in the middle of a fight.
  {
    const shy=[],spares=[meteorMesh(1),stampMesh()];scene.traverse(o=>{if(!o.visible){shy.push(o);o.visible=true}})
    const spare=new T.Mesh(missileShape,meteorMat);scene.add(spare)
    fx.debris([{pos:new Float32Array(9).fill(-90),col:new Uint8Array(12),center:[0,-90,0],size:1,delay:0}],[0,-90,0],0);fx.update(.06,600)
    drawMe();view(0);light.update(camera.position,1e6)
    // Browsers that can build shaders in the background do so meanwhile.
    await renderer.compileAsync(scene,camera)
    renderer.render(scene,camera)
    scene.remove(spare,...spares);for(const o of shy)o.visible=false
  }
  // Portraits for the role cards, taken on campus one at a time behind the first screen.
  const unseen=roles.map((r,i)=>[r,i])
  function portrait(){
    const [r,i]=unseen.shift(),was=role,held=weapon,fov=camera.fov,aspect=camera.aspect,h=min(canvas.height*.92,canvas.width*220/260),w=h*260/220,turned=me.yaw
    crowd.alone(true)
    camera.fov=2*Math.atan(Math.tan(PI*13/180)*.92*canvas.height/h)*180/PI;camera.aspect=canvas.width/canvas.height;camera.updateProjectionMatrix()
    setRole(r);choose([0,1,1][i]);me.yaw=PI+.35;drawMe();crowd.update(0,me.x,me.z)
    camera.position.set(me.x+.1,me.y+1.35,me.z-4.6);camera.lookAt(me.x,me.y+1.12,me.z);campus.thin(camera.position)
    renderer.render(scene,camera)
    $('#roles').children[i].firstChild.getContext('2d').drawImage(canvas,(canvas.width-w)/2,(canvas.height-h)/2,w,h,0,0,260,220)
    camera.fov=fov;camera.aspect=aspect;camera.updateProjectionMatrix();me.yaw=turned;crowd.alone(false);setRole(was);choose(held);crowd.update(0,me.x,me.z,0,0,camera);thinned=0
  }
  // Sends the campus to the graphics chip a piece at a time, so that the first look around does
  // not have to wait for all of it.
  const unsent=[...campus.group.children].filter(o=>o.isMesh&&o.frustumCulled&&!o.isInstancedMesh)
  function send(){
    const m=unsent.pop(),was=m.visible;m.visible=true;m.frustumCulled=false
    renderer.render(scene,camera);m.visible=was;m.frustumCulled=true
  }
  requestAnimationFrame(frame)
  $('#go').disabled=false;if(!tour.on&&!coming)sheet(true)
  window.smash={get tour(){return tour},aim,target,get cursor(){return cursor},set cursor(c){refused=true;cursor=c},scene,camera,fx,light,me,campus,crowd,traffic,damage,explode,settle,step,attack,choose,jump,special,roles,setRole,items,finish,begin,restore,renderer,get weapons(){return weapons},
    set(o){if('yaw' in o)yaw=o.yaw;if('pitch' in o)pitch=o.pitch;if('power' in o)power=o.power;if('left' in o)left=o.left},
    get stats(){return {role:role.id,term,razed,cells:queue.reduce((a,q)=>a+q.cells.length,0),left,combo,best,mission:mission?.text,progress,done,queue:queue.length,yaw,pitch,locked,refused,firing,score,hits,wrecked,wrecks,power,fps,level,shown:crowd.shown,ratio:renderer.getPixelRatio(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}}}
}
