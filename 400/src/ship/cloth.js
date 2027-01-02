// Cloth that hangs: a towel over a bar, and a curtain or sheet with folds.
import { MATERIAL } from './geo.js'

const { STEEL, FABRIC } = MATERIAL

// A towel on a hook at (x, y, z): pinched where it hangs, falling open in a few soft folds. facing: which way it faces
export function towel(geo, x, y, z, facing, dice, tint, long = dice.between(.62, .86)) {
  const phase = dice.between(0, 6)
  const line = dice.between(2.3, 3.3)
  const wide = dice.between(.26, .36)
  const lean = dice.between(-.03, .03)
  geo.set(FABRIC, tint, { rust: .15, grow: .22 })
  const surfaceAt = (u, v) => {
    const lay = v ** .6
    const y0 = u * (line + 1.4) * 6.283 + phase
    const wave = .012 + .03 * v ** .5
    const out = Math.abs(u - .5) * 2
    return [x + (u - .5) * (.045 + (wide - .08) * lay) + lean * v + Math.cos(y0) * wave * .5,
      y - v * long * (1 - .1 * out * out + .03 * Math.sin(y0 * .5)),
      z + facing * (.02 + .02 * lay) + Math.sin(y0) * wave]
  }
  geo.sheet(36, 9, surfaceAt, 1).sheet(36, 9, (u, v) => {
    const x0 = surfaceAt(1 - u, v)
    return [x0[0], x0[1], x0[2] - .002]
  }, 1)
}

// A curtain on a rod from x0 to x1: rings, even pleats at the top that loosen on the way down; 'torn' has lost some of
// its rings at one end
export function drape(geo, x0, x1, top, low, z, dice, tint, torn, count = Math.max(4, Math.round(5 + (x1 - x0) * 5))) {
  const phase = dice.between(0, 6)
  const width = x1 - x0
  const amp = Math.min(.05, .16 / width * .16 + .018)
  const sag = u => torn ? Math.max(0, u - .55) ** 2 * 1.5 : 0
  // both sides of it
  geo.set(FABRIC, tint, { rust: .25, grow: .22, variant: 3 })
  const surfaceAt = (u, v) => {
    const y0 = u * count * 6.283 + phase + Math.sin(u * 5 + phase) * v * 1.3
    const wave = amp * (.55 + v * .75)
    return [x0 + width * (u + Math.sin(y0 * .5 + 1) * .01 * v) + Math.cos(y0) * wave * .35,
      top - .03 - sag(u) - (top - low - .03) * v * (1 - .012 * Math.sin(y0 + 1)) + sag(u) * v * .8,
      z + Math.sin(y0) * wave + v * v * .02 * Math.sin(u * 7 + phase)]
  }
  const stepsU = Math.min(72, count * 8)
  const firstVertex = geo.vertexCount
  geo.sheet(stepsU, 10, surfaceAt, width).sheet(stepsU, 10, (u, v) => {
    const x0 = surfaceAt(1 - u, v)
    return [x0[0], x0[1], x0[2] - .002]
  }, width).weave(firstVertex, 3, 3 * (top - low) / width)
  geo.set(STEEL, [1.4, 1.4, 1.35], { rust: .3 })
  for (let i = 0; i <= count; i++) {
    const x = x0 + width * i / count
    if (torn && i / count > .6 && i < count) continue
    geo.tube(
      Array.from({ length: 9 }, (_, i) => [x, top + .006 + Math.cos(i * .7854) * .022, z + Math.sin(i * .7854) * .022]),
      .0028,
      4
    )
  }
}
