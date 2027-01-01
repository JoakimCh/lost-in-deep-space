// The goods lift: a plank floor, bump boards, quilted pads on a rail to spare the walls, the operator's seat, and a
// dial over the gate whose hand shows the deck (World.deck).
// The cab must be the same on every deck, so everything here comes from the seed of the shaft and nothing from the
// deck.
import { MATERIAL, plank } from './geo.js'
import { text } from './signs.js'
import { cushion } from './cushion.js'
import { DECKS } from './core.js'
import { diceFor } from '../lib/chance.js'

const { PANEL, STEEL, FABRIC, CERAMIC, TIMBER, PAPER } = MATERIAL
const CLEAN = { rust: 0, grow: .06 }
const WORN = { rust: .35, grow: .08 }
const SWEEP = 1.32
export const needle = deck => (1 - 2 * deck / Math.max(1, DECKS - 1)) * SWEEP // what the hand is turned by

export function cab(
  { site, geo, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, inWall, seed, accent }
) {
  const was = [geo.dice, geo.solid]
  const dice = geo.dice = diceFor('cab', seed)
  geo.solid = false
  { // the floor: planks from the gate inwards, bolted down, one of them replaced by a plate
    const hereX = wallThick + .22
    const count = 28
    const width = (roomWidth - 2 * hereX) / count
    const cut = [roomDepth * .42, roomDepth * .61]
    for (let i = 0; i < count; i++) {
      const x = hereX + i * width
      const seam = cut[i & 1]
      for (const [z0, z1] of [[hereX, seam], [seam, roomDepth - hereX]]) {
        const tone = dice.between(.62, .86) * (z0 === hereX ? .92 : 1)
        geo.set(TIMBER, plank(dice, [tone * 1.02, tone * .84, tone * .64], .94, 1.06), WORN)
        geo.slab(x + .004, 0, z0 + .003, x + width - .004, .012, z1 - .003, .003)
      }
    }
    geo.set(STEEL, [.85, .84, .8], WORN)
    for (const z of [hereX + .12, cut[0] - .1, cut[1] + .1, roomDepth - hereX - .12]) {
      for (let i = 0; i < count; i++) {
        geo.cyl([hereX + (i + .5) * width, .012, z], [hereX + (i + .5) * width, .0145, z], .014, .012, 7)
      }
    }
    const x = hereX + 11 * width
    geo.set(STEEL, [1, .98, .92], { rust: .5, grow: .05 }).slab(x, .012, 3.1, x + 3 * width, .017, 4.15, .002)
    for (const u of [.05, 3 * width - .05]) {
      for (const z of [3.16, 3.62, 4.09]) {
        geo.cyl([x + u, .017, z], [x + u, .021, z], .015, .012, 8)
      }
    }
    // rings to tie things down
    for (const end of [0, 1]) {
      for (const z of [2, roomDepth / 2 + .3, roomDepth - 1.4]) {
        const width = end ? roomWidth - wallThick - .3 : wallThick + .3
        geo.set(STEEL, [.9, .88, .84], WORN).slab(width - .07, .012, z - .05, width + .07, .02, z + .05, .002)
        geo.tube(Array.from({ length: 13 }, (_, i) => {
          const angle = i / 12 * 6.2832
          return [width + (end ? -1 : 1) * (.012 + .045 + Math.cos(angle) * .045), .03, z + Math.sin(angle) * .045]
        }), .008, 6)
      }
    }
  }
  for (const side of ['x0', 'x1', 'z1']) {
    inWall(side, len => {
      for (const y of [.17, .7]) {
        let x = wallThick + .16
        while (x < len - wallThick - .3) {
          const length = Math.min(dice.between(2.1, 2.7), len - wallThick - .16 - x)
          const wide = dice.between(.5, .72)
          geo.set(TIMBER, plank(dice, [wide * 1.05, wide * .82, wide * .6], .94, 1.06), WORN)
          geo.slab(x, y, wallThick, x + length - .008, y + .17, wallThick + .045, .008)
          geo.set(STEEL, [.8, .8, .78], WORN)
          for (const u of [.12, length - .13]) {
            geo.cyl([x + u, y + .085, wallThick + .045], [x + u, y + .085, wallThick + .053], .016, .013, 8)
          }
          x += length
        }
      }
    })
  }
  // the pads: five hooks each. One has come off three of them, and nobody has hung it up again
  inWall('z1', len => {
    const y0 = 2.06
    const z = wallThick + .2
    const x0 = 1.15
    const width = 1.16
    geo.set(STEEL, [1, .98, .92], WORN).cyl([x0 - .15, y0 + .05, z], [x0 + 4 * width + .25, y0 + .05, z], .014, .014, 9)
    for (const x of [x0 - .1, x0 + 2 * width + .05, x0 + 4 * width + .2]) {
      geo.tube([[x, y0 + .05, wallThick], [x, y0 + .05, z]], .012, 7)
    }
    for (let index = 0; index < 4; index++) {
      const farX = x0 + index * (width + .03)
      const fell = index === 2
      const tint = dice.pick([[.2, .25, .33], [.23, .27, .3], [.3, .25, .2]])
      const list = dice.between(1.62, 1.72)
      const phase = dice.between(0, 6)
      const vertexStart = geo.vertexCount
      const top = u =>
        fell
          ? y0 - .62 * Math.max(0, u - .28) ** .8 - .05 * Math.sin(Math.min(1, u / .3) * 3.14)
          : y0 - .022 * Math.abs(Math.sin(u * 4 * Math.PI))
      geo.set(FABRIC, tint, { rust: 0, grow: .1 }).sheet(32, 40, (u, v) => {
        const distance = (1 - v) * list
        const weave = Math.abs(
          Math.sin((u * width / .29 + distance / .29) * 1.5708) * Math.sin((u * width / .29 - distance / .29) * 1.5708)
        )
        const hang = top(u) - distance
        const low = Math.max(0, .02 - hang)
        return [farX + u * width * (fell ? 1 - .1 * v * u : 1) + .012 * Math.sin(distance * 3 + phase),
          Math.max(.02 + .02 * weave, hang),
          z + .012 + .045 * weave ** .4 + .028 * Math.sin(u * 7 + phase) * (1 - v) + low * .8 +
          (fell ? .05 * Math.sin(u * 11 + distance * 2) * u : 0)]
      })
      for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
        geo.uv[firstVertex * 2] *= 4
        geo.uv[firstVertex * 2 + 1] *= 6
      }
      geo.paint(vertexStart, (u, v) => {
        const x = u / 4
        const distance = (1 - v / 6) * list
        const weave = Math.abs(
          Math.sin((x * width / .29 + distance / .29) * 1.5708) * Math.sin((x * width / .29 - distance / .29) * 1.5708)
        )
        const shade = .5 + .75 * Math.min(1, weave * 3)
        return tint.map(z => z * shade)
      })
      geo.set(FABRIC, tint.map(v => v * .45), CLEAN).tube(
        Array.from({ length: 17 }, (_, i) => [farX + i / 16 * width, top(i / 16), z + .018]),
        .011,
        6
      )
      geo.set(STEEL, [1.4, 1.2, .7], WORN)
      for (let i = 0; i < 5; i++) {
        const u = .03 + i * .235
        if (fell && i > 1) {
          geo.tube(
            Array.from({ length: 8 },
              (_, i) => [farX + u * width, y0 + .05 + Math.cos(i * .8) * .02, z + Math.sin(i * .8) * .02]),
            .003,
            5
          )
          continue
        }
        geo.tube([[farX + u * width, top(u) - .02, z + .03], [farX + u * width, y0 + .07, z + .018], [farX + u * width,
          y0 + .068, z - .012]], .0035, 5)
      }
    }
  })
  inWall('z0', len => {
    // a button for every deck, the ones people used worn yellow
    geo.push().move(3.55, 0, wallThick)
    geo.set(PANEL, accent, { rust: .35, grow: .05 }).slab(-.3, .72, 0, .3, 1.98, .08, .02)
    geo.set(STEEL, [.7, .7, .68], { rust: .2, grow: 0 }).slab(-.26, .76, .08, .26, 1.94, .086, .004)
    text(geo, 'DECK', 0, 1.86, .088, .1, [.02, .025, .02], { ink: 2, width: .36 })
    const columns = Math.ceil(DECKS / 10)
    // they share the height of the plate, and the numbers are as large as there is room for
    const pitch = Math.min(.17, .9 / Math.min(10, DECKS))
    const low = 1.72 - (Math.min(10, DECKS) - 1) * pitch
    for (let deck = 0; deck < DECKS; deck++) {
      const x = (Math.floor(deck / 10) - (columns - 1) / 2) * .18 - .05
      const y = low + deck % 10 * pitch
      const u = dice.random() ** 2
      text(geo, String(deck), x + .09, y, .088, Math.min(.09, pitch * .7), [.02, .025, .02], { ink: 2, pad: 0 })
      geo.set(STEEL, [.5, .5, .5], CLEAN).cyl([x, y, .086], [x, y, .09], .029, .029, 12)
      geo.set(CERAMIC, [.8 - u * .1, .75 - u * .2, .64 - u * .3], { rust: 0, grow: 0, variant: 2 }).cyl([x, y, .09], [
        x,
        y,
        .1
      ], .023, .021, 12)
    }
    site.use('lift', [0, 1.35, .2])
    geo.pop()
    // a seat that folds down, for whoever drove it
    geo.push().move(4.5, 0, wallThick)
    geo.set(STEEL, [.9, .88, .84], WORN).slab(-.05, .3, 0, .05, .95, .02, .004).tube([[0, .34, .02], [0, .36, .1], [0,
      .47, .24]], .014, 8)
    geo.cyl([0, .47, .24], [0, .495, .24], .13, .13, 18)
    geo.hit(0, .28, .22, .38, .56, .4)
    geo.push().move(0, .495, .24)
    geo.set(CERAMIC, [.38, .11, .08], { rust: 0, grow: .06, variant: 4 })
    cushion(geo, dice, .36, .07, .34, { round: .03, sag: .025, split: 1 })
    geo.pop()
    geo.set(CERAMIC, [.38, .11, .08], { rust: 0, grow: .06, variant: 4 })
    geo.push().move(0, .98, .015).rotX(1.5708)
    cushion(geo, dice, .34, .05, .2, { round: .022, sag: .012 })
    geo.pop()
    site.use('seat', [0, .6, .3], { what: 'liftseat', facing: [0, 0, 1] })
    geo.set(TIMBER, plank(dice, [.7, .55, .4], .95, 1.05), CLEAN)
    geo.slab(-.3, 1.46, 0, .3, 1.482, .15, .004)
    geo.set(STEEL, [.9, .88, .84], WORN)
    for (const x of [-.24, .24]) geo.tube([[x, 1.33, 0], [x, 1.45, .12]], .006, 5)
    geo.set(CERAMIC, [.86, .88, .84], { rust: .15, grow: 0, variant: 2 }).lathe(-.16, 1.482, .075, [[0, 0], [.036, 0], [
      .04,
      .01
    ], [.04, .082], [.037, .082], [.036, .012], [0, .01]], 18)
    geo.tube(Array.from({ length: 9 }, (_, i) => [-.12 + Math.sin(i / 8 * 3.14) * .026, 1.5 + i / 8 * .046, .075]),
      .005, 6)
    geo.set(TIMBER, [.75, .3, .2], CLEAN).slab(.02, 1.482, .02, .15, 1.502, .12, .003)
    geo.set(PAPER, [.9, .84, .7], { rust: 0, grow: 0 }).slab(.024, 1.502, .024, .146, 1.514, .116, .002)
    geo.pop()
    geo.push().move(5.6, 1.6, wallThick + .035)
    geo.set(TIMBER, [.6, .44, .3], CLEAN)
    for (const side of [-1, 1]) {
      geo.slab(side * .17 - .014, -.23, 0, side * .17 + .014, .23, .02, .004).slab(-.184, side * .216 - .014, 0, .184,
        side * .216 + .014, .02, .004)
    }
    geo.set(PAPER, [1, .93, .76], { rust: 0, grow: 0, variant: 1 }).slab(-.158, -.204, 0, .158, .204, .008, 0)
    site.use('look', [0, 0, .1], { what: 'liftcard', label: 'Inspection card' })
    geo.pop()
    // the dial
    geo.push().move(2, 2.72, wallThick)
    const radius = .46
    const at = (x, radius, z) => [-Math.sin(x) * radius, Math.cos(x) * radius, z]
    const arc = (radius, z, angle = SWEEP + .16) =>
      Array.from({ length: 25 }, (_, i) => at(angle - i / 24 * 2 * angle, radius, z))
    geo.set(CERAMIC, [.84, .79, .64], { rust: .2, grow: .03, variant: 4 }).sheet(28, 2,
      (u, v) => at((1 - 2 * u) * (SWEEP + .16), .13 + v * (radius - .13), .016))
    geo.set(STEEL, [1.5, 1.15, .6], WORN).tube(arc(radius, .016), .017, 8).tube(arc(.13, .016), .012, 7)
    for (const side of [-1, 1]) {
      geo.tube([at(side * (SWEEP + .16), .13, .016), at(side * (SWEEP + .16), radius, .016)], .012, 7)
    }
    geo.set(PANEL, [.05, .05, .05], CLEAN)
    for (let deck = 0; deck < DECKS; deck++) {
      const long = DECKS < 13 || deck % 10 === 0 || deck === DECKS - 1
      geo.push().rotZ(needle(deck))
      geo.slab(long ? -.004 : -.0015, long ? .335 : .37, .017, long ? .004 : .0015, .395, .0195, 0)
      geo.pop()
    }
    for (let deck = 0; deck < DECKS; deck += DECKS < 13 ? 1 : 10) {
      const [x, y] = at(needle(deck), .285, 0)
      text(geo, String(deck), x, y, .019, .055, [.56, .52, .41], { ink: 1, pad: 0 })
    }
    site.turning([0, 0, .03], () => {
      geo.set(PANEL, [.5, .06, .03], CLEAN).slab(-.006, -.05, .028, .006, .36, .033, .001).slab(-.014, .1, .028, .014,
        .16, .033, .002)
    }, 'z', 'deck')
    geo.set(STEEL, [1.5, 1.15, .6], WORN).cyl([0, 0, 0], [0, 0, .045], .035, .028, 16)
    geo.pop()
  })
  // the way out through the roof
  {
    const x = 5
    const z = roomDepth - 2.55
    const width = .42
    geo.set(STEEL, [.8, .78, .74], WORN)
    for (const side of [-1, 1]) {
      geo.slab(x + side * width - .03, roomHeight - .035, z - width - .03, x + side * width + .03, roomHeight,
        z + width + .03, .004).slab(x - width, roomHeight - .035, z + side * width - .03, x + width, roomHeight,
          z + side * width + .03, .004)
    }
    geo.set(PANEL, [.62, .6, .52], WORN).slab(x - width + .035, roomHeight - .018, z - width + .035, x + width - .035,
      roomHeight, z + width - .035, .004)
    geo.set(STEEL, [1, .98, .92], WORN).tube([[x - .08, roomHeight - .018, z + .28], [x - .08, roomHeight - .06,
      z + .28], [x + .08, roomHeight - .06, z + .28], [x + .08, roomHeight - .018, z + .28]], .009, 7)
    for (const side of [-1, 1]) {
      geo.cyl([x + side * .2, roomHeight - .024, z - width + .02], [x + side * .2 + .1, roomHeight - .024,
        z - width + .02], .014, .014, 8)
    }
  }
  geo.dice = was[0]
  geo.solid = was[1]
}
