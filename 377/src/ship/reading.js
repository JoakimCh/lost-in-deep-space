// The reading table of a library: oak, two brass lamps with green shades, chairs, and what somebody had out.
// Free-standing, long side along x. Own dice (stream 320).
import { MATERIAL } from './geo.js'
import { volume } from './joiner.js'
import { chair } from './household.js'
import { leg } from './turner.js'
import { TOOLS } from './lab.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, LAMP, FABRIC, PAPER, TIMBER } = MATERIAL
const VARNISHED = { rust: 0, grow: .06 }
const BARE = { rust: 0, grow: 0 }
const BRASS = [1.7, 1.2, .5]
const COVERS = [[.3, .06, .05], [.07, .11, .2], [.07, .16, .1], [.42, .3, .1], [.2, .11, .06], [.24, .25, .25]]

export function openbook(geo, dice, tint = dice.pick(COVERS)) { // lies open, its foot towards +z
  const y = u => .006 + .022 * Math.sin(Math.min(1, u * 1.25) * Math.PI * .5 + .35) * (1 - .25 * u)
  const width = .155
  const depth = .11
  geo.set(FABRIC, tint, BARE).slab(-width - .006, 0, -depth - .005, width + .006, .005, depth + .005, .001)
  for (const side of [-1, 1]) {
    geo.set(PAPER, [1, .95, .8], { ...BARE, variant: 99 }).sheet(12, 1, (u, v) => {
      const across = side > 0 ? u : 1 - u
      return [side * across * width, y(across), depth - v * 2 * depth]
    })
    for (const z of [-depth, depth]) {
      geo.sheet(12, 1, (u, v) => {
        const across = side * z > 0 ? u : 1 - u
        return [side * across * width, .005 + (y(across) - .005) * v, z]
      })
    }
    geo.quad(
      ...[[.005, depth], [.005, -depth], [y(1), -depth], [y(1), depth]].map((
        [axisY, axisZ]
      ) => [side * width, axisY, axisZ]),
      [side, 0, 0]
    )
    geo.set(CERAMIC, [.16, .15, .14], { ...BARE, variant: 2 })
    const pic = dice.chance(.3) ? dice.whole(2, 6) : 99
    for (let i = 0; i < 13; i++) {
      if (i >= pic && i < pic + 5) continue
      const z = -depth + .018 + i * .0145
      const end = dice.chance(.2) ? dice.between(.4, .8) : .92
      geo.sheet(5, 1, (u, v) => {
        const out = .1 + (end - .1) * (side > 0 ? u : 1 - u)
        return [side * out * width, y(out) + .0008, z + .0018 - v * .0036]
      })
    }
    if (pic < 99) {
      geo.set(CERAMIC, dice.pick([[.3, .4, .42], [.5, .4, .25], [.35, .42, .3]]), { ...BARE, variant: 2 }).sheet(5, 1,
        (u, v) => {
          const out = .16 + .7 * (side > 0 ? u : 1 - u)
          return [side * out * width, y(out) + .0008, -depth + .014 + (pic + 4.4) * .0145 - v * .062]
        })
    }
  }
}

const pile = (geo, dice, count) => {
  let y = 0
  for (let i = 0; i < count; i++) {
    const thick = dice.between(.022, .045)
    const width = dice.between(.2, .27)
    geo.push().rotY(dice.between(-.25, .25)).move(width / 2, y, .08).rotZ(Math.PI / 2)
    volume(geo, thick - .001, width, width * .68, dice.pick(COVERS), { round: dice.chance(.7), mark: dice.whole(0, 3),
      top: true })
    geo.pop()
    y += thick
  }
}

export function banker(geo, variant) { // the shade is a length of green glass with round shoulders
  geo.set(STEEL, BRASS, { rust: .12, grow: .02 }).lathe(0, 0, 0, [[0, 0], [.085, 0], [.088, .008], [.08, .016], [.03,
    .024], [.012, .036], [0, .036]], 26).cyl([0, .03, 0], [0, .33, 0], .0075, .0065, 12).lathe(0, .2, 0, [[.007, 0], [
      .014,
      .008
    ], [.007, .016]], 14)
  for (const side of [-1, 1]) {
    geo.tube([[0, .32, 0], [side * .1, .335, 0], [side * .122, .37, 0]], .005, 6)
  }
  geo.cyl([.03, .3, 0], [.03, .235, 0], .0012, .0012, 4).blob(.03, .232, 0, .005, .007, .005, 8)
  const surfaceAt = (u, v, scale) => {
    const angle = -.25 + v * (Math.PI + .5)
    const x = (u - .5) * 2
    const bulge = (1 - Math.abs(x) ** 8 * .55) * scale
    return [x * .145, .342 + Math.sin(angle) * .062 * bulge, Math.cos(angle) * .072 * bulge]
  }
  // shot out as one thing
  geo.set(CERAMIC, variant ? [.05, .5, .2] : [.03, .2, .09], { ...BARE, variant: 2 }).sheet(18, 14,
    (u, v) => surfaceAt(u, v, 1))
  const firstIndex = geo.indexCount
  const firstVertex = geo.vertexCount
  const was = geo.tough
  geo.tough = variant || was
  geo.set(LAMP, variant ? [1, .8, .5] : [.1, .1, .09], { variant }).cyl([-.09, .36, 0], [.09, .36, 0], .012, .012, 10)
  geo.set(variant ? LAMP : CERAMIC, variant ? [1, .8, .5] : [.55, .55, .5],
    variant ? { variant: .35 * variant } : { ...BARE, variant: 2 }).sheet(18, 14, (u, v) => surfaceAt(1 - u, v, .95))
  geo.tough = was
  if (variant) geo.lit(LAMP, firstIndex, firstVertex)
}

export function reading(site) {
  const { geo } = site
  const dice = diceFor('reading chair', site.seed, ...geo.spot())
  const on = site.lampState(.85)
  const tint = dice.pick([[1.2, .82, .5], [.85, .55, .33], [1.35, 1, .66]])
  const width = 1.15
  const depth = .48
  const seats = []
  geo.own(dice)
  geo.set(TIMBER, tint, VARNISHED).slab(-width, .725, -depth, width, .752, depth, .007)
  geo.set(FABRIC, dice.pick([[.07, .16, .1], [.2, .06, .05], [.09, .1, .15]]), VARNISHED)
  for (const leftRight of [-1, 1]) {
    for (const side of [-1, 1]) {
      geo.slab(leftRight * .56 - .4, .7515, side * .26 - .15, leftRight * .56 + .4, .7535, side * .26 + .15, 0)
    }
  }
  geo.set(TIMBER, tint.map(v => v * .85), VARNISHED)
  for (const side of [-1, 1]) {
    geo.slab(-width + .09, .64, side * (depth - .075) - .01, width - .09, .725, side * (depth - .075) + .01, .002)
  }
  for (const side of [-1, 1]) {
    geo.slab(side * (width - .075) - .01, .64, -depth + .09, side * (width - .075) + .01, .725, depth - .09, .002)
  }
  for (const leftRight of [-1, 1]) {
    for (const side of [-1, 1]) {
      geo.push().move(leftRight * (width - .08), .727, side * (depth - .08)).rotZ(-Math.PI / 2)
      leg(geo)
      geo.pop()
    }
  }
  for (const x of [-.56, .56]) {
    geo.push().move(x, .752, 0)
    banker(geo, on)
    geo.pop()
  }
  if (on) site.lamp([0, 1.62, 0], [1.5, 1.05, .6], on, 6.5)
  for (const side of [-1, 1]) {
    for (const x of [-.56, .56]) {
      const roll = dice.random()
      const z = side * .27
      const putDown = draw => {
        geo.push().move(x + dice.between(-.05, .05), .754, z).rotY((side < 0 ? Math.PI : 0) + dice.between(-.12, .12))
        draw()
        geo.pop()
      }
      if (roll < .5) {
        putDown(() => openbook(geo, dice))
      } else if (roll < .72) putDown(() => TOOLS.notes(geo, dice))
      if (dice.chance(.45)) {
        geo.push().move(x + dice.pick([-1, 1]) * .37, .754, side * .2)
        pile(geo, dice, dice.whole(1, 5))
        geo.pop()
      }
      if (dice.chance(.85)) {
        const pulledOut = dice.chance(.3) ? dice.between(.3, .5) : dice.between(.05, .14)
        const angle = dice.between(-.1, .1) + (pulledOut > .2 ? dice.between(-.5, .5) : 0)
        seats.push([x, side * (depth + pulledOut)])
        geo.push().move(x, 0, side * (depth + pulledOut)).rotY((side < 0 ? Math.PI : 0) + angle)
        chair(geo, dice, tint)
        geo.pop()
      }
    }
  }
  geo.back()
  geo.hit(0, .38, 0, width * 2, .76, depth * 2)
  for (const [x, z] of seats) geo.hit(x, .45, z, .42, .9, .42)
  site.surf([0, .755, .1])
  site.use('look', [0, .95, 0], { what: 'reading', label: 'The table' })
}
