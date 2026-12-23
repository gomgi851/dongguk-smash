import {build} from 'esbuild'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import http from 'node:http'
// The whole game ships as one HTML file.
async function bundle(){
  const result=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false})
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
