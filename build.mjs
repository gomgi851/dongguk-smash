import {build} from 'esbuild'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import http from 'node:http'
import {resolve} from 'node:path'
// `original:` is a second copy of the campus code, with the full trees and light of the diorama.
const original={name:'original',setup(b){
  const own=new Set(['forest.js','light.js'])
  b.onResolve({filter:/^original:/},a=>({path:a.path.slice(9),namespace:'original'}))
  b.onResolve({filter:/^\.\//,namespace:'original'},a=>({path:a.path.slice(2),namespace:'original'}))
  b.onResolve({filter:/^three/,namespace:'original'},a=>b.resolve(a.path,{kind:a.kind,resolveDir:resolve('src')}))
  b.onLoad({filter:/.*/,namespace:'original'},async a=>({contents:await readFile(`src/${own.has(a.path)?'diorama':'campus'}/${a.path}`,'utf8')}))
}}
// The whole game ships as one HTML file.
async function bundle(){
  const result=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false,plugins:[original],loader:{'.jpg':'dataurl'}})
  const font=await readFile('src/fonts/neodgm.woff2','base64')
  const license=await readFile('src/fonts/LICENSE.txt','utf8')
  return (await readFile('src/index.html','utf8'))
    .replace('/*NEODGM*/',font)
    .replace('<!--OFL-->',()=>license.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'))
    .replace('/*APP*/',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
}
if(process.argv.includes('--serve')){
  http.createServer(async(req,res)=>{
    try{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await bundle())}
    catch(e){res.statusCode=500;res.end(String(e))}
  }).listen(4182,'127.0.0.1',()=>console.log('http://127.0.0.1:4182'))
}else{
  await mkdir('docs',{recursive:true})
  await writeFile('docs/index.html',await bundle())
  await writeFile('docs/.nojekyll','')
  await copyFile('node_modules/three/LICENSE','docs/THREE-LICENSE.txt')
}
