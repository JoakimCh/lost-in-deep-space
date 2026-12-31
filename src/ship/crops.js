// What grows (or swims) in the grow bays of the planned ship. Each sort has its own way of being grown: CROPS[name]
// stands in the middle of the floor,
// cropWall(name) against a wall. The older three (drums, beans on wires, lettuce in pipes) are in farm.js.
// Origin at the centre of the floor, x along the longer side, x0..x1 the length there is, B half the usable width.
import { MATERIAL, curve } from './geo.js'
import { glass } from './aqua.js'

const { PANEL, STEEL, RUBBER, LAMP, CERAMIC, TIMBER, DIRT, LEAF, BARK, FABRIC } = MATERIAL
const DARK = [.7, .7, .72]
const CLEAN = { rust: 0, grow: 0 }
const WORN = { rust: .35, grow: .3 }
const WOOD = [1.15, .92, .7]
const BONE = [1.1, 1.06, .95]

const rows = (halfDeep, gap) => {
  const count = Math.max(1, Math.floor((halfDeep * 2 + .2) / gap))
  return Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * gap)
}

const each = (kit, halfDeep, gap, plant) => {
  for (const z of rows(halfDeep, gap)) {
    kit.geo.push().move(0, 0, z)
    plant()
    kit.geo.pop()
  }
}

// A strip of light over a bed, hung from the ceiling or (y0 given) held by its own posts
function strip(kit, x0, x1, y, col, power = 1.8, hung = true) {
  const { site, geo, height: roomHeight } = kit
  const variant = site.lampState(.78)
  const was = geo.solid
  geo.solid = false
  geo.set(PANEL, [.9, .92, .85], { rust: .3, grow: .2 }).slab(x0, y, -.09, x1, y + .05, .09, .01)
  if (hung) {
    geo.set(STEEL, DARK, { rust: .5 })
    for (const x of [x0 + .2, x1 - .2]) {
      geo.cyl([x, y + .05, 0], [x, roomHeight, 0], .005, .005, 5, false)
    }
  }
  geo.set(LAMP, variant ? col : col.map(v => v * .09), { variant })
  for (const z of [-.045, .045]) {
    geo.cyl([x0 + .06, y - .01, z], [x1 - .06, y - .01, z], .015, .015, 8)
  }
  if (variant) {
    const count = x1 - x0 > 3 ? 2 : 1
    for (let i = 0; i < count; i++) {
      site.lamp([x0 + (x1 - x0) * (i + .5) / count, y - .12, 0], col.map(v => v * power), variant, 5.5)
    }
  }
  geo.solid = was
}

const DAY = [1, .92, .74]
const WHITE = [.86, .95, 1]
const PINK = [1, .45, .8]

function pot(geo, x, y, z, radius, clay) {
  geo.set(CERAMIC, clay, { rust: 0, grow: .25 }).lathe(x, y, z, [[0, 0], [radius * .72, 0], [radius, radius * 1.55], [
    radius * 1.1,
    radius * 1.55
  ], [
    radius * 1.1,
    radius * 1.85
  ], [radius * .92, radius * 1.85], [radius * .88, radius * 1.6], [0, radius * 1.6]], geo.low ? 8 : 12)
  geo.set(DIRT, [.8, .7, .6], CLEAN).cyl([x, y + radius * 1.55, z], [x, y + radius * 1.62, z], radius * .9, radius * .9,
    8)
  return y + radius * 1.62
}

const CLAY = [[.8, .4, .22], [.74, .35, .2], [.86, .5, .3], [.42, .5, .5]]

function box(geo, x0, x1, y, height, depth, wood) { // a tray of earth
  geo.set(wood ? TIMBER : PANEL, wood ? WOOD : BONE, WORN)
  geo.slab(x0, y, -depth, x1, y + height, -depth + .035, .007).slab(x0, y, depth - .035, x1, y + height, depth, .007)
    .slab(x0, y, -depth + .035, x0 + .035, y + height, depth - .035, .007).slab(x1 - .035, y, -depth + .035, x1,
      y + height, depth - .035, .007).slab(x0, y - .02, -depth, x1, y + .01, depth, .004)
  geo.set(DIRT, [.75, .66, .55], { rust: 0, grow: .8 }).slab(x0 + .03, y, -depth + .03, x1 - .03, y + height - .04,
    depth - .03, .015)
  return y + height - .04
}

function table(geo, x0, x1, y, depth) {
  geo.set(STEEL, [.85, .95, .9], { rust: .5, grow: .3 }).slab(x0, y - .03, -depth, x1, y, depth, .006)
  for (let x = x0 + .08; x < x1; x += Math.max(.9, (x1 - x0 - .16) / Math.max(1, Math.round((x1 - x0) / 1.7)))) {
    for (const z of [-depth + .06, depth - .06]) geo.cyl([x, 0, z], [x, y - .03, z], .02, .02, 8)
  }
}

// One plant each, with its foot at `spot`
function flower(geo, dice, spot, height, col) {
  const count = dice.whole(3, 5)
  for (let i = 0; i < count; i++) {
    const angle = dice.between(0, 6.28)
    const lean = height * dice.between(.05, .45)
    const long = height * dice.between(.7, 1.15)
    const pos = [spot[0] + Math.cos(angle) * lean, spot[1] + long, spot[2] + Math.sin(angle) * lean]
    const length = height * dice.between(.12, .19)
    const rows = dice.whole(5, 7)
    const angle0 = dice.between(0, 6)
    geo.set(LEAF, [.3, .55, .2], CLEAN).tube([spot, [spot[0] + Math.cos(angle) * lean * .3, spot[1] + long * .55,
      spot[2] + Math.sin(angle) * lean * .3], pos], .0035, 4)
    geo.leaf([spot[0], spot[1] + long * .2, spot[2]], [Math.cos(angle + 2), .9, Math.sin(angle + 2)], height * .5,
      height * .13, 1.2, 3, .6)
    geo.set(FABRIC, col.map(v => v * dice.between(.8, 1.15)), CLEAN)
    for (let j = 0; j < rows; j++) {
      const angle = angle0 + j * 6.283 / rows
      geo.leaf(pos, [Math.cos(angle), .55, Math.sin(angle)], length, length * .62, .9, 1, .7)
    }
    geo.set(FABRIC, [1, .72, .16], CLEAN).blob(pos[0], pos[1] + .006, pos[2], length * .24, length * .17, length * .24,
      5, 0)
  }
}

function wheat(geo, dice, spot, length, ripe) {
  for (let i = 0; i < 6; i++) {
    const angle = dice.between(0, 6.28)
    const straw = ripe.map(v => v * dice.between(.8, 1.15))
    const long = length * dice.between(.85, 1.1)
    const pos = [spot[0] + dice.between(-.06, .06), spot[1], spot[2] + dice.between(-.06, .06)]
    const dir = [Math.cos(angle) * .16, 1, Math.sin(angle) * .16]
    const distance = Math.hypot(...dir)
    geo.set(LEAF, straw, { rust: .3 }).leaf(pos, dir, long, .011, .12, 2, .3)
    geo.leaf([pos[0] + dir[0] / distance * long * .93, pos[1] + long * .93 / distance,
      pos[2] + dir[2] / distance * long * .93], [dir[0] * 2.5, 1, dir[2] * 2.5], length * .17, .03, .6, 2, .8)
    if (i < 3) geo.leaf(pos, [Math.cos(angle + 2), 1.2, Math.sin(angle + 2)], length * .6, .014, 1.3, 3, .4)
  }
}

function sprout(geo, dice, pos, length) {
  const angle = dice.between(0, 6.28)
  geo.set(LEAF, [.45, .8, .28].map(v => v * dice.between(.8, 1.2)), CLEAN)
  for (const place of [0, Math.PI]) {
    geo.leaf(pos, [Math.cos(angle + place), 1.4, Math.sin(angle + place)], length, length * .42, 1.3, 2, .8)
  }
}

// a clump that hangs over the edge with fruit at the end of its stalks
function berry(site, geo, dice, pos, size) {
  site.plant(pos, size, 'broad')
  for (let i = 0; i < 4; i++) {
    const side = dice.chance(.5) ? 1 : -1
    const edge = [pos[0] + dice.between(-.14, .14), pos[1] - dice.between(.05, .24),
      pos[2] + side * dice.between(.1, .15)]
    const ripe = dice.random() < .7
    geo.set(LEAF, [.4, .6, .25], CLEAN).tube([pos, [edge[0], pos[1] + .04, edge[2] * .8 + pos[2] * .2], edge], .002, 4)
    geo.set(CERAMIC, ripe ? [.85, .07, .05] : [.75, .8, .45], { ...CLEAN, variant: 2 }).blob(edge[0], edge[1] - .012,
      edge[2], .013, .017, .013, 8, .04)
  }
}

function tree(kit, x, y, height, kind) { // a small citrus in its tub, trimmed once and never since
  const { geo, dice } = kit
  const bend = dice.between(-.08, .08)
  const top = y + height * .45
  geo.set(BARK, [1.15, .95, .7], { rust: 0, grow: .25 }).tube(
    curve([[x, y - .03, 0], [x + bend, y + height * .25, dice.between(-.05, .05)], [x, top, 0]], 7),
    share => .035 * (1.25 - share * .5),
    9
  )
  const tint = [.24, .5, .16]
  const fruit = kind ? [1, .42, .05] : [1, .82, .1]
  for (let i = 0; i < 6; i++) {
    const angle = i * 1.05 + dice.between(-.3, .3)
    const lean = height * dice.between(.18, .32)
    const edge = [x + Math.cos(angle) * lean, top + height * dice.between(.2, .5), Math.sin(angle) * lean]
    const points = [[x, top - .04, 0], [x + Math.cos(angle) * lean * .5, top + height * .16,
      Math.sin(angle) * lean * .5], edge]
    geo.set(BARK, [1, .95, .65], CLEAN).tube(points, share => .014 * (1.2 - share), 5)
    for (let j = 0; j < 22; j++) {
      const u = .35 + dice.random() * .7
      const angle = dice.between(0, 6.28)
      const at = points[1].map((v, index) => v + (points[2][index] - v) * u + dice.between(-.09, .09) * height)
      geo.set(LEAF, tint.map(v => v * dice.between(.7, 1.35)), { rust: dice.random() < .06 ? 1 : 0 }).leaf(at, [
        Math.cos(angle),
        dice.between(-.2, .8),
        Math.sin(angle)
      ], dice.between(.07, .12), .045, .7, 2, .7)
    }
    if (dice.chance(.7)) {
      geo.set(CERAMIC, fruit.map(v => v * dice.between(.85, 1.05)), { ...CLEAN, variant: 4 }).blob(
        edge[0] + dice.between(-.06, .06),
        edge[1] - dice.between(.04, .12),
        edge[2] + dice.between(-.06, .06),
        .034,
        .034,
        .034,
        10,
        .03
      )
    }
  }
}

const LOOK = { tomato: 'Tomatoes', wheat: 'Wheat', citrus: 'Citrus trees', herbs: 'Herbs', flowers: 'Flowers',
  seedlings: 'Seedlings', berries: 'Strawberries', mushrooms: 'Mushrooms', fish: 'Fish tanks' }

const told = (kit, what, x, y, z) => {
  for (const index of kit.wall ? [1] : [-1, 1]) {
    kit.site.use('look', [x, y, index * z], { what: what === 'mushrooms' ? 'mushroombed' : what, label: LOOK[what] })
  }
}

export const CROPS = {
  // sacks of earth on a bench a hand high, a cord for each plant, and the fruit in trusses
  tomato(kit, x0, x1, halfDeep) {
    each(kit, halfDeep, 1.8, () => {
      const { site, geo, dice, height: roomHeight } = kit
      const middle = (x0 + x1) / 2
      const top = Math.min(2.2, roomHeight - .6)
      const y = box(geo, x0, x1, .05, .3, .32, 0)
      geo.hit(middle, .7, 0, x1 - x0, 1.4, .62)
      geo.solid = false
      geo.set(STEEL, [.85, .85, .8], { rust: .5 }).cyl([x0, top, 0], [x1, top, 0], .013, .013, 7)
      for (const x of [x0 + .03, x1 - .03]) geo.cyl([x, 0, 0], [x, top, 0], .02, .02, 8)
      for (let x = x0 + .3; x < x1 - .2; x += .45) {
        const count = dice.between(.6, 1) * (top - y)
        const gone = dice.random() < .14
        const angle0 = dice.between(0, 6)
        geo.set(RUBBER, [1.6, 1.5, 1.2], CLEAN).cyl([x, y, 0], [x, top, 0], .0025, .0025, 4, false)
        if (gone) continue
        geo.set(LEAF, [.32, .5, .2], CLEAN).tube(
          Array.from({ length: 9 },
            (_, i) => [x + Math.cos(angle0 + i * 1.6) * .018, y + count * i / 8, Math.sin(angle0 + i * 1.6) * .018]),
          share => .009 * (1.2 - share * .6),
          5
        )
        for (let height = .16, i = 0; height < count; height += .13, i++) {
          const angle = angle0 + i * 2.3
          geo.set(LEAF, [.28, .55, .18].map(v => v * dice.between(.75, 1.25)), {
            rust: height < .4 && dice.random() < .5 ? 1 : 0
          })
          for (const place of [-.5, 0, .5]) {
            geo.leaf([x, y + height, 0], [Math.cos(angle + place), .35, Math.sin(angle + place)],
              dice.between(.16, .26), .07, 1.5, 3, .5)
          }
          if (i % 3 === 1) {
            const red = height < count * .55 ? [.95, .1, .04] : height < count * .75 ? [1, .45, .08] : [.5, .7, .2]
            geo.set(CERAMIC, red, { ...CLEAN, variant: 2 })
            for (let j = 0; j < 4; j++) {
              geo.blob(x + Math.cos(angle + 1.5) * .07 + dice.between(-.03, .03), y + height - .03 - j * .035,
                Math.sin(angle + 1.5) * .07 + dice.between(-.03, .03), .026, .025, .026, 9, .03)
            }
          }
        }
      }
      strip(kit, x0 + .2, x1 - .2, top + .22, DAY)
      geo.solid = true
      told(kit, 'tomato', middle, 1.2, .35)
    })
  },
  wheat(kit, x0, x1, halfDeep) {
    each(kit, halfDeep, 2.3, () => {
      const { geo, dice } = kit
      const middle = (x0 + x1) / 2
      const depth = kit.wall ? .55 : .75 /* against a wall it is only reached from one side */
      const y = box(geo, x0, x1, .02, .4, depth, 1)
      const ripe = dice.chance(.6) ? [1, .78, .32] : [.6, .75, .28]
      geo.hit(middle, .45, 0, x1 - x0, .9, depth * 2)
      geo.solid = false
      for (let x = x0 + .12; x < x1 - .08; x += .155) {
        for (let z = -depth + .12; z < depth - .08; z += .16) {
          const gone = dice.random() < .1
          const pos = [x + dice.between(-.04, .04), y, z + dice.between(-.04, .04)]
          const length = dice.between(.62, .8)
          if (!gone) wheat(geo, dice, pos, length, ripe)
        }
      }
      strip(kit, x0 + .3, x1 - .3, 1.95, DAY, 2.2)
      geo.solid = true
      told(kit, 'wheat', middle, .9, depth)
    })
  },
  citrus(kit, x0, x1, halfDeep) {
    each(kit, halfDeep, 2.6, () => {
      const { geo, dice } = kit
      const count = Math.max(1, Math.floor((x1 - x0) / 1.7))
      for (let i = 0; i < count; i++) {
        const x = x0 + (x1 - x0) * (i + .5) / count
        const kind = dice.chance(.5)
        const width = .36
        geo.set(TIMBER, WOOD, { rust: 0, grow: .4 }).lathe(x, 0, 0, [[0, .03], [width * .86, .03], [width, .55], [
          width - .03,
          .55
        ], [
          width - .05,
          .1
        ]], 14)
        geo.set(STEEL, [.5, .5, .5], { rust: .9 })
        for (const place of [.14, .43]) {
          geo.lathe(x, place, 0, [[width * (.875 + place * .24), 0], [width * (.885 + place * .24), .035]], 20)
        }
        geo.set(DIRT, [.75, .66, .55], { rust: 0, grow: 1 }).cyl([x, .44, 0], [x, .48, 0], width - .04, width - .04, 16)
        geo.hit(x, .6, 0, width * 1.9, 1.2, width * 1.9)
        geo.solid = false
        tree(kit, x, .48, dice.between(1.25, 1.6), kind)
        geo.solid = true
        if (!(i & 1)) kit.site.use('look', [x, 1.2, 0], { what: 'citrus', label: LOOK.citrus })
      }
      strip(kit, x0 + .2, x1 - .2, Math.min(kit.height - .3, 2.75), DAY, 2.2)
    })
  },
  // steps of pots on both sides, and what was hung up to dry above them
  herbs(kit, x0, x1, halfDeep) {
    each(kit, halfDeep, 2.4, () => {
      const { site, geo, dice, height: roomHeight } = kit
      const middle = (x0 + x1) / 2
      geo.hit(middle, .5, 0, x1 - x0, 1, 1.1)
      geo.solid = false
      for (const [y, z0, z1] of [[.35, .3, .55], [.65, .06, .32]]) {
        for (const side of [-1, 1]) {
          geo.set(TIMBER, WOOD, WORN).slab(x0, y - .03, Math.min(side * z0, side * z1), x1, y,
            Math.max(side * z0, side * z1), .006)
          for (let x = x0 + .15; x < x1 - .1; x += .26) {
            const gone = dice.random() < .15
            const radius = dice.between(.06, .085)
            const clay = dice.pick(CLAY)
            const size = dice.between(.14, .3)
            const kind = dice.pick(['fern', 'broad', 'blade', 'broad'])
            if (!gone)
              site.plant([x, pot(geo, x, y, side * (z0 + z1) / 2, radius, clay), side * (z0 + z1) / 2], size, kind)
          }
        }
      }
      geo.set(TIMBER, WOOD, WORN)
      for (const x of [x0 + .02, middle, x1 - .06]) {
        for (const side of [-1, 1]) {
          geo.slab(x, 0, side * .5 - .02, x + .04, .33, side * .5 + .02, .004).slab(x, 0, side * .2 - .02, x + .04, .63,
            side * .2 + .02, .004)
        }
      }
      const y = Math.min(2.25, roomHeight - .5)
      geo.set(TIMBER, [1.3, 1, .7], WORN).cyl([x0 + .2, y, 0], [x1 - .2, y, 0], .018, .018, 9)
      for (const x of [x0 + .4, x1 - .4]) {
        geo.set(RUBBER, [1.4, 1.3, 1], CLEAN).cyl([x, y, 0], [x, roomHeight, 0], .004, .004, 4, false)
      }
      for (let x = x0 + .35; x < x1 - .25; x += .3) {
        const tint = dice.pick([[.55, .5, .25], [.5, .38, .5], [.62, .55, .32]])
        geo.set(RUBBER, [1.5, 1.3, .9], CLEAN).cyl([x, y - .1, 0], [x, y + .02, 0], .012, .02, 7)
        for (let i = 0; i < 14; i++) {
          const angle = i * 2.4
          geo.set(LEAF, tint.map(v => v * dice.between(.7, 1.2)), { rust: .8 }).leaf([x, y - .08, 0], [
            Math.cos(angle) * .35,
            -1,
            Math.sin(angle) * .35
          ], dice.between(.2, .34), .03, .3, 2, .6)
        }
      }
      geo.solid = true
      strip(kit, x0 + .3, x1 - .3, 1.75, WHITE, 1.5)
      told(kit, 'herbs', middle, .8, .5)
    })
  },
  flowers(kit, x0, x1, halfDeep) {
    each(kit, halfDeep, 2.3, () => {
      const { geo, dice } = kit
      const middle = (x0 + x1) / 2
      const depth = .55
      table(geo, x0, x1, .78, depth)
      geo.hit(middle, .4, 0, x1 - x0, .8, depth * 2)
      geo.solid = false
      let col = 0
      const wanted = dice.shuffle([[1, .25, .3], [1, .7, .2], [.75, .4, 1], [1, 1, .95], [1, .5, .65], [.4, .5, 1]]) ??
        0
      const colors = wanted || [[1, .25, .3], [1, .7, .2], [.75, .4, 1]]
      for (let x = x0 + .16; x < x1 - .1; x += .29, col++) {
        for (const z of [-.36, 0, .36]) {
          const gone = dice.random() < .18
          const radius = dice.between(.08, .1)
          const height = dice.between(.26, .42)
          const clay = dice.pick(CLAY)
          const y = pot(geo, x, .78, z, radius, clay)
          if (!gone) flower(geo, dice, [x, y, z], height, colors[(col / 3 | 0) % colors.length])
        }
      }
      strip(kit, x0 + .25, x1 - .25, 2, DAY, 1.8)
      geo.solid = true
      told(kit, 'flowers', middle, 1.05, depth)
    })
  },
  seedlings(kit, x0, x1, halfDeep) {
    each(kit, halfDeep, 2.2, () => {
      const { site, geo, dice } = kit
      const middle = (x0 + x1) / 2
      const depth = .34
      geo.hit(middle, 1, 0, x1 - x0, 2, depth * 2)
      geo.solid = false
      geo.set(STEEL, [.9, 1, .95], { rust: .4 })
      for (let x = x0 + .02, count = Math.max(1, Math.round((x1 - x0) / 1.8)), i = 0; i <= count; i++) {
        for (const z of [-depth, depth]) {
          geo.cyl([x0 + .02 + (x1 - x0 - .04) * i / count, 0, z], [x0 + .02 + (x1 - x0 - .04) * i / count, 2.05, z],
            .016, .016, 7)
        }
      }
      const tone = dice.chance(.5) ? PINK : WHITE
      for (const y of [.3, .85, 1.4]) {
        const variant = site.lampState(.8)
        geo.set(PANEL, BONE, WORN).slab(x0, y - .02, -depth, x1, y, depth, .004)
        for (let x = x0 + .3; x < x1 - .2; x += .56) {
          const gone = dice.random() < .2
          const high = dice.between(.035, .09)
          geo.set(RUBBER, [.3, .3, .32], CLEAN).slab(x - .25, y, -.28, x + .25, y + .05, .28, .006)
          geo.set(DIRT, [.7, .62, .5], { rust: 0, grow: .5 }).slab(x - .235, y + .02, -.265, x + .235, y + .053, .265,
            .003)
          for (let i = 0; i < 7; i++) {
            for (let j = 0; j < 7; j++) {
              const pos = [x - .2 + i * .067, y + .052, -.21 + j * .07]
              const missing = dice.random() < .15
              if (!gone && !missing) sprout(geo, dice, pos, high * dice.between(.7, 1.2))
            }
          }
        }
        geo.set(PANEL, [.9, .92, .85], WORN).slab(x0 + .05, y + .44, -.06, x1 - .05, y + .48, .06, .006)
        geo.set(LAMP, variant ? tone : tone.map(v => v * .09), { variant }).cyl([x0 + .1, y + .432, 0], [x1 - .1,
          y + .432, 0], .013, .013, 7)
        if (variant) site.lamp([middle, y + .36, 0], tone.map(v => v * 1.1), variant, 3.6)
      }
      geo.solid = true
      told(kit, 'seedlings', middle, 1.1, depth)
    })
  },
  berries(kit, x0, x1, halfDeep) {
    each(kit, halfDeep, 1.7, () => {
      const { site, geo, dice } = kit
      const middle = (x0 + x1) / 2
      const y = 1.05
      geo.hit(middle, .6, 0, x1 - x0, 1.2, .34)
      geo.solid = false
      geo.set(STEEL, [.85, .95, .9], { rust: .45 })
      for (let i = 0, count = Math.max(1, Math.round((x1 - x0) / 1.8)); i <= count; i++) {
        const x = x0 + .05 + (x1 - x0 - .1) * i / count
        geo.cyl([x, 0, 0], [x, y, 0], .022, .022, 8).slab(x - .09, 0, -.12, x + .09, .012, .12, .003)
      }
      geo.set(PANEL, BONE, { rust: .15, grow: .35 }).slab(x0, y, -.12, x1, y + .015, .12, .003).slab(x0, y, -.13, x1,
        y + .13, -.115, .004).slab(x0, y, .115, x1, y + .13, .13, .004)
      geo.set(DIRT, [.7, .62, .52], { rust: 0, grow: .7 }).slab(x0 + .01, y + .01, -.115, x1 - .01, y + .11, .115, .01)
      geo.set(RUBBER, [.25, .25, .25], CLEAN).cyl([x0, y + .135, .03], [x1, y + .135, .03], .008, .008, 6)
      for (let x = x0 + .16; x < x1 - .1; x += .25) {
        const gone = dice.random() < .12
        const size = dice.between(.15, .24)
        if (!gone) berry(site, geo, dice, [x, y + .11, 0], size)
      }
      for (let i = 0; i < 3; i++) {
        site.use('plot', [x0 + (x1 - x0) * (i + .5) / 3, y + .13, .05], { wild: 'strawberry' })
      }
      strip(kit, x0 + .2, x1 - .2, 2.05, PINK, 1.5)
      geo.solid = true
      told(kit, 'berries', middle, y + .1, .2)
    })
  },
  mushrooms(kit, x0, x1, halfDeep) {
    each(kit, halfDeep, 2.2, () => {
      const { site, geo, dice } = kit
      const middle = (x0 + x1) / 2
      const depth = .4
      geo.hit(middle, 1, 0, x1 - x0, 2, depth * 2)
      geo.solid = false
      geo.set(TIMBER, [.95, .75, .55], { rust: 0, grow: .6 })
      for (let i = 0, count = Math.max(1, Math.round((x1 - x0) / 1.7)); i <= count; i++) {
        for (const z of [-depth + .03, depth - .03]) {
          const x = x0 + .03 + (x1 - x0 - .06) * i / count
          geo.slab(x - .03, 0, z - .03, x + .03, 2, z + .03, .005)
        }
      }
      for (const y of [.15, .75, 1.35]) {
        geo.set(TIMBER, [.9, .7, .5], { rust: 0, grow: .6 }).slab(x0, y - .03, -depth, x1, y, depth, .006)
        const bag = dice.chance(.5)
        for (let x = x0 + .28; x < x1 - .2; x += .48) {
          const gone = dice.random() < .14
          const size = dice.between(.3, .5)
          const z = dice.between(-.06, .06)
          if (gone) continue
          bag
            ? geo.set(CERAMIC, [1.05, .98, .84], { rust: 0, grow: .2, variant: 4 }).blob(x, y + .12, z, .2, .15, .27,
              12, .08)
            : geo.set(BARK, [1.1, .95, .75], { rust: 0, grow: .5 }).cyl([x, y + .1, -depth + .06], [x, y + .1,
              depth - .06], .095, .1, 11)
          for (const index of [-.2, .02, .22]) site.plant([x, y + (bag ? .23 : .18), index], size, 'shroom')
        }
      }
      geo.solid = true
      told(kit, 'mushrooms', middle, 1.1, depth)
    })
  },
  // tanks in a frame, one after the other, with their air and their feeders overhead
  fish(kit, x0, x1, halfDeep) {
    each(kit, halfDeep, 2.7, () => {
      const { site, geo, dice, height: roomHeight } = kit
      const count = Math.max(1, Math.floor((x1 - x0) / 2.6))
      for (let i = 0; i < count; i++) {
        const x = x0 + (x1 - x0) * (i + .5) / count
        const variant = site.lampState(.8) ? 1 : 0
        const [width, depth] = glass(geo, x, 0, 2, 1, variant)
        geo.hit(x, 1.2, 0, width * 2 + .1, 2.4, depth * 2 + .1)
        geo.solid = false
        geo.set(STEEL, [.55, .7, .68], { rust: .55, grow: .3 })
        for (const leftRight of [-1, 1]) {
          for (const side of [-1, 1]) {
            geo.slab(x + leftRight * width - .025, 0, side * depth - .025, x + leftRight * width + .025, 2.36,
              side * depth + .025, .004)
          }
        }
        for (const y of [.12, .54, 2.3]) {
          for (const side of [-1, 1]) {
            geo.slab(x - width, y, side * depth - .025, x + width, y + .06, side * depth + .025, .004)
          }
        }
        for (const y of [.54, 2.3]) {
          for (const side of [-1, 1]) {
            geo.slab(x + side * width - .025, y, -depth, x + side * width + .025, y + .06, depth, .004)
          }
        }
        geo.set(CERAMIC, [.3, .42, .46], { rust: .1, grow: .3 }).slab(x - width, .5, -depth, x + width, .6, depth, .006)
        geo.set(CERAMIC, [.9, .88, .8], { rust: 0, grow: .2 }).cyl([x - .3, .12, 0], [x - .3, .5, 0], .16, .16, 18).cyl(
          [
            x + .3,
            .12,
            0
          ],
          [x + .3, .44, 0],
          .12,
          .12,
          16
        )
        geo.set(LAMP, variant ? [.5, .95, 1] : [.08, .09, .09], { rust: 0, grow: 0, variant }).slab(x - width + .05,
          2.29, -.05, x + width - .05, 2.3, .05, 0)
        if (variant) {
          site.lamp([x, 1.5, depth + .4], [.24, .95, 1.05], 1, 5.5),
            site.lamp([x, 1.5, -depth - .4], [.24, .95, 1.05], 1, 5.5)
        }
        geo.set(PANEL, [.95, .75, .2], { rust: .4 }).lathe(x + .4, 2.36, 0, [[.03, 0], [.13, .14], [.13, .34], [0,
          .36]], 16)
        geo.set(RUBBER, [.3, .3, .3], CLEAN).tube(
          curve([[x - .5, 2.3, .1], [x - .5, 2.55, .06], [x - .5, Math.min(roomHeight - .15, 2.8), 0]], 7),
          .012,
          6
        )
        geo.solid = true
        for (const side of [-1, 1]) {
          site.use('look', [x, 1.45, side * depth], { what: variant ? 'aquarium' : 'aquadead', label: LOOK.fish })
        }
      }
      geo.solid = false
      geo.set(STEEL, [.6, .75, .8], { rust: .4 }).cyl([x0, Math.min(roomHeight - .15, 2.8), 0], [x1,
        Math.min(roomHeight - .15, 2.8), 0], .045, .045, 12)
      geo.solid = true
    })
  }
}

// Against a wall: two shelves of the same crop, or what belongs beside it. Origin at the foot of the wall, z out into
// the room
export function cropWall(site, name) {
  const { geo, dice } = site
  const kit = { site, geo, dice, height: 3, wall: 1 }
  const z = .42
  if (name === 'fish') {
    geo.push().move(0, 0, .55)
    CROPS.fish(kit, -1.2, 1.2, .3)
    geo.pop()
    return
  }
  if (name === 'citrus' || name === 'tomato' || name === 'wheat') {
    geo.push().move(0, 0, z + (name === 'wheat' ? .16 : 0))
    CROPS[name](kit, -1.3, 1.3, .3)
    geo.pop()
    return
  }
  if (name === 'seedlings' || name === 'mushrooms' || name === 'berries') {
    geo.push().move(0, 0, z)
    CROPS[name](kit, -1.3, 1.3, .3)
    geo.pop()
    return
  }
  const y1 = [.5, 1.35]
  geo.hit(0, .9, .36, 2.7, 1.8, .64)
  geo.solid = false
  geo.set(STEEL, [.85, .95, .9], { rust: .4 })
  for (const x of [-1.32, 1.32]) {
    for (const index of [.06, .64]) geo.cyl([x, 0, index], [x, 1.9, index], .016, .016, 7)
  }
  for (const y of y1) {
    geo.set(PANEL, BONE, WORN).slab(-1.34, y - .025, .04, 1.34, y, .66, .005)
    for (let x = -1.15; x < 1.2; x += .29) {
      for (const index of [.2, .48]) {
        const gone = dice.random() < .2
        const radius = dice.between(.065, .085)
        const clay = dice.pick(CLAY)
        const size = dice.between(.18, .32)
        const kind = dice.pick(['fern', 'broad', 'blade'])
        const col = dice.pick([[1, .25, .3], [1, .7, .2], [.75, .4, 1], [1, 1, .95]])
        const farY = pot(geo, x, y, index, radius, clay)
        if (!gone) {
          name === 'flowers' ? flower(geo, dice, [x, farY, index], size, col) : site.plant([x, farY, index], size, kind)
        }
      }
    }
    geo.push().move(0, 0, .34)
    strip(kit, -1.1, 1.1, y + .62, name === 'flowers' ? DAY : WHITE, 1.1, false)
    geo.pop()
  }
  geo.solid = true
  site.use('look', [0, 1.2, .66], { what: name, label: LOOK[name] })
}
