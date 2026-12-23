// Taller and lower wings inside one building footprint, read from the Esri satellite
// tiles: parapet lines, changes of roof colour, roof gardens and solar fields, and how
// far each block's roof leans and throws its shadow. A part is the footprint clipped to
// its half-planes; the parts of a building tile its footprint. Storey counts are above
// the building's base, so a wing on higher ground needs more of them to show the same.
const W=v=>[v,-1e4,v,1e4],E=v=>[v,1e4,v,-1e4],N=v=>[1e4,v,-1e4,v],S=v=>[-1e4,v,1e4,v]
// Each half-plane keeps the right-hand side of the line a→b on a north-up map.
const line=(ax,az,bx,bz)=>[[ax,az,bx,bz],[bx,bz,ax,az]]
const [wonheungWest,wonheungEast]=line(-157,-79.5,-182,-41)
// 신공학관's lower blocks are green glass curtain walls, as street view shows.
const podium={kind:'curtain',glass:0x3f8a83,spandrel:0xe2e1dc,frame:0xc7cfd0}
// Its plaza front, the corner the 9th-floor entrance opens from, is screened by grey aluminium blades.
const blades={kind:'blades',wall:0xa9aeae,trim:0xb9bdbb,glass:0x34444a,frame:0x8a9294,slat:0xb5bab8}
const green={kind:'curtain',glass:0x3e8c7d,spandrel:0xd3c3a6,frame:0xd8d6ce}
export const massing={
  // The long six-storey slab (원흥관 1), a lower wing stepping down the slope to the
  // north-west, a link block with a planted roof deck, and 원흥관 2 to the south-east. At the
  // east front, as the roadview shows, the block over the lobby stands as tall as 원흥관 2
  // and the one north of it a storey lower, its roof a terrace (see wonheung.js).
  '원흥관':[
    [3,{},wonheungWest],
    [6,{},wonheungEast,W(-119)],
    [4,{roof:'garden'},wonheungEast,E(-119),W(-108),N(-37.5)],
    [6,{},E(-108),S(-47.5),N(-37.5)],
    [5,{},E(-108),N(-47.5)],
    [6,{},wonheungEast,E(-119),S(-37.5)],
  ],
  // An L of nine storeys round a planted roof court, with a low podium of solar panels
  // facing the 108 stairs.
  '신공학관':[
    [9,{style:blades},E(-118),N(31)],
    [9,{},E(-118),S(31),N(57.9)],
    [9,{},W(-118),N(35)],
    [6,{roof:'garden',style:podium},W(-118),S(35),N(57.9)],
    [3,{roof:'solar',style:podium},S(57.9)],
  ],
  // The six-storey slab along the east, terraces against the hill on the west, the block
  // the 정각교 enters, and a low south porch.
  '혜화관':[
    [6,{},E(170.5),N(44.6)],
    [4,{},W(170.5),N(-6.5)],
    [5,{},W(170.5),S(-6.5),N(19)],
    [3,{roof:'garden'},W(170.5),S(19),N(44.6)],
    [2,{},S(44.6)],
  ],
  // The blue-roofed central hall and east front stay full height; the bands to the north
  // and south are a storey lower, the south one planted.
  '본관':[
    [5,{},W(-42),S(-44),N(-1)],
    [5,{},E(-42)],
    [4,{},W(-42),N(-44)],
    [4,{roof:'garden'},W(-42),S(-1)],
  ],
  // The green glass stair tower in the middle rises above the tile wings; the east end is glazed.
  '학림관(J)':[
    [6,{style:green},E(-61)],
    [5,{roof:'lantern'},W(-92)],
    [6,{style:green},E(-92),W(-85)],
    [5,{roof:'lantern'},E(-85),W(-61)],
  ],
  // Five glazed storeys throughout, as the school lists and the roadview shows: the north
  // arm, the 사회과학관 block whose west front faces the plaza, and 경영관 round the car
  // court. Every roof is planted, as the skyview shows.
  '사회과학관.경영관':[
    [5,{roof:'garden'},N(7)],
    [5,{roof:'garden'},S(7),N(34)],
    [5,{roof:'garden'},S(34)],
  ],
  // The library's main door is recessed under a stone beam at the north-east corner: the
  // court is open, its back wall glazed.
  '중앙도서관':[
    [4,{style:{recess:{kind:'curtain',glass:0x3f8f87,spandrel:0xe4dccb,frame:0xdde4df}}},W(-54),N(43)],
    [4,{},W(-54),S(43)],
    [4,{},E(-54),S(43)],
    [0,{open:true},E(-54),N(43)],
  ],
  // The khaki tile block with a planted roof, and at its east end the octagonal tower in
  // salmon tile with a dark glazed strip; its overhanging lookout storey is added on top.
  '학생회관':[
    [6,{roof:'garden'},W(-185.3)],
    [6,{},E(-185.3),S(-157)],
    [7,{style:{wall:0xd39b84,trim:0xdcab96,kind:'stone',joint:0xbf8b76,glass:0x2c3a42,frame:0x4f4a48}},E(-185.3),N(-157)],
  ],
  // The school lists five storeys for 반야관 and two for 계산관A.
  '반야관':[[5,{}]],
  '계산관A':[[2,{}]],
  // 문화관's stone drum at the north end, the 이해랑예술극장 inside it, rises a storey above
  // the block behind, as the school's photo shows.
  '문화관':[
    [4,{},S(-93.6)],
    [5,{},N(-93.6)],
  ],
  // A curved block whose roof is planted.
  '정보문화관(P)':[[4,{roof:'garden'}]],
  // The west wing on Paljeongdo sits a storey under the east wing.
  '법학관':[
    [3,{style:{kind:'curtain',glass:0x3f7f9a,spandrel:0xe6e7e4,frame:0xd9dcdb,hmull:true}},W(82)],
    [4,{},E(82)],
  ],
}
function clip(pts,[ax,az,bx,bz]){
  const side=([x,z])=>(bx-ax)*(z-az)-(bz-az)*(x-ax),out=[]
  pts.forEach((p,i)=>{
    const q=pts[(i+1)%pts.length],sp=side(p),sq=side(q)
    if(sp>=0)out.push(p)
    if((sp>=0)!==(sq>=0)){const t=sp/(sp-sq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
  })
  return out.filter((p,i)=>{const q=out[(i+1)%out.length];return Math.hypot(q[0]-p[0],q[1]-p[1])>.05})
}
const area=pts=>pts.reduce((s,[x,z],i)=>{const [a,b]=pts[(i+1)%pts.length];return s+x*b-a*z},0)/2
export function parts(name,n,pts){
  const spec=massing[name]
  if(!spec)return [{n,pts}]
  return spec.map(([m,opt,...cuts])=>({n:m,...opt,pts:cuts.reduce(clip,pts)}))
    .filter(p=>p.pts.length>2&&Math.abs(area(p.pts))>4)
}
