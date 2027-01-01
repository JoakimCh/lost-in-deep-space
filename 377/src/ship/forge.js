// The three big machines in the great works: a press, a train of gears by the window, and the head that used to eat
// rock.
// Everything looks towards -z, where he comes from. Dice of their own (stream 299); solid parts are given by hand.
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { pipe, gauge } from './fittings.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, RUBBER } = MATERIAL
const PAINTED = { rust: .5, grow: .16, variant: 4 }
const OIL = { rust: .3, grow: .06 }
const BARE = { rust: .1, grow: .03 }
const IRON = [.62, .6, .57]
const BRIGHT = [1.25, 1.25, 1.22]
const YEL = [1, .68, .12]
const INK = [.09, .09, .085]
const WORN = [.5, .5, .48]
const COS = Math.cos
const SIN = Math.sin
const nut = (geo, x, y, z, radius0, high) =>
  geo.cyl([x, y, z], [x, y + high, z], radius0, radius0, 6).cyl([x, y + high, z], [x, y + high + .02, z], radius0 * .82,
    radius0 * .8, 12)

const stripes = (geo, x0, x1, y0, y1, z) => {
  const width = .22
  const high = y1 - y0
  for (let x = x0, i = 0; x < x1 - .01; x += width, i++) {
    const third = Math.min(x1, x + width)
    const curveAt = v => Math.min(x1, v + high * .8)
    geo.set(CERAMIC, i & 1 ? INK : YEL, PAINTED).quad([curveAt(third), y1, z], [third, y0, z], [x, y0, z],
      [curveAt(x), y1, z].map((v, index) => v), [
      0,
      0,
      -1
    ])
  }
}

// `total` teeth of the same size on every wheel, so they fit each other
function wheel(geo, x, y, z, total, depth, paint, from) {
  const width = total * .09
  const height = width * .8
  const PITCH = TAU / total
  const TOP = [[-.27, -.115], [-.13, .1], [.13, .1], [.27, -.115]]
  const pts = []
  for (let i = 0; i < total; i++) {
    for (const [first, amount] of TOP) pts.push([from + (i + first) * PITCH, width + amount])
  }
  const ptCount = pts.length
  const at = ([angle, radius], z) => [SIN(angle) * radius, COS(angle) * radius, z]
  geo.push().move(x, y, z)
  geo.set(CERAMIC, WORN, { ...PAINTED, rust: .4 })
  for (let i = 0; i < ptCount; i++) {
    const pos = pts[i]
    const nextPoint = pts[(i + 1) % ptCount]
    const nextRim = i === ptCount - 1 ? [nextPoint[0] + TAU, nextPoint[1]] : nextPoint
    const rim = [pos[0], height]
    const innerNext = [nextRim[0], height]
    geo.quad(at(pos, -depth), at(nextRim, -depth), at(innerNext, -depth), at(rim, -depth), [0, 0, -1]).quad(
      at(nextRim, depth),
      at(pos, depth),
      at(rim, depth),
      at(innerNext, depth),
      [0, 0, 1]
    ).quad(at(nextRim, -depth), at(pos, -depth), at(pos, depth), at(nextRim, depth), null)
    if (i % 2 === 0) {
      const third = pts[(i + 2) % ptCount]
      const innerEnd = [third[0] + (i + 2 >= ptCount ? TAU : 0), height]
      geo.quad(at(rim, -depth), at(innerEnd, -depth), at(innerEnd, depth), at(rim, depth), null)
    }
  }
  geo.set(CERAMIC, paint, PAINTED)
  const count = total > 24 ? 6 : 5
  for (let i = 0; i < count; i++) {
    geo.push().rotZ(i / count * TAU + from)
    const half = width * .1
    const halfB = width * .065
    for (const side of [-1, 1]) {
      const at = [[-half, width * .16, side * depth * .5], [half, width * .16, side * depth * .5], [halfB, height + .02,
        side * depth * .5], [-halfB, height + .02, side * depth * .5]]
      geo.quad(...(side > 0 ? at : at.reverse()), [0, 0, side])
    }
    for (const side of [-1, 1]) {
      const at = [[side * half, width * .16, depth * .5], [side * half, width * .16, -depth * .5], [side * halfB,
        height + .02, -depth * .5], [side * halfB, height + .02, depth * .5]]
      geo.quad(...(side > 0 ? at : at.reverse()), null)
    }
    geo.slab(-width * .018, width * .18, -depth * .95, width * .018, height, depth * .95, .004)
    geo.pop()
  }
  geo.push().rotX(-Math.PI / 2)
  geo.lathe(0, 0, 0, [[width * .1, -depth * 1.5], [width * .22, -depth * 1.5], [width * .25, -depth * 1.2], [
    width * .25,
    depth * 1.2
  ], [width * .22, depth * 1.5], [width * .1, depth * 1.5]], 26)
  geo.set(CERAMIC, [.66, .66, .64], { ...PAINTED, rust: .25 }).cyl([0, -depth * 2.4, 0], [0, depth * 2.1, 0],
    width * .105, width * .105, 22)
  geo.pop()
  geo.set(CERAMIC, INK, PAINTED).slab(-width * .03, width * .07, -depth * 2.1, width * .03, width * .135, -depth * 1.4,
    .003)
  geo.pop()
}

export function gears(...args) {
  return made('iron', gears_, args)
}

function gears_(site, x, z) { // three wheels in line, still in mesh, and the motor that drove them
  // a gap where the other has a tooth
  const { geo } = site
  site.geo.loose(diceFor('forge', site.seed, 1), (_, dice) => {
    const width = .2
    const paint = dice.pick([[.34, .5, .42], [.42, .5, .54], [.66, .3, .16]])
    const big = [x, 3.05]
    const hop = (big, teeth,
      angle) => [big[0] + COS(angle) * (30 + teeth) * .09, big[1] + SIN(angle) * (30 + teeth) * .09]
    const mesh = (teeth, turn) => {
      const angle = Math.PI / 2 - turn
      const phase = (angle / (TAU / 30)) % 1
      return angle + Math.PI + (.5 + phase) * TAU / teeth
    }
    const TURN = .36
    const TURN2 = Math.PI - .7
    const third = hop(big, 16, TURN)
    const fourth = hop(big, 17, TURN2)
    wheel(geo, ...big, z, 30, width, paint, 0)
    wheel(geo, ...third, z, 16, width * 1.15, paint, mesh(16, TURN))
    wheel(geo, ...fourth, z, 17, width * 1.15, paint, mesh(17, TURN2))
    geo.set(CERAMIC, paint.map(v => v * .7), PAINTED).slab(x - 5, 0, z + .42, x + 7.2, .34, z + 1.25, .03).slab(x - 5.1,
      0, z - .5, x + 7.3, .09, z + 1.4, .02)
    for (const [x, hereY, bearing] of [[...big, .27], [...third, .15], [...fourth, .16]]) {
      const width = .5 + hereY * .1
      for (const endZ of [z + .5, z + 1.02]) {
        geo.set(CERAMIC, paint.map(v => v * .7), PAINTED).quad([x + width, .3, endZ], [x - width, .3, endZ], [x - .24,
          hereY, endZ], [x + .24, hereY, endZ], [0, 0, -1]).quad([x - width, .3, endZ + .1], [x + width, .3, endZ + .1],
            [
              x + .24,
              hereY,
              endZ + .1
            ], [x - .24, hereY, endZ + .1], [0, 0, 1])
        for (const side of [-1, 1]) {
          const u = [[x + side * width, .3, endZ + .1], [x + side * width, .3, endZ], [x + side * .24, hereY, endZ], [
            x + side * .24,
            hereY,
            endZ + .1
          ]]
          geo.quad(...(side > 0 ? u : u.reverse()), null)
        }
      }
      for (let y = 1.1; y < hereY - .4; y += 1.05) {
        geo.slab(x - width + (width - .24) * y / hereY + .02, y, z + .55, x + width - (width - .24) * y / hereY - .02,
          y + .09, z + 1.08, .01)
      }
      geo.push().move(x, hereY, z + .82).rotX(Math.PI / 2)
      geo.set(CERAMIC, paint, PAINTED).lathe(0, 0, 0, [[0, -.4], [bearing + .1, -.4], [bearing + .2, -.36], [
        bearing + .2,
        .36
      ], [bearing + .1, .4], [
        0,
        .4
      ]], 24)
      geo.pop()
      geo.set(STEEL, [1.6, 1.2, .55], OIL).cyl([x, hereY + bearing + .19, z + .82], [x, hereY + bearing + .3, z + .82],
        .035, .03, 10)
      geo.set(STEEL, [.9, .9, .88], OIL)
      for (const side of [-1, 1]) nut(geo, x + side * (bearing + .1), hereY + bearing * .9, z + .6, .05, .07)
    }
    {
      const motorX = third[0] + 2.6
      const y = 1.5
      const motorZ = z + .8
      geo.set(CERAMIC, [.24, .36, .5], PAINTED).slab(motorX - 1, .34, motorZ - .5, motorX + 1, .7, motorZ + .42, .03)
      geo.push().move(motorX, y, motorZ).rotZ(-Math.PI / 2)
      geo.lathe(0, 0, 0, [[0, -1.12], [.3, -1.12], [.56, -1.02], [.66, -.92], [.66, .82], [.56, .95], [.24, 1.02], [0,
        1.02]], 34)
      for (let i = 0; i < 26; i++) {
        const angle = i / 26 * TAU
        if (SIN(angle) * 0 + COS(angle) < -9) continue
        geo.push().rotY(angle)
        geo.slab(.64, -.86, -.012, .73, .78, .012, 0)
        geo.pop()
      }
      geo.set(STEEL, BRIGHT, BARE).cyl([0, -1.5, 0], [0, -1.1, 0], .11, .11, 18)
      geo.pop()
      geo.set(CERAMIC, [.2, .3, .42], PAINTED).slab(motorX - .25, y + .6, motorZ - .28, motorX + .4, y + .95,
        motorZ + .22, .02)
      geo.set(CERAMIC, INK, PAINTED).slab(motorX - .3, y - .25, motorZ - .735, motorX + .3, y + .12, motorZ - .69, .006)
      const width = third[0]
      geo.set(CERAMIC, YEL, PAINTED)
      geo.push().move(width, third[1], z + 1.35).rotX(-Math.PI / 2)
      geo.lathe(0, 0, 0, [[0, -.02], [.62, -.02], [.62, .3], [.5, .34], [0, .34]], 28)
      geo.pop()
      const points = [[motorX - 1.4, y, motorZ], [motorX - 1.75, y, motorZ]]
      geo.push().move(motorX - 1.62, y, motorZ).rotZ(Math.PI / 2)
      geo.set(CERAMIC, YEL, PAINTED).lathe(0, 0, 0, [[0, -.16], [.36, -.16], [.4, -.1], [.4, .1], [.36, .16], [0, .16]],
        26)
      geo.pop()
      geo.set(STEEL, BRIGHT, BARE).cyl(points[0], [width, y, motorZ], .1, .1, 16)
      geo.set(CERAMIC, YEL, PAINTED).slab(width - .55, .34, z + 1.05, width + .55, third[1] + .2, z + 1.6, .05)
    }
    geo.set(CERAMIC, YEL, PAINTED)
    for (let i = 0; i < 8; i++) {
      const boltX = x - 5 + i * 12 / 7
      geo.cyl([boltX, 0, z - 1.05], [boltX, 1.08, z - 1.05], .024, .024, 8).cyl([boltX, 0, z - 1.05], [boltX, .015,
        z - 1.05], .08, .08, 10)
    }
    for (const y of [.55, 1.08]) {
      geo.cyl([x - 5, y, z - 1.05], [x + 7, y, z - 1.05], .022, .022, 8)
    }
    geo.slab(x - 5, 0, z - 1.062, x + 7, .12, z - 1.05, 0)
    // old grease
    geo.set(CERAMIC, [.03, .025, .02], { rust: 0, grow: 0, variant: 2 })
    for (let i = 0; i < 6; i++) {
      const u = x + dice.between(-3.5, 4)
      const v = z - dice.between(.1, .4)
      const radius0 = dice.between(.12, .4)
      geo.cyl([u, .09, v], [u, .0915, v], radius0, radius0 * .98, 18)
    }
  })
  geo.hit(x + 1, .55, z - 1.05, 12.1, 1.15, .08)
  geo.hit(x + 1.1, 1.5, z + .5, 12.4, 3, 1.9)
}

export function press(...args) {
  return made('iron', press_, args)
}

function press_(site, x, z, y, paint) { // y: how far down the ram has come
  const { geo } = site
  const dark = paint.map(v => v * .72)
  site.geo.loose(diceFor('forge', site.seed, 2), (_, dice) => {
    const rise = 1.05
    const tall = 8.5
    geo.set(CERAMIC, dark, PAINTED).slab(x - 3.15, 0, z - 2.35, x + 3.15, .3, z + 2.35, .04)
    geo.set(CERAMIC, paint, PAINTED).slab(x - 2.95, .3, z - 2.15, x + 2.95, rise, z + 2.15, .06)
    for (let i = 0; i < 9; i++) {
      const u = x - 2.6 + i * .65
      geo.slab(u - .05, .3, z - 2.28, u + .05, .8, z - 2.1, .012)
    }
    stripes(geo, x - 2.93, x + 2.93, .84, 1, z - 2.156)
    for (const width of [-2.4, 2.4]) {
      for (const depth of [-1.6, 1.6]) {
        geo.set(STEEL, BRIGHT, BARE).cyl([x + width, rise, z + depth], [x + width, tall + 2.5, z + depth], .27, .27, 26)
        geo.set(CERAMIC, dark, PAINTED).lathe(x + width, rise, z + depth, [[.46, 0], [.46, .1], [.36, .2], [.31, .22], [
          .3,
          .3
        ], [.27, .3]], 22)
        geo.set(STEEL, IRON, OIL)
        nut(geo, x + width, tall + 2.12, z + depth, .46, .34)
        nut(geo, x + width, tall - .32, z + depth, .46, .3)
        for (let i = 0; i < 4; i++) {
          geo.cyl([x + width, tall + 2.48 + i * .035, z + depth], [x + width, tall + 2.5 + i * .035, z + depth], .285,
            .285, 20)
        }
      }
    }
    geo.set(CERAMIC, paint, PAINTED).slab(x - 3, tall, z - 2.15, x + 3, tall + 2.1, z + 2.15, .16).slab(x - 3.1,
      tall + 1.85, z - 2.25, x + 3.1, tall + 2.1, z + 2.25, .04).slab(x - 3.1, tall, z - 2.25, x + 3.1, tall + .22,
        z + 2.25, .04)
    for (const side of [-1, 1]) {
      for (const u of [-2.9, -1.75, 1.75, 2.9]) {
        geo.slab(x + u - .06, tall + .2, z + side * 2.2 - .07, x + u + .06, tall + 1.87, z + side * 2.2 + .07, .01)
      }
    }
    geo.push().move(x, tall + 1.02, z - 2.17).rotY(Math.PI)
    {
      const str = dice.pick(['4000 TONNES', 'STAND CLEAR', 'PRESS 2'])
      geo.set(MATERIAL.SIGN, dark, PAINTED)
      text(geo, ' ', 0, 0, .012, .95, dark, { ink: 1, pad: 0, width: 3.3 })
      text(geo, str, 0, 0, .016, .5, dark, { ink: 2, pad: 0 })
    }
    geo.pop()
    // ram, gland and cylinder
    {
      const height = y + 1.25
      geo.set(STEEL, BRIGHT, BARE).cyl([x, height, z], [x, tall - .5, z], .62, .62, 34)
      geo.set(CERAMIC, dark, PAINTED).lathe(x, tall - .78, z, [[.63, 0], [1.02, 0], [1.06, .06], [1.06, .3], [1.2, .36],
        [1.2, .8]], 34).lathe(x, tall + 2.1, z, [[1.25, 0], [1.25, .3], [.95, .42], [.95, 2.1], [.8, 2.35], [0, 2.4]],
          34)
      geo.set(STEEL, IRON, OIL)
      for (let i = 0; i < 14; i++) {
        const angle = i / 14 * TAU
        nut(geo, x + COS(angle) * 1.1, tall + 2.4, z + SIN(angle) * 1.1, .065, .08)
        geo.cyl([x + COS(angle) * .92, tall - .84, z + SIN(angle) * .92], [x + COS(angle) * .92, tall - .77,
          z + SIN(angle) * .92], .055, .055, 6)
      }
      geo.set(CERAMIC, paint, PAINTED).slab(x - 2.95, y + .25, z - 1.95, x + 2.95, height, z + 1.95, .08)
      geo.set(CERAMIC, dark, PAINTED).slab(x - 2.2, y, z - 1.3, x + 2.2, y + .26, z + 1.3, .02).lathe(x, height - .02,
        z, [[1.1, 0], [1.08, .14], [.9, .2], [.63, .2]], 30)
      for (let i = 0; i < 7; i++) {
        const width = -2.1 + i * .7
        if (Math.abs(width) < 2.1) {
          for (const side of [-1, 1]) {
            geo.slab(x + width - .05, y + .3, z + side * 2 - .06, x + width + .05, height - .06, z + side * 2 + .06,
              .01)
          }
        }
      }
      for (const width of [-2.4, 2.4]) {
        for (const depth of [-1.6, 1.6]) {
          geo.set(CERAMIC, dark, PAINTED).lathe(x + width, y + .1, z + depth, [[.29, 0], [.42, 0], [.42, 1.32], [.29,
            1.32]], 22)
          geo.set(STEEL, [1.6, 1.2, .55], OIL).lathe(x + width, y + .06, z + depth, [[.275, 0], [.33, 0], [.33, .05], [
            .275,
            .05
          ]], 20)
        }
      }
      geo.set(STEEL, IRON, OIL).slab(x - 1.5, y - .34, z - 1, x + 1.5, y, z + 1, .02).slab(x - 1.1, y - .5, z - .7,
        x + 1.1, y - .33, z + .7, .08)
      for (const width of [-1.8, 1.8]) {
        for (const depth of [-.6, .6]) {
          geo.slab(x + width - .16, y - .1, z + depth - .1, x + width + .16, y, z + depth + .1, .01)
        }
      }
    }
    // the lower die, and in it the last thing it made
    geo.set(STEEL, IRON, OIL).slab(x - 1.6, rise, z - 1.1, x + 1.6, rise + .3, z + 1.1, .02)
    for (const side of [-1, 1]) {
      geo.slab(x + side * 1.35 - .2, rise + .3, z - .95, x + side * 1.35 + .2, rise + .5, z + .95, .03).slab(x - 1.2,
        rise + .3, z + side * .85 - .12, x + 1.2, rise + .5, z + side * .85 + .12, .03)
    }
    {
      const firstVertex = geo.vertexCount
      const surfaceAt = (u, v, lay) => {
        const across = u * 2 - 1
        const along = v * 2 - 1
        const swell = (1 - across ** 8) * (1 - along ** 8)
        return [x + across * 1.5,
          rise + .53 - .2 * swell * (1 - .5 * Math.exp(-((across * 2) ** 2 + (along * 1.4) ** 2) * 2)) + lay,
          z - along * 1.05]
      }
      geo.set(STEEL, [1.5, 1.5, 1.5], { rust: .3, grow: 0 }).sheet(22, 16, (u, v) => surfaceAt(u, v, .012)).sheet(22,
        16, (u, v) => surfaceAt(1 - u, v, 0))
      geo.weave(firstVertex, 2)
    }
    {
      const width = x + 3.35
      const frontZ = z - 1.2
      const green = [.3, .42, .36]
      geo.set(CERAMIC, green, PAINTED).slab(width, 0, frontZ - .7, width + 1.05, .95, frontZ + 1.5, .03)
      geo.push().move(width + .52, 1.32, frontZ + .6).rotX(Math.PI / 2)
      geo.lathe(0, 0, 0, [[0, -.62], [.26, -.6], [.33, -.5], [.33, .4], [.26, .5], [0, .52]], 26)
      geo.pop()
      for (let i = 0; i < 3; i++) {
        geo.push().move(width - .002, .6, frontZ - .4 + i * .3).rotY(-Math.PI / 2)
        gauge(site, 0, 0, 0)
        geo.pop()
      }
      gauge(site, width + .3, .65, frontZ - .72)
      geo.push().move(width + .3, .65, frontZ - .7).rotY(Math.PI)
      gauge(site, 0, 0, 0)
      gauge(site, -.3, 0, 0)
      geo.pop()
      // the pump that fed it
      for (const [high, index, col] of [[.3, .075, [.62, .2, .12]], [.62, .055, [.7, .55, .2]]]) {
        pipe(site, [[width + high, .95, frontZ - .35], [width + high, tall + 1, frontZ - .35], [width + high,
          tall + 3.2 + high, frontZ - .35], [x + .9, tall + 3.2 + high, z - .1 + high * .3]], index, col, CERAMIC)
      }
      geo.hit(width + .52, .85, frontZ + .4, 1.05, 1.7, 2.2)
    }
    {
      const left = x - 3.28
      const poleZ = z + .2
      geo.set(CERAMIC, YEL, PAINTED)
      for (const place of [-.23, .23])
        geo.cyl([left, 0, poleZ + place], [left, tall + 3.1, poleZ + place], .024, .024, 8)
      for (let index = .3; index < tall + 2.1; index += .3) {
        geo.cyl([left, index, poleZ - .23], [left, index, poleZ + .23], .014, .014, 6, false)
      }
      for (const high of [2.4, 4.6, 6.8, tall + .4]) {
        for (const place of [-.23, .23]) {
          if (high > tall) geo.cyl([left, high, poleZ + place], [x - 3, high, poleZ + place], .016, .016, 6)
        }
      }
      for (let i = 0; i < 5; i++) {
        const high = 2.6 + i * 1.35
        geo.tube(Array.from({ length: 9 }, (_, i) => {
          const u = i / 8 * Math.PI
          return [left - SIN(u) * .62, high, poleZ - COS(u) * .3]
        }), .014, 5)
      }
      for (let index = 1; index < 4; index++) {
        const u = index / 4 * Math.PI
        geo.cyl([left - SIN(u) * .62, 2.6, poleZ - COS(u) * .3], [left - SIN(u) * .62, 8, poleZ - COS(u) * .3], .012,
          .012, 5, false)
      }
      geo.set(CERAMIC, YEL, PAINTED)
      for (const [u0, v0, u1, v1] of [[-2.9, -2.1, 2.9, -2.1], [-2.9, 2.1, 2.9, 2.1], [2.9, -2.1, 2.9, 2.1]]) {
        for (const place of [.55, 1.05]) {
          geo.cyl([x + u0, tall + 2.1 + place, z + v0], [x + u1, tall + 2.1 + place, z + v1], .02, .02, 7)
        }
        for (let i = 0; i <= 4; i++) {
          geo.cyl([x + u0 + (u1 - u0) * i / 4, tall + 2.1, z + v0 + (v1 - v0) * i / 4], [x + u0 + (u1 - u0) * i / 4,
            tall + 3.15, z + v0 + (v1 - v0) * i / 4], .02, .02, 7)
        }
      }
    }
    // both hands, so neither can be under it
    {
      const left = x - 1.9
      const standZ = z - 2.95
      geo.set(CERAMIC, dark, PAINTED).cyl([left, 0, standZ], [left, .9, standZ], .06, .06, 12).lathe(left, 0, standZ, [[
        .2,
        0
      ], [.2, .015], [.07, .05]], 18)
      geo.push().move(left, .98, standZ).rotX(.5)
      geo.slab(-.22, -.1, -.13, .22, .1, .13, .02)
      for (const [u, col, amount] of [[-.13, [.1, .45, .18], .035], [.13, [.1, .45, .18], .035], [0, [.75, .08, .05],
        .055]])
      {
        geo.set(CERAMIC, col, { ...PAINTED, rust: .1 }).lathe(u, .1, 0, [[amount * .7, 0], [amount * .7, .025], [amount,
          .03], [amount * .9, .05], [0, .055]], 16)
      }
      geo.pop()
      geo.hit(left, .5, standZ, .4, 1.05, .3)
    }
  })
  geo.hit(x, .52, z, 6.3, 1.05, 4.7)
  for (const width of [-2.4, 2.4]) {
    for (const depth of [-1.6, 1.6]) geo.hit(x + width, 2.4, z + depth, .8, 2.8, .8)
  }
  geo.hit(x, y + .4, z, 5.9, 1.7, 3.9)
  site.surf([x + 2.1, 1.07, z - 1.2])
}

export function borer(...args) {
  return made('iron', borer_, args)
}

function borer_(site, x, z) { // it lies along x, its face to +x, its tail to -x
  const { geo } = site
  const deep = 2.12
  const y = 3.25
  site.geo.loose(diceFor('forge', site.seed, 3), (_, dice) => {
    const col = dice.pick([[.86, .5, .12], [.82, .56, .16], [.7, .26, .1]])
    const worn = { ...PAINTED, rust: .55 }
    geo.push().move(x, y, z)
    geo.push().rotZ(-Math.PI / 2)
    geo.set(CERAMIC, col, worn).lathe(0, 0, 0, [[deep - .1, -4.4], [deep, -4.34], [deep, 2.45], [deep - .06, 2.5]], 48)
    geo.set(CERAMIC, col.map(v => v * .72), worn)
    for (const u of [-4.34, -2.35, -.35, 1.6]) {
      geo.lathe(0, u, 0, [[deep, -.1], [deep + .09, -.09], [deep + .09, .09], [deep, .1]], 48)
    }
    // the face
    geo.set(CERAMIC, WORN, { ...PAINTED, rust: .6 }).lathe(0, 2.5, 0, [[deep - .3, 0], [deep + .18, 0], [deep + .2,
      .06], [deep + .2, .4], [deep + .12, .5], [deep * .72, .72], [deep * .4, .82], [deep * .3, 1.02], [0, 1.08]], 44)
    for (let index = 0; index < 6; index++) {
      geo.push().rotY(index / 6 * TAU)
      geo.set(CERAMIC, INK, PAINTED).quad([.75, .815, .16], [1.95, .56, .3], [1.95, .56, -.3],
        [.75, .815, -.16].map(v => v), null)
      geo.pop()
    }
    geo.pop()
    // rolling cutters
    for (let i = 0; i < 34; i++) {
      const angle = i * 2.39996
      const radius = .5 + Math.sqrt((i + .5) / 34) * (deep - .42)
      const width = radius < .7 ? 3.54 : radius < 1.53 ? 3.32 - (radius - .85) * .15 : 3.22 - (radius - 1.53) * .31
      const farY = COS(angle) * radius
      const farZ = SIN(angle) * radius
      geo.push().move(width + .1, farY, farZ).rotX(angle)
      geo.set(CERAMIC, col.map(v => v * .5), worn).slab(-.1, -.15, -.1, .06, .15, .1, .012)
      geo.set(CERAMIC, [.72, .71, .68], { ...PAINTED, rust: .2 }).cyl([.13, 0, -.035], [.13, 0, .035], .15, .15, 18)
      geo.pop()
    }
    geo.set(STEEL, IRON, OIL)
    for (const u of [-4.34, -2.35, -.35, 1.6]) {
      for (let i = 0; i < 24; i++) {
        const angle = (i + .5) / 24 * TAU
        geo.cyl([u, COS(angle) * (deep + .085), SIN(angle) * (deep + .085)], [u, COS(angle) * (deep + .125),
          SIN(angle) * (deep + .125)], .042, .038, 6)
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = i / 5 * 1.7 - .85
      geo.set(CERAMIC, i & 1 ? [.2, .3, .42] : [.5, .5, .47], worn).tube([[-4.9, COS(x) * (deep - .5),
        SIN(x) * (deep - .5)], [-4.55, COS(x) * (deep + .05), SIN(x) * (deep + .05)], [-4.2, COS(x) * (deep + .17),
        SIN(x) * (deep + .17)], [1.9, COS(x) * (deep + .17), SIN(x) * (deep + .17)], [2.35, COS(x) * (deep + .16),
        SIN(x) * (deep + .16)], [2.6, COS(x) * (deep + .28), SIN(x) * (deep + .28)]], i & 1 ? .05 : .07, 9)
    }
    // the open tail: eight motors round a hole a man could crawl through
    {
      geo.push().move(-4.36, 0, 0).rotY(-Math.PI / 2)
      geo.set(CERAMIC, [.42, .44, .43], worn)
      geo.push().rotX(Math.PI / 2)
      geo.lathe(0, 0, 0, [[deep - .1, -.02], [deep - .16, .05], [1.86, .05], [1.84, -.3], [.8, -.3], [.78, .12], [.62,
        .2], [.3, .2], [.28, .05], [0, .05]], 40)
      geo.pop()
      for (let i = 0; i < 8; i++) {
        const angle = (i + .5) / 8 * TAU
        const farX = SIN(angle) * 1.32
        const farY = COS(angle) * 1.32
        const motorX = [.24, .36, .5]
        geo.push().move(farX, farY, -.32).rotX(Math.PI / 2)
        geo.set(CERAMIC, dice.chance(.12) ? [.5, .2, .1] : motorX, worn).lathe(0, 0, 0, [[.42, 0], [.42, .06], [.32,
          .08], [.32, .72], [.27, .82], [.1, .86], [0, .86]], 20)
        for (let index = 0; index < 10; index++) {
          geo.push().rotY(index / 10 * TAU)
          geo.slab(.31, .12, -.01, .365, .7, .01, 0)
          geo.pop()
        }
        geo.pop()
        geo.set(RUBBER, [.7, .7, .7], OIL).tube(
          curve([[farX * 1.02, farY * 1.02 + .3, .3], [farX * 1.1, farY + .42, .55], [farX * .7, farY * .6 - .2, .75], [
            .1 + i * .05 - .2,
            -1.2,
            .62
          ], [-.6 + i * .09, -y + .4, .75], [-.6 + i * .09, -y + .04, 1.2 + i * .06]], 16),
          .035,
          6
        )
      }
      // the box they are plugged into
      geo.set(CERAMIC, [.42, .44, .43], worn).slab(-.8, -y, 1.12, .3, -y + .34, 1.62, .025)
      geo.set(CERAMIC, YEL, PAINTED).slab(-.72, -y + .34, 1.2, .22, -y + .355, 1.54, .004)
      geo.set(CERAMIC, YEL, PAINTED).tube([[-.45, -.55, .2], [-.45, -.55, .32], [.45, -.55, .32], [.45, -.55, .2]], .02,
        7)
      geo.pop()
    }
    // saddles
    for (const u of [-3.35, .62]) {
      const count = 12
      const top = i => {
        const angle = (i / count - .5) * 2.2
        return [SIN(angle) * (deep + .1), -COS(angle) * (deep + .1)]
      }
      for (const side of [-1, 1]) {
        const width = u + side * .32
        geo.set(CERAMIC, [.36, .38, .38], worn)
        for (let i = 0; i < count; i++) {
          const here = top(i)
          const next = top(i + 1)
          const z0 = (i / count * 2 - 1) * 1.75
          const z1 = ((i + 1) / count * 2 - 1) * 1.75
          const at = [[width, -y + .1, z0], [width, -y + .1, z1], [width, next[1], next[0]], [width, here[1], here[0]]]
          geo.quad(...(side > 0 ? at.reverse() : at), [side, 0, 0])
        }
        for (const depth of [-1.5, -.75, 0, .75, 1.5]) {
          geo.slab(width + (side > 0 ? 0 : -.16), -y + .1, depth - .03, width + (side > 0 ? .16 : 0),
            -Math.sqrt(Math.max(0, (deep + .12) ** 2 - (depth * 1.12) ** 2)) - .06, depth + .03, .004)
        }
      }
      for (let i = 0; i < count; i++) {
        const here = top(i)
        const next = top(i + 1)
        geo.set(RUBBER, [.5, .5, .5], OIL).quad([u - .42, here[1] + .02, here[0]], [u + .42, here[1] + .02, here[0]],
          [u + .42, next[1] + .02, next[0]].map(v => v), [u - .42, next[1] + .02, next[0]], null).quad([u + .42,
            here[1] - .05, here[0]], [u - .42, here[1] - .05, here[0]], [u - .42, next[1] - .05, next[0]], [u + .42,
            next[1] - .05, next[0]], null)
      }
      for (const side of [-1, 1]) {
        const last = side > 0 ? top(count) : top(0)
        geo.set(CERAMIC, [.36, .38, .38], worn)
        const at = [[u + .32, -y + .1, side * 1.75], [u - .32, -y + .1, side * 1.75], [u - .32, last[1], last[0]], [
          u + .32,
          last[1],
          last[0]
        ]]
        geo.quad(...(side > 0 ? at.reverse() : at), null)
      }
      geo.set(CERAMIC, [.36, .38, .38], worn).slab(u - .62, -y, -1.95, u + .62, -y + .1, 1.95, .012)
      geo.set(STEEL, IRON, OIL)
      for (const width of [-.5, .5]) {
        for (const index of [-1.8, -.6, .6, 1.8]) nut(geo, u + width, -y + .1, index, .055, .06)
      }
      geo.hit(u, 1.2 - y, 0, 1.2, 2.4, 3.6)
    }
    geo.push().move(-1.35, .3, -deep * .99 - .02).rotY(Math.PI)
    text(geo, 'N' + dice.whole(2, 9), 0, 0, .06, .7, col, { ink: 0, pad: 0 })
    geo.pop()
    geo.pop()
    // worn cutters, taken out and left
    geo.set(STEEL, IRON, { rust: .6, grow: .1 })
    for (let i = 0; i < 3; i++) {
      const chipX = x + 4.6 + dice.between(-.3, .6)
      const chipZ = z - 1 + i * .8 + dice.between(-.2, .2)
      geo.push().move(chipX, 0, chipZ).rotY(dice.between(0, 6))
      geo.cyl([0, 0, 0], [0, .07, 0], .15, .15, 18).cyl([0, .07, 0], [0, .09, 0], .07, .06, 12)
      geo.pop()
    }
  })
  geo.hit(x - .7, y, z, 7.8, 3.5, 3.6)
  geo.hit(x + 3.1, y, z, .9, 3, 3)
  geo.hit(x + 2.2, y - 1.4, z, 1, 2, 2.4)
}
