// What the ship came with, before anybody moved in: moulded, white, quiet, with the light built into it. Scattered
// among the wood and the wallpaper.
// Wall pieces: origin at the wall, z out into the room. holo stands free.
import { MATERIAL } from './geo.js'
import { PROPS } from './props.js'
import { bedding } from './bedding.js'
import { MIDDLE } from './middle.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'
import * as V from '../lib/vectors.js'

const { STEEL, RUBBER, FABRIC, LAMP, GLOW, CERAMIC, SCREEN } = MATERIAL
const WORN = { rust: .4, grow: .22 }
const SHELL = [.93, .93, .9]
const PAINTED = { rust: .4, grow: .22, variant: 4 }
const DARK = [.28, .29, .31]
const CUSH = [[.85, .36, .12], [.16, .42, .46], [.72, .6, .2], [.55, .16, .14], [.35, .42, .5]]
const LIT = variant => ({ rust: 0, grow: 0, variant })

// a rounded rectangle, `perCorner` points to a corner, counter-clockwise from the lower right
const round = (total, halfHigh, radius, perCorner = 5) => {
  const place = []
  for (const [sx, sy, amount] of [[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]]) {
    for (let i = 0; i <= perCorner; i++) {
      const angle = amount + i / perCorner * Math.PI / 2
      place.push([sx * (total - radius) + Math.cos(angle) * radius,
        sy * (halfHigh - radius) + Math.sin(angle) * radius])
    }
  }
  return place
}

// a hollow with soft corners: a lip on the outside, sides going back, a back wall
function niche(geo, x, y, total, halfHigh, radius, z0, z1, lip, back) {
  const outline = round(total, halfHigh, radius)
  const halfDeep = round(total + lip, halfHigh + lip, radius + lip)
  const count = outline.length
  const at = (pos, z) => [x + pos[0], y + pos[1], z]
  geo.set(CERAMIC, SHELL, PAINTED)
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count
    geo.quad(at(outline[i], z1), at(halfDeep[i], z1), at(halfDeep[j], z1), at(outline[j], z1), [0, 0, 1])
    geo.quad(at(halfDeep[i], 0), at(halfDeep[j], 0), at(halfDeep[j], z1), at(halfDeep[i], z1))
    geo.quad(at(outline[i], z1), at(outline[j], z1), at(outline[j], z0), at(outline[i], z0))
  }
  geo.set(...back)
  for (let i = 1; i < count - 1; i++) {
    geo.quad(at(outline[0], z0), at(outline[i], z0), at(outline[i + 1], z0), at(outline[i + 1], z0), [0, 0, 1])
  }
}

const seat = (site, x, z, yaw, tint) => { // an egg on a foot
  const { geo } = site
  geo.push().move(x, 0, z).rotY(yaw)
  geo.set(STEEL, [1.5, 1.5, 1.5], WORN).lathe(0, 0, 0, [[.27, 0], [.26, .02], [.05, .045], [.035, .3], [0, .3]], 22)
  const count = geo.low ? 24 : 60
  const layers = 9
  const pointAt = (i, shade, round) => {
    const angle = Math.PI / 2 + (i / count - .5) * TAU
    const front = Math.max(0, Math.sin(angle))
    const v = shade / layers
    const top = 1.2 - .76 * front ** .7
    const y = .3 + (top - .3) * v ** 1.25
    const radius = (round -
      (round < .42
        ? .036 * (1 - Math.abs(Math.sin(i / count * 12 * Math.PI)) ** .8) * Math.min(1, v * 3) *
          Math.min(1, (1 - v) * 5)
        : 0)) * Math.sqrt(1 - (1 - Math.min(1, v * 1.5)) ** 2) * (1 - .24 * Math.max(0, v - .55) * (1 - front))
    return [Math.cos(angle) * radius, y, Math.sin(angle) * radius * .95]
  }
  for (const [radius, inside] of [[.44, 0], [.405, 1]]) {
    geo.set(inside ? FABRIC : CERAMIC, inside ? tint : SHELL, inside ? { ...WORN } : PAINTED)
    const base = geo.vertexCount
    const facing = inside ? -1 : 1
    for (let ring = 0; ring <= layers; ring++) {
      for (let i = 0; i <= count; i++) {
        const pos = pointAt(i, ring, radius)
        const u = V.sub(pointAt(i + .5, ring, radius), pointAt(i - .5, ring, radius))
        const normal = V.sub(pointAt(i, Math.min(layers, ring + .5), radius),
          pointAt(i, Math.max(.05, ring - .5), radius))
        geo.vertex(pos, V.unit(V.mul(V.cross(normal, u), facing)), i / count * (inside ? 7 : 1),
          ring / layers * (inside ? 3 : 1))
      }
    }
    for (let index = 0; index < layers; index++) {
      for (let i = 0; i < count; i++) {
        const corner = base + index * (count + 1) + i
        const corner2 = corner + 1
        const innerThird = corner2 + count + 1
        const third = corner + count + 1
        inside
          ? (geo.tri(corner, corner2, innerThird), geo.tri(corner, innerThird, third))
          : (geo.tri(corner2, corner, third), geo.tri(corner2, third, innerThird))
      }
    }
    if (inside) {
      geo.paint(base, (u, v) => {
        const sine = Math.abs(Math.sin(u / 7 * 12 * Math.PI))
        const shade = 1 - .5 * (1 - sine) ** 2 * Math.min(1, (3 - v) * 2)
        return tint.map(z => z * shade)
      })
    }
  }
  geo.set(CERAMIC, SHELL, PAINTED)
  for (let i = 0; i < count; i++) {
    geo.quad(pointAt(i, layers, .405), pointAt(i + 1, layers, .405), pointAt(i + 1, layers, .44),
      pointAt(i, layers, .44))
  }
  geo.set(FABRIC, tint.map(v => v * .5), WORN).tube(
    Array.from({ length: count + 1 }, (_, i) => pointAt(i, layers - .3, .405)),
    .009,
    6
  )
  {
    const firstVertex = geo.vertexCount
    geo.set(FABRIC, tint, WORN).sheet(geo.low ? 20 : 32, 9, (u, v) => {
      const angle = u * TAU
      const stone = Math.min(1, v / .72)
      const to = Math.max(0, (v - .72) / .28) * 1.5708
      const radius = .3 * stone + .035 * Math.sin(to)
      const shade = 1 - .1 * Math.max(0, -Math.sin(angle))
      return [Math.cos(angle) * radius * shade, .535 - .035 * (1 - Math.cos(to)) - (to >= 1.57 ? .05 : 0) -
        .022 * Math.exp(-(((stone * Math.cos(angle)) + .1) ** 2 + (stone * Math.sin(angle) - .2) ** 2) * 4) -
        .02 * Math.exp(-stone * stone * 90), .03 + Math.sin(angle) * radius * shade]
    }).laid(firstVertex, 3)
    geo.set(FABRIC, tint.map(v => v * .5), WORN).tube(Array.from({ length: 25 }, (_, i) => {
      const angle = i / 24 * TAU
      const shade = 1 - .1 * Math.max(0, -Math.sin(angle))
      return [Math.cos(angle) * .336 * shade, .5, .03 + Math.sin(angle) * .336 * shade]
    }), .007, 5)
  }
  geo.solid = true
  geo.hit(0, .35, 0, .7, .7, .7)
  geo.solid = false
  geo.pop()
}

// its own dice: with the power on there is more to draw
const own = draw => (site, ...corner) => {
  const solid = site.geo.solid
  site.geo.own(diceFor('modern piece', site.seed, site.nth = (site.nth || 0) + 1), site)
  site.geo.solid = solid
  draw(site, ...corner)
  site.geo.back()
}

export const alone = kinds => {
  for (const key in kinds) kinds[key] = own(kinds[key])
  return kinds
}

Object.assign(PROPS, alone({
  sleeper(site) { // a bed that grew out of the wall, with the light on for you
    const { geo, dice } = site
    const on = site.lampState(.7) > 0
    const colour = dice.pick(CUSH)
    geo.solid = false
    geo.set(CERAMIC, SHELL, PAINTED).slab(-1.3, 0, 0, 1.3, .36, .98, .05)
    geo.solid = true
    geo.hit(0, .28, .5, 2.6, .56, 1)
    geo.hit(0, 1.2, .1, 2.6, 2, .2)
    geo.solid = false
    niche(geo, 0, 1.0, 1.14, .62, .3, .05, .3, .15,
      on ? [GLOW, [.5, .36, .2], LIT(1)] : [CERAMIC, [.6, .6, .6], PAINTED])
    bedding(geo, dice, -1.14, 1.14, .355, .165, .09, .935, { state: dice.weighted({ made: 3, slept: 3, bare: 1 }),
      drop: .08, colour })
    geo.set(on ? LAMP : RUBBER, on ? [1, .72, .4] : DARK, LIT(on ? 1 : 0)).slab(-1.05, 1.585, .1, 1.05, 1.6, .24, 0)
    geo.set(CERAMIC, [.95, .5, .06], PAINTED).slab(-1.302, .2, .5, -1.2, .215, .982, 0)
    geo.set(RUBBER, [.2, .2, .22], WORN).slab(1.17, .95, .3, 1.25, 1.2, .306, .002)
    geo.set(on ? LAMP : RUBBER, on ? [.4, .9, 1] : DARK, LIT(on ? 1 : 0)).slab(1.185, 1.1, .3, 1.235, 1.15, .309, 0)
    geo.set(CERAMIC, SHELL, PAINTED).slab(-1.0, .8, .06, -.45, .82, .26, .006)
    geo.solid = true
    if (on) site.lamp([0, 1.3, .5], [1.2, .78, .4], 1, 5.5)
    site.surf([-.75, .825, .16])
    if (dice.random() < .85) site.use('bed', [0, .6, .7], { mod: 'sleeper' })
  },
  eggs(site) { // two seats and a table that glows
    const { geo, dice } = site
    const parts = dice.pick(CUSH)
    const on = site.lampState(.7) > 0
    geo.solid = false
    seat(site, -.82, .62, .42 + dice.between(-.15, .15), parts)
    seat(site, .82, .62, -.42 + dice.between(-.15, .15), dice.chance(.6) ? parts : dice.pick(CUSH))
    geo.set(CERAMIC, SHELL, PAINTED).lathe(0, 0, .62, [[.2, 0], [.19, .02], [.07, .1], [.06, .3], [.25, .44], [.27,
      .46], [.27, .475], [0, .475]], 26)
    geo.set(on ? LAMP : CERAMIC, on ? [.55, .8, .9] : [.5, .52, .54], on ? LIT(1) : PAINTED).cyl([0, .44, .62], [0,
      .455, .62], .272, .272, 26, false)
    geo.solid = true
    geo.hit(0, .24, .62, .5, .48, .5)
    if (on) site.lamp([0, .8, .7], [.32, .5, .6], 1, 4.5)
    site.use('bed', [-.82, .6, .8], { mod: 'eggs' })
    if (dice.chance(.6)) site.surf([.05, .48, .6])
  },
  printer(site) { // it makes food. It has opinions about which
    const { geo, dice } = site
    const on = site.lampState(.8) > 0
    geo.set(CERAMIC, SHELL, PAINTED).slab(-.62, .0, .02, .62, .84, .56, .04).slab(-.62, 1.4, .02, .62, 1.95, .5, .06)
    geo.hit(0, .98, .26, 1.24, 1.95, .52)
    geo.solid = false
    geo.slab(-.62, .84, .02, -.5, 1.42, .5, .03).slab(.5, .84, .02, .62, 1.42, .5, .03)
    geo.set(CERAMIC, on ? [.95, .95, .93] : [.5, .5, .5], PAINTED).slab(-.5, .84, .02, .5, 1.4, .05, 0)
    geo.set(STEEL, [1.6, 1.6, 1.6], WORN).slab(-.5, .835, .05, .5, .85, .54, .003)
    geo.set(STEEL, [1.4, 1.4, 1.4], WORN).cyl([0, 1.4, .27], [0, 1.27, .27], .05, .03, 14).cyl([0, 1.27, .27], [0, 1.22,
      .27], .014, .008, 10)
    for (const index of [-.14, .14]) geo.cyl([index, 1.4, .27], [index, 1.33, .27], .022, .016, 10)
    geo.set(on ? LAMP : RUBBER, on ? [.8, .92, 1] : DARK, LIT(on ? 1 : 0)).slab(-.46, 1.385, .4, .46, 1.398, .43, 0)
    geo.set(CERAMIC, [.95, .92, .84], PAINTED).lathe(0, .85, .27, [[0, .004], [.07, 0], [.11, .03], [.105, .032], [.07,
      .009], [0, .008]], 20)
    if (on) {
      for (let i = 0; i < 3; i++) {
        geo.set(CERAMIC, [[.85, .35, .12], [.45, .6, .2], [.9, .75, .35]][i], PAINTED).slab(-.05 + i * .035, .858, .24,
          -.02 + i * .035, .885 + (i & 1) * .01, .3, .004)
      }
    }
    geo.set(RUBBER, [.2, .2, .22], WORN).slab(-.5, 1.5, .49, .1, 1.86, .506, .01)
    geo.set(SCREEN, [1, 1, 1], { variant: on ? 20 + 32 * (dice.random() < .4) : 0, grow: .02 })
    {
      const vertexCount = geo.vertexCount
      ;[[-.47, 1.53], [.07, 1.53], [.07, 1.83], [-.47, 1.83]].forEach(([x, y], i) =>
        geo.vertex([x, y, .5075], [0, 0, 1], i === 1 || i === 2 ? 1 : 0, i < 2 ? 1 : 0)
      )
      geo.tri(vertexCount, vertexCount + 1, vertexCount + 2)
      geo.tri(vertexCount, vertexCount + 2, vertexCount + 3)
      geo.pane(1)
    }
    for (let i = 0; i < 4; i++) {
      geo.set(CERAMIC, CUSH[i], PAINTED).cyl([.2 + (i % 2) * .16, 1.75 - (i >> 1) * .14, .5], [.2 + (i % 2) * .16,
        1.75 - (i >> 1) * .14, .515], .045, .042, 16)
    }
    text(geo, 'FOOD', -.5, .7, .5615, .07, SHELL, { ink: 1, pad: 0 })
    geo.set(CERAMIC, [.95, .5, .06], PAINTED).slab(-.622, .6, .4, .622, .612, .5625, 0)
    geo.solid = true
    if (on) site.lamp([0, 1.2, .7], [.5, .58, .62], 1, 4)
    site.use('printer', [0, 1.15, .4], { off: on ? 0 : 1, facing: [0, 0, -1] })
  },
  scanner(site) { // lie down, and it tells you what it sees
    const { geo, dice } = site
    const on = site.lampState(.75) > 0
    geo.push().move(0, 0, 1)
    geo.set(CERAMIC, SHELL, PAINTED).slab(-.3, 0, -.7, .3, .5, .6, .08).slab(-.4, .5, -1, .4, .6, 1, .05)
    geo.set(FABRIC, [.2, .36, .4], WORN).slab(-.34, .6, -.95, .34, .67, .95, .035)
    geo.set(FABRIC, [.9, .9, .87], WORN).slab(-.26, .66, -.92, .26, .75, -.62, .04)
    geo.hit(0, .36, 0, .85, .75, 2)
    geo.solid = false
    const count = geo.low ? 26 : 38
    const pointAt = (i, radius, z) => {
      const angle = i / count * TAU
      return [Math.cos(angle) * radius, .74 + Math.sin(angle) * radius, z]
    }
    geo.set(CERAMIC, SHELL, PAINTED)
    for (let i = 0; i < count; i++) {
      const to = i + 1
      geo.quad(pointAt(i, .52, .16), pointAt(i, .68, .16), pointAt(to, .68, .16), pointAt(to, .52, .16), [0, 0, 1])
      geo.quad(pointAt(to, .52, -.16), pointAt(to, .68, -.16), pointAt(i, .68, -.16), pointAt(i, .52, -.16), [0, 0, -1])
      geo.quad(pointAt(i, .68, -.16), pointAt(to, .68, -.16), pointAt(to, .68, .16), pointAt(i, .68, .16))
      geo.quad(pointAt(to, .52, -.16), pointAt(i, .52, -.16), pointAt(i, .52, .16), pointAt(to, .52, .16))
    }
    geo.set(on ? LAMP : RUBBER, on ? [.3, .85, 1] : DARK, LIT(on ? 1 : 0))
    const firstIndex = geo.indexCount
    const firstVertex = geo.vertexCount
    for (let i = 0; i < count; i++) {
      for (const z of [-.05, .05]) {
        geo.quad(pointAt(i + 1, .517, z - .012), pointAt(i, .517, z - .012), pointAt(i, .517, z + .012),
          pointAt(i + 1, .517, z + .012))
      }
    }
    if (on) geo.lit(LAMP, firstIndex, firstVertex)
    for (const side of [-1, 1]) geo.hit(side * .59, .75, 0, .16, 1.5, .34)
    geo.pop()
    geo.solid = true
    if (on) site.lamp([0, 1.1, 1.3], [.22, .6, .72], 1, 5)
    site.use('scanner', [0, .8, 1.3], { off: on ? 0 : 1 })
    dice.random()
  },
  holo(site) { // the ship, or the sky, made of light above a table
    const { geo, dice } = site
    const on = site.lampState(.75) > 0
    const kind = dice.whole(0, 2)
    const stars = Array.from({ length: 30 },
      () => [dice.between(-1, 1), dice.between(-.6, .6), dice.between(-1, 1), dice.between(.008, .018)])
    geo.set(CERAMIC, SHELL, PAINTED).lathe(0, 0, 0, [[.36, 0], [.34, .05], [.19, .14], [.21, .5], [.62, .78], [.65,
      .81], [.65, .85], [.5, .86], [.48, .82], [0, .82]], 34)
    geo.hit(0, .43, 0, 1.15, .86, 1.15)
    geo.solid = false
    geo.set(RUBBER, [.12, .12, .13], WORN).cyl([0, .815, 0], [0, .823, 0], .48, .48, 30)
    geo.set(on ? LAMP : RUBBER, on ? [.3, .7, 1] : DARK, LIT(on ? 1 : 0)).lathe(0, .824, 0, [[.48, 0], [.48, .004], [
      .455,
      .004
    ]], 34)
    if (on) {
      const levels = [.16, .52, .8]
      const line = (points, radius = .004) => geo.tube(points, radius, 3)
      const y = 1.34
      site.turning([0, y, 0], () => {
        geo.set(GLOW, levels, LIT(1))
        if (kind === 0) {
          for (const [count, halfHigh, x] of [[.05, .03, -.62], [.13, .08, -.45], [.17, .12, -.1], [.17, .12, .25], [.1,
            .07, .5], [.03, .02, .64]])
          {
            const points = round(count, halfHigh, Math.min(count, halfHigh) * .6, 2).map(
              point => [x, y + point[1], point[0]]
            )
            points.push(points[0])
            line(points, .0035)
          }
          for (const [x, z] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            line(
              [[-.62, .03 * z, .05 * x], [-.45, .08 * z, .13 * x], [-.1, .12 * z, .17 * x], [.25, .12 * z, .17 * x], [
                .5,
                .07 * z,
                .1 * x
              ], [.64, .02 * z, .03 * x]].map(point => [point[0], point[1] + y, point[2]]),
              .0035
            )
          }
          geo.set(GLOW, [.9, .4, .1], LIT(1)).blob(.12, y + .03, .05, .014, .014, .014, 8, 0)
        } else {
          for (const stone of stars)
            geo.blob(stone[0] * .5, y + stone[1] * .42, stone[2] * .5, stone[3], stone[3], stone[3], 6, 0)
          if (kind === 1) {
            const pointAt =
              i => [Math.cos(i * .2) * (.1 + i * .011), y + Math.sin(i * .3) * .1, Math.sin(i * .2) * (.1 + i * .011)]
            line(Array.from({ length: 36 }, (_, i) => pointAt(i)), .003)
            geo.set(GLOW, [.9, .4, .1], LIT(1)).blob(...pointAt(24), .016, .016, .016, 8, 0)
          } else {
            for (const place of [.18, .32, .5]) {
              line(
                Array.from({ length: 33 },
                  (_,
                    i) => [Math.cos(i * TAU / 32) * place, y + Math.sin(i * TAU / 32) * place * .3,
                    Math.sin(i * TAU / 32) * place]),
                .003
              )
            }
          }
        }
      }, 'y', 2.2)
      site.lamp([0, 1.35, 0], [.16, .42, .62], 1, 5)
    }
    geo.solid = true
    site.surf([.56, .87, .1])
    site.use('look', [0, 1.2, 0], { what: on ? ['holoship', 'holoway', 'holosky'][kind] : 'holooff',
      label: on ? 'A model made of light' : 'A round table' })
  }
}))

for (const type of ['lounge', 'lab']) {
  const was = MIDDLE[type]
  MIDDLE[type] = (kit, halfWide, halfDeep) =>
    kit.dice.random() > .24
      ? was(kit, halfWide, halfDeep)
      : (PROPS.holo(kit.site), halfWide > 2.6 && type !== 'lab' && [-1, 1].forEach(side => {
        kit.geo.push().move(side * 2.5, 0, 0).rotY(-side * Math.PI / 2)
        kit.geo.move(0, 0, -.6)
        PROPS.eggs(kit.site)
        kit.geo.pop()
      }))
}

// kit: as for homes(). Thin lines of light where the floor meets the wall: the ship showing you the way, with gaps
export function guides(kit) {
  const { site, geo, room, thick: otherWallThick, sides, inWall, cond, wet } = kit
  if (room.type !== 'corridor' || wet || cond === 'foul' || room.nest) return
  const dice = diceFor('modern wall', room.seed)
  if (dice.random() > (cond === 'kept' ? .75 : .42)) return
  geo.own(dice, site)
  const col = dice.pick([[.35, .8, 1], [.35, .8, 1], [.85, .9, 1], [1, .55, .2]])
  const both = dice.random() < .6
  const one = dice.random() < .5
  for (const [index, side] of (room.along === 'x' ? ['z0', 'z1'] : ['x0', 'x1']).entries()) {
    if (both || one === !!index) {
      inWall(side, len => {
        let wall = otherWallThick
        const holes = [...sides[side]].sort((a, b) => a.along - b.along)
        for (const hole of [...holes, { along: len - otherWallThick + .16, width: 0 }]) {
          const to = hole.along - hole.width / 2 - .16
          for (let wallThick = wall; wallThick < to - .3; wallThick += 1.5) {
            const x1 = Math.min(to, wallThick + 1.47)
            const dead = dice.random() < { kept: .03, worn: .22, green: .3 }[cond]
            const roll = dice.random()
            const blink = dice.whole(2, 250)
            geo.set(CERAMIC, SHELL, PAINTED).slab(wallThick, .015, otherWallThick, x1, .1, otherWallThick + .045, .006)
            const on = site.lampState(kit.live ? 1 : .55) && !dead
            geo.set(on ? LAMP : RUBBER, on ? col.map(v => v * .62) : DARK, LIT(on ? roll < .04 ? blink : 1 : 0)).slab(
              wallThick + .02,
              .042,
              otherWallThick + .04,
              x1 - .02,
              .062,
              otherWallThick + .0475,
              0
            )
            if (on && Math.round((wallThick - otherWallThick) / 1.5) % 3 === 1) {
              site.lamp([(wallThick + x1) / 2, .12, otherWallThick + .3], col.map(v => v * .32), 1, 3)
            }
          }
          wall = hole.along + hole.width / 2 + .16
        }
      })
    }
  }
  geo.back()
}
