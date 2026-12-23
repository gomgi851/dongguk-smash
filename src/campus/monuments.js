import {group,local,box,quad,P,tri,slab,cyl,tube,ring,orb,tone,rand,pick,cos,sin,hypot,abs,PI,tau,glow} from './mesh.js'
import {tree} from './forest.js'
const stone=0xdcd7c9,bronze=0x524e40,jade=0x316259
function sweep(points,c,n=9){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    tube(a.slice(0,3),b.slice(0,3),a[3],c,n,b[3])
    if(i<points.length-1)orb(b[0],b[1],b[2],b[3],b[3],b[3],c,n)
  }
}
// Local forward is +Z, toward Myeongjin Hall.
function elephant(x,z,h,angle,baby=false){
  local(x,0,z,angle,()=>{
    const c=baby?0x767668:0x6b6d5e
    const ell=(x,y,z,w,d,l,k=c)=>orb(x*h,y*h,z*h,w*h,d*h,l*h,k,16)
    const bend=(p,k=c)=>sweep(p.map(q=>q.map(a=>a*h)),k,12)
    ell(0,1.76,-.23,.88,1.04,1.56)
    ell(0,1.77,-1,.78,.92,.81)
    ell(0,1.99,.6,.84,.95,.8)
    ell(0,2.18,1.35,.72,.82,.71)
    for(const s of [-1,1]){
      ell(s*.23,2.66,1.38,.37,.34,.49)
      // Flared ears with a rolled upper edge, a concave centre and a folded tip.
      const edge=[[.48,2.68,1.47],[.67,2.89,1.34],[1,2.94,1.1],[1.25,2.73,.91],
        [1.31,2.48,.83],[1.29,2.21,.91],[1.15,1.94,.91],[1.06,1.69,.99],
        [.92,1.55,1.15],[.76,1.65,1.34],[.61,1.98,1.45],[.5,2.42,1.55]]
      const point=(i,t,back=0)=>{
        const [x,y,z]=edge[i%edge.length]
        return [s*(.91+(x-.91)*t)*h,(2.32+(y-2.32)*t)*h,(.94+(z-.94)*t+.14*t*t-back)*h]
      }
      for(let i=0;i<edge.length;i++){
        const a=point(i,1),b=point(i+1,1),d=point(i,1,.093),e=point(i+1,1,.093)
        tri(P(...point(i,0)),P(...a),P(...b),tone(c,.81))
        tri(P(...point(i,0,.12)),P(...d),P(...e),c)
        quad(P(...a),P(...b),P(...e),P(...d),c)
        tube(a,b,h*(i<4?.064:.034),tone(c,1.13),8)
      }
      ell(s*.49,2.32,1.79,.083,.069,.057,0x202522)
      ell(s*.45,2.42,1.78,.176,.059,.11)
      for(const k of [-1,1]){
        const z0=k>0?.68:-1.06,off=.175*s*k
        const legX=s*.47
        bend([[legX,1.65,z0,.414],[legX,.89,z0+off*.5-k*.1,.32],[legX,.19,z0+off,.265]])
        ell(legX,.149,z0+off+.04,.3,.16,.35)
        for(let n=-1;n<=1;n++)ell(legX+.13*n,.096,z0+off+.347-.03*abs(n),.061,.075,.055,0x938e7c)
      }
      if(!baby)bend([[s*.35,1.92,1.78,.123],[s*.43,1.66,2.09,.105],[s*.52,1.49,2.53,.081],[s*.57,1.47,2.88,.042],[s*.56,1.55,3.18,.009]],0xc2a778)
    }
    const points=[]
    for(let i=0;i<=22;i++){
      const t=i/22
      points.push([.26*sin(t*PI),2.48-2.85*t+.72*t*t+.44*t**6,1.76+.56*t+.5*t**5,.335-.229*Math.sqrt(t)])
    }
    bend(points)
    for(let i=2;i<19;i+=2){
      const [x,y,z,r]=points[i]
      ell(x,y,z,r*1.035,.042,r*1.05,tone(c,.76))
    }
    bend([[0,2.17,-1.55,.1],[.05,1.44,-1.89,.062],[-.16,.88,-1.97,.04],[-.27,.6,-1.93,.067]],tone(c,.81))
  })
}
export function elephants(){
  group('보현보살 코끼리상')
  local(13,15.38,-26,0,()=>{
    cyl(0,0,0,7.65,.19,0xb3a998,80)
    cyl(0,.19,0,7.27,.026,0x4d8b87,80)
    ring(0,.228,0,7.27,.45,stone,80)
    const islands=[]
    for(let i=0;i<72;i++){
      const a=i*PI/36,r=4.76+.34*cos(3*a)+.19*sin(5*a)
      islands.push([r*cos(a),r*sin(a)])
      const x=5.06*cos(a),z=5.06*sin(a)
      if(i%4===0)orb(x,.22,z,.52,rand(.24,.64),.46,pick([0x81776d,0x756959,0xb0a490]),7)
      if(i%3===1)orb(6.49*cos(a),.22,6.49*sin(a),.22,.015,.174,0x8ab75a,7)
      if(i%6===2){
        const q=6.01
        ring(q*cos(a),.226,q*sin(a),.41,.024,0xbcd6c0,32,undefined,.68)
      }
    }
    slab(islands,.21,.22,0x686c42,0x819348)
    local(0,.433,0,0,()=>{
      elephant(-1.6,.24,1.06,.105)
      elephant(1.39,.76,.86,-.09)
      elephant(1.36,-2.61,.6,.24,true)
    })
    for(const s of [-1,1])for(let j=-2;j<=2;j++){
      const t=j*.23
      const x=s*7.81*cos(t),z=7.81*sin(t)
      cyl(x,.02,z,.29,.53,0xab7b50,12,.45)
      orb(x,.63,z,.48,.31,.47,0x5e793e,9)
      for(let k=0;k<5;k++)orb(x+.29*cos(k*1.26),.91,z+.29*sin(k*1.26),.106,.094,.1,0xed8967,7)
    }
  })
}
function standingBuddha(){
  const dark=0x333933,light=0x7b7051
  cyl(0,0,0,1.08,.85,0x969188,16,.97)
  cyl(0,.85,0,1.04,.13,stone,20)
  cyl(0,.98,0,.84,.19,bronze,24,.73)
  for(let i=0;i<20;i++){
    const a=i*PI/10
    orb(.76*cos(a),1.11,.76*sin(a),.123,.133,.118,light,8)
  }
  for(const s of [-1,1])orb(.21*s,1.25,-.12,.2,.11,.39,bronze,12)
  // Fluted bronze robe with a folded sash and raised right hand.
  const profile=[[1.32,.57,.4],[1.53,.62,.43],[2.42,.55,.4],[3.18,.53,.38],[3.83,.66,.42],[4.08,.7,.36],[4.27,.32,.28]]
  const p=(i,t)=>{
    const [y,w,d]=profile[i],f=1+.045*sin(t*14+i*.36)
    return P(w*cos(t)*f,y,d*sin(t)*f)
  }
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<80;i++){
    const a=i*PI/40,b=a+PI/40
    quad(p(j,a),p(j,b),p(j+1,b),p(j+1,a),dark)
  }
  for(let i=0;i<6;i++){
    let path=[]
    for(let j=0;j<=14;j++){
      const u=j/14
      path.push([-.51+u*1.06,3.95-i*.29-.38*sin(u*PI)+.16*u,-.21-.211*sin(u*PI),.036])
    }
    sweep(path,bronze,6)
  }
  sweep([[-.54,3.96,0,.208],[-.66,3.23,-.04,.213],[-.66,3.85,-.65,.119]],dark)
  sweep([[.54,3.94,.03,.193],[.68,3.17,.026,.215],[.57,2.49,-.24,.119]],dark)
  orb(-.66,4,-.65,.15,.209,.082,bronze,12)
  for(let j=0;j<4;j++)cyl(-.75+j*.06,4.07,-.65,.034,.227-abs(1-j)*.027,bronze,7,.029)
  orb(.57,2.34,-.27,.11,.206,.093,bronze)
  cyl(0,4.18,0,.19,.33,bronze,14)
  orb(0,4.72,-.04,.35,.44,.342,bronze,22)
  orb(0,4.94,.02,.377,.32,.37,dark,18)
  for(let j=0;j<5;j++)for(let i=0;i<16;i++){
    const a=i*PI/8+.18*j,r=.34-.011*j*j
    orb(r*cos(a),4.94+j*.064,r*sin(a),.048,.052,.048,dark,7)
  }
  orb(0,5.25,0,.152,.15,.15,dark,14)
  for(const s of [-1,1]){
    orb(s*.339,4.64,-.01,.065,.185,.086,bronze,12)
    orb(s*.137,4.74,-.354,.082,.019,.019,0x23241e,10)
    orb(s*.131,4.82,-.354,.119,.022,.027,dark,10)
  }
  orb(0,4.675,-.37,.055,.085,.054,bronze,10)
  orb(0,4.54,-.329,.087,.015,.018,dark,10)
}
export function shrine(){
  group('부처님 성상')
  local(13,15.4,10,0,()=>{
    cyl(0,0,0,7.55,.22,0xb2aca3,80)
    cyl(0,.22,0,7.28,.13,0x65743c,80)
    for(let j=0;j<5;j++)cyl(0,.35+j*.165,0,3.52-j*.23,.168,stone,32)
    for(let j=0;j<5;j++)box(0,.06+j*.217,-5.59+j*.59,2.88,.234,3.62,stone)
    local(0,1.176,0,0,standingBuddha)
    // Four radial portals form a cross with a circular opening overhead.
    for(let j=0;j<4;j++)local(0,0,0,PI/4+PI/2*j,()=>{
      for(const s of [-1,1]){
        box(s*1.08,.46,-2.77,.44,9.24,.48,stone)
        box(s*1.08,.37,-2.77,.55,1.03,.64,0xc0bbb2)
        for(let i=1;i<8;i++)box(s*1.08,1.15+i*1.06,-2.77,.448,.019,.49,0x9f9f94)
      }
      box(0,8.96,-2.77,2.64,.79,.48,stone)
      box(0,1.05,-2.77,2.37,.32,.48,stone)
      for(let k=0;k<2;k++){
        const path=[]
        for(let i=0;i<=23;i++){
          const t=i/23
          path.push([(k?1:-1)*(.39+.39*sin(t*PI*4)),1.26+6.89*t,-2.74,.051])
        }
        sweep(path,jade,6)
      }
      for(let i=0;i<7;i++){
        const a=i*PI/3
        orb(.39*cos(a),1.88+i*.89,-2.76,.25,.37,.039,i%2?0x337570:0x5e8780,8)
      }
      for(const r of [-1,1]){
        tube([r*1.08,9.29,-2.77],[r*1.08,9.29,-1.28],.226,stone,8)
        for(let j=0;j<10;j++){
          const x=r*(.15+.54*sin(j*.62)),y=1.48+j*.72
          tube([x,y,-2.27],[r*.78,y+.35,-2.27],.038,jade,6)
          orb(x,y,-2.78,.11,.165,.032,j%2?0x357677:0xbb9151,8)
        }
      }
      box(0,9.69,-2.52,2.65,.08,.98,0xc4c1b6)
    })
    ring(0,9.74,0,.73,1.66,stone,64)
    ring(0,9.17,0,.73,1.66,stone,64)
    for(let i=0;i<48;i++){
      const a=i*PI/24,b=(i+1)*PI/24
      quad(P(2.39*cos(a),9.17,2.39*sin(a)),P(2.39*cos(b),9.17,2.39*sin(b)),P(2.39*cos(b),9.74,2.39*sin(b)),P(2.39*cos(a),9.74,2.39*sin(a)),stone)
      quad(P(.73*cos(a),9.17,.73*sin(a)),P(.73*cos(b),9.17,.73*sin(b)),P(.73*cos(b),9.74,.73*sin(b)),P(.73*cos(a),9.74,.73*sin(a)),stone)
    }
    // Short bronze chain between the two front jambs, above the offering step.
    for(const sign of [-1,1]){
      tube([sign*1.19,2.17,-2.92],[sign*1.19,2.17,-3.05],.14,jade,14)
      box(sign*1.25,1.16,-2.93,.44,1.18,.32,stone)
    }
    const link=t=>[t*1.19,1.66+.51*t*t,-3.05]
    for(let i=-16;i<16;i++){
      const a=link(i/16),b=link((i+1)/16)
      tube(a,b,.026,jade,6)
      orb(...a,.044,.037,.036,i%2?jade:0x5f857c,6)
    }
    cyl(0,1.19,-3.36,.16,.25,0x968778,14,.23)
    for(let j=0;j<11;j++){
      const t=j*2.4
      orb(.2*cos(t),1.47+.045*sin(t*5),-3.36+.2*sin(t),.088,.079,.091,[0xfbefdc,0xd25367,0xf8aa60][j%3],7)
    }
    glow(0,1.24,-1.05,4,0xffc251,1)
    for(let i=0;i<38;i++){
      const a=i*tau/38,x=13+5.88*cos(a),z=10+5.88*sin(a)
      if(abs(x-13)>2.1){
        tree(x,z,rand(1.15,1.82),'bush',15.75,1.58)
        if(i%3===0)glow(5.88*cos(a),1.2,5.88*sin(a),2.7,0xffaf62)
      }
    }
  })
}
