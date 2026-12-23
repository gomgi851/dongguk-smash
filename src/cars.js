// Cars that drive the campus roads or stand parked. They can be dented, thrown and blown up.
import * as T from 'three'
import {block,join,paint} from './fx.js'
import {insidePoly} from './smash.js'
const {random,sin,cos,PI,floor,hypot,atan2,min,max,abs}=Math
const rnd=(a,b)=>a+(b-a)*random(),any=a=>a[floor(random()*a.length)]
const wheel=(x,z)=>paint(new T.CylinderGeometry(.34,.34,.24,10).rotateZ(PI/2).translate(x,.34,z),0x1c1c20)
const shell=()=>join([block(1.8,.55,4.2,0,.68,0,0xffffff),block(1.55,.1,2,0,1.48,-.2,0xffffff),block(1.6,.12,.9,0,1,1.45,0xf0f0f0)])
const trim=()=>join([block(1.52,.48,2.1,0,1.2,-.2,0x27323c),wheel(-.85,1.3),wheel(.85,1.3),wheel(-.85,-1.3),wheel(.85,-1.3),
  block(.4,.16,.06,-.6,.75,2.11,0xfff3c8),block(.4,.16,.06,.6,.75,2.11,0xfff3c8),block(.4,.14,.06,-.6,.78,-2.11,0xc32a1c),block(.4,.14,.06,.6,.78,-2.11,0xc32a1c),
  block(1.84,.14,4.26,0,.42,0,0x2c2d31),block(.6,.14,.05,0,.6,2.12,0xf4f4f4),block(.6,.14,.05,0,.62,-2.12,0xf4f4f4)])
const colors=[0xf3f3f1,0xf3f3f1,0x1f2125,0x8d9298,0x2c4a7a,0xb3271e,0xe8e2d2,0x47504b,0xf08a24]
export function cars(scene,world,moving,parked){
  const N=moving+parked,mat=new T.MeshLambertMaterial({vertexColors:true})
  const body=new T.InstancedMesh(shell(),mat,N),glass=new T.InstancedMesh(trim(),mat,N)
  for(const m of [body,glass]){m.frustumCulled=false;scene.add(m)}
  const roads=world.routes.filter(r=>r.kind==='road'&&r.points.length>1).map(r=>r.points.map(p=>[p[0],p[2]]))
  const ends=[];roads.forEach((r,i)=>{ends.push([i,0,...r[0]],[i,1,...r.at(-1)])})
  const list=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),one=new T.Vector3(1,1,1),c=new T.Color()
  const length=r=>r.slice(1).reduce((s,p,i)=>s+hypot(p[0]-r[i][0],p[1]-r[i][1]),0)
  const inside=roads.map((r,i)=>i).filter(i=>length(roads[i])>25&&roads[i].some(([x,z])=>insidePoly(x,z,world.border)))
  function place(s){
    const pick=inside.length?any(inside):0,r=roads[pick]
    Object.assign(s,{road:pick,seg:1+floor(random()*(r.length-1)),dir:1,state:s.parked?'park':'drive',hp:2,rx:0,rz:0,vx:0,vy:0,vz:0,lane:s.parked?2.7:1.5,speed:0})
    const a=r[s.seg-1],b=r[s.seg],t=random(),l=hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
    s.x=a[0]+(b[0]-a[0])*t-dz*s.lane;s.z=a[1]+(b[1]-a[1])*t+dx*s.lane
    s.yaw=atan2(dx,dz);s.y=world.groundAt(s.x,s.z)
  }
  function dress(s){body.setColorAt(s.i,c.set(s.color));glass.setColorAt(s.i,c.set(0xffffff));body.instanceColor.needsUpdate=glass.instanceColor.needsUpdate=true}
  if(roads.length)for(let i=0;i<N;i++){
    const s={i,parked:i>=moving,color:any(colors)}
    for(let k=0;k<30;k++){place(s);if(!list.some(o=>hypot(o.x-s.x,o.z-s.z)<6)&&!world.blocked(s.x,s.y+1,s.z))break}
    list.push(s);dress(s)
  }
  let boom=()=>{}
  function strike(s,dx,dz,power,harm=1){
    if(s.state==='gone')return
    const d=hypot(dx,dz)||1
    s.hp-=harm;s.state='fly';s.t=0
    s.vx=dx/d*power;s.vz=dz/d*power;s.vy=power*.55+2;s.sx=rnd(-3,3);s.sz=rnd(-3,3)
    if(s.hp<=0)s.fuse=.45
  }
  function burst(s){
    s.state='gone';s.back=rnd(25,40)
    boom(s.x,s.y+.8,s.z)
  }
  function update(dt,player,students,bump){
    for(const s of list){
      if(s.fuse!==undefined&&(s.fuse-=dt)<=0){s.fuse=undefined;burst(s)}
      if(s.state==='gone'){
        if((s.back-=dt)<0){place(s);if(hypot(s.x-player.x,s.z-player.z)<50){s.state='gone';s.back=3}}
      }else if(s.state==='drive'){
        const r=roads[s.road],a=r[s.seg-s.dir]??r[s.seg],b=r[s.seg],l=hypot(b[0]-a[0],b[1]-a[1])||1
        const nx=-(b[1]-a[1])/l*s.lane,nz=(b[0]-a[0])/l*s.lane,dx=b[0]+nx-s.x,dz=b[1]+nz-s.z
        const want=atan2(dx,dz),off=atan2(sin(want-s.yaw),cos(want-s.yaw))
        const ahead=(o,w)=>{const u=o.x-s.x,k=o.z-s.z,f=u*sin(s.yaw)+k*cos(s.yaw);return f>0&&f<w&&abs(u*cos(s.yaw)-k*sin(s.yaw))<1.7}
        // Yield to traffic going the same way, but do not wait for ever.
        const queue=!(s.rush>0)&&list.some(o=>o!==s&&o.state==='drive'&&cos(o.yaw-s.yaw)>.3&&ahead(o,7))
        s.rush=max(0,(s.rush||0)-dt);s.wait=queue&&s.speed<.4?(s.wait||0)+dt:0
        if(s.wait>2){s.rush=4;s.wait=0}
        const stop=queue||(abs(player.y-s.y)<2&&ahead(player,6))
        // People walk on the road: the car slows to a crawl and they step aside.
        let crowd=false
        for(const o of students){
          if(o.state!=='walk'||abs(o.x-s.x)>9||abs(o.z-s.z)>9||abs(o.y-s.y)>2||!ahead(o,8.5))continue
          crowd=true
          const k=(o.x-s.x)*cos(s.yaw)-(o.z-s.z)*sin(s.yaw)>0?1:-1,x=o.x+cos(s.yaw)*k*dt*1.9,z=o.z-sin(s.yaw)*k*dt*1.9
          if(!world.blocked(x,o.y+1,z)){o.x=x;o.z=z}
        }
        s.speed+=((stop?0:(crowd?1.6:7)*(1-min(.65,abs(off))))-s.speed)*min(1,dt*(stop||crowd?5:1.4))
        s.yaw+=off*min(1,dt*s.speed*.45)
        s.x+=sin(s.yaw)*s.speed*dt;s.z+=cos(s.yaw)*s.speed*dt
        if(hypot(dx,dz)<2.6){
          s.seg+=s.dir
          if(s.seg<0||s.seg>=r.length){
            // Turn into another road that meets this end, or go back the way it came.
            const [x,z]=s.dir>0?r.at(-1):r[0]
            const next=ends.filter(q=>q[0]!==s.road&&hypot(q[2]-x,q[3]-z)<9&&insidePoly(q[2],q[3],world.border))
            if(next.length){const n=any(next);s.road=n[0];s.dir=n[1]?-1:1;s.seg=n[1]?roads[n[0]].length-2:1}
            else{s.dir*=-1;s.seg=s.dir>0?1:r.length-2}
          }
        }
        const g=world.groundAt
        s.y+=(g(s.x,s.z)-s.y)*min(1,dt*12)
        s.rx=-atan2(g(s.x+sin(s.yaw)*1.4,s.z+cos(s.yaw)*1.4)-g(s.x-sin(s.yaw)*1.4,s.z-cos(s.yaw)*1.4),2.8)
        if(s.speed>3)for(const o of students)if(o.state!=='fly'&&o.state!=='down'&&abs(o.y-s.y)<2&&hypot(o.x-s.x-sin(s.yaw)*1.6,o.z-s.z-cos(s.yaw)*1.6)<1.3)bump(o,sin(s.yaw),cos(s.yaw))
      }else if(s.state==='fly'){
        s.vy-=20*dt
        const nx=s.x+s.vx*dt,nz=s.z+s.vz*dt
        if(world.blocked(nx,s.y+1,nz)){s.vx*=-.3;s.vz*=-.3}else{s.x=nx;s.z=nz}
        s.y+=s.vy*dt;s.rx+=s.sx*dt;s.rz+=s.sz*dt
        const g=world.floorAt(s.x,s.z,s.y+1)
        if(s.y<g&&s.vy<0){
          s.y=g
          if(s.vy<-5){s.vy*=-.3;s.vx*=.5;s.vz*=.5;s.sx*=.5;s.sz*=.5}
          else{s.state='wreck';s.rx=Math.round(s.rx/PI)*PI;s.rz=0}
        }
      }
      const up=cos(s.rx)*cos(s.rz)
      m.compose(v.set(s.x,s.y+.75*(1-up),s.z),q.setFromEuler(e.set(s.rx,s.yaw,s.rz,'YXZ')),one)
      if(s.state==='gone')m.makeScale(0,0,0)
      body.setMatrixAt(s.i,m);glass.setMatrixAt(s.i,m)
    }
    body.instanceMatrix.needsUpdate=glass.instanceMatrix.needsUpdate=true
  }
  return {list,strike,update,onBoom(f){boom=f},reset(){list.forEach(s=>{s.fuse=undefined;place(s)})}}
}
