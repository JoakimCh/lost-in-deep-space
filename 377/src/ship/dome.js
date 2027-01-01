// The planetarium: a white dome hung in a two-deck hall, rings of seats that lean back, and the star machine in the
// middle. The sky itself is drawn in dome() in
// render/lib.js and run by src/game/sky.js. Same kit as town.js.
import { MATERIAL, curve } from './geo.js'
import { recliner } from './seats.js'
import { starchart } from './starchart.js'
import { diceFor } from '../lib/chance.js'

const { PANEL, STEEL, CERAMIC, GLOW, PAPER } = MATERIAL
const NEAT = { rust: .1, grow: .15 }
const WORN = { rust: .35, grow: .22 }
const WHITE = [.93, .92, .88]
const SHIP = { rust: .3, grow: .3, variant: 4 }
const RIM = 2.55

export const DOME = {
  planetarium(kit) {
    const { site, geo, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, room } = kit
    const dice = diceFor('dome', room.seed)
    const farX = roomWidth / 2
    const farZ = roomDepth / 2
    const radius = Math.min(farX, farZ, 7.9) - wallThick - .7
    const across = roomHeight - .62 - RIM
    const on = site.lampState(.85)
    const ring = (radius, y, thick, count = 72) =>
      geo.tube(
        Array.from({ length: count + 1 },
          (_, i) => [Math.cos(i / count * 6.2832) * radius, y, Math.sin(i / count * 6.2832) * radius]),
        thick,
        8
      )
    geo.push().move(farX, 0, farZ)
    geo.solid = false
    const at = (u, v, off) => {
      const angle = u * 6.2832
      const rise = v * Math.PI / 2
      const x = Math.cos(rise) * Math.cos(angle)
      const sine = Math.sin(rise)
      const z = Math.cos(rise) * Math.sin(angle)
      return [x * (radius + off), RIM + sine * (across + off), z * (radius + off)]
    }
    // the sky, and the outside of it
    geo.set(CERAMIC, [.9, .9, .88], { rust: 0, grow: 0, variant: 7 }).sheet(64, 18, (u, v) => at(u, v * .999, 0), 1)
    geo.set(PANEL, [1.2, 1.18, 1.1], WORN).sheet(48, 12, (u, v) => at(1 - u, v * .999, .1), 8)
    geo.set(CERAMIC, WHITE, SHIP)
    ring(radius + .06, RIM - .02, .11)
    geo.set(STEEL, [1.3, 1.3, 1.3], NEAT)
    ring(radius - .03, RIM - .13, .018)
    for (let i = 0; i < 24; i++) {
      geo.tube([0, .1, .2, .3, .4, .5, .6, .7, .8, .9].map(v => at(i / 24, .03 + v, .13)), .022, 5)
    }
    geo.solid = true
    for (let i = 0; i < 8; i++) {
      const angle = (i + .5) / 8 * 6.2832
      const x = Math.cos(angle) * (radius + .06)
      const z = Math.sin(angle) * (radius + .06)
      geo.set(CERAMIC, WHITE, SHIP).cyl([x, 0, z], [x, RIM - .05, z], .075, .06, 16).cyl([x, 0, z], [x, .05, z], .15,
        .13, 18)
      geo.hit(x, 1.2, z, .18, 2.4, .18)
    }
    // seats, all leaning back towards the far side of the sky
    const red = dice.pick([[.12, .2, .42], [.12, .2, .42], [.46, .1, .07], [.1, .3, .2]])
    let nth = 0
    // with room to walk between the rings
    for (let rad = 2.35; rad < radius - 1; rad += 1.65) {
      const count = Math.floor(rad * 6.2832 / .78)
      for (let i = 0; i < count; i++) {
        // the sitter looks along -z, at the middle
        const angle = (i + .5) / count * 6.2832
        const near = Math.min(Math.abs(Math.sin(angle)), Math.abs(Math.cos(angle))) * rad
        if (near < .62 || dice.chance(.06)) continue
        const back = dice.chance(.12) ? .15 : .62
        geo.push().move(Math.cos(angle) * rad, 0, Math.sin(angle) * rad).rotY(-angle - Math.PI / 2)
        geo.solid = false
        recliner(geo, dice, red, back)
        geo.solid = true
        geo.hit(0, .28, 0, .56, .56, .6)
        geo.hit(0, .7, .34, .5, .4, .3)
        if (nth++ % 2 === 0) site.use('seat', [0, .6, 0], { what: 'domeseat', facing: [0, 0, -1] })
        geo.pop()
      }
    }
    // the machine: two balls full of holes on one tilted axle, and a small desk to run it from
    geo.set(CERAMIC, WHITE, SHIP).lathe(0, 0, 0, [[.72, 0], [.72, .12], [.62, .17], [.55, .55], [.5, .6], [0, .6]], 40)
    geo.hit(0, .35, 0, 1.3, .7, 1.3)
    geo.hit(0, 1.2, 0, .8, 1.3, .8)
    geo.solid = false
    geo.set(STEEL, [1.35, 1.35, 1.35], NEAT)
    ring(.56, .585, .012, 40)
    const spin = dice.between(0, 6.28)
    geo.push().rotY(spin)
    for (const side of [-1, 1]) {
      geo.set(STEEL, [.5, .5, .52], NEAT).tube(
        curve([[side * .34, .58, 0], [side * .5, .95, 0], [side * .36, 1.3, 0]], 10),
        .045,
        10
      ).cyl([side * .4, 1.3, 0], [side * .2, 1.3, 0], .05, .05, 14)
    }
    geo.move(0, 1.3, 0).rotX(.72)
    geo.set(STEEL, [.55, .55, .58], NEAT).cyl([0, 0, -.16], [0, 0, .16], .2, .2, 28)
    for (let i = 0; i < 8; i++) {
      const angle = i * .7854
      geo.cyl([Math.cos(angle) * .15, Math.sin(angle) * .15, -.52], [Math.cos(angle) * .15, Math.sin(angle) * .15, .52],
        .009, .009, 6)
    }
    geo.set(STEEL, [1.4, 1.35, 1.2], NEAT)
    for (const side of [-1, 1]) {
      for (const place of [.26, .38, .5]) geo.cyl([0, 0, side * place], [0, 0, side * (place + .015)], .18, .18, 26)
    }
    for (const side of [-1, 1]) {
      geo.set(CERAMIC, [.05, .052, .06], { rust: 0, grow: .1, variant: 2 }).blob(0, 0, side * .74, .27, .27, .27, 30, 0)
      geo.set(STEEL, [1.6, 1.5, 1.2], { rust: 0 })
      for (let i = 0; i < 34; i++) {
        const y = 1 - (i + .5) / 17
        const ring = Math.sqrt(1 - y * y)
        const angle = i * 2.4
        const normal = [Math.cos(angle) * ring, Math.sin(angle) * ring, y]
        if (normal[2] * side < -.75) continue
        const pointAt = measure => [normal[0] * measure, normal[1] * measure, side * .74 + normal[2] * measure]
        geo.cyl(pointAt(.262), pointAt(.285), .026, .022, 10)
        geo.set(GLOW, [.03, .035, .05], { rust: 0, grow: 0 }).cyl(pointAt(.284), pointAt(.287), .014, .014, 8)
        geo.set(STEEL, [1.6, 1.5, 1.2], { rust: 0 })
      }
    }
    geo.pop()
    geo.push().rotY(Math.PI / 2 * dice.whole(0, 3))
    geo.set(CERAMIC, WHITE, SHIP).slab(-.3, 0, .72, .3, .82, 1.02, .03)
    geo.push().move(0, .84, .87).rotX(.35)
    geo.slab(-.34, -.03, -.19, .34, .02, .2, .015)
    geo.set(CERAMIC, [.1, .1, .11], { rust: 0, grow: .1, variant: 2 }).slab(-.3, .02, -.15, .3, .026, .16, .004)
    geo.set(STEEL, [1.5, 1.5, 1.4], NEAT).cyl([-.18, .026, .02], [-.18, .05, .02], .04, .035, 20).cyl([-.06, .026, .02],
      [
        -.06,
        .05,
        .02
      ], .04, .035, 20)
    geo.set(GLOW, on ? [.95, .5, .12] : [.12, .09, .05], { rust: 0, grow: 0, variant: 1 })
    for (let i = 0; i < 3; i++) {
      geo.slab(.06 + i * .075, .026, -.02, .115 + i * .075, .038, .06, .003)
    }
    geo.set(PAPER, [1, .95, .8], { rust: 0, grow: .2, variant: 99 }).slab(-.27, .026, .09, .02, .0275, .15, 0)
    geo.pop()
    geo.solid = true
    geo.hit(0, .45, .87, .66, .9, .36)
    site.use('dome', [0, .95, .95], { on: on ? 1 : 0, middle: geo.point([0, 0, 0]).map((v, i) => i === 1 ? RIM : 0),
      radius, height: across })
    geo.pop()
    site.surf([.35, .61, .35])
    site.dome = { center: geo.point([0, RIM, 0]), radius, height: across }
    geo.pop()
    let i = 0
    kit.each(() => {
      const count = i++
      if (count > 3 || count & 1) return
      geo.push().move(0, 1.7, .02)
      starchart(geo, room.seed, count ? 1 : 0)
      geo.pop()
      site.use('look', [0, 1.5, .1], { what: count ? 'waychart' : 'skychart', label: 'Star chart' })
    })
    for (const [x, z] of [[0, 0], [1, 1], [-1, -1], [-1, 1], [1, -1]]) {
      site.lamp([farX + x * radius * .5, x ? 2.9 : 5, farZ + z * radius * .5], x ? [.75, .55, .34] : [2.3, 1.7, 1.08],
        on, x ? 7 : 14)
    }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      site.lamp([farX + x * (farX - 1.1), 2.2, farZ + z * (farZ - 1.1)], [.55, .42, .28], on, 7)
    }
  }
}
