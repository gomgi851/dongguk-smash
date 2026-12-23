// The player and the students share one instanced, jointed figure. Instance 0 is the player.
import * as T from 'three'
import {block,join} from './fx.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {insidePoly} from './smash.js'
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
const cries=['아야!','과제 파일!!','내 아메리카노!','교수님 살려주세요','출석은요?!','으악!','학점보다 아프다','저 신입생이에요!','내 노트북!!','시험 끝났는데!']
const panic=['뭐야 뭐야','도망쳐!','이거 실화냐','에타에 올려!','건물이…?!']
const cheer=['휴강이다!!','종강이다!!','등록금 돌려줘!','와 과제 없다!']

const talks=['오늘 학식 뭐야?','팔정도에서 만나자','아 과제 하기 싫다','다음 수업 신공학관이래','108계단 또 올라가야 돼?','중도 자리 있을까','시험 범위 어디까지야?','교수님 휴강 안 하시나',
  '커피 마시러 갈래?','과잠 예쁘지?','수강신청 망했어','팀플 조장 누구야…','만해광장에서 공연한대','졸업은 언제 하지','오늘 공강이다!','에타 봤어?','상록원 줄 엄청 길던데','단풍 진짜 예쁘다',
  '충무로역까지 뛰자','남산 산책 갈 사람','지각이다 지각','출석 불렀어?','학점 좀 올려 주세요','코끼리상 앞에서 사진 찍자','나 어제 밤샜어','동아리 들었어?']
const eyes={fist:['저 사람 왜 주먹 쥐고 있어?','눈 마주치지 마…'],bat:['야구부인가?','배트는 왜 들고 다녀…'],hammer:['저 망치 진짜야?','공사하시는 분인가 봐'],rocket:['저거 바주카 아니야?!','학교에 저걸 왜 가져와'],
  book:['전공책 두께 봐…','저 책 3만 8천 원이던데'],mega:['총학생회인가?','귀 막아!'],laser:['공대 졸업작품인가?','저거 레이저야?'],swarm:['불꽃축제 해?','등에 멘 거 뭐야…'],hole:['물리학과인가 봐','저 까만 거 뭐야?'],meteor:['F… 설마 내 거?','성적표 들고 있어, 도망쳐']}
const ruins=['건물 무너진 거 봤어?','그럼 우리 수업은?','비대면으로 바뀌려나','휴강 공지 떴어?','등록금으로 고치는 거 아니지?']

export function people(scene,world,count){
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
  function dress(i,look){
    for(const [k,h] of Object.entries({torso:look.top,armL:look.sleeve||look.top,armR:look.sleeve||look.top,legL:look.pants,legR:look.pants,hair:look.hair,head:look.skin,face:white,bag:look.bag,cuffL:white,cuffR:white,collar:white}))mesh[k].setColorAt(i,c.set(h))
  }
  // pose: x,y,z, yaw, pitch/roll tumble, stride phase, and the two arm angles
  function pose(i,p,hand){
    q.setFromEuler(e.set(p.tx||0,p.yaw+(p.twist||0),p.tz||0,'YXZ'))
    // Tumble about the hips rather than the feet.
    const lift=p.tx||p.tz?.95:0
    root.compose(v.set(p.x,p.y+lift*(p.drop??1),p.z),q,one)
    const s=p.amp*sin(p.phase)
    const turn={legL:p.legL??s,legR:p.legR??-s,armL:p.armL??-s*.8,armR:p.armR??s*.8}
    turn.cuffL=turn.armL;turn.cuffR=turn.armR
    for(const k in places){
      const [x,y,z]=places[k],gone=(k==='bag'&&p.nobag)||(worn.has(k)&&!p.jacket)?0:1
      const left=k==='armL'||k==='cuffL',right=k==='armR'||k==='cuffR'
      if((left||right)&&p.swing)local.makeRotationFromEuler(e.set(turn[k],left?p.swing[0]:p.swing[1],left?p.swing[2]:p.swing[3],'YXZ')).setPosition(x,y-lift,z)
      else local.makeRotationX(turn[k]||0).setPosition(x,y-lift,z)
      if(!gone)local.makeScale(0,0,0)
      local.premultiply(root)
      if(k==='armR'&&hand)hand.copy(local)
      mesh[k].setMatrixAt(i,local)
    }
    const g=i===0||p.state==='fly'||p.state==='down'?world.floorAt(p.x,p.z,p.y+.5):p.y,r=max(.2,1-(p.y-g)*.12)
    local.makeScale(r,1,r).setPosition(p.x,g+.04,p.z)
    blob.setMatrixAt(i,local)
  }
  // A walking graph from the diorama's mapped routes.
  const nodes=[],bucket=new Map(),key=(x,z)=>floor(x/4)+1000*floor(z/4)
  for(const {points,kind} of world.routes){
    if(kind==='road')continue
    let prev=-1
    for(let i=0;i<points.length;i++){
      const [x,,z]=points[i],n=nodes.length
      if(prev>=0&&hypot(nodes[prev].x-x,nodes[prev].z-z)<1.6&&i<points.length-1)continue
      nodes.push({x,z,to:[]})
      if(prev>=0){nodes[n].to.push(prev);nodes[prev].to.push(n)}
      prev=n
      const k=key(x,z);if(!bucket.has(k))bucket.set(k,[]);bucket.get(k).push(n)
    }
  }
  nodes.forEach((a,n)=>{
    for(let i=-1;i<2;i++)for(let k=-1;k<2;k++)for(const m of bucket.get(key(a.x,a.z)+i+1000*k)??[])
      if(m!==n&&!a.to.includes(m)&&hypot(nodes[m].x-a.x,nodes[m].z-a.z)<3)a.to.push(m)
  })
  // The open plaza has no mapped walks, so give it a ring to stroll around.
  {
    const first=nodes.length,n=12
    for(let i=0;i<n;i++)nodes.push({x:14+9*cos(i*PI/6),z:-7+7*sin(i*PI/6),to:[]})
    for(let i=0;i<n;i++){
      const a=nodes[first+i];a.to.push(first+(i+1)%n,first+(i+n-1)%n,first+(i+5)%n)
      const near=nodes.slice(0,first).map((q,m)=>[hypot(q.x-a.x,q.z-a.z),m]).sort((u,v)=>u[0]-v[0])[0]
      if(i%3===0&&near&&near[0]<40){a.to.push(near[1]);nodes[near[1]].to.push(first+i)}
    }
  }
  const usable=nodes.map((n,i)=>i).filter(i=>nodes[i].to.length&&insidePoly(nodes[i].x,nodes[i].z,world.border)&&!world.blocked(nodes[i].x,world.groundAt(nodes[i].x,nodes[i].z)+1,nodes[i].z))
  const students=[]
  function place(s,at=any(usable)){
    const n=nodes[at]
    Object.assign(s,{x:n.x+rnd(-1,1),z:n.z+rnd(-1,1),from:at,goal:any(n.to),state:'walk',tx:0,tz:0,t:0,phase:rnd(0,6),amp:.6,drop:1,side:rnd(-1.2,1.2),speed:rnd(1.1,1.8),vx:0,vy:0,vz:0,hits:0})
    s.y=world.groundAt(s.x,s.z)
  }
  // Start a good share of them around the plaza, where the player begins.
  const central=usable.filter(i=>hypot(nodes[i].x-15,nodes[i].z+2)<58)
  for(let i=0;i<count;i++){
    const jacket=random()<.55,s={i:i+1,yaw:0,jacket,nobag:random()<(jacket?.85:.3)}
    dress(i+1,{top:jacket?0x121214:any(tops),sleeve:jacket?0xf6f4ee:0,pants:any(pants),hair:any(hairs),skin:any(skins),bag:any(bags)})
    place(s,central.length&&i<count*.45?any(central):any(usable));students.push(s)
  }
  dress(0,{top:0x121214,sleeve:0xf6f4ee,pants:0x23242a,hair:0x1d1715,skin:0xffd9b8,bag:0x23242a})
  let say=()=>{}
  function knock(s,dx,dz,power,up=.6){
    const d=hypot(dx,dz)||1
    Object.assign(s,{state:'fly',vx:dx/d*power+rnd(-1,1),vz:dz/d*power+rnd(-1,1),vy:power*up+rnd(0,2),t:0,spin:rnd(5,9)*(random()<.5?-1:1),roll:rnd(-4,4),bounced:false,drop:1})
    s.y+=.1
    if(random()<.6)say(s,any(cries))
  }
  const chat=(s,weapon,ruined)=>{const r=random();say(s,any(r<.3?eyes[weapon]:ruined&&r<.5?ruins:talks),true)}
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
    for(const s of students){const d=hypot(s.x-px,s.z-pz);if(d<48)near++;else if(d>120&&s.state==='walk')far.push(s)}
    if(near>=want||!far.length)return
    const spots=usable.filter(i=>{const dx=nodes[i].x-px,dz=nodes[i].z-pz,d=hypot(dx,dz);return d<58&&d>(dx*lx+dz*lz<0?12:40)})
    if(spots.length)for(let k=0;k<3&&far.length;k++)place(far.splice(floor(random()*far.length),1)[0],any(spots))
  }
  const turnTo=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*min(1,k)
  let tick=0
  function update(dt,px,pz,lx=0,lz=0){
    tick++
    for(const s of students){
      if(s.state==='walk'){
        const n=nodes[s.goal],a=nodes[s.from],l=hypot(n.x-a.x,n.z-a.z)||1
        const gx=n.x-(n.z-a.z)/l*s.side,gz=n.z+(n.x-a.x)/l*s.side,dx=gx-s.x,dz=gz-s.z
        if(hypot(dx,dz)<.7){
          const ways=n.to.filter(m=>m!==s.from&&insidePoly(nodes[m].x,nodes[m].z,world.border))
          const old=s.from;s.from=s.goal;s.goal=ways.length?any(ways):old
        }
        s.yaw=turnTo(s.yaw,atan2(dx,dz),dt*7)
        s.x+=sin(s.yaw)*s.speed*dt;s.z+=cos(s.yaw)*s.speed*dt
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
      // Figures far away or behind the camera are updated less often.
      const d=hypot(s.x-px,s.z-pz),behind=d>14&&(s.x-px)*lx+(s.z-pz)*lz<-4
      if(tick<3||(s.i+tick)%(behind?12:d>150?6:d>60?2:1)===0)pose(s.i,s)
    }
    for(const m of [...Object.values(mesh),blob])m.instanceMatrix.needsUpdate=true
  }
  return {students,company,pose,knock,scare,chat,update,reset(){students.forEach(s=>place(s))},onSay(f){say=f},get graph(){return [nodes.length,usable.length]}}
}
