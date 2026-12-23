// The campus as a diorama: seen from above without perspective, turned and moved by hand.
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const {PI,sin,cos,max,min,atan2}=Math,$=s=>document.querySelector(s)
// name, target, width of view in metres, direction and height of the eye in degrees
const views=[
  ['전경',50,2,-2,0,146,36],['팔정도',13,18,5,178,166,38],['명진관',13,23,51,112,163,22],['부처님상',13,20,10,25,180,14],
  ['본관',-52,22,-15,122,67,32],['중앙도서관',-67,24,57,139,118,37],['정각원',122,21,50,63,29,22],['대운동장',114,13,163,170,196,36],
  ['만해광장',-96,3.8,-123,111,80,39],['코끼리상',13,16.9,-26,26,56,27],['108계단',-154,-5.6,13,139,-141,49],
  ['남산학사',-183,2,32,112,-149,20],['학생회관',-202.8,12.3,-169,36,175,14]]
export function makeTour({scene,renderer,canvas,campus,light,resize}){
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,2500),controls=new OrbitControls(camera,canvas)
  Object.assign(controls,{enabled:false,screenSpacePanning:false,minPolarAngle:.01,maxPolarAngle:PI*.47,enableDamping:true,dampingFactor:.13,maxZoom:12})
  // The base stands on a soft shadow.
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d')
  x.shadowColor='#25140d';x.shadowBlur=14;x.fillRect(22,22,212,212)
  const floor=new T.Mesh(new T.PlaneGeometry(745,649).rotateX(-PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,color:0x261711,opacity:.45,depthWrite:false}))
  floor.position.set(50,-48,-2);floor.visible=false;scene.add(floor)
  let on=false,stale=0,move=null,hidden=[],token='',aspect=1
  const whole=()=>max(880/aspect,695)*1.12,span=()=>100/camera.zoom
  const place=(a,e)=>{camera.position.set(900*cos(e)*sin(a),900*sin(e),900*cos(e)*cos(a)).add(controls.target);controls.update()}
  function fly(v,instant){
    const [,X,Y,Z,w,a,e]=v,target=new T.Vector3(X,Y,Z),zoom=100/(w?w/min(1,aspect):whole()),from=controls.getAzimuthalAngle(),d=a*PI/180-from
    move={t:performance.now(),long:instant?0:1000,from:controls.target.clone(),target,z:camera.zoom,k:zoom/camera.zoom,a:from,da:atan2(sin(d),cos(d)),e:PI/2-controls.getPolarAngle(),el:e*PI/180}
    ;[...$('#places').children].forEach((b,i)=>b.setAttribute('aria-pressed',views[i]===v))
    if(instant)animate(move.t)
  }
  function animate(now){
    const m=move,p=m.long?min(1,(now-m.t)/m.long):1,t=p*p*(3-2*p)
    controls.target.lerpVectors(m.from,m.target,t);camera.zoom=m.z*m.k**t;camera.updateProjectionMatrix()
    if(p===1)move=null
    place(m.a+m.da*t,m.e+(m.el-m.e)*t);stale=2
  }
  function fit(){
    aspect=canvas.width/canvas.height
    camera.left=-50*aspect;camera.right=50*aspect;camera.top=50;camera.bottom=-50
    controls.minZoom=100/(whole()*1.3);camera.updateProjectionMatrix();stale=2
  }
  controls.addEventListener('change',()=>stale=max(stale,1))
  controls.addEventListener('start',()=>{move=null;for(const b of $('#places').children)b.setAttribute('aria-pressed',false)})
  for(const v of views){
    const b=document.createElement('button');b.type='button';b.textContent=v[0];b.onclick=()=>fly(v);$('#places').append(b)
  }
  const skies=[...$('#skies').children]
  const sky=n=>{light.mood(n);stale=2;skies.forEach((b,i)=>b.setAttribute('aria-pressed',i===n))}
  skies.forEach((b,i)=>b.onclick=()=>sky(i))
  function draw(now){
    const w=span()*max(1,aspect),t=controls.target,wide=w>420?900:w>245?490:w>129?340:190,step=wide*.12
    const key=[wide,Math.round(t.x/step),Math.round(t.z/step)].join()
    if(key!==token){token=key;light.survey(Math.round(t.x/step)*step,Math.round(t.z/step)*step,wide)}
    campus.survey(w);campus.shine(light.night,now,canvas.height)
    renderer.render(scene,camera)
  }
  return {
    get on(){return on},
    enter(){
      on=true;token='';hidden=scene.children.filter(o=>o.visible&&!o.isLight&&o!==campus.group&&o!==floor)
      for(const o of hidden)o.visible=false
      floor.visible=controls.enabled=true;fit();sky(0);fly(views[0],true)
    },
    leave(){
      on=controls.enabled=floor.visible=false;move=null
      for(const o of hidden)o.visible=true
      light.mood(0);light.ground()
    },
    // Nothing is drawn while nothing moves.
    frame(now,resized){
      if(resized){resize();fit()}
      if(move)animate(now);else controls.update()
      if(stale>0){stale--;draw(now)}
    },
    draw
  }
}
