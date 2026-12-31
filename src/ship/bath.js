// The baths: a hall round a raised pool. Full and lit, full and dark, or dry with somebody's living room at the bottom.
// Same kit as odd.js.
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { mosaic } from './mosaic.js'
import { flags, records, pace } from './swim.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, RUBBER, FABRIC, CERAMIC, LAMP, GLOW, TIMBER, PAPER, TILE, WATER } = MATERIAL
const NEAT = { rust: .1, grow: .15 }
const WORN = { rust: .35, grow: .24 }
const CHROME = [1.6, 1.65, 1.7]
const EDGE = 1.14
const FULL = .98 // height of the poolside, and of the water

export const BATH = {
  pool(kit) {
    // 0 full, 1 full and dark, 2 dry
    const { site, geo, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, room } = kit
    const dice = diceFor('swimming hall', room.seed)
    const halfWide = Math.max(2, Math.min(5.5, Math.floor((roomWidth / 2 - wallThick - 3.1) * 2) / 2))
    const halfDeep = Math.max(2, Math.min(5.5, Math.floor((roomDepth / 2 - wallThick - 3.1) * 2) / 2))
    const farX = roomWidth / 2
    const farZ = roomDepth / 2
    const RIM = 1.15
    const style = dice.random() < .52 ? 0 : dice.random() < .4 ? 1 : 2
    const variant = site.lampState(.9)
    const lit = style === 0 && variant ? 1 : 0
    const long = halfWide >= halfDeep
    const halfLong = long ? halfWide : halfDeep
    const halfShort = long ? halfDeep : halfWide
    const place = (length, y, side) => long ? [farX + length, y, farZ + side] : [farX + side, y, farZ + length]
    const tile = [1.15, 1.2, 1.15]
    const blue = [.32, .62, .68]
    const box = (along0, y0, across0, along1, y1, across1, bevel = .012) => {
      const points = place(along0, y0, across0)
      const end = place(along1, y1, across1)
      geo.slab(Math.min(points[0], end[0]), y0, Math.min(points[2], end[2]), Math.max(points[0], end[0]), y1,
        Math.max(points[2], end[2]), bevel)
    }
    const firm = (...along) => {
      box(...along)
      const points = place(along[0], along[1], along[2])
      const end = place(along[3], along[4], along[5])
      geo.hit((points[0] + end[0]) / 2, (along[1] + along[4]) / 2, (points[2] + end[2]) / 2,
        Math.abs(end[0] - points[0]), along[4] - along[1], Math.abs(end[2] - points[2]))
    }
    geo.set(TILE, tile, WORN)
    for (const side of [-1, 1]) {
      firm(-halfLong - RIM, 0, side > 0 ? halfShort : -halfShort - RIM, halfLong + RIM, EDGE,
        side > 0 ? halfShort + RIM : -halfShort, .02)
      firm(side > 0 ? halfLong : -halfLong - RIM, 0, -halfShort, side > 0 ? halfLong + RIM : -halfLong, EDGE, halfShort,
        .02)
    }
    geo.set(TILE, blue, NEAT)
    box(-halfLong, .005, -halfShort, halfLong, .03, halfShort, 0)
    geo.solid = false
    geo.set(TILE, blue, NEAT)
    for (const side of [-1, 1]) {
      box(-halfLong - RIM - .008, .9, side * (halfShort + RIM) - .008, halfLong + RIM + .008, 1.02,
        side * (halfShort + RIM) + .008, .002)
      box(side * (halfLong + RIM) - .008, .9, -halfShort - RIM, side * (halfLong + RIM) + .008, 1.02, halfShort + RIM,
        .002)
    }
    geo.set(CERAMIC, [.95, .95, .9], { ...NEAT, variant: 4 })
    for (const side of [-1, 1]) {
      box(-halfLong - .1, EDGE, side * halfShort - (side > 0 ? .02 : .1), halfLong + .1, EDGE + .035,
        side * halfShort + (side > 0 ? .1 : .02), .012)
      box(side * halfLong - (side > 0 ? .02 : .1), EDGE, -halfShort, side * halfLong + (side > 0 ? .1 : .02),
        EDGE + .035, halfShort, .012)
    }
    // round windows into the water, low on the outside
    for (const side of [-1, 1]) {
      for (let i = 0, count = Math.floor(halfLong * 2 / 1.5); i < count; i++) {
        const length = (i - (count - 1) / 2) * 1.5
        const start = place(length, .52, side * (halfShort + RIM))
        const finish = place(length, .52, side * (halfShort + RIM + .03))
        const end = place(length, .52, side * (halfShort + RIM + .034))
        geo.set(STEEL, CHROME, NEAT).cyl(start, finish, .27, .25, 28)
        if (lit) {
          geo.set(GLOW, [.12, .62, .68], { rust: 0, grow: 0, variant: 1 })
        } else {
          geo.set(CERAMIC, [.03, .06, .06], NEAT)
        }
        geo.cyl(finish, end, .2, .2, 26)
      }
    }
    // up to the edge at both ends, and down into it in one corner
    geo.solid = true
    geo.set(TILE, tile, WORN)
    const way = dice.chance(.5) ? 1 : -1
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const length = side * (halfLong + RIM)
        const along = length + side * (.34 * (2 - i))
        firm(length, 0, -.95, along, .38 * (i + 1), .95, .015)
      }
    }
    for (let i = 0; i < 2; i++) {
      geo.set(TILE, blue, NEAT)
      firm(way * halfLong, .03, halfShort - 1.3, way * (halfLong - .36 * (2 - i)), .38 * (i + 1), halfShort, .01)
    }
    geo.solid = false
    geo.set(CERAMIC, [.95, .95, .92], { ...NEAT, variant: 4 })
    for (const side of [-1, 1]) {
      for (const across of [-.98, .98]) {
        const length = side * (halfLong + RIM)
        geo.tube(
          curve([place(length + side * .74, 0, across), place(length + side * .74, .8, across),
            place(length + side * .56, 1.12, across), place(length - side * .1, 1.98, across),
            place(length - side * .34, 2.02, across), place(length - side * .42, 1.8, across),
            place(length - side * .42, EDGE, across)], 22),
          .021,
          8
        )
      }
    }
    for (const across of [halfShort - 1.36]) {
      geo.tube(
        curve([place(way * (halfLong + .3), EDGE, across), place(way * (halfLong + .3), 1.95, across),
          place(way * halfLong, 2, across), place(way * (halfLong - .5), 1.35, across),
          place(way * (halfLong - .78), .9, across), place(way * (halfLong - .78), .03, across)], 20),
        .021,
        8
      )
    }
    // a starting block, +z to the water: a hollow foot, a leaning top one does not slip on, a bar for those who start
    // on their backs
    const count = Math.max(2, Math.floor(halfShort * 2 / 1.5))
    for (let i = 0; i < count; i++) {
      const across = (i - (count - 1) / 2) * 1.35
      const length = -way * (halfLong + .42)
      geo.solid = false
      {
        const points = place(length, 0, across)
        geo.hit(points[0], EDGE + .21, points[2], .48, .42, .48)
      }
      geo.push().move(...place(length, EDGE, across)).rotY(long ? way * Math.PI / 2 : way > 0 ? 0 : Math.PI)
      geo.set(CERAMIC, [.95, .95, .9], { ...NEAT, variant: 4 }).slab(-.2, 0, -.21, .2, .018, .19, .005)
      geo.sheet(20, 5, (u, v) => {
        const along = u * Math.PI * 2
        const cosine = Math.cos(along)
        const sine = Math.sin(along)
        const round = 1 - .24 * Math.sin(Math.PI * Math.min(1, v * 1.1)) ** 1.2
        return [.185 * round * Math.sign(cosine) * Math.abs(cosine) ** .35, .015 + v * .37,
          -.01 - .175 * round * Math.sign(sine) * Math.abs(sine) ** .35]
      })
      geo.push().move(0, .4, 0).rotX(.15)
      geo.slab(-.25, -.025, -.28, .25, .015, .28, .012)
      geo.set(RUBBER, [.55, .62, .64], NEAT).slab(-.23, .015, -.26, .23, .021, .26, .002)
      geo.set(RUBBER, [.2, .24, .26], NEAT)
      for (let depth = -.225; depth < .25; depth += .05) {
        geo.slab(-.215, .021, depth - .008, .215, .0245, depth + .008, .001)
      }
      geo.pop()
      geo.set(STEEL, CHROME, NEAT).tube(
        curve([[-.17, .36, .2], [-.17, .27, .3], [0, .255, .315], [.17, .27, .3], [.17, .36, .2]], 14),
        .013,
        8
      )
      geo.push().move(0, .09, .16)
      text(geo, String(i + 1), 0, .1, .003, .15, [.1, .2, .25], { ink: 1 })
      geo.pop()
      geo.push().move(0, .09, -.18).rotY(Math.PI)
      text(geo, String(i + 1), 0, .1, .003, .15, [.1, .2, .25], { ink: 1 })
      geo.pop()
      geo.pop()
    }
    if (style < 2) {
      geo.set(WATER, [1, 1, 1], { rust: 0, grow: 0,
        variant: 2 + lit + 2 * (halfWide * 2 - 4 + 8 * (halfDeep * 2 - 4)) }).quad([farX - halfWide, FULL,
          farZ + halfDeep], [farX + halfWide, FULL, farZ + halfDeep], [farX + halfWide, FULL, farZ - halfDeep], [
          farX - halfWide,
          FULL,
          farZ - halfDeep
        ], [0, 1, 0], [10 - halfWide, 10 + halfDeep, 10 + halfWide, 10 + halfDeep, 10 + halfWide, 10 - halfDeep,
          10 - halfWide, 10 - halfDeep])
      site.pool = { from: [farX - halfWide, farZ - halfDeep], to: [farX + halfWide, farZ + halfDeep], y: FULL, lit,
        feet: [-1, 1].map(side => geo.point(place(side * (halfLong + RIM + 1), 0, 0))) }
      const col = dice.pick([[.95, .35, .2], [.95, .75, .2], [.9, .5, .6]])
      const spot = place(dice.between(-.6, .6) * halfLong, FULL + .03, dice.between(-.5, .3) * halfShort)
      const radius = .34
      geo.set(CERAMIC, col, { ...NEAT, variant: 2 })
      geo.tube(
        Array.from({ length: 25 },
          (_, i) => [spot[0] + Math.cos(i * .2618) * radius, spot[1], spot[2] + Math.sin(i * .2618) * radius]),
        .09,
        12
      )
      geo.set(CERAMIC, [1, 1, .95], { ...NEAT, variant: 2 })
      for (let i = 0; i < 4; i++) {
        const along = i * 1.5708 + .5
        geo.tube(
          [-.12, 0, .12].map(
            distance => [spot[0] + Math.cos(along + distance) * radius, spot[1],
              spot[2] + Math.sin(along + distance) * radius]
          ),
          .094,
          12
        )
      }
      if (lit) {
        for (const side of [-1, 1]) site.lamp(place(side * halfLong * .5, 1.5, 0), [.5, 1.5, 1.6], variant, 9)
        geo.set(LAMP, [.6, 1, 1], { variant, rust: 0, grow: 0 })
        for (const side of [-1, 1]) {
          for (let i = -1; i < 2; i++) {
            const start = place(i * halfLong * .6, .5, side * halfShort)
            const end = place(i * halfLong * .6, .5, side * (halfShort - .02))
            geo.cyl(start, end, .12, .12, 18)
          }
        }
      }
    } else { // somebody moved in, down where the wind of the ship does not reach
      const home = dice.chance(.75)
      const warm = [1, .72, .42]
      if (home) {
        const drain = place(-way * halfLong * .3, .03, 0)
        geo.push().move(...drain).rotY(dice.between(-.3, .3))
        geo.set(FABRIC, dice.pick([[.55, .12, .08], [.14, .3, .32], [.6, .42, .14]]), WORN).slab(-1.35, 0, -.95, 1.35,
          .014, .95, .004)
        geo.set(FABRIC, [.85, .8, .66], WORN).slab(-1.2, .012, -.8, 1.2, .018, .8, .003)
        geo.solid = true
        geo.set(FABRIC, [.8, .78, .7], WORN).slab(-1.25, .02, -1.5, .75, .22, -.6, .07)
        geo.set(FABRIC, [.25, .38, .5], WORN).slab(-.6, .1, -1.53, .78, .26, -.57, .07)
        geo.solid = false
        geo.set(FABRIC, [1, .97, .9], WORN).blob(-1, .27, -1.05, .2, .08, .3, 12, .1)
        geo.set(TIMBER, [1.2, .85, .55], WORN).slab(-1.8, 0, -1.4, -1.35, .36, -.95, .015)
        geo.set(STEEL, [1.2, .9, .5], NEAT).cyl([-1.57, .36, -1.18], [-1.57, .62, -1.18], .012, .012, 8)
        geo.set(FABRIC, [1, .75, .45], NEAT).lathe(-1.57, .58, -1.18, [[.17, 0], [.1, .22]], 20)
        const variant = site.lampState(.7)
        geo.set(LAMP, variant ? warm : [.09, .09, .09], { variant, rust: 0, grow: 0 }).blob(-1.57, .64, -1.18, .05, .06,
          .05, 12, 0)
        if (variant) site.lamp([-1.57, .95, -1.1], [1.5, 1, .55], variant, 6)
        site.use('look', [-1.57, .5, -1.1], { what: 'poolhome', label: 'Somebody’s corner' })
        for (let i = 0, y = .03; i < 7; i++) {
          const height = dice.between(.025, .05)
          geo.push().move(1.1, y, -1.2).rotY(dice.between(-.4, .4))
          geo.set(PAPER, dice.pick([[.7, .2, .12], [.2, .4, .45], [.8, .65, .3], [.25, .28, .4]]), { rust: 0,
            variant: 99 }).slab(
              -.1,
              0,
              -.14,
              .1,
              height,
              .14,
              .003
            )
          geo.pop()
          y += height
        }
        geo.pop()
        site.surf(place(way * halfLong * .4, .03, halfShort * .3))
        for (let i = 0; i < 5; i++) {
          site.plant(place(way * halfLong * dice.between(.35, .85), .03, -halfShort * dice.between(.45, .85)),
            dice.between(.4, 1))
        }
      } else {
        for (let i = 0; i < 16; i++) {
          site.plant(place(dice.between(-.85, .85) * halfLong, .03, dice.between(-.8, .8) * halfShort),
            dice.between(.3, 1.1))
        }
        site.surf(place(0, .03, 0))
      }
    }
    if (style < 2) {
      site.use('look', place(-way * (halfLong + .3), 1.2, halfShort * .55), { what: lit ? 'poollit' : 'pooldark',
        label: 'The water' })
    }
    // along the walls: changing cabins with their striped doors, loungers, a big clock
    let i = 0
    geo.solid = true
    kit.each((u, bench, side) => {
      const piece = i++ % 3
      if (piece === 0) {
        const col = dice.pick([[.75, .2, .13], [.16, .4, .5], [.85, .6, .2]])
        geo.set(TIMBER, [1.35, 1.25, 1.1], WORN).slab(-.6, 0, .02, -.55, 2.15, .8, .008).slab(.55, 0, .02, .6, 2.15, .8,
          .008).slab(-.6, 2.1, .02, .6, 2.15, .84, .008)
        geo.solid = false
        geo.slab(-.5, .45, .02, .5, .49, .35, .006)
        const door = site.part([-.55, 1.1, .8], 'door', () => {
          for (let j = 0; j < 8; j++) {
            geo.set(TIMBER, j & 1 ? [1.35, 1.3, 1.2] : col.map(v => v * 1.4), WORN).slab(-.55 + j * .1375, .25, .78,
              -.55 + (j + 1) * .1375, 1.95, .805, .004)
          }
          geo.set(STEEL, CHROME, NEAT).blob(.45, 1.05, .83, .028, .028, .028, 10, 0)
        }, { to: -1.7, at: [.2, 1.15, .82], name: 'cabin door' })
        geo.solid = true
        site.stash([.1, .5, .2], door)
        geo.hit(0, 1.1, .4, 1.2, 2.2, .8)
      } else if (piece === 1) {
        geo.set(TIMBER, [1.3, .95, .65], WORN)
        for (let j = 0; j < 7; j++) {
          geo.slab(-.32, .32, .55 + j * .115, .32, .345, .64 + j * .115, .005)
        }
        geo.push().move(0, .335, .52).rotX(.75)
        for (let j = 0; j < 6; j++) {
          geo.slab(-.32, 0, -.1 - j * .115, .32, .025, -.01 - j * .115, .005)
        }
        geo.pop()
        geo.set(STEEL, CHROME, NEAT)
        for (const index of [-.3, .3]) {
          geo.cyl([index, 0, .62], [index, .32, .62], .014, .014, 7).cyl([index, 0, 1.28], [index, .32, 1.28], .014,
            .014, 7)
        }
        geo.set(FABRIC, dice.pick([[.85, .8, .7], [.3, .55, .6], [.8, .4, .25]]), WORN).slab(-.28, .345, .75, .28, .37,
          1.34, .01)
        geo.hit(0, .2, .75, .64, .4, 1.2)
        site.use('seat', [0, .75, .75], { what: 'poolseat', facing: [0, 0, 1] })
      } else {
        geo.solid = false
        geo.set(CERAMIC, [.95, .95, .9], { ...NEAT, variant: 4 }).cyl([0, 2.3, 0], [0, 2.3, .05], .32, .32, 32)
        geo.set(PAPER, [1.1, 1.08, 1], { rust: 0, variant: 99 }).cyl([0, 2.3, .05], [0, 2.3, .052], .28, .28, 32)
        geo.set(CERAMIC, [.05, .05, .06], NEAT)
        for (let j = 0; j < 12; j++) {
          const along = j * .5236
          geo.box(Math.sin(along) * .24, 2.3 + Math.cos(along) * .24, .054, .014, .014, .003, .001)
        }
        geo.cyl([0, 2.3, .057], [.09, 2.4, .057], .007, .005, 5).cyl([0, 2.3, .057], [-.04, 2.1, .057], .005, .004, 5)
        geo.set(CERAMIC, [.9, .3, .15], { ...NEAT, variant: 2 })
        geo.tube(Array.from({ length: 25 }, (_, i) => [Math.cos(i * .2618) * .26, 1.3 + Math.sin(i * .2618) * .26, .1]),
          .055, 10)
        geo.solid = true
      }
    })
    // white ribs across, long lamps between them
    // the picture, between the cabins and the ribs
    geo.solid = false
    const rows = Math.max(3, Math.round(halfLong * 2 / 3))
    const top = roomHeight - .1
    const wall = (long ? farZ : farX) - wallThick
    {
      const size = diceFor('light in the bath', room.seed).chance(.5) ? 1 : -1
      const y = 2.8
      const len = Math.min(9.4, (long ? roomWidth : roomDepth) - wallThick * 2 - 1.4)
      const height = Math.min(3.1, top - 2.75 - y)
      if (height > 1.6) {
        geo.push().move(...place(0, y, size * (wall - .02))).rotY(long ? (size > 0 ? Math.PI : 0) : -size * Math.PI / 2)
        mosaic(geo, room.seed, len, height)
        geo.hit(0, height / 2, .08, len + .2, height + .2, .16)
        site.keep = [geo.aabb(0, height / 2, .03, len + .2, height + .2, .1)]
        site.use('look', [0, -1.2, .1], { what: 'mosaic', label: 'The picture on the wall', facing: [0, 0, 1],
          halfWidth: 2 })
        geo.pop()
      }
      // facing the picture
      if (len > 5.4 && top - y > 2.9) {
        geo.push().move(...place(0, y + 1.25, -size * (wall - .02))).rotY(
          long ? (size > 0 ? 0 : Math.PI) : size * Math.PI / 2
        )
        geo.push().move(-.65, 0, 0)
        records(geo, room.seed)
        geo.pop()
        geo.push().move(1.95, .35, 0)
        pace(geo, room.seed)
        geo.pop()
        ;(site.keep ||= []).push(geo.aabb(-.02, 0, .03, 5.1, 2.3, .1))
        site.use('look', [-.65, -2.6, .1], { what: 'records', label: 'The records', facing: [0, 0, 1], halfWidth: 1.6 })
        geo.pop()
      }
      if (halfLong > 2.4) {
        for (const side of [-1, 1]) {
          flags(geo, room.seed, place, side * (halfLong - 1.2), halfShort + RIM - .1, EDGE, EDGE + 1.85)
        }
      }
    }
    for (let j = 0; j < rows; j++) {
      const length = (j - (rows - 1) / 2) * ((halfLong + RIM) * 2 / rows)
      const across = halfShort + RIM + .9
      geo.set(CERAMIC, [.95, .95, .92], { ...WORN, variant: 4 })
      geo.tube(
        curve([place(length, top - 2.4, -wall), place(length, top - 1.1, -wall + .35),
          place(length, top - .25, -across * .55), place(length, top, 0), place(length, top - .25, across * .55),
          place(length, top - 1.1, wall - .35), place(length, top - 2.4, wall)], 26),
        .1,
        8
      )
      for (const side of [-1, 1]) {
        const low = place(length - .17, top - 2.62, side * (wall - .03))
        const end = place(length + .17, top - 2.2, side * (wall + .02))
        geo.slab(Math.min(low[0], end[0]), low[1], Math.min(low[2], end[2]), Math.max(low[0], end[0]), end[1],
          Math.max(low[2], end[2]), .008)
      }
      const variant = site.lampState(style === 1 ? .45 : .75)
      for (const side of [-1, 1]) {
        geo.set(LAMP, variant ? [1, .93, .78] : [.09, .09, .09], { variant, rust: 0, grow: 0 })
        geo.tube([place(length + .7, top - .75, side * across * .4 - .8),
          place(length + .7, top - .75, side * across * .4 + .8)], .055, 10)
        geo.set(STEEL, [.6, .6, .6], NEAT)
        for (const z of [-.6, .6]) {
          geo.cyl(place(length + .7, top - .7, side * across * .4 + z),
            place(length + .7, roomHeight, side * across * .4 + z), .006, .006, 5, false)
        }
      }
      if (variant) site.lamp(place(length + .7, top - 1.1, 0), [2.1, 1.9, 1.5], variant, 13)
    }
    geo.solid = true
  }
}
