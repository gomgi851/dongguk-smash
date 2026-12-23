import {elephants,shrine} from './monuments.js'
import {group,local,box,quad,P,tri,slab,cyl,tube,ring,orb,tone,rand,pick,cos,sin,hypot,abs,PI,tau,glow} from './mesh.js'
import {tree} from './forest.js'
import {lamp} from './land.js'
const trim=0xefd8b2,rock=0xb59f84,wood=0x884825,metal=0x393834
function bench(x,z,a){
  local(x,15.22,z,a,()=>{
    for(let i=0;i<5;i++)box(0,.48,.14*i- .28,2.64,.09,.11,wood)
    for(let i=0;i<3;i++)box(0,.69+.15*i,.28,2.64,.12,.085,wood)
    for(const j of [-1,1]){
      box(j,0,0,.12,.5,.58,metal);box(j,.42,.3,.12,.72,.1,metal)
    }
  })
}
// Layered, trained pines and small stone pagodas flanking the court.
function pine(x,z,size){
  local(x,15.25,z,0,()=>{
    const bark=0x503e31
    const at=t=>[.21*sin(t*7)*size,t*size,.15*cos(t*5)*size]
    for(let j=0;j<7;j++)tube(at(j/8),at((j+1)/8),size*(.041-j*.004),bark,7,size*(.037-j*.004))
    for(let i=0;i<11;i++){
      const t=i/11,a=2.4*i,r=(.34-.29*t)*size
      const x=r*cos(a),z=r*sin(a),h=(.35+.58*t)*size
      const tip=[x,h,z],joint=[.8*x,h-.11*size,.8*z]
      tube(at(h/size-.17),joint,.017*size,bark,6,.01*size)
      tube(joint,tip,.013*size,bark,6,.007*size)
      for(let k=0;k<4;k++){
        const b=a+1.57*k
        orb(x+.095*size*cos(b),h+.02*size*sin(b),z+.09*size*sin(b),.17*size,.089*size,.15*size,
          tone(0x3c5f2c,.9+.22*sin(b+i)),8)
      }
    }
  })
}
function pagoda(x,z){
  local(x,15.25,z,0,()=>{
    box(0,0,0,1.4,.21,1.4,rock)
    box(0,.21,0,1.05,.4,1.05,0xcabda7)
    for(let j=0;j<5;j++){
      const w=1.43-j*.147,y=.61+.43*j
      box(0,y,0,w*.45,.27,w*.45,0x938875)
      box(0,y+.27,0,w,.077,w,0xb4a994)
      for(let k=0;k<4;k++)local(0,0,0,k*PI/2,()=>{
        const a=w*.5,b=w*.23
        quad(P(-a,y+.347,-a),P(a,y+.347,-a),P(b,y+.43,-b),P(-b,y+.43,-b),0xd5c8b1)
      })
    }
    cyl(0,2.76,0,.178,.43,rock,8,.033)
    orb(0,3.01,0,.105,.1,.105,0x927950,8)
  })
}
function lanternArc(x,z,a,b,num,sag,height){
  const at=t=>[x+(a-x)*t,height-sag*4*t*(1-t),z+(b-z)*t]
  for(let k=0;k<14;k++)tube(at(k/14),at((k+1)/14),.023,metal,4)
  for(let i=0;i<num;i++){
    const [u,h,v]=at((i+.5)/num),c=pick([0xf14b28,0xf8bb40,0xe45c50,0xf89626,0xf8744c,0xee6743,0xffc54a])
    cyl(u,h-.14,v,.039,.14,metal,5)
    orb(u,h-.48,v,.375,.38,.375,c,8,'lantern')
    cyl(u,h-.88,v,.135,.09,0xc08d48,8)
    box(u,h-1.12,v,.11,.24,.04,trim)
    glow(u,h-.5,v,2.66,0xff8835)
    if(i%2)glow(u,15.52,v,5.3,0xff973b,1)
  }
}
function lanterns(){
  group('팔정도 연등')
  // Open skylines above both monuments. Suspend lanterns on the eight paths.
  for(let i=0;i<8;i++){
    const a=i*PI/4,L=i%2?42:31
    const point=(r,d=0)=>[13+cos(a)*r-sin(a)*d,-8+sin(a)*r+cos(a)*d]
    if(i===2||i===6){
      const len=i===2?32:34
      for(const s of [-1,1]){
        const lead=point(8.6),side=point(18,9.6*s),end=point(len,5*s)
        for(const [u,v] of [side,end])lamp(u,v,6.92)
        lanternArc(...lead,...side,10,.85,22.48)
        lanternArc(...side,...end,11,1.04,22.28)
      }
    }else{
      const end=point(L)
      lamp(...end,7.4)
      lanternArc(...point(8.6),...end,i%2?23:16,1.9,22.72)
    }
  }
  for(let j=0;j<24;j++){
    const t=j*PI/12
    const p=(r,a)=>[13+r*cos(a),22.72,-8+r*sin(a)]
    const [x,y,z]=p(8.6,t)
    tube([x,y,z],p(8.6,t+PI/12),.05,metal,5)
    tube(p(1.4,t),p(1.4,t+PI/12),.05,metal,5)
    lanternArc(13+1.4*cos(t),-8+1.4*sin(t),x,z,7,.49,22.72)
    // Keep all eight walks clear. Support the lantern hoop over the lawn sectors.
    if(j%3===1){
      const [u,,v]=p(8.6,t+PI/24)
      cyl(u,15.24,v,.061,7.5,metal,6)
      tube([u,21.97,v],[x,22.72,z],.034,metal,5)
    }
  }
}
export function plaza(){
  group('팔정도')
  box(14,15,-9,80,.12,80,0xc3b39b,'ground')
  box(14.8,15.115,-9,65.6,.13,65,0x8d9e49,'ground')
  box(13,15,39,89,.22,13.7,0xc7b59e,'ground')
  for(let s of [-1,1])box(13+s*45,15,-8,5,.12,83,0xbdb39c,'ground')
  local(13,15.25,-8,0,()=>{
    for(let j=0;j<4;j++){
      const a=j*PI/4
      local(0,j*.016,0,a,()=>{
        const L=j%2?92:66,w=j%2?4.45:j===2?7:5.5
        box(0,0,0,L,.037,w,0xddd0b8,'ground')
        for(let s of [-1,1]){
          box(0,.039,s*w*.46,L,.012,.21,0xa69a82,'ground')
          box(0,.039,s*w*.395,L,.012,.07,0xfbebce,'ground')
        }
        for(let i=10;i<L/2;i+=1.32)for(const s of [-1,1])box(s*i,.039,0,.022,.007,w-.6,rock,'ground')
      })
    }
    cyl(0,.11,0,10.4,.028,0xcac6b9,64)
    for(const r of [1.17,8.9,10.1])ring(0,.145,0,r,.16,0xab9d85)
    cyl(0,.142,0,.92,.012,0x9c9380,32)
    for(let i=0;i<8;i++)local(0,.16,0,PI*i/4,()=>{
      tri(P(0,0,0),P(.18,0,.49),P(0,0,.91),0xb6a176)
      tri(P(0,0,0),P(-.18,0,.49),P(0,0,.91),0xd8c8a4)
    })
    for(let i=0;i<2;i++){
      const z=i===0?-18:18
      cyl(0,.063,z,11.16,.032,0xd5c8b3,80)
      for(const r of [8,10.72])ring(0,.102,z,r,.18,0xad9c84,80)
    }
  })
  elephants()
  shrine()
  group('팔정도 조경')
  for(let i=0;i<8;i++){
    const a=PI/8+i*PI/4
    tree(13+14.8*cos(a),-8+14.8*sin(a),2.1,'bush',15.26)
    lamp(13+11.5*cos(a),-8+11.5*sin(a),3.1)
  }
  for(const s of [-1,1]){
    for(const k of [-1,1]){
      for(const [a,b,h,t] of [[25,11,12.6,'gold'],[15,24,9.8,'red'],[27,17,7,'red'],[19,28,6,'green']]){
        tree(13+s*a,-8+k*b,h,t,15.23,.78)
      }
      for(let i=0;i<14;i++)tree(13+s*rand(12,29),-8+k*rand(5,9),rand(.85,1.8),'bush',15.25)
      bench(13+s*18,-8+k*3.8,k===1?0:PI)
      bench(13+s*12.6,-8+k*18,-s*PI/2)
      lamp(13+s*29,-8+k*28)
    }
    for(let i=0;i<8;i++){
      const x=13+s*(8.5+i*4.46)
      if(i%3===1)tree(x,41.83,rand(4,6.5),'pine',15.2)
      for(let j=0;j<4;j++)tree(x+j*.95*s,42.2,rand(1,1.7),'bush',15.21)
      if(i%2===0)bench(x,40.38,0)
    }
    for(let j=0;j<6;j++){
      const x=s===1?59:-27,z=-39+12*j
      // Leave the two doors and the marked parking strip on the main hall side clear.
      const tx=s<0&&j<3?-30.25:x
      tree(tx,s<0&&j===3?-6.2:z,rand(8.1,12.6),j%2?'gold':'red',15.25,.79)
      tree(13+s*rand(42,43),48+j*6.7,rand(8.2,12.7),'gold',15.25,.76)
    }
    for(let i=0;i<3;i++)tree(13+s*(17+i*10),36.5,rand(6,8.4),i%2?'red':'gold',15.23,.72)
    for(let i=0;i<10;i++)box(13+s*11,.31+15,25.6+i*.64,4,.025,.37,0xede5cf)
  }
  for(let i=0;i<3500;i++){
    const x=rand(-18,46),z=rand(-40,23),a=rand(.045,.2)
    if(hypot(x-13,z+8)<10.4||hypot(x-13,z-10)<11||hypot(x-13,z+26)<11)continue
    const y=15.38
    tri(P(x,y,z),P(x+a,y+.023,z+a),P(x-a*.7,y,z+a*1.5),pick([0xf4b335,0xc9651a,0xb9491a,0xf3c457]),'ground')
  }
  for(let i=0;i<17;i++){
    box(13,15.225,32.5+.74*i,87,.008,.019,0xa99b83,'ground')
  }
  for(let i=0;i<60;i++)box(-30+1.45*i,15.225,38.7,.02,.01,12.4,0xa99b83,'ground')
  for(const x of [-33,-29,61])for(const z of [-37,-24,-10,3,16]){
    const h=rand(1.4,2.5)
    tree(x<0?-30.4:x,x<0&&z===3?6:z,h,'bush')
  }
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const x=13+s*(4+j*1.5)
      tree(x,21.86,1.35,'bush',15.25,1.6)
      for(let i=0;i<9;i++)orb(x+rand(-.7,.7),16.4,21.86+rand(-.4,.4),.19,.16,.18,pick([0xc93424,0xe84029,0xe9aa43]),6)
    }
  }
  for(const s of [-1,1]){
    pine(13+s*12,15,5.3)
    pine(13+s*10.9,-32,3.5)
    pine(13+s*9.4,46,5.2)
    pagoda(13+s*10.5,7.5)
  }
  lanterns()
}
