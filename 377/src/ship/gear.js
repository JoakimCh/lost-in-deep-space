// Things for the body: weights and running machines for the gym, and what hangs and lies in the freezers.
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { cushion } from './cushion.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, RUBBER, FABRIC, CERAMIC, PAPER } = MATERIAL
const IRON = [.13, .13, .14]
const HOUSE = { rust: .3, grow: .1, variant: 4 }

// a cast plate, raised at the rim and the hub
const disc = (geo, radius, width, seg = 28) => {
  const left = radius * .74
  const angle = radius * .3
  const thick = width / 2
  geo.lathe(0, 0, 0, [[.02, -thick * .8], [angle * .85, -thick * .8], [angle, -thick * .4], [left, -thick * .4], [
    left + .014,
    -thick
  ], [radius - .004, -thick], [radius, -thick + .005], [radius, thick - .005], [radius - .004, thick], [left + .014,
    thick], [left, thick * .4], [angle, thick * .4], [angle * .85, thick * .8], [.02, thick * .8]], seg)
}

// bench, bar on its stand, and a rack of dumbbells of which somebody left one out
export function weights(site) {
  const { geo, dice } = site
  const y = 1.07
  const x = -.55
  geo.set(CERAMIC, [.5, .1, .08], { rust: 0, grow: .1, variant: 4 }).push().move(0, .4, .7)
  cushion(geo, dice, 1.2, .1, .3, { sag: .015, crown: .012, stepsU: 18, stepsV: 9, split: .6, piping: [.12, .1, .1] })
  geo.pop()
  geo.hit(0, .5, .7, 1.3, 1, 1.5)
  geo.solid = false
  geo.set(CERAMIC, [.2, .2, .22], HOUSE).slab(-.56, .345, .61, .56, .395, .79, .008)
  for (const u of [-.42, .46]) {
    geo.slab(u - .03, .03, .67, u + .03, .35, .73, .006).slab(u - .035, 0, .48, u + .035, .035, .92, .008)
  }
  geo.slab(-.42, .1, .68, .46, .15, .72, .006)
  for (const z of [.35, 1.05]) {
    geo.set(CERAMIC, [.2, .2, .22], HOUSE).slab(x - .03, 0, z - .03, x + .03, y - .02, z + .03, .006).slab(x - .3, 0,
      z - .035, x + .2, .035, z + .035, .008)
    geo.set(STEEL, [.9, .9, .88], { rust: .3 }).tube([[x - .02, y - .06, z], [x + .01, y - .032, z], [x + .06, y - .03,
      z], [x + .075, y + .045, z]], .012, 7)
    for (let i = 0; i < 5; i++) {
      geo.set(RUBBER, [.1, .1, .1], { rust: 0, grow: 0 }).slab(x + .029, .5 + i * .09, z - .008, x + .0315,
        .516 + i * .09, z + .008, 0)
    }
  }
  geo.set(CERAMIC, [.2, .2, .22], HOUSE).slab(x - .02, .3, .36, x + .02, .34, 1.04, .006)
  geo.set(STEEL, [1.6, 1.6, 1.6], { rust: .3 }).cyl([x, y, -.2], [x, y, 1.6], .014, .014, 12)
  for (const side of [-1, 1]) {
    const heightOf = share => .7 + side * share
    geo.cyl([x, y, heightOf(.5)], [x, y, heightOf(.9)], .024, .024, 14).cyl([x, y, heightOf(.49)], [x, y,
      heightOf(.51)], .036, .036, 14)
    let share = .535
    for (const [radius, width, color] of [[.215, .05, IRON], [.215, .05,
      dice.pick([IRON, [.42, .07, .05], [.08, .16, .36]])], [.13, .032, IRON]])
    {
      geo.push().move(x, y, heightOf(share + width / 2)).rotX(Math.PI / 2)
      geo.set(CERAMIC, color, HOUSE)
      disc(geo, radius, width)
      geo.pop()
      share += width + .002
    }
    geo.set(STEEL, [1.1, 1.1, 1.1], { rust: .3 }).cyl([x, y, heightOf(share + .004)], [x, y, heightOf(share + .03)],
      .036, .036, 14).cyl([x, y + .03, heightOf(share + .017)], [x, y + .062, heightOf(share + .017)], .007, .007, 6)
  }
  const bell = (radius0, color) => {
    geo.set(STEEL, [1.3, 1.3, 1.3], { rust: .25 }).cyl([0, 0, -.07], [0, 0, .07], .015, .015, 10)
    for (const side of [-1, 1]) {
      geo.set(CERAMIC, IRON, HOUSE).cyl([0, 0, side * .062], [0, 0, side * (.075 + radius0)], radius0, radius0, 6).cyl([
        0,
        0,
        side * (.075 + radius0)
      ], [0, 0, side * (.081 + radius0)], radius0 * .9, radius0 * .82, 6)
      geo.set(CERAMIC, color, { rust: 0, grow: 0, variant: 4 }).cyl([0, 0, side * (.081 + radius0)], [0, 0,
        side * (.083 + radius0)], radius0 * .5, radius0 * .5, 14)
    }
  }
  geo.set(CERAMIC, [.2, .2, .22], HOUSE)
  for (const u of [.82, 1.6]) {
    geo.slab(u - .02, 0, .08, u + .02, .78, .13, .006).slab(u - .025, 0, .06, u + .025, .035, .52, .008)
  }
  for (const [tall, z] of [[.3, .32], [.66, .22]]) {
    for (const height of [-.09, .09]) {
      geo.slab(.82, tall - .03 - height * .2, z + height - .018, 1.6, tall - .006 - height * .2, z + height + .018,
        .004)
    }
    for (const u of [.82, 1.6]) geo.slab(u - .015, tall - .06, .1, u + .015, tall - .02, z + .1, .004)
  }
  const gone = dice.whole(0, 7)
  for (let i = 0; i < 8; i++) {
    const top = i > 3
    const height = .036 + (i % 4) * .006 + (top ? 0 : .012)
    const tint = [[.7, .55, .12], [.12, .3, .5], [.5, .1, .07], [.7, .68, .6]][i % 4]
    geo.push()
    if (i === gone) {
      geo.move(1.15 + dice.between(-.2, .2), height * .87, .85).rotY(dice.between(.4, 1.4))
    } else {
      geo.move(.93 + (i % 4) * .185, (top ? .66 : .3) + height * .8, top ? .22 : .32)
    }
    bell(height, tint)
    geo.pop()
  }
  geo.solid = true
  geo.hit(1.21, .4, .28, .84, .8, .44)
}

// What it shows whoever is running: time and metres, and a lap of dots. In a frame of its own, facing +z
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 4: 'fgbc', 7: 'abc' }

function readout(geo, on) {
  const smooth = { rust: 0, grow: 0, variant: 2 }
  const dot = (paint, x0, y0, x1, y1) =>
    geo.set(on ? MATERIAL.LAMP : CERAMIC, on ? paint : [.075, .08, .08], on ? { rust: 0, grow: 0, variant: 1 } : smooth)
      .slab(x0, y0, .0225, x1, y1, .024, 0)
  geo.set(CERAMIC, [.8, .8, .76], { rust: .15, grow: .15, variant: 4 }).slab(-.29, -.13, -.03, .29, .15, .018, .022)
  geo.set(CERAMIC, [.03, .032, .035], smooth).slab(-.26, -.1, .012, .26, .12, .0215, .004)
  for (const [word, x, y, parts] of [['0714', -.235, .045, [.9, .5, .15]], ['0242', -.235, -.075, [.35, .9, .55]]]) {
    for (let i = 0; i < 4; i++) {
      const wide = x + i * .042 + (i > 1 ? .012 : 0)
      const width = .026
      const high = .048
      const share = .005
      const SEGMENTS = { a: [0, high - share, width, high], g: [0, high / 2 - share / 2, width, high / 2 + share / 2],
        d: [0, 0, width, share], f: [0, high / 2, share, high], b: [width - share, high / 2, width, high],
        e: [0, 0, share, high / 2], c: [width - share, 0, width, high / 2] }
      for (const segment of on ? SEG[word[i]] : 'abcdefg') {
        const [x0, y0, x1, y1] = SEGMENTS[segment]
        dot(parts, wide + x0, y + y0, wide + x1, y + y1)
      }
    }
  }
  for (let i = 0; i < 22; i++) {
    const angle = i / 22 * Math.PI * 2
    const x = .11 + Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** .6 * .115
    const y = .01 + Math.sign(Math.sin(angle)) * Math.abs(Math.sin(angle)) ** .8 * .075
    if (on && i > 9) {
      geo.set(CERAMIC, [.075, .08, .08], smooth).slab(x - .005, y - .005, .0225, x + .005, y + .005, .024, 0)
    } else {
      dot([.35, .9, .55], x - .005, y - .005, x + .005, y + .005)
    }
  }
}

// the console on the wall side, the belt running out into the room
export function treadmill(site, x) {
  const { geo, dice } = site
  const pale = [.74, .73, .68]
  geo.set(CERAMIC, [.2, .2, .22], HOUSE).slab(x - .36, .05, .4, x + .36, .14, 1.8, .012)
  geo.solid = false
  geo.set(CERAMIC, pale, HOUSE).slab(x - .39, .04, .08, x + .39, .27, .5, .06).slab(x - .34, .2, .3, x + .34, .235, .56,
    .015)
  geo.set(CERAMIC, [.05, .05, .05], HOUSE)
  for (let i = 0; i < 6; i++) {
    geo.slab(x - .2, .272, .18 + i * .035, x + .2, .2735, .192 + i * .035, 0)
  }
  geo.set(RUBBER, [.55, .55, .55], { rust: 0, grow: .1 }).slab(x - .25, .14, .5, x + .25, .153, 1.72, .002).cyl([
    x - .25,
    .105,
    1.74
  ], [x + .25, .105, 1.74], .048, .048, 16)
  geo.set(CERAMIC, [.75, .75, .7], HOUSE).slab(x - .02, .1535, 1.0, x + .02, .1545, 1.5, 0)
  for (const side of [-1, 1]) {
    const hereX = x + side * .315
    geo.set(CERAMIC, pale, HOUSE).slab(hereX - .055, .12, .5, hereX + .055, .172, 1.78, .012)
    geo.set(RUBBER, [.35, .35, .35], { rust: 0, grow: .1 })
    for (const width of [-.026, 0, .026]) {
      geo.slab(hereX + width - .008, .172, .56, hereX + width + .008, .176, 1.7, .001)
    }
    geo.set(RUBBER, [.3, .3, .3], { rust: 0 }).cyl([hereX, 0, 1.68], [hereX, .06, 1.68], .035, .03, 12).cyl([hereX, 0,
      .2], [hereX, .06, .2], .035, .03, 12)
    geo.set(STEEL, [1.1, 1.1, 1.1], { rust: .3 }).tube(
      curve([[x + side * .34, .2, .3], [x + side * .34, .75, .22], [x + side * .33, 1.12, .2], [x + side * .3, 1.17,
        .24]], 12),
      .024,
      10
    )
    geo.tube(curve([[x + side * .335, .98, .2], [x + side * .335, 1, .4], [x + side * .335, .97, .82]], 8), .018, 8)
    geo.set(RUBBER, [.3, .3, .3], { rust: 0, grow: .1 }).cyl([x + side * .335, 1, .5], [x + side * .335, .968, .83],
      .026, .026, 12)
  }
  geo.set(CERAMIC, pale, HOUSE).slab(x - .33, 1.05, .14, x + .33, 1.1, .34, .015)
  geo.set(CERAMIC, [.6, .06, .04], { rust: 0, grow: 0, variant: 4 }).cyl([x, 1.1, .29], [x, 1.115, .29], .022, .02, 14)
    .tube([[
      x,
      1.112,
      .29
    ], [x + .05, .98, .36], [x + .09, .8, .33], [x + .1, .72, .3]], .003, 4)
  const on = dice.chance(.35)
  geo.push().move(x, 1.24, .2).rotX(-.3)
  readout(geo, on)
  geo.pop()
  if (on) site.lamp([x, 1.25, .4], [.12, .3, .16], 1, 2)
  geo.solid = true
  geo.hit(x, .1, .95, .8, .2, 1.7)
  geo.hit(x, .6, .2, .7, 1.2, .14)
}

// A side of meat on its hook at the origin, 1.35 m long, sewn into muslin and tied; without the cloth where the cold
// has gone
const SIDE = [[0, .012, .012], [.03, .045, .035], [.09, .075, .055], [.22, .19, .13], [.33, .195, .14], [.46, .135,
  .11], [.6, .17, .135], [.76, .185, .14], [.88, .13, .105], [.95, .085, .07], [.985, .05, .04], [1, .004, .004]]

export function carcass(geo, dice, tint, cloth, material) {
  // cut down the middle, so one side is flat
  const list = dice.between(1.2, 1.42)
  const phase = dice.between(0, 6)
  const bend = dice.between(-.05, .05)
  const fat = dice.between(.88, 1.1)
  const at = (u, v, lay = 0) => {
    let i = 1
    while (i < SIDE.length - 1 && SIDE[i][0] < v) i++
    const [below, above] = [SIDE[i - 1], SIDE[i]]
    const share = (v - below[0]) / (above[0] - below[0])
    const round = share * share * (3 - 2 * share)
    const angle = u * TAU
    const tie = cloth
      ? Math.exp(-(((v - .1) / .02) ** 2)) + .6 * Math.exp(-(((v - .46) / .018) ** 2)) +
        Math.exp(-(((v - .93) / .018) ** 2))
      : 0
    const fold = cloth
      ? .007 * Math.cos(angle * 9 + v * 7 + phase) *
        (Math.exp(-(((v - .1) / .09) ** 2)) + Math.exp(-(((v - .93) / .09) ** 2)) + .35)
      : .006 * Math.sin(angle * 3 + v * 21 + phase)
    const radius = (below[1] + (above[1] - below[1]) * round) * fat * (1 - .1 * tie) + fold + lay
    const farZ = (below[2] + (above[2] - below[2]) * round) * fat * (1 - .1 * tie) + fold + lay
    return [Math.cos(angle) * radius + bend * Math.sin(v * 3.1), -v * list,
      Math.sin(angle) * farZ * (Math.sin(angle) < 0 ? .62 : 1)]
  }
  const from = geo.vertexCount
  geo.set(cloth ? FABRIC : MATERIAL.FLESH, tint, material).sheet(cloth ? 30 : 20, 30, (u, v) => at(u, v), 3.2)
  if (cloth) {
    geo.weave(from, 2.2)
    geo.set(FABRIC, [.55, .4, .24], material)
    for (const v of [.1, .46, .93]) {
      geo.tube(Array.from({ length: 17 }, (_, i) => at(i / 16, v, .004)), .005, 5)
    }
  }
}

export function frozen(...args) {
  return made('card', frozen_, args)
}

function frozen_(geo, dice, x, y, width, height, cold) { // one thing on a freezer shelf, between z .1 and .48
  const painted = { rust: cold ? .02 : .5, grow: cold ? 0 : .15, variant: 4 }
  const kind = dice.weighted({ carton: 5, tub: 2.4, parcel: 2.4, bag: 2 })
  const was = geo.solid
  let top = height
  geo.solid = false
  if (kind === 'tub') {
    const round = Math.min(width, .15)
    const fullTop = top = Math.min(height, .3)
    const tint = dice.pick([[.86, .86, .82], [.3, .45, .6], [.75, .68, .45]])
    geo.set(CERAMIC, tint, painted).lathe(x, y, .28, [[0, 0], [round * .84, 0], [round * .86, .01], [round * .96,
      fullTop - .04], [0, fullTop - .04]], 22)
    geo.set(CERAMIC, dice.pick([[.6, .12, .09], [.14, .28, .5], [.8, .8, .76]]), painted).lathe(x, y + fullTop - .045,
      .28, [[round * .97, 0], [round * 1.03, 0], [round * 1.03, .03], [round * .98, .038], [round * .9, .03], [0, .03]],
      22)
    geo.set(PAPER, [1, .97, .88], { rust: 0, variant: dice.whole(0, 7) % 3 }).sheet(5, 1, (u, v) => {
      const left = 1.5708 + (.5 - u) * .9
      const radius = round * .93
      return [x + Math.cos(left) * (radius + .003), y + fullTop * .28 + v * fullTop * .38,
        .28 + Math.sin(left) * (radius + .003)]
    })
  } else if (kind === 'bag') {
    const count = Math.max(1, Math.round(height / .13))
    const tint = dice.pick([[.3, .5, .3], [.75, .72, .62], [.62, .3, .2]])
    top = count * .085 + .015
    for (let i = 0; i < count; i++) {
      const yaw = dice.between(-.14, .14)
      const phase = dice.between(0, 6)
      const cosine = Math.cos(yaw)
      const sine = Math.sin(yaw)
      const fromX = x + dice.between(-.012, .012)
      geo.set(CERAMIC, tint.map(v => v * dice.between(.85, 1.1)), painted).sheet(12, 10, (u, v) => {
        const share = 1 - 2 * u
        const farZ = 2 * v - 1
        const round = Math.max(0, 1 - share ** 4) * Math.max(0, 1 - farZ ** 4)
        const high = .1 * round ** .45 + .006 * Math.sin(share * 7 + phase) * Math.sin(farZ * 8 + phase * 2) * round
        const x = share * width * (1 - .1 * farZ * farZ)
        const z = farZ * .175
        return [fromX + x * cosine - z * sine, y + i * .085 + .004 + high, .28 + x * sine + z * cosine]
      })
    }
  } else if (kind === 'parcel') {
    const fullTop = top = Math.min(height, .22)
    const thick = [.62, .5, .34]
    geo.push().move(x, y, .28).rotY(dice.between(-.1, .1))
    geo.set(CERAMIC, thick, painted).slab(-width * .95, 0, -.16, width * .95, fullTop, .16, .03)
    geo.set(FABRIC, [.75, .65, .5], { rust: 0, grow: 0 })
    for (const u of [-.3, .3]) geo.box(u * width, fullTop / 2, 0, .006, fullTop + .006, .326, 0)
    geo.box(0, fullTop / 2, 0, width * 1.9 + .006, fullTop + .006, .006, 0)
    geo.set(PAPER, [1, .97, .88], { rust: 0, variant: dice.whole(0, 7) % 3 }).slab(-width * .6, fullTop * .3, .16,
      -width * .6 + .1, fullTop * .3 + .07, .166, 0)
    geo.pop()
  } else {
    const tint = dice.pick([[.56, .42, .27], [.6, .47, .31], [.74, .74, .7], [.35, .46, .55]])
    geo.push().move(x, y, .28).rotY(dice.between(-.05, .05))
    geo.set(CERAMIC, tint, painted).slab(-width, 0, -.18, width, height, .18, .006)
    geo.set(CERAMIC, [.72, .62, .42], painted).slab(-.025, height - .001, -.181, .025, height + .0015, .181, 0).slab(
      -.025,
      height * .7,
      .18,
      .025,
      height,
      .1815,
      0
    )
    geo.set(CERAMIC, tint.map(v => v * .55), painted).slab(-width, height * .93, .18, -.03, height * .938, .1808, 0)
      .slab(.03, height * .93, .18, width, height * .938, .1808, 0)
    geo.set(PAPER, dice.pick([[1, .97, .88], [1, .97, .88], [.9, .4, .3]]), { rust: 0, variant: dice.whole(0, 7) % 3 })
      .slab(-width * .72, height * .2, .18, -width * .72 + .11, height * .2 + .08, .1825, 0)
    geo.pop()
  }
  geo.solid = was
  return top // how high it came
}

// painted lines, worn where people ran most. halfWide, halfDeep: half length and half width of the field
export function court(geo, dice, halfWide, halfDeep) {
  const width = .025
  const line = (pos, to) => {
    const count = Math.max(1, Math.round(Math.hypot(to[0] - pos[0], to[1] - pos[1]) / .45))
    const distance = Math.hypot(to[0] - pos[0], to[1] - pos[1])
    const alongX = (to[0] - pos[0]) / distance
    const alongZ = (to[1] - pos[1]) / distance
    for (let i = 0; i < count; i++) {
      if (dice.chance(.09)) continue
      const from = i / count * distance + (dice.chance(.12) ? .1 : 0)
      const to = (i + 1) / count * distance
      const pointAt = (amount,
        segment) => [pos[0] + alongX * amount - alongZ * segment, .004, pos[1] + alongZ * amount + alongX * segment]
      geo.quad(pointAt(from, -width), pointAt(from, width), pointAt(to, width), pointAt(to, -width), [0, 1, 0])
    }
  }
  const was = geo.solid
  geo.solid = false
  geo.set(CERAMIC, [.62, .6, .54], { rust: .3, grow: .12, variant: 4 })
  line([-halfWide, -halfDeep], [halfWide, -halfDeep])
  line([halfWide, -halfDeep], [halfWide, halfDeep])
  line([halfWide, halfDeep], [-halfWide, halfDeep])
  line([-halfWide, halfDeep], [-halfWide, -halfDeep])
  line([0, -halfDeep], [0, halfDeep])
  geo.set(CERAMIC, [.6, .42, .07], { rust: .3, grow: .12, variant: 4 })
  const radius = Math.min(halfDeep * .8, 1.8)
  const placeAt = i => [Math.cos(i * TAU / 28) * radius, Math.sin(i * TAU / 28) * radius]
  for (let i = 0; i < 28; i++) {
    if (dice.chance(.93)) line(placeAt(i), placeAt(i + 1))
  }
  geo.solid = was
}
