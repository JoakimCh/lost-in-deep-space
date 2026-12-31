// The big air: round tunnels, some to walk in and some to crawl in (airBig() in plan.js), running past several sections
// at the edge of the streets, and the fans that stand in them.
// Where they run is ductAt() in plan.js; the fan blades themselves are doors of kind 'fan' (doors.js, world.js), so
// that one can stop them. A small one then swings aside; a big one is stepped through.
import { MATERIAL } from './geo.js'
import { secX, secZ } from './core.js'
import { text } from './signs.js'
import { nameOf, sectionName } from './plan.js'
import { rim, guard } from './vents.js'
import { lair } from './lair.js'
import { diceFor, numberOf } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { PANEL, STEEL, GRATE, RUBBER, LAMP, GLOW, CERAMIC, LEAF, DIRT, PAPER } = MATERIAL
const DARK = [.34, .35, .37]
const SMOOTH = { rust: .06, grow: .03, variant: 2 }
// small and big: the tunnel's inside, and the middle of a fan
export const TUBE = [{ radius: .74, y: .62, top: 1.36 }, { radius: 1.62, y: 1.42, top: 3.04 }]
export const FAN = [{ radius: .58, y: .64 }, { radius: 1.47, y: 1.55 }]
const LIT = variant => ({ rust: 0, grow: 0, variant })

// A sheet with a round hole in it, in a square opening.
export function collar(geo, along, z, width, height, radius, y) {
  const count = 40
  geo.set(STEEL, [.95, .98, 1], { rust: .3, grow: .2 })
  const out = angle => {
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    const reach = Math.min(width / Math.max(1e-4, Math.abs(cosine)),
      (sine > 0 ? height - y : y) / Math.max(1e-4, Math.abs(sine)))
    return [along + cosine * reach, y + sine * reach, z]
  }
  const on = angle => [along + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z]
  const angles = Array.from({ length: count }, (_, i) => i / count * TAU)
  for (const [x, v] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    angles.push((Math.atan2(v > 0 ? height - y : -y, x * width) + TAU) % TAU)
  }
  angles.sort((a, b) => a - b)
  angles.push(angles[0] + TAU)
  for (let i = 0; i < angles.length - 1; i++) {
    if (angles[i + 1] - angles[i] > 1e-4) {
      geo.quad(on(angles[i]), out(angles[i]), out(angles[i + 1]), on(angles[i + 1]), [0, 0, 1])
    }
  }
}

// The ring round a fan and the sheet that fills the corners of its opening. In a wall: x along it, z out into the room.
export function fanFrame(site, along, z, width, height) {
  const big = width > 1
  const { geo } = site
  const was = geo.solid
  const { radius, y } = FAN[+big]
  const to = big ? .11 : .045
  const radius0 = big ? .018 : .009
  geo.solid = false
  collar(geo, along, z, width, height, radius, y)
  geo.set(PANEL, [1.25, .85, .18], { rust: .5, grow: .2 })
  rim(geo, along, y, 0, z + .07, radius - .01, big ? .075 : .05)
  geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .3 })
  for (let i = 0; i < 12; i++) {
    const angle = (i + .5) / 12 * TAU
    geo.cyl([along + Math.cos(angle) * (radius + to), y + Math.sin(angle) * (radius + to), z], [
      along + Math.cos(angle) * (radius + to),
      y + Math.sin(angle) * (radius + to),
      z + .02
    ], radius0, radius0, 6)
  }
  geo.solid = was
}

// Three broad blades, a hub and a thin ring, round the origin. Between two blades of a big one there is room for
// somebody who stoops.
export function blades(geo, dice, big) {
  if (big) {
    const width = FAN[1].radius - .05
    const layers = 7
    const tint = [1.05, 1.08, 1.1]
    for (let index = 0; index < 3; index++) {
      geo.push().rotZ(index * TAU / 3 + Math.PI / 2)
      for (const side of [1, -1]) {
        geo.set(STEEL, side > 0 ? tint : [.8, .82, .84], { rust: .3, grow: .15 })
        for (let index = 0; index < layers; index++) {
          const pointAt = (innerTo, to) => {
            const x = .16 + (width - .16) * innerTo
            const halfWide = .17 + .3 * Math.sin(Math.min(1, innerTo * 1.15) * 1.9)
            const twist = .75 - innerTo * .42
            return [x, to * halfWide * Math.cos(twist) + .1 * innerTo, to * halfWide * Math.sin(twist) + side * .008]
          }
          const angle = index / layers
          const angle1 = (index + 1) / layers
          const quad = [pointAt(angle, -1), pointAt(angle1, -1), pointAt(angle1, 1), pointAt(angle, 1)]
          geo.quad(...(side > 0 ? quad : quad.reverse()))
        }
      }
      geo.set(PANEL, [1.25, .85, .18], { rust: .4 }).slab(width - .1, -.2, -.1, width - .07, .42, .1, .004)
      geo.pop()
    }
    geo.set(STEEL, DARK, { rust: .4 }).cyl([0, 0, -.2], [0, 0, .2], .24, .24, 26)
    for (const side of [-1, 1]) {
      geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .2 }).cyl([0, 0, side * .2], [0, 0, side * .3], .2, .06, 26)
    }
    return
  }
  const radius = FAN[0].radius - .05
  const layers = 6
  const tint = [1.05, 1.08, 1.1]
  for (let index = 0; index < 3; index++) {
    geo.push().rotZ(index * TAU / 3 + Math.PI / 2)
    for (const side of [1, -1]) {
      geo.set(STEEL, side > 0 ? tint : [.8, .82, .84], { rust: .3, grow: .15 })
      for (let index = 0; index < layers; index++) {
        const pointAt = (innerTo, to) => {
          const x = .06 + (radius - .06) * innerTo
          const halfWide = .07 + .14 * Math.sin(Math.min(1, innerTo * 1.15) * 1.9)
          const twist = .7 - innerTo * .4
          return [x, to * halfWide * Math.cos(twist) + .04 * innerTo, to * halfWide * Math.sin(twist) + side * .004]
        }
        const angle = index / layers
        const angle1 = (index + 1) / layers
        const quad = [pointAt(angle, -1), pointAt(angle1, -1), pointAt(angle1, 1), pointAt(angle, 1)]
        geo.quad(...(side > 0 ? quad : quad.reverse()))
      }
    }
    geo.pop()
  }
  geo.set(STEEL, DARK, { rust: .4 }).cyl([0, 0, -.07], [0, 0, .07], .1, .1, 22)
  for (const side of [-1, 1]) {
    geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .2 }).cyl([0, 0, side * .07], [0, 0, side * .1], .08, .02, 22)
  }
  geo.set(PANEL, [1.25, .85, .18], { rust: .4 })
  geo.tube(
    Array.from({ length: 37 },
      (_, i) => [Math.cos(i * TAU / 36) * (radius + .025), Math.sin(i * TAU / 36) * (radius + .025), 0]),
    .014,
    6
  )
}

export function fanSwitch(site, u, z, dead, y = 1.3) { // the box on the wall beside it
  const { geo } = site
  const was = geo.solid
  geo.solid = false
  geo.push().move(u, y, z)
  geo.set(PANEL, [1.25, .85, .18], { rust: .4 }).slab(-.12, -.2, 0, .12, .2, .1, .02)
  geo.set(STEEL, DARK).cyl([0, -.04, .1], [0, -.04, .115], .075, .075, 20)
  geo.set(CERAMIC, [.8, .12, .06], SMOOTH).cyl([0, -.04, .11], [0, -.04, .15], .05, .045, 18)
  geo.set(dead ? RUBBER : GLOW, dead ? DARK : [.1, .9, .4], LIT(dead ? 0 : 1)).blob(0, .12, .1, .022, .022, .014, 8, 0)
  geo.pop()
  geo.solid = was
}

// kit: { site, geo, room, width, depth, sides, inWall, wall, cond, live }. A length of tunnel along x; the hull of the
// section is behind z1.
export function tunnel(kit) {
  const { site, geo, room, width: roomWidth, depth: roomDepth, sides, inWall, wall, cond } = kit
  const dice = diceFor('tunnel', room.seed)
  geo.own(dice, site)
  const big = room.big
  const bySize = (small, large) => big ? large : small
  const { radius, y: farY, top } = TUBE[+!!big]
  const reach = roomDepth / 2
  const floorAngle = Math.asin(-farY / radius)
  const ventAngle = Math.asin((1.16 - farY) / radius)
  const at = (x, angle) => [x, farY + Math.sin(angle) * radius, reach + Math.cos(angle) * radius]
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const grime = { kept: 0, worn: .35, green: .5, foul: .9 }[cond]
  const skin = { rust: .15 + grime * .8, grow: grime }
  const clean = cond === 'kept' || cond === 'worn'
  const through = side => sides[side].find(hole => hole.kind === 'duct' || hole.kind === 'fan')
  const x0 = through('x0') ? 0 : .5
  const x1 = through('x1') ? roomWidth : roomWidth - .5
  const holes = sides.z0.map(hole => ({ ...hole, left: hole.along - hole.width / 2, right: hole.along + hole.width / 2,
    y: Math.min(hole.height, top - .001) })
  )
  const left = dice.random() < .55
    ? [dice.between(x0 + 1.5, x1 - 1.5), .02, reach + dice.pick([-1, 1]) * bySize(.2, .5)]
    : null
  const count = geo.low ? 10 : 12
  const right = Array.from({ length: count + 1 }, (_, i) => floorAngle + (Math.PI / 2 - floorAngle) * i / count)
  const angles = [...right, ...right.map(angle => Math.PI - angle), Math.PI - ventAngle].sort((one, other) =>
    one - other
  ).filter((angle, i, order) => !i || angle - order[i - 1] > 1e-3)
  const ends = [x0, x1]
  for (let x = 2; x < roomWidth; x += 2) ends.push(x)
  for (const hole of holes) ends.push(hole.left, hole.right)
  ends.sort((a, b) => a - b)
  const shell0 = geo.vertexCount
  for (let i = 0; i < ends.length - 1; i++) {
    if (ends[i + 1] - ends[i] > .01) {
      const from = ends[i]
      const to = ends[i + 1]
      const hole = holes.find(hole => from > hole.left - .01 && to < hole.right + .01)
      const plate = Math.floor(from / 2)
      const v = .9 + .2 * ((numberOf('tunnel plate', room.seed, plate) >>> 4) % 100) / 100
      clean
        ? geo.set(CERAMIC, [.6 * v, .64 * v, .66 * v], { rust: grime * .3, grow: grime * .4, variant: 4 })
        : geo.set(STEEL, [1.2 * v, 1.22 * v, 1.22 * v], skin)
      for (let j = 0; j < angles.length - 1; j++) {
        const turn = angles[j]
        const angle = angles[j + 1]
        if (hole && turn > Math.PI / 2 - .01 && farY + Math.sin((turn + angle) / 2) * radius < hole.y) continue
        const vertexCount = geo.vertexCount
        const pointAt = angle => [0, -Math.sin(angle), -Math.cos(angle)]
        geo.vertex(at(from, turn), pointAt(turn), from, turn * radius)
        geo.vertex(at(to, turn), pointAt(turn), to, turn * radius)
        geo.vertex(at(to, angle), pointAt(angle), to, angle * radius)
        geo.vertex(at(from, angle), pointAt(angle), from, angle * radius)
        geo.tri(vertexCount, vertexCount + 2, vertexCount + 1)
        geo.tri(vertexCount, vertexCount + 3, vertexCount + 2)
      }
    }
  }
  {
    const halfWide = Math.cos(floorAngle) * radius
    geo.set(GRATE, [.8, .82, .84], { rust: .2 + grime * .6, grow: grime }).quad([x0, 0, reach + halfWide], [x1, 0,
      reach + halfWide], [x1, 0, reach - halfWide], [x0, 0, reach - halfWide], [0, 1, 0])
    geo.hit(roomWidth / 2, -.15, reach, roomWidth, .3, roomDepth)
  }
  const ribs = []
  for (let x = 2; x < roomWidth; x += 2) ribs.push(x)
  geo.set(clean ? CERAMIC : STEEL, clean ? [.42, .43, .42] : [.7, .7, .68], { rust: .3 + grime * .5, grow: grime * .4,
    variant: clean ? 4 : 0 })
  for (const rib of ribs) {
    if (!holes.some(hole => rib > hole.left - .08 && rib < hole.right + .08)) {
      for (const width of [-bySize(.03, .05), bySize(.03, .05)]) {
        const order = angles
        for (let i = 0; i < order.length - 1; i++) {
          const u = radius - bySize(.035, .085)
          const pointAt = (x, angle, radius) => [x, farY + Math.sin(angle) * radius, reach + Math.cos(angle) * radius]
          geo.quad(pointAt(rib + width, order[i], radius), pointAt(rib + width, order[i], u),
            pointAt(rib + width, order[i + 1], u), pointAt(rib + width, order[i + 1], radius), [Math.sign(width), 0, 0])
          if (width < 0) {
            geo.quad(pointAt(rib - width, order[i], u), pointAt(rib + width, order[i], u),
              pointAt(rib + width, order[i + 1], u), pointAt(rib - width, order[i + 1], u))
          }
        }
      }
    }
  }
  const shell1 = geo.vertexCount
  seams()
  // moss where the damp runs together: along the bottom, and up the sides in some places and not in others. It passes
  // from one length of tunnel into the next
  if (!clean) {
    for (let corner = shell0; corner < shell1; corner++) {
      const x = geo.pos[corner * 3] + room.cx * 4
      const y = geo.pos[corner * 3 + 1] / top
      const side = geo.pos[corner * 3 + 2] > reach ? 1.7 : 0
      const patchy = .5 + .5 * Math.sin(x * .31 + room.cy + side) * Math.sin(x * .13 + room.cy * 2 + side * 2)
      const low = Math.max(0, 1 - y * 1.5)
      geo.mat[corner * 4 + 2] = 255 * (cond === 'green' ? 1 : .75) *
        Math.min(1, .1 + .26 * patchy * (1 - y * .45) + .17 * low)
    }
  } // dust: a tunnel is cleanest where the air runs fastest, and grey-brown along the bottom
  else {
    for (let corner = shell0; corner < shell1; corner++) {
      const x = geo.pos[corner * 3] + room.cx * 4
      const y = geo.pos[corner * 3 + 1] / top
      const patchy = .5 + .5 * Math.sin(x * .7 + room.cy) * Math.sin(x * .23 + 1)
      const dirt = Math.max(0, 1 - y * (1.5 - patchy * .6)) * (.75 + grime * .5)
      const color = corner * 4
      geo.col[color] *= 1 - dirt * .55
      geo.col[color + 1] *= 1 - dirt * .66
      geo.col[color + 2] *= 1 - dirt * .8
    }
  }
  // what holds it together: a lap joint along every length of plate, bolts round every ring, and a cable pipe that
  // rides on the rings
  function seams() {
    const plateDice = diceFor('tunnel plates', room.seed)
    const dice = geo.dice
    const spotAt = (x, angle, u) => [x, farY + Math.sin(angle) * u, reach + Math.cos(angle) * u]
    const tint = clean ? [.5, .53, .55] : [1, 1, 1]
    geo.dice = plateDice
    const places = [x0, ...ribs.filter(rib => rib > x0 && rib < x1), x1]
    for (let i = 0; i < places.length - 1; i++) {
      const from = places[i]
      const to = places[i + 1]
      const angle0 = plateDice.between(.75, 1.25)
      const angle = bySize(.03, .022)
      const u = radius - bySize(.01, .018)
      const worn = { variant: clean ? 4 : 0, rust: .2 + grime * .6, grow: grime * .3 }
      geo.set(clean ? CERAMIC : STEEL, tint, worn)
      geo.quad(spotAt(to, angle0 - angle, u), spotAt(from, angle0 - angle, u), spotAt(from, angle0 + angle, u),
        spotAt(to, angle0 + angle, u), [0, -Math.sin(angle0), -Math.cos(angle0)])
      geo.quad(spotAt(from, angle0 - angle, u), spotAt(to, angle0 - angle, u),
        spotAt(to, angle0 - angle, radius + .002), spotAt(from, angle0 - angle, radius + .002), [0, -Math.cos(angle0),
        Math.sin(angle0)])
      geo.set(STEEL, [.6, .6, .6], { rust: .3 + grime * .5, grow: 0 })
      const layers = bySize(5, 7)
      for (let index = 0; index < layers; index++) {
        const x = from + (to - from) * (index + .5) / layers
        geo.cyl(spotAt(x, angle0, u + .002), spotAt(x, angle0, u - .006), .011, .008, 6)
      }
    }
    geo.set(STEEL, [.7, .7, .7], { rust: .3 + grime * .5, grow: 0 })
    const deep = bySize(.035, .085)
    const layers = bySize(9, 13)
    for (const rib of ribs) {
      for (let index = 0; index <= layers; index++) {
        const angle = floorAngle + .12 + (Math.PI - 2 * floorAngle - .24) * index / layers
        const u = radius - deep
        if (Math.abs(angle - Math.PI / 2) < .1 || holes.some(hole => rib > hole.left - .08 && rib < hole.right + .08)) {
          continue
        }
        geo.cyl(spotAt(rib, angle, u + .012), spotAt(rib, angle, u - bySize(.006, .011)), bySize(.01, .017),
          bySize(.009, .015), 6)
      }
    }
    // a plate for looking behind the wall; not where the signs are
    for (let i = 0; i < places.length - 1; i++) {
      const from = places[i]
      const to = places[i + 1]
      const roll = plateDice.random()
      const first = plateDice.between(-.3, -.12)
      const u = radius - bySize(.014, .024)
      const wide = bySize(.26, .4)
      const width = (from + to) / 2 + plateDice.between(-.2, .2)
      const last = first + bySize(.62, .5)
      const v = plateDice.between(.9, 1.1)
      if (roll > .4 || to - from < 1.4 || i === 1 || i === places.length - 3) continue
      const layers = 5
      const worn = { rust: .15 + grime * .5, grow: grime * .2 }
      for (let index = 0; index < layers; index++) {
        const bearing = first + (last - first) * index / layers
        const turn = first + (last - first) * (index + 1) / layers
        const vertexCount = geo.vertexCount
        const pointAt = angle => [0, -Math.sin(angle), -Math.cos(angle)]
        geo.set(STEEL, clean ? [1.2 * v, 1.21 * v, 1.22 * v] : [.78 * v, .8 * v, .8 * v], worn)
        for (const [x, angle] of [[width - wide, bearing], [width + wide, bearing], [width + wide, turn], [width - wide,
          turn]])
        {
          geo.vertex(spotAt(x, angle, u), pointAt(angle), x, angle * radius)
        }
        geo.tri(vertexCount, vertexCount + 2, vertexCount + 1)
        geo.tri(vertexCount, vertexCount + 3, vertexCount + 2)
        geo.set(RUBBER, [.12, .12, .12], { rust: 0 })
        for (const side of [-1, 1]) {
          const quad = [spotAt(width + side * wide, bearing, u), spotAt(width + side * wide, turn, u),
            spotAt(width + side * wide, turn, radius), spotAt(width + side * wide, bearing, radius)]
          geo.quad(...(side > 0 ? quad : quad.reverse()), [side, 0, 0])
        }
      }
      geo.set(STEEL, [.45, .45, .45], { rust: .3, grow: 0 })
      for (const x of [-wide + .04, 0, wide - .04]) {
        for (const angle of [first + .03 / radius, last - .03 / radius]) {
          geo.cyl(spotAt(width + x, angle, u + .002), spotAt(width + x, angle, u - .006), .012, .01, 6)
        }
      }
    }
    {
      const angle = .44
      const radius0 = bySize(.012, .024)
      const u = radius - deep - radius0 - .004
      geo.set(CERAMIC, [.2, .21, .22], { variant: 4, rust: .3 + grime * .4, grow: grime * .2 }).cyl(
        spotAt(x0, angle, u),
        spotAt(x1, angle, u),
        radius0,
        radius0,
        9,
        false
      )
      geo.set(STEEL, [.9, .9, .9], { rust: .4, grow: 0 })
      for (const rib of ribs) {
        geo.cyl(spotAt(rib - bySize(.014, .022), angle, u), spotAt(rib + bySize(.014, .022), angle, u), radius0 * 1.3,
          radius0 * 1.3, 9)
      }
    }
    geo.dice = dice
  }
  for (const hole of holes) { // the short way from the tube to the wall behind it
    const above = angles.filter(angle =>
      angle >= Math.PI / 2 - .001 && farY + Math.sin(angle) * radius <= hole.y + .002
    ).sort((a, b) => Math.sin(a) - Math.sin(b)).map(angle => at(0, angle))
    if (above.at(-1)?.[1] < hole.y - .002) above.push([0, hole.y, hole.kind === 'fan' ? reach : above.at(-1)[2]])
    clean
      ? geo.set(CERAMIC, [.5, .54, .56], { rust: grime * .3, grow: grime * .4, variant: 4 })
      : geo.set(STEEL, [.95, .97, 1], skin)
    for (let i = 0; i < above.length - 1; i++) {
      const [, y0, z0] = above[i]
      const [, y1, z1] = above[i + 1]
      geo.quad([hole.left, y0, z0], [hole.left, y0, 0], [hole.left, y1, 0], [hole.left, y1, z1], [1, 0, 0])
      geo.quad([hole.right, y0, 0], [hole.right, y0, z0], [hole.right, y1, z1], [hole.right, y1, 0], [-1, 0, 0])
    }
    geo.quad([hole.left, 0, above[0][2]], [hole.right, 0, above[0][2]], [hole.right, 0, 0], [hole.left, 0, 0], [0, 1,
      0])
    const z1 = above.at(-1)[2]
    geo.quad([hole.left, hole.y, 0], [hole.right, hole.y, 0], [hole.right, hole.y, z1], [hole.left, hole.y, z1], [0, -1,
      0])
    if (hole.kind === 'fan') {
      fanFrame(site, hole.along, .06, hole.width / 2, hole.height)
      if (hole.along + hole.width / 2 + .5 < roomWidth)
        fanSwitch(site, hole.right + .32, reach - radius + .03, hole.dead, bySize(.75, 1.3))
    } else {
      geo.set(PANEL, [1.25, .85, .18], { rust: .4, grow: .2 })
      for (const x of [hole.left - .02, hole.right + .02]) geo.tube(above.map(from => [x, from[1], from[2]]), .02, 6)
      geo.cyl([hole.left - .02, hole.y + .012, z1], [hole.right + .02, hole.y + .012, z1], .02, .02, 8)
      const name = hole.to && (hole.to.sealed ? 'NO ENTRY' : nameOf(hole.to))
      if (name && big) {
        text(geo, name, hole.along, 1.42, reach - radius + .05, .16, [.9, .9, .86], { ink: 1, width: .9 })
      } else if (name) {
        text(geo, name, hole.right + .12 + name.length * .029 + .04 > roomWidth - .7 - name.length * .029
          ? hole.left - .14 - name.length * .029
          : hole.right + .14 + name.length * .029, .7, reach - radius + .02, .11, [.9, .9, .86], { ink: 1 })
      }
    }
  }
  for (const side of ['x0', 'x1']) {
    const hole = through(side)
    if (!hole) {
      wall(side)
      if (!sides[side].length) {
        inWall(side, () => {
          geo.solid = false
          geo.set(RUBBER, [.12, .12, .13]).cyl([reach, farY, .5], [reach, farY, .515], bySize(.6, 1.25),
            bySize(.6, 1.25), 34)
          geo.set(STEEL, [1, 1, 1], skin)
          rim(geo, reach, farY, .5, .56, bySize(.6, 1.25), .06)
          guard(geo, reach, farY, .55, bySize(.6, 1.25), bySize(6, 8))
        })
      }
    } else if (hole.kind === 'fan') {
      inWall(side, () => {
        geo.solid = false
        fanFrame(site, reach, .06, bySize(.76, 1.62), bySize(1.37, 3.05))
      })
      inWall('z1', len =>
        fanSwitch(site, side === 'x1' ? .55 : len - .55, reach - radius + .03, hole.dead, bySize(.75, 1.3)))
    }
  }
  // the parts of the shell that stop a shoulder
  {
    const depth = bySize(reach - radius + .06, .84)
    const height = bySize(1.5, 3)
    const box = (angle, angle0, y0 = 0) =>
      angle0 - angle > .01 &&
      geo.hit((angle + angle0) / 2, (y0 + height) / 2, depth / 2, angle0 - angle, height - y0, depth)
    geo.solid = true
    geo.hit(roomWidth / 2, height / 2, roomDepth - depth / 2, roomWidth, height, depth)
    let u = 0
    for (const hole of [...holes].sort((one, other) => one.left - other.left)) {
      box(u, hole.left)
      if (hole.kind !== 'fan') box(hole.left, hole.right, hole.y)
      u = hole.right
    }
    box(u, roomWidth)
    geo.hit(roomWidth / 2, bySize(1.6, 3.12), reach, roomWidth, bySize(.46, .16), roomDepth)
    geo.solid = false
  }
  // where am I: the section, and which way the others are
  const col = [.93, .62, .1]
  const mid = ribs.length > 2 ? [ribs[0] + 1, ribs.at(-1) - 1] : [roomWidth / 2]
  for (const x of mid) {
    inWall('z1', () => {
      const u = roomWidth - x
      text(geo, sectionName(sx, room.cy, sz), u, bySize(.74, 1.62), reach - radius + bySize(.03, .05), bySize(.13, .22),
        [.12, .13, .14], {
        width: bySize(.95, 1.5)
      })
    })
  }
  // light, if somebody left it on
  // the shapes above draw more on a computer than on a phone
  geo.dice = site.dice = diceFor('tunnel lamp', room.seed)
  for (let x = 1; x < roomWidth; x += 4) {
    const variant = site.lampState(kit.live ? 1 : .5)
    const on = variant > 0
    const radius = bySize(.045, .09)
    const radius0 = bySize(.022, .045)
    geo.dice = site.dice = diceFor('tunnel lamp piece', room.seed, x)
    geo.set(STEEL, DARK, skin).cyl([x - .3, top - .01, reach], [x + .3, top - .01, reach], radius, radius, 12)
    geo.set(on ? LAMP : CERAMIC, on ? [.8, .92, 1] : [.4, .42, .44], on ? LIT(variant) : SMOOTH).cyl([x - .24,
      top - radius, reach], [
      x + .24,
      top - radius,
      reach
    ], radius0, radius0, 12)
    if (on) site.lamp([x, top - .2, reach], bySize([.4, .48, .56], [.62, .74, .85]), variant, bySize(6.5, 8))
  }
  // seen from the fan room, through the blades
  for (const hole of holes) {
    if (hole.kind === 'fan') {
      geo.dice = site.dice = diceFor('fan lamp', room.seed)
      const variant = site.lampState(.8)
      const on = variant > 0
      const halfWide = reach + radius - bySize(.1, .3)
      const y = bySize(.9, 2.25)
      const radius0 = bySize(.09, .16)
      geo.set(STEEL, DARK).cyl([hole.along, y, halfWide - .02], [hole.along, y, halfWide + radius0 * .8], radius0 * 1.2,
        radius0, 20)
      geo.set(on ? LAMP : CERAMIC, on ? [1, .72, .38] : [.4, .4, .38], on ? LIT(variant) : SMOOTH).cyl([hole.along, y,
        halfWide - .03], [hole.along, y, halfWide - .02], radius0, radius0, 20)
      if (on)
        site.lamp([hole.along, y - .08, halfWide - .22], bySize([1.1, .74, .38], [1.5, 1, .52]), variant, bySize(8, 11))
    }
  }
  geo.dice = site.dice = diceFor('blown in', room.seed)
  // what the air has carried here and dropped
  for (let i = Math.round(roomWidth * 1.1); i--;) {
    const x = dice.between(x0 + .1, x1 - .1)
    const depth = dice.random() < .7
      ? dice.pick([-1, 1]) * dice.between(bySize(.2, .45), bySize(.36, .74))
      : dice.between(-bySize(.35, .7), bySize(.35, .7))
    const kind = dice.whole(0, 5)
    const length = dice.between(.04, .1)
    geo.push().move(x, .012, reach + depth).rotY(dice.between(0, 6.3))
    if (kind < 3) {
      geo.set(LEAF, dice.pick([[.7, .45, .15], [.55, .3, .12], [.5, .55, .2]]), { rust: dice.random() }).leaf([0, 0, 0],
        [1, .12, 0], length, length * .55, .3, 2, .3)
    } else if (kind === 3) {
      geo.set(PAPER, [.9, .87, .78], { variant: dice.whole(0, 2), rust: 0 }).box(0, 0, 0, .15, .003, .2, .001)
    } else {
      geo.set(DIRT, [.7, .68, .64], { grow: .3 }).blob(0, 0, 0, length * 1.4, .012, length, 7, .3)
    }
    geo.pop()
  }
  if (left) site.surf(left)
  const sheets = room.web
    ? lair(kit, diceFor('lair', room.seed), { radius, centerY: farY, middle: reach, top, at })
    : []
  site.airs.push({ kind: 'draft', pos: geo.point([roomWidth / 2, .7, reach]), on: 1 })
  geo.back()
  return sheets
}
