import {box,local,slab,tube,quad,P,PI,tone,glow,cyl,group,cos,sin} from './mesh.js'
import {universitySign} from './sign.js'
import {buildingName,englishName} from './letters.js'

const white=0xf6f5f0,steel=0xbac4c8,stone=0xa8b0ba,slate=0x596371,ink=0x293443
const floor=-14.35,deck=-9.8,storey=3.08,roof=deck+8*storey

function pier(x,w,d){
  box(x,-1.5,d/2,w,1.5,d,slate)
  for(let i=0;i<8;i++){
    const y=.54*i
    box(x,y,d/2,w,.34,d,i%2?0x687482:0x55616d)
    box(x,y+.34,d/2,w+.012,.2,d+.012,0xcbd0d1)
  }
  box(x,4.32,d/2,w+.04,.23,d+.04,slate)
}

function notice(){
  const paper=0xf6f5ef
  for(const s of [-1,1])for(const x of [-.4,.4])
    tube([x,0,.32*s],[x,1.42,0],.025,steel,6)
  function print(x,y,w,h,col,layer=0){
    const p=(u,v)=>P(u,v,(v-1.42)*.225-.035-layer*.005)
    quad(p(x-w/2,y),p(x+w/2,y),p(x+w/2,y+h),p(x-w/2,y+h),col)
  }
  print(0,.17,.85,1.24,paper)
  print(0,1.31,.65,.026,slate,1)
  for(let i=0;i<5;i++)print(.05*(i%3),1.22-.052*i,.73-.1*(i%3),.012,slate,1)
  for(const x of [-.19,.19]){
    print(x,.26,.35,.64,0xffb0b3,1)
    print(x,.78,.22,.032,0xb3414d,2)
    for(let j=0;j<3;j++){
      print(x,.31+.145*j,.3,.115,paper,2)
      print(x+.086,.335+.145*j,.065,.065,j===1?0xed895b:0x57afb4,3)
      for(let i=0;i<3;i++)print(x-.05,.34+.145*j+i*.022,.14,.009,slate,3)
    }
  }
}

function gate(){
  // Recessed entrance directly below the pink-screened dormitory wing.
  group('남산학사 · 보행 입구')
  local(-14,0,-1.5,0,()=>{
    const depth=8.5
    for(const s of [-1,1]){
      pier(s>0?3.49:-3.16,s>0?1.48:.82,depth)
      for(let i=0;i<5;i++)for(let j=0;j<5;j++)
        box(s*2.75,i*.64,3.1+j*1.2,.052,.634,1.19,tone(stone,.55-.085*j+.015*(i%2)))
    }
    box(0,3.2,depth/2,5.5,1.35,depth,ink)
    for(let i=-2;i<=2;i++)for(let j=0;j<8;j++)
      box(i*1.1,3.14,(j+.5)*depth/8,1.091,.06,depth/8-.011,0x53585f)
    for(const z of [1.8,4.4,7.1]){
      cyl(0,3.1,z,.122,.04,0xffedcf,12,.122,'lamp')
      glow(0,3.05,z,2.7,0xffcd7e)
      glow(0,.04,z,4,0xffb962,1)
    }
    box(3.06,1.25,-.025,.39,.87,.05,0x215739)
    for(let i=0;i<5;i++)box(3.06,1.39+i*.138,-.056,.085,.066,.018,0x977d46)
    box(2.71,.34,1.52,.07,.48,.87,0x16472f)
    for(const [y,c] of [[1.44,0xf79737],[1.92,0xce4333]]){
      box(-3.12,y,-.03,.41,.45,.035,white)
      box(-3.12,y+.28,-.06,.385,.15,.03,c)
      for(let i=0;i<3;i++)box(-3.12,y+.06+i*.073,-.06,.31,.03,.026,slate)
    }
    box(0,-.54,3.3,8.6,.53,12.6,0x968b80)
    for(let j=-4;j<15;j++)for(let i=-4;i<=4;i++){
      const x=i*.94,z=j*.6
      box(x,-.01,z,.933,.013,.593,tone(j<0?0xc6bcaf:0x958d82,.89+.065*((i+j+9)%3)))
    }
    for(let j=0;j<34;j++)box(-1.05,.005,j*.3-.62,.294,.016,.292,0xe7af3b)
    for(const x of [-3.2,-2.61,2.61]){
      box(x,0,-.94,.36,.62,.36,0xb0a598)
      box(x,.62,-.94,.344,.022,.344,0xcabead)
    }
    local(-1.97,0,-1.04,-.14,notice)
    box(3.86,0,-.47,.17,1.16,.17,ink)
    box(3.86,.66,-.567,.084,.45,.02,white,'lamp')
    glow(3.86,.89,-.61,2.4,0xffbb64)
    for(let j=0;j<4;j++){
      box(0,0,8.55+j*.3,5.52,.15*(j+1),.31,stone)
    }
    box(0,0,10.4,5.6,.6,1.6,stone)
    box(0,3.14,9.76,5.6,1.4,2.53,slate)
    box(0,.6,11,5.6,2.62,.21,0x27393e)
    for(let i=-2;i<=2;i++){
      box(i*1.08,.72,10.88,1.03,2.16,.08,0x527578,'windows')
      box(i*1.08,.98,10.83,.98,.09,.04,steel)
    }
    box(0,2.95,10.68,4.9,.08,.15,white,'lamp')
    glow(0,2.94,10.5,2.8,0xffdc96)
  })
}

// Local origin at the centre of the face of the stone fascia.
export function entranceSigns(){
  group('남산학사 · 교명')
  universitySign(3.78,.09,0,3.04,.082,true)
  group('남산학사 · 영문')
  englishName(4.31,-.235,0,1.955,.048)
  group('남산학사 · 건물명')
  buildingName('남산학사/신공학관',-3.25,-.086,0,4.63,.1)
  group('남산학사')
}

function podium(length){
  // Two adjacent openings below one continuous slab. Keep the backing wall
  // behind the lobby and the driveway instead of filling the basement.
  for(const [a,b] of [[-length,-25.5],[-9.8,0]]){
    box((a+b)/2,-4,4.93,b-a,8.55,12,stone)
    for(let i=0;i<12;i++)for(let j=0;j<Math.floor((b-a)/.72);j++){
      const w=(b-a)/Math.floor((b-a)/.72)
      box(a+w*(j+.5),i*.37,-1.08,w-.009,.363,.065,tone(0x989fa5,.7+((i*11+j*7)%5)*.11))
    }
  }
  box(-17.6,4.29,4.8,16,.26,12.5,stone)
  box(-20.89,-.65,2,6.65,.65,16,0x797878)
  box(-20.89,3.19,4,6.65,1.1,11,slate)
  // Continuous fascia across both openings and the narrow centre pier.
  box(-17.73,3.2,-1.53,13,1.17,.18,0xbfc5c9)
  for(let i=1;i<13;i++)box(-24.23+i,3.2,-1.623,.009,1.16,.01,stone)
  for(const [h,c] of [[4.36,stone],[4.48,slate],[4.73,steel]])
    box(-17.7,h,-.86,15.93,h===4.48?.25:.12,1.68,c)
  local(-17.73,3.785,-1.63,0,entranceSigns)
  box(-20.9,0,9.7,6.75,3.4,.2,ink)
  for(let i=0;i<16;i++)box(-21.1,i*.18,9.55,6.6,.05,.09,slate)
  for(const u of [-23.6,-18.65]){
    box(u,.01,1,.1,.015,13,0xf8d187)
    box(u,3.12,2,.13,.07,6,0xffe6af,'lamp')
  }
  local(-24.95,0,-1.5,0,()=>pier(0,1.5,11))
  box(-18,-.85,-3.8,23,.79,7.1,0xb3aca1)
  for(let j=0;j<8;j++)for(let i=0;i<32;i++){
    const x=-29.15+i*.72
    box(x,-.061,-6.2+j*.48,.711,.018,.474,tone(0xb5afa6,1-.06*((i+3*j)%4)))
  }
  // Planters flank the pedestrian path, with a shallow drain across the drive.
  for(const x of [-12.5,-17.53,-25.5]){
    box(x,-.05,-4.7,1.32,.55,.64,0xdfdcd0)
    box(x,.48,-4.7,1.39,.1,.7,white)
    box(x,.58,-4.7,1.26,.02,.6,0x574538)
    for(let j=-2;j<=2;j++){
      const t=x+j*.234
      tube([t,.58,-4.7],[t+.06,.97+.1*cos(j),-4.7],.014,0x71573d,4)
      for(let k=0;k<6;k++){
        const u=t+sin(k*4)*.1,v=-4.7+cos(k*4)*.1
        cyl(u,.73+k*.042,v,.09,.099,k%2?0xb34721:0xdd7938,5,.025)
      }
    }
  }
  box(-21,-.005,-4.3,6.3,.017,.18,ink)
  for(let j=0;j<60;j++)box(-24.1+j*.105,.012,-4.3,.036,.013,.18,slate)
  for(let i=0;i<9;i++){
    const x=-8.8+i*.68,h=2.9+sin(2*i)
    tube([x,h,-1.13],[x+.08,4.65,-1.13],.025,0x67533d,5)
    for(let j=0;j<20;j++){
      const u=x+.12*sin(j),y=h+(4.6-h)*j/20
      cyl(u,y,-1.18,.112,.16,j%3?0x637739:0x984624,5,.028)
    }
  }
  gate()
}

function glazing(width,height){
  box(width/2,0,-.06,width,height,.14,0x64868c)
  for(let i=0;i<8;i++){
    const y=i*storey
    box(width/2,y+.08,-.16,width,.49,.12,0xacc1c2)
    for(const v of [.65,2.34])box(width/2,y+v,-.16,width,.065,.12,white)
    for(let k=0;k<5;k++)
      box((k+.5)*width/5,y+.7,-.148,width/5-.056,1.6,.04,tone(0x627f83,.74+.14*((k+i*3)%5)),(i+k)%4===1?'windows':'solid')
  }
  for(let k=0;k<=5;k++)box(width*k/5,0,-.21,.067,height,.08,steel)
  // Lean-to green glass awning.
  const p=(x,z)=>P(x,1.8+z*.62,z)
  for(let k=0;k<6;k++){
    const a=width*k/6,b=width*(k+1)/6
    quad(p(a,-.25),p(a,-1.43),p(b,-1.43),p(b,-.25),0x3d716a)
    tube([a,1.67,-.25],[a,.93,-1.43],.034,steel,5)
  }
  box(width/2,.86,-1.43,width,.1,.105,steel)
}

// Thin horizontal blades in paired, projecting metal frames.
function screen(x,y,w,h,col){
  for(const s of [-1,1])box(x+s*w/2,y,-.81,.073,h,.21,col)
  for(const v of [0,h-.092])box(x,y+v,-.81,w,.092,.21,col)
  const n=Math.round(h/.159)
  for(let j=1;j<n;j++){
    const v=y+j*h/n
    quad(P(x-w/2,v,-.905),P(x+w/2,v,-.905),P(x+w/2,v+.092,-.795),P(x-w/2,v+.092,-.795),col)
  }
}
function wall(a,b,count,accent,levels=8,first=0){
  const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),h=levels*storey
  local(a[0],deck,a[1],Math.atan2(dz,dx),()=>{
    const inset=accent?1.05:.3,step=(L-2*inset)/count
    if(accent)box(L/2,0,-.02,L-.12,h,.05,0xe5d1bc)
    box(L/2,h-.12,0,L+.2,.7,.59,white)
    box(L/2,h+.58,0,L+.25,.075,.61,steel)
    for(let i=0;i<count;i++){
      const x=inset+step*(i+.5)
      for(let k=first;k<levels;k++){
        const y=k*storey
        const lit=(i*7+k*3+count)%11<4
        box(x,y+.45,-.066,step-.44,2.33,.1,tone(accent?0x67838f:0x3b5561,.87+.14*((i*3+k)%4)),lit?'windows':'solid')
        box(x,y+.47,-.12,.083,2.3,.1,steel)
        box(x,y+2.2,-.12,step-.28,.083,.1,steel)
        if(!accent)continue
        for(const t of [-1,1])box(x+t*step*.24,y+.45,-.15,.068,2.33,.1,steel)
        box(x,y+1.45,-.15,step-.38,.072,.1,ink)
        box(x,y+.33,-.38,step*.4,.13,.79,white)
        box(x-.45,y+.45,-.26,.71,.61,.46,0xccc4b2)
        tube([x-.45,y+.75,-.48],[x-.45,y+.75,-.52],.228,slate,10)
      }
      if(accent){
        const u=x-step/2
        box(u,-.02,-.3,.29,h+1.68,.88,white)
        const height=[2,3,4,5,6,5,4,3,4,5][i%10]*storey
        const w=step*.165
        for(const side of [-1,1]){
          const cx=x+side*(w+.086)/2
          const cut=height+(side>0?storey:0)
          screen(cx,.16,w,cut-.16,0xd4ad70)
          screen(cx,cut,w,h-cut,0xd4ad70)
        }
        if(i<count-1)screen(x+step/2,height,w*1.22,storey,accent)
        for(const v of [.78,1.32])box(x,h+v,0,step,.055,.065,steel)
        for(let j=1;j<6;j++)box(u+step*j/6,h+.63,0,.035,.7,.04,steel)
      }
    }
  })
}

export function namsan(pts){
  const [end,back,bend,elbow,south,east,front,lip,notch,corner]=pts
  const angle=Math.atan2(corner[1]-end[1],corner[0]-end[0])
  const length=Math.hypot(end[0]-corner[0],end[1]-corner[1])
  // Backfill only the part beyond the entry recess.
  const offset=([x,z],d)=>[x-sin(angle)*d,z+cos(angle)*d]
  slab([offset(end,10.65),...pts.slice(1,8),notch,offset(corner,10.65)],-21,11.2,stone)
  local(corner[0],floor,corner[1],angle,()=>podium(length))
  group('남산학사')
  slab(pts,deck,roof-deck,white,0xa4a39d)
  slab([corner,notch,lip,front,[-149,24],[-182,26]],-19,deck+19,stone)
  box(-179.86,-19,19.17,3.7,deck+19,2.49,stone)
  for(let i=0;i<6;i++)box(-179.86,deck+i*3.85,19.17,3.7,3.84,2.49,white)
  wall(end,corner,6,0xc894b9)
  wall(lip,front,5,0x568ab7)
  wall(front,east,19)
  wall(east,south,4)
  wall(south,elbow,12)
  wall(elbow,bend,4)
  wall(bend,back,8)
  wall(back,end,4)
  // Projecting glazed stairwell that turns the street corner.
  local(-187.2,deck,18.72,-.16,()=>{
    const h=roof-deck
    box(2.85,0,2.5,5.7,h,5,white)
    glazing(5.7,h)
    local(0,0,5,-PI/2,()=>glazing(5,h))
    box(2.85,h,2.5,6.4,.61,5.7,white)
    box(2.85,h+.61,2.5,6.5,.11,5.8,steel)
    box(6.5,0,2.72,1.65,h+2.47,4.4,white)
    box(2.85,-6,1.44,5.9,6,5.85,stone)
    for(let i=0;i<8;i++)box(2.85,-.5*i,-1.494,5.86,.032,.029,slate)
  })
  local(-153.9,deck,16.12,0,()=>{
    box(2.5,0,.7,5,roof-deck,1.4,white)
    glazing(5,roof-deck)
    box(2.5,roof-deck,.7,5.6,.62,2.08,white)
  })
  // Taller return wing and service enclosures behind the two lower facades.
  const tower=[elbow,[-148.75,40.2],east,south]
  slab(tower,roof,3*storey,white,0xa9a6a1)
  for(let i=0;i<4;i++)wall(tower[i],tower[(i+1)%4],i%2?12:4,null,11,8)
  for(const [x,z,y] of [[-193,42,roof],[-165,27,roof],[-157,60,roof+3*storey]]){
    box(x,y,z,7,2.2,5,white)
    box(x,y+2.2,z,7.28,.19,5.28,steel)
    for(let k=0;k<6;k++)box(x,y+.38+.25*k,z-2.51,4.7,.11,.16,slate)
  }
}
