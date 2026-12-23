import {group,local,box,quad,cyl,tube,orb,tone,rand,pick,P,glow,max,min,hypot,clamp,abs,cos,sin,PI} from './mesh.js'
import {grade} from './land.js'
import {paths} from './footprints.js'

// The rest garden behind 명진관: the court its wings hold on the south, toward 과학관. The
// Kakao skyview shows it under a close canopy of trees, paths along the back wall and across
// to 과학관, and a pale pergola in the west half; students sit out there at tables and
// benches between classes. Under the trees the ground is decomposed granite edged in stone.
const area={x0:-15,x1:43,z0:66.6,z1:83.5}
const walks=paths.filter(([,pts])=>pts.some(([x,z])=>x>area.x0-2&&x<area.x1+2&&z>area.z0-2&&z<area.z1+2)).map(([,p])=>p)
function walkDistance(x,z){
  let d=1e9
  for(const pts of walks)for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,e]=pts[i],dx=c-a,dz=e-b,k=dx*dx+dz*dz||1
    const t=clamp(((x-a)*dx+(z-b)*dz)/k)
    d=min(d,hypot(a+dx*t-x,b+dz*t-z))
  }
  return d
}
const pergola={x:2,z:77.4,w:7.2,d:4.4}
const clear=(x,z,r)=>walkDistance(x,z)>r+1.3&&!(abs(x-pergola.x)<pergola.w/2+r+.6&&abs(z-pergola.z)<pergola.d/2+r+.6)
function tree(x,z,s){
  const g=grade(x,z),h=s*rand(4.4,5.6)
  cyl(x,g,z,.16*s,h*.55,0x5a4636,6,.11*s)
  const col=pick([0xd9a52b,0xe0b43a,0xb8472a,0xc9612e,0x7d8f3e,0xa3742c,0xcf8a2b])
  orb(x,g+h*.5,z,2.1*s,1.6*s,2.1*s,tone(col,rand(.9,1.08)),9)
  for(let k=0;k<3;k++){
    const a=rand(0,PI*2),r=rand(.6,1.3)*s
    orb(x+cos(a)*r,g+h*.5+rand(.3,1.3)*s,z+sin(a)*r,1.3*s,1.05*s,1.3*s,tone(col,rand(.85,1.12)),8)
  }
}
function picnic(x,z,a){
  const g=grade(x,z)
  local(x,g,z,a,()=>{
    box(0,.72,0,1.9,.06,.82,0x8a6646)
    for(const s of [-1,1]){
      box(0,.42,s*.78,1.9,.05,.3,0x7e5c3e)
      box(s*.75,0,0,.07,.72,.07,0x4b4f52)
      box(s*.75,0,s*.4,.07,.42,.07,0x4b4f52)
      box(s*.75,0,-s*.4,.07,.42,.07,0x4b4f52)
    }
  })
}
function bench(x,z,a){
  const g=grade(x,z)
  local(x,g,z,a,()=>{
    box(0,.42,0,1.8,.05,.46,0x8a6a4c)
    box(0,.47,.22,1.8,.42,.05,0x8a6a4c)
    for(const s of [-1,1])box(s*.75,0,0,.08,.45,.42,0x40464a)
  })
}
export function restGarden(exclude){
  group('명진관 뒤뜰 쉼터')
  exclude([[area.x0,area.z0],[area.x1,area.z0],[area.x1,area.z1],[area.x0,area.z1]],.5,true)
  // Decomposed granite under the trees, in cells that keep clear of the paved walks.
  const c=1
  for(let x=area.x0;x<area.x1;x+=c)for(let z=area.z0;z<area.z1;z+=c){
    if(walkDistance(x+c/2,z+c/2)<1.6)continue
    const v=(u,w)=>P(u,grade(u,w)+.04,w)
    quad(v(x,z),v(x,z+c),v(x+c,z+c),v(x+c,z),tone(0xd6c9ae,rand(.96,1.04)),'ground')
  }
  // The trees: a loose grid, kept off the walks and the pergola.
  for(let x=area.x0+2.5;x<area.x1-1.5;x+=6.2)for(let z=area.z0+3.4;z<area.z1-1;z+=5.6){
    const tx=x+rand(-1.2,1.2),tz=z+rand(-1,1)
    if(!clear(tx,tz,.6))continue
    tree(tx,tz,rand(.85,1.15))
    // A ring of granite round each trunk, a seat at the right height.
    const g=grade(tx,tz)
    for(let k=0;k<8;k++){const a=k*PI/4;local(tx+cos(a)*1.05,g,tz+sin(a)*1.05,a+PI/2,()=>box(0,0,0,.86,.42,.32,0xbdb4a3))}
  }
  // The pergola: white posts and beams, slats overhead, tables in its shade.
  const {x:px,z:pz,w:pw,d:pd}=pergola,pg=grade(px,pz)
  for(const sx of [-1,0,1])for(const sz of [-1,1])box(px+sx*(pw/2-.2),pg,pz+sz*(pd/2-.2),.22,2.7,.22,0xf2f0ea)
  for(const sz of [-1,1])box(px,pg+2.7,pz+sz*(pd/2-.2),pw+.6,.26,.16,0xf2f0ea)
  for(let u=-pw/2-.2;u<=pw/2+.2;u+=.5)box(px+u,pg+2.96,pz,.08,.14,pd+.5,0xefede6)
  picnic(px-1.8,pz,0)
  picnic(px+1.8,pz,0)
  // Tables and benches out under the trees, and along the walks.
  for(let k=0,n=0;k<60&&n<9;k++){
    const x=rand(area.x0+2,area.x1-2),z=rand(area.z0+2.2,area.z1-1.5)
    if(!clear(x,z,1.2))continue
    picnic(x,z,rand(-.3,.3)+(rand()<.5?0:PI/2));n++
  }
  for(const pts of walks)for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[e,f]=pts[i],L=hypot(e-a,f-b),ang=Math.atan2(f-b,e-a)
    for(let u=3;u<L-2;u+=7){
      const t=u/L,x=a+(e-a)*t,z=b+(f-b)*t,s=rand()<.5?1:-1,ox=-sin(ang)*s*2.2,oz=cos(ang)*s*2.2
      if(x+ox<area.x0||x+ox>area.x1||z+oz<area.z0||z+oz>area.z1)continue
      bench(x+ox,z+oz,ang+(s>0?0:PI))
    }
  }
  // Low bollard lights along the walks.
  for(const pts of walks)for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[e,f]=pts[i],L=hypot(e-a,f-b),ang=Math.atan2(f-b,e-a)
    for(let u=1.5;u<L;u+=9){
      const t=u/L,x=a+(e-a)*t-sin(ang)*1.6,z=b+(f-b)*t+cos(ang)*1.6
      if(x<area.x0||x>area.x1||z<area.z0||z>area.z1)continue
      const g=grade(x,z)
      cyl(x,g,z,.09,.85,0x3e4547,6)
      box(x,g+.7,z,.2,.12,.2,0xfff0cc,'lamp')
      glow(x,g+.75,z,1.6,0xffd59a,1)
    }
  }
}
