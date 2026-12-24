import { configure } from './core.js'
import { buildRoom } from './rooms.js'
import { roomById } from './layout.js'
export function generate(id, density, live) { const o = buildRoom(roomById(id), density, live); delete o.doors; return o }
self.onmessage = e => {
  if (!Array.isArray(e.data)) return configure(e.data) // first message: which ship
  const o = generate(...e.data), g = o.geo
  self.postMessage(o, [g.pos.buffer, g.nor.buffer, g.uv.buffer, g.col.buffer, g.mat.buffer, g.idx.buffer, o.vox.buffer, o.colliders.buffer])
}
