// The fronts of the cabinets in the data halls: registers with a lamp for every bit, drives with their packs of discs,
// shelves of plug-in cards, and reels of tape.
// The current frame has the cabinet's face at z = 0; the opening runs from x -.5 to .5 and from y 1.1 to 2.2.
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, RUBBER, LAMP } = MATERIAL
const WORN = { rust: .1, grow: .05 }
const PAINTED = { rust: .12, grow: .08, variant: 4 }
const OFF = [.13, .075, .05]
const SAY = ['ADDRESS', 'CONTENTS', 'COUNTER', 'STEP', 'CHANNEL', 'PARITY', 'STORE', 'INDEX']
const NEON = [[1, .32, .08], [1, .32, .08], [1, .62, .2], [.3, 1, .5]]

const dot = (geo, dice, x, y, z, wide, height, col, on, fixed) =>
  geo.set(LAMP, on ? col : OFF, { rust: 0, grow: 0,
    variant: on ? fixed ?? dice.pick([1, 1, dice.whole(2, 250), dice.whole(2, 250)]) : 0 }).quad([
      x - wide,
      y - height,
      z
    ], [x + wide, y - height, z], [x + wide, y + height, z], [x - wide, y + height, z], [0, 0, 1])

const plate = (geo, x0, y0, x1, y1, z, tint, lay = PAINTED) =>
  geo.set(CERAMIC, tint, lay).slab(x0, y0, 0, x1, y1, z, .003)

// four words of sixteen bits, and the row of switches that set them
function registers(site, geo, dice, live) {
  const face = dice.pick([[.07, .075, .08], [.3, .3, .28], [.09, .12, .15]])
  const neon = dice.pick(NEON)
  const dark = face[0] < .2
  const ink = dark ? 0 : 1
  const words = dice.shuffle(SAY.slice())
  plate(geo, -.49, 1.11, .49, 2.19, .014, face)
  for (let j = 0; j < 4; j++) {
    const y = 2.06 - j * .175
    text(geo, words[j], -.33, y + .05, .0148, .03, face.map(v => dark ? v * .55 : v * .9), { ink, pad: 0 })
    geo.set(CERAMIC, face.map(v => v * .35), PAINTED)
    for (let index = 0; index < 4; index++) {
      geo.quad([-.455 + index * .232, y - .034, .0148], [-.255 + index * .232, y - .034, .0148], [-.255 + index * .232,
        y + .024, .0148], [-.455 + index * .232, y + .024, .0148], [0, 0, 1])
    }
    const busy = dice.random()
    for (let i = 0; i < 16; i++) {
      dot(geo, dice, -.427 + (i >> 2) * .232 + (i & 3) * .048, y - .005, .0156, .0095, .0125, neon,
        live && dice.chance(.25 + busy * .4))
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = -.427 + (i >> 2) * .232 + (i & 3) * .048
    const up = dice.chance(.3)
    geo.set(CERAMIC, (i >> 2) % 2 ? [.62, .6, .54] : [.42, .13, .07], PAINTED).push().move(x, 1.36, .016).rotX(
      up ? .35 : -.35
    )
    geo.slab(-.016, -.034, -.006, .016, .034, .012, 0)
    geo.pop()
  }
  for (const [x, col] of [[-.4, [.2, 1, .3]], [-.32, [1, .2, .08]]]) {
    dot(geo, dice, x, 1.2, .0156, .016, .016, col, live && (col[0] < .5 || dice.chance(.2)), 1)
  }
  for (const x of [.12, .25]) {
    geo.set(CERAMIC, [.05, .05, .055], PAINTED).cyl([x, 1.2, .014], [x, 1.2, .042], .032, .027, 16)
    const angle = dice.between(-2, 2)
    geo.set(CERAMIC, [.8, .78, .7], PAINTED).push().move(x, 1.2, .0428).rotZ(angle).quad([-.003, .004, 0], [.003, .004,
      0], [.003, .025, 0], [-.003, .025, 0], [0, 0, 1]).pop()
  }
  geo.set(STEEL, [1.4, 1.35, 1.2], WORN).cyl([.4, 1.2, .014], [.4, 1.2, .026], .024, .022, 14)
  geo.set(STEEL, [.2, .2, .2], WORN).quad([.396, 1.186, .0265], [.404, 1.186, .0265], [.404, 1.214, .0265], [.396,
    1.214, .0265], [0, 0, 1])
}

// two drawers; behind the smoked window the discs, one above the other
function drives(site, geo, dice, live, body) {
  for (let j = 0; j < 2; j++) {
    const y = 1.13 + j * .54
    const on = live && dice.chance(.75)
    const paint = dice.pick([body, [.6, .58, .52]])
    geo.set(CERAMIC, paint, { rust: .25, grow: .15, variant: 4 })
    for (const [index, y0, width, height] of [[-.49, 0, .49, .1], [-.49, .43, .49, .51], [-.49, .1, -.43, .43], [.17,
      .1, .49, .43]])
    {
      geo.slab(index, y + y0, 0, width, y + height, .045, .005)
    }
    geo.set(CERAMIC, [.012, .013, .016], PAINTED).quad([-.43, y + .1, .004], [.17, y + .1, .004], [.17, y + .43, .004],
      [-.43, y + .43, .004], [0, 0, 1])
    // the platters
    const firstVertex = geo.vertexCount
    const TURNS = 5
    geo.set(STEEL, [1, 1, 1], { rust: .06, grow: 0 }).sheet(geo.low ? 16 : 10, TURNS * 4, (u, v) => {
      const from = (u - .5) * 3
      const share = v * TURNS % 1
      const radius = share < .5 ? .25 : .2
      return [-.13 + Math.sin(from) * radius, y + .15 + v * .22, .006 + Math.cos(from) * radius * .11]
    })
    if (!geo.low) geo.paint(firstVertex, (u, v) => v * TURNS % 1 < .5 ? [1.1, .75, .45] : [.12, .12, .13])
    geo.set(STEEL, [1.2, 1.2, 1.15], WORN).slab(-.2, y + .045, .045, .2, y + .065, .07, .005)
    text(geo, 'DISC ' + (j + 1 + dice.whole(0, 3) * 2), .33, y + .37, .0455, .036, paint, { ink: 1, pad: .1 })
    for (const [i, col] of [[0, [.25, 1, .4]], [1, [1, .7, .2]], [2, [1, .22, .08]]]) {
      const x = .24 + i * .088
      plate(geo, x - .034, y + .235, x + .034, y + .3, .056, [.1, .1, .1])
      dot(geo, dice, x, y + .267, .0566, .026, .024, col, on && (i === 0 || i === 1 && dice.chance(.7)),
        i ? undefined : 1)
    }
    geo.set(CERAMIC, [.05, .05, .055], PAINTED).cyl([.33, y + .165, .045], [.33, y + .165, .07], .03, .026, 14)
  }
}

// three shelves of boards, each on its own little lever; somebody has borrowed a few
function cards(site, geo, dice, live) {
  geo.set(CERAMIC, [.02, .02, .022], PAINTED).quad([-.5, 1.1, .0125], [.5, 1.1, .0125], [.5, 2.2, .0125], [-.5, 2.2,
    .0125], [0, 0, 1])
  const tint = dice.pick([[.34, .35, .33], [.12, .2, .16], [.27, .29, .31]])
  const mark = dice.pick([[.5, .12, .06], [.55, .42, .1], [.1, .25, .35]])
  for (let j = 0; j < 3; j++) {
    const y = 1.13 + j * .355
    geo.set(STEEL, [.9, .9, .88], WORN)
    for (const v of [y, y + .31]) geo.slab(-.49, v, .012, .49, v + .018, .034, .002)
    let x = -.47
    while (x < .43) {
      const wide = dice.chance(.2) ? .092 : .043
      if (x + wide > .475) break
      const width = x + wide - .004
      const gone = dice.chance(.09)
      const out = dice.chance(.05) ? .09 : 0
      const tall = y + .022
      const height = y + .306
      if (!gone) {
        const z = .026 + out
        const col = dice.chance(.12) ? mark : tint
        geo.set(CERAMIC, col, PAINTED)
        if (out) {
          geo.slab(x, tall, .012, width, height, z, 0)
        } else {
          geo.quad([x, tall, z], [width, tall, z], [width, height, z], [x, height, z], [0, 0, 1])
        }
        geo.set(CERAMIC, [.62, .6, .54], PAINTED).quad([x + .008, height - .05, z + .006], [width - .008, height - .05,
          z + .006], [
          width - .008,
          height - .012,
          z + .001
        ], [x + .008, height - .012, z + .001], null).quad([x + .008, height - .05, z], [width - .008, height - .05, z],
          [width - .008, height - .05, z + .006], [x + .008, height - .05, z + .006], [0, -1, 0])
        const middle = (x + width) / 2
        const count = dice.whole(1, 3)
        for (let index = 0; index < count; index++) {
          dot(geo, dice, middle, tall + .03 + index * .026, z + .0007, .005, .007,
            dice.pick([[.25, 1, .4], [.25, 1, .4], [1, .6, .15]]), live && !out && dice.chance(.6))
        }
        if (wide > .06) {
          for (let index = 0; index < 4; index++) {
            geo.set(STEEL, [1.5, 1.2, .6], WORN).quad([middle - .008, tall + .13 + index * .025, z + .0008], [
              middle + .008,
              tall + .13 + index * .025,
              z + .0008
            ], [middle + .008, tall + .142 + index * .025, z + .0008], [middle - .008, tall + .142 + index * .025,
              z + .0008], [0, 0, 1])
          }
        }
      }
      x += wide
    }
  }
}

// two reels, the tape down into its two loops and past the head
function reels(site, geo, dice, live, body, spin) {
  const full = dice.between(.35, .95)
  const farY = 1.86
  plate(geo, -.49, 1.11, .49, 2.19, .012, [.16, .165, .17])
  // the flange is three wide spokes and a rim, the tape shows between them
  for (const place of [-.245, .245]) {
    const pack = .08 + .115 * (place < 0 ? full : 1.15 - full)
    const start = dice.between(0, 6)
    const draw = () => {
      geo.push().move(place, farY, 0)
      geo.set(RUBBER, [.7, .4, .25], { rust: 0, grow: 0 }).cyl([0, 0, .022], [0, 0, .038], pack, pack,
        geo.low ? 20 : 26)
      geo.set(CERAMIC, [.5, .5, .48], { rust: .15, grow: .04, variant: 4 })
      const ring = (radius0, radius, z, from, to, count) => {
        for (let i = 0; i < count; i++) {
          const angle = from + (to - from) * i / count
          const nextAngle = from + (to - from) * (i + 1) / count
          geo.quad([Math.cos(angle) * radius0, Math.sin(angle) * radius0, z], [Math.cos(angle) * radius,
            Math.sin(angle) * radius, z], [Math.cos(nextAngle) * radius, Math.sin(nextAngle) * radius, z], [
            Math.cos(nextAngle) * radius0,
            Math.sin(nextAngle) * radius0,
            z
          ], [0, 0, 1], [angle, 0, angle, .1, nextAngle, .1, nextAngle, 0])
        }
      }
      ring(.188, .218, .045, 0, TAU, 30)
      ring(.0, .085, .045, 0, TAU, 15)
      for (let i = 0; i < 3; i++) {
        ring(.08, .19, .045, start + i * TAU / 3, start + i * TAU / 3 + .75, 4)
      }
      geo.cyl([0, 0, .0135], [0, 0, .02], .218, .218, 30)
      geo.set(CERAMIC, [.05, .05, .055], PAINTED).cyl([0, 0, .044], [0, 0, .062], .042, .038, 16)
      geo.set(CERAMIC, dice.pick([[.5, .12, .06], [.6, .45, .1], [.12, .3, .4]]), PAINTED)
      ring(.05, .07, .0458, start + 1, start + 1.8, 4)
      geo.pop()
    }
    if (spin && live) {
      site.turning([place, farY, .03], draw, 'z', place < 0 ? 13 : 17)
    } else {
      draw()
    }
  }
  geo.set(CERAMIC, [.62, .6, .55], PAINTED).slab(-.13, 1.37, .012, .13, 1.55, .055, .012)
  geo.set(STEEL, [1.4, 1.4, 1.4], WORN).slab(-.05, 1.4, .055, .05, 1.52, .062, .003)
  for (const [x, y] of [[-.42, 1.62], [.42, 1.62], [-.2, 1.44], [.2, 1.44]]) {
    geo.cyl([x, y, .012], [x, y, .055], .017, .017, 12)
  }
  // vacuum columns
  for (const side of [-1, 1]) {
    geo.set(CERAMIC, [.015, .016, .018], PAINTED).quad([side * .31 - .075, 1.13, .0128], [side * .31 + .075, 1.13,
      .0128], [
      side * .31 + .075,
      1.6,
      .0128
    ], [side * .31 - .075, 1.6, .0128], [0, 0, 1])
    geo.set(STEEL, [1.1, 1.1, 1.1], WORN)
    for (const width of [-.08, .076]) {
      geo.slab(side * .31 + width, 1.13, .012, side * .31 + width + .004, 1.6, .04, 0)
    }
    const low = dice.between(1.17, 1.36)
    geo.set(CERAMIC, [.13, .08, .05], { rust: 0, grow: 0, variant: 2 }).tube(
      curve([[side * .437, 1.8, .034], [side * .437, 1.62, .034], [side * .378, 1.56, .034], [side * .372, low + .06,
        .034], [
        side * .31,
        low,
        .034
      ], [side * .248, low + .06, .034], [side * .235, 1.44, .034], [side * .2, 1.427, .034], [side * .12, 1.46, .05], [
        0,
        1.46,
        .065
      ]], 18),
      .0035,
      4
    )
  }
  for (let i = 0; i < 4; i++) {
    dot(geo, dice, -.1 + i * .066, 1.24, .0128, .022, .014, [[.25, 1, .4], [1, .7, .2], [1, .7, .2], [1, .22, .08]][i],
      live && (i === 0 || i < 3 && dice.chance(.4)), 1)
  }
  text(geo, 'TAPE ' + dice.whole(1, 9), 0, 1.175, .0126, .034, [.06, .062, .065], { ink: 0, pad: .2 })
}

export function front(...args) {
  return made('iron', front_, args)
}

function front_(site, i, j, number, { live, tape, body, spin }) {
  const { geo } = site
  const dice = diceFor('mainframe', site.seed, i, j, number)
  const was = geo.dice
  geo.dice = dice
  geo.set(STEEL, [1.1, 1.1, 1.1], WORN)
  for (const [x0, index, width, height] of [[-.53, 1.07, .53, 1.1], [-.53, 2.2, .53, 2.23], [-.53, 1.1, -.5, 2.2], [.5,
    1.1, .53, 2.2]])
  {
    geo.slab(x0, index, 0, width, height, .035, .006)
  }
  ;(tape
    ? reels
    : dice.weighted
    ? { registers, drives, cards }[dice.weighted({ registers: 3, drives: 2, cards: 3 })]
    : registers)(site, geo, dice, live, body, spin)
  geo.dice = was
}
