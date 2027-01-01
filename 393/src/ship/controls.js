// Screens, keys and small lamps, for desks and machines.
import { MATERIAL } from './geo.js'
import { alive } from './screens.js'
import * as V from '../lib/vectors.js'
import { TAU } from '../lib/numbers.js'

const { PANEL, SCREEN, LAMP, CERAMIC, TIMBER } = MATERIAL

// mode: picture() of its system, 0 a still, or left to chance
// body: the case it stands in (caseOf in screens.js)
export function screen(site, x, y, z, width, height, on, tilt = 0, mode, glow = 1, body) {
  const { geo, dice } = site
  const nth = site.nth = (site.nth || 0) + 1
  let variant = on ? dice.whole(1, 15) : 0
  if (on) variant = mode ?? (alive(site.seed, nth) || variant)
  geo.push().move(x, y, z).rotX(tilt)
  if (body?.wood) geo.set(TIMBER, [1.1, .75, .5], { rust: 0, grow: .3 })
  else geo.set(PANEL, body ? body.tint.map(v => v * 1.8) : [1.15, 1.08, .88], { rust: .15, grow: .4 })
  geo.slab(-width / 2 - .05, -height / 2 - .06, -.3, width / 2 + .05, height / 2 + .05, -.02, .03) // CRT shell
  for (const side of [-1, 1]) {
    geo.slab(side * (width / 2 + .025) - .025, -height / 2 - .06, -.03, side * (width / 2 + .025) + .025,
      height / 2 + .05, .02, .012)
  }
  geo.slab(-width / 2, height / 2, -.03, width / 2, height / 2 + .05, .02, .012)
  geo.slab(-width / 2, -height / 2 - .06, -.03, width / 2, -height / 2, .02, .012)
  geo.set(SCREEN, [1, 1, 1], { variant, grow: on ? .1 : .5 }) // bulging glass
  const rows = 6
  const base = geo.vertexCount
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= rows; i++) {
      const u = i / rows * 2 - 1
      const v = j / rows * 2 - 1
      geo.vertex([u * width / 2, v * height / 2, -.012 + .022 * (1 - (u * u + v * v) / 2)],
        V.unit([u * .25, v * .25, 1]), i / rows, 1 - j / rows)
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < rows; i++) {
      const y0 = base + j * (rows + 1) + i
      geo.tri(y0, y0 + 1, y0 + rows + 2)
      geo.tri(y0, y0 + rows + 2, y0 + rows + 1)
    }
  }
  geo.pane(rows * rows)
  if (body?.round) { // a plate with a round hole before it
    geo.set(PANEL, body.tint.map(v => v * 1.8), { rust: .15, grow: .4 })
    const around = Array.from({ length: 25 }, (_, i) => {
      const turn = i / 24 * TAU
      const across = Math.cos(turn)
      const up = Math.sin(turn)
      const edge = Math.min(width / 2 / Math.max(1e-4, Math.abs(across)), height / 2 / Math.max(1e-4, Math.abs(up)))
      return [[across * height * .47, up * height * .47, .016], [across * edge, up * edge, .016]]
    })
    for (let i = 0; i < 24; i++) geo.quad(around[i][0], around[i][1], around[i + 1][1], around[i + 1][0], [0, 0, 1])
  }
  geo.pop()
  // in the colour of the picture. glow 0: a set that brings its own light
  if (on && glow) {
    site.lamp([x, y, z + .25], [[.12, .55, .2], [.5, .27, .06], [.27, .38, .46]][Math.min(2, variant >> 5)], 1, 2.5)
  }
}

export function keys(site, x, y, z, width, depth, rows = 4) {
  const { geo, dice } = site
  geo.set(PANEL, [.75, .72, .62], { rust: .1 }).slab(x - width / 2, y, z - depth / 2, x + width / 2, y + .035,
    z + depth / 2, .01)
  const columns = Math.floor(width / .032)
  geo.solid = false
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      if (!dice.chance(.07)) {
        const knobX = x - width / 2 + (i + .5) * width / columns
        const knobZ = z - depth / 2 + (j + .5) * depth / rows
        geo.set(CERAMIC, dice.chance(.12) ? [.5, .16, .1] : [.62, .6, .5], { rust: 0, grow: .3 }).box(knobX, y + .042,
          knobZ, width / columns * .8, .02, depth / rows * .78, .005)
      }
    }
  }
  geo.solid = true
}

export function lights(site, x, y, z, count, rows, dx, dy) { // small indicator lamps
  const { geo, dice } = site
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < count; i++) {
      const on = dice.chance(.35)
      const col = dice.pick([[1, .25, .1], [.2, 1, .3], [1, .7, .15], [.8, .9, 1]])
      geo.set(LAMP, on ? col : [.12, .08, .06], { grow: .1,
        variant: on ? dice.pick([1, 1, dice.whole(2, 250), dice.whole(2, 250)]) : 0 })
      const LEFT = x + i * dx
      const TOP = y + j * dy
      const farZ = z + .007
      const y0 = .0075
      // so small a cylinder falls apart on a phone
      if (geo.low) {
        geo.dice?.random()
        geo.quad([LEFT - y0, TOP - y0, farZ], [LEFT + y0, TOP - y0, farZ], [LEFT + y0, TOP + y0, farZ], [LEFT - y0,
          TOP + y0, farZ], [0, 0, 1])
      } else {
        geo.cyl([LEFT, TOP, z], [LEFT, TOP, z + .008], .009, .006, 7)
      }
    }
  }
}
