// High up in the big halls of the planned ship. Most have a walkway all the way round on every deck, with a ladder down
// (around). Where a crane, a
// screen or a window as high as the hall is in the way, a doorway up there opens onto a balcony with a ladder instead
// (balcony). The great hall is a
// street with trees in it (HALL).
import { placesIn } from '../plan/kiosks.js'
import { kiosk } from './kiosk.js'
import { DECK } from './core.js'
import { MATERIAL } from './geo.js'
import { elder, grass } from './giant.js'
import { diceFor, numberOf } from '../lib/chance.js'
import { those } from '../rooms/index.js'

const { PANEL, STEEL, GRATE, LAMP, DIRT, CERAMIC, TREAD } = MATERIAL
const YEL = [1.2, .85, .2]
const IRON = [1.1, 1.08, 1.02]
const DARK = [.5, .5, .52]
const WORN = { rust: .5, grow: .25 }

// A railing between two places (floor at y): two tubes on posts, a toe board, and something that holds him
export function railing(geo, from, to, y) {
  const distance = Math.hypot(to[0] - from[0], to[1] - from[1])
  const count = Math.max(1, Math.round(distance / 1.6))
  const solid = geo.solid
  const at = share => [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]
  const low = geo.low ? 6 : 8
  geo.solid = false
  geo.set(STEEL, IRON, WORN)
  for (const place of [.55, 1.05]) {
    geo.cyl([from[0], y + place, from[1]], [to[0], y + place, to[1]], place > 1 ? .024 : .015, place > 1 ? .024 : .015,
      low)
  }
  for (let i = 0; i <= count; i++) {
    const point = at(i / count)
    geo.cyl([point[0], y - .02, point[1]], [point[0], y + 1.05, point[1]], .02, .02, low)
  }
  geo.set(PANEL, YEL, WORN).slab(Math.min(from[0], to[0]) - .008, y, Math.min(from[1], to[1]) - .008,
    Math.max(from[0], to[0]) + .008, y + .1, Math.max(from[1], to[1]) + .008, 0)
  geo.solid = solid
  geo.hit((from[0] + to[0]) / 2, y + .55, (from[1] + to[1]) / 2, Math.abs(to[0] - from[0]) + .05, 1.1,
    Math.abs(to[1] - from[1]) + .05)
}

// In the frame of a wall: u along it, y up, z out into the hall. A floor hung from brackets
function shelf(geo, u0, u1, y, thick, deep) {
  geo.set(GRATE, [.9, .9, .9], { rust: .6, grow: .2 }).slab(u0, y - .05, thick, u1, y, thick + deep, .004)
  geo.set(STEEL, [.75, .75, .75], { rust: .6 }).slab(u0, y - .2, thick + deep - .06, u1, y - .05, thick + deep, .01)
  geo.hit((u0 + u1) / 2, y - .1, thick + deep / 2, u1 - u0, .2, deep)
  const solid = geo.solid
  geo.solid = false
  for (let u = u0 + .3, count = Math.max(1, Math.round((u1 - u0 - .6) / 3)), i = 0; i <= count; i++) {
    const x = u + (u1 - u0 - .6) * i / count
    geo.slab(x - .04, y - .2, thick, x + .04, y - .05, thick + deep, .01)
    geo.tube([[x, y - .95, thick], [x, y - .2, thick + deep - .1]], .032, 7)
  }
  geo.solid = solid
}

const DEEP = 1.35

// hole: the doorway { along, width, bottom: decks above the floor }. free: which way along the wall there is room for
// the ladder, 1 or
// -1
export function balcony(site, hole, thick, dir) {
  const { geo } = site
  const y = hole.bottom * DECK
  const wide = 1.05
  const from = hole.along - dir * wide
  const to = hole.along + dir * 1.9
  const u0 = Math.min(from, to)
  const u1 = Math.max(from, to)
  const x = to + dir * .02
  const z = thick + DEEP / 2
  const radius = .24
  shelf(geo, u0, u1, y, thick, DEEP)
  railing(geo, [u0, thick + DEEP - .03], [u1, thick + DEEP - .03], y)
  railing(geo, [from, thick], [from, thick + DEEP - .03], y)
  // a gap where the ladder is
  for (const index of [thick + .02, z + .42]) {
    railing(geo, [to, index], [to, index === thick + .02 ? z - .42 : thick + DEEP - .03], y)
  }
  const solid = geo.solid
  const worn = { rust: .7, grow: .3 }
  const width = x + dir * .06
  geo.solid = false
  geo.set(PANEL, YEL, worn)
  for (const depth of [-radius, radius]) {
    geo.cyl([width, 0, z + depth], [width, y + 1.05, z + depth], .024, .024, 9)
    for (let height = 1.5; height < y - .4; height += 2.2) {
      geo.set(STEEL, DARK, worn).slab(width - .02, height, Math.min(z + depth, thick), width + .02, height + .05,
        z + depth, .002).set(PANEL, YEL, worn)
    }
  }
  for (let index = .3; index < y; index += .3) {
    geo.cyl([width, index, z - radius], [width, index, z + radius], .014, .014, 7, false)
  }
  geo.solid = solid
  // the way up: from the floor, on the far side of the rungs, and over the edge onto the grating
  const far = width + dir * .42
  const line = [[far + dir * .1, 0, z], [far, .3, z], [far, y - .1, z], [to - dir * .45, y, z]].map(pos =>
    geo.point(pos)
  )
  site.use('ladder', [width, 1.2, z], { up: 1, down: 0, ups: line, to: hole.bottom })
  site.use('ladder', [width, y + .7, z], { up: 0, down: 1, downs: line, to: 0 })
  // a bar across the gap, so that he does not walk off the edge by mistake
  geo.solid = false
  geo.set(PANEL, YEL, worn).cyl([to, y + .95, z - .42], [to, y + .95, z + .42], .018, .018, 8)
  geo.solid = solid
  geo.hit(to, y + .5, z, .05, 1, .84)
  const variant = site.lampState(.8)
  geo.solid = false
  geo.set(STEEL, DARK, WORN).slab(hole.along - .3, y + 2.5, thick, hole.along + .3, y + 2.56, thick + .2, .01)
  geo.set(LAMP, variant ? [1, .84, .58] : [.09, .08, .07], { rust: 0, grow: 0, variant }).slab(hole.along - .26,
    y + 2.485, thick + .04, hole.along + .26, y + 2.5, thick + .17, 0)
  geo.solid = solid
  if (variant) site.lamp([hole.along, y + 2.35, thick + .5], [3, 2.4, 1.6], variant, 9)
  // what has to stay clear at its foot
  return [Math.min(to, far) - .4, 0, thick, Math.max(to, far) + .5, 2.2, thick + DEEP]
}

// Walkways round a hall on every deck above its floor. inWall(side, fn(len)): work in the frame of that wall. doors:
// all openings, { z0: [{ u }], ... }.
// Each has one gap for a ladder, where no door is on any deck. Hands back the floor that has to stay free at the foot
// of the lowest ladder.
export const RING = those('ring')

export function around(site, { width: roomWidth, depth: roomDepth, thick: wallThick, seed, decks, inWall, doors }) {
  const { geo } = site
  const was = geo.dice
  const dice = geo.dice = site.dice = diceFor('gallery', seed)
  const inner = wallThick + DEEP - .03
  const GAP = 1
  const spots = []
  const len = { z0: roomWidth, z1: roomWidth, x0: roomDepth, x1: roomDepth }
  const keep = []
  let last = null
  for (const wall of ['z0', 'z1', 'x0', 'x1']) {
    for (let u = wallThick + DEEP + 1.4; u <= len[wall] - wallThick - DEEP - 1.4; u += .5) {
      if (!doors[wall].some(hole => Math.abs(hole.along - u) < (hole.width || 1.3) / 2 + 1.3)) spots.push([wall, u])
    }
  }
  for (let index = 1; index < decks; index++) {
    const y = index * DECK
    const places = spots.filter(spot => !last || spot[0] !== last[0] || Math.abs(spot[1] - last[1]) > 3)
    const at = places.length ? dice.pick(places) : null
    last = at
    for (const wall of ['z0', 'z1', 'x0', 'x1']) {
      inWall(wall, long => {
        const end = wall[0] === 'z' ? wallThick : wallThick + DEEP
        const bits = at?.[0] === wall ? [[end, at[1] - GAP / 2], [at[1] + GAP / 2, long - end]] : [[end, long - end]]
        for (const [from, to] of bits) {
          shelf(geo, from, to, y, wallThick, DEEP)
          const left = Math.max(from, inner)
          const right = Math.min(to, long - inner)
          if (right > left) railing(geo, [left, inner], [right, inner], y)
        }
        for (let count = Math.max(1, Math.round((long - 4) / 7)), i = 0; i < count; i++) {
          const u = long * (i + .5) / count
          const variant = site.lampState(.6)
          if (at?.[0] === wall && Math.abs(u - at[1]) < 1.2) continue
          geo.solid = false
          geo.set(STEEL, DARK, WORN).slab(u - .42, y - .27, wallThick + .55, u + .42, y - .2, wallThick + .8, .01)
          for (const x of [u - .3, u + .3]) {
            geo.cyl([x, y - .21, wallThick + .675], [x, y - .04, wallThick + .675], .009, .009, 6)
          }
          geo.set(LAMP, variant ? [1, .88, .66] : [.09, .085, .075], { rust: 0, grow: 0, variant }).slab(u - .38,
            y - .278, wallThick + .59, u + .38, y - .27, wallThick + .76, 0)
          geo.solid = true
          if (variant) site.lamp([u, y - .45, wallThick + .7], [3.2, 2.7, 1.9], variant, 9)
        }
        if (at?.[0] !== wall) return
        const u = at[1]
        const from = u - GAP / 2
        const to = u + GAP / 2
        const z = wallThick + DEEP / 2
        const farX = to - .1
        const radius = .24
        const worn = { rust: .7, grow: .3 }
        const y0 = y - DECK
        railing(geo, [from, wallThick], [from, inner], y)
        for (const right of [[wallThick + .02, z - .42], [z + .42, inner]])
          railing(geo, [to, right[0]], [to, right[1]], y)
        geo.solid = false
        geo.set(PANEL, YEL, worn).cyl([to, y + .95, z - .42], [to, y + .95, z + .42], .018, .018, 8)
        for (const place of [-radius, radius])
          geo.cyl([farX, y0, z + place], [farX, y + 1.05, z + place], .024, .024, 9)
        for (let index = .3; index < DECK; index += .3) {
          geo.cyl([farX, y0 + index, z - radius], [farX, y0 + index, z + radius], .014, .014, 7, false)
        }
        geo.solid = true
        geo.hit(to, y + .5, z, .05, 1, .84)
        const far = farX - .4
        const line = [[far - .1, y0, z], [far, y0 + .3, z], [far, y - .1, z], [to + .45, y, z]].map(pos =>
          geo.point(pos)
        )
        site.use('ladder', [farX, y0 + 1.2, z], { up: 1, down: 0, ups: line, to: index })
        site.use('ladder', [farX, y + .7, z], { up: 0, down: 1, downs: line, to: index - 1 })
        if (index === 1) {
          const point = geo.point([from - .5, 0, wallThick])
          const right = geo.point([to + .3, 0, wallThick + DEEP + .3])
          keep.push([Math.min(point[0], right[0]), .1, Math.min(point[2], right[2]), Math.max(point[0], right[0]), 2.2,
            Math.max(point[2], right[2])])
        }
      })
    }
  }
  geo.dice = was
  return keep
}

// A bed with a low wall one can sit on
function bed(kit, x0, x1, z0, z1) {
  const { site, geo, dice } = kit
  const height = .48
  const depth = .16
  geo.set(CERAMIC, [.92, .92, .88], { rust: .1, grow: .35, variant: 4 })
  geo.slab(x0, 0, z0, x1, height, z0 + depth, .03).slab(x0, 0, z1 - depth, x1, height, z1, .03).slab(x0, 0, z0 + depth,
    x0 + depth, height, z1 - depth, .03)
    .slab(x1 - depth, 0, z0 + depth, x1, height, z1 - depth, .03)
  geo.set(DIRT, [.8, .75, .65], { rust: 0, grow: 1 }).slab(x0 + depth, .1, z0 + depth, x1 - depth, height - .08,
    z1 - depth, .03)
  geo.hit((x0 + x1) / 2, height / 2, (z0 + z1) / 2, x1 - x0, height, z1 - z0)
  geo.solid = false
  for (let i = Math.round((x1 - x0) * (z1 - z0) * 2.2); i--;) {
    const x = dice.between(x0 + .3, x1 - .3)
    const z = dice.between(z0 + .3, z1 - .3)
    const size = dice.between(.25, .6)
    const roll = dice.random()
    roll < .8
      ? grass(kit, x, height - .1, z, 11, size)
      : site.plant([x, height - .1, z], size, dice.pick(['fern', 'broad', 'blade']))
  }
  geo.solid = true
  for (const side of [-1, 1]) {
    site.use('seat', [(x0 + x1) / 2, height + .12, side < 0 ? z0 + .1 : z1 - .1], { what: 'gardenseat',
      facing: [0, 0, side] })
  }
}

export const HALL = { // the places down the middle: placesIn() in src/plan/kiosks.js
  atrium(kit) {
    const { site, geo, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, room } = kit
    const dice = site.dice = geo.dice = diceFor('gallery hall', room.seed)
    const total = Math.round(roomHeight / DECK)
    const walkWide = 1.7
    const along = roomWidth >= roomDepth
    const long = along ? roomWidth : roomDepth
    const depth = along ? roomDepth : roomWidth
    geo.push()
    if (!along) geo.move(0, 0, roomDepth).rotY(Math.PI / 2)
    // Walkways
    for (let index = 1; index < total; index++) {
      const y = index * DECK
      geo.set(GRATE, [.95, .95, .95], { rust: .5, grow: .25 })
      for (const [x0, z0, x1, z1] of [[wallThick, wallThick, long - wallThick, wallThick + walkWide], [wallThick,
        depth - wallThick - walkWide, long - wallThick, depth - wallThick], [wallThick, wallThick + walkWide,
        wallThick + walkWide, depth - wallThick - walkWide], [long - wallThick - walkWide, wallThick + walkWide,
        long - wallThick, depth - wallThick - walkWide]])
      {
        geo.set(TREAD, [.9, .9, .88], { rust: .4, grow: .3 }).slab(x0, y - .06, z0, x1, y, z1, .004)
        geo.set(PANEL, [1, .98, .9], { rust: .3, grow: .2 }).slab(x0, y - .24, z0, x1, y - .06, z1, .02)
        geo.hit((x0 + x1) / 2, y - .12, (z0 + z1) / 2, x1 - x0, .24, z1 - z0)
      }
      const edgeAt = wallThick + walkWide - .05
      railing(geo, [edgeAt, edgeAt], [long - edgeAt, edgeAt], y)
      railing(geo, [edgeAt, depth - edgeAt], [long - edgeAt, depth - edgeAt], y)
      railing(geo, [edgeAt, edgeAt], [edgeAt, depth - edgeAt], y)
      railing(geo, [long - edgeAt, edgeAt], [long - edgeAt, depth - edgeAt], y)
      for (let x = 5; x < long - 3; x += 8) {
        for (const end of [0, 1]) {
          const variant = site.lampState(.72)
          const z = end ? depth - wallThick - walkWide / 2 : wallThick + walkWide / 2
          geo.solid = false
          geo.set(LAMP, variant ? [1, .86, .62] : [.09, .085, .075], { rust: 0, grow: 0, variant }).slab(x - .5,
            y - .265, z - .06, x + .5, y - .24, z + .06, 0)
          geo.solid = true
          if (variant && ((x - 5) / 8 + index + end) % 2 === 0) site.lamp([x, y - .4, z], [3.4, 2.8, 1.9], variant, 10)
        }
      }
    }
    // posts that carry it all
    for (let x = 8; x < long - 4; x += 8) {
      for (const z of [wallThick + walkWide - .1, depth - wallThick - walkWide + .1]) {
        geo.set(PANEL, [1, .98, .92], { rust: .35, grow: .35 }).cyl([x, 0, z], [x, roomHeight, z], .13, .13,
          geo.low ? 10 : 16)
        geo.hit(x, roomHeight / 2, z, .28, roomHeight, .28)
      }
    }
    // Beds and trees down the middle, with ways across between them
    const { count, step, at } = placesIn(long)
    for (let i = 0; i < count; i++) {
      const x = at[i]
      const width = Math.min(4.2, step / 2 - 1.6)
      const z = depth / 2
      const sold = room.kiosks?.find(kiosk => kiosk.place === i)
      if (sold) {
        kiosk(kit, sold.sells, x, z, numberOf('kiosk', room.seed, i))
        continue
      }
      bed(kit, x - width, x + width, z - 1.35, z + 1.35)
      geo.solid = false
      if (!(i & 1)) {
        elder(kit, x, z, Math.min(roomHeight - 5, dice.between(9, 13)), 0)
        geo.hit(x, 1.2, z, .5, 2.4, .5)
      }
      geo.solid = true
    }
    for (let i = 0; i <= count; i++) {
      const x = 4 + step * i
      const variant = site.lampState(.85)
      if (i === 0 || i === count) continue
      geo.set(STEEL, DARK, WORN).cyl([x, 0, depth / 2], [x, 2.9, depth / 2], .05, .035, 10)
      geo.hit(x, 1, depth / 2, .16, 2, .16)
      geo.solid = false
      geo.lathe(x, 3.32, depth / 2, [[.03, .16], [.26, 0], [.27, .02], [.03, .2]], 16)
      geo.set(LAMP, variant ? [1, .8, .5] : [.09, .09, .09], { variant }).blob(x, 3.12, depth / 2, .15, .19, .15, 14, 0)
      geo.solid = true
      if (variant) site.lamp([x, 3, depth / 2], [5.2, 4, 2.3], variant, 15)
    }
    // Light from above: long fittings under the ceiling
    for (let i = 0; i < count; i++) {
      const x = 4 + step * (i + .5)
      const variant = i === count >> 1 ? 1 : site.lampState(.7)
      const y = roomHeight - .9
      geo.solid = false
      geo.set(STEEL, DARK, WORN)
      for (const place of [-1.6, 1.6]) {
        geo.cyl([x + place, y + .1, depth / 2], [x + place, roomHeight, depth / 2], .015, .015, 6)
      }
      geo.set(PANEL, [1, 1, .95], { rust: .2 }).slab(x - 2.2, y, depth / 2 - .3, x + 2.2, y + .12, depth / 2 + .3, .03)
      geo.set(LAMP, variant ? [1, .93, .78] : [.09, .09, .085], { rust: 0, grow: 0, variant }).slab(x - 2.1, y - .015,
        depth / 2 - .22, x + 2.1, y, depth / 2 + .22, 0)
      geo.solid = true
      if (variant) site.lamp([x, y - .6, depth / 2], [52, 46, 34], variant, 26)
    }
    // Vines from the railings
    for (let i = Math.round(long * .7); i--;) {
      const level = dice.whole(1, total - 1)
      const still = dice.chance(.5)
      const x = dice.between(3, long - 3)
      const length = dice.between(.5, 2.6)
      if (Math.abs(x % 8) > .4) {
        site.vine([x, level * DECK - .05, still ? wallThick + walkWide + .02 : depth - wallThick - walkWide - .02],
          length)
      }
    }
    geo.pop()
  }
}
