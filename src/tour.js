// A look at the campus as it was made: the untouched diorama, with its own trees, light and
// camera, in a scene of its own. It is built on the first visit; the game never draws it.
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {campus} from 'original:model.js'
import {lighting} from 'original:light.js'
import {lights,glows as lamps} from 'original:mesh.js'
import {shadows} from 'original:land.js'
import {people} from './people.js'
import {sparse} from './world.js'
// How busy the campus is, by hour: a few night owls, a rush before classes, a full noon.
const PEOPLE=matchMedia('(pointer: coarse)').matches?500:900,busy=[[0,.07],[1.5,.035],[4.5,.025],[6,.07],[7.5,.25],[8.8,.8],[10,.85],[12.3,1],[13.5,.9],[16,.92],[18,.8],[19.5,.45],[21.5,.25],[23,.12],[24,.07]]
const share=h=>{const i=busy.findIndex(b=>b[0]>h),[a,p]=busy[i-1],[b,q]=busy[i];return p+(q-p)*(h-a)/(b-a)}
const {PI,sin,cos,max,min,atan2,floor}=Math,$=s=>document.querySelector(s)
// name, target, width of view in metres, direction and height of the eye in degrees
const views=[['전경',50,2,-2,970,146,36],['팔정도',13,18,5,178,166,38],['코끼리상',13,16.9,-26,26,56,27],['부처님상',13,20,10,25,180,14],
  ['명진관',13,23,51,112,163,22],['만해광장',-96,3.8,-123,111,80,39],['108계단',-154,-5.6,13,139,-141,49],['남산학사',-183,2,32,112,-149,20],
  ['학생회관',-202.8,12.3,-169,36,175,14],['정각원',122,21,50,63,29,22],['본관',-52,22,-15,122,67,32],['중앙도서관',-67,24,57,139,118,37],['대운동장',114,13,163,170,196,36]]
export function makeTour({renderer,canvas,resize,campus:ground}){
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,2500),controls=new OrbitControls(camera,canvas)
  Object.assign(controls,{enabled:false,screenSpacePanning:false,minPolarAngle:.01,maxPolarAngle:PI*.435,enableDamping:true,dampingFactor:.13,maxZoom:12})
  const paper=document.createElement('canvas');paper.width=paper.height=512
  const ink=paper.getContext('2d'),back=new T.CanvasTexture(paper);back.colorSpace=T.SRGBColorSpace
  let scene=null,light,crowd,walked=0,drawn=0,rested=0,strings=[],glows=[],woods=[],plain=false,pace=0,still=null,on=false,dirty=false,move=null,aspect=1,minutes=930,playing=false,prev=0,fresh=true
  // The diorama comes from its file; without that it is built here.
  function unfold({model,...rest}){
    lamps.push(...rest.glows);shadows.push(...rest.shadows)
    for(const m of model.children){
      const kind=m.name.split(' · ').at(-1)
      if(!m.isInstancedMesh)m.geometry.computeVertexNormals()
      if(kind.startsWith('sign-')||kind==='windows'||kind==='lamp'||kind==='lantern')lights.push([m.material,kind])
    }
    return model
  }
  function build(source){
    scene=new T.Scene();scene.background=back
    const model=source?unfold(source):campus()
    // Trees go in zones, so that those out of view are skipped.
    for(const m of model.children.slice()){
      if(!m.isInstancedMesh)continue
      const zones=new Map(),matrix=new T.Matrix4(),tint=new T.Color(),size=m.geometry.attributes.position.count>5000?54:115
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,matrix)
        const key=floor(matrix.elements[12]/size)+','+floor(matrix.elements[14]/size)
        if(!zones.has(key))zones.set(key,[])
        zones.get(key).push(i)
      }
      const n=(m.geometry.index?.count??m.geometry.attributes.position.count)/3,lite=n>100?sparse(m.geometry,floor(n*.3),1.35):m.geometry
      for(const list of zones.values()){
        const piece=new T.InstancedMesh(m.geometry,m.material,list.length)
        piece.castShadow=piece.receiveShadow=true
        list.forEach((i,j)=>{m.getMatrixAt(i,matrix);m.getColorAt(i,tint);piece.setMatrixAt(j,matrix);piece.setColorAt(j,tint)})
        model.add(piece);woods.push([piece,m.geometry,lite])
      }
      model.remove(m)
    }
    scene.add(model)
    light=lighting(scene,model,renderer,(a,b)=>{
      const g=ink.createRadialGradient(256,307,0,256,307,400);g.addColorStop(0,a);g.addColorStop(1,b)
      ink.fillStyle=g;ink.fillRect(0,0,512,512);back.needsUpdate=true
    })
    crowd=people(scene,ground,PEOPLE,true)
    scene.traverse(o=>{if(o.name.startsWith('팔정도 연등'))strings.push(o);if(o.material?.transparent)glows.push(o);if(o.isLight)o.layers.enable(1);if(o.castShadow&&o.isLight&&PEOPLE<900)o.shadow.mapSize.setScalar(2048)})
    crowd.layers(l=>l.set(1));camera.layers.enable(1)
  }
  // While the camera rests only the people move. The campus is then drawn once, kept as a picture
  // with its depth, and laid under them.
  const flat=new T.MeshBasicMaterial({side:T.DoubleSide}),sheet=new T.Scene(),lens=new T.Camera(),cover=new T.ShaderMaterial({depthFunc:T.AlwaysDepth,toneMapped:false,uniforms:{map:{value:null},far:{value:null}},
    vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D map;uniform highp sampler2D far;varying vec2 q;void main(){gl_FragColor=texture2D(map,q);gl_FragDepth=texture2D(far,q).r;}'})
  {const page=new T.Mesh(new T.PlaneGeometry(2,2),cover);page.frustumCulled=false;sheet.add(page)}
  function forget(){if(still){still.map.dispose();still.deep.depthTexture.dispose();still.deep.dispose();still=null}}
  function keep(){
    const {x:w,y:h}=renderer.getDrawingBufferSize(new T.Vector2())
    if(still?.w!==w||still.h!==h){
      forget()
      const map=new T.FramebufferTexture(w,h),deep=new T.WebGLRenderTarget(w,h,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});deep.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
      still={w,h,map,deep};cover.uniforms.map.value=map;cover.uniforms.far.value=deep.depthTexture
    }
    simple(false);camera.layers.set(0)
    renderer.render(scene,camera);renderer.copyFramebufferToTexture(still.map)
    const lit=glows.filter(o=>o.visible);for(const o of lit)o.visible=false
    scene.overrideMaterial=flat;renderer.setRenderTarget(still.deep);renderer.render(scene,camera)
    renderer.setRenderTarget(null);scene.overrideMaterial=null;for(const o of lit)o.visible=true
    camera.layers.enable(1);still.good=true
  }
  function overlay(){
    renderer.render(sheet,lens)
    renderer.autoClear=false;scene.background=null;camera.layers.set(1)
    renderer.render(scene,camera)
    renderer.autoClear=true;scene.background=back;camera.layers.enable(0)
  }
  // Where turning the view is slow, trees are simpler while it turns and whole again at rest.
  function simple(k){if(k!==plain){plain=k;for(const [m,whole,lite] of woods)m.geometry=k?lite:whole}}
  const frameOf=([name,,,,w])=>name==='전경'?max(880/aspect,695):name==='남산학사'?max(w/1.78,86/aspect):name==='108계단'?max(w/1.78,90/aspect):max(w/1.78,w*.66/aspect)
  const mark=v=>[...$('#places').children].forEach((b,i)=>b.setAttribute('aria-pressed',views[i]===v))
  function fly(v,instant){
    const [name,x,y,z,,a,e]=v,from=controls.getAzimuthalAngle(),d=a*PI/180-from
    // The lantern strings hang in front of the two statues.
    const hang=name!=='부처님상'&&name!=='코끼리상';for(const o of strings)o.visible=hang
    renderer.shadowMap.needsUpdate=true
    move={t:performance.now(),long:instant?0:1000,from:controls.target.clone(),target:new T.Vector3(x,y,z),z:camera.zoom,k:100/frameOf(v)/camera.zoom,a:from,da:atan2(sin(d),cos(d)),e:PI/2-controls.getPolarAngle(),el:e*PI/180}
    mark(v);if(instant)animate(move.t)
  }
  function animate(now){
    const m=move,p=m.long?min(1,(now-m.t)/m.long):1,t=p*p*(3-2*p),a=m.a+m.da*t,e=m.e+(m.el-m.e)*t
    controls.target.lerpVectors(m.from,m.target,t);camera.zoom=m.z*m.k**t;camera.updateProjectionMatrix()
    camera.position.set(900*cos(e)*sin(a),900*sin(e),900*cos(e)*cos(a)).add(controls.target);controls.update()
    if(p===1)move=null
    dirty=true
  }
  function fit(){
    renderer.setPixelRatio(min(2,max(1.35,devicePixelRatio)));renderer.setSize(innerWidth,innerHeight,false)
    aspect=innerWidth/innerHeight;Object.assign(camera,{left:-50*aspect,right:50*aspect,top:50,bottom:-50})
    controls.minZoom=100/(max(880/aspect,695)*1.24);camera.updateProjectionMatrix();dirty=true
  }
  function clock(m){
    if(floor(m)!==floor(minutes))dirty=true
    minutes=m;$('#hour').value=m;$('#hour-text').textContent=String(floor(m/60)).padStart(2,'0')+':'+String(floor(m%60)).padStart(2,'0')
  }
  const play=k=>{playing=k;$('#hour-play').textContent=k?'멈춤':'재생'}
  controls.addEventListener('change',()=>dirty=true)
  controls.addEventListener('start',()=>{move=null;mark(null)})
  for(const v of views){
    const b=document.createElement('button');b.type='button';b.textContent=v[0];b.onclick=()=>fly(v);$('#places').append(b)
  }
  $('#hour').oninput=e=>{play(false);clock(+e.target.value)};$('#hour-play').onclick=()=>play(!playing)
  return {
    get on(){return on},get crowd(){return crowd},get ready(){return !!scene},
    enter(source){
      if(!scene)build(source)
      on=controls.enabled=dirty=fresh=true;pace=0;if(still)still.good=false;fit();clock(930);fly(views[0],true)
    },
    leave(){
      on=controls.enabled=false;move=null;play(false);forget();simple(false);resize()
      // The game gets the graphics memory back; a later visit fills it again.
      scene.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();if(o.shadow?.map){o.shadow.map.dispose();o.shadow.map=null}})
    },
    frame(now,resized){
      const real=now-prev,dt=min(100,real);prev=now
      if(resized)fit()
      if(playing)clock((minutes+dt*.012)%1440)
      if(move)animate(now);else controls.update()
      // Walkers alone need no more than sixty pictures a second, a running clock thirty.
      if(now-drawn<(playing&&!move?30:dirty?0:15))return
      const moved=dirty||playing;dirty=false;drawn=now
      const span=100/camera.zoom
      camera.updateMatrixWorld()
      crowd.limit(Math.round(PEOPLE*share(minutes/60)),max(1,min(1.7,span/260)),span>240)
      crowd.update(min(.1,(now-walked)/1000),0,0,0,0,camera);walked=now
      if(moved||fresh){
        const turning=!playing&&!fresh;if(turning&&real<400)pace+=(real-pace)*.15
        simple(turning&&(plain||pace>26))
        light(floor(minutes),controls.target,span*max(aspect,1))
        if(fresh){fresh=false;renderer.shadowMap.needsUpdate=true}
        if(still)still.good=false
        rested=now;renderer.render(scene,camera)
      }else if(still?.good)overlay()
      else if(now-rested>120){keep();overlay()}
      else renderer.render(scene,camera)
    }
  }
}
