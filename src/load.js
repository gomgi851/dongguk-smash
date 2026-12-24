// Fetches a finished campus. Any trouble gives null, and the campus is then built on the spot.
import {unpacking} from './pack.js'
export async function load(name,request,told=()=>{}){
  if(!self.DecompressionStream)return null
  try{
    const r=await (request||fetch(`${name}.bin?v=${VERSION}`))
    if(!r?.ok)return null
    const size=+r.headers.get('Content-Length')||0;let got=0
    const count=new TransformStream({transform(c,out){got+=c.length;if(size)told(Math.min(1,got/size));out.enqueue(c)}})
    return await turns(unpacking(new Uint8Array(await new Response(r.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())),()=>{})
  }catch(e){console.warn('campus file',e);return null}
}
// Works through a job in short turns, so that the page keeps answering.
export async function turns(job,told){
  let from=performance.now()
  for(;;){
    const {done,value}=job.next()
    if(done)return value
    if(performance.now()-from>24){told(value);await new Promise(r=>setTimeout(r));from=performance.now()}
  }
}
