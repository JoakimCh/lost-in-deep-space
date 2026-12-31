// A stairwell of the planned ship: 4 x 8 m, straight through all its decks. Each deck draws its own way up: half a
// flight to a landing against the far
// wall, a turn, and half a flight back to the deck above. He walks on the steps as on any floor. Where the deck above
// is closed off there is only a ceiling.
import { DECK } from './core.js'
import { M } from './geo.js'

const { PANEL, STEEL, TREAD, RUBBER } = M
// where the floor by the door ends, how deep a step is, and steps in half a flight
export const EDGE = 3
export const RUN = .29
export const N = 9
const FAR = EDGE + RUN * N
const RISE = DECK / 2 / N
const IN = 1.82
const YEL = [1.2, .85, .2]

// All in the frame of the door: z runs from the door inwards, the way up begins on the left
export function stairs({ c, g, room, W, D, T, H, flat, side, floorLay }) {
  const turn = f => {
    g.push()
    if (side === 'z1') g.move(W, 0, D).rotY(Math.PI)
    f()
    g.pop()
  }
  const box = (x0, z0, x1, z1) => side === 'z1' ? [W - x1, D - z1, W - x0, D - z0] : [x0, z0, x1, z1]
  const plate = (x0, z0, x1, z1) => {
    flat(0, 1, ...box(x0, z0, x1, z1), ...floorLay)
    const b = box(x0, z0, x1, z1)
    g.hit((b[0] + b[2]) / 2, -.12, (b[1] + b[3]) / 2, b[2] - b[0], .24, b[3] - b[1])
  }
  plate(0, 0, W, EDGE)
  if (!room.down) plate(0, EDGE, W, D)
  const roof = room.up ? [0, 0, W, EDGE] : [0, 0, W, D]
  flat(room.up ? H - .25 : H, 0, ...box(...roof), STEEL, [.8, .8, .8], { ao: .85, rust: .6 })
  return () =>
    turn(() => {
      if (room.down) { g.set(PANEL, YEL, { rust: .7 }).box(W / 2, -.125, EDGE, W - .02, .25, .05, .01) }
      const step = (x0, x1, z0, z1, y) => {
        g.set(TREAD, [.9, .9, .9], { rust: .5, grow: .3 }).slab(x0, y - .045, Math.min(z0, z1), x1, y, Math.max(z0, z1),
          .008)
        g.set(PANEL, YEL, { rust: .5 }).slab(x0, y - .044, z0 - .012, x1, y + .001, z0 + .03, .003)
      }
      // two tubes on posts, and something to stop him from stepping off
      const rail = (x, z0, y0, z1, y1) => {
        const s = g.solid
        g.solid = false
        g.set(STEEL, [1.25, 1.22, 1.15], { rust: .35, grow: .2 })
        for (const h of [.55, 1]) {
          g.cyl([x, y0 + h, z0], [x, y1 + h, z1], h === 1 ? .024 : .014, h === 1 ? .024 : .014, 9)
        }
        for (const [z, y] of [[z0, y0], [(z0 + z1) / 2, (y0 + y1) / 2], [z1, y1]]) {
          g.cyl([x, y - .05, z], [x, y + 1, z], .018, .018, 8)
        }
        g.solid = s
        const n = Math.max(1, Math.round(Math.abs(y1 - y0) / .5))
        for (let i = 0; i < n; i++) {
          const a = i / n
          const b = (i + 1) / n
          const y = y0 + (y1 - y0) * (a + b) / 2
          g.hit(x, y + .45, z0 + (z1 - z0) * (a + b) / 2, .06, 1.3, Math.abs(z1 - z0) / n)
        }
      }
      if (room.up) {
        const flight = (x0, x1, from, dir, y0) => { // dir 1 goes inwards, -1 back to the door
          for (let i = 0; i < N; i++) {
            const y = y0 + RISE * (i + 1)
            const z = from + dir * RUN * i
            const last = i === N - 1
            if (!last) step(x0, x1, z, z + dir * RUN, y)
            const h = z + dir * RUN / 2
            g.hit((x0 + x1) / 2, y - .14, h, x1 - x0, .28, RUN)
          }
          g.set(STEEL, [.75, .75, .75], { rust: .6 })
          for (const x of [x0 - .02, x1 + .02]) {
            for (let i = 0; i < N; i++) {
              const y = y0 + RISE * i
              const z = from + dir * RUN * i
              g.slab(x - .02, y - .12, Math.min(z, z + dir * RUN), x + .02, y + RISE + .03, Math.max(z, z + dir * RUN),
                .004)
            }
          }
        }
        flight(T + .04, IN, EDGE, 1, 0)
        flight(W - IN, W - T - .04, FAR, -1, DECK / 2)
        g.set(TREAD, [.9, .9, .9], { rust: .5, grow: .4 }).slab(T, DECK / 2 - .05, FAR - RUN, W - T, DECK / 2, D - T,
          .01)
        g.set(STEEL, [.7, .7, .7], { rust: .6 }).slab(T, DECK / 2 - .2, FAR - RUN, W - T, DECK / 2 - .05,
          FAR - RUN + .08, .01)
        g.hit(W / 2, DECK / 2 - .12, (FAR - RUN + D) / 2, W, .24, D - FAR + RUN)
        rail(IN + .06, EDGE + .1, .2, FAR, DECK / 2)
        rail(W - IN - .06, FAR, DECK / 2, EDGE + .1, DECK - .1)
        g.hit(W / 2, DECK / 4, (EDGE + FAR) / 2, .3, DECK / 2, FAR - EDGE)
      }
      if (room.down && !room.up) {
        const s = g.solid
        g.solid = false
        g.set(STEEL, [1.25, 1.22, 1.15], { rust: .35 })
        for (const h of [.55, 1]) {
          g.cyl([T, h, EDGE - .06], [IN + .06, h, EDGE - .06], .02, .02, 9)
        }
        for (const x of [T + .03, W / 4 + .05, IN + .06]) {
          g.cyl([x, 0, EDGE - .06], [x, 1, EDGE - .06], .018, .018, 8)
        }
        g.solid = s
        g.hit((T + IN) / 2, .55, EDGE - .06, IN - T, 1.1, .06)
      }
      // Deck number in the landing, and a strip of rubber where everybody turns
      g.set(RUBBER, [.3, .3, .3], { rust: 0 }).slab(.6, .002, 1.2, W - .6, .012, 2.6, .003)
    })
}
