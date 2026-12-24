// The finished campus files must play like the campus they were made from.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {built} from '../src/scratch.js'
import {world,groundAt,buddha} from '../src/world.js'
import {unpack} from '../src/pack.js'
const read=f=>unpack(new Uint8Array(gunzipSync(readFileSync(new URL(`../docs/${f}.bin`,import.meta.url)))))
const statue=m=>m.children.filter(o=>o.name.startsWith(buddha.name)).reduce((n,o)=>n+o.geometry.attributes.position.count,0)
const source=built(),faces=statue(source.model),first=world(source)
const spots=[];for(let x=-240;x<340;x+=9)for(let z=-250;z<250;z+=9)spots.push([x,z,groundAt(x,z)])
assert(faces>0)
for(const file of ['campus','campus-lite']){
  const packed=read(file),lite=file!=='campus'
  assert.equal(statue(packed.model),faces,'the statue is whole')
  assert.equal(packed.routes.length,first.routes.length)
  const w=world(packed,lite),shape=()=>w.statue.map(m=>m.geometry.attributes.position.array.reduce((a,v)=>a+v,0)).join(),intact=shape()
  assert.deepEqual(w.buildings.map(s=>s.name),first.buildings.map(s=>s.name))
  assert.equal(w.trees.length,first.trees.length)
  for(const [x,z,y] of spots)assert(Math.abs(groundAt(x,z)-y)<.03,'the ground is where it was')
  for(const s of w.buildings)assert.equal(s.collapse().length,0,s.name+' stands by itself')
  for(const s of w.structures)for(let q=0;q<4;q++){s.remove(s.hit(buddha.x,18,buddha.z,40,99));s.remove(s.collapse())}
  assert.equal(shape(),intact,'nothing harms the statue')
  assert.equal(w.blocked(buddha.x,18,buddha.z),buddha)
  assert(!w.structures.some(s=>s.name===buddha.name))
  for(const s of w.structures)s.restore()
  // Without its lowest floor a building comes down, also when cut into larger cells.
  for(const s of w.buildings){
    const before=s.pos.slice(),c=[]
    for(let i=0;i<s.nx*s.nz;i++)if(s.base[i]>=0)c.push(i+s.nx*s.nz*s.base[i])
    s.remove(c);for(let n=0;n<20;n++){const f=s.collapse();if(!f.length)break;s.remove(f)}
    assert(s.ruin>.95,`${s.name} still stands: ${s.ruin}`)
    s.restore();assert.equal(s.ruin,0);assert(before.every((v,i)=>v===s.pos[i]),s.name+' not restored')
  }
  console.log(file,'ok')
}
