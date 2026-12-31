// A pipe that has burst, and the handwheel below the burst that still shuts it. Behind it: src/game/steam.js. It is
// most of the reason these places are damp.
import { M } from './geo.js'
import { pipe } from './props.js'
import { chanceOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'

const { STEEL, PANEL, RUBBER } = M
const DAMP = each('steam')

// In the planned ship: where the plan has a leak. A few more in rooms that are damp anyhow and have water laid on
export const burstIn = (room, cond, wet) =>
  !wet && !room.start && !!room.leak ||
  !wet && !room.start && !room.den && !room.nest && !room.main && !room.along?.air &&
    chanceOf('steam', room.seed) <
      (room.power ? .4 : 1) * ({ green: .3, foul: .2, worn: .08 }[cond] || 0) * (DAMP[room.type] || 0)

export function burst(c, r) {
  const { g, H } = c
  const R = r.pick([.055, .07])
  const z = .1 + R
  const y = r.r(1.62, 1.85)
  const col = r.pick([[.8, .8, .82], [1.3, .75, .45], [.55, .8, .75]])
  const was = g.solid
  const side = r.pick([-1, 1])
  const a = r.r(.25, .6) * side
  g.solid = false
  pipe(c, [[0, 0, z], [0, H, z]], R, col)
  g.set(STEEL, [.7, .5, .35], { rust: 1 })
  for (const q of [.12, y - .32, y + .34]) {
    g.cyl([0, q - .02, z], [0, q + .02, z], R * 1.6, R * 1.6, 14)
  }
  // the hole, and the metal it folded outwards
  g.push().move(0, y, z).rotY(a)
  g.set(RUBBER, [.02, .02, .02], { rust: 0, grow: 0 }).blob(0, 0, R * .72, R * .5, .062, R * .38, 9, .1)
  for (let i = 0; i < 7; i++) {
    const b = i / 7 * 6.283 + .3
    const l = r.r(.022, .04)
    g.set(STEEL, col.map(v => v * .8), { rust: 1, grow: 0 }).push().move(Math.cos(b) * R * .46, Math.sin(b) * .055,
      R * .9).rotZ(b).rotY(-.95 + r.r(-.25, .25)).slab(-.002, -.017, -.002, l, .017, .002, .001).pop()
  }
  const p = g.pt([0, 0, R])
  const e = g.pt([0, .12, 1 + R])
  g.pop()
  g.push().move(0, 1.08, z)
  g.set(STEEL, [.8, .8, .8], { rust: .6, grow: 0 }).cyl([0, -.11, 0], [0, .11, 0], R * 1.45, R * 1.45, 16).cyl([0, 0,
    R * .8], [0, 0, R + .07], .042, .034, 14).cyl([0, 0, R], [0, 0, R + .15], .011, .011, 8)
  for (const q of [-.1, .1]) {
    for (let i = 0; i < 6; i++) {
      g.cyl([Math.cos(i * 1.047) * R * 1.25, q - .022, Math.sin(i * 1.047) * R * 1.25], [Math.cos(i * 1.047) * R * 1.25,
        q + .022, Math.sin(i * 1.047) * R * 1.25], .008, .008, 6)
    }
  }
  const wz = R + .13
  const id = c.part([0, 0, wz], 'valve', () => {
    g.set(PANEL, [1.25, .2, .12], { rust: .45, grow: 0 })
    g.tube(
      Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * 6.2832) * .125, Math.sin(i / 24 * 6.2832) * .125, wz]),
      .0125,
      8
    )
    for (let i = 0; i < 5; i++) {
      g.cyl([0, 0, wz], [Math.cos(i * 1.257) * .12, Math.sin(i * 1.257) * .12, wz], .0075, .0075, 6, false)
    }
    g.cyl([0, 0, wz - .015], [0, 0, wz + .015], .024, .02, 12)
  }, { ax: [0, 0, 1], to: -13, name: 'handwheel' })
  g.pop()
  if (r.chance(.6)) {
    const x = -side * r.r(.3, .5)
    pipe(c, [[x, 0, z - .03], [x, H, z - .03]], .035, [.7, .7, .7])
  }
  g.hit(0, 1.2, z, R * 3, 2.4, R * 3)
  g.solid = was
  c.airs.push({ t: 'steam', p, n: e.map((v, i) => v - p[i]), part: id })
}
