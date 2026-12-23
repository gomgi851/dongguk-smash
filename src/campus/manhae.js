import {group,local,box,quad,P,tri,slab,cyl,tube,ring,tone,rand,pick,cos,sin,abs,PI,glow} from './mesh.js'

export const courtPose=[-96,-123,.61]
const wall=0xeee9dc,rim=0xc9beb0,steel=0x555f60
function stage(){
  box(0,-.6,16,21,1.56,8.3,0x544b42)
  box(0,.96,16,21.2,.14,8.4,0x958675)
  box(0,1.1,19.6,21,5.45,.56,wall)
  for(let i=-9;i<=9;i++)box(i,1.1,19.26,.98,5.29,.13,0xbbbeb3)
  for(const s of [-1,1]){
    box(10*s,1.08,17.94,.55,5.49,3.81,wall)
    // Round posts and the recessed wings leave the front corners open.
    cyl(8.1*s,1.1,12.33,.25,5.38,wall,16)
    cyl(8.1*s,1.1,12.33,.29,.17,steel,16)
    for(let j=0;j<5;j++)box(11.68*s,3.32+j*.15,14.73,2,.075,.18,steel)
    box(11.68*s,.05,17.4,3.24,4.65,5.25,wall)
    box(11.68*s,4.7,17.4,3.43,.25,5.48,0x889798)
    box(11.68*s,.18,14.75,1.5,2.52,.12,0x696d6c)
    for(let j=0;j<6;j++){
      box(s*6.55,0,9.95+j*.35,2,.18*(j+1),.36,rim)
      box(s*6.55,.18*(j+1),9.8+j*.35,2,.015,.055,steel)
    }
    for(const y of [1.95,3.08])tube([8.5*s,y,17.52],[8.5*s,y,17.43],.36,steel,12)
    for(let k=0;k<4;k++)box(s*9.46,1.1,15.9+.8*k,.15,5.22,.13,0xd5d3c9)
    box(8.5*s,1.1,18,1.1,2.8,1,0x2d3434)
  }
  for(let k=0;k<6;k++)box(0,1.11+.9*k,19.17,18.85,.021,.045,0x888d86)
  for(let k=-9;k<=9;k++)box(k,1.11,19.17,.02,5.22,.045,0x888d86)
  for(let k=-5;k<=5;k++)box(1.87*k,6.18,15.5,.14,.23,8.78,0xc4c4b9)
  box(0,6.36,15.52,22.27,.68,9.3,0xddded3)
  box(0,7.04,15.55,22.4,.17,9.44,0x81989a)
  box(0,6.71,10.83,22.32,.28,.16,0x709e95)
  box(0,.86,11.79,21.19,.115,.15,0x302f32)
  for(let j=0;j<11;j++)box(0,7.21,11.1+.86*j,22.3,.05,.07,0xa7b6b3)
  for(let j=-4;j<=4;j++){
    cyl(j*2,6.18,11.5,.21,.17,0xffd598,8,.16,'lamp')
    glow(j*2,6.1,11.5,2,0xffab55)
  }
  for(let i=-3;i<=3;i++)box(i*2,1.11,15.3,.027,.01,6.4,0x74644d)
}
function hoop(x,z,s){
  local(x,0,z,s<0?0:PI,()=>{
    box(0,0,0,1.87,.41,1.7,wall)
    box(.53,.41,0,.38,1.58,1.23,0x27569b)
    for(const s of [-1,1])tube([-.75,.41,s*.63],[.56,1.98,s*.58],.05,wall)
    box(1.44,3.77,0,.16,.14,1.91,wall)
    cyl(0,.41,0,.38,1.59,0x326093,8,.22)
    for(const k of [-1,1]){
      tube([-.57,.42,k*.51],[1.44,3.23,k*.27],.065,wall,7)
      tube([.63,.39,k*.51],[.05,3.79,k*.3],.065,wall,7)
      tube([.05,3.79,k*.3],[1.44,3.8,k*.27],.065,wall,7)
    }
    box(1.44,2.96,0,.11,1.08,1.88,0xecede4)
    box(1.51,3.1,0,.05,.47,.68,0xe55935)
    box(1.55,3.16,0,.05,.36,.56,wall)
    ring(1.83,3.12,0,.23,.038,0xec4817,20)
    for(let j=0;j<12;j++){
      const a=j*PI/6
      tube([1.83+.24*cos(a),3.12,.24*sin(a)],[1.83+.15*cos(a+.25),2.73,.15*sin(a+.25)],.009,wall,4)
    }
  })
}
export function manhae(exclude){
  const [cx,cz,a]=courtPose
  local(cx,2.08,cz,a,()=>{
    const shape=[]
    // The rear stands follow a shallow arc opposite the permanent stage.
    const xy=(t,r)=>[r*sin(t),40-r*cos(t)]
    for(let j=-35;j<=35;j++)shape.push(xy(j*.0205,55))
    shape.push([37,10],[34,14],[17,16],[10,15],[-16,15],[-34,12],[-37,6])
    const points=[[-42,-25],[42,-25],[42,23],[-42,23]].map(([x,z])=>{
      const [u,,v]=P(x,0,z);return [u,v]
    })
    exclude(points,2,true)
    slab(shape,-1,1,0xb68c69,0xd6a677,'ground')
    for(let j=0;j<2900;j++){
      const x=rand(-33,33),z=rand(-14,12),s=rand(.04,.32)
      if(x*x+(z-40)**2>54*54)continue
      tri(P(x,.012,z),P(x+s*1.5,.012,z+s),P(x-s,.012,z+s*.6),pick([0xc99463,0xe5bd91,0xbf9367]),'ground')
    }
    // Fine, faded court markings on the sandy surface.
    const chalk=0xe9caa1
    const arc=(x,r,start,end)=>{
      for(let i=0;i<48;i++){
        const pt=(k,w)=>{
          const a=start+k*(end-start)/48
          return P(x+cos(a)*(r+w),.022,-.6+sin(a)*(r+w))
        }
        quad(pt(i,0),pt(i+1,0),pt(i+1,.065),pt(i,.065),chalk)
      }
    }
    box(0,.015,-.6,.07,.013,14.9,chalk)
    arc(0,1.8,0,2*PI)
    for(const s of [-1,1]){
      arc(s*8.25,1.78,0,2*PI)
      arc(s*12.26,6.65,s>0?PI/2:-PI/2,s>0?1.5*PI:PI/2)
      box(s*8.25,.015,-.6,.07,.013,4.8,chalk)
      for(const k of [-1,1])box(s*11.12,.015,-.6+k*2.4,5.75,.013,.07,chalk)
    }
    for(const s of [-1,1]){
      box(14*s,.015,-.6,.067,.013,14.9,0xe9caa1)
      box(0,.015,-.6+7.45*s,28,.013,.07,0xe9caa1)
      hoop(15.7*s,-.6,s)
      hoop(32*s,3.1,s)
    }
    stage()
    group('만해광장 돌계단')
    for(let j=0;j<10;j++){
      const r=54.8+.845*j,top=.39*(j+1)
      for(let k=-35;k<35;k++){
        const t=k*.0205,u=(k+1)*.0205
        const pt=(a,q,y)=>{const [x,z]=xy(a,q);return P(x,y,z)}
        const stone=tone(0xa99e8a,rand(.83,1.16))
        const access=(abs(k+.5)<1.01||abs(abs(k+.5)-23)<1.01)
        for(let l=0;l<(access?2:1);l++){
          const y=top-(access&&l===0?.195:0),q=r+(access?l*.4225:0),b=q+(access?.423:.846)
          quad(pt(t,q,y),pt(u,q,y),pt(u,b,y),pt(t,b,y),stone)
          quad(pt(t,q,y),pt(u,q,y),pt(u,q,-.38),pt(t,q,-.38),tone(stone,.73))
          // A small overhang makes the edge readable at grazing angles.
          const lip=q-.055
          quad(pt(t,lip,y),pt(u,lip,y),pt(u,q,y),pt(t,q,y),tone(stone,1.1))
          quad(pt(t,lip,y),pt(u,lip,y),pt(u,lip,y-.068),pt(t,lip,y-.068),tone(stone,.96))
          if(access)for(const f of [t,u])quad(pt(f,q,y),pt(f,b,y),pt(f,b,y-.205),pt(f,q,y-.205),stone)
          if(j===9)quad(pt(t,b,y),pt(u,b,y),pt(u,b,-.6),pt(t,b,-.6),stone)
          if(abs(k+.5)===34.5){
            const f=k<0?t:u
            quad(pt(f,b,y),pt(f,q,y),pt(f,q,-.55),pt(f,b,-.55),stone)
          }
        }
      }
    }
    // Two rails follow the curve along the back edge of the stone terraces.
    for(let j=-35;j<35;j++){
      const [x,z]=xy(j*.0205,62.94),[u,v]=xy((j+1)*.0205,62.94)
      if(j%2)cyl(x,3.89,z,.052,1.06,steel,7)
      for(const y of [4.41,4.94])tube([x,y,z],[u,y,v],.04,steel)
      if(j===34)cyl(u,3.89,v,.052,1.06,steel,7)
    }
    for(const s of [-1,1]){
      for(let i=0;i<=11;i++){
        const x=s*(13+2.14*i),z=15.4-(i/11)**3*4
        cyl(x,-.26,z,.066,4.07,steel,6)
        if(i<11)for(let j=1;j<8;j++){
          const t=(i+j/8)/11
          cyl(s*(13+23.54*t),0,15.4-t**3*4,.013,3.8,steel,4)
        }
        if(i<11)for(let j=0;j<8;j++)tube([x,.4+j*.46,z],[x+s*2.14,.4+j*.46,15.4-((i+1)/11)**3*4],.015,steel,4)
      }
      const x=26*s
      cyl(x,0,12,.16,11.2,steel,9,.1)
      for(let j=-2;j<=2;j++)for(let k=0;k<2;k++){
        box(x+.54*j,10.7+k*.52,12,.5,.49,.36,steel)
        box(x+.54*j,10.74+k*.52,11.8,.44,.4,.08,0xffedc0,'lamp')
      }
      glow(x,11,11.65,6,0xffd475)
    }
  })
}
