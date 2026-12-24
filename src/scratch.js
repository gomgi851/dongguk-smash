// Everything a finished campus consists of, built from scratch. Only loaded when it is needed:
// its modules alone take a while to start.
import {campus} from './campus/model.js'
import {glows} from './campus/mesh.js'
import {grade,shadows,routeLines} from './campus/land.js'
export const built=()=>({model:campus(),glows,shadows,routes:routeLines,grade})
