// Things that are only kept: sacks on a pallet, carpets rolled up, tins of paint, and something under a tarpaulin that
// nobody has lifted for a long time.
import { MATERIAL } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { cushion } from './cushion.js'
import { text } from './signs.js'

const { STEEL, FABRIC, CERAMIC, TIMBER, DIRT } = MATERIAL
const WOOD = [1.25, .95, .62]
const WORN = { rust: .3, grow: .15 }
const CLEAN = { rust: 0, grow: .15 }
const TAU = 6.2832

const smooth = (from, to, v) => {
  const tilt = Math.max(0, Math.min(1, (v - from) / (to - from)))
  return tilt * tilt * (3 - 2 * tilt)
}

function pallet(geo, width, z0, z1) {
  geo.set(TIMBER, WOOD.map(v => v * .85), WORN)
  for (const x of [-width / 2 + .05, 0, width / 2 - .05]) {
    geo.slab(x - .05, 0, z0, x + .05, .09, z1, .005)
  }
  const count = Math.round((z1 - z0) / .14)
  for (let i = 0; i < count; i++) {
    const z = z0 + (i + .5) * (z1 - z0) / count
    geo.slab(-width / 2, .09, z - .05, width / 2, .112, z + .05, .004)
  }
}

Object.assign(PROPS, alone({
  sacks(site) {
    const { geo, dice } = site
    const [name, grain] = dice.pick([['SEED BARLEY', [1.5, 1.1, .5]], ['SEED OATS', [1.5, 1.25, .75]], ['PEAT', [.3, .2,
      .13]], ['BONE MEAL', [1.4, 1.35, 1.2]], ['SALT', [1.7, 1.7, 1.7]]])
    const jute = dice.pick([[.72, .56, .36], [.8, .7, .52], [.62, .54, .42]])
    const rows = dice.whole(2, 4)
    pallet(geo, 1.5, .1, 1)
    let y = .11
    const sack = (x, y, z, turn, angle = 0) => {
      geo.push().move(x, y, z).rotY(turn).rotX(angle)
      geo.set(FABRIC, jute.map(v => v * dice.between(.85, 1.1)), CLEAN)
      cushion(geo, dice, .7, .2, .42, { round: .095, crown: .03, sag: dice.between(0, .035), stepsU: 14, stepsV: 11 })
      for (const leftRight of [-1, 1]) {
        for (const side of [-1, 1]) geo.blob(leftRight * .33, .1, side * .17, .045, .03, .03, 7, .1)
      }
      text(geo, name, 0, .1, .2125, .055, [.12, .1, .08], { ink: 1, width: .45, pad: 0 })
      site.hold?.('grain', 0, .1, 0, .68, .19, .4)
      geo.pop()
    }
    for (let j = 0; j < rows; j++) {
      if (j & 1) {
        for (const x of [-.5, 0, .5]) sack(x, y, .55, 1.5708 + dice.between(-.06, .06))
      } else {
        for (const x of [-.37, .37]) {
          for (const z of [.32, .77]) sack(x + dice.between(-.02, .02), y, z, dice.between(-.06, .06))
        }
      }
      y += .185
    }
    if (dice.chance(.6)) { sack(dice.between(-.3, .3), y, .5, dice.between(-.6, .6)) }
    geo.solid = false
    if (dice.chance(.6)) {
      const x = dice.between(-.5, .5)
      geo.set(name === 'PEAT' ? DIRT : CERAMIC, grain.map(v => v * .55), { rust: 0, grow: .1,
        variant: name === 'PEAT' ? 0 : 4 }).lathe(x, .001, 1.14, [[.26, 0], [.17, .035], [.07, .085], [0, .1]], 18)
      for (let i = 0; i < 26; i++) {
        const turn = dice.between(0, TAU)
        const width = .2 + dice.random() ** 2 * .45
        geo.blob(x + Math.cos(turn) * width, .004, 1.14 + Math.abs(Math.sin(turn)) * width * .8, .008, .005, .006, 5, 0)
      }
    }
    geo.solid = true
    geo.hit(0, y / 2, .55, 1.5, y, .92)
    site.surf([.1, y + .04, .75])
  },
  rolls(site) { // carpets and canvas, stood on end against the wall
    const { geo, dice } = site
    const count = dice.whole(5, 8)
    geo.set(STEEL, [.9, .88, .82], WORN).cyl([-1.2, 1.15, .52], [1.2, 1.15, .52], .014, .014, 7)
    for (const x of [-1.2, 1.2]) geo.tube([[x, 1.15, 0], [x, 1.15, .52]], .014, 7)
    let x = -1.05
    // the loose edge
    for (let i = 0; i < count && x < 1.05; i++) {
      const width = dice.between(.07, .125)
      const height = dice.between(1.5, 2.25)
      const z = .2 + width + dice.between(0, .06)
      const tint = dice.pick([[.5, .14, .12], [.2, .3, .42], [.62, .55, .4], [.24, .34, .24], [.5, .38, .2], [.75, .72,
        .64]])
      x += width
      geo.push().move(x, 0, z).rotX(-.075).rotZ(dice.between(-.03, .03))
      geo.set(MATERIAL.CARPET, tint, CLEAN).cyl([0, 0, 0], [0, height, 0], width, width * 1.02, 22)
      geo.slab(width * .55, .005, width * .5, width * .72, height - .005, width * 1.03, .006)
      // and how it was rolled
      geo.set(FABRIC, tint.map(v => v * .45), CLEAN)
      {
        const pointCount = geo.low ? 26 : 52
        const turns = 3.5
        geo.tube(Array.from({ length: pointCount + 1 }, (_, i) => {
          const turn = i / pointCount * turns * TAU
          const radius = width * (.12 + .84 * i / pointCount)
          return [Math.cos(turn) * radius, height + .002, Math.sin(turn) * radius]
        }), .0045, 4)
      }
      geo.set(FABRIC, [.85, .78, .6], CLEAN)
      for (const y of [height * .25, height * .72]) {
        geo.tube(
          Array.from({ length: 19 },
            (_,
              innerI) => [Math.cos(innerI / 18 * TAU) * (width * 1.03 + .004),
              y + .008 * Math.sin(innerI / 18 * TAU + i), Math.sin(innerI / 18 * TAU) * (width * 1.03 + .004)]),
          .006,
          5
        )
      }
      geo.pop()
      x += width + dice.between(.01, .06)
    }
    geo.hit(0, 1, .27, 2.4, 2, .5)
  },
  tins(site) { // paint for a ship that was painted end to end every eleven years
    const { geo, dice } = site
    const cols = [[.5, .62, .58], [.86, .66, .24], [.7, .2, .14], [.85, .84, .78], [.3, .42, .52]]
    const tin = (x, y, z, open = 0) => {
      const col = dice.pick(cols)
      const angle = dice.between(0, TAU)
      const depth = .085
      geo.push().move(x, y, z).rotY(angle)
      geo.set(STEEL, [1.25, 1.24, 1.2], { rust: .3, grow: .06 }).lathe(0, 0, 0, [[0, 0], [depth - .004, 0], [depth,
        .004], [depth, .006], [depth - .003, .01], [depth - .003, .188], [depth + .001, .192], [depth + .001, .2],
        ...open
          ? [[depth - .012, .2], [depth - .012, .12], [0, .12]]
          : [[depth - .014, .2], [depth - .016, .194], [0, .194]]], 22)
      geo.set(CERAMIC, col.map(v => v * 1.1), { rust: 0, grow: .06, variant: 4 }).lathe(0, .03, 0, [[depth - .001, 0], [
        depth - .001,
        .13
      ]], 22)
      if (open) geo.cyl([0, .121, 0], [0, .123, 0], depth - .013, depth - .013, 20)
      for (let index = dice.whole(0, 3); index--;) {
        const angle = dice.between(-1, 1)
        const length = dice.between(.03, .15)
        geo.push().rotY(angle)
        geo.slab(-.006, .198 - length, depth - .001, .006, .199, depth + .003, .002)
        geo.blob(0, .198 - length, depth + .001, .008, .011, .004, 7, 0)
        geo.pop()
      }
      geo.set(STEEL, [1.3, 1.3, 1.3], WORN).tube(
        Array.from({ length: 11 },
          (_,
            i) => [Math.cos(i / 10 * Math.PI) * (depth + .004), .15 - Math.sin(i / 10 * Math.PI) * .1,
            Math.sin(i / 10 * Math.PI) * .03 + depth * .55 * Math.sin(i / 10 * Math.PI)]),
        .002,
        4
      )
      geo.pop()
    }
    geo.set(STEEL, [.7, .72, .7], WORN)
    for (const x of [-1.05, 0, 1.05]) {
      for (const z of [.07, .5]) geo.slab(x - .018, 0, z - .018, x + .018, 1.35, z + .018, .003)
    }
    geo.set(TIMBER, WOOD, WORN)
    for (const y of [.12, .54, .96]) {
      geo.slab(-1.08, y, .05, 1.08, y + .028, .52, .005)
      for (let x = -.93; x < .95; x += .205) {
        for (const z of [.16, .385]) {
          if (dice.chance(.8)) {
            tin(x + dice.between(-.01, .01), y + .028, z)
            if (y < .9 && dice.chance(.35)) continue
          }
        }
      }
    }
    for (let i = dice.whole(1, 3); i--;) tin(dice.between(-.9, .9), .001, .72 + dice.between(0, .12), 1)
    {
      const x = dice.between(-.5, .5)
      geo.push().move(x, .012, .82).rotY(dice.between(0, 3))
      geo.set(TIMBER, [1.4, .95, .5], CLEAN).slab(-.13, 0, -.012, .02, .016, .012, .006)
      geo.set(STEEL, [1.2, 1.2, 1.2], WORN).slab(.02, 0, -.028, .06, .014, .028, .002)
      geo.set(FABRIC, dice.pick(cols).map(v => v * .7), CLEAN).slab(.06, .001, -.027, .12, .012, .027, .004)
      geo.pop()
    }
    geo.hit(0, .68, .28, 2.2, 1.36, .5)
    site.surf([.4, .995, .47])
  },
  tarp(site) { // whatever it is, it was worth covering
    const { geo, dice } = site
    const tint = dice.pick([[.36, .42, .34], [.3, .38, .46], [.62, .54, .36]])
    const humps = [[-.62, dice.between(.35, .5), dice.between(.7, 1.25)], [dice.between(-.1, .15),
      dice.between(.3, .45), dice.between(1, 1.65)], [.66, dice.between(.3, .42), dice.between(.5, 1.1)]]
    const phase = [dice.between(0, 6), dice.between(0, 6), dice.between(0, 6)]
    const width = 1.32
    const top = x => {
      let height = 0
      for (const [first, amount, y] of humps) {
        height = Math.max(height, y * (1 - smooth(amount * .85, amount + .28, Math.abs(x - first)) * .9))
      }
      const sag = 1 - smooth(width - .32, width - .02, Math.abs(x))
      return Math.max(.012, height * sag)
    }
    const slack = x => (top(x - .09) + 2 * top(x) + top(x + .09)) / 4
    const vertexStart = geo.vertexCount
    const crease = (x, at) =>
      .016 * (1 - Math.abs(Math.sin(x * 5 + at * 7 + phase[0])) * 1.7) +
      .011 * (1 - Math.abs(Math.sin(x * 9 - at * 11 + phase[1])) * 1.7)
    geo.set(FABRIC, tint, { rust: 0, grow: .22 }).sheet(64, 34, (u, v) => {
      const x = (1 - u * 2) * width
      const height = slack(x)
      const depth = .74 + .08 * Math.sin(x * 2 + phase[0])
      const wave = .5 + .5 * Math.sin(x * 9 + phase[1] + Math.sin(x * 4) * 1.4)
      const sine = Math.sin(x * 23 + phase[2])
      if (v < .42) {
        const size = v / .42
        return [x, height - .02 * Math.sin(size * 3.14) * (.5 + wave) + .006 * sine * size +
          crease(x, size) * Math.min(1, height * 4), .06 + (depth - .06) * size]
      }
      const share = (v - .42) / .58
      const y = height * (1 - smooth(0, 1, share) * .15 - share * .85)
      const out = share * share * (.1 + .1 * wave) + .035 * wave * share + .012 * sine * share
      return [x * (1 + share * .03), Math.max(.008 + .01 * wave * (share > .97 ? 1 : 0), y),
        depth + .05 * Math.sin(Math.min(1, share * 6) * 1.5708) + out + crease(x, 1 + share) * (1 - share) * .8]
    })
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
      geo.uv[firstVertex * 2] *= 9
      geo.uv[firstVertex * 2 + 1] *= 7
    }
    // roped down
    geo.set(FABRIC, [.95, .85, .6], CLEAN)
    for (const x of [-.55, .5]) {
      const height = slack(x)
      geo.tube([[x, height * .5, .05], [x, height + .012, .1], [x + .01, height + .004, .45], [x, height + .01, .77], [
        x + .02,
        height * .72,
        .86
      ], [x, height * .35, .92], [x + .03, .02, 1]], .009, 6)
    }
    const height = Math.max(...humps.map(hump => hump[2]))
    geo.hit(0, height * .42, .45, 2.2, height * .84, .84)
    site.use('look', [0, Math.min(1.1, height * .7), .8], { what: 'tarp', label: 'Something under a tarpaulin' })
  }
}))
