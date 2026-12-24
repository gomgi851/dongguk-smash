// Debris, dust, rubble, exposed rooms and sound.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {random,min,max,sqrt,floor,PI,hypot}=Math
const rnd=(a,b)=>a+(b-a)*random()
export function paint(geo,hex){
  const c=new T.Color(hex),n=geo.attributes.position.count,a=new Float32Array(n*3)
  for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3)
  geo.setAttribute('color',new T.BufferAttribute(a,3))
  return geo
}
export const block=(w,h,d,x,y,z,hex)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),hex)
export const join=list=>mergeGeometries(list)

const G=15,LIFE=11
export function effects(scene,groundAt){
  const clock={value:0}
  // Every piece flies along a path worked out once here and is moved on the GPU.
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
  mat.onBeforeCompile=s=>{
    s.uniforms.now=clock
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec3 mid;attribute vec3 vel;attribute vec3 spin;attribute vec2 span;uniform float now;`)
      .replace('#include <begin_vertex>',`float t=max(0.,now-span.x),f=min(t,span.y);
float w=length(spin)*f;vec3 ax=normalize(spin+vec3(1e-4)),r=position-mid;
r=r*cos(w)+cross(ax,r)*sin(w)+ax*dot(ax,r)*(1.-cos(w));
r*=1.-.85*smoothstep(${LIFE-3}.,${LIFE}.,t);
vec3 at=mid+vel*f-vec3(0.,${G/2}*f*f,0.);
// Pieces that brush past the camera shrink instead of filling the screen.
if(span.x<now)r*=smoothstep(1.,4.5,distance(cameraPosition,at));
vec3 transformed=at+r;`)
  }
  // Pieces are gathered for a moment and then written into one of several small sets of
  // buffers, which are used again once their pieces are gone. Changing part of a large
  // buffer that is being drawn would make the graphics card wait.
  const limit={pieces:120000,ease:1},flying=[],idle=[[],[],[]],SIZES=[1500,4500,10000];let live=0,quota=9000,wait=[],held=0,since=0
  function chunk(k){
    if(idle[k].length)return idle[k].pop()
    const n=SIZES[k]*3,g=new T.BufferGeometry(),a={}
    for(const [name,A,w,norm] of [['position',Float32Array,3],['color',Uint8Array,4,true],['mid',Float32Array,3],['vel',Float32Array,3],['spin',Float32Array,3],['span',Float32Array,2]]){
      const b=new T.BufferAttribute(new A(n*w),w,norm);g.setAttribute(name,b);a[name]=b.array
    }
    const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.matrixAutoUpdate=false
    return {k,mesh,a,n:0,end:0}
  }
  const drop=()=>{const f=flying.shift();live-=f.n;scene.remove(f.mesh);idle[f.k].push(f)}
  function debris(chunks,from,push){
    let tris=0
    for(const {pos} of chunks)if(pos)tris+=pos.length/9
    if(!tris)return
    // Fewer pieces the more are already flying, so that none has to vanish in mid-air.
    const keep=min(1,quota*max(.08,1-live/limit.pieces)/tris)
    for(const c of chunks){
      if(!c.pos||(keep<1&&random()>keep))continue
      const n=c.pos.length/9
      if(held+n>SIZES[2])flush()
      if(n>SIZES[2])continue
      if(!held)since=clock.value
      wait.push([c,from,push,clock.value]);held+=n;quota=max(400,quota-n)
    }
  }
  function flush(){
    if(!held)return
    const f=chunk(held<=SIZES[0]?0:held<=SIZES[1]?1:2),{position:P,color:C,mid:M,vel:V,spin:S,span:Q}=f.a
    let v=0,end=0
    for(const [{pos,col,center,size,delay},from,push,now] of wait){
      P.set(pos,v*3);C.set(col,v*4)
      // Each cell breaks into eight lumps.
      const lumps=[]
      for(let o=0;o<8;o++){
        const m0=center[0]+(o&1?1:-1)*size/4,m1=center[1]+(o&2?1:-1)*size/4,m2=center[2]+(o&4?1:-1)*size/4
        const dx=m0-from[0],dy=m1-from[1],dz=m2-from[2],k=push*rnd(.5,1.25)/(hypot(dx,dy,dz)+1.5)*3
        const u0=dx*k*.6+rnd(-1,1),u1=max(-1,dy*k*.4)+rnd(0,.35)*Math.abs(push),u2=dz*k*.6+rnd(-1,1)
        const y=groundAt(m0+u0,m2+u2)+rnd(.1,.7),land=(u1+sqrt(max(0,u1*u1+2*G*max(0,m1-y))))/G,at=now+delay+random()*.12
        end=max(end,at+LIFE)
        lumps.push([m0,m1,m2,u0,u1,u2,rnd(-3,3),rnd(-3,3),rnd(-3,3),at,land])
      }
      for(let i=0;i<pos.length;i+=9){
        const l=lumps[((pos[i]+pos[i+3]+pos[i+6])/3>center[0]?1:0)|((pos[i+1]+pos[i+4]+pos[i+7])/3>center[1]?2:0)|((pos[i+2]+pos[i+5]+pos[i+8])/3>center[2]?4:0)]
        for(let j=0;j<3;j++,v++){
          const w=v*3
          M[w]=l[0];M[w+1]=l[1];M[w+2]=l[2];V[w]=l[3];V[w+1]=l[4];V[w+2]=l[5];S[w]=l[6];S[w+1]=l[7];S[w+2]=l[8];Q[v*2]=l[9];Q[v*2+1]=l[10]
        }
      }
    }
    for(const b of Object.values(f.mesh.geometry.attributes))b.needsUpdate=true
    f.mesh.geometry.setDrawRange(0,v);f.n=held;f.end=end
    scene.add(f.mesh);flying.push(f);live+=held;wait=[];held=0
    while(flying.length>1&&(flying.length>140||live>limit.pieces*1.1))drop()
  }

  // Marks one instance as changed, so that the rest is not sent again.
  function touch(mesh,i){
    for(const b of [mesh.instanceMatrix,mesh.instanceColor])if(b){b.addUpdateRange(i*b.itemSize,b.itemSize);b.needsUpdate=true}
  }

  // Dust, and a second glowing pool for fire and sparks.
  const view={value:600},look=new T.Vector3(0,0,-1)
  function pool(N,hot){
    const dp=new Float32Array(N*3),dc=new Float32Array(N*4),ds=new Float32Array(N),bits=Array.from({length:N},()=>({t:1,life:1}))
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(dp,3));g.setAttribute('tint',new T.BufferAttribute(dc,4));g.setAttribute('size',new T.BufferAttribute(ds,1))
    const points=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{view},blending:hot?T.AdditiveBlending:T.NormalBlending,
      vertexShader:`attribute vec4 tint;attribute float size;uniform float view;varying vec4 c;void main(){c=tint;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(size*view/max(1.,-p.z),${hot?'200.':'230.'});gl_Position=projectionMatrix*p;if(size<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader:`varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=c.a*(1.-smoothstep(${hot?'.0':'.45'},1.,d));if(a<.01)discard;gl_FragColor=vec4(c.rgb*${hot?'2.6':'1.'},a);
#include <colorspace_fragment>
}`}))
    points.frustumCulled=false;points.renderOrder=hot?6:5;scene.add(points)
    points.visible=false
    let next=0,load=0
    return {
      // Overlapping clouds are costly: once they cover the screen several times, fewer are added.
      add(o){const most=4*limit.ease*view.value**2;if(load>most&&random()>most/load)return;Object.assign(bits[next],o);next=(next+1)%N},
      update(dt,eye){
        // Only what is in the air is written, one after the other, and sent.
        load=0;let i=0
        for(const b of bits){
          if(b.t>=b.life)continue
          b.t+=dt
          if(b.t<0||b.t>=b.life)continue
          const k=b.t/b.life,slow=max(0,1-dt*(b.drop?.5:1.6))
          b.u*=slow;b.v=b.v*slow-(b.drop||0)*dt;b.w*=slow
          b.x+=b.u*dt;b.y+=b.v*dt;b.z+=b.w*dt
          dp[i*3]=b.x;dp[i*3+1]=b.y;dp[i*3+2]=b.z
          dc[i*4]=b.r;dc[i*4+1]=b.g;dc[i*4+2]=b.b;dc[i*4+3]=b.a*(1-k)*min(1,k*(hot?30:8))
          ds[i]=b.size*(hot?1-.6*k:.6+1.5*k)
          if(eye){const d=(b.x-eye.x)*look.x+(b.y-eye.y)*look.y+(b.z-eye.z)*look.z;if(d>0)load+=.6*min(200,ds[i]*view.value/max(1,d))**2}
          i++
        }
        g.setDrawRange(0,i);points.visible=i>0
        if(i)for(const k of ['position','tint','size']){const a=g.attributes[k];a.clearUpdateRanges();a.addUpdateRange(0,i*a.itemSize);a.needsUpdate=true}
      },
      clear(){for(const b of bits)b.t=b.life}
    }
  }
  const dust=pool(2000,false),fire=pool(2800,true)
  function puff(x,y,z,{n=10,r=1.5,size=2.4,speed=2,life=1.8,color=0xcdbfae,up=1,delay=0,alpha=.55,hot=false,drop=0}={}){
    const c=new T.Color(color)
    for(let i=0;i<n;i++){
      const k=rnd(.8,1.12)
      ;(hot?fire:dust).add({x:x+rnd(-r,r),y:y+rnd(-r,r)*.6,z:z+rnd(-r,r),u:rnd(-1,1)*speed,v:rnd(.1,1)*speed*up,w:rnd(-1,1)*speed,drop,
        t:-delay-random()*(hot?.03:.12),life:life*rnd(.7,1.3),size:size*rnd(.6,1.3),r:c.r*k,g:c.g*k,b:c.b*k,a:alpha})
    }
  }
  // Shock waves: a glowing shell and a ring along the ground, with a flash of light.
  const shell=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{a:{value:0},tint:{value:new T.Color()}},
    vertexShader:'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:`uniform float a;uniform vec3 tint;varying vec3 n,e;void main(){float f=pow(1.-abs(dot(n,e)),2.5);gl_FragColor=vec4(tint*2.2,f*a);
#include <colorspace_fragment>
}`})
  const ball=new T.SphereGeometry(1,28,18),hoop=new T.RingGeometry(.8,1,56).rotateX(-PI/2)
  const waves=Array.from({length:18},()=>{
    const a=new T.Mesh(ball,shell()),b=new T.Mesh(hoop,new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}))
    a.visible=b.visible=false;a.renderOrder=b.renderOrder=7;scene.add(a,b);return {a,b,t:9,life:1}
  })
  const flashes=Array.from({length:2},()=>{const l=new T.PointLight(0xffa040,0,60,1.6);scene.add(l);return l})
  let wi=0,fi=0
  function wave(x,y,z,r,color=0xffb050,life=.55){
    const w=waves[wi++%waves.length];Object.assign(w,{t:0,life,r})
    w.a.position.set(x,y,z);w.b.position.set(x,groundAt(x,z)+.35,z)
    w.a.material.uniforms.tint.value.set(color);w.b.material.color.set(color).multiplyScalar(1.8)
    w.a.visible=w.b.visible=true
    const l=flashes[fi++%2];l.color.set(color);l.position.set(x,y+4,z);l.intensity=min(420,r*26);l.distance=r*6
  }
  // Scorched ground.
  const SC=140,mark=(()=>{
    if(typeof document==='undefined')return null
    const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d')
    for(let i=0;i<70;i++){
      const a=random()*6.3,d=random()*random()*44,q=8+random()*18,f=g.createRadialGradient(64+Math.cos(a)*d,64+Math.sin(a)*d,0,64+Math.cos(a)*d,64+Math.sin(a)*d,q)
      f.addColorStop(0,'rgba(22,15,12,.28)');f.addColorStop(1,'rgba(22,15,12,0)');g.fillStyle=f;g.fillRect(0,0,128,128)
    }
    return new T.CanvasTexture(c)
  })()
  const scorch=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-PI/2),new T.MeshBasicMaterial({map:mark,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),SC)
  scorch.count=0;scorch.frustumCulled=false;scorch.renderOrder=1;scene.add(scorch)
  let si=0
  function burn(x,y,z,r){
    const g=groundAt(x,z)
    if(y-g>r)return
    const nx=(groundAt(x-1,z)-groundAt(x+1,z))/2,nz=(groundAt(x,z-1)-groundAt(x,z+1))/2
    q4.setFromUnitVectors(v3.set(0,1,0),s3.set(nx,1,nz).normalize())
    m4.compose(v3.set(x,g+.07,z),q4,s3.setScalar(r))
    scorch.setMatrixAt(si,m4);si=(si+1)%SC;scorch.count=max(scorch.count,si||SC);scorch.instanceMatrix.needsUpdate=true
  }
  // Rubble stays where it fell.
  const R=2600,shape=new T.IcosahedronGeometry(.5,0).scale(1,.62,.8)
  const rubble=new T.InstancedMesh(shape,new T.MeshLambertMaterial({flatShading:true}),R)
  rubble.frustumCulled=false;rubble.receiveShadow=true;rubble.count=0;scene.add(rubble)
  let ri=0
  const m4=new T.Matrix4(),q4=new T.Quaternion(),e3=new T.Euler(),v3=new T.Vector3(),s3=new T.Vector3(),tint=new T.Color()
  const pending=[]
  function litter(center,col,delay){
    pending.push([clock.value+delay+.9,center[0]+rnd(-2.6,2.6),center[2]+rnd(-2.6,2.6),col?[col[0],col[1],col[2]]:null])
  }
  function settle([,x,z,c]){
    const s=rnd(.5,1.9)
    m4.compose(v3.set(x,groundAt(x,z)+s*.12,z),q4.setFromEuler(e3.set(rnd(-.4,.4),rnd(0,6.3),rnd(-.4,.4))),s3.setScalar(s))
    rubble.setMatrixAt(ri,m4)
    tint.setRGB(.42,.38,.34)
    if(c)tint.lerp(new T.Color(c[0]/255,c[1]/255,c[2]/255),.55)
    rubble.setColorAt(ri,tint);touch(rubble,ri)
    ri=(ri+1)%R;rubble.count=max(rubble.count,ri||R)
  }
  // Classrooms that come into view when the wall in front of them is gone.
  const E=5200,room=join([
    block(3.2,.24,3.2,0,.12,0,0xb9b2a6),block(3.2,.16,3.2,0,3.3,0,0xdad4c8),
    block(.14,3.1,3.2,-1.5,1.7,0,0xf0e9da),block(.34,3.1,.34,1.35,1.7,1.35,0xa9a298),
    block(1.2,.08,.6,.2,.95,-.3,0xc58a4c),block(.08,.7,.5,-.3,.6,-.3,0x55585c),block(.08,.7,.5,.7,.6,-.3,0x55585c),
    block(.5,.08,.5,.2,.68,.5,0xe0672c),block(.5,.6,.07,.2,1,.76,0xe0672c)])
  const rooms=new T.InstancedMesh(room,new T.MeshLambertMaterial({vertexColors:true}),E)
  rooms.frustumCulled=false;rooms.count=0;rooms.receiveShadow=true;scene.add(rooms)
  const slot=new Map(),owner=[]
  function open(key,x,y,z){
    if(slot.has(key)||rooms.count>=E)return
    const i=rooms.count++
    m4.makeRotationY(floor(random()*4)*PI/2).setPosition(x,y,z)
    rooms.setMatrixAt(i,m4)
    rooms.setColorAt(i,tint.setHSL(random(),.12,rnd(.72,.95)))
    slot.set(key,i);owner[i]=key;touch(rooms,i)
  }
  function shut(key){
    const i=slot.get(key)
    if(i===undefined)return
    const l=--rooms.count
    if(i!==l){
      rooms.getMatrixAt(l,m4);rooms.setMatrixAt(i,m4);rooms.getColorAt(l,tint);rooms.setColorAt(i,tint)
      owner[i]=owner[l];slot.set(owner[i],i);touch(rooms,i)
    }
    slot.delete(key)
  }
  function update(dt,height,camera){
    clock.value+=dt;view.value=height;quota=limit.pieces*.075*limit.ease
    camera?.getWorldDirection(look)
    if(held>SIZES[0]||clock.value-since>.05)flush()
    while(flying.length&&flying[0].end<clock.value)drop()
    for(let i=pending.length-1;i>=0;i--)if(pending[i][0]<clock.value){settle(pending[i]);pending[i]=pending.at(-1);pending.pop()}
    dust.update(dt,camera?.position);fire.update(dt,camera?.position)
    for(const w of waves){
      if(!w.a.visible)continue
      w.t+=dt
      const k=min(1,w.t/w.life),e=1-(1-k)**3
      w.a.scale.setScalar(w.r*(.2+e));w.b.scale.setScalar(w.r*(.3+1.7*e))
      w.a.material.uniforms.a.value=.8*(1-k);w.b.material.opacity=.55*(1-k)
      if(k===1)w.a.visible=w.b.visible=false
    }
    for(const l of flashes)l.intensity=l.intensity<.4?0:l.intensity*max(0,1-dt*8)
  }
  function clear(){
    while(flying.length)drop()
    wait=[];held=0;pending.length=0
    rubble.count=ri=0;rooms.count=0;slot.clear();owner.length=0
    dust.clear();fire.clear();scorch.count=si=0
    for(const w of waves)w.a.visible=w.b.visible=false
    for(const l of flashes)l.intensity=0
  }
  return {limit,debris,puff,wave,burn,litter,open,shut,update,clear}
}

export function sounds(){
  let ctx,out,noise,muted=false
  function wake(){
    if(ctx){if(ctx.state==='suspended')ctx.resume();return}
    const A=window.AudioContext||window.webkitAudioContext
    if(!A)return
    ctx=new A();out=ctx.createDynamicsCompressor()
    const vol=ctx.createGain();vol.gain.value=.5;out.connect(vol).connect(ctx.destination)
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=random()*2-1
  }
  function rush(freq,to,time,gain,type='lowpass'){
    if(!ctx||muted)return
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime
    s.buffer=noise;f.type=type;f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(to,t+time)
    g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+time)
    s.connect(f).connect(g).connect(out);s.start(t,random());s.stop(t+time)
  }
  function tone(from,to,time,gain,type='sine'){
    if(!ctx||muted)return
    const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
    o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+time)
    g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+time)
    o.connect(g).connect(out);o.start(t);o.stop(t+time)
  }
  // Rapid fire would otherwise stack dozens of the same sound.
  const last={}
  const gate=o=>Object.fromEntries(Object.entries(o).map(([k,f])=>[k,()=>{const t=performance.now();if(t-(last[k]||0)<({laser:0,zap:70,boom:90,crack:60,collapse:350,quake:300,yelp:60}[k]??25))return;last[k]=t;f()}]))
  return {
    wake,mute(){return muted=!muted},...gate({
    swing(){rush(700,2200,.16,.16,'bandpass')},
    punch(){tone(190,55,.13,.7);rush(2600,400,.09,.4)},
    yelp(){tone(rnd(420,700),rnd(900,1300),.13,.14,'square')},
    crack(){rush(3200,240,.38,.6);tone(110,38,.26,.6)},
    boom(){rush(1500,55,1.1,1);tone(95,24,.8,1)},
    collapse(){rush(850,38,3.2,1.1);tone(60,20,2.4,.9)},
    launch(){rush(500,3000,.35,.35,'bandpass')},
    zap(){tone(1500,480,.1,.09,'sawtooth');rush(5200,2600,.08,.07,'highpass')},
    warp(){tone(48,130,3.2,.6);tone(97,37,3.2,.3,'triangle')},
    fall(){tone(1300,130,1.1,.18);rush(400,2600,1.1,.4,'bandpass')},
    quake(){rush(1100,28,4,1.4);tone(74,17,3.2,1.2)},
    trumpet(){tone(300,640,.28,.26,'sawtooth');setTimeout(()=>tone(640,390,.5,.24,'sawtooth'),240)},
    whistle(){tone(2100,2350,.32,.13,'square');setTimeout(()=>tone(2300,2050,.3,.12,'square'),130)},
    good(){[523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,f*1.01,.2,.2,'triangle'),i*70))},
    tick(){tone(880,870,.08,.25,'square')},
    bell(){tone(196,194,2.6,.4);tone(523,519,1.8,.14)}
  })}
}
