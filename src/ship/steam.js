// A pipe that has burst, and the handwheel below the burst that still shuts it. Behind it: src/game/steam.js. It is
// most of the reason these places are damp.
import { MATERIAL } from './geo.js'
import { pipe } from './fittings.js'
import { chanceOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'

const { STEEL, PANEL, RUBBER } = MATERIAL
const DAMP = each('steam')

// In the planned ship: where the plan has a leak. A few more in rooms that are damp anyhow and have water laid on
export const burstIn = (room, cond, wet) =>
  !wet && !room.start && !!room.leak ||
  !wet && !room.start && !room.den && !room.nest && !room.main &&
    chanceOf('steam', room.seed) <
      (room.power ? .4 : 1) * ({ green: .3, foul: .2, worn: .08 }[cond] || 0) * (DAMP[room.type] || 0)

export function burst(site, dice) {
  const { geo, height: roomHeight } = site
  const pipeRadius = dice.pick([.055, .07])
  const z = .1 + pipeRadius
  const y = dice.between(1.62, 1.85)
  const col = dice.pick([[.8, .8, .82], [1.3, .75, .45], [.55, .8, .75]])
  const was = geo.solid
  const side = dice.pick([-1, 1])
  const angle = dice.between(.25, .6) * side
  geo.solid = false
  pipe(site, [[0, 0, z], [0, roomHeight, z]], pipeRadius, col)
  geo.set(STEEL, [.7, .5, .35], { rust: 1 })
  for (const height of [.12, y - .32, y + .34]) {
    geo.cyl([0, height - .02, z], [0, height + .02, z], pipeRadius * 1.6, pipeRadius * 1.6, 14)
  }
  // the hole, and the metal it folded outwards
  geo.push().move(0, y, z).rotY(angle)
  geo.set(RUBBER, [.02, .02, .02], { rust: 0, grow: 0 }).blob(0, 0, pipeRadius * .72, pipeRadius * .5, .062,
    pipeRadius * .38, 9, .1)
  for (let i = 0; i < 7; i++) {
    const angle = i / 7 * 6.283 + .3
    const length = dice.between(.022, .04)
    geo.set(STEEL, col.map(v => v * .8), { rust: 1, grow: 0 }).push().move(Math.cos(angle) * pipeRadius * .46,
      Math.sin(angle) * .055, pipeRadius * .9).rotZ(angle).rotY(-.95 + dice.between(-.25, .25)).slab(-.002, -.017,
        -.002, length, .017, .002, .001).pop()
  }
  const pos = geo.point([0, 0, pipeRadius])
  const edge = geo.point([0, .12, 1 + pipeRadius])
  geo.pop()
  geo.push().move(0, 1.08, z)
  geo.set(STEEL, [.8, .8, .8], { rust: .6, grow: 0 }).cyl([0, -.11, 0], [0, .11, 0], pipeRadius * 1.45,
    pipeRadius * 1.45, 16)
    .cyl([0, 0, pipeRadius * .8], [0, 0, pipeRadius + .07], .042, .034, 14).cyl([0, 0, pipeRadius], [0, 0,
      pipeRadius + .15], .011, .011, 8)
  for (const height of [-.1, .1]) {
    for (let i = 0; i < 6; i++) {
      geo.cyl([Math.cos(i * 1.047) * pipeRadius * 1.25, height - .022, Math.sin(i * 1.047) * pipeRadius * 1.25], [
        Math.cos(i * 1.047) * pipeRadius * 1.25,
        height + .022,
        Math.sin(i * 1.047) * pipeRadius * 1.25
      ], .008, .008, 6)
    }
  }
  const wheelZ = pipeRadius + .13
  const part = site.part([0, 0, wheelZ], 'valve', () => {
    geo.set(PANEL, [1.25, .2, .12], { rust: .45, grow: 0 })
    geo.tube(
      Array.from({ length: 25 },
        (_, i) => [Math.cos(i / 24 * 6.2832) * .125, Math.sin(i / 24 * 6.2832) * .125, wheelZ]),
      .0125,
      8
    )
    for (let i = 0; i < 5; i++) {
      geo.cyl([0, 0, wheelZ], [Math.cos(i * 1.257) * .12, Math.sin(i * 1.257) * .12, wheelZ], .0075, .0075, 6, false)
    }
    geo.cyl([0, 0, wheelZ - .015], [0, 0, wheelZ + .015], .024, .02, 12)
  }, { axis: [0, 0, 1], to: -13, name: 'handwheel' })
  geo.pop()
  if (dice.chance(.6)) {
    const x = -side * dice.between(.3, .5)
    pipe(site, [[x, 0, z - .03], [x, roomHeight, z - .03]], .035, [.7, .7, .7])
  }
  geo.hit(0, 1.2, z, pipeRadius * 3, 2.4, pipeRadius * 3)
  geo.solid = was
  site.airs.push({ kind: 'steam', pos, normal: edge.map((v, i) => v - pos[i]), part })
}
