// Cameras elsewhere on the ship, as a vector display draws them: solid boxes from the room's own colliders, far to near,
// black inside and bright at the edges. Left and right change the channel.
import { BRIGHT, DIM, TEXT, ROWS } from './screen.js'
import { sectionOf } from './facts.js'
import { CELL } from '../ship/core.js'
import { doorsOf } from '../ship/layout.js'
import { allRooms } from '../ship/sections.js'
import { buildRoom, holeSize } from '../ship/rooms.js'
import { sectionName, nameOf } from '../ship/plan.js'
import { those } from '../rooms/index.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('terminals')
const SEEN = those('camera')
const CHANNELS = 6
const TOP = 32
const WIDE = 640
const HIGH = 400
const FOCUS = WIDE * .62

export function cameras(computer) {
  const rooms = luck.shuffle(
    allRooms().filter(room =>
      room.width * room.depth >= 4 && !room.den && !room.sealed && room.id !== computer.room.id &&
      SEEN.has(room.type) &&
      (room.type !== 'corridor' || luck.chance(.15))
    )
  ).slice(0, CHANNELS)
  let at = 0
  let feed = null
  const tune = i => {
    at = (i + rooms.length) % rooms.length
    // somebody may walk through, once in a while
    feed = { room: rooms[at], time: 0, loaded: null, ghost: luck.chance(.16) ? 4 + luck.random() * 5 : 0, seen: false }
  }
  tune(0)
  return { keys: [['◄', 'left'], ['►', 'right']], draw(screen, time, dt) {
    const { room } = feed
    feed.time += dt
    if (!feed.loaded && feed.time > .3) feed.loaded = buildRoom(room, 0)
    screen.print(1, 0, `CAM ${100 + room.seed % 900}`, BRIGHT)
    screen.print(10, 0, `${sectionName(...sectionOf(room))}  DECK ${room.cy}`.slice(0, 34))
    if (time % 1 < .6) screen.right(screen.columns - 1, 0, 'LIVE', BRIGHT)
    screen.print(1, 1, feed.loaded ? nameOf(room) || 'STREET' : 'TUNING', TEXT)
    rooms.forEach((_, i) => screen.button(1 + i * 4, ROWS - 2, ` ${i + 1} `, String(i + 1), i === at ? BRIGHT : DIM))
    screen.right(screen.columns - 1, ROWS - 2, '◄ CHANNEL ►', DIM)
    screen.flush()
    const pen = screen.wipe(0, TOP, WIDE, HIGH)
    pen.save()
    pen.beginPath()
    pen.rect(0, TOP, WIDE, HIGH)
    pen.clip()
    pen.translate(0, TOP)
    if (feed.loaded && feed.time > .7) view(pen, feed, computer.save)
    // snow
    pen.fillStyle = 'rgba(255,255,255,.35)'
    const snow = !feed.loaded || feed.time < .9 ? 900 : luck.chance(.03) ? 500 : 40
    for (let i = 0; i < snow; i++) pen.fillRect(luck.random() * WIDE, luck.random() * HIGH, 1 + luck.random() * 3, 1)
    pen.restore()
  }, key(name) {
    if (name === 'left') tune(at - 1)
    if (name === 'right' || name === 'enter' || name === 'space') tune(at + 1)
    if (/^[1-6]$/.test(name) && +name <= rooms.length) tune(name - 1)
  } }
}

// the camera hangs in a corner under the ceiling and turns a little from side to side
function view(pen, feed, save) {
  const { loaded, room, time } = feed
  const [wide, high, deep] = loaded.size
  const eye = [.55, Math.min(high, 5) - .35, .55]
  const yaw = Math.atan2(wide * .55 - eye[0], deep * .55 - eye[2]) + Math.sin(time * .35) * .28
  const tilt = Math.atan2(eye[1] - .9, Math.hypot(wide, deep) * .5)
  const [turnCosine, turnSine, tiltCosine, tiltSine] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt)]
  const seenFrom = point => { // x to the right, y up, z away from the camera
    const x = point[0] - eye[0]
    const y = point[1] - eye[1]
    const z = point[2] - eye[2]
    const ahead = x * turnSine + z * turnCosine
    return [z * turnSine - x * turnCosine, y * tiltCosine + ahead * tiltSine, ahead * tiltCosine - y * tiltSine]
  }
  const flat = v => [WIDE / 2 + v[0] / v[2] * FOCUS, HIGH / 2 - v[1] / v[2] * FOCUS]
  const line = (from, to, alpha = .5) => {
    let start = seenFrom(from)
    let end = seenFrom(to)
    if (start[2] < .1 && end[2] < .1) return
    if (start[2] < .1 || end[2] < .1) { // what is behind the camera is cut off
      const share = (.1 - start[2]) / (end[2] - start[2])
      const cut = start.map((v, i) => v + (end[i] - v) * share)
      start[2] < .1 ? start = cut : end = cut
    }
    pen.strokeStyle = `rgba(255,255,255,${alpha})`
    pen.beginPath()
    pen.moveTo(...flat(start))
    pen.lineTo(...flat(end))
    pen.stroke()
  }
  pen.lineWidth = 1.6
  for (const y of [0, Math.min(high, 8.3)]) {
    line([0, y, 0], [wide, y, 0])
    line([wide, y, 0], [wide, y, deep])
    line([wide, y, deep], [0, y, deep])
    line([0, y, deep], [0, y, 0])
  }
  for (const [x, z] of [[wide, 0], [wide, deep], [0, deep]]) line([x, 0, z], [x, high, z])
  for (let x = 2; x < wide; x += 2) line([x, 0, 0], [x, 0, deep], .13)
  for (let z = 2; z < deep; z += 2) line([0, 0, z], [wide, 0, z], .13)
  for (const door of doorsOf(room)) {
    const acrossX = door.from[0] !== door.to[0]
    const [doorWide, doorHigh] = holeSize(door.kind, door.big)
    const place = axis =>
      (acrossX === (axis === 0) ? Math.max(door.from[axis], door.to[axis]) : door.from[axis] + .5) * CELL -
      loaded.origin[axis]
    const post = (side, y) =>
      acrossX ? [place(0), y, place(2) + side * doorWide / 2] : [place(0) + side * doorWide / 2, y, place(2)]
    line(post(-1, 0), post(-1, doorHigh), .8)
    line(post(1, 0), post(1, doorHigh), .8)
    line(post(-1, doorHigh), post(1, doorHigh), .8)
  }
  const things = []
  for (let i = 0; i < loaded.colliders.length; i += 6) {
    const box = loaded.colliders.slice(i, i + 6)
    const [x0, y0, z0, x1, y1, z1] = box
    const isWall = (x0 < .02 || z0 < .02 || x1 > wide - .02 || z1 > deep - .02) && y1 - y0 > 2.2
    if (y1 < .06 || y0 > 2.6 || x1 - x0 > wide * .8 && z1 - z0 > deep * .8 || isWall) continue
    things.push({ far: Math.hypot((x0 + x1) / 2 - eye[0], (z0 + z1) / 2 - eye[2]), box })
  }
  if (feed.ghost && time > feed.ghost && time < feed.ghost + 5) {
    const share = (time - feed.ghost) / 5
    const walks = [wide * (.9 - share * .6), deep * (.35 + share * .4)]
    things.push({ far: Math.hypot(walks[0] - eye[0], walks[1] - eye[2]), walks })
    if (!feed.seen) {
      feed.seen = true
      save.hints++
    }
  }
  things.sort((a, b) => b.far - a.far)
  for (const { far, box, walks } of things) {
    pen.fillStyle = '#060606'
    if (walks) {
      somebody(pen, seenFrom([walks[0], 0, walks[1]]), seenFrom([walks[0], 1.74, walks[1]]), flat, time)
      continue
    }
    const corners = Array.from({ length: 8 }, (_, i) =>
      seenFrom([box[i & 1 ? 3 : 0], box[i & 2 ? 4 : 1], box[i & 4 ? 5 : 2]]))
    if (corners.some(corner => corner[2] < .15)) continue
    const dots = corners.map(flat)
    pen.strokeStyle = `rgba(255,255,255,${Math.max(.3, 1 - far / 22)})`
    for (const [face, on] of [[[0, 1, 3, 2], eye[2] < box[2]], [[4, 5, 7, 6], eye[2] > box[5]], [[0, 2, 6, 4],
      eye[0] < box[0]], [[1, 3, 7, 5], eye[0] > box[3]], [[2, 3, 7, 6], eye[1] > box[4]]])
    {
      if (!on) continue
      pen.beginPath()
      for (const i of face) pen.lineTo(...dots[i])
      pen.closePath()
      pen.fill()
      pen.stroke()
    }
  }
  for (const lamp of loaded.lamps) {
    if (!lamp[6]) continue
    const v = seenFrom(lamp)
    if (v[2] < .3) continue
    const [x, y] = flat(v)
    const radius = 90 / v[2] * (lamp[6] > 1 && Math.sin(time * 9 + lamp[6]) < -.3 ? .3 : 1)
    const shine = pen.createRadialGradient(x, y, 0, x, y, radius)
    shine.addColorStop(0, 'rgba(255,255,255,.5)')
    shine.addColorStop(1, 'rgba(255,255,255,0)')
    pen.fillStyle = shine
    pen.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
}

function somebody(pen, foot, top, flat, time) {
  if (foot[2] < .3) return
  const [footX, footY] = flat(foot)
  const [headX, headY] = flat(top)
  const tall = footY - headY
  const step = tall * .07 * Math.sin(time * 5)
  pen.strokeStyle = 'rgba(255,255,255,.75)'
  pen.beginPath()
  pen.ellipse(headX, headY + tall * .08, tall * .055, tall * .075, 0, 0, 7)
  pen.fill()
  pen.stroke()
  pen.beginPath()
  for (const [x, y] of [[headX - tall * .1, headY + tall * .2], [headX + tall * .1, headY + tall * .2], [footX + step,
    footY], [footX, footY - tall * .45], [footX - step, footY]]) pen.lineTo(x, y)
  pen.closePath()
  pen.fill()
  pen.stroke()
}
