// The small ship in the dock: plates over a dark hull, a cockpit in the nose, a black belly, wings with a real section
// and three engines. Its own dice (stream 256), so a phone can leave details out.
import { made } from './made.js'
import { MATERIAL } from './geo.js'
import { cable } from './fittings.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'
import * as V from '../lib/vectors.js'

const { PANEL, STEEL, CERAMIC, RUBBER, TREAD } = MATERIAL
const SHINE = { rust: .15, grow: .06 }
const WORN = { rust: .5, grow: .12 }
const DARK = [.45, .45, .45]
const HALF_LONG = 7.8
const PROF = [[0, 1.3], [.3, 1.5], [1, 1.72], [2, 1.88], [3, 1.96], [4.5, 2], [9, 2], [10, 1.95], [11, 1.84], [12,
  1.66], [13, 1.4], [13.8, 1.13], [14.5, .83], [15, .55], [15.35, .32], [15.55, .12], [15.6, 0]]

const radiusAt = distance => {
  let i = 1
  while (i < PROF.length - 1 && PROF[i][0] < distance) i++
  const [from, bottom] = [PROF[i - 1], PROF[i]]
  return bottom[1] + (from[1] - bottom[1]) * (bottom[0] - distance) / (bottom[0] - from[0])
}

const BAYS = [.12, 1.1, 2.2, 2.6, 4.3, 6, 7.7, 9.3, 10.7, 11.1, 12.15, 13.55]
const foil = share =>
  5 * (.2969 * Math.sqrt(share) - .126 * share - .3516 * share * share + .2843 * share ** 3 - .1015 * share ** 4)
export function boat(...args) {
  return made('iron', boat_, args)
}

// state: whole, or stripped to the frames amidships. x runs from the engines (-7.8) to the nose (7.8)
function boat_(kit, col, name, state, stripe) {
  const { site, geo } = kit
  const dice = diceFor('boat', kit.room.seed)
  const was = geo.dice
  const y = 3.9
  const whole = state === 'whole'
  const paint = { rust: dice.between(.15, .5), grow: .1, variant: 4 }
  const at = (distance, from,
    lay = 0) => [distance - HALF_LONG, y + Math.cos(from) * (radiusAt(distance) + lay),
    Math.sin(from) * (radiusAt(distance) + lay)]
  const patch = (source, to, from, angle, lay, stepsU = 2, stepsV = 4) =>
    geo.sheet(stepsU, stepsV, (u, v) => at(source + (to - source) * u, angle + (from - angle) * v, lay), 1.5)
  const ring = (distance, lay, radius) =>
    geo.tube(Array.from({ length: 41 }, (_, i) => at(distance, i / 40 * TAU, lay)), radius, 6)
  const shell = (start, end) => {
    const prof = PROF.filter(point => point[0] > start && point[0] < end)
    geo.push().move(-HALF_LONG, y, 0).rotZ(-Math.PI / 2)
    geo.lathe(0, 0, 0, [[0, start], [radiusAt(start), start], ...prof.map(point => [point[1], point[0]]), [
      radiusAt(end),
      end
    ], [0, end]], 48)
    geo.pop()
  }
  geo.dice = dice
  geo.solid = false
  geo.set(CERAMIC, [.07, .07, .075], { rust: .3, grow: .05, variant: 4 })
  if (whole) {
    shell(0, 13.7)
  } else {
    shell(0, 2.62)
    shell(10.68, 13.7)
  }
  // plates, each a little different from the next, black tiles underneath
  for (let i = 0; i < BAYS.length - 1; i++) {
    const from = BAYS[i] + .012
    const bottom = BAYS[i + 1] - .012
    const band = bottom - from < .5
    const front = i === BAYS.length - 2
    if (!whole && from > 2.6 && bottom < 10.7) continue
    const rows = band ? 8 : 12
    const off = band ? 0 : (i % 2) * .5
    for (let j = 0; j < rows; j++) {
      const width = TAU / rows
      const angle0 = (j + off) * width + .007
      const angle1 = (j + 1 + off) * width - .007
      const mid = ((angle0 + angle1) / 2 + Math.PI) % TAU - Math.PI
      const belly = Math.abs(mid) > 2.1
      if (front && Math.abs(mid) < 1.4) continue
      const shade = dice.between(.86, 1.06)
      const odd = !band && !belly && dice.chance(.06)
      geo.set(CERAMIC, (band ? stripe : belly ? [.17, .17, .18] : odd ? [.8, .78, .72] : col).map(v => v * shade),
        paint)
      patch(from, bottom, angle0, angle1, i ? .014 : .024, i ? band ? 1 : 3 : 8, band ? 8 : 5)
      if (!geo.low && !band && !belly && dice.chance(.22)) {
        const at = from + dice.between(.25, .6) * (bottom - from)
        const angle = (angle0 + angle1) / 2
        geo.set(CERAMIC, [.1, .1, .1], paint)
        patch(at - .17, at + .17, angle - .1, angle + .1, .017, 1, 2)
        geo.set(CERAMIC, col.map(v => v * .8), paint)
        patch(at - .155, at + .155, angle - .092, angle + .092, .021, 1, 2)
      }
    }
  }
  // the nose: a frame with seven panes, then the heat shield
  const count = 7
  const DOOR = 1.36
  const from = 12.3
  const to = 13.42
  geo.set(CERAMIC, [.16, .16, .16], paint)
  patch(12.16, 13.55, -1.45, 1.45, .012, 4, 16)
  geo.set(CERAMIC, [.03, .042, .05], { rust: 0, grow: 0 })
  for (let i = 0; i < count; i++) {
    const angle = 2 * DOOR / count
    patch(from, to, -DOOR + i * angle + .02, -DOOR + (i + 1) * angle - .02, .02, 3, 3)
  }
  geo.set(CERAMIC, [.62, .6, .55], paint)
  for (let i = 0; i <= count; i++) {
    const angle = -DOOR + i * 2 * DOOR / count
    geo.tube([at(from, angle, .02), at((from + to) / 2, angle, .026), at(to, angle, .02)], .026, 6)
  }
  for (const distance of [from, to]) {
    geo.tube(Array.from({ length: 21 }, (_, i) => at(distance, -DOOR + i / 20 * 2 * DOOR, .02)), .026, 6)
  }
  geo.push().move(-HALF_LONG, y, 0).rotZ(-Math.PI / 2)
  geo.set(CERAMIC, [.15, .145, .14], { rust: .1, grow: .05, variant: 4 }).lathe(0, 0, 0, [[radiusAt(13.56) + .012,
    13.56], ...PROF.filter(point => point[0] > 13.6).map(point => [point[1] ? point[1] + .012 : 0, point[0]])], 40)
  geo.pop()
  geo.set(CERAMIC, [.02, .02, .02], { rust: 0, grow: 0 })
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const start = at(11.4 + i * .24, side * 1.75, .01)
      const FRONT = V.unit([0, start[1] - y, start[2]])
      geo.cyl(start, V.add(start, FRONT.map(v => v * .014)), .07, .07, 12)
    }
  }
  if (!whole) {
    geo.set(STEEL, [1, .98, .9], WORN)
    for (let distance = 3; distance < 10.5; distance += .92) ring(distance, -.1, .05)
    for (let i = 0; i < 10; i++) {
      const angle = i * TAU / 10
      geo.cyl(at(2.6, angle, -.1), at(4.5, angle, -.1), .035, .035, 6).cyl(at(4.5, angle, -.1), at(9, angle, -.1), .035,
        .035, 6).cyl(
          at(9, angle, -.1),
          at(10.7, angle, -.1),
          .035,
          .035,
          6
        )
    }
    geo.set(TREAD, [.8, .8, .8], WORN).slab(2.6 - HALF_LONG, y - .9, -1.5, 10.7 - HALF_LONG, y - .82, 1.5, .02)
    for (let i = 0; i < 7; i++) {
      cable(site, [dice.between(-5, 2), y + 1.7, dice.between(-.8, .8)], [dice.between(-5, 2), y - .8,
        dice.between(-1.2, 1.2)], dice.between(-.3, .4), dice.between(.015, .04),
        dice.pick([[1, 1, 1], [5, 1, .7], [1, 2, 4]]))
    }
    for (let i = 0; i < 3; i++) {
      const x = -4.6 + i * 2
      const height = dice.between(.5, 1)
      geo.set(PANEL, dice.pick([[.42, .58, .66], [.9, .42, .14], [.95, .78, .25]]), WORN).slab(x, y - .82, -.6, x + 1.2,
        y - .82 + height, .5, .05)
      geo.set(STEEL, DARK, WORN).tube([[x + .3, y - .84 + height, 0], [x + .3, y - .7 + height, 0], [x + .9,
        y - .7 + height, 0], [x + .9, y - .84 + height, 0]], .03, 6)
    }
    // plates taken off, leaning in a row against a rail
    geo.set(CERAMIC, col, paint)
    for (let i = 0; i < 4; i++) {
      geo.push().move(-4 + i * 1.9, 0, 3.1).rotX(-.28)
      geo.sheet(2, 6, (u, v) => [-.8 + u * 1.6, v * 1.7, .16 * Math.sin(v * Math.PI)], 1.5).sheet(2, 6,
        (u, v) => [.8 - u * 1.6, v * 1.7, .16 * Math.sin(v * Math.PI) - .012], 1.5)
      geo.pop()
    }
    geo.set(PANEL, [.95, .72, .16], WORN).cyl([-5, 1.2, 2.72], [2.7, 1.2, 2.72], .03, .03, 10)
    for (const x of [-4.95, -1.15, 2.65]) {
      geo.cyl([x, 1.2, 2.72], [x, .02, 2.95], .025, .025, 8).cyl([x, 1.2, 2.72], [x, .02, 2.3], .025, .025, 8).cyl([x,
        .3, 2.9], [x, .3, 2.4], .016, .016, 6)
    }
  }
  // wings and fin
  const wing = (hand, lead, chord, span0, span1, thick, up) => {
    const stepsV = geo.low ? 6 : 10
    const lengthAt = shade => lead[0] + (lead[1] - lead[0]) * shade
    const chordAt = shade => chord[0] + (chord[1] - chord[0]) * shade
    const pointAt = (along, share, side,
      lay = 0) => [lengthAt(along) - chordAt(along) * share,
      up * along + side * ((thick * (1 - along * .55)) * foil(share) + lay), hand * (span0 + (span1 - span0) * along)]
    for (const side of [1, -1]) {
      for (const [size, amount, share] of [[0, .84, col], [.84, 1, stripe]]) {
        geo.set(CERAMIC, side < 0 && hand && up < .5 && share === col ? [.13, .13, .14] : share, paint)
        geo.sheet(side * hand > 0 ? 4 : 4, stepsV, (u, v) =>
          pointAt(size + (amount - size) * (side * hand > 0 ? 1 - u : u), v * v, side), 2)
      }
    }
    geo.set(CERAMIC, stripe, paint)
    geo.tube([pointAt(1, .01, 0), pointAt(1, .3, 0), pointAt(1, .7, 0), pointAt(1, .99, 0)], thick * .24, 8)
    geo.set(CERAMIC, [.04, .04, .04], { rust: 0, grow: 0 })
    for (const side of [1, -1]) {
      geo.tube([pointAt(.08, .76, side, .001), pointAt(.9, .76, side, .001)], .01, 4)
      for (const size of [.08, .5, .9])
        geo.tube([pointAt(size, .76, side, .001), pointAt(size, .97, side, .003)], .008, 4)
    }
  }
  for (const side of [-1, 1]) {
    geo.push().move(0, y - .8, 0)
    wing(side, [-1.5, -4.1], [4.2, 1.7], 1.5, 5.7, .4, .22)
    geo.set(CERAMIC, side > 0 ? [.05, .5, .16] : [.7, .06, .04], { rust: 0, grow: 0 }).blob(-4.3, .24, side * 5.78, .1,
      .06, .06, 12, 0)
    geo.pop()
  }
  geo.push().move(0, y, 0).rotX(-Math.PI / 2)
  wing(1, [-3.9, -6.5], [3.3, 1.4], 1.7, 4.4, .34, 0)
  geo.pop()
  // engines: three bells with cooling rings, and two small pods above
  geo.set(STEEL, [.4, .39, .37], WORN)
  ring(.06, .02, .06)
  for (const [x, z] of whole ? [[.4, -.85], [.4, .85], [-.65, 0]] : [[.4, -.85], [-.65, 0]]) {
    geo.push().move(-7.7, y + x, z).rotZ(-Math.PI / 2)
    geo.set(STEEL, [.5, .48, .46], WORN).lathe(0, -1.5, 0, [[.62, 0], [.56, .02], [.44, .5], [.34, 1], [.3, 1.5], [.36,
      1.5], [.4, 1], [.5, .5], [.66, 0], [.62, 0]], 28)
    for (const [high, wide] of [[.12, .64], [.4, .53], [.7, .465], [1, .41]]) {
      geo.tube(
        Array.from({ length: 25 },
          (_, i) => [Math.cos(i / 24 * TAU) * wide, high - 1.5, Math.sin(i / 24 * TAU) * wide]),
        .02,
        5
      )
    }
    geo.set(STEEL, [.9, .5, .28], SHINE).tube([[.42, -.2, 0], [.6, -.45, .1], [.52, -.9, .14], [.45, -1, .1]], .035, 7)
    geo.pop()
  }
  for (const side of [-1, 1]) {
    const pos = at(1.9, side * .72, .05)
    geo.set(CERAMIC, col, paint).blob(pos[0], pos[1], pos[2], 1.5, .42, .42, 20, 0)
    geo.set(STEEL, DARK, WORN).cyl([pos[0] - 1.7, pos[1], pos[2]], [pos[0] - 1.35, pos[1], pos[2]], .2, .1, 16)
  }
  // legs: a polished strut in a sleeve, a scissor link, a broad foot, and the flaps of the bay they fold into
  for (const [x, z] of [[4.2, 0], [-3.6, -1.7], [-3.6, 1.7]]) {
    const top = [x, y - 1.2, z * .7]
    const pointAt = share => [x, .12 + (top[1] - .12) * share, z + (top[2] - z) * share]
    const height = y - Math.sqrt(radiusAt(x + HALF_LONG) ** 2 - top[2] ** 2)
    geo.set(STEEL, [1.2, 1.2, 1.2], SHINE).cyl(pointAt(0), pointAt(.5), .075, .075, 14)
    geo.set(CERAMIC, [.75, .74, .7], paint).cyl(pointAt(.42), pointAt(1), .13, .14, 16)
    geo.set(STEEL, DARK, WORN).cyl(pointAt(.4), pointAt(.44), .15, .15, 16).tube([pointAt(.12), [x - .34,
      pointAt(.28)[1], pointAt(.28)[2]], pointAt(.44)], .035, 7).tube([pointAt(.55), [x + 1, height + .12, top[2]]],
        .05, 8)
    geo.set(STEEL, [.62, .6, .56], WORN).lathe(x, 0, z, [[.44, 0], [.44, .035], [.3, .07], [.14, .16], [0, .17]], 24)
    for (let i = 0; i < 8; i++) {
      geo.cyl([x + Math.cos(i * TAU / 8) * .36, .04, z + Math.sin(i * TAU / 8) * .36], [x + Math.cos(i * TAU / 8) * .36,
        .07, z + Math.sin(i * TAU / 8) * .36], .025, .025, 6)
    }
    geo.set(CERAMIC, [.13, .13, .14], paint)
    for (const side of [-1, 1]) {
      geo.push().move(x + .1, height + .06, top[2] + side * .34).rotX(side * -.2)
      geo.slab(-.6, -.62, -.015, .6, 0, .015, .01)
      geo.pop()
    }
  }
  // without its plates one sees what the hind legs hang from: a riveted box in green primer under the deck, tied to the
  // frames
  if (!whole) {
    for (const side of [-1, 1]) {
      const x = -3.5
      const z = side * 1.19
      const tall = y - 1.55
      const height = y - .9
      geo.set(CERAMIC, [.34, .4, .17], paint).slab(x - .64, tall, z - .38, x + .64, height, z + .38, .012)
      geo.set(CERAMIC, [.28, .33, .14], paint)
      for (const u of [-.42, 0, .42]) {
        for (const side of [-1, 1]) {
          geo.slab(x + u - .025, tall + .02, z + side * .395 - .02, x + u + .025, height, z + side * .395 + .02, 0)
        }
      }
      for (const side of [-1, 1]) {
        geo.slab(x - .68, tall, z + side * .39 - .03, x + .68, tall + .05, z + side * .39 + .03, 0)
      }
      if (!geo.low) {
        geo.set(STEEL, [1, .98, .9], WORN)
        for (let i = 0; i < 9; i++) {
          for (const side of [-1, 1]) {
            geo.cyl([x - .56 + i * .14, tall + .025, z + side * .42], [x - .56 + i * .14, tall + .025, z + side * .428],
              .009, .007, 6)
          }
        }
      }
      geo.set(CERAMIC, [.34, .4, .17], paint).slab(x - .06, height - .16, Math.min(0, z), x + .06, height - .04,
        Math.max(0, z), .004)
      for (const u of [-.55, .55]) {
        geo.tube([[x + u, tall + .1, z + side * .38], [x + u, tall + .32, side * 1.68]], .03, 6)
      }
    }
  }
  if (whole) { // the door, the name, the ladder
    const x = 1.4 + HALF_LONG
    const turn = -Math.PI / 2
    geo.set(CERAMIC, [.05, .05, .05], { rust: 0, grow: .05 })
    patch(x - .54, x + .54, turn - .5, turn + .5, .018, 2, 8)
    geo.set(CERAMIC, stripe, paint)
    patch(x - .5, x + .5, turn - .475, turn + .475, .034, 2, 8)
    geo.set(STEEL, [.62, .6, .56], WORN).tube([
      ...Array.from({ length: 9 }, (_, i) => at(x - .53, turn - .49 + i / 8 * .98, .025)),
      ...Array.from({ length: 9 }, (_, i) => at(x + .53, turn + .49 - i / 8 * .98, .025)),
      at(x - .53, turn - .49, .025)
    ], .022, 6)
    {
      const pos = at(x, turn + .2, .02)
      const normal = V.unit([0, pos[1] - y, pos[2]])
      const edge = off => V.add(pos, normal.map(v => v * off))
      geo.set(STEEL, [.8, .78, .74], WORN).cyl(edge(0), edge(.045), .16, .15, 20)
      geo.set(CERAMIC, [.03, .042, .05], { rust: 0, grow: 0 }).cyl(edge(.04), edge(.05), .115, .115, 20)
    }
    geo.set(STEEL, [.9, .88, .84], SHINE).tube([at(x + .34, turn - .1, .03), at(x + .34, turn - .1, .09),
      at(x + .34, turn + .05, .09), at(x + .34, turn + .05, .03)], .014, 6)
    for (const angle of [-.3, .3]) {
      geo.cyl(at(x - .54, turn + angle - .05, .045), at(x - .54, turn + angle + .05, .045), .03, .03, 10)
    }
    const ink = (col[0] + col[1] + col[2]) / 3 > .5 ? 1 : 0
    for (const side of [-1, 1]) {
      geo.push().move(-.95, y + .45, 0)
      if (side < 0) geo.rotY(Math.PI)
      const from = geo.vertexCount
      const point = geo.point([0, -.45, 0])
      const forward = V.sub(geo.point([0, -.45, 1]), point)
      text(geo, name, 0, 0, 0, .54, col.map(v => v * .47), { ink, pad: .12 })
      for (let source = from; source < geo.vertexCount; source++) {
        const height = geo.pos[source * 3 + 1] - point[1]
        const z = Math.sqrt(2.045 ** 2 - height * height)
        geo.pos[source * 3] += forward[0] * z
        geo.pos[source * 3 + 2] += forward[2] * z
      }
      geo.pop()
    }
    const foot = -3.35
    const head = -1.86
    const height = y - .92
    geo.set(STEEL, [.9, .9, .88], WORN)
    for (const u of [1, 1.8]) {
      geo.tube([[u, .03, foot], [u, height, head - .12], [u, height + .1, head - .04], [u, height + .1, head + .12]],
        .028, 8)
      geo.set(RUBBER, [.12, .12, .12], { rust: 0, grow: .1 }).slab(u - .05, 0, foot - .07, u + .05, .05, foot + .07,
        .01)
      geo.set(STEEL, [.9, .9, .88], WORN)
    }
    for (let i = 1; i < 11; i++) {
      const share = i / 10.4
      geo.cyl([1, height * share, foot + (head - .12 - foot) * share], [1.8, height * share,
        foot + (head - .12 - foot) * share], .02, .02, 7, false)
    }
    geo.push().move(-5.6, 0, 3)
    geo.set(PANEL, [.95, .72, .16], WORN).slab(-.5, .16, -.32, .5, .78, .32, .04)
    geo.set(RUBBER, [.12, .12, .12], { rust: 0, grow: .1 })
    for (const u of [-.36, .36]) {
      for (const v of [-.3, .3]) geo.cyl([u, .11, v - .04], [u, .11, v + .04], .11, .11, 16)
    }
    geo.set(STEEL, DARK, WORN).slab(-.4, .79, -.22, .1, .82, .22, .005).tube([[.5, .5, -.2], [.8, .85, -.2], [.8, .85,
      .2], [
      .5,
      .5,
      .2
    ]], .018, 7)
    geo.set(CERAMIC, [.85, .84, .8], WORN).cyl([.3, .77, 0], [.3, .8, 0], .08, .08, 18)
    geo.pop()
    geo.set(RUBBER, [.3, .3, .3], { rust: 0, grow: .1 }).tube([[-5.8, .5, 2.7], [-5.8, .4, 2.35], [-5.75, .06, 2], [
      -5.5,
      .05,
      1.2
    ], [-5.2, .3, .7], [-5.1, 1.4, .45], [-5.1, y - 1.88, .4]], .045, 9)
    geo.set(STEEL, DARK, WORN).cyl([-5.1, y - 2.02, .4], [-5.1, y - 1.8, .4], .09, .09, 14)
  }
  geo.solid = true
  geo.dice = was
  for (const [x, z] of [[4.2, 0], [-3.6, -1.7], [-3.6, 1.7]]) geo.hit(x, 1, z, .5, 2, .5)
  geo.hit(0, y, 0, 15, 3.9, 3.6)
  if (whole) geo.hit(-5.6, .45, 3, 1, .9, .7)
}
