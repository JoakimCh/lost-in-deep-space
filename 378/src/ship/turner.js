// The wood lathe: cast iron, painted once, with a table leg still between its centres. Free-standing, worked at from
// +z. Own dice (stream 319).
import { made } from './made.js'
import { MATERIAL, plank } from './geo.js'
import { spin } from './shared.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, TIMBER } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const BARE = { rust: .22, grow: .03 }
const SMOOTH = { rust: 0, grow: .03, variant: 2 }
const IRON = [.62, .63, .62]
const BLACK = [.05, .05, .055]

// a casting along x with a round back: rows of [x, half width, height], standing on y
const casting = (geo, y, rows, stepsV = 14) => {
  const pointAt = ([x, width, height], v) => {
    const angle = .004 + v * (Math.PI - .008)
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    return [x, y + height * sine ** .45, width * Math.sign(cosine) * Math.abs(cosine) ** .45]
  }
  const at = u => {
    const at = Math.min(rows.length - 1.0001, u * (rows.length - 1))
    const i = at | 0
    const share = at - i
    return rows[i].map((v, index) => v + (rows[i + 1][index] - v) * share)
  }
  geo.sheet(rows.length - 1, stepsV, (u, v) => pointAt(at(u), v))
  for (const end of [0, 1]) {
    const row = rows[end ? rows.length - 1 : 0]
    const middle = [row[0], y + row[2] * .4, 0]
    geo.sheet(stepsV, 1, (u, v) => {
      const point = pointAt(row, end ? u : 1 - u)
      const share = .02 + v * .98
      return point.map((at, i) => middle[i] + (at - middle[i]) * share)
    })
  }
}

// round things lying along x: rows of [x, radius]
const round = (geo, stepsU, rows) => {
  geo.push().rotZ(-Math.PI / 2)
  for (let i = 1; i < rows.length; i++) {
    spin(geo, stepsU, [[rows[i - 1][1], rows[i - 1][0]], [rows[i][1], rows[i][0]]])
  }
  geo.pop()
}

// a table leg, 0.74 m: square where the rails go in, then a bead, a vase and a long taper
export const leg = geo => {
  geo.slab(0, -.034, -.034, .15, .034, .034, .003)
  const radiusAt = at =>
    at < .06
      ? .02 + .013 * Math.sin(at / .06 * Math.PI)
      : at < .12
      ? .021 + .007 * Math.sin((at - .06) / .06 * Math.PI)
      : at < .46
      ? .021 + .013 * Math.sin(((at - .12) / .34) ** .7 * Math.PI)
      : at < .54
      ? .021 + .009 * Math.sin((at - .46) / .08 * Math.PI)
      : at < .92
      ? .029 - .011 * (at - .54) / .38
      : .018 + .008 * Math.sin((at - .92) / .08 * Math.PI)
  geo.sheet(geo.low ? 60 : 44, 14, (u, v) => {
    const radius = radiusAt(u)
    const angle = -v * TAU
    return [.15 + u * .59, Math.sin(angle) * radius, Math.cos(angle) * -radius]
  }, .59)
}

const wheel = (geo, x, y, height) => { // a hand wheel, its axle along x
  geo.push().move(x, y, 0)
  geo.set(STEEL, IRON, BARE).tube(
    Array.from({ length: 25 }, (_, i) => [.03, Math.sin(i * TAU / 24) * height, Math.cos(i * TAU / 24) * height]),
    .0115,
    8
  ).cyl([-.03, 0, 0], [.042, 0, 0], .022, .02, 14)
  for (let i = 0; i < 3; i++) {
    const angle = i * TAU / 3 + .4
    geo.tube([[.015, Math.sin(angle) * .015, Math.cos(angle) * .015], [.03, Math.sin(angle) * height,
      Math.cos(angle) * height]], .009, 6)
  }
  const angle = .4
  geo.set(CERAMIC, BLACK, SMOOTH).push().move(.03, Math.sin(angle) * height, Math.cos(angle) * height)
  round(geo, 12, [[0, .008], [.02, .013], [.055, .015], [.075, .009], [.078, .001]])
  geo.pop()
  geo.pop()
}

export function turner(...args) {
  return made('iron', turner_, args)
}

function turner_(site) {
  const { geo } = site
  const dice = diceFor('lathe', site.seed, ...geo.spot())
  const tint = dice.pick([[.2, .33, .27], [.3, .38, .44], [.46, .45, .38], [.36, .14, .1]])
  const painted = { rust: .4, grow: .1, variant: 4 }
  const farY = 1.14
  const height = .9
  const x0 = -.72
  const x1 = .36
  geo.own(dice)
  // two hollow pedestals on feet, a door in the left one with the motor behind its louvres
  for (const [x, width] of [[-.93, .27], [.98, .2]]) {
    geo.set(CERAMIC, tint, painted)
    geo.slab(x - width, 0, -.29, x + width, .07, .29, .012)
    geo.sheet(16, 5, (u, v) => {
      const angle = u * TAU
      const waist = 1 - .2 * Math.sin(v * Math.PI) ** 1.4
      const cosine = Math.cos(angle)
      const sine = Math.sin(angle)
      return [x + width * .93 * waist * Math.sign(cosine) * Math.abs(cosine) ** .3, .06 + v * .76,
        -.25 * waist * Math.sign(sine) * Math.abs(sine) ** .3]
    })
    geo.slab(x - width, .8, -.26, x + width, .84, .26, .01)
  }
  geo.set(CERAMIC, tint.map(v => v * .8), painted)
  for (let i = 0; i < 5; i++) {
    geo.push().move(-.93, .3 + i * .035, .212).rotX(-.5).slab(-.13, 0, 0, .13, .022, .004, .001).pop()
  }
  geo.set(CERAMIC, [.72, .66, .5], SMOOTH).slab(-1.02, .6, .215, -.84, .7, .226, .003)
  geo.set(CERAMIC, BLACK, SMOOTH)
  for (let i = 0; i < 4; i++) {
    geo.slab(-1.005, .615 + i * .019, .226, -1.005 + dice.between(.08, .14), .621 + i * .019, .2266, 0)
  }
  // the bed: two ways with a slot between, ribs under it
  geo.set(CERAMIC, tint, painted)
  for (const side of [-1, 1]) {
    geo.slab(-1.2, .8, side * .11 - .045, 1.2, height - .014, side * .11 + .045, .008)
  }
  for (let i = 0; i < 6; i++) {
    geo.slab(-.55 + i * .24, .81, -.07, -.53 + i * .24, .87, .07, .002)
  }
  geo.set(STEEL, [1.1, 1.1, 1.08], BARE)
  for (const side of [-1, 1]) {
    geo.slab(-1.2, height - .014, side * .11 - .042, 1.2, height, side * .11 + .042, .003)
  }
  // headstock, belt cover, spindle, what one touches
  geo.set(CERAMIC, tint, painted)
  casting(geo, height, [[-1.2, .15, .36], [-1.17, .172, .385], [-.86, .172, .385], [-.82, .155, .37], [-.8, .12, .33]])
  geo.push().move(-1.2, farY - .06, 0)
  round(geo, 28, [[-.075, .001], [-.075, .13], [-.06, .148], [0, .15]])
  geo.pop()
  geo.set(STEEL, IRON, BARE)
  geo.push().move(-1.2, farY - .06, 0)
  round(geo, 12, [[-.09, .001], [-.09, .014], [-.075, .015]])
  geo.pop()
  geo.set(CERAMIC, BLACK, SMOOTH).slab(-1.13, 1.03, .168, -.94, 1.14, .176, .004)
  geo.set(CERAMIC, [.1, .4, .14], SMOOTH).cyl([-1.085, 1.085, .176], [-1.085, 1.085, .19], .017, .016, 16)
  geo.set(CERAMIC, [.65, .06, .04], SMOOTH).cyl([-1.03, 1.085, .176], [-1.03, 1.085, .2], .022, .024, 16)
  geo.set(CERAMIC, [.8, .78, .7], SMOOTH).cyl([-.975, 1.085, .176], [-.975, 1.085, .186], .015, .014, 14)
  geo.set(STEEL, IRON, BARE).cyl([-.88, 1.06, .165], [-.88, 1.06, .19], .02, .018, 14).tube([[-.88, 1.06, .185], [-.865,
    1.15, .205]], .0065, 7)
  geo.set(CERAMIC, BLACK, SMOOTH).blob(-.863, 1.16, .207, .015, .015, .015, 10)
  site.turning([x0, farY, 0], () => { // spindle, four jaws, the leg
    geo.set(STEEL, IRON, BARE)
    geo.push().move(0, farY, 0)
    round(geo, 26, [[-.82, .032], [-.775, .032], [-.775, .09], [-.77, .095], [x0 + .003, .095], [x0 + .006, .09], [
      x0 + .006,
      .001
    ]])
    for (let i = 0; i < 4; i++) {
      geo.push().rotX(i * TAU / 4)
      geo.slab(x0, .036, -.018, x0 + .045, .088, .018, .003).slab(x0, .088, -.014, x0 + .02, .108, .014, .003)
      geo.pop()
    }
    geo.set(TIMBER, [1.8, 1.25, .74], CLEAN)
    geo.push().move(x0 + .012, 0, 0)
    geo.basis([1.4, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0])
    leg(geo)
    geo.pop()
    geo.pop()
  }, 'x', 38)
  // tailstock with its centre and wheel
  geo.set(CERAMIC, tint, painted)
  geo.slab(x1 + .1, height, -.13, x1 + .42, height + .04, .13, .008)
  casting(geo, height + .03, [[x1 + .12, .07, .27], [x1 + .15, .085, .295], [x1 + .36, .085, .295], [x1 + .4, .07,
    .27]])
  geo.set(STEEL, IRON, BARE)
  geo.push().move(0, farY, 0)
  round(geo, 14, [[x1 - .045, .001], [x1 + .005, .016], [x1 + .005, .026], [x1 + .13, .026]])
  geo.pop()
  geo.tube([[x1 + .2, height + .3, 0], [x1 + .2, height + .35, .01], [x1 + .17, height + .4, .05]], .0075, 7).tube([[
    x1 + .3,
    height + .06,
    .1
  ], [x1 + .3, height + .08, .17], [x1 + .34, height + .16, .21]], .009, 7)
  geo.set(CERAMIC, BLACK, SMOOTH).blob(x1 + .165, height + .41, .057, .016, .016, .016, 10).blob(x1 + .345,
    height + .17, .213, .018, .018, .018, 10)
  wheel(geo, x1 + .42, farY, .105)
  // the rest for the tool: a foot across the bed, a post, a long lip
  const span = dice.between(-.32, -.14)
  geo.set(CERAMIC, tint, painted).slab(span - .035, height, -.12, span + .035, height + .035, .25, .012).cyl([span,
    height + .03, .15], [span, height + .12, .15], .032, .028, 16)
  geo.set(STEEL, IRON, BARE).cyl([span, height + .1, .15], [span, height + .2, .15], .013, .013, 10).slab(span - .17,
    height + .195, .125, span + .17, height + .225, .145, .005).slab(span - .17, height + .195, .14, span + .17,
      height + .203, .165, .003).tube([[span + .03, height + .085, .15], [span + .075, height + .1, .17], [span + .1,
      height + .15, .185]], .006, 6)
  const gouge = (length = .24) => {
    geo.set(TIMBER, dice.pick([[1.5, .8, .4], [1.2, .95, .6], [.9, .4, .22]]), CLEAN)
    round(geo, 12, [[0, .001], [.004, .012], [.05, .016], [.13, .0125], [.2, .0145], [length, .01]])
    geo.set(CERAMIC, [.62, .42, .16], SMOOTH)
    round(geo, 12, [[length, .0105], [length + .022, .0095]])
    geo.set(STEEL, [1.3, 1.3, 1.3], BARE).slab(length + .02, -.0025, -dice.between(.004, .009), length + .2, .0025,
      dice.between(.004, .009), .001)
  }
  // the tray behind, with the tools lying as they were put down
  geo.set(TIMBER, [.95, .72, .5], { rust: 0, grow: .1 }).slab(-.62, .915, -.5, .82, .935, -.2, .003).slab(-.62, .935,
    -.5, .82, .965, -.488, .002).slab(-.62, .935, -.212, .82, .965, -.2, .002)
  geo.set(STEEL, IRON, BARE)
  for (const x of [-.5, .7]) geo.slab(x - .015, .82, -.46, x + .015, .915, -.15, .003)
  for (let i = 0; i < 5; i++) {
    if (dice.chance(.85)) {
      geo.push().move(-.56 + i * .13 + (i > 2 ? .1 : 0), .95, dice.between(-.42, -.28)).rotY(dice.between(-.16, .16)),
        gouge(dice.between(.21, .25)), geo.pop()
    }
  }
  // finished legs on a board between the pedestals, and one blank
  geo.set(TIMBER, [.9, .7, .5], { rust: 0, grow: .12 }).slab(-.72, .24, -.2, .84, .265, .2, .004)
  for (let i = 0; i < 4; i++) {
    geo.push().move(-.42 + dice.between(-.05, .05), .3, -.15 + i * .095).rotY(dice.between(-.03, .03))
    geo.set(TIMBER, plank(dice, [1.75, 1.22, .72], .88, 1.08), CLEAN)
    i < 3 ? leg(geo) : geo.slab(0, -.034, -.034, .78, .034, .034, .002)
    geo.pop()
  }
  // what came off: a heap under the work, curls on the floor round it
  const heapX = span + .05
  const phase = dice.between(0, 6)
  const up = away => .055 * Math.max(0, 1 - away * away)
  geo.set(MATERIAL.DIRT, [1.3, .9, .5], CLEAN).sheet(26, 6, (u, v) => {
    const angle = u * TAU
    const depth = v + .001
    const ring = .17 * (1 + .16 * Math.sin(angle * 3 + phase) + .08 * Math.sin(angle * 7 + phase))
    return [heapX + Math.cos(angle) * ring * depth * 1.5, .001 + up(depth), .34 + Math.sin(angle) * ring * depth]
  }, .5)
  for (let i = 0; i < 95; i++) { // thick where they fell, fewer further out
    const away = i < 72 ? Math.sqrt(dice.random()) * 1.1 : dice.between(1.2, 3)
    const angle = dice.between(0, 6.283)
    const ring = dice.between(.008, .018)
    const scale = dice.between(.6, 1.2)
    const width = dice.between(.005, .011)
    geo.set(TIMBER, plank(dice, [1.9, 1.42, .92], .8, 1.15), CLEAN).push().move(heapX + Math.cos(angle) * away * .28,
      up(away) - .002, .34 + Math.sin(angle) * away * .2).rotY(dice.between(0, 6)).rotZ(
        dice.between(-.5, .5) * (away < 1.2 ? 1 : 0)
      )
    for (const side of [1, -1]) {
      geo.sheet(geo.low ? 14 : 11, 1, (u, v) => {
        const turn = u * 8 * scale
        const radius = ring * (1 - u * .35)
        const edge = side > 0 ? v : 1 - v
        return [Math.cos(turn) * radius, ring + Math.sin(turn) * radius, u * .045 + edge * width]
      })
    }
    geo.pop()
  }
  geo.back()
  geo.hit(-.02, .48, 0, 2.5, .96, .6)
  geo.hit(-1, 1.1, 0, .52, .4, .36)
  geo.hit(.6, 1.05, 0, .4, .4, .24)
  geo.hit(.1, .9, -.36, 1.44, .16, .3)
  site.surf([.55, .937, -.34])
  site.use('look', [0, 1.2, .15], { what: 'lathe', label: 'The lathe' })
}
