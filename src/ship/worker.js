import { configure } from './core.js'
import { buildRoom } from './rooms.js'
import { roomById, layout, doorsOf } from './layout.js'
import { doorGeo } from './doors.js'
import { usePlan, revive, mend } from './sections.js'
import { makeSheet } from './pictures.js'
import { sphereOf, rareOf, boxesOf, FINE } from './geo.js'
const bufs = g => [g.pos, g.nor, g.uv, g.col, g.mat, g.idx].map(a => a.buffer)
self.onmessage = e => {
  if (e.data.sheet) return makeSheet(e.data.sheet).then(o => self.postMessage(o, [o.pix.buffer, ...bufs(o.geo)]), () => self.postMessage({ sheet: e.data.sheet.tag, failed: 1 }))
  if (e.data.key) { const o = e.data, g = doorGeo(o, o.low); g.ball = sphereOf(g.pos); g.rare = rareOf(g); g.door = o.key; g.sig = o.sig; return self.postMessage(g, bufs(g)) }
  if (e.data.mend) return mend(e.data.mend)
  if (e.data.fence) return self.postMessage(e.data) // everything asked for before this has been answered (tools/bench/walk.js)
  if (e.data.plan) { for (const c of e.data.plan) { const L = layout(...c); for (const r of L.rooms) doorsOf(r); self.postMessage({ plan: L }) } return }
  if (!Array.isArray(e.data)) { configure(e.data); if (e.data.ship) { usePlan(revive(e.data.ship)); mend(e.data.mended) } return } // first message: which ship
  const [id, density, live, low] = e.data, o = buildRoom(roomById(id), density, live, low), g = o.geo; delete o.doors
  g.ball = sphereOf(g.pos); g.rare = rareOf(g); g.boxes = boxesOf(g); g.fine = boxesOf(g, FINE); if (o.skin) o.skin.ball = sphereOf(o.skin.pos)
  self.postMessage(o, [...bufs(g), g.boxes.buffer, g.fine.buffer, ...(o.skin ? bufs(o.skin) : []), ...o.turns.flatMap(t => bufs(t.geo)), o.vox.buffer, o.colliders.buffer])
}
