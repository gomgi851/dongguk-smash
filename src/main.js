import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {world as makeWorld,lighting,bounds,groundAt,buddha} from './world.js'
import {effects,sounds,block,join,paint} from './fx.js'
import {people} from './people.js'
import {cars as makeCars} from './cars.js'
const {sin,cos,PI,min,max,hypot,atan2,random,floor,abs}=Math
const $=s=>document.querySelector(s)
const rnd=(a,b)=>a+(b-a)*random(),clamp=(v,a,b)=>max(a,min(b,v))
const touch=matchMedia('(pointer: coarse)').matches

// reach: metres in front; r/power: damage to buildings; fling: speed given to people and cars
const weapons=[
  {id:'fist',name:'맨주먹',icon:'👊',text:'빠른 연타. 벽은 두세 번 쳐야 뚫려요.',wait:0.13,reach:3,r:1.5,power:.55,fling:13},
  {id:'bat',name:'야구배트',icon:'🏏',text:'학생과 자동차를 홈런처럼 날립니다.',wait:0.2,reach:3.6,r:1.7,power:.7,fling:27},
  {id:'hammer',name:'대형 해머',icon:'🔨',text:'한 방에 벽 하나. 건물 밑동을 노리세요.',wait:0.25,reach:4.2,r:3.1,power:2.4,fling:19},
  {id:'rocket',name:'바주카',icon:'🚀',text:'누르고 있으면 로켓을 연달아 쏩니다.',wait:0.15,r:6.4,power:3.2,fling:21},
  {id:'book',name:'전공책 폭탄',icon:'📕',text:'던지면 튕기다가 2초 뒤에 폭발합니다.',wait:0.17,r:8.6,power:3.8,fling:25},
  {id:'mega',name:'확성기',icon:'📢',text:'함성으로 앞쪽을 부채꼴로 쓸어버립니다.',wait:0.3,reach:17,r:3.4,power:1.1,fling:24},
  {id:'laser',name:'레이저 캐논',icon:'🔦',text:'누르고 있으면 건물을 썰어 버립니다.',wait:0.05,r:2.5,power:1.3,fling:15},
  {id:'swarm',name:'미사일 난사',icon:'🎆',text:'미사일 8발이 조준한 곳으로 휘어 날아갑니다.',wait:0.36,r:4.8,power:3,fling:22},
  {id:'hole',name:'블랙홀',icon:'🌀',text:'건물, 학생, 자동차를 빨아들인 뒤 터집니다. 동시에 3개까지.',wait:0.5,r:11,power:4.5,fling:32},
  {id:'meteor',name:'F학점 운석',icon:'☄️',text:'하늘에서 F가 떨어집니다. 건물 한 동이 날아가요.',wait:0.42,r:15,power:7,fling:36}
]
let weapon=0

const canvas=$('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:touch,powerPreference:'high-performance'})
let ratio=min(touch?1.25:1.5,devicePixelRatio)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.15,480)
// Only light brighter than sunlit white blooms, which means explosions and beams.
let composer=null
if(!touch){
  composer=new EffectComposer(renderer,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:2}))
  composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new T.Vector2(4,4),.55,.6,1.65),full=bloom.setSize
  bloom.setSize=(w,h)=>full.call(bloom,w/2,h/2) // glow is soft anyway
  composer.addPass(bloom);composer.addPass(new OutputPass())
}
// Resizing blanks the canvas, so it waits until just before the next frame is drawn.
let dirty=false
function resize(){
  dirty=false
  renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false)
  if(composer){composer.setPixelRatio(ratio);composer.setSize(innerWidth,innerHeight)}
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
addEventListener('resize',()=>dirty=true);resize()

function buildPicker(host){
  host.innerHTML=''
  weapons.forEach((w,i)=>{
    const b=document.createElement('button')
    b.className='card';b.type='button'
    b.innerHTML=`<kbd>${(i+1)%10}</kbd><i>${w.icon}</i><b>${w.name}</b><small>${w.text}</small>`
    b.onclick=()=>{choose(i);if(host.id==='pick-list')picker(false)}
    host.append(b)
  })
}
function choose(i){
  weapon=(i+weapons.length)%weapons.length
  for(const host of ['#start-list','#pick-list','#slots'])[...$(host).children].forEach((b,k)=>b.setAttribute('aria-pressed',k===weapon))
  $('#weapon').textContent=weapons[weapon].name
}
weapons.forEach((w,i)=>{
  const b=document.createElement('button');b.type='button';b.textContent=w.icon;b.title=w.name;b.setAttribute('aria-label',w.name)
  b.onclick=()=>choose(i);$('#slots').append(b)
})
buildPicker($('#start-list'));buildPicker($('#pick-list'));choose(2)

// Let the title paint before the campus is generated on the main thread.
requestAnimationFrame(()=>setTimeout(()=>{
  try{boot()}catch(e){console.error(e);$('#go').textContent='불러오지 못했어요: '+e.message}
},60))

let picker=()=>{}
function boot(){
  const campus=makeWorld(),sound=sounds()
  scene.add(campus.group)
  const light=lighting(scene,renderer),fx=effects(scene,groundAt)
  const crowd=people(scene,campus,touch?140:340),traffic=makeCars(scene,campus,touch?6:10,touch?10:18)
  const me={x:21,y:0,z:-7,vy:0,vx:0,vz:0,yaw:0,phase:0,amp:0,jumps:0,ground:true,jacket:true,nobag:true}
  me.y=campus.floorAt(me.x,me.z,60)
  let yaw=.05,pitch=-.06,running=false,cool=0,swing=1,shake=0,power=0,score=0,hits=0,wrecked=0,wrecks=0,time=0,blessed=-9
  const keys=new Set(),stick={x:0,y:0},look=new T.Vector3(),eye=new T.Vector3(),hand=new T.Matrix4()
  const shots=[],feed=[]

  // Held weapons and the charging elephant.
  const held={
    bat:join([block(.06,.5,.06,0,-.78,0,0x2b2320),block(.09,.3,.09,0,-1.15,0,0xc99a5b),block(.13,.55,.13,0,-1.55,0,0xd9ae72)]),
    hammer:join([block(.08,1.5,.08,0,0,0,0x8a5a33),block(.5,.48,.95,0,.75,0,0x4b4f57),block(.54,.52,.12,0,.75,.42,0xd9812a),block(.54,.52,.12,0,.75,-.42,0xd9812a)]).rotateX(PI*.5).translate(0,-.55,.62),
    rocket:join([paint(new T.CylinderGeometry(.13,.13,1.5,10).rotateX(PI/2).translate(0,-.45,.2),0x5d6b4d),paint(new T.CylinderGeometry(.2,.13,.28,10).rotateX(PI/2).translate(0,-.45,1),0x3b4433),block(.07,.2,.1,0,-.62,.15,0x26282b)]).rotateX(PI/2).translate(0,-.35,.42),
    book:join([block(.36,.46,.13,0,-.62,.1,0xb3271e),block(.33,.42,.09,.03,-.62,.1,0xf6efe0),block(.2,.05,.14,0,-.52,.1,0xffd36a)]),
    mega:join([paint(new T.CylinderGeometry(.28,.07,.6,14,1,true).rotateX(PI/2).translate(0,-.55,.4),0xf4f1ea),paint(new T.CylinderGeometry(.3,.28,.08,14,1,true).rotateX(PI/2).translate(0,-.55,.72),0xe0522a),block(.1,.12,.2,0,-.55,.06,0xe0522a)]).rotateX(PI/2),
    laser:join([block(.2,.22,1.15,0,-.5,.35,0xe9e9ee),block(.26,.1,.7,0,-.37,.2,0x2b3140),paint(new T.CylinderGeometry(.1,.14,.3,10).rotateX(PI/2).translate(0,-.5,1),0x35e0ff),block(.08,.22,.12,0,-.68,.1,0x26282b)]).rotateX(PI/2).translate(0,-.35,.3),
    swarm:join([block(.52,.52,.9,0,-.45,.25,0x4a5340),...[0,1,2,3].map(i=>paint(new T.CylinderGeometry(.09,.09,.12,8).rotateX(PI/2).translate(i%2?.13:-.13,-.45+(i>1?.13:-.13),.73),0xd0432a))]).rotateX(PI/2).translate(0,-.3,.4),
    hole:join([paint(new T.SphereGeometry(.22,14,10).translate(0,-.72,.1),0x120a20),paint(new T.TorusGeometry(.32,.035,6,24).rotateX(1.1).translate(0,-.72,.1),0xb06bff)]),
    meteor:join([block(.42,.56,.03,0,-.75,.1,0xffffff),block(.06,.34,.05,-.08,-.75,.1,0xd01818),block(.2,.06,.05,.0,-.61,.1,0xd01818),block(.15,.06,.05,-.02,-.75,.1,0xd01818)])
  }
  const heldMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  for(const k in held){const m=held[k]=new T.Mesh(held[k],heldMat);m.matrixAutoUpdate=false;m.frustumCulled=false;scene.add(m)}
  const rocketShape=join([paint(new T.CylinderGeometry(.12,.12,.7,8).rotateX(PI/2),0xd5d5cd),paint(new T.ConeGeometry(.14,.3,8).rotateX(PI/2).translate(0,0,.5),0xd0432a),block(.5,.03,.2,0,0,-.3,0x44484c),block(.03,.5,.2,0,0,-.3,0x44484c)])
  const bookShape=join([block(.5,.66,.18,0,0,0,0xb3271e),block(.46,.6,.13,.04,0,0,0xf6efe0)])
  const missileShape=rocketShape.clone().scale(.6,.6,.6)
  // Glowing pieces: values above one feed the bloom.
  const glow=(h,k,o=1)=>new T.MeshBasicMaterial({color:new T.Color(h).multiplyScalar(k),transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,fog:false})
  const beam=new T.Group(),rod=new T.CylinderGeometry(1,1,1,10,1,true).rotateX(PI/2).translate(0,0,.5)
  const beamCore=new T.Mesh(rod,glow(0xd8fbff,3)),beamHalo=new T.Mesh(rod,glow(0x1fb6ff,1.6,.45))
  beam.add(beamCore,beamHalo);beam.visible=false;scene.add(beam);beam.traverse(o=>o.frustumCulled=false)
  let beamTime=0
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
  const meteors=[]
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
  function crumble(){
    let budget=230
    while(queue.length&&budget>0){
      const q=queue[0],part=q.cells.splice(0,budget)
      budget-=part.length
      gain(q.s,breakCells(q.s,part,q.from,1.2,true,q.low),part.length)
      if(!q.cells.length)queue.shift()
    }
    if(budget<230)light.refresh()
  }
  const settling=new Map() // structures waiting for a stability check
  function damage(x,y,z,r,amount,push){
    let broke=0
    for(const s of campus.structures){
      const cells=s.hit(x,y,z,r,amount)
      if(!cells.length)continue
      broke+=cells.length
      gain(s,breakCells(s,cells,[x,y,z],push,false),cells.length)
      if(!settling.has(s))settling.set(s,.22)
    }
    for(const t of campus.treesNear(x,z,r*.8+.6))if(y-r<t.y+t.h&&!t.down)fell(t,t.x-x,t.z-z)
    if(broke)light.refresh()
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
  const total=campus.buildings.length
  function gain(s,solid,cells){
    score+=solid*.32+(cells-solid)*.02
    power=min(100,power+solid*.16+(cells-solid)*.02)
    if(s.poly&&!s.fallen&&s.ruin>.7){
      s.fallen=true;wrecked++
      toast(s.name+' 철거 완료',wrecked===total?'캠퍼스의 모든 건물을 부쉈습니다!':`${wrecked} / ${total}개 건물`)
    }
  }
  const falling=[],hidden=new Set()
  function fell(t,dx,dz){t.down=true;t.fall=.001;t.dir=atan2(dx,dz);falling.push(t);fx.puff(t.x,t.y+t.h*.6,t.z,{n:7,r:t.h*.25,size:.5,speed:3,life:1.6,color:0xe08a24,alpha:.95})}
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
      if(s.state==='fly')continue
      const dx=s.x-x,dy=s.y+.9-y,dz=s.z-z
      if(hypot(dx,dy,dz)>r||(test&&!test(dx,dz)))continue
      crowd.knock(s,dx+rnd(-.2,.2),dz+rnd(-.2,.2),fling*rnd(.7,1.1));n++
      fx.puff(s.x,s.y+1.2,s.z,{n:n<12?8:2,r:.2,size:.4,speed:7,life:.4,color:0xffc83a,alpha:1,hot:true,drop:6})
    }
    for(const c of traffic.list){
      if(c.state==='gone')continue
      const dx=c.x-x,dy=c.y+.7-y,dz=c.z-z
      if(hypot(dx,dy,dz)>r+1.3||(test&&!test(dx,dz)))continue
      traffic.strike(c,dx,dz,fling*.62,fling>18?1.2:.5);n++;sound.crack()
      fx.puff(c.x,c.y+1,c.z,{n:16,r:.6,size:.35,speed:9,life:.7,color:0xffa03a,alpha:1,hot:true,drop:14})
    }
    if(n){hits+=n;power=min(100,power+n*1.5)}
    return n
  }
  function bless(sub='마음이 평온해졌어요'){
    if(time-blessed<4)return
    blessed=time;sound.bell();toast('부처님은 부술 수 없습니다',sub)
  }
  let heat=0,heatAt=0
  function explode(x,y,z,w){
    if(hypot(x-buddha.x,z-buddha.z)<w.r+buddha.r&&y<buddha.high+w.r)bless()
    damage(x,y,z,w.r,w.power,9)
    strikePeople(x,y,z,w.r+2.5,w.fling)
    // Overlapping blasts share their smoke and sparks.
    heat=min(6,heat*Math.exp(-(time-heatAt)*3)+1);heatAt=time
    const k=w.r/6.4,few=1/max(1,heat*.6)
    fx.puff(x,y,z,{n:22*k*few,r:1.5*k,size:3.6*k,speed:9*k,life:.6,color:w.tint||0xff7a1c,alpha:.75,hot:true})
    fx.puff(x,y,z,{n:10,r:k,size:3*k,speed:5*k,life:.3,color:0xffe6a0,alpha:.9,hot:true})
    fx.puff(x,y,z,{n:30*k*few,r:.6*k,size:.42,speed:19*k**.5,life:1.5,color:w.tint||0xffb040,alpha:1,hot:true,drop:15,up:1.3})
    fx.puff(x,y,z,{n:12*k*few,r:2.5*k,size:5.5*k**.6,speed:4*k,life:2.8,color:0x4d4540,alpha:.5})
    fx.puff(x,y+3,z,{n:5*k*few,r:1.5*k,size:6*k**.6,speed:7*k**.5,life:3.6,color:0x6b625a,alpha:.4,delay:.15})
    fx.wave(x,y,z,w.r*1.25,w.tint||0xffa048);fx.burn(x,y,z,w.r*.9)
    sound.boom();crowd.scare(x,z,38)
    shake=max(shake,clamp(1.5-hypot(x-me.x,z-me.z)/45,.1,1.2))
    // Standing on your own blast launches you instead of hurting you.
    const d=hypot(me.x-x,me.y+1-y,me.z-z)
    if(d<w.r+1){me.vy=max(me.vy,11);me.ground=false;me.vx+=(me.x-x)/(d+.5)*9;me.vz+=(me.z-z)/(d+.5)*9}
  }
  traffic.onBoom((x,y,z)=>{wrecks++;explode(x,y,z,{r:4.6,power:2.2,fling:18})})

  // --- aiming and attacks ---
  function aim(){
    camera.getWorldDirection(look)
    const back=hypot(camera.position.x-me.x,camera.position.y-me.y-1.4,camera.position.z-me.z)
    for(let d=back;d<220;d+=d<30?.35:1){
      const x=camera.position.x+look.x*d,y=camera.position.y+look.y*d,z=camera.position.z+look.z*d
      if(y<groundAt(x,z)||campus.blocked(x,y,z))return v.set(x,y,z)
    }
    return v.copy(camera.position).addScaledVector(look,220)
  }
  function attack(){
    const w=weapons[weapon]
    if(cool>0||charge?.riding)return
    cool=w.wait;swing=0
    const goal=aim().clone(),cx=me.x,cy=me.y+1.35,cz=me.z
    const d=new T.Vector3(goal.x-cx,goal.y-cy,goal.z-cz).normalize()
    me.yaw=atan2(look.x,look.z);me.face=.5
    if(w.id==='rocket'||w.id==='book'){
      const mesh=new T.Mesh(w.id==='rocket'?rocketShape:bookShape,heldMat)
      mesh.position.set(cx+d.x*.9,cy+.15,cz+d.z*.9);scene.add(mesh)
      const speed=w.id==='rocket'?62:21
      shots.push({mesh,w,vx:d.x*speed,vy:d.y*speed+(w.id==='book'?5:0),vz:d.z*speed,t:0})
      w.id==='rocket'?sound.launch():sound.swing()
      return
    }
    if(w.id==='swarm'){
      sound.launch()
      const side=new T.Vector3(cos(yaw),0,-sin(yaw))
      for(let i=0;i<8;i++){
        const mesh=new T.Mesh(missileShape,heldMat);mesh.visible=false;scene.add(mesh)
        const a=(i-3.5)*4,spread=6
        shots.push({mesh,w,home:goal.clone().add(new T.Vector3(rnd(-spread,spread),rnd(-3,4),rnd(-spread,spread))),
          vx:d.x*16+side.x*a,vy:d.y*16+rnd(9,16),vz:d.z*16+side.z*a,t:-i*.07})
      }
      return
    }
    if(w.id==='laser'){laser(goal);return}
    if(w.id==='hole'){
      const slot=holes.find(h=>!h.pull)
      if(!slot)return
      const l=min(60,goal.distanceTo(me)||60)
      const x=cx+d.x*l,z=cz+d.z*l
      slot.pull={x,y:max(cy+d.y*l,groundAt(x,z)+4),z,t:0,step:0,w};sound.warp()
      return
    }
    if(w.id==='meteor'){
      const mesh=new T.Group(),f=new T.Mesh(letter,letterMat);f.position.set(0,0,3.6)
      const back=f.clone();back.position.z=-3.6;back.rotation.y=PI
      mesh.add(new T.Mesh(meteorShape,meteorMat),f,back);mesh.rotation.y=yaw+PI;scene.add(mesh)
      const g=max(goal.y,groundAt(goal.x,goal.z))
      meteors.push({mesh,x:goal.x,y:g,z:goal.z,ox:-look.x*18+rnd(-30,30),oz:-look.z*18+rnd(-20,20),t:0,w})
      sound.fall();if(meteors.length===1)toast('F학점이 내려옵니다')
      crowd.scare(goal.x,goal.z,34)
      return
    }
    if(w.id==='mega'){
      fx.wave(cx+d.x*5,cy,cz+d.z*5,11,0xfff0c8,.45)
      sound.trumpet();shake=max(shake,.35)
      const cone=(dx,dz)=>(dx*look.x+dz*look.z)/(hypot(dx,dz)*hypot(look.x,look.z)||1)>.72
      strikePeople(cx,cy,cz,w.reach,w.fling,cone)
      for(const q of [4,8,12,16]){
        const x=cx+d.x*q,y=max(cy+d.y*q,groundAt(cx+d.x*q,cz+d.z*q)+1),z=cz+d.z*q
        fx.puff(x,y,z,{n:6,r:q*.22,size:1.2+q*.12,speed:3,life:.5,color:0xfff3d6,alpha:.5})
        damage(x,y,z,w.r,w.power,11)
      }
      crowd.scare(cx,cz,30)
      return
    }
    sound.swing()
    setTimeout(()=>{
      // A melee blow lands on the first thing in reach.
      let hit=null,x=cx+d.x*w.reach*.6,y=cy+d.y*w.reach*.6,z=cz+d.z*w.reach*.6
      for(let q=.3;q<=w.reach;q+=.15){
        hit=campus.blocked(cx+d.x*q,cy+d.y*q,cz+d.z*q)
        if(hit){x=cx+d.x*q;y=cy+d.y*q;z=cz+d.z*q;break}
      }
      const front=(dx,dz)=>(dx*look.x+dz*look.z)>-.3
      const n=strikePeople(cx+look.x*1.2,cy,cz+look.z*1.2,w.reach*.72,w.fling,front)
      if(n){sound.punch();sound.yelp();shake=max(shake,.14)}
      const broke=damage(x,y,z,w.r,w.power,w.id==='hammer'?7:4)
      if(hit===buddha){bless();return}
      if(broke){
        sound.crack();shake=max(shake,w.id==='hammer'?.45:.18)
        fx.puff(x,y,z,{n:w.id==='hammer'?16:6,r:.3,size:.28,speed:9,life:.5,color:0xffb050,alpha:1,hot:true,drop:12})
        if(w.id==='hammer')fx.wave(x,y,z,3.4,0xffd8a0,.3)
      }
      else if(hit){sound.punch();fx.puff(x,y,z,{n:6,r:.3,size:.9,speed:2,life:.7})}
    },w.id==='hammer'?70:35)
  }
  function laser(goal){
    // The beam starts at the muzzle and burns whatever lies along it.
    const from=new T.Vector3(me.x-cos(yaw)*.35+look.x*.9,me.y+1.5,me.z+sin(yaw)*.35+look.z*.9),to=goal.clone().sub(from),far=min(170,to.length())
    to.normalize()
    const end=from.clone().addScaledVector(to,far)
    beam.position.copy(from);beam.lookAt(end);beamTime=.12;beam.visible=true;beam.userData.far=far
    if(damage(end.x,end.y,end.z,2.5,1.3,5)&&random()<.3)sound.crack()
    if(campus.blocked(end.x+to.x*.4,end.y+to.y*.4,end.z+to.z*.4)===buddha)bless()
    fx.puff(end.x,end.y,end.z,{n:9,r:.4,size:.4,speed:10,life:.7,color:0x59dcff,alpha:1,hot:true,drop:14})
    fx.puff(end.x,end.y,end.z,{n:2,r:.3,size:2.6,speed:1,life:.2,color:0x7fe6ff,alpha:.9,hot:true})
    if(random()<.35)fx.burn(end.x,end.y,end.z,1.5)
    sound.zap();shake=max(shake,.17)
    const along=(o,h)=>{
      const t=(o.x-from.x)*to.x+(o.y+h-from.y)*to.y+(o.z-from.z)*to.z
      return t>0&&t<far+1&&hypot(from.x+to.x*t-o.x,from.y+to.y*t-o.y-h,from.z+to.z*t-o.z)
    }
    for(const s of crowd.students){const q=s.state!=='fly'&&along(s,.9);if(q!==false&&q<1){crowd.knock(s,to.x,to.z,15);hits++;power=min(100,power+1)}}
    for(const c of traffic.list){const q=c.state!=='gone'&&c.state!=='fly'&&along(c,.7);if(q!==false&&q<1.8){traffic.strike(c,to.x,to.z,8,.7);hits++}}
  }
  function wonders(dt){
    beamTime-=dt;beam.visible=beamTime>0
    if(beam.visible){const k=.7+random()*.5,f=beam.userData.far;beamCore.scale.set(.07*k,.07*k,f);beamHalo.scale.set(.24*k,.24*k,f)}
    for(let i=meteors.length-1;i>=0;i--){
      const q=meteors[i];q.t+=dt
      const k=1-min(1,q.t/1.15),x=q.x+q.ox*k,y=q.y+130*k,z=q.z+q.oz*k
      q.mesh.position.set(x,y,z)
      fx.puff(x,y+2,z,{n:7,r:2.2,size:5,speed:3,life:.6,color:0xff6a18,alpha:.7,hot:true})
      fx.puff(x,y+4,z,{n:2,r:2,size:5,speed:2,life:1.6,color:0x4a403a,alpha:.5})
      if(k===0){
        scene.remove(q.mesh);meteors.splice(i,1)
        explode(q.x,q.y+1,q.z,q.w);sound.quake();shake=1.3;linger(.5)
        fx.wave(q.x,q.y+2,q.z,34,0xff7a30,1.1)
        for(let a=0;a<18;a++)fx.puff(q.x+cos(a*.35)*11,groundAt(q.x+cos(a*.35)*11,q.z+sin(a*.35)*11)+1,q.z+sin(a*.35)*11,{n:2,r:2,size:7,speed:5,life:3,alpha:.45})
      }
    }
    for(const h of holes)if(h.pull)swallow(h,dt)
  }
  function swallow(slot,dt){
    const {g:hole,disk,pull:p}=slot;p.t+=dt;p.step+=dt
    const size=min(1,p.t*2)*(2.1+.25*sin(p.t*17))*(p.t>3.3?max(.05,(3.7-p.t)/.4):1)
    hole.visible=true;hole.position.set(p.x,p.y,p.z);hole.scale.setScalar(size);disk.rotation.z+=dt*7;hole.rotation.y+=dt*.8
    const R=26,drag=(s,h)=>{
      const dx=p.x-s.x,dy=p.y-s.y-h,dz=p.z-s.z,l=hypot(dx,dy,dz)
      if(l>R)return
      if(s.state!=='fly')Object.assign(s,{state:'fly',vx:0,vy:3,vz:0,t:0,spin:rnd(4,9),roll:rnd(-4,4),bounced:false,drop:1,sx:rnd(-4,4),sz:rnd(-4,4)}),s.y+=.2,hits++
      const f=(1.3-l/R)*62*dt,k=max(0,1-dt*2.2)
      s.vx=s.vx*k+dx/(l+.5)*f-dz/(l+1)*f*.5;s.vz=s.vz*k+dz/(l+.5)*f+dx/(l+1)*f*.5;s.vy=s.vy*k+(dy/(l+.5)*f+20*dt)
    }
    for(const s of crowd.students)drag(s,.9)
    for(const c of traffic.list)if(c.state!=='gone')drag(c,.7)
    for(let i=0;i<3;i++){
      // Sparks start on a circle and stream inwards.
      const a=random()*6.3,r=rnd(8,18),x=p.x+cos(a)*r,z=p.z+sin(a)*r
      fx.puff(p.x+cos(a)*3.2,p.y+rnd(-1,1),p.z+sin(a)*3.2,{n:1,r:.2,size:.8,speed:1,life:.35,color:0xb070ff,alpha:1,hot:true})
      fx.puff(x,max(p.y+rnd(-6,6),groundAt(x,z)+.5),z,{n:1,r:.3,size:1.6,speed:1,life:.7,color:0x8f7fa8,alpha:.35})
    }
    shake=max(shake,clamp(.55-hypot(p.x-me.x,p.z-me.z)/110,.12,.5))
    if(p.step>.2&&p.t<3.3){p.step=0;if(damage(p.x,p.y,p.z,min(12,3+p.t*3.2),.95,-7)&&random()<.6)sound.crack()}
    if(p.t>=3.7){
      slot.pull=null;hole.visible=false
      explode(p.x,p.y,p.z,{...p.w,tint:0xa860ff});fx.wave(p.x,p.y,p.z,26,0xc090ff,.9);sound.quake();linger(.4);shake=1.3
    }
  }
  function flyShots(dt){
    for(let i=shots.length-1;i>=0;i--){
      const s=shots[i],p=s.mesh.position;s.t+=dt
      if(s.t<0)continue
      if(s.home){
        if(!s.mesh.visible){s.mesh.visible=true;p.set(me.x-cos(yaw)*.4,me.y+1.7,me.z+sin(yaw)*.4)}
        const dx=s.home.x-p.x,dy=s.home.y-p.y,dz=s.home.z-p.z,l=hypot(dx,dy,dz)||1,k=min(1,dt*(1+s.t*5)),v=22+s.t*46
        s.vx+=(dx/l*v-s.vx)*k;s.vy+=(dy/l*v-s.vy)*k;s.vz+=(dz/l*v-s.vz)*k
        if(l<2.2)s.t=9
      }
      const book=s.w.id==='book',n=5
      if(book)s.vy-=20*dt
      let done=false
      for(let k=0;k<n&&!done;k++){
        const x=p.x+s.vx*dt/n,y=p.y+s.vy*dt/n,z=p.z+s.vz*dt/n
        const wall=campus.blocked(x,y,z),g=groundAt(x,z)
        if(book){
          if(wall){s.vx*=-.4;s.vz*=-.4;s.vy*=.6;continue}
          if(y<g+.2){p.set(x,g+.2,z);s.vy=abs(s.vy)*.42;s.vx*=.7;s.vz*=.7;continue}
        }else if(wall||y<g||traffic.list.some(c=>c.state!=='gone'&&hypot(c.x-x,c.y+.7-y,c.z-z)<1.9)||crowd.students.some(c=>abs(c.x-x)<.6&&abs(c.z-z)<.6&&y>c.y&&y<c.y+1.8))done=true
        p.set(x,y,z)
      }
      if(book){s.mesh.rotation.x+=dt*9;s.mesh.rotation.y+=dt*4;if(s.t>2)done=true}
      else{
        s.mesh.lookAt(p.x+s.vx,p.y+s.vy,p.z+s.vz)
        fx.puff(p.x,p.y,p.z,{n:1,r:.1,size:1,speed:.5,life:.9,color:0xe8e0d4,alpha:.5})
        fx.puff(p.x,p.y,p.z,{n:2,r:.1,size:.9,speed:.8,life:.16,color:0xff9030,alpha:1,hot:true})
        if(s.t>4)done=true
      }
      if(done){scene.remove(s.mesh);shots.splice(i,1);explode(p.x,p.y,p.z,s.w)}
    }
  }
  function callElephant(){
    if(power<100||charge)return
    power=0;camera.getWorldDirection(look)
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
      c.step=0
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

  // --- movement ---
  function jump(){
    if(me.jumps>=5)return
    const n=++me.jumps
    me.vy=[9.2,10.5,11,11.8,17][n-1];me.ground=false;me.y+=.02;me.air=0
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
    const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')||hypot(stick.x,stick.y)>.92?13:7.2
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
      const slam=!me.ground&&me.jumps===5&&me.vy<-9
      ny=floorY;me.vy=0;me.ground=true;me.jumps=0
      if(slam){
        // The fifth jump ends in a ground slam.
        sound.boom();shake=max(shake,.8);fx.wave(me.x,floorY+.4,me.z,9,0xffa040,.5);fx.burn(me.x,floorY,me.z,3)
        fx.puff(me.x,floorY+.3,me.z,{n:16,r:1.6,size:2.6,speed:6,life:1.1,up:.4})
        strikePeople(me.x,floorY+1,me.z,7,19);damage(me.x,floorY+.2,me.z,3.4,2,7)
      }
    }else{if(me.ground&&me.jumps===0)me.jumps=1;me.ground=false}
    me.y=ny
    const v=hypot(me.vx,me.vz)
    me.face=max(0,(me.face||0)-dt)
    if(me.face)me.yaw=atan2(look.x,look.z)
    else if(v>.6){const a=atan2(me.vx,me.vz);me.yaw+=atan2(sin(a-me.yaw),cos(a-me.yaw))*min(1,dt*12)}
    me.phase+=v*dt*1.75;me.amp=me.ground?min(1,v/8):.75
    me.air=(me.air||0)+dt
    if(me.jumps===5&&!me.ground&&me.vy>0)fx.puff(me.x,me.y+.2,me.z,{n:2,r:.12,size:.5,speed:1.2,life:.28,color:0xff7a20,alpha:.55,hot:true})
  }
  // Each jump of the five has a move of its own.
  function airPose(busy){
    const t=min(1,me.air/.55),e=t*t*(3-2*t),n=me.jumps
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
    const id=weapons[weapon].id,s=min(1,swing/min(.3,weapons[weapon].wait*.95)),blow=sin(s*PI)
    me.armR=me.armL=me.legL=me.legR=me.swing=undefined;me.twist=0;me.tx=me.tz=0
    if(id==='rocket'||id==='laser'||id==='swarm')me.armR=-1.5-blow*.3
    else if(id==='hammer'){me.armR=s<1?-2.9+2.4*s*s:-.45;me.armL=me.armR}
    else if(id==='bat'){
      // A flat swing across the body, the hips leading; blows alternate sides.
      if(swing<.34){
        const k=min(1,swing/.17),t=(1-(1-k)**2)*2-1,way=me.left?-1:1
        me.armR=me.armL=-1.5;me.swing=[(t*1.7+.15)*way,(t*1.7-.1)*way,0,0];me.twist=t*.75*way
      }else me.armR=-.85
    }
    else if(id==='mega')me.armR=-1.55
    else if(id==='book'||id==='hole'||id==='meteor')me.armR=s<1?-2.8+2.6*s:-.35
    else if(s<1){if(me.left)me.armL=-1.6*blow;else me.armR=-1.6*blow}
    if(!me.ground&&me.jumps)airPose(id==='bat'&&swing<.34)
    crowd.pose(0,me,hand)
    for(const k in held){held[k].visible=k===id&&!((k==='book'||k==='hole')&&cool>.25);held[k].matrix.copy(hand);held[k].matrixWorldNeedsUpdate=true}
  }
  function view(dt){
    const d=touch?6.4:5.4,h=1.65,side=.75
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
    if(talk.filter(b=>b.t>0).length>8)return
    const near=crowd.students.filter(s=>s.state==='walk'&&hypot(s.x-me.x,s.z-me.z)<26&&!talk.some(b=>b.s===s&&b.t>0)
      &&(s.x-me.x)*sin(yaw)+(s.z-me.z)*cos(yaw)>-3)
    if(near.length)crowd.chat(near[floor(random()*near.length)],weapons[weapon].id,wrecked>0)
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
      const x=(v.x*.5+.5)*innerWidth,w=b.e.textContent.length*8+18;let y=(-v.y*.5+.5)*innerHeight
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
    for(const s of campus.buildings){path(s.poly);const k=min(1,s.ruin/.7);ctx.fillStyle=k>=1?'#c9bda9':`rgb(${70+165*k},${84+20*k},${100-60*k})`;ctx.fill()}
    ctx.fillStyle='#e8571a';for(const s of crowd.students)ctx.fillRect(s.x-1,s.z-1,2.4,2.4)
    ctx.fillStyle='#2c6fb3';for(const c of traffic.list)if(c.state!=='gone')ctx.fillRect(c.x-2,c.z-2,4,4)
    ctx.setTransform(1,0,0,1,160,160);ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(9,10);ctx.lineTo(0,5);ctx.lineTo(-9,10);ctx.closePath()
    ctx.fillStyle='#fff';ctx.strokeStyle='#241a18';ctx.lineWidth=4;ctx.stroke();ctx.fill()
  }
  let hudTick=0
  function hud(dt){
    if((hudTick-=dt)>0)return
    hudTick=.1
    $('#score').textContent=score<1e4?score.toFixed(1)+'억 원':(score/1e4).toFixed(2)+'조 원'
    $('#wrecked').textContent=wrecked+' / '+total
    $('#hits').textContent=hits+'번'
    $('#gauge i').style.width=power+'%'
    $('#special').classList.toggle('ready',power>=100)
    $('#special span').textContent=power>=100?(touch?'코끼리 돌진':'Q · 코끼리 돌진'):'코끼리 '+floor(power)+'%'
    let s=null,near=30
    for(const b of campus.buildings){
      const d=hypot(max(b.box.min.x-me.x,0,me.x-b.box.max.x),max(b.box.min.z-me.z,0,me.z-b.box.max.z))
      if(d<near){near=d;s=b}
    }
    $('#place').hidden=!s
    if(s){$('#place b').textContent=s.name;$('#place i').style.width=max(0,100-s.ruin/.7*100)+'%';$('#place small').textContent=s.fallen?'철거 완료':'남은 내구도 '+max(0,floor(100-s.ruin/.7*100))+'%'}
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
  function play(){start.hidden=true;document.body.classList.add('playing');running=true;sound.wake();lock()}
  function pause(){running=false;keys.clear();firing=false;start.hidden=false;document.body.classList.remove('playing');$('#go').textContent='계속하기';if(document.pointerLockElement)document.exitPointerLock()}
  picker=on=>{
    if(!running&&on)return
    open=on;$('#pick').hidden=!on;firing=false
    if(on){if(document.pointerLockElement)document.exitPointerLock()}else if(running)lock()
  }
  $('#go').onclick=play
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
    const n=/^Digit(\d)$/.exec(e.code)
    if(n){choose((+n[1]+9)%10);if(open)picker(false);return}
    if(!running)return
    if(open){if(e.code==='Escape')picker(false);return}
    keys.add(e.code)
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump()}
    if(e.code==='KeyF'){firing=true;attack()}
    if(e.code==='KeyQ')callElephant()
    if(e.code==='KeyM')toast(sound.mute()?'소리 끔':'소리 켬')
    if(e.code==='KeyP')pause()
  })
  addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyF')firing=false})
  addEventListener('blur',()=>{keys.clear();firing=false})
  $('#reset').onclick=()=>{
    for(const s of campus.structures)s.restore()
    for(const t of campus.trees)if(t.down){t.down=false;t.mesh.setMatrixAt(t.i,t.home);t.mesh.instanceMatrix.needsUpdate=true}
    falling.length=0;settling.clear();queue.length=0;fx.clear();crowd.reset();traffic.reset()
    for(const s of shots.splice(0))scene.remove(s.mesh)
    for(const q of meteors.splice(0))scene.remove(q.mesh)
    for(const h of holes){h.pull=null;h.g.visible=false}
    beam.visible=false;slowmo=cool=0
    charge=null;elephant.visible=false
    score=hits=wrecked=wrecks=power=0
    Object.assign(me,{x:21,z:-7,vx:0,vy:0,vz:0});me.y=campus.floorAt(me.x,me.z,60)
    yaw=.05;pitch=-.06;light.refresh();play()
  }
  // Touch: left half moves, right half looks.
  if(touch){
    document.body.classList.add('touch')
    const pad=$('#pad'),knob=$('#pad i');let mv=null,lk=null
    canvas.addEventListener('pointerdown',e=>{
      if(!running)return
      canvas.setPointerCapture(e.pointerId)
      if(e.clientX<innerWidth*.45&&!mv){mv={id:e.pointerId,x:e.clientX,y:e.clientY};pad.style.left=e.clientX+'px';pad.style.top=e.clientY+'px';pad.hidden=false}
      else if(!lk)lk={id:e.pointerId,x:e.clientX,y:e.clientY}
    })
    canvas.addEventListener('pointermove',e=>{
      if(mv?.id===e.pointerId){
        const dx=e.clientX-mv.x,dy=e.clientY-mv.y,l=max(1,hypot(dx,dy)/52)
        stick.x=dx/l/52;stick.y=dy/l/52;knob.style.transform=`translate(${stick.x*36}px,${stick.y*36}px)`
      }else if(lk?.id===e.pointerId){turn(e.clientX-lk.x,e.clientY-lk.y,.0055);lk.x=e.clientX;lk.y=e.clientY}
    })
    const end=e=>{if(mv?.id===e.pointerId){mv=null;stick.x=stick.y=0;pad.hidden=true}if(lk?.id===e.pointerId)lk=null}
    canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end)
    $('#hit').onpointerdown=()=>{firing=true;attack()};$('#hit').onpointerup=$('#hit').onpointercancel=$('#hit').onpointerleave=()=>firing=false
    $('#jump').onpointerdown=jump
  }
  $('#special').onclick=callElephant

  // --- quality ---
  // Automatic mode steps down while the frame rate stays under 50.
  let quality=0,level=0,bloom=true,sight=1
  const top=ratio
  function setLevel(n){
    level=n;ratio=max(.6,top*[1,.85,.72,.6][n]);bloom=n<2;sight=[1,.85,.7,.55][n];fx.limit.pieces=[190000,130000,80000,45000][n]
    dirty=true
  }
  const names=['자동','높음','낮음']
  $('#quality').onclick=()=>{quality=(quality+1)%3;frames=0;setLevel(quality===2?2:0);$('#quality').textContent='화질: '+names[quality]}
  $('#quality').hidden=false

  // --- loop ---
  let prev=performance.now(),thinned=0,frames=0,fps=60
  function step(dt){
    time+=dt;cool-=dt;swing+=dt
    if(firing&&cool<=0){me.left=!me.left;attack()}
    move(dt);flyShots(dt);wonders(dt);stampede(dt);settle(dt);crumble();timber(dt)
    traffic.update(dt,me,crowd.students,(s,x,z)=>crowd.knock(s,x,z,9))
    crowd.company(dt,me.x,me.z,sin(yaw),cos(yaw),touch?26:60);crowd.update(dt,me.x,me.z,sin(yaw),cos(yaw));fx.update(dt,renderer.domElement.height*.8)
  }
  function frame(now){
    requestAnimationFrame(frame)
    const real=(now-prev)/1000,dt=min(.05,real);prev=now
    slowmo=max(0,slowmo-real)
    if(running&&!open)edgeTurn(dt)
    if(running&&!open)step(dt*(slowmo>0?.32:1))
    drawMe();view(dt);if(running&&!open)chatter(dt);speech(running?dt:0);hud(dt)
    light.update(camera.position,now)
    if(dirty)resize()
    if(now-thinned>150){thinned=now;campus.thin(camera.position,85,sight)}
    composer&&bloom?composer.render():renderer.render(scene,camera)
    // Trade resolution for speed when the frame rate stays low.
    fps+=(1/max(.001,real)-fps)*.05
    if(quality===0&&running&&++frames>100&&fps<50&&level<3){frames=0;setLevel(level+1)}
  }
  crowd.update(0,0,0);traffic.update(0,me,[],()=>{})
  // Draw everything once now, so that no shader has to be built in the middle of a fight.
  {
    const shy=[];scene.traverse(o=>{if(!o.visible){shy.push(o);o.visible=true}})
    const spare=new T.Mesh(missileShape,meteorMat);scene.add(spare)
    fx.debris([{pos:new Float32Array(9).fill(-90),col:new Uint8Array(12),center:[0,-90,0],size:1,delay:0}],[0,-90,0],0)
    drawMe();view(0);light.update(camera.position,1e6)
    composer?.render();renderer.render(scene,camera)
    scene.remove(spare);for(const o of shy)o.visible=false
  }
  requestAnimationFrame(frame)
  $('#go').disabled=false;$('#go').textContent='부수러 가기'
  $('#reset').hidden=false
  window.smash={me,campus,crowd,traffic,damage,explode,settle,step,attack,choose,jump,callElephant,weapons,renderer,
    set(o){if('yaw' in o)yaw=o.yaw;if('pitch' in o)pitch=o.pitch;if('power' in o)power=o.power},
    get stats(){return {yaw,pitch,locked,refused,firing,score,hits,wrecked,wrecks,power,fps,ratio,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}}}
}
