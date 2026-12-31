// What stands in the grow bays besides the potting bench: growing drums, beans on wires, or pipes on trestles. Origin
// at the centre of the
// floor, x along the longer side; x0..x1: the length left over past the bench, B: half the usable width.
import { MATERIAL } from './geo.js'
import { chanceOf } from '../lib/chance.js'

// what has sown itself and can be picked
const seeded = (site, number, pos, points, max) => {
  site.wilds ??= 0
  const chance = chanceOf('crop', site.seed, number)
  if (site.wilds < max && chance < .5) {
    site.wilds++
    site.use('plot', pos, { wild: points[chance * 2 * points.length | 0] })
  }
}

const { PANEL, STEEL, RUBBER, LAMP, CERAMIC, TIMBER, DIRT, LEAF } = MATERIAL
const DARK = [.7, .7, .72]
const BONE = [1.15, 1.1, .95]
const CLEAN = { rust: 0, grow: 0 }

const rows = (halfDeep, gap) => {
  const count = Math.max(1, Math.floor((halfDeep * 2 + .2) / gap))
  return Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * gap)
}

// plants all the way round, every one of them reaching for the lamp in the middle
function drum(kit, long) {
  const { site, geo, dice } = kit
  const height = 1.2
  const farY = 1.5
  const width = long / 2
  const variant = site.lampState(.9)
  const from = dice.between(0, .6)
  const ring = (x, round, radius) =>
    geo.tube(
      Array.from({ length: 37 },
        (_, i) => [x, farY + Math.cos(i / 36 * 6.2832) * round, Math.sin(i / 36 * 6.2832) * round]),
      radius,
      6
    )
  geo.solid = false
  site.turning([0, farY, 0], () => {
    geo.set(PANEL, BONE, { rust: .45, grow: .2 })
    for (const x of [-width, 0, width]) ring(x, height, .045)
    geo.set(STEEL, DARK, { rust: .5 })
    for (const x of [-width, width]) {
      ring(x, height - .1, .016)
      for (let i = 0; i < 3; i++) {
        const bend = from + i * 2.0944
        geo.cyl([x, farY, 0], [x, farY + Math.cos(bend) * height, Math.sin(bend) * height], .018, .018, 7)
      }
      geo.cyl([x - .05, farY, 0], [x + .05, farY, 0], .09, .09, 14)
    }
    for (let i = 0; i < 12; i++) { // trays, and what grows in them
      geo.push().move(0, farY, 0).rotX(from + i * .5236)
      geo.set(PANEL, [1.05, 1.03, .95], { rust: .3, grow: .3 }).slab(-width, -height, -.2, width, -height + .015, .2,
        .004).slab(-width, -height, -.2, width, -height + .1, -.185, .003).slab(-width, -height, .185, width,
          -height + .1, .2, .003)
      geo.set(DIRT, [.7, .62, .52], { rust: 0, grow: 1 }).slab(-width + .02, -height + .015, -.18, width - .02,
        -height + .075, .18, .01)
      const kind = dice.pick(['broad', 'blade', 'broad', 'fern'])
      for (let x = -width + .22; x < width - .1; x += .42) {
        const gone = dice.random() < .16
        const z = dice.between(-.08, .08)
        const size = dice.between(.24, .46)
        if (!gone) site.plant([x + dice.between(-.08, .08), -height + .07, z], size, kind)
      }
      geo.pop()
    }
  })
  geo.set(LAMP, variant ? [1, .93, .78] : [.1, .095, .085], { variant }).cyl([-width + .12, farY, 0], [width - .12,
    farY, 0], .035, .035, 14)
  if (variant) {
    for (const x of [-width * .5, width * .5]) site.lamp([x, farY, 0], [2.6, 2.3, 1.75], variant, 6.5)
  }
  geo.set(STEEL, [.55, .75, .68], { rust: .5 })
  for (const x of [-width, width]) {
    geo.slab(x - .09, 0, -.95, x + .09, .09, .95, .01)
    for (const z of [-.72, .72]) { geo.slab(x - .07, .09, z - .06, x + .07, .42, z + .06, .01) }
  }
  geo.set(RUBBER, [1, 1, 1])
  for (const x of [-width, width]) {
    for (const z of [-.72, .72]) geo.cyl([x - .045, .47, z], [x + .045, .47, z], .085, .085, 16)
  }
  geo.set(PANEL, [.95, .4, .14], { rust: .4 }).slab(-width - .16, .09, .82, -width + .2, .4, 1.1, .02)
  geo.set(STEEL, DARK, { rust: .4 }).cyl([-width - .1, .47, .72], [-width - .1, .47, .96], .03, .03, 10)
  geo.set(CERAMIC, [.35, .55, .75], { rust: 0, grow: .3 }).slab(-width + .3, 0, -.5, width - .3, .16, .5, .03)
  geo.solid = true
  geo.hit(0, 1.35, 0, long + .3, 2.7, 2.1)
  for (const side of [-1, 1]) {
    site.use('look', [0, 1.4, side * 1.15], { what: site.live ? 'drumon' : 'drum', label: 'A growing drum' })
  }
}

function climber(key, x, top, z, length) { // up its wire and over the top
  const { geo, dice } = key
  const tint = dice.pick([[.3, .62, .2], [.36, .66, .18], [.42, .6, .2]])
  const points = []
  const count = 9
  const height = .3
  const angle0 = dice.between(0, 6.28)
  length = Math.max(length, 1.3)
  for (let i = 0; i <= count; i++) {
    const angle = angle0 + i * 1.3
    points.push([x + Math.cos(angle) * .022, height + (top - height) * i / count, z + Math.sin(angle) * .022])
  }
  points.push([x + dice.between(-.12, .12), top + .05, z * .4], [x + dice.between(-.2, .2), top - .2, z * -.6])
  geo.set(MATERIAL.BARK, [.8, 1.1, .5], { rust: 0, grow: .2 }).tube(points, radius => .009 * (1.3 - radius), 4)
  for (let y = height + .1; y < top + .02; y += .085) {
    const angle = angle0 + y * 21
    const length = dice.between(.15, .28) * (1.15 - y / top * .35)
    geo.set(LEAF, tint.map(v => v * dice.between(.75, 1.25)), { rust: dice.random() < .12 ? 1 : 0 })
    geo.leaf([x, y, z], [Math.cos(angle), dice.between(.1, .7), Math.sin(angle)], length, length * .8, 1.5, 3, .5)
  }
}

function bed(kit, x0, x1) { // beans on wires, long past the top of them
  const { site, geo, dice, height: roomHeight } = kit
  const middle = (x0 + x1) / 2
  const depth = .4
  const top = Math.min(2.15, roomHeight - .7)
  const variant = site.lampState(.75)
  geo.set(TIMBER, [1.15, .92, .7], { rust: 0, grow: .4 })
  for (const y of [0, .17]) {
    geo.slab(x0, y, -depth, x1, y + .16, -depth + .04, .008).slab(x0, y, depth - .04, x1, y + .16, depth, .008)
    for (const x of [x0, x1 - .04]) geo.slab(x, y, -depth + .04, x + .04, y + .16, depth - .04, .008)
  }
  geo.hit(middle, .17, 0, x1 - x0, .34, depth * 2)
  geo.solid = false
  geo.set(DIRT, [.75, .66, .55], { rust: 0, grow: 1 }).slab(x0 + .03, .05, -depth + .03, x1 - .03, .29, depth - .03,
    .02)
  geo.set(STEEL, [.9, .88, .82], { rust: .6 })
  const count = Math.max(2, Math.round((x1 - x0) / 1.6) + 1)
  for (let i = 0; i < count; i++) {
    const x = x0 + .06 + (x1 - x0 - .12) * i / (count - 1)
    geo.cyl([x, .1, 0], [x, top + .06, 0], .017, .017, 8).cyl([x, top, -.24], [x, top, .24], .012, .012, 6)
  }
  for (const z of [-.22, .22]) {
    geo.cyl([x0 + .06, top, z], [x1 - .06, top, z], .004, .004, 4, false)
  }
  geo.hit(middle, 1.2, 0, x1 - x0, 1.8, .3)
  for (let x = x0 + .25; x < x1 - .15; x += .3) {
    const z = dice.chance(.5) ? .22 : -.22
    const length = dice.between(1, top - .3)
    const low = dice.chance(.45)
    geo.set(STEEL, [1, 1, .95], { rust: .3 }).cyl([x, .28, z], [x, top, z], .003, .003, 4, false)
    climber(kit, x, top, z, length)
    if (low) site.plant([x, .28, -z * .7], dice.between(.2, .42), dice.pick(['broad', 'blade', 'fern']))
    if (dice.chance(.3)) {
      geo.set(CERAMIC, dice.pick([[.95, .16, .06], [1, .42, .08], [.4, .62, .15]]), { ...CLEAN, variant: 2 })
      const y = dice.between(.8, top - .25)
      for (let i = 0; i < 3; i++) {
        geo.blob(x + dice.between(-.06, .06), y - i * .07, z + dice.between(-.05, .05), .027, .028, .027, 9, .04)
      }
    }
  }
  const y = top + .28
  geo.set(STEEL, DARK, { rust: .5 }).slab(x0 + .3, y, -.09, x1 - .3, y + .06, .09, .01)
  for (const x of [x0 + .5, x1 - .5]) {
    geo.cyl([x, y + .06, 0], [x, roomHeight, 0], .005, .005, 5, false)
  }
  geo.set(LAMP, variant ? [1, .42, .8] : [.08, .07, .07], { variant })
  for (const z of [-.05, .05]) {
    geo.cyl([x0 + .36, y - .012, z], [x1 - .36, y - .012, z], .016, .016, 8)
  }
  if (variant) {
    for (const x of [middle - (x1 - x0) / 4, middle + (x1 - x0) / 4]) {
      site.lamp([x, y - .1, 0], [1.9, .85, 1.5], variant, 5.5)
    }
  }
  geo.solid = true
  for (const x of [x0 + .45, middle, x1 - .45]) {
    for (const side of [-1, 1]) {
      seeded(site, Math.round(x * 40) + side, [x, .3, side * .3], ['tomato', 'bean', 'radish'], 4)
    }
  }
  for (const side of [-1, 1]) {
    site.use('look', [middle, 1.15, side * .3], { what: 'beans', label: 'Climbing beans' })
  }
  geo.push().move(x0 - .012, .23, 0).rotY(-Math.PI / 2)
  geo.set(CERAMIC, [1.1, 1.05, .9], { ...CLEAN, variant: 2 }).slab(-.09, -.05, 0, .09, .05, .012, .004)
  geo.pop()
}

// white pipes with a hole for every plant, water running down through all of them
function trestle(kit, x0, x1) {
  const { site, geo, dice, height: roomHeight } = kit
  const middle = (x0 + x1) / 2
  const variant = site.lampState(.8)
  const place = []
  geo.solid = false
  geo.set(STEEL, [.5, .7, .62], { rust: .55 })
  const count = Math.max(2, Math.round((x1 - x0) / 2) + 1)
  for (let i = 0; i < count; i++) {
    const x = x0 + .1 + (x1 - x0 - .2) * i / (count - 1)
    for (const side of [-1, 1]) geo.cyl([x, 0, side * .72], [x, 1.95, side * .1], .022, .022, 8)
    geo.cyl([x, .55, -.5], [x, .55, .5], .014, .014, 7)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y = .5 + i * .42
      const z = side * (.72 - y * .318 + .07)
      place.push([y, z])
      geo.set(CERAMIC, [1.05, 1.05, 1], { rust: 0, grow: .35, variant: 2 }).cyl([x0, y, z], [x1, y, z], .055, .055, 14)
      geo.set(CERAMIC, [.3, .32, .34], { rust: 0, grow: 0 })
      for (const x of [x0, x1]) geo.cyl([x - .02, y, z], [x + .02, y, z], .064, .064, 14)
      if (i < 3) {
        const farX = i & 1 ? x0 + .1 : x1 - .1
        geo.set(RUBBER, [.9, .9, .9], CLEAN).cyl([farX, y, z], [farX, y + .42, z - side * .134], .014, .014, 7, false)
      }
      for (let x = x0 + .22; x < x1 - .1; x += .32) {
        const gone = dice.random() < .22
        const size = dice.between(.15, .3)
        const kind = dice.pick(['broad', 'broad', 'blade'])
        geo.set(RUBBER, [.5, .5, .5], CLEAN).cyl([x, y + .045, z], [x, y + .062, z], .03, .034, 10)
        if (!gone) {
          site.plant([x, y + .055, z], size, kind)
        } else if (i === 1 || i === 2) {
          seeded(site, Math.round(x * 50) + i * 7 + (side > 0 ? 3 : 0), [x, y + .06, z + side * .02], ['strawberry',
            'strawberry', 'radish'], 4)
        }
      }
    }
  }
  geo.set(PANEL, [.42, .6, .75], { rust: .35, grow: .5 }).slab(x0 + .1, .02, -.42, x1 - .1, .3, .42, .03)
  geo.set(MATERIAL.WATER ?? CERAMIC, [.1, .2, .16], CLEAN).slab(x0 + .16, .3, -.36, x1 - .16, .304, .36, .001)
  const y = Math.min(2.5, roomHeight - .4)
  geo.set(STEEL, DARK, { rust: .5 })
  for (const x of [x0 + .5, x1 - .5]) geo.cyl([x, y, 0], [x, roomHeight, 0], .005, .005, 5, false)
  geo.set(PANEL, [.9, .92, .85], { rust: .3 }).slab(x0 + .3, y, -.16, x1 - .3, y + .05, .16, .012)
  geo.set(LAMP, variant ? [.85, .95, 1] : [.09, .1, .1], { variant })
  for (const z of [-.09, .09]) {
    geo.cyl([x0 + .36, y - .01, z], [x1 - .36, y - .01, z], .017, .017, 8)
  }
  if (variant) {
    for (const x of [middle - (x1 - x0) / 4, middle + (x1 - x0) / 4]) {
      site.lamp([x, y - .1, 0], [1.5, 1.7, 1.75], variant, 6)
    }
  }
  geo.solid = true
  geo.hit(middle, .5, 0, x1 - x0, 1, 1.5)
  geo.hit(middle, 1.45, 0, x1 - x0, 1, .8)
  for (const side of [-1, 1]) {
    site.use('look', [middle, 1, side * .6], { what: 'lettuce', label: 'Lettuce in pipes' })
  }
}

export function farm(key, x0, x1, halfDeep) {
  const { geo, dice } = key
  const roll = dice.whole(0, 2)
  const kind = key.farm ?? roll
  const at = (z, draw) => {
    geo.push().move(0, 0, z)
    draw()
    geo.pop()
  }
  if (kind === 0) {
    for (const z of rows(halfDeep, 3.5)) {
      at(z, () => {
        const long = Math.min(3.4, x1 - x0 - .4)
        geo.move((x0 + x1) / 2, 0, 0)
        drum(key, long)
      })
    }
  } else if (kind === 1) {
    for (const z of rows(halfDeep, 1.9)) at(z, () => bed(key, x0, x1))
  } else {
    for (const z of rows(halfDeep, 2.6)) at(z, () => trestle(key, x0, x1))
  }
}
