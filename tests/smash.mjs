// Runs the destruction rules on the real campus geometry, without a browser.
import assert from 'node:assert/strict'
import {world,groundAt,buddha} from '../src/world.js'
import {built} from '../src/scratch.js'
const t=performance.now(),w=world(built())
console.log('campus',Math.round(performance.now()-t),'ms')
assert.equal(w.buildings.length,32)
let cells=0,tris=0
for(const s of w.structures){
  tris+=s.pos.length/9;cells+=s.total
  if(s.poly){
    assert.ok(s.total>5,s.name+' has no mass')
    assert.deepEqual(s.collapse(),[],s.name+' must stand untouched')
  }
}
console.log('cells',cells,'triangles',tris,'trees',w.trees.length)
for(let x=-240;x<340;x+=7)for(let z=-250;z<250;z+=7)assert.ok(Number.isFinite(groundAt(x,z)),`hole at ${x},${z}`)
// Knocking out the lower floors must bring a building down, and restoring must undo it.
for(const s of w.buildings){
  const before=s.pos.slice(),c=[]
  for(let k=0;k<s.nz;k++)for(let i=0;i<s.nx;i++){const b=s.base[i+s.nx*k];if(b>=0)for(let j=b;j<b+1;j++)c.push(s.id(i,j,k))}
  s.remove(c)
  for(let n=0;n<20;n++){const f=s.collapse();if(!f.length)break;s.remove(f)}
  assert.ok(s.ruin>.95,`${s.name} still stands: ${s.ruin}`)
  s.restore()
  assert.equal(s.ruin,0);assert.ok(before.every((v,i)=>v===s.pos[i]),s.name+' not restored')
}
// One hole in a wall must not topple a large building.
const lib=w.buildings.find(s=>s.name==='명진관'),y=groundAt(13,41)+1.5
const hole=lib.hit(20,y,44,3,3);assert.ok(hole.length,'hammer reaches the wall')
lib.remove(hole);assert.ok(lib.collapse().length<lib.total*.1,'a single hole is local')
// Nothing may ever harm the Buddha statue.
const sum=()=>w.statue.map(m=>m.geometry.attributes.position.array.reduce((a,v)=>a+v,0)).join()
const intact=sum()
assert.ok(!w.structures.some(s=>s.name.includes('부처님')),'the statue must not be breakable')
for(const s of w.structures)for(let q=0;q<4;q++){s.remove(s.hit(buddha.x,18,buddha.z,40,99));s.remove(s.collapse())}
assert.equal(sum(),intact);assert.ok(w.statue.every(m=>m.visible&&m.parent===w.group))
assert.equal(w.blocked(buddha.x,18,buddha.z),buddha)
console.log('ok')
