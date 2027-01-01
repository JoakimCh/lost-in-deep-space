// What the big store rooms hold: everything for the day they arrive. Boats for a lake nobody has seen, skis, a
// playground, kites. One kind to a room.
// Same frame as middle.js: origin at the centre of the floor, x along the longer side, A and B half the usable length
// and width.
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { PROPS } from './props.js'
import { covered } from './covered.js'
import { TAU } from '../lib/numbers.js'
import * as V from '../lib/vectors.js'

const { PANEL, STEEL, RUBBER, FABRIC, TIMBER } = MATERIAL
const WOOD = [1.35, 1, .65]
const WORN = { rust: .15, grow: .2 }
const NEAT = { rust: .3, grow: .2 }
const GAY = [[.85, .25, .15], [1.1, .8, .2], [.25, .5, .6], [.35, .55, .3], [1.15, 1.1, .95]]
const ring = (row, many) =>
  Array.from({ length: many + 1 },
    (_, i) => [Math.cos(i / many * 6.28318) * row, Math.sin(i / many * 6.28318) * row, 0])

// evenly along a line
const spread = (half, step, most = 99) => {
  const otherMost = Math.max(1, Math.min(most, Math.floor(half * 2 / step) + 1))
  return Array.from({ length: otherMost }, (_, i) => (i - (otherMost - 1) / 2) * step)
}

function skin(geo, place) { // a curved sheet through rows of points, seen from both sides
  const count = place[0].length
  const dir = (corner, corner2) => {
    const many = V.cross(corner, corner2)
    const length = V.len(many)
    return length > 1e-9 ? V.mul(many, 1 / length) : 0
  }
  const all = dir(V.sub(place.at(-1).at(-1), place[0].at(-1)), V.sub(place[0].at(-1), place[0][0])) || [0, 1, 0]
  for (const side of [1, -1]) {
    const base = geo.vertexCount
    place.forEach((row, i) =>
      row.forEach((point, index) => {
        const u = V.sub(place[Math.min(place.length - 1, i + 1)][index], place[Math.max(0, i - 1)][index])
        const end = V.sub(row[Math.min(count - 1, index + 1)], row[Math.max(0, index - 1)])
        const normal = V.mul(dir(u, end) || all, side)
        geo.vertex(V.add(point, V.mul(normal, .006)), normal, i * .3, index * .14)
      })
    )
    for (let i = 0; i < place.length - 1; i++) {
      for (let j = 0; j < count - 1; j++) {
        const corner = base + i * count + j
        const corner2 = corner + count
        if (side > 0) {
          geo.tri(corner, corner2, corner2 + 1)
          geo.tri(corner, corner2 + 1, corner + 1)
        } else {
          geo.tri(corner, corner2 + 1, corner2)
          geo.tri(corner, corner + 1, corner2 + 1)
        }
      }
    }
  }
}

function boat(kit, col) { // a rowing boat three metres long, keel at y = 0
  const { geo } = kit
  const many = 11
  const at = (along, out) => {
    const belly = .012 + .15 * (1 - along ** 5) +
      .48 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, .09 + along * .91))), .7)
    const top = .42 + .16 * (2 * along - 1) ** 2
    const low = .22 * along ** 5
    const corner = out * 1.5708
    return [-1.5 + along * 3, low + (top - low) * (1 - Math.cos(corner)) ** .8, belly * Math.sin(corner)]
  }
  geo.solid = false
  for (const [from, amount, color] of [[0, .72, col], [.72, 1, col.map(v => v * .45 + .5)]]) {
    geo.set(PANEL, color, NEAT)
    for (const side of [-1, 1]) {
      skin(geo, Array.from({ length: many + 1 }, (_, i) =>
        Array.from({ length: 4 }, (_, step) => {
          const point = at(i / many, from + (amount - from) * step / 3)
          return [point[0], point[1], point[2] * side]
        })))
    }
  }
  geo.set(TIMBER, WOOD, WORN)
  for (const side of [-1, 1]) {
    geo.tube(Array.from({ length: many + 1 }, (_, i) => {
      const point = at(i / many, 1)
      return [point[0], point[1], point[2] * side]
    }), .02, 6)
  }
  {
    geo.dice.random()
    const point = at(0, 1)
    const rows = x =>
      Array.from({ length: 8 }, (_, i) => {
        const out = at(0, i / 7)
        return [-1, -.5, 0, .5, 1].map(u => [x, out[1], out[2] * u])
      })
    for (const x of [-1.507, -1.482]) skin(geo, rows(x))
    geo.slab(-1.515, point[1] - .012, -point[2] - .012, -1.474, point[1] + .012, point[2] + .012, .005)
  } /* the stern board has the shape of the hull */
  for (const along of [.25, .55]) {
    const point = at(along, .85)
    geo.slab(point[0] - .11, point[1] - .06, -point[2], point[0] + .11, point[1] - .035, point[2], .006)
  }
  geo.tube([...[0, .3, .55, .7, .8, .88, .94, 1].map(along => {
    const point = at(along, 0)
    return [point[0], point[1] - .012, 0]
  }), [1.515, .4, 0], [1.525, .62, 0]], .022, 6)
}

const oar = (geo, start, end) => {
  const dir = V.unit(V.sub(end, start))
  const corner = V.sub(end, V.mul(dir, .5))
  geo.set(TIMBER, WOOD, WORN).cyl(start, end, .017, .017, 7).push().move(...V.mul(V.add(end, corner), .5)).basis(
    ...(forward => [forward[0], forward[1], forward[2]])(geo.frame(dir))
  ).slab(-.065, -.008, -.25, .065, .008, .25, .004).pop()
}

const trestle = (geo, x, depth, height) => {
  geo.set(TIMBER, WOOD, WORN).slab(x - .04, height - .08, -depth, x + .04, height, depth, .005)
  for (const leftRight of [-1, 1]) {
    for (const side of [-1, 1]) {
      geo.cyl([x + side * .2, 0, leftRight * (depth - .06)], [x, height - .04, leftRight * (depth - .1)], .022, .022, 6)
    }
  }
}

// a pan pressed from one sheet: round corners, steeper at the back, a rolled edge
function tray(geo, y) {
  const at = (angle, v, out) => {
    const over = Math.max(0, (v - .4) / .6)
    const rise = Math.min(1, v / .4)
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    const corner = (Math.abs(cosine) ** 5 + Math.abs(sine) ** 5) ** -.2
    const eased = over ** .8
    return [.03 + cosine * corner * ((cosine < 0 ? .27 + .26 * eased : .3 + .15 * eased) * rise + out),
      y + .02 + .29 * over ** 1.25 + (cosine < 0 ? .04 * over * cosine * cosine : 0) - out,
      sine * corner * ((.18 + .15 * eased) * rise + out)]
  }
  geo.sheet(28, 8, (u, v) => at(-u * TAU, v, 0))
  geo.sheet(28, 8, (u, v) => at(u * TAU, v, .004))
  geo.tube(Array.from({ length: 29 }, (_, i) => at(i / 28 * TAU, 1, .004)), .009, 5)
}

const KIND = {
  boats(kit, halfWide, halfDeep) {
    const { site, geo, dice } = kit
    let first = 1
    for (const z of spread(halfDeep - .5, 1.75, 3)) {
      for (const x of spread(halfWide - 1.1, 3.5, 4)) {
        const col = dice.pick(GAY)
        const up = dice.chance(.65)
        geo.push().move(x + dice.between(-.1, .1), 0, z)
        trestle(geo, -.8, .5, up ? .62 : .5)
        trestle(geo, .8, .5, up ? .62 : .5)
        geo.push()
        if (up) {
          geo.move(0, 1.1, 0).rotX(Math.PI)
        } else {
          geo.move(0, .53, 0)
        }
        boat(kit, col)
        geo.pop()
        if (!up) {
          oar(geo, [-1.1, 1.0, .12], [1.35, 1.12, .2])
          oar(geo, [-1.1, 1.0, -.1], [1.3, 1.12, -.16])
          site.surf([-.35, .55, 0])
        }
        geo.hit(0, .55, 0, 3, 1.1, 1.15)
        if (first) {
          first = 0
          site.use('look', [0, 1.05, .45], { what: 'boat', label: 'A rowing boat' })
        }
        geo.pop()
      }
    }
    return ['BOATS', 'LAKE OR SEA']
  },
  skis(kit, halfWide, halfDeep) {
    const { site, geo, dice } = kit
    let first = 1
    for (const z of spread(halfDeep - .4, 1.9, 3)) {
      for (const x of spread(halfWide - .9, 2.5, 5)) {
        geo.push().move(x, 0, z)
        geo.solid = false
        geo.set(TIMBER, WOOD, WORN)
        for (const u of [-1.05, 1.05]) {
          for (const side of [-1, 1]) geo.cyl([u, 0, side * .42], [u, 1.35, 0], .025, .025, 6)
        }
        geo.slab(-1.1, 1.32, -.03, 1.1, 1.38, .03, .006)
        for (const side of [-1, 1]) geo.slab(-1.1, .1, side * .4 - .03, 1.1, .14, side * .4 + .03, .006)
        for (const side of [-1, 1]) {
          for (let i = 0; i < 6; i++) {
            if (dice.chance(.12)) continue
            const col = dice.pick(GAY)
            const height = dice.between(1.65, 1.95)
            const u = -.88 + i * .35
            for (const width of [-.045, .045]) {
              geo.push().move(u + width, .14, side * .43).rotX(-side * .27 + dice.between(-.015, .015))
              geo.set(PANEL, col, WORN).slab(-.036, 0, -.007, .036, height, .007, .003)
              geo.push().move(0, height, 0).rotX(side * .5).slab(-.036, 0, -.005, .036, .13, .005, .002).pop()
              geo.set(STEEL, [.7, .7, .7], NEAT).slab(-.03, height * .42, side > 0 ? .007 : -.035, .03,
                height * .42 + .13, side > 0 ? .035 : -.007, .004)
              geo.pop()
            }
          }
        }
        geo.hit(0, .85, 0, 2.3, 1.7, .95)
        geo.solid = true
        if (first) {
          first = 0
          site.use('look', [0, 1.2, .4], { what: 'skis', label: 'Forty pairs of skis' })
        }
        geo.pop()
      }
    }
    return ['SKIS', 'IN CASE OF SNOW']
  },
  play(kit, halfWide) {
    const { site, geo, dice } = kit
    const tint = GAY[0]
    const tint2 = GAY[1]
    geo.solid = false
    geo.push().move(halfWide > 2.6 ? -1.6 : 0, 0, 0)
    geo.set(PANEL, tint, NEAT)
    for (const x of [-1.25, 1.25]) {
      for (const side of [-1, 1]) geo.cyl([x, 0, side * .75], [x, 2.15, 0], .035, .035, 10)
    }
    geo.set(PANEL, tint2, NEAT).cyl([-1.35, 2.15, 0], [1.35, 2.15, 0], .04, .04, 12)
    for (const x of [-1.25, 1.25]) geo.hit(x, 1, 0, .16, 2, 1.4)
    for (const x of [-.55, .55]) {
      const angle = dice.between(-.05, .05)
      site.part([x, 2.12, 0], 'swing', () => {
        geo.push().move(x, 2.12, 0).rotX(angle)
        geo.set(STEEL, [1.2, 1.2, 1.2], NEAT)
        for (const index of [-.2, .2]) geo.cyl([index, 0, 0], [index, -1.6, 0], .008, .008, 5, false)
        geo.set(TIMBER, WOOD, WORN).slab(-.25, -1.64, -.1, .25, -1.605, .1, .008)
        geo.pop()
      }, { axis: [1, 0, 0], at: [x, .75, 0], name: 'swing', quiet: x < 0 })
    }
    site.use('seat', [-.55, .62, .1], { what: 'swing', facing: [0, 0, 1] })
    geo.pop()
    if (halfWide > 2.6) {
      geo.push().move(1.9, 0, 0).rotY(.12)
      geo.set(PANEL, tint2, NEAT)
      for (const index of [-.24, .24]) {
        geo.cyl([-1.05, 0, index], [-.8, 1.7, index], .025, .025, 8)
        geo.tube(curve([[-.8, 1.72, index], [-.62, 1.68, index], [.75, .36, index], [1.25, .3, index]], 12), .025, 7)
      }
      for (let i = 1; i < 6; i++) {
        geo.cyl([-1.05 + i * .042, i * .28, -.24], [-1.05 + i * .042, i * .28, .24], .016, .016, 6, false)
      }
      geo.set(STEEL, [1.6, 1.6, 1.6], { rust: .1, grow: .1 })
      skin(geo, curve([[-.8, 1.62, 0], [-.62, 1.58, 0], [.75, .28, 0], [1.25, .24, 0]], 12).map(point =>
        [-.22, 0, .22].map(z => [point[0], point[1], z])
      ))
      geo.hit(-.3, .8, 0, 1.4, 1.6, .6)
      geo.hit(.8, .25, 0, 1, .5, .6)
      geo.pop()
    }
    geo.solid = true
    return ['PLAYGROUND 1 OF 12', 'ASSEMBLE ON GRASS']
  },
  bikes(kit, width, halfDeep) {
    const { site, geo, dice } = kit
    let first = 1
    for (const z of spread(halfDeep - .8, 2.3, 2)) {
      geo.solid = false
      geo.set(STEEL, [1, 1, 1], NEAT)
      for (const y of [.02, .3]) geo.cyl([-width, y, z - .62], [width, y, z - .62], .016, .016, 6)
      for (const x of spread(width - .25, .52, 14)) {
        if (dice.chance(.14)) continue
        const col = dice.pick(GAY)
        const small = dice.chance(.3) ? .72 : 1
        geo.push().move(x, 0, z).rotY(-Math.PI / 2 + dice.between(-.05, .05)).rotX(dice.between(-.07, .07))
        geo.basis([small, 0, 0], [0, small, 0], [0, 0, small])
        const forward = [-.52, .33, 0]
        const HUB = [.52, .33, 0]
        const joint = [.2, .78, 0]
        const CRANK = [.05, .32, 0]
        const begin = [-.36, .82, 0]
        for (const wheel of [forward, HUB]) {
          geo.push().move(...wheel)
          geo.set(RUBBER, [1, 1, 1], WORN).tube(ring(.31, 20), .019, 6)
          geo.set(STEEL, [1.6, 1.6, 1.6], NEAT)
          if (!geo.low) {
            for (let i = 0; i < 9; i++) {
              const corner = i * .698
              geo.cyl([0, 0, .02], [Math.cos(corner) * .295, Math.sin(corner) * .295, 0], .0015, .0015, 3, false)
            }
          }
          geo.cyl([0, 0, -.04], [0, 0, .04], .02, .02, 7)
          geo.pop()
        }
        geo.set(PANEL, col, NEAT)
        for (const [start, end] of [[begin, joint], [begin, CRANK], [joint, CRANK], [CRANK, HUB], [joint, HUB], [begin,
          forward]])
        {
          geo.cyl(start, end, .015, .015, 7, false)
        }
        geo.set(STEEL, [1.6, 1.6, 1.6], NEAT).cyl(begin, [-.34, .95, 0], .012, .012, 6).tube([[-.2, .98, -.26], [-.33,
          .97, -.12], [-.35, .95, 0], [-.33, .97, .12], [-.2, .98, .26]], .012, 6).cyl(joint, [.23, .88, 0], .012, .012,
            6).cyl([
            .05,
            .32,
            -.05
          ], [.05, .32, .02], .075, .075, 12)
        geo.set(RUBBER, [1.3, .8, .5], WORN).blob(.24, .9, 0, .13, .035, .07, 9, 0)
        geo.pop()
      }
      geo.hit(0, .5, z, width * 2, 1, 1.5)
      if (first) {
        first = 0
        site.use('look', [0, .95, z + .4], { what: 'bikes', label: 'A row of bicycles' })
      }
    }
    geo.solid = true
    return ['BICYCLES', 'ROADS TO FOLLOW']
  },
  kites(kit, halfWide, halfDeep) {
    const { site, geo, dice, height: roomHeight } = kit
    geo.solid = false
    for (const x of spread(halfWide, 1.35, 6)) {
      for (const z of spread(halfDeep, 1.4, 4)) {
        const col = dice.pick(GAY)
        const tint2 = dice.pick(GAY.filter(v => v !== col))
        const wheel = dice.between(.34, .5)
        const height = wheel * 1.4
        geo.push().move(x + dice.between(-.2, .2), roomHeight - dice.between(.75, 1.05), z + dice.between(-.2, .2))
          .rotY(dice.between(0, 6)).rotX(dice.between(.5, 1)).rotZ(
            dice.between(-.3, .3)
          )
        const begin = [0, height * .55, 0]
        const fullEnd = [0, -height, 0]
        const start = [-wheel, 0, 0]
        const end = [wheel, 0, 0]
        const center = [0, 0, .05]
        for (const [point, out, tint] of [[begin, start, col], [start, fullEnd, tint2], [fullEnd, end, col], [end,
          begin, tint2]])
        {
          geo.set(FABRIC, tint.map(v => v * 1.15), { rust: 0, grow: .1 })
          skin(geo, [[center, point], [center, out]])
        }
        geo.set(TIMBER, WOOD, WORN).cyl(begin, fullEnd, .005, .005, 4, false).cyl(start, end, .005, .005, 4, false)
        const tail = curve([fullEnd, [.08, -height - .25, .05], [-.07, -height - .55, .02], [.05, -height - .85, .06]],
          9)
        geo.set(FABRIC, [1.2, 1.15, 1], { rust: 0, grow: 0 }).tube(tail, .004, 4)
        for (let i = 2; i < 9; i += 2) {
          geo.set(FABRIC, dice.pick(GAY), { rust: 0, grow: 0 })
          geo.box(...tail[i], .1, .035, .006, .002)
        }
        geo.pop()
        geo.set(FABRIC, [1, 1, 1], WORN).cyl([x, roomHeight - .8, z], [x, roomHeight, z], .0025, .0025, 3, false)
      }
    }
    geo.solid = true
    for (const x of spread(halfWide - 1, 3, 3)) {
      geo.push().move(x, 0, -.45)
      PROPS.crates(site)
      geo.pop()
    }
    site.use('look', [0, 1.7, .3], { what: 'kites', label: 'Kites' })
    return ['KITES', 'NO WIND ABOARD']
  },
  barrows(kit, halfWide, halfDeep) {
    const { site, geo, dice } = kit
    let first = 1
    for (const z of spread(halfDeep - .5, 1.7, 3)) {
      for (const x of spread(halfWide - .5, 1.6, 6)) {
        const col = dice.pick([[.35, .55, .3], [.85, .25, .15], [.7, .72, .7]])
        geo.push().move(x, 0, z).rotY(dice.between(-.2, .2))
        geo.solid = false
        const count = dice.whole(1, 3)
        geo.set(TIMBER, WOOD, WORN)
        for (const side of [-1, 1]) geo.cyl([-.62, .2, side * .1], [.85, .58, side * .3], .02, .02, 7)
        geo.set(STEEL, [.7, .7, .7], NEAT)
        for (const side of [-1, 1]) {
          geo.tube([[.15, .4, side * .2], [.3, 0, side * .26], [.45, .47, side * .24]], .014, 6)
        }
        geo.push().move(-.6, .2, 0)
        geo.set(RUBBER, [1, 1, 1], WORN).tube(ring(.17, 16), .035, 8)
        geo.set(STEEL, [1, .4, .2], NEAT).cyl([0, 0, -.03], [0, 0, .03], .13, .13, 14)
        geo.pop()
        for (let i = 0; i < count; i++) {
          const y = .42 + i * .13
          geo.set(PANEL, col, NEAT)
          tray(geo, y)
        }
        if (dice.chance(.6)) {
          geo.set(TIMBER, WOOD, WORN).cyl([-.3, .55, .05], [.75, 1.25, dice.between(-.2, .2)], .016, .016, 7)
        }
        geo.hit(0, .5, 0, 1.3, 1, .7)
        if (first) {
          first = 0
          site.use('look', [0, .8, .3], { what: 'barrow', label: 'Wheelbarrows' })
        } else if (dice.chance(.4)) site.surf([0, .47 + (count - 1) * .13, 0])
        geo.solid = true
        geo.pop()
      }
    }
    return ['WHEELBARROWS', 'FOR SOIL']
  },
  sheets(kit, halfWide, halfDeep) {
    const { site, geo, dice } = kit
    const kinds = dice.shuffle([0, 1, 2, 3, 4, 5, 6])
    let number = 0
    for (const z of spread(halfDeep - .7, 1.9, 3)) {
      for (const x of spread(halfWide - 1, 2.4, 4)) {
        if (number > 1 && dice.chance(.2)) continue
        geo.push().move(x + dice.between(-.12, .12), 0, z).rotY(
          (dice.chance(.5) ? Math.PI : 0) + dice.between(-.25, .25)
        )
        const height = covered(site, dice, kinds[number % 7])
        if (number < 2) {
          site.use('look', [0, height * .7, .4], { what: 'sheet', number, label: 'Something under a sheet' })
        }
        number++
        geo.pop()
      }
    }
    geo.solid = true
    return ['HOUSEHOLD', 'KEEP COVERED']
  },
  rows(kit, halfWide, halfDeep) {
    const { site, geo, dice } = kit
    for (const z of spread(halfDeep - .6, 2.4, 3)) {
      for (const x of spread(halfWide - 1.2, 2.8, 4)) {
        const side = dice.chance(.5)
        geo.push().move(x, 0, z)
        PROPS[side ? 'shelf' : 'crates'](site)
        geo.rotY(Math.PI)
        PROPS[side ? 'shelf' : 'crates'](site)
        geo.pop()
      }
    }
    return [dice.pick(['SEED', 'BOOTS - LEFT', 'LAMP GLASS', 'RIVER STONES', 'WINDOW FRAMES', 'BLANKETS']),
      'FOR ARRIVAL']
  }
}

export function storage(kit, halfWide, halfDeep) {
  // and a board on two chains that says what it is
  const { geo, dice, height: roomHeight } = kit
  const along = KIND
    [dice.weighted({ boats: 2, skis: 2, play: 1.6, bikes: 2, kites: 1.6, barrows: 1.8, sheets: 2, rows: 3 })](
      kit,
      halfWide,
      halfDeep
    )
  const y = roomHeight - .62
  geo.solid = false
  for (const angle of [0, Math.PI]) {
    geo.push().rotY(angle)
    if (!angle) {
      geo.set(TIMBER, [.55, .42, .3], WORN).slab(-.75, y - .19, -.015, .75, y + .19, .015, .006)
      geo.set(STEEL, [1, 1, 1], NEAT)
      for (const x of [-.65, .65]) geo.cyl([x, y + .19, 0], [x, roomHeight, 0], .005, .005, 4, false)
    }
    text(geo, along[0], 0, y + .055, .018, .13, [1.1, 1, .8], { ink: 1, width: 1.35 })
    text(geo, along[1], 0, y - .1, .018, .075, [.9, .75, .45], { ink: 1, width: 1.35 })
    geo.pop()
  }
  geo.solid = true
}
