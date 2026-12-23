import {quad,P,cos,sin,min,PI} from './mesh.js'

// Raised Hangul lettering for building names and rooftop signs. Each syllable is put
// together from its jamo, as the script itself is: the initial consonant, the vowel and
// the final consonant are drawn as strokes in their own boxes inside the syllable square.
// Strokes are [u0,v0,u1,v1] and rings [u,v,r] in a unit box, u to the right and v up.
const C={
  ㄱ:{s:[[0,1,1,1],[1,1,1,0]]},
  ㄴ:{s:[[0,1,0,0],[0,0,1,0]]},
  ㄷ:{s:[[0,1,1,1],[0,1,0,0],[0,0,1,0]]},
  ㄹ:{s:[[0,1,1,1],[1,1,1,.5],[1,.5,0,.5],[0,.5,0,0],[0,0,1,0]]},
  ㅁ:{s:[[0,1,1,1],[0,0,1,0],[0,0,0,1],[1,0,1,1]]},
  ㅂ:{s:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5],[0,0,1,0]]},
  ㅅ:{s:[[.5,1,0,0],[.47,.62,1,0]]},
  ㅇ:{s:[],r:[[.5,.5,.47]]},
  ㅈ:{s:[[0,1,1,1],[.5,1,0,0],[.47,.6,1,0]]},
  ㅊ:{s:[[.5,1,.5,.84],[0,.84,1,.84],[.5,.84,0,0],[.47,.5,1,0]]},
  ㅋ:{s:[[0,1,1,1],[1,1,1,0],[0,.5,1,.5]]},
  ㅌ:{s:[[0,1,1,1],[0,1,0,0],[0,.5,1,.5],[0,0,1,0]]},
  ㅍ:{s:[[0,1,1,1],[0,0,1,0],[.3,1,.3,0],[.7,1,.7,0]]},
  ㅎ:{s:[[.5,1,.5,.86],[.05,.86,.95,.86]],r:[[.5,.36,.34]]},
}
const twin={ㄲ:'ㄱㄱ',ㄸ:'ㄷㄷ',ㅃ:'ㅂㅂ',ㅆ:'ㅅㅅ',ㅉ:'ㅈㅈ',ㄳ:'ㄱㅅ',ㄵ:'ㄴㅈ',ㄶ:'ㄴㅎ',ㄺ:'ㄹㄱ',ㄻ:'ㄹㅁ',
  ㄼ:'ㄹㅂ',ㄽ:'ㄹㅅ',ㄾ:'ㄹㅌ',ㄿ:'ㄹㅍ',ㅀ:'ㄹㅎ',ㅄ:'ㅂㅅ'}
// Vowels that stand to the right of the consonant, and those that lie under it.
const V={
  ㅏ:[[.35,1,.35,0],[.35,.5,.85,.5]],
  ㅐ:[[.2,1,.2,0],[.2,.5,.55,.5],[.78,1,.78,0]],
  ㅑ:[[.35,1,.35,0],[.35,.66,.85,.66],[.35,.34,.85,.34]],
  ㅒ:[[.2,1,.2,0],[.2,.66,.55,.66],[.2,.34,.55,.34],[.78,1,.78,0]],
  ㅓ:[[.65,1,.65,0],[.15,.5,.65,.5]],
  ㅔ:[[.5,1,.5,0],[.08,.5,.5,.5],[.85,1,.85,0]],
  ㅕ:[[.65,1,.65,0],[.15,.66,.65,.66],[.15,.34,.65,.34]],
  ㅖ:[[.5,1,.5,0],[.08,.66,.5,.66],[.08,.34,.5,.34],[.85,1,.85,0]],
  ㅣ:[[.5,1,.5,0]],
}
const H={
  ㅗ:[[0,.22,1,.22],[.5,.22,.5,.85]],
  ㅛ:[[0,.22,1,.22],[.33,.22,.33,.85],[.67,.22,.67,.85]],
  ㅜ:[[0,.78,1,.78],[.5,.78,.5,.1]],
  ㅠ:[[0,.78,1,.78],[.33,.78,.33,.1],[.67,.78,.67,.1]],
  ㅡ:[[0,.5,1,.5]],
}
const both={ㅘ:'ㅗㅏ',ㅙ:'ㅗㅐ',ㅚ:'ㅗㅣ',ㅝ:'ㅜㅓ',ㅞ:'ㅜㅔ',ㅟ:'ㅜㅣ',ㅢ:'ㅡㅣ'}
const initials='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',vowels='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
const finals=['',...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ']
// One stroke as a prism between the planes z0 (front) and z1, its ends carried past the
// points by half its width so that strokes meet cleanly at corners.
function stroke(a,b,c,d,w,z0,z1,col,mat){
  const L=Math.hypot(c-a,d-b)||1,tx=(c-a)/L*w/2,ty=(d-b)/L*w/2,nx=-ty,ny=tx
  const q=[[a-tx-nx,b-ty-ny],[c+tx-nx,d+ty-ny],[c+tx+nx,d+ty+ny],[a-tx+nx,b-ty+ny]]
  const f=q.map(([x,y])=>P(x,y,z0)),k=q.map(([x,y])=>P(x,y,z1))
  quad(f[0],f[1],f[2],f[3],col,mat)
  quad(k[3],k[2],k[1],k[0],col,mat)
  for(let i=0;i<4;i++){const j=(i+1)%4;quad(f[i],k[i],k[j],f[j],col,mat)}
}
function ring(x,y,r,w,z0,z1,col,mat){
  const n=18
  for(let i=0;i<n;i++){
    const t0=i/n*2*PI,t1=(i+1)/n*2*PI
    const p=(t,rr,z)=>P(x+cos(t)*rr,y+sin(t)*rr,z)
    quad(p(t0,r-w/2,z0),p(t1,r-w/2,z0),p(t1,r+w/2,z0),p(t0,r+w/2,z0),col,mat)
    quad(p(t0,r+w/2,z0),p(t1,r+w/2,z0),p(t1,r+w/2,z1),p(t0,r+w/2,z1),col,mat)
    quad(p(t0,r-w/2,z1),p(t1,r-w/2,z1),p(t1,r-w/2,z0),p(t0,r-w/2,z0),col,mat)
  }
}
// Draw jamo strokes into the box [u0,u1]x[v0,v1] of a syllable whose lower left is at
// (x,y) in the wall plane, the syllable reading towards local -x as seen from -z.
function jamo(list,rings,box,g){
  const [u0,u1,v0,v1]=box,at=(u,v)=>[g.x-(u0+(u1-u0)*u)*g.size,g.y+(v0+(v1-v0)*v)*g.size]
  for(const [a,b,c,d] of list){const [p,q]=at(a,b),[r,s]=at(c,d);stroke(p,q,r,s,g.w,g.z0,g.z1,g.col,g.mat)}
  for(const [u,v,r] of rings||[]){
    const [p,q]=at(u,v),R=r*min(u1-u0,v1-v0)*g.size
    ring(p,q,R-g.w/2,g.w,g.z0,g.z1,g.col,g.mat)
  }
}
function consonant(ch,box,g){
  const pair=twin[ch]
  if(pair){
    const [u0,u1,v0,v1]=box,m=(u0+u1)/2,gap=(u1-u0)*.06
    consonant(pair[0],[u0,m-gap,v0,v1],g);consonant(pair[1],[m+gap,u1,v0,v1],g)
    return
  }
  const c=C[ch]
  if(c)jamo(c.s,c.r,box,g)
}
function syllable(code,g){
  const s=code-0xac00,L=initials[Math.floor(s/588)],M=vowels[Math.floor(s%588/28)],T=finals[s%28]
  const vb=T?.38:0,span=1-vb,lift=v=>vb+span*v
  if(T)consonant(T,[.14,.86,.02,.3],g)
  if(V[M]){
    consonant(L,[.02,.5,lift(.14),lift(.9)],g)
    jamo(V[M],null,[.54,.98,lift(0),1],g)
  }else if(H[M]){
    consonant(L,[.17,.83,lift(.47),1],g)
    jamo(H[M],null,[.02,.98,lift(0),lift(.42)],g)
  }else{
    const [h,v]=both[M]
    consonant(L,[.04,.5,lift(.5),1],g)
    jamo(H[h],null,[.02,.66,lift(0),lift(.46)],g)
    jamo(V[v],null,[.66,.98,lift(0),1],g)
  }
}
// Write text centred on x with its foot at y, raised from the wall plane z towards -z.
// Characters other than Hangul syllables leave a space.
export function lettering(text,x,y,z,size,col,mat,depth=.1){
  const chars=Array.from(text),advance=size*1.16,width=chars.length*advance-size*.16
  const w=size*.095
  chars.forEach((ch,k)=>{
    const code=ch.codePointAt(0)
    if(code<0xac00||code>0xd7a3)return
    syllable(code,{x:x+width/2-k*advance,y,size,w,z0:z-depth,z1:z,col,mat})
  })
  return width
}
