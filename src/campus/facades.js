import {box,quad,tri,P,tone,rand,pick,max,min} from './mesh.js'
// Facades read from Kakao street view (2026), the user's Naver street view and the school's
// building photos. kind picks how a storey is drawn:
//   punched  separate windows in a wall, optionally paired per bay
//   ribbon   continuous window bands between solid spandrels
//   curtain  floor-to-floor glass with mullions and spandrel strips
//   frame    a deep concrete grid of slab edges and columns with recessed glass
//   stone    large stone panels with a few windows and a glazed grid in the middle
// base/top replace the ground or top storey; ends gives short faces a closed stone wall.
const defaults={wall:0xe3dccd,trim:0xeee7d8,frame:0x4a5157,glass:0x42505f,kind:'punched',bay:3.4,roof:0xa3a09a}
export const styles={
  // 원흥관 1: white paint, paired windows between projecting fins.
  '원흥관':{units:.05,grille:true,wall:0xeeede8,trim:0xf7f6f1,frame:0x394047,glass:0x3b4954,pair:true,bays:true,bay:3.6,fins:3.6,finDepth:.62,roof:0xa7a49c},
  '원흥별관':{units:.1,grille:true,wall:0xeeede8,trim:0xf7f6f1,glass:0x3b4954,roof:0xa7a49c},
  // 혜화관: long white slab with continuous ribbon windows and a roof garden.
  '혜화관':{wall:0xf2f1eb,trim:0xfbfaf6,glass:0x50717c,kind:'ribbon',frame:0x8c9598,roof:0xb0ada3},
  // 혜화별관: dark grey metal panels and blue-green glass on an angular plan.
  '혜화별관':{wall:0x6d7175,trim:0x7f8387,glass:0x3f7f8a,kind:'curtain',spandrel:0x5f6468,frame:0x8a8f93,ends:12,roof:0x8f9194},
  // 본관: white concrete frame, recessed dark glass, louvres, a teal glass top storey.
  '본관':{wall:0xf1f0ea,trim:0xf8f7f2,glass:0x2e3c45,kind:'frame',lip:1.15,bay:7,louver:true,top:{kind:'curtain',glass:0x5aa3a2,spandrel:0xf8f7f2,frame:0xd7dcda},roof:0x94978a},
  // 학림관: tan tile with a grid of grey-framed windows.
  '학림관(J)':{units:.08,wall:0xcdb796,trim:0xdccbb0,frame:0x6a6e6f,glass:0x3b5560,bay:2.7,ratio:.74,tall:.6,fascia:0x3f8a6c,roof:0xa49d90},
  // 과학관: white, a deep grid of concrete cells.
  '과학관':{wall:0xefede7,trim:0xf8f6f1,glass:0x3a4852,kind:'frame',lip:.95,bay:3.4,roof:0xa9a69d},
  // 상록원: exposed concrete with long window bands.
  '상록원 학생식당':{wall:0xb8b4ab,trim:0xc6c2b9,glass:0x3d4b52,kind:'ribbon',frame:0x6d7270,roof:0x9e9a92},
  // 만해관: teal curtain wall with grey spandrels; closed stone ends.
  '만해관':{wall:0xd9d3c6,trim:0xe7e1d4,glass:0x4b8f99,kind:'curtain',spandrel:0xe9e9e3,frame:0xb9c0bf,ends:14,roof:0x94877b},
  // 법학관: grey concrete grid with teal windows.
  // 법학관: pale grey tile with punched windows; the lower wing with the sign is a blue glass curtain wall.
  '법학관':{units:.06,wall:0xd6d4cd,trim:0xe4e2dc,frame:0x5b6166,glass:0x3c4c56,bay:2.6,ratio:.66,tall:.58,roof:0x94877b},
  // 다향관: blue-green curtain wall with horizontal mullions, a beige stone cube at the entry.
  '다향관':{wall:0xd8ccb5,trim:0xe8dfcc,glass:0x4c8a95,kind:'curtain',spandrel:0x6f9aa1,frame:0xc9d0cf,hmull:true,ends:12,porch:'cube',porchColor:0xd8cbb0,roof:0x8c796b},
  // 금강관: pale pink paint with window bands.
  '금강관':{units:.12,wall:0xeedcd3,trim:0xf7ece6,glass:0x3e4b53,kind:'ribbon',frame:0x6c7378},
  // 중앙도서관: cream stone panels, green glass grids, a frosted teal top band.
  '중앙도서관':{wall:0xe4dccb,trim:0xece6d8,joint:0xc9bfac,glass:0x3f8f87,kind:'stone',frame:0xdde4df,top:{kind:'band',band:0x8fc4bb},roof:0x89897a},
  // 정보문화관 P: red brick ground storey under teal ribbon glass.
  '정보문화관(P)':{wall:0xefede8,trim:0xd9d6cf,glass:0x4b8e94,kind:'ribbon',frame:0x9aa3a3,base:{kind:'punched',wall:0x9b4f3b,trim:0xb9a796,bay:2.6},baseFloors:2,roof:0x93a07f},
  // 정보문화관 Q: exposed concrete frame with a glazed entrance.
  '정보문화관(Q)':{wall:0xbab7af,trim:0xcac7c0,glass:0x40525a,kind:'frame',lip:.55,bay:3.6,roof:0xa39d95},
  // 계산관: dark red brick with white floor bands.
  '계산관':{units:.12,wall:0x7e4232,trim:0xeeeae2,glass:0x34434b,kind:'ribbon',frame:0x5c4a43,roof:0x9d978e},
  // 계산관A: a small white block, its front glazed full height under a timber soffit.
  '계산관A':{wall:0xf0eee8,trim:0xf8f7f3,frame:0x6b6f72,glass:0x4a6e78,bay:2.4,ratio:.82,tall:.66},
  // 반야관: grey granite panels with dark windows.
  '반야관':{wall:0xaaa8a2,trim:0xbab8b2,joint:0x8f8d88,glass:0x2c353b,frame:0x2f3337,bay:3.2,ratio:.5,porch:'slats',roof:0x9a978f},
  // 사회과학관·경영관: green-blue glass curtain walls in white frames, with white floor bands.
  '사회과학관.경영관':{wall:0xeceae5,trim:0xf5f4f0,glass:0x3d7d86,kind:'curtain',spandrel:0xeeeeea,frame:0xe4e6e3,hmull:true,porch:'glass',roof:0xa5a39c},
  // 문화관, 학술관: grey concrete with window bands.
  '문화관':{wall:0xe6ddcc,trim:0xf0e9dc,joint:0xd2c8b5,glass:0x34414a,kind:'stone',frame:0x5e6265,canopy:2.6,base:{kind:'curtain',glass:0x3c4d55,spandrel:0xd8cfbd,frame:0x55595b},roof:0xa7a296},
  '학술관':{wall:0xbdbab3,trim:0xcbc8c1,joint:0xa7a49d,glass:0x37434a,kind:'stone',frame:0x6a6e70,roof:0xa3a19b},
  // 학생회관: khaki tile with long bands of blue glass, as the school photograph shows.
  '학생회관':{units:.14,wall:0xcbb994,trim:0xd8c9a8,frame:0x464b50,glass:0x46769a,kind:'ribbon',roof:0xa39c90},
  // 신공학관: white grids screened in places by gold timber louvres over the glass.
  '신공학관':{wall:0xeceae4,trim:0xf6f4ef,glass:0x4b8796,kind:'screen',spandrel:0xe2e1dc,frame:0xc7cfd0,bay:3.2,slat:0xc9a25a,porch:'frame',porchColor:0xe07a2e,roof:0xa3a29c},
  '동국대 박물관':{wall:0xd2c7b4,trim:0xe0d7c6,joint:0xbdb19c,kind:'stone',glass:0x3e5a5e,frame:0xc8ccc5},
  // MediaCenter: a small timber and glass pavilion under a red roof.
  'MediaCenter':{wall:0xa8774f,trim:0xb98a60,glass:0x51808a,kind:'curtain',spandrel:0x9b6d48,frame:0x6b4a33,roof:0xa8463a},
  '체육관':{wall:0xe9e8e2,trim:0xf4f3ee,glass:0x4b7f8c,kind:'ribbon',frame:0xb7bfc0,roof:0xe0e3df},
}
export function styleOf(name,over){
  const st={...defaults,...(styles[name]||{}),...(over||{})}
  if(name.startsWith('카페'))Object.assign(st,{kind:'curtain',glass:0x4f7d84,spandrel:0xd9d2c4,frame:0x6b6158})
  return st
}
function pane(x,y,z,w,h,c){
  box(x,y,z,w,h,.095,c,rand()<.46?'windows':'solid')
}
// A flat panel facing out of the wall, for glazing bars and blinds that need no depth.
function face(x,y,z,w,h,c,mat){
  quad(P(x-w/2,y,z),P(x+w/2,y,z),P(x+w/2,y+h,z),P(x-w/2,y+h,z),c,mat)
}
const blind=[0xe2dacb,0xd6cdb9,0xc9c4b8,0xe8e3d6]
// Glazing bars, a sash split and now and then a drawn blind over a window opening.
function sash(x,y,z,w,h,st){
  face(x,y+h*.7,z,w,.05,st.frame)
  if(w>.85)face(x,y,z,.05,h*.7,st.frame)
  if(rand()<.28){const b=rand(.12,.45);face(x,y+h*(1-b),z+.004,w-.05,h*b-.03,pick(blind))}
}
// An air-conditioner's outdoor unit on a steel bracket under a window, as on the older
// tiled blocks: a pale cabinet with a dark fan grille, its pipe running up to the sill.
function condenser(x,y){
  box(x,y-.06,-.34,.96,.05,.62,0x80858a)
  for(const s of [-1,1])box(x+s*.42,y-.4,-.08,.05,.4,.05,0x80858a)
  box(x,y,-.36,.86,.6,.5,0xe7e6e0)
  face(x+.12,y+.08,-.612,.44,.44,0x4d5357)
  for(let k=0;k<3;k++)face(x+.12,y+.13+k*.14,-.615,.44,.03,0xb8bab6)
  box(x-.36,y+.6,-.13,.05,.5,.05,0xd9d8d2)
}
// One storey of one face. Local frame: x along the face, -z outward, y from the storey floor.
function storey(st,L,F,y){
  const kind=st.kind,glass=()=>tone(st.glass,rand(.7,1.25))
  if(kind==='curtain'){
    const count=max(1,Math.round(L/1.5)),step=L/count
    box(0,y,-.03,L,F*.24,.2,st.spandrel)
    box(0,y+F*.24-.05,-.14,L,.06,.12,st.frame)
    for(let k=0;k<count;k++){
      const u=-L/2+(k+.5)*step
      pane(u,y+F*.24,-.06,step-.05,F*.76,glass())
      box(u-step/2,y,-.12,.08,F,.13,st.frame)
      face(u,y+F*.24+F*.76*.62,-.112,step-.05,.045,st.frame)
      if(rand()<.18)face(u,y+F*.62,-.111,step-.12,F*.36,pick(blind))
    }
    if(st.hmull)box(0,y+F*.62,-.12,L,.06,.12,st.frame)
    return
  }
  if(kind==='ribbon'){
    const s=F*.32,h=F*.5,count=max(1,Math.round((L-.6)/1.6)),step=(L-.6)/count
    box(0,y,-.06,L,s,.34,st.wall)
    box(0,y+s-.08,-.2,L,.08,.3,st.trim)
    for(let k=0;k<count;k++){
      const u=-L/2+.3+(k+.5)*step
      pane(u,y+s,-.02,step-.04,h,glass())
      box(u-step/2,y+s,-.1,.07,h,.1,st.frame)
      sash(u,y+s,-.072,step-.04,h,st)
      if(st.units&&y>0&&rand()<st.units)condenser(u,y+.25)
    }
    box(0,y+s+h,-.06,L,F-s-h,.32,st.trim)
    box(0,y+s+h-.02,-.24,L,.05,.12,tone(st.trim,.86))
    return
  }
  if(kind==='band'){
    box(0,y,-.07,L,F-.2,.12,st.band)
    for(let u=-L/2+1.5;u<L/2-.2;u+=1.5)box(u,y,-.15,.06,F-.2,.08,0xe6ece9)
    box(0,y+F-.25,-.1,L,.12,.2,0xe6ece9)
    for(const h of [.35,1.05])box(0,y+F+h,-.12,L,.05,.05,0x9aa3a3)
    return
  }
  const count=max(1,Math.floor(L/st.bay)),step=L/count
  if(kind==='frame'){
    // Slab edge at the head, recessed glass behind it, louvres on the lower storeys.
    box(0,y+F-.42,-st.lip/2+.12,L+.2,.42,st.lip,st.trim)
    for(let k=0;k<count;k++){
      const u=-L/2+(k+.5)*step
      pane(u,y+.5,.02,step-.5,F-1.05,glass())
      box(u,y+.25,-.08,step-.3,.28,.3,st.trim)
      for(let m=1;m<3;m++)box(u-step/2+m*step/3,y+.5,-.02,.06,F-1.05,.08,st.frame)
      face(u,y+.5+(F-1.05)*.72,-.031,step-.5,.05,st.frame)
      if(rand()<.25)face(u,y+F-.55-rand(.3,.9),-.032,step-.55,rand(.3,.9),pick(blind))
      if(st.rail)for(const h of [.5,.95])box(u,y+h,-st.lip+.2,step-.3,.04,.04,0x8d9599)
    }
    if(st.louver&&y<F*2.5)for(let m=0;m<3;m++)box(0,y+F-.7-m*.2,-st.lip+.2,L,.05,.3,0x8b9296)
    return
  }
  if(kind==='screen'){
    // Slab edges and columns in white, glass behind, and every other pair of bays
    // screened by gold vertical louvres.
    box(0,y+F-.32,-.22,L+.1,.32,.5,st.trim)
    for(let k=0;k<count;k++){
      const u=-L/2+(k+.5)*step
      pane(u,y+.35,.0,step-.4,F-.75,glass())
      face(u,y+.35+(F-.75)*.7,-.052,step-.4,.05,st.frame)
      box(u,y+.25,-.12,step-.3,.1,.28,st.trim)
      if(k%4<2)for(let m=0;m<7;m++)box(u-step/2+.3+m*(step-.6)/6,y+.05,-.36,.08,F-.4,.14,tone(st.slat,rand(.92,1.08)))
    }
    return
  }
  if(kind==='blades'){
    // 신공학관's plaza front: grey slab edges, dark glass, and three aluminium blades per
    // storey running the whole face and out past its corners.
    box(0,y+F-.34,-.2,L+.1,.34,.44,st.trim)
    for(let k=0;k<count;k++){
      const u=-L/2+(k+.5)*step
      pane(u,y+.3,.0,step-.12,F-.66,glass())
      box(u-step/2,y+.3,-.09,.07,F-.66,.12,st.frame)
    }
    for(const h of [.32,.56,.8])box(0,y+F*h,-.62,L+1.6,.05,.42,tone(st.slat,rand(.97,1.03)))
    for(let u=-L/2+.4;u<L/2;u+=3.1)box(u,y+.25,-.5,.05,F-.5,.08,st.frame)
    return
  }
  if(kind==='stone'){
    // Panels joined every 1.2 m, a few square windows, and a glazed grid in the middle third.
    for(let m=1;m<3;m++)box(0,y+m*F/3,-.012,L,.035,.04,st.joint)
    const mid=L>16?L*.36:0
    if(mid){
      const count=max(1,Math.round(mid*2/1.3)),step=mid*2/count
      for(let k=0;k<count;k++){
        const u=-mid+(k+.5)*step
        pane(u,y+.35,-.05,step-.05,F-.7,glass())
        box(u-step/2,y+.35,-.11,.07,F-.7,.1,st.frame)
      }
      box(0,y+F*.55,-.11,mid*2,.07,.1,st.frame)
    }
    for(let u=-L/2+2.2;u<L/2-1.5;u+=4.4){
      if(abs(u)<mid+1)continue
      pane(u,y+F*.45,-.0,.75,.75,tone(st.glass,.7))
      box(u,y+F*.45+.75,-.1,.95,.09,.2,st.trim)
      for(const s of [-1,1])box(u+s*.43,y+F*.45,-.1,.09,.75,.2,st.trim)
      box(u,y+F*.45-.09,-.12,1.05,.09,.24,st.trim)
    }
    return
  }
  // punched: each window set back behind a head, jambs and a projecting sill
  box(0,y,-.03,L,.2,.28,st.trim)
  const ratio=st.ratio||.62,tall=st.tall||.56,h=F*tall,v=y+F*.28
  for(let k=0;k<count;k++){
    const u=-L/2+(k+.5)*step
    if(st.bays&&y>0&&L>20&&k%3===1){bay(u,v-.3,step*.86,h+.6,st,glass());continue}
    const ws=st.pair?[[-step*.22,step*.34],[step*.22,step*.34]]:[[0,step*ratio]]
    for(const [o,w] of ws){
      const x0=u+o
      pane(x0,v,.0,w,h,glass())
      box(x0,v+h,-.08,w+.3,.12,.18,st.trim)
      for(const s of [-1,1])box(x0+s*(w/2+.07),v,-.08,.14,h,.18,st.trim)
      box(x0,v-.12,-.11,w+.38,.12,.26,st.trim)
      sash(x0,v,-.05,w,h,st)
      if(st.units&&y>0&&rand()<st.units)condenser(x0,v-.95)
      if(st.grille&&y<.5)for(let g=x0-w/2+.15;g<x0+w/2;g+=.16)box(g,v,-.2,.025,h,.025,0x5b5f62)
    }
  }
}
// A window that leans out of the wall to one side, as on 원흥관's south face.
function bay(u,y,w,h,st,c){
  const a=[u-w/2,-.02],m=[u+w*.18,-.75],b=[u+w/2,-.02]
  for(const [p,q] of [[a,m],[m,b]]){
    quad(P(p[0],y,p[1]),P(q[0],y,q[1]),P(q[0],y+h,q[1]),P(p[0],y+h,p[1]),c,rand()<.46?'windows':'solid')
    for(const t of [0,.5,1])box(p[0]+(q[0]-p[0])*t,y,p[1]+(q[1]-p[1])*t,.07,h,.07,st.frame)
  }
  for(const yy of [y,y+h]){
    tri(P(a[0],yy,a[1]),P(m[0],yy,m[1]),P(b[0],yy,b[1]),st.trim)
    box(u,yy-(yy===y?.1:0),-.05,w+.1,.1,.12,st.trim)
  }
}
const abs=Math.abs
// A whole face from storey nb up to n.
export function facade(st,L,nb,n,F,{skip}={}){
  const closed=st.ends&&L<st.ends
  for(let j=nb;j<n;j++){
    if(skip&&skip(j))continue
    let s=st
    if(j<(st.baseFloors||1)&&st.base)s={...st,...st.base}
    if(j===n-1&&n>1&&st.top)s={...st,...st.top}
    if(closed&&s.kind!=='band'){
      for(let m=1;m<3;m++)box(0,j*F+m*F/3,-.012,L,.035,.04,st.joint||st.trim)
      pane(0,j*F+.4,-.06,.9,F-.8,tone(st.glass,.8))
      continue
    }
    storey(s,L,F,j*F)
  }
  // Fins and stone joints run the full height of what this face shows.
  const h=(n-nb)*F,y=nb*F
  if(st.fins&&!closed)for(let u=-L/2+st.fins;u<L/2-.4;u+=st.fins)box(u,y,-st.finDepth/2,.3,h,st.finDepth,st.trim)
  if((st.kind==='frame'||st.kind==='screen')&&!closed){
    const count=max(1,Math.floor(L/st.bay)),step=L/count
    for(let k=0;k<=count;k++)box(-L/2+k*step,y,-(st.lip||.5)/2+.12,.5,h,st.lip||.5,st.trim)
  }
  if(st.joint&&st.kind!=='stone'&&!closed)for(let j=nb;j<n;j++)for(let m=1;m<3;m++)box(0,j*F+m*F/3,-.012,L,.035,.04,st.joint)
  if((st.joint||st.kind==='stone')&&L>3)for(let u=-L/2+1.5;u<L/2-.5;u+=1.5)box(u,y,-.012,.035,h,.04,st.joint||st.trim)
  // A darker stone base course along the ground, and rainwater pipes at the ends of long walls.
  if(!nb&&st.kind!=='curtain'&&st.kind!=='frame'&&st.kind!=='screen')box(0,-.05,-.1,L+.02,.72,.24,st.plinth||tone((st.base||st).wall||st.wall,.8))
  if(st.kind!=='curtain'&&L>9)for(const u of L>40?[-L/2+.5,0,L/2-.5]:[L/2-.5]){
    box(u,y,-.13,.13,h,.13,0x8e918d)
    for(let k=y+1.8;k<y+h;k+=2.4)box(u,k,-.11,.22,.06,.2,0x7e817d)
  }
}
