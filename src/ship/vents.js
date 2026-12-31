// The ship breathing: ducts under the ceilings, outlets with a ribbon tied to them, and the machines that push it all
// along.
// Everything here belongs to the ship: sheet metal and white housings, that age with the room they are in (CERAMIC with
// ex 4). game/air.js moves the ribbons and makes the sound.
import { MATERIAL, curve } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { planned, airInto, outlet } from './pipes.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'
import { neverIn } from '../rooms/index.js'

const { STEEL, RUBBER, LAMP, GLOW, CERAMIC } = MATERIAL
const NEVER = neverIn('outlets')
const WORN = { rust: .5, grow: .36 }
const SPUN = { rust: .5, grow: 0 }
const ZINC = [1.35, 1.38, 1.4]
const SHELL = [.93, .93, .9]
const STATE = { ...WORN, variant: 4 }
const DARK = [.3, .31, .33]

// Blades of length `radius` round the z axis at [x, y, z]
function rotor(site, x, y, z, radius, blades, v, tint = [1.1, 1.1, 1.08]) {
  const { geo } = site
  site.turning([x, y, z], () => {
    geo.set(STEEL, tint, SPUN)
    for (let i = 0; i < blades; i++) {
      geo.push().move(x, y, z).rotZ(i * TAU / blades)
      geo.push().move(radius * .56, 0, 0).rotX(.55)
      geo.box(0, 0, 0, radius * .8, radius * .34, .014, .005)
      geo.pop()
      geo.pop()
    }
    geo.cyl([x, y, z - .05], [x, y, z + .07], radius * .17, radius * .12, 16)
  }, 'z', v)
}

export function guard(geo, x, y, z, radius, rings) {
  geo.set(STEEL, ZINC, WORN)
  for (let index = 0; index < (geo.low ? Math.ceil(rings / 2) : rings); index++) {
    const placed = radius * (index + 1) / (geo.low ? Math.ceil(rings / 2) : rings)
    const points = []
    for (let i = 0; i <= 26; i++) {
      points.push([x + Math.cos(i * TAU / 26) * placed, y + Math.sin(i * TAU / 26) * placed, z])
    }
    geo.tube(points, .006, 4)
  }
  for (let i = 0; i < 3; i++) {
    const from = i * TAU / 6 + .2
    geo.cyl([x + Math.cos(from) * radius, y + Math.sin(from) * radius, z], [x - Math.cos(from) * radius,
      y - Math.sin(from) * radius, z], .009, .009, 5, false)
  }
}

export const rim = (geo, x, y, z0, z1, radius, at) => {
  geo.push().move(x, y, z0).rotX(Math.PI / 2)
  geo.lathe(0, 0, 0, [[radius, 0], [radius, z1 - z0], [radius + at, z1 - z0], [radius + at, 0]], 34)
  geo.pop()
}

const flex = (geo, pts, radius) => {
  geo.set(STEEL, ZINC, WORN)
  const points = curve(pts, geo.low ? 14 : 22)
  geo.tube(points, radius, 12)
  for (let i = 1; i < points.length - 1; i += 2) {
    const start = points[i]
    const next = points[i + 1]
    const handle = next.map((v, index) => (v - start[index]) * .25)
    geo.cyl(start, start.map((v, index) => v + handle[index]), radius * 1.06, radius * 1.06, 12, false)
  }
}

Object.assign(PROPS, alone({
  // the same, against a wall
  airbox(site) {
    site.geo.push().move(0, 0, .64)
    PROPS.handler(site, 1)
    site.geo.pop()
  },
  // the thing that moves the air for a whole section: white, humming, looked after
  handler(site, wall = 0) {
    const { geo, dice, height: roomHeight } = site
    const on = site.lampState(.75) > 0
    const lost = dice.between(-.8, .8)
    geo.set(CERAMIC, SHELL, STATE).slab(-1.25, .12, -.55, 1.25, 1.75, .55, .05)
    geo.hit(0, .9, 0, 2.5, 1.8, 1.1)
    geo.solid = false
    geo.set(RUBBER, [.4, .4, .42], WORN).slab(-1.18, 0, -.48, 1.18, .13, .48, .01)
    geo.set(CERAMIC, [.95, .5, .06], STATE).slab(-1.253, .3, -.553, 1.253, .325, .553, .002)
    for (const x of [-.66, .66]) {
      geo.set(RUBBER, [.14, .14, .15], SPUN).cyl([x, 1.0, .53], [x, 1.0, .556], .48, .48, 30)
      geo.set(STEEL, DARK, WORN)
      rim(geo, x, 1, .54, .64, .48, .045)
      if (on) {
        geo.set(GLOW, [.2, .5, .52], { rust: 0, grow: 0, variant: 1 })
      } else {
        geo.set(RUBBER, [.2, .2, .2], WORN)
      }
      rim(geo, x, 1, .55, .562, .4, .02)
      rotor(site, x, 1, .59, .45, 5, x > 0 ? 34 : -34)
      guard(geo, x, 1, .635, .47, 5)
    }
    // filter drawers
    for (let i = 0; i < 4; i++) {
      const x = -.93 + i * .62
      geo.set(CERAMIC, [.8, .82, .82], STATE).slab(x - .28, .42, -.575, x + .28, 1.55, -.55, .01)
      geo.set(STEEL, DARK, WORN).slab(x - .1, .95, -.6, x + .1, .98, -.575, .005)
    }
    geo.set(on ? LAMP : RUBBER, on ? [.4, 1, .6] : [.2, .2, .2], { ...WORN, variant: on ? 1 : 0 }).slab(-1.05, 1.64,
      .55, 1.05, 1.652, .556, 0)
    const top = roomHeight - .22
    for (const side of [-1, 1]) {
      if (wall) {
        flex(geo, [[side * .62, 1.74, 0], [side * .62, 2.15, 0], [side * .5, roomHeight - .5, -.12], [side * .5,
          roomHeight, -.12]], .17)
      } else {
        flex(geo, [[side * .62, 1.74, 0], [side * .62, 2.2, 0], [side * .72, top - .12, .05 * side], [side * 1.2, top,
          .1 * side], [
          side * 1.62,
          top + .02,
          .1 * side
        ], [side * 1.8, roomHeight, .1 * side]], .17)
      }
    }
    geo.set(STEEL, ZINC, WORN)
    for (const side of [-1, 1]) {
      geo.cyl([side * (wall ? .5 : 1.8), roomHeight - .07, wall ? -.12 : .1 * side], [side * (wall ? .5 : 1.8),
        roomHeight, wall ? -.12 : .1 * side], .2, .29, 22)
    }
    geo.set(STEEL, ZINC, WORN)
    for (const side of [-1, 1]) geo.cyl([side * .62, 1.74, 0], [side * .62, 1.82, 0], .24, .2, 22)
    geo.solid = true
    site.airs.push({ kind: 'fan', pos: geo.point([0, 1, .8]), on: on ? 1 : 0, radius: .6 })
    if (on) site.lamp([0, 1.3, 1], [.2, .5, .42], 1, 4)
    site.surf([lost, 1.76, .2])
    site.use('look', [0, 1, .6], { what: on ? 'handler' : 'deadfan', label: 'The air' })
  }
}))

// The outlets of the rooms that pipes.js lays no ducts in (halls and the like): they get theirs here, where the plan
// brings air in. Called after everything else, and it hangs above everybody's head
export function airways({ site, geo, room, width, depth, height, thick, sides, wet }) {
  if (wet || planned(room) || room.den || room.nest || room.space || room.sealed || thick < .15 || height < 2.8 ||
    NEVER.has(room.type))
  {
    return
  }
  const dice = diceFor('vents', room.seed)
  geo.own(dice, site)
  for (const [wall, along] of airInto(room)) {
    outlet({ site, geo, thick, size: [width, depth], sides, dice }, wall, along, Math.min(height - .42, 3))
  }
  geo.back()
}
