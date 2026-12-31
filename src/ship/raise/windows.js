// A window in the wall, and what is round it.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor } from '../../lib/chance.js'
import { MATERIAL } from '../geo.js'
import { viewport } from '../viewports.js'

const { PANEL, STEEL, RUBBER, TILE, CERAMIC } = MATERIAL

export function windowWall(build, hole, len) {
  const { room, geo, style, corr, thick, fullHeight, surfs, panes, accent, wallTint, sides, duo, over, TILED } = build
  const side0 = Object.values(sides).flat()
  // between a corridor and a room: thick glass in a rounded frame, and on the room's side perhaps a blind
  if (hole.pane) {
    const left = hole.along - hole.width / 2
    const right = hole.along + hole.width / 2
    const y0 = hole.y0
    const tall = hole.height
    const dice = diceFor('high opening', room.seed, hole.along * 4 | 0, side0.indexOf(hole) + 2)
    const painted = { rust: .45, grow: .35, variant: 4 }
    geo.hit(hole.along, y0 / 2, thick / 2, hole.width, y0, thick)
    geo.hit(hole.along, (tall + fullHeight) / 2, thick / 2, hole.width, fullHeight - tall, thick)
    geo.hit(hole.along, (y0 + tall) / 2, thick / 2, .04, tall - y0, thick)
    const glass = { key: hole.key, at: [], blind: null }
    for (const side of [-1, 1]) {
      glass.at.push(geo.colliders.length)
      geo.hit(hole.along + side * (hole.width / 4 + .01), (y0 + tall) / 2, thick / 2, hole.width / 2 - .02, tall - y0,
        thick)
    }
    panes.push(glass)
    const own = style[1] === TILE && TILED ? [TILE, TILED.wall] : null
    if (duo) {
      geo.set(PANEL, duo[0], { rust: .6 })
    } else {
      geo.set(...(own || over), { rust: .6 })
    }
    geo.slab(left, 0, 0, right, y0 - .04, thick, .012)
    geo.set(...(own || over), { rust: .6 }).slab(left, tall + .04, 0, right, fullHeight, thick, .012)
    geo.set(CERAMIC, [.93, .92, .88], painted).slab(left - .05, y0 - .09, .02, right + .05, y0, thick + .05, .02)
      .slab(left - .05, tall, .02, right + .05, tall + .09, thick + .05, .02).slab(left - .05, y0, .02, left + .04,
        tall, thick + .045, .02).slab(right - .04, y0, .02, right + .05, tall, thick + .045, .02)
    const was = geo.solid
    geo.solid = false
    for (const [x, width] of [[left + .04, 1], [right - .04, -1]]) {
      for (const [y, height] of [[y0, 1], [tall, -1]]) {
        geo.push().move(x + width * .035, y + height * .035, thick / 2 + .03).rotZ(width * height * -Math.PI / 4).box(
          0,
          0,
          0,
          .15,
          .05,
          thick - .02,
          .01
        )
        geo.pop()
      }
    }
    geo.set(RUBBER, [.2, .2, .2], { rust: 0 })
    for (const y of [y0 + .008, tall - .008]) {
      geo.slab(left + .04, y - .008, .02, right - .04, y + .008, .05, 0)
    }
    for (const x of [left + .048, right - .048]) geo.slab(x - .008, y0, .02, x + .008, tall, .05, 0)
    geo.set(CERAMIC, [.93, .92, .88], painted).slab(hole.along - .018, y0, .015, hole.along + .018, tall, .07, .006)
    if (!corr) {
      const roll = dice.random()
      const lower = roll < .5 ? 0 : roll < .8 ? dice.between(.12, .45) : dice.between(.6, 1)
      const slats = Math.round((tall - y0) / .05)
      const count = Math.max(2, Math.round(slats * lower))
      const tilt = dice.between(.2, 1.1)
      const skew = dice.chance(.25) ? dice.between(-.05, .05) : 0
      const firstIndex = geo.indexCount
      geo.set(STEEL, [1.25, 1.22, 1.1], { rust: .3 }).slab(left + .05, tall - .035, thick + .05, right - .05,
        tall + .005, thick + .09, .005)
      for (let i = 0; i < count; i++) {
        const y = tall - .05 - i * (lower < .1 ? .009 : .05)
        geo.push().move(hole.along, y, thick + .07).rotZ(skew * i / slats * 2).rotX(lower < .1 ? 0 : tilt)
        geo.quad([-hole.width / 2 + .06, 0, -.022], [-hole.width / 2 + .06, 0, .022], [hole.width / 2 - .06, 0, .022], [
          hole.width / 2 - .06,
          0,
          -.022
        ], [0, 1, 0]).quad([-hole.width / 2 + .06, -.001, .022], [
          -hole.width / 2 + .06,
          -.001,
          -.022
        ], [hole.width / 2 - .06, -.001, -.022], [hole.width / 2 - .06, -.001, .022], [0, -1, 0])
        geo.pop()
      }
      if (lower > .3) glass.blind = [firstIndex, geo.indexCount]
      geo.solid = was
      if (lower < .5) surfs.push(geo.point([hole.along - .5, y0 + .005, thick * .6]))
      return
    }
    geo.solid = was
    return
  }
  if (hole.port) {
    return viewport({ geo, thick, height: fullHeight, tint: wallTint, accent, surf: pos => surfs.push(geo.point(pos)) },
      hole)
  }
  const left = hole.along - hole.width / 2
  const width = hole.along + hole.width / 2
  const y0 = hole.y0
  const top = y0 + hole.height - (y0 ? .6 : 0)
  if (y0) {
    geo.set(PANEL, wallTint, { rust: .6 }).slab(left, 0, 0, width, y0, thick + .25, .03)
    geo.hit(hole.along, fullHeight / 2, thick / 2, hole.width, fullHeight, thick + .2)
  }
  geo.set(PANEL, accent, { rust: .75 }).slab(left, top, 0, width, fullHeight, thick + .1, .02)
  const count = Math.round(hole.width / (room.space ? 1.7 : 3.6))
  for (let i = 0; i <= count; i++) {
    const x = left + i * hole.width / count
    geo.set(STEEL, [.9, .88, .85], { rust: .8, grow: .16 }).slab(x - .07, y0, -.05, x + .07, top, thick + .16, .03)
  }
}
