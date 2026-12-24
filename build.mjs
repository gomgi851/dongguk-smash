import {build} from 'esbuild'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import http from 'node:http'
import {original} from './original.mjs'
// The page is one HTML file; the finished campus lies beside it. Without it, as when the page is
// opened from a disk, the campus is built on the spot.
async function bundle(){
  // In a process of its own, so that a running server notices changed sources.
  execFileSync(process.execPath,['bake.mjs'],{stdio:'inherit'})
  const version=await readFile('docs/campus.txt','utf8')
  const result=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false,plugins:[original],loader:{'.jpg':'dataurl'},define:{VERSION:JSON.stringify(version)}})
  const font=await readFile('src/fonts/neodgm.woff2','base64')
  const license=await readFile('src/fonts/LICENSE.txt','utf8')
  return (await readFile('src/index.html','utf8'))
    .replace('/*NEODGM*/',font)
    .replace('/*VERSION*/',version)
    .replace('<!--OFL-->',()=>license.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'))
    .replace('/*APP*/',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
}
if(process.argv.includes('--serve')){
  http.createServer(async(req,res)=>{
    try{
      const file=/^\/(campus[a-z-]*\.bin)(\?|$)/.exec(req.url)?.[1]
      if(file){res.setHeader('Content-Type','application/octet-stream');res.end(await readFile('docs/'+file));return}
      res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await bundle())
    }catch(e){res.statusCode=500;res.end(String(e))}
  }).listen(4182,'127.0.0.1',()=>console.log('http://127.0.0.1:4182'))
}else{
  await mkdir('docs',{recursive:true})
  await writeFile('docs/index.html',await bundle())
  await writeFile('docs/.nojekyll','')
  await copyFile('node_modules/three/LICENSE','docs/THREE-LICENSE.txt')
}
