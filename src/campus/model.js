import {land} from './land.js'
import {architecture} from './architecture.js'
import {temple} from './temple.js'
import {plaza} from './plaza.js'
import {forest} from './forest.js'
import {finish} from './mesh.js'
export function campus(){
  land()
  architecture()
  temple()
  plaza()
  forest()
  return finish()
}
