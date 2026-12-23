import {Shape,Path,ExtrudeGeometry} from 'three'
import {tri,P,tau} from './mesh.js'

// Custom lettering for the two entrance signs. Coordinates read left to right
// and top to bottom. A nested array specifies a quadratic curve (control, end).
function contour(path,[x,y,...coords]){
  path.moveTo(x,y)
  for(let i=0;i<coords.length;){
    const step=coords[i++]
    if(Array.isArray(step))path.quadraticCurveTo(...step)
    else path.lineTo(step,coords[i++])
  }
  path.closePath()
  return path
}
function outline(points,hole){
  const shape=contour(new Shape(),points)
  if(hole)shape.holes.push(contour(new Path(),hole))
  return shape
}
function oval(x,y,w,h,innerW,innerH){
  const shape=new Shape()
  shape.absellipse(x,y,w,h,0,tau,false)
  if(innerW){
    const hole=new Path()
    hole.absellipse(x,y,innerW,innerH,0,tau,true)
    shape.holes.push(hole)
  }
  return shape
}

// Match the university wordmark's 180-unit body, with heavier vertical stems.
const vowelA=outline([127,5,153,5,153,42,175,42,175,65,153,65,153,105,127,105])
const footN=outline([29,114,55,114,55,159,158,159,158,181,36,181,29,174])
const siot=outline([47,9,74,9,74,28,[74,59,119,78],104,98,[75,86,61,63],[48,87,16,101],1,81,[47,61,47,28]])
const korean={
  남:[outline([12,10,38,10,38,73,[80,74,113,67],116,89,[79,97,19,96],12,89]),vowelA,
    outline([29,113,153,113,153,181,29,181],[55,135,55,159,127,159,127,135])],
  산:[siot,vowelA,footN],
  학:[outline([4,17,44,17,44,0,70,0,70,17,111,17,111,37,4,37]),oval(57,60,44,41,18,21),
    vowelA,outline([18,113,146,113,153,120,153,182,127,182,127,136,18,136])],
  사:[outline([47,14,74,14,74,55,[74,104,121,128],105,149,[75,133,61,99],[47,135,15,153],0,133,[47,106,47,55]]),
    outline([127,5,153,5,153,72,175,72,175,95,153,95,153,183,127,183])],
  신:[siot,outline([128,5,154,5,154,130,128,130]),footN],
  공:[outline([22,9,151,9,158,16,158,45,[158,59,153,74],128,71,[131,56,131,31],22,31]),
    outline([5,83,66,83,66,46,92,46,92,83,173,83,173,105,5,105]),
    oval(89,148,65,38,38,17)],
  관:[outline([9,11,101,11,108,18,108,39,[108,55,104,70],79,68,[82,55,82,33],9,33]),
    outline([0,82,36,82,36,49,61,49,61,81,115,77,116,98,[65,105,0,104]]),
    outline([126,5,152,5,152,48,175,48,175,71,152,71,152,131,126,131]),footN],
  '/':[outline([60,2,84,2,24,184,0,184])]
}

// Proportional sans serif. The bowls of o and g overshoot the baseline slightly.
const latin={
  D:[66,outline([0,0,27,0,[65,0,65,38],[65,76,27,76],0,76],
    [15,13,15,63,26,63,[49,63,49,38],[49,13,26,13]])],
  o:[57,oval(28,48,28,29,13.5,17)],
  n:[53,outline([0,20,14,20,14,27,[20,19,31,19],[52,19,52,42],52,76,37,76,37,44,
    [37,31,27,31],[15,31,15,45],15,76,0,76])],
  g:[56,outline([40,20,54,20,54,72,[54,98,26,98],[12,98,2,91],8,80,
    [16,86,26,86],[40,86,40,72],40,68,[34,75,23,75],[0,75,0,47],[0,19,24,19],[34,19,40,27]],
    [15,47,[15,63,27,63],[40,63,40,47],[40,31,27,31],[15,31,15,47]])],
  u:[53,outline([0,20,15,20,15,52,[15,65,25,65],[37,65,37,51],37,20,52,20,52,76,38,76,38,69,
    [32,77,21,77],[0,77,0,54]])],
  k:[53,outline([0,-2,15,-2,15,43,35,20,53,20,32,43,55,76,37,76,22,53,15,60,15,76,0,76])],
  U:[65,outline([0,0,15,0,15,46,[15,64,32,64],[49,64,49,46],49,0,64,0,64,46,
    [64,77,32,77],[0,77,0,46]])],
  i:[16,outline([1,20,15,20,15,76,1,76]),oval(8,4,8,8)],
  v:[56,outline([0,20,16,20,28,60,41,20,56,20,36,76,20,76])],
  e:[54,outline([53,52,15,52,[17,66,30,66],[39,66,46,59],53,68,[44,77,29,77],
    [0,77,0,48],[0,19,27,19],[54,19,53,52]],[15,42,39,42,[38,30,27,30],[17,30,15,42]])],
  r:[35,outline([0,20,14,20,14,30,[20,18,35,19],35,34,[15,32,15,52],15,76,0,76])],
  s:[48,outline([45,26,38,36,[31,30,22,30],[14,30,14,35],[14,39,26,41],
    [47,45,47,59],[47,77,23,77],[9,77,0,69],7,59,[14,66,24,66],
    [33,66,33,61],[33,56,21,54],[1,50,1,36],[1,19,23,19],[36,19,45,26]])],
  t:[37,outline([8,5,22,5,22,20,36,20,36,32,22,32,22,57,[22,67,35,64],36,75,
    [8,82,8,59],8,32,0,32,0,20,8,20])],
  y:[56,outline([0,20,16,20,29,58,41,20,56,20,36,76,[29,102,5,97],6,85,
    [17,88,21,76]])]
}

// One closed, bevelled solid per contour. Only the front emits light. The
// graphite returns and brushed edge keep the depth legible after dark.
function raised(shapes,x,y,z,scale,depth,rim){
  const thickness=rim*scale
  const geometry=new ExtrudeGeometry(shapes,{
    curveSegments:18,depth:depth/scale-2*rim,bevelSize:rim,bevelThickness:rim,bevelSegments:1
  })
  const p=geometry.attributes.position
  const at=i=>P(x-p.getX(i)*scale,y-p.getY(i)*scale,z-thickness-p.getZ(i)*scale)
  const cap=depth/scale-2*rim
  for(let i=0;i<p.count;i+=3){
    const a=p.getZ(i),b=p.getZ(i+1),c=p.getZ(i+2)
    const near=Math.max(a,b,c)>cap+.5*rim
    const face=Math.min(a,b,c)>cap+.5*rim
    tri(at(i),at(i+1),at(i+2),face?0xf3f6f6:near?0xa6b3bc:0x353c48,face?'sign-word':'solid')
  }
  geometry.dispose()
}

export function buildingName(name,x,y,z,width,depth){
  const advances=Array.from(name,ch=>ch==='/'?144:194)
  const span=advances.reduce((a,b)=>a+b)-19
  const scale=width/span
  let left=x+width/2
  Array.from(name).forEach((ch,i)=>{
    raised(korean[ch],left-(ch==='/'?21:0)*scale,y+92*scale,z,scale,depth,1.65)
    left-=advances[i]*scale
  })
}
export function englishName(x,y,z,width,depth){
  const text='Dongguk University'
  const spacing=9
  const span=Array.from(text,ch=>ch===' '?24:latin[ch][0]+spacing).reduce((a,b)=>a+b)-spacing
  const scale=width/span
  let left=x+width/2
  for(const ch of text){
    if(ch===' '){left-=24*scale;continue}
    const [advance,...shapes]=latin[ch]
    raised(shapes,left,y,z,scale,depth,.7)
    left-=(advance+spacing)*scale
  }
}
