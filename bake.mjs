// Writes the finished campus to docs: whole, without small fittings for phones, and as the
// untouched diorama for the tour. Nothing is redone while the sources are the same.
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises'
import {build} from 'esbuild'
import {simplify} from './simplify.mjs'
import {original} from './original.mjs'
const files=['bake.mjs','original.mjs','simplify.mjs','src/scratch.js','src/world.js','src/smash.js','src/pack.js']
for(const d of ['src/campus','src/diorama'])for(const f of await readdir(d))files.push(d+'/'+f)
const hash=createHash('sha256');for(const f of files)hash.update((await readFile(f,'utf8')).replaceAll('\r',''))
const version=hash.digest('hex').slice(0,10)
if(await readFile('docs/campus.txt','utf8').catch(()=>'')!==version){
  await mkdir('docs',{recursive:true})
  const {world,grid}=await import('./src/world.js'),{built}=await import('./src/scratch.js'),{pack}=await import('./src/pack.js')
  const save=(name,...a)=>writeFile(`docs/${name}.bin`,gzipSync(pack(...a),{level:9}))
  const source=built()
  // Building the world uses the meshes up, so the files are written from copies.
  const children=source.model.children.map(m=>({isInstancedMesh:m.isInstancedMesh,name:m.name,castShadow:m.castShadow,count:m.count,geometry:m.geometry.clone(),instanceMatrix:m.instanceMatrix,instanceColor:m.instanceColor}))
  world(source)
  const copy={...source,model:{children},heights:{data:grid.heights,w:grid.w}}
  await save('campus',copy,0,1000);
  // The statue keeps every face, and so does the hillside, whose faces all differ in colour.
  const light=children.map(m=>m.isInstancedMesh||/성상|남산 자락/.test(m.name)?m:{...m,geometry:simplify(m.geometry,m.name.endsWith('ground')||m.name.includes('sign-')?.01:.04)})
  await save('campus-lite',{...copy,model:{children:light}},.35,250)
  const {outputFiles}=await build({stdin:{contents:"export {campus} from 'original:model.js';export {glows} from 'original:mesh.js';export {shadows} from 'original:land.js'",resolveDir:'src'},bundle:true,format:'esm',write:false,plugins:[original]})
  const own=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))
  await save('campus-tour',{model:own.campus(),glows:own.glows,shadows:own.shadows,routes:[]},0,1000)
  await writeFile('docs/campus.txt',version)
}
