// Three more things people kept behind small doors: a darkroom, the lost property, and the boxes for the day they
// arrive.
// Each is called by SECRET in closet.js: origin at the wall, z out into the room, about 2.1 wide.
import { MATERIAL, curve, BLANK } from './geo.js'
import { shoe } from './home.js'
import { suitcase } from './seats.js'
import { rabbit } from './playroom.js'
import { carton } from './carton.js'
import { spin } from './shared.js'
import { text } from './signs.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, PAPER, LAMP } = MATERIAL
const TAU = Math.PI * 2
const WOOD = [1.15, .88, .6]
const CHROME = [1.45, 1.45, 1.42]
const CLEAN = { rust: 0, grow: .05 }
const WORN = { rust: .3, grow: .05 }
const PAINTED = { rust: .1, grow: .12, variant: 4 }
const SMOOTH = { rust: 0, grow: .03, variant: 2 }
const SHEET = { rust: 0, grow: .03, variant: BLANK }
const turned = (geo, stepsU, place) => {
  for (let i = 0; i + 1 < place.length; i++) spin(geo, stepsU, [place[i], place[i + 1]])
}

const soft = (from, to, distance) => {
  const share = Math.max(0, Math.min(1, (distance - from) / (to - from)))
  return share * share * (3 - 2 * share)
}

const oval = (u, v, x, y, from, to) => 1 - soft(.8, 1.15, Math.hypot((u - x) / from, (v - y) / to))
const mix = (from, to, share) => from + (to - from) * share

// what is on the photographs: brightness by place, u to the right, v up
const SEEN = [
  // a corridor with a light at its end
  (u, v) => {
    const distance = Math.max(Math.abs(u - .5) * 2, Math.abs(v - .52) * 2)
    const rings = .5 + .5 * Math.cos(9 / (distance + .16))
    return distance < .16 ? .95 : mix(.5 - distance * .3, .12, rings * .7) + (v > .8 ? .1 : 0)
  },
  // somebody
  (u, v) =>
    mix(mix(mix(.62 + v * .2, .2, oval(u, v, .5, .02, .4, .36)), .72, oval(u, v, .5, .55, .17, .22)), .1,
      oval(u, v, .5, .76, .19, .12)),
  // two of them
  (u, v) =>
    mix(
      mix(mix(mix(.4, .75, oval(u, v, .3, .1, .26, .42)), .7, oval(u, v, .32, .6, .12, .15)), .15,
        oval(u, v, .72, .05, .26, .42)),
      .62,
      oval(u, v, .68, .55, .12, .15)
    ),
  // something round and very large, from a window
  (u, v) => {
    const distance = Math.hypot(u - .9, v + .5)
    return distance < 1.02 ? mix(.9, .14, soft(1, .62, distance)) : .05
  },
  // the cat
  (u, v) =>
    mix(mix(mix(.7, .3, soft(.32, .26, v)), .12, oval(u, v, .48, .36, .22, .2)), .12,
      Math.max(oval(u, v, .62, .62, .12, .12), oval(u, v, .55, .76, .04, .08), oval(u, v, .69, .76, .04, .08))),
  // a plant on a sill
  (u, v) =>
    mix(.8, .25, oval(u, v, .5, .5, .1, .5)) - .35 * oval(u, v, .3, .62, .2, .08) -
    .35 * oval(u, v, .72, .74, .2, .08) - .3 * oval(u, v, .7, .4, .17, .07)
]

// hangs from (0, 0), its picture towards +z; dev: how far it has come
function photo(geo, share, wide, height, developed = 1, fade = 1) {
  const along = .012
  const bend = v => fade * .014 * Math.sin(v * 2.6) * (1 - v)
  geo.set(CERAMIC, [.9, .88, .8], SMOOTH).sheet(2, 6, (u, v) => [(u - .5) * wide, (v - 1) * height, bend(v)]).sheet(2,
    6, (u, v) => [(.5 - u) * wide, (v - 1) * height, bend(v) - .0008])
  const from = geo.vertexCount
  geo.sheet(20, 24, (u, v) => {
    const share = (v * (height - 2 * along) + along) / height
    return [(u - .5) * (wide - 2 * along), (share - 1) * height, bend(share) + .0008]
  })
  geo.paint(from, (u, v) => {
    const shade = mix(.86, Math.max(.03, SEEN[share](u, v)), developed)
    return [shade * 1.02, shade, shade * .93]
  })
}

const rack = (geo, shelves, depth = .45) => {
  geo.set(TIMBER, WOOD, { rust: .1, grow: .12 })
  for (const y of shelves) {
    geo.slab(-1.05, y, .03, 1.05, y + .025, depth, .004)
    geo.hit(0, y, depth / 2, 2.1, .05, depth)
  }
  for (const x of [-1.05, 1.05]) geo.slab(x - .02, 0, .03, x + .02, shelves.at(-1) + .3, depth, .004)
}

export const CUPBOARD = {
  darkroom(site) { // a red lamp, three trays and a line with pegs
    const { geo, dice } = site
    const height = .88
    const depth = .6
    geo.set(TIMBER, WOOD, { rust: .1, grow: .1 }).slab(-1.05, height - .04, .02, 1.05, height, depth, .006).slab(-1.02,
      .3, .05, 1.02, .325, depth - .06, .004)
    for (const side of [-1, 1]) {
      for (const z of [.07, depth - .05]) {
        geo.slab(side - .03, 0, z - .03, side + .03, height - .04, z + .03, .005)
      }
    }
    geo.hit(0, height / 2, depth / 2, 2.1, height, depth)
    geo.solid = false
    // the trays, each with what is in it; in the middle one a picture is still on its way
    for (let i = 0; i < 3; i++) {
      const x = -.02 + i * .34
      const width = .15
      const depth = .19
      const z = .32
      const tint = [[.75, .2, .15], [.82, .8, .72], [.3, .42, .5]][i]
      const y = height
      geo.set(CERAMIC, tint, PAINTED).slab(x - width, y, z - depth, x + width, y + .008, z + depth, 0)
      for (const side of [-1, 1]) {
        geo.slab(x + side * width - .006, y, z - depth, x + side * width + .006, y + .06, z + depth, .003).slab(
          x - width,
          y,
          z + side * depth - .006,
          x + width,
          y + .06,
          z + side * depth + .006,
          .003
        )
      }
      geo.set(CERAMIC, [[.2, .1, .06], [.16, .16, .13], [.1, .13, .14]][i], SMOOTH).slab(x - width + .006, y + .008,
        z - depth + .006, x + width - .006, y + .034, z + depth - .006, 0)
      if (i < 2) {
        geo.push().move(x + dice.between(-.02, .02), y + .0355, z - .1).rotY(dice.between(-.12, .12)).rotX(-Math.PI / 2)
        photo(geo, dice.whole(0, 5), .16, .21, i ? .95 : dice.between(.25, .55), 0)
        geo.pop()
      }
      geo.set(STEEL, CHROME, WORN).tube([[x + width - .03, y + .036, z + .08], [x + width + .03, y + .075, z + .17]],
        .004, 5)
    }
    // the enlarger: board, column, lamp house, bellows, lens
    geo.push().move(-.68, height, .3)
    geo.set(TIMBER, WOOD.map(v => v * .8), CLEAN).slab(-.23, 0, -.22, .23, .025, .24, .005)
    geo.set(PAPER, [1, .97, .9], SHEET).slab(-.1, .025, -.06, .1, .0262, .19, 0)
    geo.set(STEEL, CHROME, WORN).cyl([0, .025, -.17], [0, .82, -.17], .016, .016, 14)
    geo.set(CERAMIC, [.16, .17, .17], PAINTED).slab(-.035, .5, -.2, .035, .6, -.12, .006).slab(-.02, .53, -.13, .02,
      .57, .02, .004)
    geo.push().move(0, .55, .08)
    turned(geo, 26, [[.001, .3], [.05, .285], [.082, .24], [.088, .16], [.088, .06], [.07, .04], [.07, .02]])
    geo.set(CERAMIC, [.06, .06, .06], PAINTED)
    turned(geo, 22, [[.062, .02], [.05, .005], [.058, -.01], [.045, -.025], [.052, -.04], [.036, -.055]])
    geo.set(STEEL, CHROME, WORN)
    turned(geo, 20, [[.034, -.052], [.034, -.085], [.022, -.09], [.001, -.086]])
    geo.pop()
    geo.set(CERAMIC, [.1, .1, .1], PAINTED).cyl([.036, .55, -.16], [.06, .55, -.16], .026, .026, 16)
    geo.pop()
    // brown bottles under the bench, and a tongs' worth of small things
    for (let i = 0; i < 6; i++) {
      if (dice.chance(.2)) continue
      const x = -.85 + i * .3
      const height = dice.between(.18, .27)
      geo.push().move(x + dice.between(-.03, .03), .325, .3 + dice.between(-.05, .05))
      geo.set(CERAMIC, dice.pick([[.2, .1, .04], [.2, .1, .04], [.75, .74, .68]]), SMOOTH)
      turned(geo, 18, [[.052, 0], [.055, height * .7], [.03, height * .86], [.02, height * .9], [.02, height]])
      geo.set(CERAMIC, [.08, .08, .08], SMOOTH)
      turned(geo, 14, [[.024, height - .01], [.024, height + .02], [.001, height + .02]])
      geo.set(PAPER, [1, .94, .78], SHEET).sheet(6, 1, (u, v) => {
        const lean = (u - .5) * 1.7
        return [Math.sin(lean) * .0562, height * (.2 + v * .36), Math.cos(lean) * .0562]
      })
      geo.pop()
    }
    // the lamp, and the line with what came out well
    const variant = site.lampState(.75)
    geo.set(CERAMIC, [.14, .14, .14], PAINTED).slab(-.06, 1.94, .01, .06, 2.02, .06, .006)
    geo.push().move(0, 1.9, .1)
    geo.set(LAMP, variant ? [1, .07, .03] : [.2, .03, .02], { variant })
    turned(geo, 20, [[.001, -.075], [.036, -.066], [.052, -.03], [.046, .015], [.03, .035]])
    geo.set(CERAMIC, [.14, .14, .14], PAINTED)
    turned(geo, 20, [[.034, .03], [.036, .075], [.001, .08]])
    geo.pop()
    if (variant) site.lamp([0, 1.85, .28], [1.7, .16, .07], variant, 4)
    const yAt = x => 1.71 - .05 * (1 - (x / 1.05) ** 2)
    geo.set(STEEL, [1, 1, .95], WORN).tube(Array.from({ length: 13 }, (_, i) => {
      const x = -1.05 + i * .175
      return [x, yAt(x), .2]
    }), .0016, 4)
    for (const side of [-1, 1]) {
      geo.cyl([side * 1.05, 1.71, .0], [side * 1.05, 1.71, .205], .006, .006, 8)
    }
    const shuffled = dice.shuffle([0, 1, 2, 3, 4, 5])
    for (let i = 0; i < 7; i++) {
      if (i && dice.chance(.15)) continue
      const x = -.9 + i * .3 + dice.between(-.02, .02)
      const wide = shuffled[i % 6] % 3 === 0
      geo.push().move(x, yAt(x) - .012, .2).rotY(dice.between(-.25, .25))
      photo(geo, shuffled[i % 6], wide ? .24 : .17, wide ? .18 : .22)
      geo.set(TIMBER, [1.4, 1.1, .7], CLEAN)
      for (const side of [-1, 1]) {
        geo.slab(side * .06 - .005, -.02, -.006, side * .06 + .005, .035, .008, .001)
      }
      geo.pop()
    }
    geo.solid = true
    geo.hit(0, 1.6, .2, 2, .3, .06)
    site.surf([.5, .355, .3])
    return ['darkroom', 'Photographs, hung up to dry', [0, 1.55, .25]]
  },
  lost(site) { // everything somebody put down and somebody else picked up
    const { geo, dice } = site
    const up = [.12, .62, 1.12]
    const COLORS = [[.5, .24, .18], [.2, .34, .42], [.62, .5, .28], [.3, .4, .28], [.55, .5, .44]]
    rack(geo, up)
    for (const y of [1.68]) {
      geo.set(CERAMIC, [.84, .8, .68], PAINTED).slab(-.62, y, .03, .62, y + .2, .042, .003)
      text(geo, ' ', 0, y + .1, .0428, .2, [.84, .8, .68], { ink: 1, pad: 0, width: 1.24, grow: .12 })
      text(geo, 'LOST AND FOUND', 0, y + .1, .0437, .1, [.84, .8, .68], { ink: 1, pad: 0, grow: .12 })
    }
    geo.set(TIMBER, WOOD, CLEAN)
    for (const y of up.slice(0, 2)) {
      for (const x of [-.35, .35]) geo.slab(x - .009, y + .025, .04, x + .009, y + .5, .43, .003)
    }
    geo.solid = false
    const tag = (x, y, z, angle = 0) => {
      geo.push().move(x, y, z).rotZ(angle)
      geo.set(PAPER, [.95, .8, .52], SHEET).slab(-.022, -.075, 0, .022, 0, .0012, 0)
      geo.set(CERAMIC, [.12, .1, .12], SMOOTH)
      for (let i = 0; i < 3; i++) {
        geo.quad([-.015, -.03 - i * .013, .0016], [dice.between(0, .015), -.03 - i * .013, .0016], [
          dice.between(0, .015),
          -.027 - i * .013,
          .0016
        ], [-.015, -.027 - i * .013, .0016], [0, 0, 1])
      }
      geo.set(STEEL, [1.3, 1.2, 1], CLEAN).tube([[0, -.006, .001], [.004, .03, -.02]], .0008, 3)
      geo.pop()
    }
    const glove = (x, y, z, yaw, tint) => {
      geo.push().move(x, y, z).rotY(yaw)
      geo.set(FABRIC, tint, CLEAN)
      geo.sheet(16, 8, (u, v) => {
        const lean = -u * TAU
        const wide = [.04, .042, .036, .044, .05, .052, .05, .045, .036][Math.min(8, Math.floor(v * 8))]
        const width = [.04, .042, .036, .044, .05, .052, .05, .045, .036][Math.min(8, Math.floor(v * 8) + 1)]
        const share = v * 8 - Math.floor(v * 8)
        const girth = wide + (width - wide) * share
        return [Math.cos(lean) * girth, .014 + Math.sin(lean) * .013, .09 - v * .17]
      })
      for (let i = 0; i < 4; i++) {
        const farX = -.028 + i * .0187
        const length = [.05, .065, .07, .055][i]
        geo.tube([[farX, .013, -.07], [farX * 1.15, .014, -.08 - length * .6], [farX * 1.25, .009, -.08 - length]],
          .0098, 7, true)
      }
      geo.tube([[.045, .013, 0], [.068, .013, -.03], [.075, .009, -.06]], .011, 7, true)
      geo.pop()
    }
    // gloves on pegs, never two alike, and knitted hats on the shelf under them
    const shuffled = dice.shuffle([...COLORS])
    geo.set(TIMBER, WOOD.map(v => v * .8), CLEAN).slab(-.98, 1.56, .01, .98, 1.62, .03, .003)
    for (let i = 0; i < 6; i++) {
      const x = -.85 + i * .34
      geo.set(TIMBER, WOOD, CLEAN).cyl([x, 1.59, .03], [x, 1.6, .085], .008, .01, 9)
      if (dice.chance(.12)) continue
      geo.push().move(x, 1.5, .066).rotZ(dice.between(-.08, .08)).rotX(-Math.PI / 2)
      glove(0, 0, 0, 0, shuffled[i % 5].map(v => v * dice.between(1.5, 1.9)))
      geo.pop()
      tag(x + .055, 1.585, .07, dice.between(-.15, .15))
    }
    for (let i = 0; i < 5; i++) {
      if (dice.chance(.2)) continue
      const tint = dice.pick(COLORS).map(v => v * 1.6)
      const radius = dice.between(.095, .11)
      geo.push().move(-.8 + i * .4 + dice.between(-.05, .05), 1.146, .25)
      geo.set(FABRIC, tint, CLEAN).sheet(48, 12, (u, v) => {
        const lean = u * TAU
        const rib = v < .3 ? .003 * Math.sin(lean * 24) * Math.sin(v / .3 * Math.PI) : 0
        const girth = v < .3
          ? 1.06 + .05 * Math.sin(v / .3 * Math.PI)
          : Math.sqrt(Math.max(0, 1 - ((v - .3) / .7) ** 2.4))
        return [Math.sin(lean) * (radius * girth + rib), .15 * v, Math.cos(lean) * (radius * girth + rib)]
      })
      geo.set(FABRIC, dice.pick(COLORS).map(v => v * 1.8), CLEAN).blob(0, .165, 0, .027, .025, .027, 12, .3)
      geo.pop()
    }
    // middle: spectacles, the rabbit, single shoes
    for (let i = 0; i < 4; i++) {
      geo.push().move(-.84 + (i & 1) * .22, .645, .16 + (i >> 1) * .15).rotY(dice.between(-.3, .3))
      geo.set(dice.chance(.5) ? CERAMIC : STEEL, dice.pick([[.14, .08, .05], [.05, .05, .06], [1.4, 1.2, .7]]), SMOOTH)
      for (const side of [-1, 1]) {
        geo.tube(
          Array.from({ length: 15 },
            (_, i) => [side * .034 + Math.cos(i / 14 * TAU) * .024, .024 + Math.sin(i / 14 * TAU) * .02, 0]),
          .0019,
          5
        ).tube([[side * .058, .03, 0], [side * .06, .03, -.09], [side * .058, .012, -.125]], .0016, 4)
      }
      geo.tube(curve([[-.01, .028, 0], [0, .034, .002], [.01, .028, 0]], 5), .0018, 4)
      geo.pop()
    }
    geo.push().move(0, .645, .14).rotY(dice.between(-.3, .3))
    rabbit(geo, dice, dice.pick([[1, .85, .7], [.7, .72, .78]]))
    geo.pop()
    tag(.12, .62, .455)
    for (let i = 0; i < 3; i++) {
      shoe(geo, .47 + i * .19, .645, .22, dice.pick(COLORS), dice.between(-.2, .2) + (i & 1 ? 0 : .1))
      tag(.47 + i * .19, .62, .455, dice.between(-.12, .12))
    }
    // bottom: a case nobody opened, a pile of scarves, boots
    geo.push().move(-.7, .145, .22)
    suitcase(geo, dice, .46, .36, .15, dice.pick([[.4, .2, .12], [.2, .3, .32]]))
    geo.pop()
    tag(-.6, .34, .36, .1)
    for (let i = 0; i < 4; i++) {
      geo.set(FABRIC, dice.pick(COLORS), CLEAN).blob(dice.between(-.09, .09), .18 + i * .035,
        .24 + dice.between(-.03, .03), .19 - i * .025, .032, .14 - i * .015, 14, .16)
    }
    geo.push().move(.72, .145, .24)
    carton(geo, dice, .42, .28, .3, 'KEYS')
    geo.pop()
    geo.push().move(.9, 1.6, .06)
    geo.set(STEEL, CHROME, WORN).tube(curve([[0, .02, -.05], [0, 0, 0], [0, .025, .02]], 5), .005, 6)
    geo.pop()
    geo.solid = true
    site.surf([.15, .15, .3])
    return ['lost', 'Lost property', [0, 1.1, .35]]
  },
  arrival(site) { // for the day they get there
    const { geo, dice } = site
    const colors = [[.8, .22, .16], [.9, .68, .2], [.2, .5, .52], [.85, .82, .7], [.4, .5, .25]]
    rack(geo, [.12, .72, 1.3], .5)
    geo.solid = false
    for (const [x, wide, high, word] of [[-.68, .6, .4, 'LANTERNS'], [.05, .56, .34, 'FLAGS'], [.7, .5, .42, 'CUPS']]) {
      geo.push().move(x, .145, .27).rotY(dice.between(-.05, .05))
      carton(geo, dice, wide, high, .36, word)
      geo.pop()
    }
    // paper lanterns, one of them pulled open to see if it still would
    for (let i = 0; i < 4; i++) {
      const open = i === 1
      const x = -.82 + i * .3 + (i > 1 ? .12 : 0)
      const radius = open ? .15 : .13
      const height = open ? .27 : .035
      const across = 9
      const tint = colors[i % 5]
      geo.push().move(x, .746, .26)
      geo.set(CERAMIC, tint, SMOOTH).sheet(30, open ? 36 : 6, (u, v) => {
        const lean = u * TAU
        const sine = Math.sin(v * Math.PI)
        const z = open ? Math.sin(v * across * TAU) * .004 : 0
        return [Math.sin(lean) * (radius * (.42 + .58 * Math.sqrt(sine)) + z), v * height,
          Math.cos(lean) * (radius * (.42 + .58 * Math.sqrt(sine)) + z)]
      })
      geo.set(TIMBER, WOOD, CLEAN)
      turned(geo, 22, [[radius * .42, height], [radius * .44, height + .006], [radius * .36, height + .006], [
        radius * .36,
        height - .004
      ]])
      geo.pop()
    }
    // paper hats in each other, a bundle of candles, a tin of whistles
    geo.push().move(.55, .746, .25)
    for (let i = 0; i < 6; i++) {
      geo.set(CERAMIC, colors[(i * 2 + 1) % 5], SMOOTH)
      const y = i * .03
      turned(geo, 22, [[.075, y], [.002, y + .19]])
    }
    geo.set(FABRIC, [1.5, 1.2, .6], CLEAN).blob(0, .345, 0, .02, .02, .02, 9, .3)
    geo.pop()
    geo.push().move(.86, .746, .25).rotY(.3)
    for (let i = 0; i < 7; i++) {
      const lean = i / 6 * TAU
      const lift = i === 6 ? 0 : .021
      geo.set(CERAMIC, [.92, .86, .68], SMOOTH).cyl([-.12, .032 + Math.sin(lean) * lift, Math.cos(lean) * lift], [.12,
        .032 + Math.sin(lean) * lift, Math.cos(lean) * lift], .0098, .0098, 9).cyl([.12, .032 + Math.sin(lean) * lift,
          Math.cos(lean) * lift], [
          .135,
          .032 + Math.sin(lean) * lift,
          Math.cos(lean) * lift
        ], .001, .001, 3, false)
    }
    geo.set(FABRIC, colors[0], CLEAN)
    for (const x of [-.05, .05]) {
      geo.tube(
        Array.from({ length: 13 }, (_, i) => [x, .032 + Math.sin(i / 12 * TAU) * .032, Math.cos(i / 12 * TAU) * .032]),
        .002,
        4
      )
    }
    geo.pop()
    // the banner lies over the top shelf, painted by hand
    // letters by brush: strokes in a box one wide and one high
    {
      const WIDE = .98
      const top = 1.332
      const z = .505
      const list = .3
      const tint = [.86, .8, .64]
      const surfaceAt = (u, v) => {
        const ripple = .006 * Math.sin(u * 17) * (1 - v)
        return v > .45
          ? [(u - .5) * 2 * WIDE, top + .004 * Math.sin(u * 23), z - (v - .45) / .55 * .4]
          : [(u - .5) * 2 * WIDE, top - (.45 - v) / .45 * list, z + .008 + ripple]
      }
      const from = geo.vertexCount
      geo.set(FABRIC, tint.map(v => v * 1.5), CLEAN).sheet(36, 12, surfaceAt)
      geo.weave(from, 5, 2)
      const vertexCount = geo.vertexCount
      geo.sheet(18, 5, (u, v) => {
        const pos = surfaceAt(1 - u, v * .45)
        return [pos[0], pos[1], pos[2] - .002]
      })
      geo.weave(vertexCount, 5, 1)
      const LETTERS = { W: [[0, 1, .24, 0, .5, .72, .76, 0, 1, 1]],
        E: [[.92, .98, .06, 1, .04, .02, .95, 0], [.05, .52, .74, .5]], A: [[0, 0, .5, 1, 1, 0], [.2, .36, .8, .36]],
        R: [[.06, 0, .04, 1, .7, .98, .88, .76, .68, .54, .06, .5], [.42, .5, .96, 0]],
        H: [[.04, 1, .05, 0], [.94, 1, .96, 0], [.05, .5, .95, .52]] }
      const height = .165
      const wide = .1
      const thick = .0115
      const pointAt = (x, y) => {
        const u = x / (2 * WIDE) + .5
        const pos = surfaceAt(u, Math.max(0, Math.min(.44, (y - (top - list)) / list * .45)))
        return [pos[0], y, pos[2] + .0016]
      }
      geo.set(CERAMIC, [.5, .07, .05], SMOOTH)
      let x = -.735
      for (const letter of 'WE ARE HERE') {
        if (letter === ' ') {
          x += .1
          continue
        }
        const dy = dice.between(-.006, .006)
        const lean = dice.between(-.05, .05)
        const y0 = top - .232 + dy
        for (const stroke of LETTERS[letter]) {
          for (let i = 0; i + 3 < stroke.length; i += 2) {
            const points = [x + stroke[i] * wide + lean * stroke[i + 1] * .1, y0 + stroke[i + 1] * height]
            const at = [x + stroke[i + 2] * wide + lean * stroke[i + 3] * .1, y0 + stroke[i + 3] * height]
            const distance = Math.hypot(at[0] - points[0], at[1] - points[1])
            const onward = [(at[0] - points[0]) / distance * thick, (at[1] - points[1]) / distance * thick]
            const across = [-onward[1], onward[0]]
            const layers = Math.ceil(distance / .05)
            for (let width = 0; width < layers; width++) {
              const mark = (along, width) =>
                pointAt(points[0] - onward[0] * .8 + (at[0] - points[0] + onward[0] * 1.6) * along + across[0] * width,
                  points[1] - onward[1] * .8 + (at[1] - points[1] + onward[1] * 1.6) * along + across[1] * width)
              geo.quad(mark(width / layers, -1), mark((width + 1) / layers, -1), mark((width + 1) / layers, 1),
                mark(width / layers, 1), [0, 0, 1])
            }
          }
        }
        x += wide + .043
      }
    }
    // a string of flags, tried out once and left hanging from the shelf's end
    {
      const count = 11
      const pointAt = i => {
        const share = i / count
        return [-1.02 + share * 2.04, 1.95 - .2 * Math.sin(share * Math.PI), .12]
      }
      geo.set(FABRIC, [1.2, 1.1, .9], CLEAN).tube(Array.from({ length: count + 1 }, (_, i) => pointAt(i)), .0025, 4)
      for (let i = 0; i < count; i++) {
        const corner1 = pointAt(i + .12)
        const corner4 = pointAt(i + .88)
        const corner2 = [(corner1[0] + corner4[0]) / 2, (corner1[1] + corner4[1]) / 2 - .17,
          .125 + dice.between(-.01, .03)]
        geo.set(CERAMIC, colors[i % 5], SMOOTH).quad(corner1, corner2, corner2, corner4, [0, 0, 1]).quad(corner4,
          corner2, corner2, corner1, [0, 0, -1])
      }
      for (const side of [-1, 1]) {
        geo.set(STEEL, CHROME, WORN).cyl([side * 1.02, 1.95, 0], [side * 1.02, 1.95, .125], .005, .005, 7)
      }
    }
    geo.solid = true
    geo.hit(0, 1.88, .12, 2, .3, .06)
    site.surf([-.3, 1.335, .2])
    return ['arrival', 'Boxes for the day they arrive', [0, 1.15, .5]]
  }
}
