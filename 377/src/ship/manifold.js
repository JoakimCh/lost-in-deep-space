// Where the pipes of a whole section come together: risers with flanged valves, a header, a board of gauges, and the
// vessel in the middle.
// And the column of lit water next door, with what has grown round it.
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const LIT1 = { rust: 0, grow: 0, variant: 1 }
const { STEEL, CERAMIC, FLESH, GLOW } = MATERIAL
const OLD = { rust: .55, grow: .12 }
const WORN = { rust: .3, grow: .1 }
const PAINTED = { rust: .35, grow: .12, variant: 4 }
const IRON = [.42, .4, .38]
const BRASS = [1.9, 1.3, .55]
const COPPER = [1.5, .72, .4]
const COLS = [[.62, .16, .09], [.2, .4, .5], [.7, .52, .12], [.3, .44, .28], [.62, .61, .55]]

const quiet = (site, dice, draw) => {
  const { geo } = site
  geo.own(dice)
  draw()
  geo.back()
}

const bolts = (geo, x, y, z, radius, count, height) => {
  for (let i = 0; i < count; i++) {
    const angle = (i + .5) * TAU / count
    geo.cyl([x + Math.cos(angle) * radius, y - height, z + Math.sin(angle) * radius], [x + Math.cos(angle) * radius,
      y + height, z + Math.sin(angle) * radius], .009, .009, 6)
  }
}

const flange = (geo, x, y, z, radius) => {
  geo.set(STEEL, IRON, OLD).lathe(x, y, z, [[radius, -.024], [radius * 1.75, -.022], [radius * 1.75, -.003], [
    radius * 1.68,
    0
  ], [radius * 1.75, .003], [radius * 1.75, .022], [radius, .024]], 20)
  geo.set(STEEL, [.9, .85, .8], OLD)
  bolts(geo, x, y, z, radius * 1.42, geo.low ? 4 : 6, .034)
}

// a gate valve in an upright pipe: swollen body, bonnet, yoke and wheel towards the room
function gate(site, valve, x, y, z, radius, width) {
  const { geo } = site
  geo.set(CERAMIC, [.16, .2, .19], PAINTED).lathe(x, y, z, [[radius, -.15], [radius * 1.12, -.1], [radius * 1.5, -.05],
    [radius * 1.6, 0], [
    radius * 1.5,
    .05
  ], [radius * 1.12, .1], [radius, .15]], 18)
  flange(geo, x, y - .16, z, radius)
  flange(geo, x, y + .16, z, radius)
  geo.push().move(x, y, z).rotX(Math.PI / 2)
  const height = radius * 1.3
  geo.set(CERAMIC, [.16, .2, .19], PAINTED).lathe(0, 0, 0, [[radius, 0], [radius * .95, height], [radius * 1.35,
    height + .004], [radius * 1.35, height + .03], [
    radius * .55,
    height + .04
  ], [radius * .3, height + .1], [0, height + .1]], 16)
  geo.set(STEEL, BRASS, WORN).cyl([0, height + .09, 0], [0, height + .165, 0], .011, .011, 8).cyl([0, height + .1, 0], [
    0,
    height + .115,
    0
  ], .02, .017, 6)
  geo.pop()
  valve(site, x, y, z + height + .15, width)
  return z + height + .15
}

const clamp = (geo, x, y, z, width) =>
  geo.set(STEEL, IRON, OLD).slab(x - width * 1.5, y - .02, .02, x + width * 1.5, y + .02, z, .004).lathe(x, y, z, [[
    width,
    -.018
  ], [
    width * 1.12,
    -.018
  ], [width * 1.12, .018], [width, .018]], 14)

const rail = (geo, y) => geo.set(STEEL, [.6, .58, .55], OLD).slab(-1.38, y - .025, 0, 1.38, y + .025, .045, .004)

// which way it flowed
const band = (geo, dice, x, y, z, radius, up) => {
  geo.set(CERAMIC, [.82, .8, .72], PAINTED).lathe(x, y, z, [[radius, -.09], [radius + .002, -.088], [radius + .002,
    .088], [radius, .09]], 16)
  geo.set(CERAMIC, [.05, .05, .05], PAINTED)
  const count = 5
  const side = up ? 1 : -1
  const pointAt = (u, height) => {
    const angle = u / radius
    return [x + Math.sin(angle) * (radius + .004), y + side * height, z + Math.cos(angle) * (radius + .004)]
  }
  const width = radius * .5
  for (let i = 0; i < count; i++) {
    const y = -width + i / count * 2 * width
    const right = y + 2 * width / count
    const heightAt = u => .065 - Math.abs(u) / width * .06
    const lengthAt = u => Math.abs(u) < width * .42 ? -.06 : .002
    const corners = [pointAt(y, lengthAt((y + right) / 2)), pointAt(right, lengthAt((y + right) / 2)),
      pointAt(right, heightAt(right)), pointAt(y, heightAt(y))]
    geo.quad(...(up ? corners : corners.reverse()), null)
  }
}

const tag = (geo, dice, x, y, z) => {
  geo.set(STEEL, BRASS, WORN).cyl([x, y, z], [x + .012, y - .06, z + .004], .0015, .0015, 4, false)
  geo.push().move(x + .014, y - .09, z + .004).rotZ(dice.between(-.15, .15))
  geo.cyl([0, 0, -.001], [0, 0, .0015], .032, .032, 16)
  geo.pop()
}

const WALLS = {
  risers(site, dice, height, { pipe, valve }) {
    const { geo } = site
    rail(geo, .42)
    rail(geo, 2.25)
    for (let i = 0; i < 5; i++) {
      const x = -1.12 + i * .56 + dice.between(-.02, .02)
      const width = dice.pick([.05, .065, .085])
      const z = .2
      const col = COLS[dice.whole(0, 4)]
      pipe(site, [[x, 0, z], [x, height, z]], width, col, CERAMIC)
      clamp(geo, x, .42, z, width)
      clamp(geo, x, 2.25, z, width)
      geo.set(STEEL, IRON, OLD).lathe(x, 0, z, [[width * 1.9, 0], [width * 1.9, .012], [width * 1.2, .03], [width,
        .05]], 16)
      if (dice.chance(.85)) {
        const y = i % 2 ? 1.42 : 1.02
        const gateZ = gate(site, valve, x, y, z, width, .09 + width * .8)
        if (dice.chance(.6)) tag(geo, dice, x - .05, y - .1 - width, gateZ)
      }
      band(geo, dice, x, 1.86, z, width, dice.chance(.5))
    }
  },
  header(site, dice, height, { pipe, valve, gauge }) {
    const { geo } = site
    const col = COLS[dice.whole(0, 4)]
    const y = 2.2
    const z = .24
    geo.push().move(0, y, z).rotZ(Math.PI / 2)
    geo.set(CERAMIC, col, PAINTED).lathe(0, 0, 0, [[0, -1.32], [.07, -1.31], [.12, -1.27], [.14, -1.2], [.14, 1.2], [
      .12,
      1.27
    ], [.07, 1.31], [0, 1.32]], 26)
    for (const index of [-1.19, 1.19, 0]) {
      geo.lathe(0, index, 0, [[.14, -.012], [.146, 0], [.14, .012]], 26)
    }
    geo.pop()
    for (const x of [-.95, .95]) {
      geo.set(STEEL, IRON, OLD).slab(x - .03, y - .2, 0, x + .03, y - .136, .38, .005).slab(x - .03, y - .5, 0, x + .03,
        y - .16, .03, .004)
    }
    const up = (dice.chance(.5) ? 1 : -1) * .3
    pipe(site, [[up, y + .1, z], [up, height, z]], .085, col, CERAMIC)
    flange(geo, up, y + .24, z, .085)
    for (let i = 0; i < 4; i++) {
      const x = -1.08 + i * .72
      const radius = dice.pick([.05, .06, .07])
      pipe(site, [[x, 0, z], [x, y - .1, z]], radius, col, CERAMIC)
      geo.set(CERAMIC, col, PAINTED).lathe(x, y - .2, z, [[radius, 0], [radius * 1.1, .05], [radius * 1.5, .1]], 16)
      geo.set(STEEL, IRON, OLD).lathe(x, 0, z, [[radius * 1.9, 0], [radius * 1.9, .012], [radius * 1.2, .03], [radius,
        .05]], 16)
      const gateZ = gate(site, valve, x, 1.12, z, radius, .15)
      if (dice.chance(.6)) tag(geo, dice, x - .05, .98, gateZ)
      band(geo, dice, x, 1.6, z, radius, false)
    }
    for (const x of [-.6, .75]) {
      geo.set(STEEL, BRASS, WORN).cyl([x, y, z + .13], [x, y, z + .2], .014, .014, 8)
      gauge(site, x, y, z + .24)
    }
  },
  board(site, dice, height, { pipe, valve, gauge }) {
    const { geo } = site
    const tint = dice.pick([[.3, .4, .36], [.62, .6, .5], [.24, .33, .42]])
    geo.set(CERAMIC, tint, PAINTED).slab(-.85, 1.1, .08, .85, 2.05, .13, .012)
    geo.set(STEEL, IRON, OLD)
    for (const x of [-.7, .7]) geo.slab(x - .03, 1.15, 0, x + .03, 2, .08, .003)
    geo.set(CERAMIC, tint.map(v => v * .72), PAINTED).slab(-.87, 1.085, .075, .87, 1.115, .14, .004).slab(-.87, 2.035,
      .075, .87, 2.065, .14, .004)
    pipe(site, [[-1.36, .5, .22], [1.36, .5, .22]], .1, COLS[dice.whole(0, 4)], CERAMIC)
    for (const x of [-1.05, 0, 1.05]) {
      geo.set(STEEL, IRON, OLD).slab(x - .035, 0, .17, x + .035, .42, .27, .005).slab(x - .1, 0, .12, x + .1, .015, .32,
        .003)
    }
    for (const side of [-1, 1]) {
      geo.push().move(side * 1.37, .5, .22).rotZ(Math.PI / 2)
      geo.set(STEEL, IRON, OLD).lathe(0, 0, 0, [[0, -.02], [.17, -.02], [.17, .02], [0, .02]], 20)
      geo.pop()
    }
    for (let i = 0; i < 4; i++) {
      const x = -.6 + i * .4
      for (const [y, amount] of [[1.78, -.05], [1.38, .05]]) {
        gauge(site, x, y, .19)
        geo.set(CERAMIC, [.8, .78, .7], { rust: 0, grow: 0, variant: 4 }).slab(x - .06, y - .125, .13, x + .06,
          y - .098, .133, .001)
        geo.set(STEEL, COPPER, WORN).tube(
          curve([[x, y - .05, .15], [x + amount * .9, y - .12, .15], [x + amount * 1.9, y - .2, .15], [x + amount * 1.9,
            1.06, .16], [
            x + amount * 1.4,
            .9,
            .2
          ], [x + amount * 1.4, .6, .22]], 12),
          .006,
          6
        )
      }
      const tapZ = .22
      geo.set(STEEL, BRASS, WORN).cyl([x, .59, tapZ], [x, .7, tapZ], .018, .018, 8).cyl([x, .7, tapZ - .02], [x, .7,
        tapZ + .08], .015, .012, 8)
      valve(site, x, .7, tapZ + .13, .045)
    }
  }
}

export function manifold(...args) {
  return made('iron', manifold_, args)
}

function manifold_(site, height, count, kit) { // one stretch of wall
  const dice = diceFor('manifold wall', site.seed, count)
  const sort = ['header', 'risers', 'board'][(count + (site.seed >>> 3)) % 3]
  quiet(site, dice, () => WALLS[sort](site, dice, height, kit))
  site.geo.hit(0, 1.2, .2, 2.76, 2.4, .42)
}

export function vessel(...args) {
  return made('iron', vessel_, args)
}

// it stands on three legs in the middle and once held something under pressure
function vessel_(site, height, { pipe, valve, gauge }) {
  const { geo } = site
  const dice = diceFor('manifold pump', site.seed)
  const tint = dice.pick([[.66, .63, .52], [.24, .4, .4], [.6, .34, .14], [.36, .42, .3]])
  const depth = .56
  const y0 = .42
  const y1 = 1.95
  quiet(site, dice, () => {
    geo.rotY(dice.whole(0, 3) * Math.PI / 2 + dice.between(-.3, .3))
    const head = (y, hand) =>
      [[depth, 0], [depth * .985, .07], [depth * .92, .13], [depth * .75, .19], [depth * .45, .235], [0, .25]].map((
        [hereY, side]
      ) => [hereY, y + hand * side])
    geo.set(CERAMIC, tint, PAINTED).lathe(0, 0, 0, [...head(y0, -1).reverse(), ...head(y1, 1)], 40)
    for (const y of [y0, (y0 + y1) / 2 + .12, y1]) {
      geo.lathe(0, y, 0, [[depth - .002, -.016], [depth + .006, -.006], [depth + .006, .006], [depth - .002, .016]], 40)
    }
    for (let i = 0; i < 3; i++) {
      const angle = i * TAU / 3 + .5
      geo.push().rotY(angle)
      geo.set(CERAMIC, tint.map(v => v * .7), PAINTED).slab(-.05, 0, depth - .06, .05, .75, depth + .012, .006).slab(
        -.09,
        0,
        depth - .12,
        .09,
        .018,
        depth + .07,
        .004
      )
      geo.slab(-.09, .56, depth - .02, .09, .78, depth + .018, .008)
      geo.pop()
    }
    // the manhole
    geo.push().move(0, 1.12, depth - .04).rotX(Math.PI / 2)
    geo.set(CERAMIC, tint.map(v => v * .85), PAINTED).lathe(0, 0, 0, [[.21, 0], [.21, .1], [.27, .102], [.27, .126], [
      .265,
      .13
    ], [.27, .134], [.27, .16], [.2, .17], [.12, .185], [0, .19]], 30)
    geo.set(STEEL, [.8, .76, .7], OLD)
    bolts(geo, 0, .13, 0, .24, geo.low ? 8 : 14, .045)
    geo.pop()
    geo.set(STEEL, IRON, OLD).tube(
      curve([[.33, .8, .44], [.35, .87, .52], [.35, 1.35, depth + .06], [.2, 1.52, depth + .1], [0, 1.53, depth + .12],
        [0, 1.44, depth + .12]], 12),
      .014,
      7
    ).tube([[-.07, 1.1, depth + .15], [-.07, 1.1, depth + .19], [.07, 1.1, depth + .19], [.07, 1.1, depth + .15]], .009,
      6)
    // how full it still is
    geo.push().rotY(1.25)
    geo.set(STEEL, BRASS, WORN)
    for (const y of [.75, 1.65]) {
      geo.cyl([0, y, depth - .02], [0, y, depth + .1], .016, .016, 9).lathe(0, y - .03, depth + .1, [[.0, 0], [.024, 0],
        [.024, .06], [0, .06]], 12)
    }
    const level = dice.between(.95, 1.35)
    geo.set(CERAMIC, [.75, .8, .78], { rust: 0, grow: 0, variant: 2 }).cyl([0, level, depth + .1], [0, 1.62,
      depth + .1], .011, .011, 10, false)
    geo.set(CERAMIC, [.35, .5, .08], { rust: 0, grow: 0, variant: 2 }).cyl([0, .78, depth + .1], [0, level, depth + .1],
      .011, .011, 10, false)
    geo.set(STEEL, BRASS, WORN)
    for (const x of [-.026, .026]) {
      geo.cyl([x, .77, depth + .1], [x, 1.63, depth + .1], .004, .004, 5, false)
    }
    geo.pop()
    geo.push().rotY(-1.1)
    geo.set(CERAMIC, [.78, .75, .64], PAINTED).slab(-.17, 1.35, depth - .035, .17, 1.58, depth + .012, .003)
    text(geo, ' ', 0, 1.465, depth + .013, .16, [.78, .75, .64], { ink: 1, width: .3 })
    text(geo, 'V ' + dice.whole(11, 48), 0, 1.465, depth + .014, .11, [.78, .75, .64], { ink: 1 })
    geo.set(STEEL, BRASS, WORN).cyl([0, 1.05, depth - .02], [0, 1.05, depth + .1], .016, .016, 8)
    gauge(site, 0, 1.05, depth + .14)
    geo.pop()
    // and the valve that lets go before the steel does
    pipe(site, [[0, y1 + .22, 0], [0, height, 0]], .1, tint, CERAMIC)
    flange(geo, 0, y1 + .36, 0, .1)
    geo.set(STEEL, BRASS, WORN).lathe(.3, y1 + .12, 0, [[.03, 0], [.03, .1], [.05, .105], [.05, .13], [.032, .15], [
      .028,
      .28
    ], [.012, .3], [.012, .34], [0, .345]], 14).cyl([.3, y1 + .2, 0], [.4, y1 + .2, 0], .02, .02, 9)
    pipe(site, [[0, y0 - .2, 0], [0, .12, 0], [0, .12, -.72], [0, 0, -.72]], .045, COLS[dice.whole(0, 4)], CERAMIC)
    geo.set(STEEL, IRON, OLD).cyl([0, .5, depth - .08], [0, .5, depth + .1], .026, .026, 10)
    valve(site, 0, .5, depth + .17, .09)
  })
  geo.hit(0, 1, 0, 1.15, 2, 1.15)
}

// ---- the lit column
export function column(...args) {
  return made('iron', column_, args)
}

function column_(kit) {
  const { site, geo, width: roomWidth, depth: roomDepth, height: roomHeight } = kit
  const dice = diceFor('manifold', site.seed)
  const x = roomWidth / 2
  const z = roomDepth / 2
  const depth = .62
  const y0 = .42
  const y1 = roomHeight - .36
  const barRadius = 1.02
  const col = [.08, .42, .75]
  const bars = 12
  const at = i => i * TAU / bars
  geo.push().move(x, 0, z)
  quiet(site, dice, () => {
    for (const [amount, y] of [[1, 0], [-1, roomHeight]]) {
      const list = points => points.map(([angle, y1]) => [angle, y + amount * y1])
      const prof = list([[1.24, 0], [1.24, .065], [1.235, .07], [1.17, .072], [1.165, .077], [1.13, .39], [1.125, .398],
        [
          1.115,
          .402
        ], [.74, .415], [.73, .42], [.7, .458], [.69, .46], [.64, .46]])
      geo.set(CERAMIC, [.2, .23, .24], PAINTED).lathe(0, 0, 0, amount > 0 ? prof : prof.reverse(), 48)
      geo.set(STEEL, IRON, OLD)
      if (amount > 0) bolts(geo, 0, .42, 0, .82, geo.low ? 8 : 18, .016)
    }
    const height = y1 - y0
    const phase = [dice.between(0, 6), dice.between(0, 6)]
    const shade = (part, y) => {
      const light = Math.exp(-part * 3.2) * 1.05 + .5 * Math.exp(-(1 - part) * 5) + .1
      const share = .82 +
        .18 * Math.sin(y * 3 + phase[0] + Math.sin(part * 6 + phase[1]) * 1.4) * Math.sin(part * 9 + y)
      return light * share
    }
    // only the far side of the glass is drawn, from within: what floats in the water stands in front of it
    let from = geo.vertexCount
    geo.set(GLOW, [1, 1, 1], LIT1).sheet(geo.low ? 32 : 48, geo.low ? 12 : 20,
      (u, v) => [Math.sin(-u * TAU) * depth, y0 + height * v, Math.cos(-u * TAU) * depth]).paint(from, (u, v) => {
        const glow = shade(v, u * TAU)
        return col.map((v, i) => v * .5 * glow + (i === 1 ? .1 * glow * glow : 0))
      })
    // sand, lit from the rim
    from = geo.vertexCount
    geo.set(GLOW, [1, 1, 1], LIT1).sheet(geo.low ? 24 : 36, 5, (u, v) => {
      const y = u * TAU
      const radius = depth * (1 - v)
      return [Math.sin(y) * radius, y0 + .05 + .02 * Math.sin(y * 3 + phase[0]) * v * (1 - v) * 4 + .015 * v,
        Math.cos(y) * radius]
    }).paint(from, (u, v) => {
      const glow = .5 + .5 * (1 - v) + .12 * Math.sin(u * 31) * Math.sin(v * 13)
      return [.09 * glow, .34 * glow, .48 * glow]
    })
    // and the lamp in the lid
    from = geo.vertexCount
    geo.set(GLOW, [1, 1, 1], LIT1).sheet(24, 3, (u, v) => {
      const y = -u * TAU
      const radius = depth * (1 - v)
      return [Math.sin(y) * radius, y1 - .02, Math.cos(y) * radius]
    }).paint(from, (u, v) => {
      const glow = .35 + .65 * v
      return [.2 * glow, .5 * glow, .66 * glow]
    })
    for (let i = 0; i < 15; i++) {
      const y = dice.between(0, TAU)
      const width = depth * dice.between(.1, .85)
      const z2 = dice.between(.02, .07)
      const size = dice.between(.6, 1.2)
      geo.set(CERAMIC, [.2 * size, .22 * size, .24 * size], { rust: 0, grow: .1, variant: 4 }).blob(Math.sin(y) * width,
        y0 + .06, Math.cos(y) * width, z2 * 1.3, z2 * .8, z2, 10, .2)
    }
    const dim = (y, tint) => {
      const glow = shade((y - y0) / height, 0)
      return tint.map((v, i) => v * (.35 + .65 * glow) + col[i] * .05)
    }
    // weed, all the way up towards the other lamp
    for (let i = 0; i < 11; i++) {
      const y = dice.between(0, TAU)
      const radius = depth * Math.sqrt(dice.between(.02, .6))
      const long = height * dice.between(.3, .9)
      const bend = dice.between(0, 6)
      const lean = dice.between(.03, .09)
      const points = []
      for (let j = 0; j <= 14; j++) {
        const share = j / 14
        points.push([Math.sin(y) * radius + Math.sin(share * 5 + bend) * lean * share, y0 + long * share,
          Math.cos(y) * radius + Math.cos(share * 4 + bend) * lean * share])
      }
      geo.set(GLOW, dim(y0 + long * .4, [.004, .022, .03]), LIT1).tube(points, share => .007 * (1 - share) + .002, 5)
      for (let j = 1; j < 14; j++) {
        const pos = points[j]
        const angle = j * 2.4 + bend
        const length = dice.between(.07, .15) * (1.15 - j / 16)
        for (const place of [0, .06]) {
          geo.leaf(pos, [Math.cos(angle + place * 50), 1.5, Math.sin(angle + place * 50)], length, .022, .7, 4, .4)
        }
      }
    }
    // something pale that was already in there. It goes round with the water
    site.turning([0, y0, 0], () => {
      const y = y0 + height * dice.between(.52, .66)
      const JET = [.2, 0]
      const color = [.26, .5, .6]
      geo.push().move(JET[0], y, JET[1]).rotZ(.2)
      const firstVertex = geo.vertexCount
      geo.set(GLOW, [1, 1, 1], LIT1).sheet(28, 8, (u, v) => {
        const angle = v * 1.5
        const size = .148 * Math.cos(angle) * (1 + .03 * Math.cos(u * TAU * 12) * (1 - v))
        return [Math.sin(u * TAU) * size, .115 * Math.sin(angle) - .012 * (1 - v), Math.cos(u * TAU) * size]
      }).paint(firstVertex, (u, v) => {
        const glow = .34 + .22 * v * v + .12 * Math.max(0, Math.cos(u * TAU * 12)) * (1 - v) + (v < .07 ? .2 : 0)
        return [.62 * glow, .95 * glow, 1.1 * glow]
      })
      for (let i = 0; i < 12; i++) {
        const y = i * TAU / 12
        const width = dice.between(.3, .7)
        const turn = dice.between(0, 6)
        geo.set(GLOW, color.map(v => v * .62), LIT1).tube(Array.from({ length: 9 }, (_, i) => {
          const share = i / 8
          const radius = .138 * (1 - share * .45)
          return [Math.cos(y) * radius + Math.sin(share * 7 + turn) * .025 * share, -share * width,
            Math.sin(y) * radius + Math.cos(share * 6 + turn) * .025 * share]
        }), share => .0032 * (1 - share) + .001, 4)
      }
      for (let i = 0; i < 4; i++) {
        const turn = i * 1.57
        geo.set(GLOW, color.map(v => v * .85), LIT1).tube(Array.from({ length: 8 }, (_, i) => {
          const share = i / 7
          return [Math.cos(turn) * .03 + Math.sin(share * 9 + turn) * .02, .02 - share * .3,
            Math.sin(turn) * .03 + Math.cos(share * 9 + turn) * .02]
        }), share => .012 * (1 - share) + .002, 5)
      }
      geo.pop()
      for (let i = 0; i < 46; i++) {
        const y = dice.between(0, TAU)
        const width = depth * Math.sqrt(dice.between(0, .85))
        const y2 = y0 + height * dice.between(.03, .97)
        const z2 = dice.between(.0015, .005)
        geo.set(GLOW, dim(y2, [.14, .38, .5]), LIT1).blob(Math.sin(y) * width, y2, Math.cos(y) * width, z2, z2, z2, 5,
          0)
      }
    }, 'y', .09)
    // bubbles that stopped against the glass
    for (let i = 0; i < 26; i++) {
      const angle = dice.between(0, TAU)
      const y = dice.between(y0 + .1, y1 - .1)
      const radiusX = dice.between(.003, .009)
      geo.set(GLOW, [.12, .36, .5], LIT1).push().rotY(angle).move(0, y, depth - radiusX * .4).blob(0, 0, 0, radiusX,
        radiusX, radiusX * .6, 7, 0).pop()
    }
    // what shows that there is glass
    for (const [first, amount] of [[.4, .012], [.47, .004], [1.9, .008], [3.3, .012], [3.38, .004], [4.9, .008]]) {
      const grip = [Math.sin(first) * (depth + .001), 0, Math.cos(first) * (depth + .001)]
      const halfDeep = [Math.sin(first + amount * 1.6) * (depth + .001), 0,
        Math.cos(first + amount * 1.6) * (depth + .001)]
      geo.set(GLOW, [.06, .2, .3], LIT1).quad([grip[0], y0 + .08, grip[2]], [halfDeep[0], y0 + .08, halfDeep[2]], [
        halfDeep[0],
        y1 - .08,
        halfDeep[2]
      ], [
        grip[0],
        y1 - .08,
        grip[2]
      ])
    }
    const grip = (angle, y, radius) => [Math.sin(angle) * radius, y, Math.cos(angle) * radius]
    const skin = (tint, lay = {}) => geo.set(FLESH, tint, { rust: 0, grow: 0, ...lay })
    for (let i = 0; i < 9; i++) {
      const turnedBy = dice.between(0, TAU)
      const turn = dice.between(.35, 1.1) * (dice.chance(.5) ? 1 : -1)
      const top = dice.between(.55, 1)
      const fat = dice.between(.016, .04)
      const points = []
      for (let j = 0; j <= 26; j++) {
        const share = j / 26
        const y = y0 - .07 + share * (y1 - y0) * top
        const angle = turnedBy + share * turn * 2 + .12 * Math.sin(share * 11 + i)
        const ringRadius = fat * (1 - share) ** .6 + .004
        points.push(
          grip(angle, y, depth + ringRadius * .8 + .05 * Math.max(0, Math.sin(share * 9 + i * 2)) * (1 - share))
        )
      }
      skin([.32, .37, .46]).tube(points, share => fat * (1 - share) ** .6 + .003, 8)
      // one that has reached the cage and taken hold
      for (const j of [7, 11, 15, 19, 22]) {
        if (dice.chance(.25)) continue
        const pos = points[j]
        const bearing = Math.atan2(pos[0], pos[2])
        const side = dice.chance(.5) ? 1 : -1
        const climb = dice.between(.12, .34)
        if (dice.chance(.4)) {
          const bar = Math.round((bearing + side * .1) / TAU * bars)
          const turn = at(bar)
          const points = [pos]
          for (let v = 1; v <= 30; v++) {
            const height = v / 30
            const width = Math.max(0, height - .4) / .6
            if (height < .4) {
              const share = height / .4
              const angle = bearing + (turn - bearing) * share
              const radius = depth + (barRadius - .035 - depth) * share
              points.push(grip(angle, pos[1] + .16 * height, radius))
            } else {
              const u = width * 11
              const innerGrip = grip(turn, 0, barRadius)
              points.push([innerGrip[0] + Math.sin(turn + Math.PI + u) * .029, pos[1] + .064 + width * .2,
                innerGrip[2] + Math.cos(turn + Math.PI + u) * .029])
            }
          }
          skin([.4, .42, .5]).tube(points, share => .011 * (1 - share) + .003, 6)
        } else {
          const points = []
          for (let v = 0; v <= 8; v++) {
            const height = v / 8
            points.push(
              grip(bearing + side * climb * height * 1.1, pos[1] + climb * height * (1.1 - height * .6),
                depth + .008 + .03 * Math.sin(height * 3.1))
            )
          }
          skin([.4, .42, .5]).tube(points, share => .01 * (1 - share) + .002, 6)
        }
      }
    }
    // the pale ones
    for (let i = 0; i < 7; i++) {
      const angle = i * .9 + dice.between(-.2, .2)
      const y = dice.between(.75, roomHeight - .85)
      const size = dice.between(.06, .115)
      geo.push().rotY(angle).move(0, y, depth).rotX(Math.PI / 2 + dice.between(-.35, .15))
      skin([.62, .6, .62]).lathe(0, 0, 0, [[size * .75, 0], [size * .5, .02], [size * .32, size * .7], [size * .45,
        size * 1.1], [size, size * 1.5], [size * 1.08, size * 1.56], [size * .96, size * 1.52], [size * .5, size * 1.2],
        [0, size * 1.05]], 18)
      skin([.8, .62, .6])
      for (let j = 0; j < 9; j++) {
        const thick = j * TAU / 9
        const radius = size * .72
        geo.tube([[Math.cos(thick) * radius * .5, size * 1.12, Math.sin(thick) * radius * .5], [
          Math.cos(thick) * radius * .8,
          size * 1.6,
          Math.sin(thick) * radius * .8
        ], [Math.cos(thick) * radius * 1.05, size * 1.95, Math.sin(thick) * radius * 1.05]], share =>
          .006 * (1 - share) + .002, 5)
      }
      geo.pop()
    }
    geo.set(STEEL, [.62, .62, .6], OLD)
    for (let i = 0; i < bars; i++) {
      const points = grip(at(i), 0, barRadius)
      geo.cyl([points[0], .4, points[2]], [points[0], roomHeight - .4, points[2]], .015, .015, 8, false).lathe(
        points[0],
        .41,
        points[2],
        [[.032, 0], [.032, .012], [.016, .03]],
        10
      )
    }
    for (const y of [1.02, roomHeight - .8]) {
      geo.tube(Array.from({ length: 49 }, (_, i) => grip(i * TAU / 48, y, barRadius)), .014, 6)
    }
    geo.push().rotY(at(.5))
    geo.set(CERAMIC, [.2, .23, .24], PAINTED).slab(-.24, .1, 1.1, .24, .31, 1.235, .01)
    geo.pop()
    geo.push().rotY(at(.5))
    geo.set(STEEL, BRASS, WORN).slab(-.2, .13, 1.234, .2, .28, 1.24, .002)
    text(geo, ' ', 0, .205, 1.241, .12, [.5, .36, .15], { ink: 1, width: .36 })
    text(geo, 'DO NOT TAP', 0, .205, 1.242, .05, [.5, .36, .15], { ink: 1 })
    geo.pop()
    // a small star in it, at the height of a hand
    geo.push().rotY(at(.5))
    geo.set(CERAMIC, [.75, .88, .95], { rust: 0, grow: 0, variant: 2 })
    for (let i = 0; i < 9; i++) {
      const y = i * .7 + dice.between(-.2, .2)
      const long = dice.between(.03, .085)
      const sine = Math.sin(y)
      const cosine = Math.cos(y)
      const pointAt = (along, width) => {
        const u = (along * sine + width * cosine) / depth
        return [Math.sin(u) * (depth + .002), 1.45 + along * cosine - width * sine, Math.cos(u) * (depth + .002)]
      }
      geo.quad(pointAt(0, .0013), pointAt(long, .0003), pointAt(long, -.0003), pointAt(0, -.0013), null)
    }
    geo.pop()
  })
  geo.pop()
  geo.hit(x, roomHeight / 2, z, 2.1, roomHeight, 2.1)
  for (let i = 0; i < 4; i++) {
    const y = i * 1.5708 + .785
    site.lamp([x + Math.cos(y) * 1.5, roomHeight / 2, z + Math.sin(y) * 1.5], col, 1, 7)
  }
  for (const index of [0, 1.5708, 3.1416, 4.7124]) {
    site.use('look', [x + Math.cos(index) * 1.05, 1.4, z + Math.sin(index) * 1.05], { what: 'tank',
      label: 'Look closer' })
  }
}
