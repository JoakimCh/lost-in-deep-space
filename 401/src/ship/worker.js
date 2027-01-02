import { configure } from './core.js'
import { buildRoom } from './rooms.js'
import { roomById } from './layout.js'
import { doorGeo } from './doors.js'
import { usePlan, revive, mend } from './sections.js'
import { makeSheet } from './pictures.js'
import { sphereOf, rareOf, finishRuns, boxesOf, FINE } from './geo.js'

const bufs = geo => [geo.pos, geo.nor, geo.uv, geo.col, geo.mat, geo.face, geo.idx].map(list => list.buffer)

self.onmessage = event => {
  if (event.data.sheet) {
    return makeSheet(event.data.sheet).then(sheet => self.postMessage(sheet, [sheet.pix.buffer, ...bufs(sheet.geo)]),
      () => self.postMessage({ sheet: event.data.sheet.tag, failed: 1 }))
  }
  if (event.data.key) {
    const key = event.data
    const geo = doorGeo(key, key.low)
    geo.ball = sphereOf(geo.pos)
    geo.rare = rareOf(geo)
    geo.kinds = finishRuns(geo)
    geo.door = key.key
    geo.signature = key.signature
    return self.postMessage(geo, bufs(geo))
  }
  if (event.data.mend) return mend(event.data.mend)
  // everything asked for before this has been answered (tools/bench/walk.js)
  if (event.data.fence) return self.postMessage(event.data)
  // first message: which ship
  if (!Array.isArray(event.data)) {
    configure(event.data)
    usePlan(revive(event.data.ship))
    mend(event.data.mended)
    return
  }
  const [id, density, live, low] = event.data
  const room = buildRoom(roomById(id), density, live, low)
  const geo = room.geo
  delete room.doors
  geo.ball = sphereOf(geo.pos)
  geo.rare = rareOf(geo)
  geo.kinds = finishRuns(geo)
  geo.boxes = boxesOf(geo)
  geo.fine = boxesOf(geo, FINE)
  if (room.skin) room.skin.ball = sphereOf(room.skin.pos)
  self.postMessage(room, [...bufs(geo), geo.boxes.buffer, geo.fine.buffer, ...(room.skin ? bufs(room.skin) : []),
    ...room.turns.flatMap(turn => bufs(turn.geo)), room.vox.buffer, room.colliders.buffer])
}
