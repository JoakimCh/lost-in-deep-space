// A stairwell of the planned ship: 4 x 8 m, straight through all its decks. Each deck draws its own way up: half a
// flight to a landing against the far
// wall, a turn, and half a flight back to the deck above. He walks on the steps as on any floor. Where the deck above
// is closed off there is only a ceiling.
import { DECK } from './core.js'
import { MATERIAL } from './geo.js'

const { PANEL, STEEL, TREAD, RUBBER } = MATERIAL
// where the floor by the door ends, how deep a step is, and steps in half a flight
const EDGE = 3
const RUN = .29
const STEPS_EACH = 9
const FAR = EDGE + RUN * STEPS_EACH
const RISE = DECK / 2 / STEPS_EACH
const INSIDE = 1.82
const YEL = [1.2, .85, .2]

// All in the frame of the door: z runs from the door inwards, the way up begins on the left
export function stairs(
  { site, geo, room, width: fullRoomWidth, depth: roomDepth, thick: wallThick, height: roomHeight, flat, side,
    floorLay }
) {
  const turn = draw => {
    geo.push()
    if (side === 'z1') geo.move(fullRoomWidth, 0, roomDepth).rotY(Math.PI)
    draw()
    geo.pop()
  }
  const box = (x0, z0, x1, z1) =>
    side === 'z1'
      ? [fullRoomWidth - x1, roomDepth - z1, fullRoomWidth - x0, roomDepth - z0]
      : [x0, z0, x1, z1]
  const plate = (x0, z0, x1, z1) => {
    flat(0, 1, ...box(x0, z0, x1, z1), ...floorLay)
    const low = box(x0, z0, x1, z1)
    geo.hit((low[0] + low[2]) / 2, -.12, (low[1] + low[3]) / 2, low[2] - low[0], .24, low[3] - low[1])
  }
  plate(0, 0, fullRoomWidth, EDGE)
  if (!room.down) plate(0, EDGE, fullRoomWidth, roomDepth)
  const roof = room.up ? [0, 0, fullRoomWidth, EDGE] : [0, 0, fullRoomWidth, roomDepth]
  flat(room.up ? roomHeight - .25 : roomHeight, 0, ...box(...roof), STEEL, [.8, .8, .8], { occlusion: .85, rust: .6 })
  return () =>
    turn(() => {
      if (room.down) {geo.set(PANEL, YEL, { rust: .7 }).box(fullRoomWidth / 2, -.125, EDGE, fullRoomWidth - .02, .25,
          .05, .01)}
      const step = (x0, x1, z0, z1, y) => {
        geo.set(TREAD, [.9, .9, .9], { rust: .5, grow: .3 }).slab(x0, y - .045, Math.min(z0, z1), x1, y,
          Math.max(z0, z1), .008)
        geo.set(PANEL, YEL, { rust: .5 }).slab(x0, y - .044, z0 - .012, x1, y + .001, z0 + .03, .003)
      }
      // two tubes on posts, and something to stop him from stepping off
      const rail = (x, innerFar, y0, far, y1) => {
        const solid = geo.solid
        geo.solid = false
        geo.set(STEEL, [1.25, 1.22, 1.15], { rust: .35, grow: .2 })
        for (const place of [.55, 1]) {
          geo.cyl([x, y0 + place, innerFar], [x, y1 + place, far], place === 1 ? .024 : .014, place === 1 ? .024 : .014,
            9)
        }
        for (const [z, y] of [[innerFar, y0], [(innerFar + far) / 2, (y0 + y1) / 2], [far, y1]]) {
          geo.cyl([x, y - .05, z], [x, y + 1, z], .018, .018, 8)
        }
        geo.solid = solid
        const count = Math.max(1, Math.round(Math.abs(y1 - y0) / .5))
        for (let i = 0; i < count; i++) {
          const from = i / count
          const to = (i + 1) / count
          const y = y0 + (y1 - y0) * (from + to) / 2
          geo.hit(x, y + .45, innerFar + (far - innerFar) * (from + to) / 2, .06, 1.3, Math.abs(far - innerFar) / count)
        }
      }
      if (room.up) {
        const flight = (x0, x1, from, dir, y0) => { // dir 1 goes inwards, -1 back to the door
          for (let i = 0; i < STEPS_EACH; i++) {
            const y = y0 + RISE * (i + 1)
            const z = from + dir * RUN * i
            const last = i === STEPS_EACH - 1
            if (!last) step(x0, x1, z, z + dir * RUN, y)
            const middleZ = z + dir * RUN / 2
            geo.hit((x0 + x1) / 2, y - .14, middleZ, x1 - x0, .28, RUN)
          }
          geo.set(STEEL, [.75, .75, .75], { rust: .6 })
          for (const x of [x0 - .02, x1 + .02]) {
            for (let i = 0; i < STEPS_EACH; i++) {
              const y = y0 + RISE * i
              const z = from + dir * RUN * i
              geo.slab(x - .02, y - .12, Math.min(z, z + dir * RUN), x + .02, y + RISE + .03,
                Math.max(z, z + dir * RUN), .004)
            }
          }
        }
        flight(wallThick + .04, INSIDE, EDGE, 1, 0)
        flight(fullRoomWidth - INSIDE, fullRoomWidth - wallThick - .04, FAR, -1, DECK / 2)
        geo.set(TREAD, [.9, .9, .9], { rust: .5, grow: .4 }).slab(wallThick, DECK / 2 - .05, FAR - RUN,
          fullRoomWidth - wallThick, DECK / 2, roomDepth - wallThick, .01)
        geo.set(STEEL, [.7, .7, .7], { rust: .6 }).slab(wallThick, DECK / 2 - .2, FAR - RUN, fullRoomWidth - wallThick,
          DECK / 2 - .05, FAR - RUN + .08, .01)
        geo.hit(fullRoomWidth / 2, DECK / 2 - .12, (FAR - RUN + roomDepth) / 2, fullRoomWidth, .24,
          roomDepth - FAR + RUN)
        rail(INSIDE + .06, EDGE + .1, .2, FAR, DECK / 2)
        rail(fullRoomWidth - INSIDE - .06, FAR, DECK / 2, EDGE + .1, DECK - .1)
        geo.hit(fullRoomWidth / 2, DECK / 4, (EDGE + FAR) / 2, .3, DECK / 2, FAR - EDGE)
      }
      if (room.down && !room.up) {
        const solid = geo.solid
        geo.solid = false
        geo.set(STEEL, [1.25, 1.22, 1.15], { rust: .35 })
        for (const index of [.55, 1]) {
          geo.cyl([wallThick, index, EDGE - .06], [INSIDE + .06, index, EDGE - .06], .02, .02, 9)
        }
        for (const x of [wallThick + .03, fullRoomWidth / 4 + .05, INSIDE + .06]) {
          geo.cyl([x, 0, EDGE - .06], [x, 1, EDGE - .06], .018, .018, 8)
        }
        geo.solid = solid
        geo.hit((wallThick + INSIDE) / 2, .55, EDGE - .06, INSIDE - wallThick, 1.1, .06)
      }
      // Deck number in the landing, and a strip of rubber where everybody turns
      geo.set(RUBBER, [.3, .3, .3], { rust: 0 }).slab(.6, .002, 1.2, fullRoomWidth - .6, .012, 2.6, .003)
    })
}
