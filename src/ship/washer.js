// The washing machines: a pressed front round a porthole, a steel drum with holes and paddles, a rubber lip, and hoses
// up to two taps. One of them was left open.
import { made } from './made.js'
import { MATERIAL } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { folded } from './bedding.js'
import { text } from './signs.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, RUBBER, FABRIC, CERAMIC, PAPER, GLOW } = MATERIAL
const WORN = { rust: .3, grow: .06 }
const CLEAN = { rust: 0, grow: .04 }
const PAINTED = { rust: .35, grow: .14, variant: 4 }
const DRUM_Y = .46
const DRUM = .215
const FRONT = .76
const BACK = .14
const HALF_WIDE = .385
const ring = (radius, z, count) =>
  Array.from({ length: count + 1 },
    (_, i) => [Math.cos(i / count * TAU) * radius, DRUM_Y + Math.sin(i / count * TAU) * radius, z])
function machine(...args) {
  return made('iron', machine_, args)
}

function machine_(site, dice, which) {
  const { geo } = site
  const stepsU = geo.low ? 40 : 60
  const lip = .035
  const open = dice.chance(.38)
  const full = dice.chance(.55)
  const tone = dice.between(.92, 1.02)
  const box = turn => {
    const cosine = Math.cos(turn)
    const sine = Math.sin(turn)
    const corner = (Math.abs(cosine) ** 11 + Math.abs(sine) ** 11) ** (-1 / 11)
    return [cosine * corner * HALF_WIDE, .53 + sine * corner * .46]
  }
  geo.set(CERAMIC, [.92 * tone, .92 * tone, .87 * tone], PAINTED).sheet(stepsU, 14, (u, v) => {
    const angle = -u * TAU
    const [farX, farY] = box(angle)
    const x0 = Math.cos(angle) * DRUM
    const y0 = DRUM_Y + Math.sin(angle) * DRUM
    if (v < .5) {
      const share = v / .5 * .94
      return [x0 + (farX - x0) * share, y0 + (farY - y0) * share, FRONT - .012 * Math.exp(-share * 14)]
    }
    if (v < .79) {
      const angle = (v - .5) / .29 * 1.5708
      const distance = Math.hypot(farX, farY - DRUM_Y)
      const scale = (distance - lip * (1 - Math.sin(angle)) * Math.min(1, distance / .4)) / distance
      return [farX * scale, DRUM_Y + (farY - DRUM_Y) * scale, FRONT - lip * (1 - Math.cos(angle))]
    }
    return [farX, farY, FRONT - lip - (v - .79) / .21 * (FRONT - lip - BACK)]
  })
  geo.set(RUBBER, [.2, .2, .2], CLEAN).slab(-HALF_WIDE + .02, 0, BACK + .02, HALF_WIDE - .02, .075, FRONT - .05, .004)
  // the drum, seen from inside
  geo.set(STEEL, [1.25, 1.27, 1.3], { rust: .12, grow: 0 }).sheet(stepsU >> 1, 3, (u, v) => {
    const turn = u * TAU
    return [Math.cos(turn) * .205, DRUM_Y + Math.sin(turn) * .205, FRONT - .03 - v * .36]
  }).sheet(stepsU >> 1, 3, (u, v) => {
    const turn = -u * TAU
    const radius = .02 + v * .185
    return [Math.cos(turn) * radius, DRUM_Y + Math.sin(turn) * radius, FRONT - .39 + .03 * (1 - v)]
  })
  geo.set(RUBBER, [.03, .03, .03], CLEAN)
  for (let i = 0; i < 18; i++) {
    for (let j = 0; j < 4; j++) {
      const turn = (i + (j & 1) * .5) / 18 * TAU
      const z = FRONT - .09 - j * .075
      const cosine = Math.cos(turn) * .2035
      const sine = Math.sin(turn) * .2035
      const alongX = -Math.sin(turn) * .006
      const alongY = Math.cos(turn) * .006
      geo.quad([cosine - alongX, DRUM_Y + sine - alongY, z], [cosine - alongX, DRUM_Y + sine - alongY, z - .012], [
        cosine + alongX,
        DRUM_Y + sine + alongY,
        z - .012
      ], [cosine + alongX, DRUM_Y + sine + alongY, z])
    }
  }
  geo.set(STEEL, [1.2, 1.2, 1.2], WORN)
  for (let i = 0; i < 3; i++) {
    const turn = i / 3 * TAU + dice.between(0, .3)
    geo.cyl([Math.cos(turn) * .2, DRUM_Y + Math.sin(turn) * .2, FRONT - .05], [Math.cos(turn) * .2,
      DRUM_Y + Math.sin(turn) * .2, FRONT - .37], .024, .024, 8)
  }
  // still in there
  if (full) {
    for (let i = 0; i < 4; i++) {
      const tint = dice.pick([[.72, .68, .6], [.3, .36, .48], [.6, .28, .22], [.8, .8, .78]])
      const phases = [dice.between(0, 6), dice.between(0, 6)]
      const x = dice.between(-.07, .07)
      const z = FRONT - .12 - i * .06
      const height = dice.between(.1, .16)
      geo.set(FABRIC, tint, { rust: 0, grow: .12 }).sheet(20, 9, (u, v) => {
        const turn = u * TAU
        const sine = Math.sin(v * 1.5708)
        const wobble = 1 + .16 * Math.sin(turn * 3 + phases[0]) * sine + .1 * Math.sin(turn * 7 + phases[1]) * sine
        const farX = x + Math.cos(turn) * .125 * sine * wobble
        return [farX,
          Math.max(DRUM_Y - Math.sqrt(Math.max(0, .2 ** 2 - farX * farX)) + .004,
            DRUM_Y - .2 + height * (1 - sine ** 3) * wobble + .012 * Math.sin(turn * 5 + v * 9 + phases[0])),
          z + Math.sin(turn) * .07 * sine * wobble]
      })
    }
  }
  // the lip
  geo.set(RUBBER, [.34, .34, .35], { rust: 0, grow: .1 }).tube(ring(DRUM - .006, FRONT - .016, stepsU >> 1), .017, 8)
  const door = site.part([-.235, DRUM_Y, FRONT + .012], 'door', () => {
    geo.push().move(-.235, 0, FRONT + .012)
    if (open) geo.rotY(-1.95)
    geo.move(.235, 0, 0)
    geo.set(STEEL, [1.55, 1.55, 1.55], { rust: .15, grow: .03 }).sheet(stepsU >> 1, 5, (u, v) => {
      const turn = -u * TAU
      const radius = .158 + v * .08
      return [Math.cos(turn) * radius, DRUM_Y + Math.sin(turn) * radius,
        .004 + .026 * Math.sin(Math.min(1, .12 + v) * 2.8)]
    }).sheet(stepsU >> 1, 2, (u, v) => {
      const turn = u * TAU
      const radius = .12 + v * .118
      return [Math.cos(turn) * radius, DRUM_Y + Math.sin(turn) * radius, .002]
    })
    geo.set(GLOW, [.045, .055, .06], { rust: 0, grow: .05 }).sheet(24, 6, (u, v) => {
      const turn = -u * TAU
      const radius = v * .162
      return [Math.cos(turn) * radius, DRUM_Y + Math.sin(turn) * radius, .012 + .012 * (1 - v * v)]
    })
    geo.sheet(24, 6, (u, v) => {
      const turn = u * TAU
      const radius = v * .15
      return [Math.cos(turn) * radius, DRUM_Y + Math.sin(turn) * radius, -.075 * Math.sqrt(1 - v * v * .98)]
    })
    geo.set(STEEL, [1.3, 1.3, 1.3], WORN).slab(.19, DRUM_Y - .05, .022, .222, DRUM_Y + .05, .05, .008)
    for (const y of [-.07, .07]) {
      geo.cyl([-.235, DRUM_Y + y - .02, .008], [-.235, DRUM_Y + y + .02, .008], .012, .012, 10)
    }
    geo.pop()
  }, { to: open ? 1.95 : -1.95, open: open ? 1 : 0, at: [.1, DRUM_Y, FRONT + .05], name: 'washing machine' })
  geo.set(RUBBER, [.23, .24, .25], CLEAN).slab(-.13, .83, FRONT - .004, .355, .935, FRONT + .004, .003)
  geo.set(STEEL, [1.5, 1.5, 1.5], WORN).cyl([.29, .882, FRONT + .004], [.29, .882, FRONT + .008], .043, .043, 22)
  geo.set(CERAMIC, [.85, .84, .78], { rust: 0, grow: 0, variant: 2 }).cyl([.29, .882, FRONT + .008], [.29, .882,
    FRONT + .034], .033, .028, 20)
  const angle = dice.between(-2, 2)
  geo.push().move(.29, .882, FRONT + .0345).rotZ(angle)
  geo.set(RUBBER, [.6, .1, .06], CLEAN).slab(-.003, .004, 0, .003, .026, .0015, 0)
  geo.pop()
  geo.set(CERAMIC, [.8, .8, .76], { rust: 0, grow: 0, variant: 2 })
  for (let i = 0; i < 4; i++) {
    geo.slab(-.105 + i * .062, .862, FRONT + .004, -.06 + i * .062, .884, FRONT + (dice.chance(.25) ? .007 : .013),
      .003)
  }
  const lit = site.lampState(.7) > 0
  for (let i = 0; i < 4; i++) {
    geo.set(GLOW, lit && i === which ? [.7, .35, .06] : [.05, .05, .05], CLEAN).cyl([-.082 + i * .062, .91,
      FRONT + .004], [
      -.082 + i * .062,
      .91,
      FRONT + .007
    ], .006, .006, 8)
  }
  site.part([-.26, .882, FRONT - .01], 'slide', () => {
    const depth = dice.chance(.2) ? .07 : 0
    geo.set(CERAMIC, [.84 * tone, .84 * tone, .79 * tone], PAINTED).slab(-.36, .84, FRONT - .012 + depth, -.165, .925,
      FRONT + .008 + depth, .006)
    geo.set(RUBBER, [.2, .2, .2], CLEAN).slab(-.32, .85, FRONT + .0075 + depth, -.205, .866, FRONT + .0095 + depth,
      .002)
    geo.set(CERAMIC, [.8, .8, .78], CLEAN).slab(-.345, .846, FRONT - .16 + depth, -.18, .9, FRONT - .012 + depth, .003)
  }, { slide: [0, 0, .13], at: [-.26, .882, FRONT + .03], name: 'soap drawer' })
  for (const side of [-1, 1]) {
    const x = side * .12
    const tint = side < 0 ? [.55, .14, .1] : [.16, .26, .5]
    geo.set(STEEL, [1.2, 1, .65], WORN).cyl([x, 1.25, .03], [x, 1.25, .1], .012, .012, 9).blob(x, 1.25, .1, .02, .02,
      .02, 10, 0)
    geo.set(STEEL, tint.map(v => v * 1.6), CLEAN).slab(x - .03, 1.268, .092, x + .03, 1.278, .108, .003)
    geo.set(RUBBER, [.42, .43, .44], CLEAN).tube([[x, 1.24, .1], [x, 1.19, .105], [x + side * .03, 1.1, .085], [
      x + side * .015,
      .9,
      .075
    ], [x - side * .03, .82, .1], [x - side * .03, .82, .15]], .0095, 7)
  }
  const note = which === 2 && dice.chance(.5)
  site.use('washer', [.29, .882, FRONT + .03], { glass: geo.point([0, DRUM_Y, FRONT + .0265]),
    ahead: geo.point([0, DRUM_Y, FRONT + 1]), door, note, lit })
  if (note) {
    geo.push().move(.02, .68, FRONT + .036).rotZ(dice.between(-.06, .06))
    if (open) geo.move(0, .1, -.026)
    geo.set(PAPER, [1, .95, .8], { rust: 0, grow: 0 }).slab(-.09, -.034, 0, .09, .034, .0015, 0)
    text(geo, 'OUT OF ORDER', 0, 0, .002, .021, [.95, .9, .76], { ink: 1, pad: 0 })
    geo.pop()
  }
}

Object.assign(PROPS, alone({
  washers(site) {
    const { geo, dice } = site
    geo.solid = false
    for (let width = 0; width < 3; width++) {
      geo.push().move(-.86 + width * .86, 0, 0)
      machine(site, dice, width)
      geo.pop()
    }
    geo.set(STEEL, [1, .8, .55], WORN).cyl([-1.3, 1.25, .03], [1.3, 1.25, .03], .014, .014, 9)
    for (const x of [-1.3, -.43, .43, 1.3]) {
      geo.slab(x - .02, 1.225, 0, x + .02, 1.275, .045, .004)
    }
    geo.set(FABRIC, dice.pick([[.7, .65, .55], [.35, .4, .5], [.62, .34, .28]]), { rust: 0, grow: .1 })
    if (dice.chance(.75)) folded(geo, dice, dice.pick([-.86, 0]) + dice.between(-.1, .1), .992, .42, .36, .3)
    {
      const x = .86 + dice.between(-.2, .2)
      const tint = dice.pick([[.2, .35, .62], [.72, .3, .16], [.3, .5, .32]])
      geo.push().move(x, .991, .4).rotY(dice.between(-.5, .5))
      geo.set(PAPER, tint, { rust: 0, grow: 0 }).slab(-.075, 0, -.03, .075, .21, .03, .003)
      text(geo, 'SOAP', 0, .13, .0312, .05, tint.map(v => v * .6), { ink: 0, pad: 0 })
      geo.pop()
    }
    geo.solid = true
    geo.hit(0, .5, .45, 2.52, 1, .64)
    site.surf([.55, 1, .45])
  }
}))
