import {local,box,quad,slab,P,cyl,tube,ring,tone,rand,cos,sin,abs,max,min,hypot,smooth,PI,glow} from './mesh.js'

// 대운동장, measured off the aerial photographs: a turf pitch of about 86 by 56 metres
// inside a red all-weather surround, on a level platform cut into the hill. Stone stands
// climb from its south edge into the wooded slope and turn the south-west corner to run
// the whole west end; the grandstand on the south carries rows of beige and blue seats
// either side of a raised podium on the halfway line. A green mesh fence closes the
// north side against the road and a taller ball-stop fence the east end, where a small
// hard court sits beside the track.
export const fieldPose=[114,159,-.02]
const Y=10.8
const W0=-50.2,E0=50.2,S0=35,N0=-35            // track edges
const north=-40.5                                // platform edge beyond the north side of the track
// The east edge follows the service road that runs past it, 3.6 m in from the road's line,
// and stands as a retaining wall above it.
const bend=[66.7,-28.8]
const eastEdge=v=>v>=bend[1]?bend[0]+.1184*(v-bend[1])-3.6:bend[0]+(bend[1]-v)*.165-3.6
const platform=[[W0,north],[eastEdge(north),north],[bend[0]-3.6,bend[1]],[eastEdge(S0),S0],[W0,S0]]
const R0=3,cu=W0+R0,cv=S0-R0                     // the stands' corner round the south-west
const rows=10,depth=.85,rise=.42,D=rows*depth,H=rows*rise,walk=3
const mid=1.5                                    // halfway line along the field
const mix=(a,b,v)=>a+(b-a)*v

// How far a point lies back into the stands from their front edge, or null off them.
function reach(u,v){
  if(u>=cu&&u<=E0&&v>=S0)return v-S0
  if(u<cu&&v>cv){const d=hypot(u-cu,v-cv)-R0;return d>=0?d:null}
  if(u<=W0&&v<=cv&&v>=north)return W0-u
  return null
}
// Whether a point lies on the sports ground or its stands, or within m metres of them.
export function nearField(x,z,m=0){
  const [cx,cz,a]=fieldPose,dx=x-cx,dz=z-cz
  const u=dx*cos(a)+dz*sin(a),v=dz*cos(a)-dx*sin(a)
  return u>W0-D-walk-m&&u<eastEdge(v)+m&&v>north-m&&v<S0+D+walk+m
}
// The graded ground of the platform and under the stands; undefined elsewhere.
export function fieldGround(x,z,graded){
  const [cx,cz,a]=fieldPose,dx=x-cx,dz=z-cz
  const u=dx*cos(a)+dz*sin(a),v=dz*cos(a)-dx*sin(a)
  const d=reach(u,v)
  if(d!==null&&d<D+walk+6){
    if(d<D)return Y+rise*d/depth-.15
    if(d<D+walk)return Y+H-.3
    return mix(Y+H-.3,graded,smooth(D+walk,D+walk+6,d))
  }
  // The east end stands on its retaining wall above the road; the ground stays low under it.
  if(u>E0&&u<eastEdge(v)+1&&v>north&&v<S0)return min(graded,Y-.05)
  const edge=max(W0-u,v-S0,north-v)
  if(u<=E0+.1&&edge<1.6)return mix(Y,graded,smooth(.2,1.6,edge))
}

const stone=0xb3ab9c,paving=0xb6b0a4,white=0xfff4d9,green=0x2e6a45
const beige=0xd8c27e,blue=0x3a68ad
const aisles=[-39,-24,-7,10,27,42]
const podium=[-6.35,9.35]
const line=(x,z,w,d)=>box(x,.162,z,w,.025,d,white)

// One row of the stands along a straight run, in stone blocks; the aisles step in two.
function run(from,to,j,place){
  const top=rise*(j+1)
  let a=from
  const cuts=aisles.filter(c=>c>from&&c<to).flatMap(c=>[c-.65,c+.65])
  for(const b of [...cuts,to]){
    const aisle=cuts.includes(a)&&aisles.some(c=>abs(c-.65-a)<.01)
    if(aisle){
      place((a+b)/2,b-a,0,depth/2,top-rise/2,tone(stone,1.04))
      place((a+b)/2,b-a,depth/2,depth/2,top,tone(stone,1.04))
    }else for(let s=a;s<b-.01;){
      const e=min(b,s+2.4)
      place((s+e)/2,e-s,0,depth,top,tone(stone,rand(.88,1.1)))
      s=e
    }
    a=b
  }
}
function seat(u,y,v,c){
  box(u,y,v+.02,.08,.3,.22,0x6d6c68)
  box(u,y+.3,v,.44,.08,.42,c)
  box(u,y+.36,v+.2,.44,.44,.06,tone(c,.92))
}
function stands(){
  // South grandstand: rows running east-west, front at the track edge.
  for(let j=0;j<rows;j++){
    run(cu,E0,j,(u,len,off,dep,top,c)=>{
      if(j<3&&u>podium[0]&&u<podium[1])return
      box(u,-3,S0+j*depth+off+dep/2,len,3+top,dep,c)
    })
  }
  // Seats on the lower eight rows, beige with two blue blocks either side of the podium.
  for(let j=0;j<8;j++){
    const y=rise*(j+1),v=S0+j*depth+.3
    for(let u=cu+.6;u<E0-.4;u+=.52){
      if(aisles.some(c=>abs(u-c)<1))continue
      if(u>podium[0]-.4&&u<podium[1]+.4)continue
      const c=(u>-17&&u<podium[0])||(u>podium[1]&&u<20)?blue:beige
      seat(u,y,v,tone(c,rand(.95,1.04)))
    }
  }
  // The south-west corner, as rings of stone round the turn.
  const n=9,arc=(r,t,y)=>P(cu+r*cos(t),y,cv+r*sin(t))
  for(let j=0;j<=rows+3;j++){
    const r0=R0+j*depth,r1=j<rows?r0+depth:R0+D+walk,top=rise*min(j+1,rows)
    if(j>rows)break
    for(let k=0;k<n;k++){
      const t=PI/2+k/n*PI/2,s=PI/2+(k+1)/n*PI/2,c=j<rows?tone(stone,rand(.88,1.1)):paving
      quad(arc(r0,t,top),arc(r0,s,top),arc(r1,s,top),arc(r1,t,top),c)
      quad(arc(r0,s,top),arc(r0,t,top),arc(r0,t,-.4),arc(r0,s,-.4),tone(c,.76))
      if(j===rows)quad(arc(r1,t,top),arc(r1,s,top),arc(r1,s,-3),arc(r1,t,-3),tone(stone,.8))
    }
  }
  // The west end: the same rows running north-south, front at the end of the track.
  for(let j=0;j<rows;j++){
    let a=north
    for(const b of [-21.6,-20.3,4.4,5.7,cv]){
      const aisle=b===-20.3||b===5.7
      if(aisle){
        box(W0-j*depth-depth/4,-3,(a+b)/2,depth/2,3+rise*(j+.5),b-a,tone(stone,1.04))
        box(W0-j*depth-depth*3/4,-3,(a+b)/2,depth/2,3+rise*(j+1),b-a,tone(stone,1.04))
      }else for(let s=a;s<b-.01;){
        const e=min(b,s+2.4)
        box(W0-(j+.5)*depth,-3,(s+e)/2,depth,3+rise*(j+1),e-s,tone(stone,rand(.88,1.1)))
        s=e
      }
      a=b
    }
  }
  // A paved walk along the top, with a kerb and a steel rail at its back.
  box((cu+E0)/2,-3,S0+D+walk/2,E0-cu,3+H,walk,paving)
  box(W0-D-walk/2,-3,(north+cv)/2,walk,3+H,cv-north,paving)
  box((cu+E0)/2,H,S0+D+walk-.15,E0-cu,.45,.3,stone)
  box(W0-D-walk+.15,H,(north+cv)/2,.3,.45,cv-north,stone)
  const back=S0+D+walk-.15,west=W0-D-walk+.15
  for(let u=cu;u<=E0;u+=2.5)cyl(u,H+.45,back,.035,1,0x59605f,6)
  tube([cu,H+1.45,back],[E0,H+1.45,back],.03,0x59605f,6)
  for(let v=north;v<=cv;v+=2.5)cyl(west,H+.45,v,.035,1,0x59605f,6)
  tube([west,H+1.45,north],[west,H+1.45,cv],.03,0x59605f,6)
}

// The podium (단상) on the halfway line: a granite platform set into the lower rows,
// with a tiled deck, a rail along its front, a lectern, and flagpoles on the walk above.
function dais(){
  const [a,b]=podium,w=b-a,c=(a+b)/2,deep=3*depth
  box(c,-1,S0+deep/2,w,1+rise*3,deep,0xc9c2b4)
  box(c,rise*3,S0+deep/2+.05,w-.3,.05,deep-.2,0x8a5a45)
  box(c,rise*3-.25,S0+.03,w+.06,.25,.1,0xd8d2c5)
  for(let u=a+.2;u<=b-.19;u+=1.27)cyl(u,rise*3,S0+.2,.03,1,0x50595b,6)
  tube([a+.2,rise*3+1,S0+.2],[b-.2,rise*3+1,S0+.2],.028,0x50595b,6)
  tube([a+.2,rise*3+.5,S0+.2],[b-.2,rise*3+.5,S0+.2],.018,0x50595b,6)
  box(mid,rise*3,S0+.9,1,1.15,.55,0x6b4a39)
  box(mid,rise*3+1.15,S0+.85,1.1,.06,.7,0x7b5644)
  for(const k of [-3,0,3]){
    cyl(mid+k,H,S0+D+1.6,.06,k?9:10.5,0xd9dad6,8,.04)
    box(mid+k+.75,H+(k?7.6:9.1),S0+D+1.6,1.4,.95,.02,k?0xf3f1ea:0xe9e3d3)
  }
}

// A steel mesh fence painted green along a line, rails at its top, middle and foot.
function fence([a,b],[c,d],h,gap=3){
  const L=hypot(c-a,d-b),n=Math.ceil(L/gap),dx=(c-a)/L,dz=(d-b)/L
  for(let i=0;i<=n;i++)cyl(a+dx*L*i/n,0,b+dz*L*i/n,.06,h,0x24573a,8)
  for(const y of [.12,h/2,h-.05])tube([a,y,b],[c,y,d],.04,0x24573a,6)
  for(let y=.55;y<h-.2;y+=.55)tube([a,y,b],[c,y,d],.012,green,3)
  for(let s=.5;s<L;s+=.55)tube([a+dx*s,.12,b+dz*s],[a+dx*s,h-.05,b+dz*s],.012,green,3)
}

// Lettering on the turf, in a plain block face.
const glyphs={
  D:['11110','10001','10001','10001','10001','10001','11110'],O:['01110','10001','10001','10001','10001','10001','01110'],
  N:['10001','11001','10101','10011','10001','10001','10001'],G:['01111','10000','10000','10111','10001','10001','01111'],
  U:['10001','10001','10001','10001','10001','10001','01110'],K:['10001','10010','10100','11000','10100','10010','10001'],
  I:['01110','00100','00100','00100','00100','00100','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],
  E:['11111','10000','10000','11110','10000','10000','11111'],R:['11110','10001','10001','11110','10100','10010','10001'],
  S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],
  Y:['10001','10001','01010','00100','00100','00100','00100'],
}
function letters(text,cu0,cv0,s,px=.16){
  const cols=text.length*6-1
  ;[...text].forEach((ch,i)=>{
    const g=glyphs[ch];if(!g)return
    g.forEach((row,r)=>{
      for(let c=0;c<5;){
        if(row[c]!=='1'){c++;continue}
        let e=c;while(e<5&&row[e]==='1')e++
        const u=cu0+s*((i*6+(c+e)/2)-cols/2)*px,v=cv0+s*(r-3)*px
        box(u,.162,v,(e-c)*px,.022,px*.96,white)
        c=e
      }
    })
  })
}

function pitch(){
  // Platform paving, the red surround, then the turf in mown stripes.
  slab(platform,-13,13,0xbeb6a5,paving)
  slab(platform,0,.08,paving)
  box(0,0,0,E0-W0,.1,S0-N0,0xb77852)
  const t0=mid-44.8,tw=89.6
  for(let i=0;i<16;i++)box(t0+tw/16*(i+.5),.1,0,tw/16,.06,60,i%2?0x699348:0x5d8d46)
  // Markings of an 86 by 56 metre pitch.
  line(mid,0,.12,56);ring(mid,.19,0,9.15,.12,white);box(mid,.162,0,.3,.026,.3,white)
  for(const s of [-1,1]){
    const g=mid+43*s
    line(g,0,.12,56);line(mid,28*s,86,.12)
    for(const [w,d] of [[16.5,40.3],[5.5,18.3]]){
      line(g-s*w,0,.12,d)
      for(const k of [-1,1])line(g-s*w/2,k*d/2,w,.12)
    }
    box(g-s*11,.162,0,.25,.026,.25,white)
    for(let k=0;k<12;k++){
      const t=-.93+k*1.86/12,e=t+1.86/12,m=(t+e)/2
      local(g-s*11-s*9.15*cos(m),0,9.15*sin(m),-s*m,()=>line(0,0,.12,1.42))
    }
    // Goals.
    for(const k of [-1,1]){
      cyl(g,.17,k*3.66,.06,2.44,0xffffff,8)
      box(g+s,2.5,k*3.66,2,.1,.1,0xffffff)
      box(g+2*s,.17,k*3.66,.08,2.4,.08,0xffffff)
    }
    box(g,2.5,0,.12,.12,7.44,0xffffff)
    box(g+2*s,2.5,0,.08,.08,7.32,0xffffff)
    for(let i=0;i<=24;i++)box(g+2*s,.17,-3.6+.3*i,.02,2.36,.02,0xd5d6cc)
    for(let i=0;i<8;i++)box(g+2*s,.2+i*.3,0,.02,.02,7.3,0xd5d6cc)
    for(let i=0;i<7;i++)box(g+s*(.3+i*.28),2.52,0,.02,.02,7.3,0xd5d6cc)
  }
  letters('DONGGUK UNIVERSITY',mid,29.05,1)
  letters('DONGGUK UNIVERSITY',mid,-29.05,-1)
}

// The small hard court at the east end, painted green inside a blue border.
function court(){
  const c=56.5,v0=-2,w=11,d=22
  box(c,.08,v0,w,.04,d,0x3e6f9e)
  box(c,.1,v0,w-1.2,.04,d-1.2,0x4c7f5a)
  for(const k of [-1,1]){
    box(c,.14,v0+k*(d/2-.6),w-1.2,.02,.06,white)
    box(c+k*(w/2-.6),.14,v0,.06,.02,d-1.2,white)
    local(c,0,v0+k*(d/2+.35),k>0?0:PI,()=>{
      cyl(0,.08,0,.07,3.3,0x3b4142,8)
      box(0,3.1,-.45,.06,.06,.9,0x3b4142)
      box(0,2.85,-.9,1.8,1.05,.05,0xeceee6)
      ring(0,3.05,-1.15,.23,.035,0xe1572e,16)
    })
  }
  box(c,.14,v0,w-1.2,.02,.06,white)
}

// Two bench shelters on the north side of the halfway line.
function dugouts(){
  for(const k of [-1,1])local(mid+k*11,0,-37.7,0,()=>{
    box(0,.08,-.75,6.4,2.3,.12,0x2f4b3c)
    for(const s of [-1,1])box(s*3.15,.08,0,.1,2.2,1.6,0x9fc0cf)
    box(0,2.3,-.05,6.6,.08,1.9,0x9fc0cf)
    for(let u=-2.7;u<=2.8;u+=.55){
      box(u,.08,-.38,.08,.3,.22,0x6d6c68)
      box(u,.38,-.36,.44,.08,.42,0x2f5a8a)
      box(u,.44,-.56,.44,.44,.06,0x29507c)
    }
  })
}

// Four floodlight masts, two on the north strip and two on the walk above the stands.
function floodlights(){
  for(const s of [-1,1]){
    for(const [v,y0,face] of [[-38.6,0,1],[S0+D+1.4,H,-1]]){
      const u=mid+44*s,h=18-y0
      cyl(u,y0,v,.3,h,0x999894,8,.14)
      box(u,y0+h-1,v,4,2,.55,0x414746)
      box(u,y0+h-.8,v+face*.35,3.6,1.6,.2,0xfff7ce,'lamp')
      glow(u,y0+h,v+face*.6,9,0xfff1cf)
    }
  }
}

export function stadium(exclude){
  const [cx,cz,a]=fieldPose
  const w=(u,v)=>[cx+u*cos(a)-v*sin(a),cz+u*sin(a)+v*cos(a)]
  exclude([w(-64,-41.5),w(eastEdge(-41.5),-41.5),w(bend[0]-3.6,bend[1]),w(eastEdge(S0+D+walk+1),S0+D+walk+1),w(-64,S0+D+walk+1)],1.5,true)
  local(cx,Y,cz,a,()=>{
    pitch()
    court()
    dugouts()
    stands()
    dais()
    floodlights()
    const e=v=>eastEdge(v)-.3
    fence([W0,-40.2],[e(-40.2),-40.2],6.5)
    fence([e(-40.2),-40.2],[e(bend[1]),bend[1]],10,3.2)
    fence([e(bend[1]),bend[1]],[e(S0+.4),S0+.4],10,3.2)
    fence([E0+.4,S0+.4],[e(S0+.4),S0+.4],3)
  })
}
