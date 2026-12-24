import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
// `original:` is a second copy of the campus code, with the full trees and light of the diorama.
const own=new Set(['forest.js','light.js'])
export const original={name:'original',setup(b){
  b.onResolve({filter:/^original:/},a=>({path:a.path.slice(9),namespace:'original'}))
  b.onResolve({filter:/^\.\//,namespace:'original'},a=>({path:a.path.slice(2),namespace:'original'}))
  b.onResolve({filter:/^three/,namespace:'original'},a=>b.resolve(a.path,{kind:a.kind,resolveDir:resolve('src')}))
  b.onLoad({filter:/.*/,namespace:'original'},async a=>({contents:await readFile(`src/${own.has(a.path)?'diorama':'campus'}/${a.path}`,'utf8')}))
}}
