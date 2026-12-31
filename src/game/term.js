// What a terminal can do besides showing text: look through a camera elsewhere, point the way, let go of a dead door.
import { CELL, DECK } from '../ship/core.js'
import { layout, doorsOf, roomAt } from '../ship/layout.js'
import { allRooms } from '../ship/sections.js'
import { buildRoom, holeSize } from '../ship/rooms.js'
import { sectionName, ROOMNAME, nameOf } from '../ship/plan.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'
import { those } from '../rooms/index.js'

const luck = luckOf('terminals')

const secOf = room => room.id.split(',').slice(0, 3).map(Number)
const SEEN = those('camera')

function pickRoom(from) {
  const rooms = allRooms().filter(room =>
    room.width * room.depth >= 4 && !room.den && !room.sealed && room.id !== from.id && SEEN.has(room.type) &&
    (room.type !== 'corridor' || luck.chance(.15))
  )
  return luck.pick(rooms)
}

// A camera feed as a vector display draws it: solid boxes from the room's own colliders, far to near, black inside and
// green at the edges.
function camera(game, from) {
  const room = pickRoom(from)
  const crt = game.ui.crt
  if (!room || !crt) return ['NO CAMERA ANSWERS.']
  const canvas = document.createElement('canvas')
  const width = 640
  const fullHeight = 400
  canvas.width = width
  canvas.height = fullHeight
  canvas.className = 'cam'
  const pen = canvas.getContext('2d')
  crt.querySelector('pre').before(canvas)
  const label = `CAM ${String(100 + room.seed % 900)}   ${sectionName(...secOf(room))}   DECK ${room.cy}   ${
    nameOf(room) || 'STREET'
  }`
  let loaded = null
  let otherNow = performance.now()
  let last = 0
  const ghost = luck.chance(.22) ? 4 + luck.random() * 5 : 0
  let seen = false
  after(() => {
    loaded = buildRoom(room, 0)
  }, 60)
  const step = now => {
    if (!canvas.isConnected) return
    requestAnimationFrame(step)
    if (now - last < 66) return
    last = now
    const time = (now - otherNow) / 1000
    pen.fillStyle = '#010402'
    pen.fillRect(0, 0, width, fullHeight)
    pen.lineJoin = 'round'
    const snow = !loaded || time < 1.1 ? 700 : luck.chance(.03) ? 500 : 40
    if (loaded && time > .9) {
      const [wide, high, deep] = loaded.size
      const height = Math.min(high, 5) - .35
      const point = [.55, height, .55]
      const yaw = Math.atan2(wide * .55 - point[0], deep * .55 - point[2]) + Math.sin(time * .35) * .28
      const halfTilt = Math.atan2(height - .9, Math.hypot(wide, deep) * .5)
      const turnCosine = Math.cos(yaw)
      const turnSine = Math.sin(yaw)
      const tiltCosine = Math.cos(halfTilt)
      const tiltSine = Math.sin(halfTilt)
      const focus = width * .62
      const view = from => {
        const x = from[0] - point[0]
        const height = from[1] - point[1]
        const corner = from[2] - point[2]
        const u = x * turnCosine - corner * turnSine
        const width = x * turnSine + corner * turnCosine
        return [-u, height * tiltCosine + width * tiltSine, width * tiltCosine - height * tiltSine]
      }
      const scr = v => [width / 2 + v[0] / v[2] * focus, fullHeight / 2 - v[1] / v[2] * focus]
      const line = (spot, pos, alpha = .5) => {
        let x = view(spot)
        let box = view(pos)
        if (x[2] < .1 && box[2] < .1) return
        if (x[2] < .1 || box[2] < .1) {
          const share = (.1 - x[2]) / (box[2] - x[2])
          const middle = x.map((v, i) => v + (box[i] - v) * share)
          x[2] < .1 ? x = middle : box = middle
        }
        x = scr(x)
        box = scr(box)
        pen.strokeStyle = `rgba(110,255,160,${alpha})`
        pen.beginPath()
        pen.moveTo(...x)
        pen.lineTo(...box)
        pen.stroke()
      }
      pen.lineWidth = 1.2
      for (const y of [0, Math.min(high, 8.3)]) {
        line([0, y, 0], [wide, y, 0])
        line([wide, y, 0], [wide, y, deep])
        line([wide, y, deep], [0, y, deep])
        line([0, y, deep], [0, y, 0])
      }
      for (const [x, z] of [[wide, 0], [wide, deep], [0, deep]]) line([x, 0, z], [x, high, z])
      for (let index = 2; index < wide; index += 2) line([index, 0, 0], [index, 0, deep], .1)
      for (let index = 2; index < deep; index += 2) line([0, 0, index], [wide, 0, index], .1)
      for (const door of doorsOf(room)) {
        const axis = door.from[0] !== door.to[0]
        const [width, topHeight] = holeSize(door.kind, door.big)
        const doorX = axis
          ? Math.max(door.from[0], door.to[0]) * CELL - loaded.origin[0]
          : (door.from[0] + .5) * CELL - loaded.origin[0]
        const doorZ = axis
          ? (door.from[2] + .5) * CELL - loaded.origin[2]
          : Math.max(door.from[2], door.to[2]) * CELL - loaded.origin[2]
        const doorSide = side => axis ? [doorX, 0, doorZ + side * width / 2] : [doorX + side * width / 2, 0, doorZ]
        const lintel = from => [from[0], topHeight, from[2]]
        line(doorSide(-1), lintel(doorSide(-1)), .8)
        line(doorSide(1), lintel(doorSide(1)), .8)
        line(lintel(doorSide(-1)), lintel(doorSide(1)), .8)
      }
      const boxes = []
      const innerColliders = loaded.colliders
      for (let i = 0; i < innerColliders.length; i += 6) {
        const colliders = innerColliders.slice(i, i + 6)
        if (colliders[4] < .06 || colliders[1] > 2.6 ||
          colliders[3] - colliders[0] > wide * .8 && colliders[5] - colliders[2] > deep * .8 ||
          (colliders[0] < .02 || colliders[2] < .02 || colliders[3] > wide - .02 || colliders[5] > deep - .02) &&
            colliders[4] - colliders[1] > 2.2)
        {
          continue
        }
        boxes.push([
          Math.hypot((colliders[0] + colliders[3]) / 2 - point[0], (colliders[2] + colliders[5]) / 2 - point[2]),
          colliders
        ])
      }
      if (ghost && time > ghost && time < ghost + 5) {
        const share = (time - ghost) / 5
        const scanX = wide * (.9 - share * .6)
        const z = deep * (.35 + share * .4)
        boxes.push([Math.hypot(scanX - point[0], z - point[2]), null, [scanX, z]])
        if (!seen) {
          seen = true
          game.save.hints++
        }
      }
      boxes.sort((a, b) => b[0] - a[0])
      for (const [dist, thisBox, box] of boxes) {
        if (!thisBox) {
          const [x, z] = box
          const foot = view([x, 0, z])
          const top = view([x, 1.74, z])
          if (foot[2] < .3) continue
          const from = scr(foot)
          const face = scr(top)
          const tall = from[1] - face[1]
          pen.fillStyle = '#000'
          pen.strokeStyle = 'rgba(150,255,190,.75)'
          pen.beginPath()
          pen.ellipse(face[0], face[1] + tall * .08, tall * .055, tall * .075, 0, 0, 7)
          pen.fill()
          pen.stroke()
          pen.beginPath()
          pen.moveTo(face[0] - tall * .1, face[1] + tall * .2)
          pen.lineTo(face[0] + tall * .1, face[1] + tall * .2)
          pen.lineTo(from[0] + tall * .07 * Math.sin(time * 5), from[1])
          pen.lineTo(from[0], from[1] - tall * .45)
          pen.lineTo(from[0] - tall * .07 * Math.sin(time * 5), from[1])
          pen.closePath()
          pen.fill()
          pen.stroke()
          continue
        }
        const values = []
        for (let i = 0; i < 8; i++) {
          values.push(view([thisBox[i & 1 ? 3 : 0], thisBox[i & 2 ? 4 : 1], thisBox[i & 4 ? 5 : 2]]))
        }
        if (values.some(v => v[2] < .15)) continue
        const corners = values.map(scr)
        const alpha = Math.max(.25, 1 - dist / 22)
        pen.fillStyle = '#020a05'
        pen.strokeStyle = `rgba(110,255,160,${alpha})`
        for (const [face, on] of [[[0, 1, 3, 2], point[2] < thisBox[2]], [[4, 5, 7, 6], point[2] > thisBox[5]], [[0, 2,
          6, 4], point[0] < thisBox[0]], [[
          1,
          3,
          7,
          5
        ], point[0] > thisBox[3]], [[2, 3, 7, 6], point[1] > thisBox[4]]]) {
          if (on) {
            pen.beginPath()
            face.forEach((i, index) => index ? pen.lineTo(...corners[i]) : pen.moveTo(...corners[i]))
            pen.closePath()
            pen.fill()
            pen.stroke()
          }
        }
      }
      for (const lamp of loaded.lamps) {
        if (lamp[6]) {
          const v = view(lamp)
          if (v[2] < .3) continue
          const tall = scr(v)
          const radius = 90 / v[2] * (lamp[6] > 1 && Math.sin(time * 9 + lamp[6]) < -.3 ? .3 : 1)
          const radialGradient = pen.createRadialGradient(...tall, 0, ...tall, radius)
          radialGradient.addColorStop(0, 'rgba(190,255,210,.5)')
          radialGradient.addColorStop(1, 'rgba(120,255,170,0)')
          pen.fillStyle = radialGradient
          pen.fillRect(tall[0] - radius, tall[1] - radius, radius * 2, radius * 2)
        }
      }
    }
    pen.fillStyle = 'rgba(140,255,180,.35)'
    for (let i = 0; i < snow; i++) {
      pen.fillRect(luck.random() * width, luck.random() * fullHeight, 1 + luck.random() * 3, 1)
    }
    pen.fillStyle = 'rgba(120,255,170,.07)'
    pen.fillRect(0, (time * 90) % (fullHeight + 60) - 60, width, 60)
    pen.fillStyle = '#8dffb0'
    pen.font = '15px ui-monospace,Menlo,Consolas,monospace'
    pen.fillText(loaded ? label : 'TUNING', 12, 22)
    if (Math.sin(time * 5) > 0) pen.fillText('LIVE', width - 50, 22)
  }
  requestAnimationFrame(step)
  return null
}

const FIND = { lift: 'LIFT', station: 'TRAM', armory: 'ARMOURY', medbay: 'MEDBAY', kitchen: 'KITCHEN', galley: 'GALLEY',
  quarters: 'BUNKS', utility: 'UTILITY' }

function locate(from, pos) {
  const best = {}
  const radius = pos[1] / DECK
  for (const room of allRooms()) {
    if (FIND[room.type] && Math.abs(room.cy - from.cy) < 3) {
      const dx = (room.cx + room.width / 2) * CELL - pos[0]
      const dz = (room.cz + room.depth / 2) * CELL - pos[2]
      const far = Math.abs(dx) + Math.abs(dz) + Math.abs(room.cy - radius) * 30
      if (!best[room.type] || far < best[room.type].far) {
        best[room.type] = { far, dx, dz, dy: room.cy - Math.round(radius) }
      }
    }
  }
  const metres = v => String(Math.round(Math.abs(v))).padStart(3)
  const out = ['NEAREST OF EACH, FROM THIS TERMINAL', '']
  for (const key in FIND) {
    const closest = best[key]
    out.push(
      `  ${FIND[key].padEnd(16)}${
        closest
          ? `${metres(closest.dx)} m ${closest.dx > 0 ? 'BOW      ' : 'STERN    '} ${metres(closest.dz)} m ${
            closest.dz > 0 ? 'STARBOARD' : 'PORT     '
          }  ${closest.dy ? Math.abs(closest.dy) + (closest.dy > 0 ? ' UP  ' : ' DOWN') : 'HERE  '}`
          : 'NONE LISTED'
      }`
    )
  }
  return [...out, '', 'BOW is towards higher section numbers.']
}

// Dead doors in this section that nobody has opened yet.
const held = (from, save) =>
  layout(...secOf(from)).doors.filter(door => door.kind === 'dead' && save.doors[door.key] === undefined)

export function specials(game, u) {
  const from = game.world.current
  const save = game.save
  const out = []
  const cam = u.ctl || u.sid % 2
  const fullLoaded = held(from, save)
  if (cam) out.push(['CAMERA', () => camera(game, from)])
  if (!cam || u.ctl) out.push(['FIND', () => locate(from, game.player.pos)])
  if (fullLoaded.length) {
    out.push(['DOORS', () => {
      const firstDoor = held(from, save)[0]
      if (!firstDoor) return ['ALL BULKHEADS IN THIS SECTION ANSWER.']
      if (save.ship.power < 12) {
        return ['BULKHEAD HELD CLOSED.', '', 'NOT ENOUGH POWER ON THE RING TO MOVE IT.']
      }
      save.ship.power -= 4
      save.doors[firstDoor.key] = 0
      const door = game.world.doors.get(firstDoor.key)
      if (door) {
        game.world.toggle(door)
        game.audio.door(door.pos)
      } else {
        save.doors[firstDoor.key] = 1
      }
      const room = [firstDoor.from, firstDoor.to].map(corner => roomAt(...corner)).find(room => room?.sealed)
      return ['BULKHEAD RELEASED.', '',
        `  ${ROOMNAME[room?.type] || 'ROOM'} ${String(room?.index ?? 0).padStart(2, '0')}, THIS SECTION`, '',
        'CLOSED SINCE YEAR ' + (54 + room?.seed % 20) + '.',
        fullLoaded.length > 1 ? `${fullLoaded.length - 1} MORE HELD CLOSED.` : '']
    }])
  }
  return out
}
