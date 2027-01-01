// What stands in the middle of ordinary rooms. Origin at the centre of the floor, x along the longer side. A: half the
// usable length, B: half the usable
// width; outside that there is always room to walk round. Own random stream, so changing this never moves the furniture
// along the walls.
import { mendTable } from './botbay.js'
import { bench, board, planter, viewer } from './lookout.js'
import { globe } from './home.js'
import { evening } from './evening.js'
import { folded } from './bedding.js'
import { slabtable } from './pile.js'
import { island } from './lab.js'
import { reading } from './reading.js'
import { ward } from './sickroom.js'
import { court } from './gear.js'
import { MATERIAL, curve } from './geo.js'
import { cushion } from './cushion.js'
import { storage } from './stores.js'
import { utility, server, armory } from './industry.js'
import { farm } from './farm.js'
import { fanroom } from './blower.js'
import { surgery, billiards, cards } from './parlour.js'
import { PROPS } from './props.js'
import { clutter } from './loose.js'
import { screen, keys, lights } from './controls.js'
import { sysOf, picture, caseOf } from './screens.js'
import { diceFor, numberOf } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, TILE, FABRIC, LAMP, GLOW, CERAMIC, PAPER, TIMBER, LEAF } = MATERIAL
const DARK = [.7, .7, .72]
const WOOD = [1.35, 1.2, 1]
const WORN = { rust: .4 }
const CLOTH = [[.6, .28, .16], [.32, .4, .36], [.55, .45, .25], [.3, .34, .46], [.5, .22, .3]]

export function rug(kit, x, z, wide, deep, tint) {
  const { geo, dice } = kit
  tint = tint || dice.pick(CLOTH)
  const edgeTint = dice.pick(CLOTH.filter(site => site !== tint))
  geo.solid = false
  geo.push().move(x, 0, z).rotY(dice.between(-.06, .06))
  geo.set(FABRIC, tint, { rust: 0, grow: .25 }).slab(-wide / 2, 0, -deep / 2, wide / 2, .014, deep / 2, .005)
  geo.set(FABRIC, edgeTint, { rust: 0, grow: .25 })
  for (const place of [.12, .2]) {
    const width = wide / 2 - place
    const depth = deep / 2 - place
    geo.slab(-width, .013, -depth, width, .017, -depth + .04, .001).slab(-width, .013, depth - .04, width, .017, depth,
      .001).slab(-width, .013, -depth, -width + .04, .017, depth, .001).slab(width - .04, .013, -depth, width, .017,
        depth, .001)
  }
  geo.set(FABRIC, edgeTint.map(v => v * 1.2), { rust: 0, grow: .25 })
  geo.push().rotY(Math.PI / 4)
  const width = Math.min(wide, deep) * .2
  geo.slab(-width, .013, -width, width, .018, width, .001)
  geo.pop()
  geo.pop()
  geo.solid = true
}

export function pendant(kit, x, z, y, col, power = 1.7) { // a shade on a long cord, low over a table
  const { site, geo, dice, height: roomHeight } = kit
  const variant = site.lampState(.8)
  const tint = dice.pick([[.3, .5, .42], [.8, .3, .16], [1.1, 1, .85]])
  geo.solid = false
  site.part([x, roomHeight, z], 'swing', () => {
    geo.set(RUBBER, [1, 1, 1]).cyl([x, y + .2, z], [x, roomHeight, z], .007, .007, 5, false)
    geo.set(PANEL, tint, { rust: .3 }).lathe(x, y, z, [[.27, 0], [.26, .03], [.1, .18], [.03, .22], [0, .22]], 22)
      .lathe(x, y - .003, z, [[0, .17], [.09, .16], [.25, .02], [.27, 0]], 22)
    geo.set(LAMP, variant ? col : [.09, .085, .08], { variant }).blob(x, y + .06, z, .05, .06, .05, 10, 0)
  }, { axis: [1, 0, 0], at: [x, y + .08, z], name: 'lamp', lamp: variant ? 1 : 0 })
  if (variant) site.lamp([x, y - .1, z], col.map(v => v * power), variant, 7)
  geo.solid = true
}

function stool(kit, x, z) {
  const { geo, dice } = kit
  geo.push().move(x + dice.between(-.1, .1), 0, z + dice.between(-.06, .06))
  const down = dice.chance(.14)
  kit.site.part([0, down ? .17 : 0, 0], down ? 'tip' : 'spin', () => {
    geo.push()
    if (down) geo.move(0, .17, 0).rotX(1.57).move(0, -.2, 0)
    geo.set(STEEL, DARK, { rust: .5 }).cyl([0, .02, 0], [0, .6, 0], .022, .022, 8).cyl([0, 0, 0], [0, .025, 0], .19,
      .17, 18)
    geo.set(FABRIC, [.45, .2, .14], { rust: 0 }).cyl([0, .6, 0], [0, .67, 0], .17, .165, 20)
    geo.pop()
  }, { axis: down ? [1, 0, 0] : undefined, to: -1.57, slide: [0, .03, 0], at: [0, down ? .2 : .66, 0], name: 'stool' })
  geo.hit(0, .33, 0, .3, .66, .3)
  geo.pop()
}

const legs = (geo, halfWide, halfDeep, height, turn = DARK) => {
  geo.set(STEEL, turn, { rust: .5 })
  for (const x of [-halfWide, halfWide]) {
    for (const z of [-halfDeep, halfDeep]) geo.slab(x - .022, 0, z - .022, x + .022, height, z + .022, .006)
  }
}

function stack(kit, z) { // two bookshelves back to back
  const { site, geo } = kit
  geo.push().move(0, 0, z)
  const farSite = { ...site, far: geo.low }
  PROPS.bookshelf(farSite)
  geo.rotY(Math.PI)
  PROPS.bookshelf(farSite)
  geo.pop()
}

// A seed box with room for one plant; what grows in it is drawn by game/grow.js. y: what it stands on
function seedbox(site, x, y, z, wild) {
  const { geo } = site
  const clean = { rust: 0, grow: 0 }
  geo.set(TIMBER, [1.2, 1, .75], clean).slab(-.18 + x, y, -.12 + z, .18 + x, y + .115, -.105 + z, .003).slab(-.18 + x,
    y, .105 + z, .18 + x, y + .115, .12 + z, .003).slab(-.18 + x, y, -.105 + z, -.165 + x, y + .115, .105 + z, .003)
    .slab(
      .165 + x,
      y,
      -.105 + z,
      .18 + x,
      y + .115,
      .105 + z,
      .003
    )
  geo.set(MATERIAL.DIRT, [.6, .5, .42], clean).slab(-.166 + x, y + .005, -.106 + z, .166 + x, y + .09, .106 + z, .004)
  site.use('plot', [x, y + .09, z], { facing: [0, 0, -1], ...wild && { wild } })
}

// The cabin he has made his own: home = [tapes, diaries finished, loose notes, nights slept here]. It fills up as the
// game goes on.
export function homeWall(site, home) {
  const { geo, dice } = site
  const [tapes, lives, notes, nights] = home
  geo.set(TIMBER, WOOD, { rust: 0, grow: 0 }).slab(-1.15, .12, .04, 1.15, .74, .5, .012).slab(-1.18, .74, .02, 1.18,
    .775, .53, .01)
  geo.set(STEEL, DARK, { rust: .2 })
  for (const x of [-1.05, 1.05]) {
    for (const z of [.1, .44]) geo.cyl([x, 0, z], [x, .12, z], .02, .02, 7)
  }
  geo.set(TIMBER, WOOD.map(v => v * .8), { rust: 0, grow: 0 })
  for (let i = 0; i < 4; i++) {
    geo.slab(-1.12 + i * .562, .16, .5, -.58 + i * .562, .7, .515, .006)
    geo.set(STEEL, [1.8, 1.3, .7], { rust: 0 }).blob(-.65 + i * .562, .45, .525, .014, .014, .014, 8, 0)
    geo.set(TIMBER, WOOD.map(v => v * .8), { rust: 0, grow: 0 })
  }
  geo.hit(0, .39, .27, 2.36, .78, .52)
  geo.set(TIMBER, WOOD, { rust: 0, grow: 0 }).slab(-.75, 1.36, .02, .95, 1.385, .24, .006)
  geo.solid = false
  const clean = { rust: 0, grow: 0 }
  for (let i = 0; i < tapes; i++) {
    geo.set(PANEL,
      [[.75, .2, .14], [.2, .4, .5], [.85, .65, .2], [.35, .5, .3], [.9, .85, .7], [.45, .25, .45], [.15, .15, .16], [
        .8,
        .45,
        .2
      ]][i], clean).slab(-.08 + i * .024, .776, .16, -.06 + i * .024, .845, .27, .002)
  }
  if (tapes) {
    geo.set(PANEL, [.7, .72, .7], clean).slab(-.34, .776, .18, -.14, .806, .3, .008)
    geo.set(CERAMIC, [.05, .06, .06], clean).slab(-.31, .8, .2, -.2, .808, .27, .002)
  }
  // each life tied up with ribbon
  for (let i = 0; i < lives; i++) {
    const x = -.68 + i * .16
    geo.push().move(x, 1.386, .13).rotY(dice.between(-.12, .12))
    geo.set(PAPER, [1, .93, .75], { ...clean, variant: i % 3 }).box(0, .02, 0, .13, .04, .18, .003)
    geo.set(FABRIC, CLOTH[i % CLOTH.length], clean).box(0, .021, 0, .134, .043, .014, .002).box(0, .021, 0, .012, .043,
      .184, .002)
    geo.pop()
  }
  for (let i = 0; i < notes; i++) {
    geo.push().move(-.95 + (i % 6) * .36 + dice.between(-.05, .05), 1.68 + (i / 6 | 0) * .3 + dice.between(-.03, .03),
      .008).rotZ(
        dice.between(-.1, .1)
      )
    geo.set(PAPER, [1, .95, dice.between(.65, .85)], { ...clean, variant: i % 3 }).box(0, 0, 0, .15, .21, .002, 0)
    geo.set(STEEL, [1.8, 1.8, 1.8], clean).blob(0, .09, .004, .006, .006, .004, 6, 0)
    geo.pop()
  }
  geo.set(CERAMIC, [.8, .38, .24], clean).lathe(-.85, .776, .27, [[0, 0], [.07, 0], [.095, .15], [.1, .15], [.1, .17], [
    .088,
    .17
  ], [.085, .14], [0, .14]], 18)
  {
    const height = .1 + nights * .05
    const was = geo.solid
    for (let i = 0; i < 5 + nights * 2; i++) {
      const halfWide = i * 2.4
      const length = height * dice.between(.7, 1.2)
      geo.set(LEAF, [.42, .72, .28].map(v => v * dice.between(.8, 1.2)), { rust: 0 }).leaf([-.85, .91, .27], [
        Math.cos(halfWide),
        dice.between(.8, 2.6),
        Math.sin(halfWide) + .25
      ], length, length * .34, 1, 3, .6)
    }
    if (nights > 5) {
      for (let i = 0; i < 3; i++) {
        geo.set(CERAMIC, [1.2, 1.15, 1.1], clean).blob(-.85 + dice.between(-.15, .15), .95 + height * .8,
          .3 + dice.between(-.1, .1), .02, .012, .02, 8, .1)
      }
    }
    geo.solid = was
  }
  geo.set(CERAMIC, [.85, .9, .95], clean).lathe(.42, .776, .3, [[0, 0], [.036, 0], [.04, .09], [.036, .09], [.032, .01],
    [0, .01]], 14)
  geo.set(STEEL, [1.6, 1.2, .7], clean).cyl([.82, .776, .24], [.82, .79, .24], .08, .075, 18).cyl([.82, .79, .24], [.82,
    1.02, .24], .01, .01, 8)
  geo.set(LAMP, [1, .66, .34], { variant: 1 }).lathe(.82, .99, .24, [[.13, 0], [.08, .17], [.078, .17], [.128, 0]], 20)
  seedbox(site, .13, .776, .37)
  geo.solid = true
  site.lamp([.82, 1.2, .5], [1.5, .9, .42], 1, 7)
  site.surf([.62, .778, .32])
}

const scopes = (kit, halfWide, depth, at = [-halfWide * .8, -halfWide * .34, halfWide * .34, halfWide * .8]) => {
  const { site, geo, dice, out } = kit
  for (const x of at) {
    if (dice.chance(.2)) continue
    geo.push().move(x, 0, out * (depth + 1.05)).rotY((out > 0 ? 0 : Math.PI) + dice.between(-.5, .5))
    viewer(site, dice.between(-.12, .25))
    site.use('scope', [0, 1.24, 0], { facing: [0, 0, 1], ...kit.space && { stars: 1 } })
    geo.pop()
  }
}

// Long chairs in front of the dark: moulded shells from the ship, cushions somebody chose, a small table between two
function lounger(kit, x, z, tint) {
  // foot to head: how far back, how high
  const { site, geo, dice } = kit
  geo.push().move(x, 0, z).rotY(dice.between(-.12, .12))
  geo.solid = false
  const width = .31
  const place = [[-.62, .34], [-.3, .3], [.02, .33], [.22, .44], [.42, .66], [.62, .93], [.7, 1.02]]
  // he looks along +z
  const at = turn => {
    const cur = Math.min(place.length - 1.001, turn * (place.length - 1))
    const i = cur | 0
    const share = cur - i
    const near = share * share * (3 - 2 * share)
    const halfWide = place[i]
    const halfDeep = place[i + 1]
    return [halfWide[0] + (halfDeep[0] - halfWide[0]) * share,
      halfWide[1] + (halfDeep[1] - halfWide[1]) * (near * .4 + share * .6)]
  }
  const surfaceAt = (u, v, deep, broad) => {
    const [wide, y] = at(v)
    const across = 2 * u - 1
    return [across * broad, y + deep + .05 * across ** 4, -wide]
  }
  geo.set(CERAMIC, [.93, .93, .9], { rust: .4, grow: .22, variant: 4 }).sheet(10, 16,
    (u, v) => surfaceAt(u, v, 0, width + .05)).sheet(10, 16, (u, v) => {
      const pos = surfaceAt(1 - u, v, -.035, width + .05)
      return pos
    }).lathe(0, 0, .05, [[.27, 0], [.27, .02], [.07, .06], [.05, .3], [0, .3]], 22)
  geo.set(FABRIC, tint, { rust: .3, grow: .2 }).sheet(12, 20, (u, v) => {
    const near = Math.min(1, Math.min(u, 1 - u) * 9) * Math.min(1, Math.min(v, 1 - v) * 14)
    const pos = surfaceAt(u, .03 + v * .93,
      .004 + .045 * Math.sqrt(near) * (.72 + .28 * Math.abs(Math.sin(v * Math.PI * 5)) ** .5), width)
    return pos
  })
  geo.solid = true
  geo.hit(0, .2, .1, .7, .4, 1.1)
  geo.hit(0, .55, -.45, .7, .6, .4)
  site.use('seat', [0, .52, -.1], { what: 'stargaze', facing: [0, 0, 1] })
  geo.pop()
}

// Rows of benches towards space, with planters behind them, viewers at the glass and one board that explains the sky
const lookout = (kit, halfWide, deep) => {
  const { site, geo, dice, out } = kit
  const turn = out > 0 ? 0 : Math.PI
  const rows = Math.max(1, Math.min(3, Math.floor(deep / 1.7)))
  const count = Math.max(2, Math.floor((halfWide * 2 + 1.6) / 4.6))
  for (let depth = 0; depth < rows; depth++) {
    for (let i = 0; i < count; i++) {
      if (depth && dice.chance(.15)) continue
      geo.push().move((i - (count - 1) / 2) * 4.6, 0, out * (deep - .7 - depth * 3)).rotY(turn)
      bench(site, 3)
      site.surf([dice.between(-.9, .9), .47, .05])
      geo.move(0, 0, -.72)
      planter(site, 3)
      geo.pop()
    }
  }
  geo.push().move(0, 0, out * (deep + 1.2)).rotY(turn)
  board(site)
  geo.pop()
  scopes(kit, halfWide, deep,
    Array.from({ length: count * 2 }, (_, i) => (i - count + .5) * 2.7).filter(x =>
      Math.abs(x) > 1.1 && Math.abs(x) < halfWide + 1
    ))
}

export const MIDDLE = {
  bots: mendTable,
  fanroom(kit, halfWide) {
    fanroom(kit, kit.height, halfWide)
  },
  observation(kit, halfWide, depth) { // nobody walks this far to stand
    if (kit.sort === 'lookout') return lookout(kit, halfWide, depth)
    const { site, geo, dice, out } = kit
    const count = Math.max(1, Math.round(halfWide * 2 / 4.4))
    const tint = dice.pick(CLOTH).map(v => v * 1.5)
    const z0 = Math.min(depth * .5, .7)
    geo.push()
    if (out < 0) geo.rotY(Math.PI)
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 4.4
      if (count > 2 && dice.chance(.14)) continue
      lounger(kit, x - .72, z0 + dice.between(-.12, .12), tint)
      if (dice.chance(.85)) lounger(kit, x + .72, z0 + dice.between(-.12, .12), tint)
      geo.push().move(x, 0, z0 - .1)
      geo.set(CERAMIC, [.93, .93, .9], { rust: .4, grow: .22, variant: 4 }).lathe(0, 0, 0, [[.16, 0], [.16, .015], [
        .035,
        .05
      ], [.03, .4], [.2, .42], [.205, .435], [0, .44]], 24)
      geo.hit(0, .22, 0, .3, .44, .3)
      site.surf([0, .445, 0])
      if (dice.chance(.4)) site.surf([.1, .445, .08])
      geo.pop()
    }
    {
      const chairs = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * 4.4)
      evening(kit, halfWide, depth, chairs.slice(1).map(x => x - 2.2), chairs, z0, tint)
    }
    // between the chairs, not in front of them
    geo.pop()
    scopes(kit, halfWide, depth - .25,
      Array.from({ length: count + 1 }, (_, i) => (i - count / 2) * 4.4).filter(x => Math.abs(x) < halfWide + .8))
  },
  utility,
  server,
  armory: (kit, halfWide) => armory({ ...kit, pendant }, halfWide),
  storage,
  library(kit, halfWide, halfDeep) { // shelves across the room like a proper library, and one table to read at
    const { site, geo, dice } = kit
    const total = Math.max(1, Math.floor((halfWide * 2 + .9) / 2.1))
    const at = dice.whole(0, total - 1)
    const count = Math.max(1, Math.floor(halfDeep * 2 / 2.62))
    for (let i = 0; i < total; i++) {
      const x = (i - (total - 1) / 2) * 2.1
      geo.push().move(x, 0, 0).rotY(Math.PI / 2)
      if (total > 1 ? i === at : dice.chance(.5)) {
        rug(kit, 0, 0, Math.min(3, halfDeep * 2), 1.9)
        reading(site)
      } else {
        for (let width = 0; width < count; width++) {
          geo.push().move((width - (count - 1) / 2) * 2.62, 0, 0)
          stack(kit, 0)
          geo.pop()
        }
      }
      geo.pop()
    }
  },
  chapel(kit, halfWide, halfDeep) { // pews in rows, with a way down the middle when there is width for it
    const { geo, site, dice } = kit
    const wide = halfDeep > 3
    const count = Math.floor(halfWide * 2 / 1.05) + 1
    rug(kit, 0, 0, halfWide * 2 + .6, .9, [.5, .12, .1])
    for (let i = 0; i < count; i++) {
      for (const z of wide ? [-2, 2] : [0]) {
        if (dice.chance(.1)) continue
        geo.push().move((i - (count - 1) / 2) * 1.05, 0, z).rotY(
          kit.face + dice.between(-.03, .03) * (dice.chance(.15) ? 8 : 1)
        )
        PROPS.pew(site)
        geo.pop()
      }
    }
  },
  // desks in rows, all looking at the board, and one that looks back at them
  school(kit, halfWide, halfDeep) {
    kit.site.balls.push({ kind: 'foot', pos: kit.geo.point([-halfWide + .4, 0, halfDeep - .3]),
      seed: kit.geo.vertexCount % 30 })
    const { site, geo, dice } = kit
    const side = Math.abs(Math.sin(kit.front)) > .5
    const along = side ? halfDeep : halfWide
    const depth = side ? halfWide : halfDeep
    geo.push().rotY(kit.front)
    const count = Math.max(1, Math.floor((along * 2 + 1.5) / 2.8))
    const rows = Math.max(1, Math.floor((depth * 2 - .4) / 1.6))
    geo.solid = true
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < rows; j++) {
        if (dice.chance(.07)) continue
        geo.push().move((i - (count - 1) / 2) * 2.8, 0, -depth + 1.75 + j * 1.6).rotY(
          dice.between(-.05, .05) * (dice.chance(.15) ? 7 : 1)
        )
        PROPS.schooldesk(site)
        geo.pop()
      }
    }
    const x = dice.pick([-1, 1]) * Math.min(1.1, along * .5)
    geo.push().move(x, 0, -depth + .1)
    geo.set(TIMBER, [1.25, 1, .72], { rust: .3, grow: .14 }).slab(-.75, .72, -.36, .75, .76, .36, .012).slab(-.72, .2,
      .3, .72, .72, .33, .008)
    for (const width of [-.72, .68]) geo.slab(width, 0, -.33, width + .04, .72, .33, .008)
    geo.hit(0, .38, 0, 1.5, .76, .72)
    // the Earth, for those who never saw it
    geo.solid = false
    geo.set(STEEL, [1.6, 1.2, .7], WORN).cyl([-.48, .76, 0], [-.48, .775, 0], .1, .09, 18).cyl([-.48, .775, 0], [-.48,
      .84, 0], .012, .012, 8).tube(
        [0, 1, 2, 3, 4, 5, 6].map(
          index => [-.48 + Math.cos(-1.4 + index * .47) * .178, .985 + Math.sin(-1.4 + index * .47) * .178, 0]
        ),
        .007,
        6
      )
    site.part([-.48, .985, 0], 'spin', () => {
      globe(geo, -.48, .985, 0, .155)
    }, { name: 'globe', quiet: 1 })
    for (let height = 0; height < 5; height++) {
      geo.set(PAPER, [1, .95, .8], { rust: 0, variant: height % 3 }).push().move(.32 + dice.between(-.02, .02),
        .766 + height * .004, dice.between(-.02, .02)).rotY(dice.between(-.2, .2)).box(0, 0, 0, .21, .003, .29, 0).pop()
    }
    geo.set(CERAMIC, [.75, .14, .1], { rust: 0, grow: 0 }).blob(.58, .8, -.2, .038, .036, .038, 14, 0)
    geo.solid = true
    site.use('look', [-.48, .98, 0], { what: 'globe', label: 'A globe', facing: [0, 0, -1] })
    site.surf([.02, .765, .1])
    geo.pop()
    geo.push().move(x, 0, -depth - .42).rotY(Math.PI)
    PROPS.chair(site, 0, 0)
    geo.pop()
    geo.pop()
  },
  gym(kit, halfWide, halfDeep) { // mats, a heavy bag, and a ball nobody put away
    const { geo, dice, height: roomHeight } = kit
    court(geo, diceFor('court', kit.site.seed), halfWide + 1.3, halfDeep + 1.3)
    geo.solid = false
    for (let i = 0, count = Math.floor(halfWide * 2 / 1.3); i < count; i++) {
      geo.push().move((i - (count - 1) / 2) * 1.3, 0, dice.between(-.05, .05)).rotY(dice.between(-.04, .04))
      geo.set(CERAMIC, i % 2 ? [.22, .34, .55] : [.6, .18, .14], { rust: 0, grow: .3, variant: 4 })
      cushion(geo, dice, 1.25, .055, 1.9, { round: .02, sag: .012, crown: .004, split: .12 })
      geo.pop()
    }
    geo.solid = true
    const x = -halfWide + dice.between(.6, 1.2)
    const sway = dice.between(-.05, .05)
    geo.set(STEEL, DARK, WORN).slab(x - .3, roomHeight - .12, -.05, x + .3, roomHeight, .05, .01)
    geo.push().move(x, roomHeight - .1, 0).rotX(sway)
    kit.site.part([0, 0, 0], 'swing', () => {
      geo.set(STEEL, [1.2, 1.2, 1.2], WORN)
      for (const [x, index] of [[-.12, 0], [.12, 0], [0, .12], [0, -.12]]) {
        geo.cyl([0, 0, 0], [x, -roomHeight + 2.15, index], .008, .008, 5, false)
      }
      geo.set(FABRIC, [.42, .15, .08], { rust: 0 }).lathe(0, .1 - roomHeight + .75, 0, [[0, 0], [.13, .01], [.17, .06],
        [.175, .6], [.17, 1.24], [.13, 1.29], [0, 1.3]], 20)
      geo.set(RUBBER, [1.6, 1.6, 1.6])
      for (const y of [.3, .95]) {
        geo.cyl([0, .1 - roomHeight + .75 + y, 0], [0, .1 - roomHeight + .85 + y, 0], .178, .178, 20)
      }
    }, { axis: [1, 0, 0], at: [0, -roomHeight + 1.55, 0], name: 'bag' })
    geo.pop()
    geo.hit(x, 1.4, 0, .34, 1.35, .34)
    if (halfWide > 2.5) {
      const x = halfWide - 1
      geo.set(TIMBER, [1.7, 1.3, .9], WORN)
      for (const z of [-.28, .28]) geo.cyl([x - 1.1, 1.25, z], [x + .8, 1.25, z], .024, .024, 10)
      geo.set(STEEL, DARK, WORN)
      for (const width of [-.9, .6]) {
        for (const z of [-.28, .28]) {
          geo.cyl([x + width, 0, z], [x + width, 1.25, z], .022, .022, 8)
          geo.slab(x + width - .05, 0, z - .22, x + width + .05, .04, z + .22, .01)
        }
      }
      geo.hit(x - .15, .7, 0, 1.9, 1.3, .62)
    }
    kit.site.balls.push({ kind: 'leather', pos: geo.point([dice.between(-.5, 1), .05, dice.between(-.6, .6)]),
      seed: dice.random() * 30 })
  },
  lab(kit, halfWide) {
    const { site, dice } = kit
    const width = Math.min(halfWide, 2.6)
    island(site, width)
    site.surf([dice.between(-.8, .2), .9, .5])
    site.surf([dice.between(-.8, .2), .9, -.5])
    pendant(kit, -width * .4, 0, 2.05, [.85, .95, 1], 1.8)
  },
  medbay(kit, width) { // an operating table where the plan has a surgery, a row of beds in the others
    const roll = kit.dice.chance(.45)
    return kit.sort === 'surgery' || width < 2.5 && !kit.sort && roll ? surgery(kit) : ward(kit, width)
  },
  // the potting bench: three boxes under a lamp, and everything one needs to begin again
  hydro(kit, wide, halfDeep) {
    const { site, geo, dice, height: roomHeight } = kit
    const width = .95
    if (wide > 3) {
      farm(kit, -wide + 2.95, wide, halfDeep)
      geo.push().move(-wide + .95, 0, 0).rotY(Math.PI / 2)
      this.hydro(kit, 0, 0)
      geo.pop()
      return
    }
    const variant = site.lampState(.9)
    geo.set(TIMBER, [1.4, 1.15, .85], { rust: 0, grow: .3 })
    for (let i = 0; i < 4; i++) {
      geo.slab(-width, .8, -.36 + i * .182, width, .835, -.186 + i * .182, .006)
    }
    geo.slab(-width + .1, .22, -.28, width - .1, .245, .28, .006)
    legs(geo, width - .07, .3, .8, [.85, .95, .85])
    geo.hit(0, .42, 0, width * 2, .84, .74)
    geo.solid = false
    // the last one has something in it already
    for (const x of [-.6, -.12, .36]) {
      seedbox(site, x, .835, -.05,
        x > 0 && ['strawberry', 'tomato', 'bean', 'strawberry'][numberOf('last plant', site.seed) % 4])
    }
    geo.set(STEEL, DARK, WORN)
    for (const x of [-.85, .62]) {
      geo.cyl([x, .83, -.3], [x, 1.62, -.3], .012, .012, 7).cyl([x, 1.62, -.3], [x, 1.62, .0], .012, .012, 7)
    }
    geo.set(PANEL, [.9, .92, .85], { rust: .2 }).slab(-.92, 1.6, -.1, .69, 1.66, .06, .012)
    geo.set(LAMP, variant ? [1, .8, .62] : [.08, .075, .07], { variant }).cyl([-.86, 1.592, -.02], [.63, 1.592, -.02],
      .014, .014, 8)
    geo.set(RUBBER, [1, 1, 1]).cyl([-.1, 1.66, -.02], [-.1, roomHeight, -.02], .006, .006, 5, false)
    if (variant) site.lamp([-.12, 1.52, .12], [1.5, 1.2, .85], variant, 5)
    const pot = (x, y, z, radius) =>
      geo.set(CERAMIC, [.8, .38, .24], { rust: 0, grow: .2 }).lathe(x, y, z, [[0, 0], [radius * .7, 0], [radius,
        radius * 1.5], [
        radius * 1.06,
        radius * 1.5
      ], [radius * 1.06, radius * 1.75], [radius * .9, radius * 1.75], [radius * .85, radius * 1.4], [0, radius * 1.3]],
        16)
    for (let i = 0; i < 3; i++) {
      pot(-.6 + i * .22 + dice.between(-.02, .02), .245, dice.between(-.08, .08), .075)
    }
    geo.set(MATERIAL.DIRT, [.8, .7, .6], { rust: 0 }).blob(.45, .33, 0, .2, .11, .16, 12, .12)
    geo.push().move(.76, .835, .12).rotY(-.5)
    geo.set(STEEL, [1.2, 1.35, 1.25], { rust: .35, grow: 0 }).lathe(0, 0, 0, [[0, 0], [.075, 0], [.075, .15], [.05,
      .17], [.05, .165], [.07, .145], [.07, .01], [0, .01]], 18).tube(
        curve([[.07, .03, 0], [.13, .08, 0], [.17, .19, 0]], 8),
        .011,
        7
      ).tube(curve([[-.05, .165, 0], [-.05, .25, 0], [-.13, .2, 0], [-.074, .05, 0]], 12), .007, 6).lathe(.17, .185, 0,
        [[.01, 0], [.026, .02], [0, .022]], 10)
    geo.pop()
    geo.solid = true
    site.surf([.7, .84, .28])
    site.surf([-.8, .84, .27])
  },
  // the watch: a table, two stools, and a game of patience that somebody walked away from
  brig(kit, halfWide) {
    const { site, geo, dice } = kit
    const width = .7
    geo.set(STEEL, [1, 1, 1], WORN).slab(-width, .74, -.42, width, .77, .42, .008)
    legs(geo, width - .06, .36, .74)
    geo.hit(0, .39, 0, width * 2, .78, .84)
    stool(kit, -.25, .85)
    stool(kit, .3, -.85)
    pendant(kit, 0, 0, 2.05, [1, .7, .38])
    geo.solid = false
    const card = (x, z, up, height) => {
      geo.push().move(x, .771 + height * .0012, z).rotY(dice.between(-.06, .06))
      geo.set(up ? CERAMIC : PANEL, up ? [1.05, 1.02, .92] : [.55, .13, .1], { rust: 0, grow: 0, variant: up ? 2 : 0 })
        .slab(
          -.03,
          0,
          -.043,
          .03,
          .001,
          .043,
          0
        )
      if (up) {
        geo.set(PANEL, dice.chance(.5) ? [.9, .1, .08] : [.08, .08, .09], { rust: 0, grow: 0 }).slab(-.009, .001, -.012,
          .009, .0016, .012, 0)
      }
      geo.pop()
    }
    for (let i = 0; i < 6; i++) {
      const count = dice.whole(1, 5)
      for (let height = 0; height < count; height++)
        card(-.38 + i * .1, .1 + height * .022, height === count - 1, height)
    }
    card(-.38, -.1, 0, 3)
    card(-.27, -.1, 1, 1)
    geo.set(STEEL, [1.7, 1.3, .6], { rust: .2 }).tube(
      Array.from({ length: 15 }, (_, i) => [.45 + Math.cos(i * .4488) * .05, .778, .16 + Math.sin(i * .4488) * .05]),
      .003,
      5
    )
    for (let i = 0; i < 5; i++) {
      const turn = i * .5 + .3
      geo.push().move(.45 + Math.cos(turn) * .05, .776, .16 + Math.sin(turn) * .05).rotY(-turn).slab(0, 0, -.005, .075,
        .003, .005, .001).slab(.055, 0, -.005, .075, .003, .017, .001).pop()
    }
    geo.set(CERAMIC, [.75, .3, .2], { rust: 0, grow: 0 }).lathe(.32, .77, -.18, [[0, 0], [.036, 0], [.04, .09], [.036,
      .09], [.032, .01], [0, .01]], 14)
    geo.solid = true
    site.surf([.1, .78, -.22])
    site.use('look', [0, .85, .2], { what: 'patience', label: 'A game of patience' })
  },
  cryo(kit) { // the column the sleepers are watched from
    const { site, geo, height: roomHeight } = kit
    geo.set(CERAMIC, [.95, .97, .95], { rust: 0, grow: .3, variant: 2 }).lathe(0, 0, 0, [[0, 0], [.62, 0], [.62, .06], [
      .5,
      .12
    ], [.46, .7], [.74, .86], [.76, .92], [.44, .98], [.3, 1.05], [.27, 1.9], [.4, 2.05], [.4, 2.2], [0, 2.2]], 32)
    geo.set(STEEL, DARK, WORN).cyl([0, 2.2, 0], [0, roomHeight, 0], .16, .2, 18)
    geo.hit(0, .5, 0, 1.4, 1, 1.4)
    geo.hit(0, 1.5, 0, .6, 1.4, .6)
    geo.hit(0, (roomHeight + 2.2) / 2, 0, .4, roomHeight - 2.2, .4)
    for (let i = 0; i < 4; i++) {
      geo.push().rotY(i * 1.5708)
      const on = site.lampState(.7) && !(site.start && i === 2)
      const sys = sysOf('cryo', site.seed, 60 + i)
      screen(site, 0, 1.45, .3, .34, .26, on, -.08, picture(sys), 1, caseOf(sys.system, 0, 'wall'))
      geo.push().move(0, .955, .6).rotX(.25)
      keys(site, 0, 0, 0, .36, .13, 3)
      geo.pop()
      site.use('terminal', [0, 1.42, .36], { sid: numberOf('moss', site.seed, i) % 1e6, system: sys.system,
        hue: sys.hue, dark: on ? 0 : 1, pic: picture(sys), place: 'wall', out: geo.point([0, 0, 1]).map((v, index) =>
          v - geo.point([0, 0, 0])[index]
        ) })
      geo.pop()
    }
    const variant = site.lampState(.8)
    geo.set(LAMP, variant ? [.5, .9, 1] : [.06, .08, .09], { variant }).tube(
      Array.from({ length: 33 }, (_, i) => [Math.cos(i * .19635) * .41, 2.12, Math.sin(i * .19635) * .41]),
      .014,
      6
    )
    if (variant) site.lamp([0, 2.1, .6], [.4, .8, .95], variant, 6)
  },
  lounge(kit, halfWide, halfDeep) { // two sofas and something unfinished between them
    const { site, geo, dice } = kit
    const roll = dice.random()
    rug(kit, 0, 0, Math.min(halfWide * 2, 3.4) + .3, 2.9)
    if (roll < .28) return billiards(kit)
    if (roll < .5) {
      cards(kit)
      return pendant(kit, 0, 0, 1.75, [1, .75, .42])
    }
    for (const angle of [0, Math.PI]) {
      geo.push().rotY(angle).move(0, 0, -1.55)
      if (dice.chance(.9)) PROPS.sofa(site)
      geo.pop()
    }
    geo.set(TIMBER, WOOD, WORN).slab(-.6, .32, -.34, .6, .37, .34, .02)
    legs(geo, .5, .26, .32, [.4, .3, .2])
    geo.hit(0, .19, 0, 1.2, .38, .68)
    if (dice.chance(.55)) { // a game somebody meant to come back to
      geo.solid = false
      for (let i = 0; i < 8; i++) {
        for (let j = 0; j < 8; j++) {
          geo.set(CERAMIC, (i + j) % 2 ? [.12, .1, .08] : [.9, .8, .6], { rust: 0 }).box(-.175 + i * .05, .373,
            -.175 + j * .05, .049, .006, .049, 0)
        }
      }
      for (let i = 0; i < 13; i++) {
        const white = dice.chance(.5)
        const height = dice.between(.035, .07)
        geo.set(CERAMIC, white ? [1, .95, .8] : [.2, .1, .08], { rust: 0 }).lathe(-.175 + dice.whole(0, 7) * .05, .376,
          -.175 + dice.whole(0, 7) * .05, [[0, 0], [.016, 0], [.016, .006], [.007, .014], [.006, height * .7], [.011,
          height * .85], [0, height]], 9)
      }
      geo.solid = true
    } else {
      clutter(site, 0, .372, 0, 1, .5, 6)
    }
    site.surf([.45, .375, .15])
    pendant(kit, 0, 0, 1.9, [1, .75, .42])
  },
  control(kit, halfWide) { // plotting table: a lit well with the deck drawn in it
    const { site, geo, dice } = kit
    const on = dice.chance(.7)
    const depth = Math.min(.95, halfWide)
    geo.set(PANEL, site.tint2, WORN).lathe(0, 0, 0, [[depth * .55, 0], [depth * .5, .1], [depth * .45, .6], [depth,
      .82], [depth, .9], [depth * .86, .92], [depth * .84, .86], [0, .86]], 28)
    geo.hit(0, .45, 0, depth * 1.7, .9, depth * 1.7)
    geo.solid = false
    geo.set(GLOW, on ? [.03, .2, .1] : [.02, .03, .03], { rust: 0, grow: 0 }).cyl([0, .855, 0], [0, .865, 0],
      depth * .83, depth * .83, 28)
    if (on) {
      geo.set(GLOW, [.2, .75, .38], { rust: 0, grow: 0 })
      for (const place of [.3, .55, .78]) {
        const points = []
        for (let i = 0; i <= 28; i++) {
          points.push([Math.cos(i * .2244) * depth * place, .872, Math.sin(i * .2244) * depth * place])
        }
        geo.tube(points, .004, 4)
      }
      for (let i = 0; i < 4; i++) {
        const halfWide = i * .785
        geo.cyl([Math.cos(halfWide) * depth * .8, .872, Math.sin(halfWide) * depth * .8], [
          -Math.cos(halfWide) * depth * .8,
          .872,
          -Math.sin(halfWide) * depth * .8
        ], .003, .003, 4, false)
      }
      for (let i = 0; i < 7; i++) {
        const halfWide = dice.between(0, 6.3)
        const width = dice.between(.15, .7) * depth
        geo.set(GLOW, dice.chance(.2) ? [.9, .3, .1] : [.3, .9, .5], { rust: 0, grow: 0 }).blob(
          Math.cos(halfWide) * width,
          .885,
          Math.sin(halfWide) * width,
          .02,
          .014,
          .02,
          8,
          0
        )
      }
      site.lamp([0, 1.25, 0], [.1, .5, .24], 1, 4)
    }
    geo.solid = true
    for (let i = 0; i < 6; i++) {
      if (dice.chance(.6)) {
        geo.push().rotY(i * 1.047).move(0, .905, depth * .93)
        lights(site, -.06, 0, .02, 4, 1, .04, .04)
        geo.pop()
      }
    }
    for (let i = 0; i < 2; i++) {
      stool(kit, Math.cos(i * 2.6 + 1) * (depth + .4), Math.sin(i * 2.6 + 1) * (depth + .4))
    }
    site.surf([depth * .9, .925, 0])
    // the ship's microphone, bent towards whoever stands here
    geo.push().rotY(.5).move(0, .918, depth * .9)
    geo.solid = false
    geo.set(CERAMIC, [.1, .1, .1], { rust: 0, grow: .2, variant: 2 }).slab(-.055, 0, -.045, .055, .028, .05, .01)
    geo.set(STEEL, [1.5, 1.5, 1.45], { rust: .3 }).cyl([0, .028, -.015], [0, .036, -.015], .014, .012, 12).tube(
      curve([[0, .03, -.015], [0, .16, -.035], [0, .25, -.01], [0, .275, .05]], 12),
      .0055,
      7
    )
    geo.set(CERAMIC, [.06, .06, .06], { rust: 0, grow: 0, variant: 2 }).cyl([0, .275, .045], [0, .279, .075], .012, .02,
      14)
    geo.set(STEEL, [1.1, 1.1, 1.1], { rust: .1 }).blob(0, .282, .09, .022, .022, .024, 14, 0)
    geo.set(GLOW, [.9, .12, .06], { rust: 0, grow: 0 }).cyl([.026, .028, .024], [.026, .036, .024], .011, .01, 14)
    geo.set(PAPER, [1, .95, .8], { rust: 0, grow: .2, variant: 99 }).slab(-.045, .028, .008, .006, .0295, .042, 0)
    geo.solid = true
    site.use('mic', [0, .2, .05])
    geo.pop()
  },
  workshop(kit, halfWide) { // something half repaired, on a stand
    const { site, geo, dice } = kit
    const width = Math.min(halfWide, 1.3)
    geo.set(TIMBER, [1.3, 1, .7], WORN).slab(-width, .82, -.55, width, .9, .55, .015)
    geo.set(STEEL, DARK, { rust: .7 })
    for (const x of [-width + .12, width - .12]) {
      for (const z of [-.45, .45]) geo.slab(x - .05, 0, z - .05, x + .05, .82, z + .05, .01)
    }
    geo.slab(-width + .1, .22, -.45, width - .1, .25, .45, .006)
    geo.hit(0, .45, 0, width * 2, .9, 1.1)
    geo.set(PANEL, [.35, .45, .4], WORN).slab(width - .3, .9, .3, width - .05, 1.05, .52, .02).slab(width - .3, 1.05,
      .42, width - .05, 1.12, .52, .01)
    geo.set(STEEL, [1.2, 1.2, 1.2], WORN).cyl([width - .18, 1, .5], [width - .18, 1, .75], .016, .016, 8).cyl([
      width - .3,
      1,
      .74
    ], [
      width - .06,
      1,
      .74
    ], .009, .009, 6)
    geo.push().move(-.2, 1.2, 0).rotY(dice.between(-.3, .3))
    geo.set(STEEL, [.8, .76, .7], WORN).cyl([-.42, 0, 0], [.35, 0, 0], .24, .24, 24).cyl([.35, 0, 0], [.5, 0, 0], .16,
      .12, 20).cyl([-.5, 0, 0], [-.42, 0, 0], .28, .28, 24)
    geo.set(STEEL, [1.6, .85, .5], { rust: .2 })
    for (let i = 0; i < 9; i++) {
      geo.cyl([-.3 + i * .07, 0, 0], [-.27 + i * .07, 0, 0], .255, .255, 22)
    }
    geo.set(STEEL, DARK, WORN)
    for (const x of [-.3, .25]) geo.slab(x - .03, -.3, -.2, x + .03, -.18, .2, .008)
    geo.pop()
    clutter(site, 0, .905, .25, width * 1.4, .4, 9)
    site.surf([width * .4, .91, -.2])
    site.surf([-width * .7, .91, .35])
    pendant(kit, 0, 0, 2, [1, .85, .6], 2)
  },
  morgue(kit) { // the table, tilted a little towards the drain
    const { site, geo, dice } = kit
    slabtable(site)
    geo.set(TILE, [.9, .95, .95], { rust: 0 }).slab(-.35, 0, -.25, .35, .84, .25, .02)
    geo.hit(0, .46, 0, 2.1, .92, .84)
    if (dice.chance(.5)) {
      geo.set(FABRIC, [.8, .8, .74], { rust: 0, grow: .1 })
      folded(geo, dice, -.15, .87, 0, .5, .4, [.8, .8, .74])
    }
    site.surf([-.4, .9, .1])
    pendant(kit, 0, 0, 1.95, [.8, .95, 1], 2)
  }
}
