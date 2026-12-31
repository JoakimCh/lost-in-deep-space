// Where the crew slept: a welded bunk with a ladder and a rail, and the pegs by the door with coats, a shelf and the
// shoes underneath.
import { MATERIAL, curve } from './geo.js'
import { PROPS } from './props.js'
import { drape } from './cloth.js'
import { alone } from './modern.js'
import { bedding } from './bedding.js'
import { shoe } from './home.js'
import { suitcase } from './seats.js'
import { body } from './shops.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, FABRIC, TIMBER, RUBBER, PAPER, LAMP } = MATERIAL
const PAINTED = { rust: .3, grow: .12, variant: 4 }
const WORN = { rust: .3, grow: .03 }
const CLEAN = { rust: 0, grow: .05 }
const CHROME = [1.45, 1.45, 1.42]
const ENAMEL = [[.62, .68, .62], [.74, .7, .58], [.46, .54, .58], [.58, .36, .28], [.8, .79, .73]]
const WOOL = [[.35, .3, .26], [.3, .36, .4], [.5, .25, .18], [.28, .34, .27]]
const COAT = [[.5, .3, .2], [.3, .38, .46], [.62, .5, .26], [.26, .29, .26], [.5, .2, .18], [.7, .66, .56]]

// What hangs on a hook, seen from the front. (0, 0) is the hook, the wall is behind it at -z
// hung by the loop in its collar, so the shoulders have slid down
export function coat(geo, dice, tint, len) {
  const phase = dice.between(0, 6)
  const lean = dice.between(-.02, .02)
  const SHAPE = [[0, .035, .03], [.05, .07, .042], [.12, .125, .05], [.2, .158, .052], [.5, .172, .056], [1, .2, .062]]
  const at = (v, across) => {
    let i = 1
    while (i < SHAPE.length - 1 && SHAPE[i][0] < v) i++
    const row = SHAPE[i - 1]
    const next = SHAPE[i]
    const u = Math.min(1, (v - row[0]) / (next[0] - row[0]))
    return row[across] + (next[across] - row[across]) * u
  }
  const surfaceAt = (u, v) => {
    const angle = (.25 - u) * TAU
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    const width = at(v, 1)
    const distance = at(v, 2)
    const fold = 1 + (.05 + .1 * v) * Math.sin(cosine * 9 + phase + v * 1.5) * Math.max(0, Math.abs(sine))
    return [cosine * width + lean * v, -.02 - v * len + .012 * v * Math.sin(cosine * 7 + phase),
      .02 + sine * distance * fold]
  }
  const firstVertex = geo.vertexCount
  geo.set(FABRIC, tint, CLEAN).sheet(40, 16, (u, v) => surfaceAt(1 - u, v)).weave(firstVertex, 2.4, len * 3)
  for (const side of [-1, 1]) {
    const sleeve = Math.min(len - .04, .6)
    geo.tube(
      curve([[side * .07, -.1, .015], [side * .145, -.18, .024], [side * .188 + lean * .3, -.3, .035], [
        side * .196 + lean,
        -.46,
        .05
      ], [side * .186 + lean, -.06 - sleeve, .056]], 14),
      corner => (.05 - corner * .011) * Math.min(1, .2 + corner * 5),
      10
    )
    geo.set(FABRIC, tint.map(v => v * .55), CLEAN).cyl([side * .186 + lean, -.062 - sleeve, .056], [side * .186 + lean,
      -.066 - sleeve, .056], .03, .03, 10)
    geo.set(FABRIC, tint, CLEAN)
  }
  // the collar
  {
    const vertexCount = geo.vertexCount
    const dark = tint.map(v => v * .75)
    geo.set(FABRIC, dark, CLEAN)
    geo.sheet(16, 3, (u, v) => {
      const angle = (.25 - (1 - u)) * TAU
      const radius = .042 + v * .022
      return [Math.cos(angle) * radius * 1.15, .012 - v * .055 - .02 * Math.max(0, Math.sin(angle)),
        .022 + Math.sin(angle) * radius * .95]
    }).weave(vertexCount, 1, .3)
  }
  geo.set(FABRIC, tint.map(v => v * .35), CLEAN).tube([[0, .012, -.012], [0, .02, .02], [.004, -.03, .06], [.01, -.12,
    .075]], .0035, 5)
  geo.tube(Array.from({ length: 9 }, (_, i) => {
    const v = .12 + i / 8 * .88
    const pos = surfaceAt(-.012, v)
    return [pos[0], pos[1], pos[2] + .001]
  }), .0032, 5)
  geo.set(CERAMIC, dice.pick([[.12, .1, .08], [.6, .5, .3], [.75, .72, .62]]), { ...CLEAN, variant: 2 })
  for (let i = 0; i < 5; i++) {
    const pos = surfaceAt(.012, .2 + i * .16)
    geo.cyl([pos[0], pos[1], pos[2] - .004], [pos[0], pos[1], pos[2] + .004], .009, .009, 9)
  }
  geo.set(FABRIC, tint.map(v => v * .86), CLEAN)
  for (const u of [-.07, .14]) {
    const point = surfaceAt(u, .66)
    const beside = surfaceAt(u - .07, .66)
    geo.quad([point[0], point[1] - .05, point[2] + .006], [beside[0], beside[1] - .05, beside[2] + .006], [beside[0],
      beside[1], beside[2] + .003], [
      point[0],
      point[1],
      point[2] + .003
    ], null, [0, 0, .3, 0, .3, .15, 0, .15]).quad([beside[0], beside[1] - .05, beside[2] + .006], [point[0],
      point[1] - .05, point[2] + .006], [point[0], point[1], point[2] + .003], [beside[0], beside[1], beside[2] + .003],
      null, [0, 0, .3, 0, .3, .15, 0, .15])
  }
}

function scarf(geo, dice, shade) { // thrown over the hook, one end longer than the other
  const longSide = dice.between(.5, .7)
  const shortSide = dice.between(.35, .5)
  const phase = dice.between(0, 6)
  const firstVertex = geo.vertexCount
  const tint = dice.pick([[1.2, 1.1, .9], [.3, .3, .32]])
  const surfaceAt = (u, v) => {
    const place = (v - .5) * 2
    const away = Math.abs(place)
    const side = Math.sign(place) || 1
    const width = .035 + .045 * Math.min(1, away * 3)
    const list = side > 0 ? longSide : shortSide
    return [side * (.012 + .03 * away) + (.5 - u) * 2 * width, .02 - away * list,
      .03 + side * .012 + .014 * Math.sin(u * 9 + phase) * Math.min(1, away * 3)]
  }
  geo.set(FABRIC, shade, CLEAN).sheet(10, 24, surfaceAt)
  geo.paint(firstVertex, (u, v) => {
    const away = Math.abs(v - .5) * 2
    return away > .72 && Math.floor(away * 40) % 3 === 0 ? tint : shade
  })
  geo.weave(firstVertex, .6, 5)
}

function satchel(geo, dice) { // canvas, on its strap
  const tint = dice.pick([[.42, .4, .26], [.5, .36, .22], [.3, .36, .4]])
  const height = dice.between(.5, .62)
  geo.set(FABRIC, tint.map(v => v * .7), CLEAN)
  for (const side of [-1, 1]) {
    geo.tube(curve([[0, .01, .03], [side * .03, -.03, .03], [side * .13, -height + .02, .05]], 10), .009, 6)
  }
  geo.push().move(0, -height - .13, .065)
  geo.set(FABRIC, tint, CLEAN)
  body(geo, 0, -.13, 0, [[0, 0, 0, 0], [0, .15, .035, 0], [.03, .165, .05, .004], [.18, .155, .042, 0], [.26, .14, .02,
    0]], 26)
  geo.set(FABRIC, tint.map(v => v * 1.15), CLEAN).sheet(12, 8, (u, v) => {
    const x = (.5 - u) * .31
    const across = (u - .5) * 2
    return [x, .135 - v * .17 - (1 - across ** 6) * .0,
      .012 + Math.sin(Math.min(1, v * 3) * 1.57) * .042 * (1 - across ** 8 * .5) + .006]
  })
  geo.set(STEEL, [1.4, 1.1, .6], WORN)
  for (const x of [-.08, .08]) geo.slab(x - .012, -.05, .055, x + .012, -.02, .064, .003)
  geo.pop()
}

Object.assign(PROPS, alone({
  bunk(site) { // two beds in one frame, heads at -x
    const { geo, dice } = site
    const paint = dice.pick(ENAMEL)
    const usable = dice.chance(.75)
    const wool = dice.pick(WOOL)
    const farZ = .05
    const depth = 1
    const HIGH = 1.98
    geo.solid = false
    const bend = (x, y, radius) => {
      const place = [[x, 0, farZ]]
      for (let i = 0; i <= 5; i++) {
        const angle = i / 5 * Math.PI / 2
        place.push([x, y - radius + Math.sin(angle) * radius, farZ + radius - Math.cos(angle) * radius])
      }
      for (let i = 0; i <= 5; i++) {
        const angle = i / 5 * Math.PI / 2
        place.push([x, y - radius + Math.cos(angle) * radius, depth - radius + Math.sin(angle) * radius])
      }
      place.push([x, 0, depth])
      return place
    }
    for (const x of [-1.06, 1.06]) { // the ends, each one tube bent over the top
      geo.set(CERAMIC, paint, PAINTED).tube(bend(x, HIGH, .13), .021, 10)
      for (const y of [.62, 1.72]) geo.cyl([x, y, farZ], [x, y, depth], .012, .012, 8, false)
      for (const z of [.29, .525, .76]) {
        for (const [from, to] of [[.31, .62], [1.41, 1.72]]) {
          geo.cyl([x, from, z], [x, to, z], .008, .008, 6, false)
        }
      }
      geo.set(RUBBER, [.4, .38, .36], CLEAN)
      for (const z of [farZ, depth]) geo.cyl([x, 0, z], [x, .045, z], .03, .027, 10)
    }
    for (const [index, y] of [.35, 1.45].entries()) {
      geo.set(CERAMIC, paint, PAINTED)
      for (const z of [farZ + .005, depth - .005]) {
        geo.slab(-1.05, y - .115, z - .012, 1.05, y - .045, z + .012, .008)
      }
      geo.slab(-1.05, y - .1, farZ, -1.026, y - .05, depth, .006).slab(1.026, y - .1, farZ, 1.05, y - .05, depth, .006)
      // the sheet the mattress lies on
      geo.set(CERAMIC, paint.map(v => v * .8), PAINTED).slab(-1.03, y - .062, farZ, 1.03, y - .052, depth, 0)
      // straps, what the one below lay looking at
      if (index && !geo.low) {
        geo.set(STEEL, [.9, .9, .88], WORN)
        for (let index = 0; index < 9; index++) {
          const x = -.92 + index * .23
          const farY = y - .068
          geo.quad([x, farY, farZ + .02], [x + .04, farY, farZ + .02], [x + .04, farY, depth - .02], [x, farY,
            depth - .02], [0, -1, 0])
        }
      }
      bedding(geo, dice, -1.01, 1.01, y - .05, .165, .085, .965, {
        state: usable ? undefined : dice.pick(['bare', 'slept']),
        drop: index ? dice.between(.06, .1) : dice.between(.1, .22),
        colour: wool
      })
    }
    // so that nobody rolls out
    geo.set(CERAMIC, paint, PAINTED).tube(
      curve([[-1.0, 1.4, depth + .012], [-1.0, 1.66, depth + .012], [-.9, 1.76, depth + .012], [-.2, 1.77,
        depth + .012], [.32, 1.76, depth + .012], [.42, 1.66, depth + .012], [.42, 1.4, depth + .012]], 26),
      .014,
      8
    )
    for (const x of [-.52, -.05]) {
      geo.cyl([x, 1.4, depth + .012], [x, 1.768, depth + .012], .009, .009, 7, false)
    }
    {
      const HALF = .6
      const DEEP = .96
      for (const x of [HALF, DEEP]) {
        geo.tube(
          curve([[x, .02, 1.16], [x, .8, 1.1], [x, 1.5, 1.045], [x, 1.86, 1.04], [x, 1.93, 1.0], [x, 1.9, .955]], 16),
          .014,
          8
        )
      }
      geo.set(STEEL, CHROME, WORN)
      for (const y of [.3, .6, .9, 1.2]) {
        const z = 1.157 - y * .078
        geo.cyl([HALF, y, z], [DEEP, y, z], .013, .013, 8, false)
      }
      geo.set(RUBBER, [.4, .38, .36], CLEAN)
      for (const x of [HALF, DEEP]) geo.cyl([x, 0, 1.16], [x, .05, 1.157], .021, .019, 9)
    }
    // a lamp to read by, on a short neck
    for (const [y, variant] of [[.98, site.lampState(.4)], [1.88, 0]]) {
      geo.set(CERAMIC, [.86, .84, .76], PAINTED).cyl([-.86, y, .02], [-.86, y, .045], .034, .034, 14)
      geo.set(STEEL, CHROME, WORN).tube(curve([[-.86, y, .045], [-.86, y + .03, .1], [-.82, y + .01, .15]], 8), .006, 6)
      geo.push().move(-.8, y - .03, .165).rotZ(.35)
      geo.set(CERAMIC, [.86, .84, .76], PAINTED).lathe(0, 0, 0, [[.052, -.045], [.048, -.02], [.03, .03], [.016, .045],
        [0, .047]], 16)
      geo.set(LAMP, variant ? [1, .8, .52] : [.1, .095, .08], { variant }).blob(0, -.03, 0, .026, .02, .026, 10, 0)
      geo.pop()
      if (variant) site.lamp([-.76, y - .12, .22], [.8, .52, .26], variant, 2.6)
    }
    // small pictures, where he could see them lying down
    for (let i = dice.whole(1, 3), x = -.42; i--; x += dice.between(.17, .24)) {
      const width = dice.between(.045, .065)
      const y = dice.between(.9, 1.0)
      const angle = dice.between(-.05, .05)
      geo.set(PAPER, [1, .94, .82], { rust: 0, variant: dice.whole(8, 15) }).push().move(x, y, .022).rotZ(angle)
      geo.quad([-width, -width * 1.4, 0], [width, -width * 1.4, 0], [width, width * 1.4, 0], [-width, width * 1.4, 0], [
        0,
        0,
        1
      ], [0, 1, 1, 1, 1, 0, 0, 0])
      geo.pop()
    }
    // a curtain, for a little time to himself
    if (dice.chance(.6)) {
      const tint = dice.pick([[.5, .42, .28], [.34, .42, .36], [.55, .3, .22], [.36, .42, .5]])
      geo.set(STEEL, CHROME, WORN).cyl([-1.05, 1.31, depth + .03], [.55, 1.31, depth + .03], .006, .006, 6, false)
      drape(geo, -1.03, -1.03 + dice.between(.26, .42), 1.3, .4, depth + .03, dice, tint, false, 5)
    }
    // a towel over the end
    if (dice.chance(.55)) {
      const tint = dice.pick([[1.4, 1.35, 1.2], [.7, .9, .95], [1.1, .7, .5]])
      const turn = dice.between(.34, .5)
      const width = dice.between(.2, .28)
      const firstVertex = geo.vertexCount
      geo.set(FABRIC, tint, CLEAN)
      const surfaceAt = (u, v) => {
        const place = (v - .5) * 2
        const across = Math.abs(place)
        return [1.06 + Math.sign(place) * (.02 + .006 * Math.sin(u * 8)) * Math.min(1, across * 8),
          1.74 - across * .34 * (place > 0 ? 1 : .8) + (across < .06 ? .003 : 0),
          turn + u * width + .006 * Math.sin(across * 7)]
      }
      geo.sheet(8, 16, surfaceAt).sheet(8, 16, (u, v) => {
        const pos = surfaceAt(1 - u, v)
        return [pos[0] * .9995, pos[1] - .002, pos[2]]
      }).weave(firstVertex, 1, 2.4)
    }
    if (dice.chance(.6)) {
      const tint = dice.pick([[.2, .15, .1], [.12, .12, .13], [.3, .2, .12]])
      const z = dice.between(1.12, 1.2)
      shoe(geo, .12, 0, z, tint, dice.between(-.3, .3))
      shoe(geo, .25, 0, z + dice.between(-.03, .03), tint, dice.between(-.3, .3))
    }
    geo.solid = true
    geo.hit(0, .25, .52, 2.16, .5, 1)
    geo.hit(0, 1.55, .52, 2.16, .4, 1)
    if (usable) {
      site.use('bed', [0, .55, .6])
      site.use('search', [.78, .45, .95], { what: 'bunk' })
    }
    if (dice.chance(.4)) site.surf([.7, .51, .6])
  },
  pegs(site) { // a board of hooks, a shelf over it and a bench to sit on while tying a lace
    const { geo, dice } = site
    const width = .86
    const wood = dice.pick([[1.2, .95, .68], [.95, .7, .48], [1.35, 1.15, .85]])
    const worn = { rust: .1, grow: .08 }
    geo.solid = false
    geo.set(TIMBER, wood, worn).slab(-width, 1.56, .02, width, 1.7, .042, .006).slab(-width, 1.84, .02, width, 1.866,
      .3, .006).slab(-width, .42, .04, width, .452, .4, .01).slab(-width + .04, .13, .06, width - .04, .15, .36, .005)
    for (const x of [-width + .05, 0, width - .05]) {
      geo.slab(x - .014, 0, .06, x + .014, .42, .36, .004)
      geo.set(STEEL, [.7, .7, .7], WORN).tube([[x, 1.62, .046], [x, 1.8, .06], [x, 1.838, .24]], .007, 6)
      geo.set(TIMBER, wood, worn)
    }
    const PEGS = [-.7, -.42, -.14, .14, .42, .7]
    for (const x of PEGS) {
      geo.set(STEEL, [1.5, 1.15, .6], WORN).slab(x - .013, 1.59, .042, x + .013, 1.67, .047, .002)
      for (const [y, amount, up] of [[1.605, .055, .03], [1.65, .08, .045]]) {
        geo.tube(
          curve([[x, y, .046], [x, y - .008, .046 + amount * .6], [x, y + .004, .046 + amount], [x, y + up,
            .05 + amount]], 8),
          .0048,
          6
        ).blob(x, y + up, .05 + amount, .008, .008, .008, 8, 0)
      }
    }
    const take = dice.shuffle(PEGS.slice(1, 5)).slice(0, dice.whole(2, 3))
    take.forEach((x, i) => {
      if (take.some((peg, index) => index < i && Math.abs(peg - x) < .3) && dice.chance(.6)) return
      const color = dice.pick(COAT).map(v => v * dice.between(.9, 1.15))
      geo.push().move(x, 1.6, .1).rotZ(dice.between(-.03, .03))
      coat(geo, dice, color, dice.between(.62, .9))
      geo.pop()
    })
    if (dice.chance(.6)) {
      geo.push().move(-.7, 1.6, .06)
      scarf(geo, dice, dice.pick([[.7, .25, .2], [.3, .42, .5], [.8, .62, .25], [.35, .45, .32]]))
      geo.pop()
    }
    if (dice.chance(.55)) {
      geo.push().move(.7, 1.6, .06)
      satchel(geo, dice)
      geo.pop()
    }
    // a cap
    if (dice.chance(.6)) {
      const x = dice.between(-.6, -.2)
      const tint = dice.pick([[.24, .3, .34], [.4, .33, .2], [.3, .22, .18]])
      geo.set(FABRIC, tint, CLEAN)
      body(geo, x, 1.866, .17, [[0, .1, .1, 0], [.012, .108, .11, 0], [.05, .1, .1, 0], [.085, .085, .088, 0], [.1, .05,
        .055, 0], [.102, 0, 0, 0]], 20)
      body(geo, x, 1.868, .17, [[0, 0, 0, .06], [0, .075, .055, .085], [.012, .07, .05, .083], [.014, 0, 0, .06]], 16)
    }
    if (dice.chance(.7)) {
      geo.push().move(.42, 1.867, .165)
      suitcase(geo, dice, dice.between(.42, .52), .16, .24, dice.pick([[.42, .26, .15], [.3, .33, .28], [.5, .42, .3]]))
      geo.pop()
    }
    for (const x of [-.62, -.32, .22, .52]) {
      if (dice.chance(.65)) {
        const tint = dice.pick([[.2, .15, .1], [.12, .12, .13], [.34, .22, .13], [.4, .4, .38]])
        const y = dice.chance(.6) ? .15 : 0
        for (const width of [-.06, .06])
          shoe(geo, x + width, y, .22 + dice.between(-.012, .012), tint, dice.between(-.06, .06))
      }
    }
    geo.solid = true
    geo.hit(0, .22, .22, width * 2, .44, .38)
    geo.hit(0, 1.35, .13, width * 2, 1.05, .22)
    if (dice.chance(.5)) site.surf([dice.between(-.5, .5), .455, .22])
    site.use('look', [0, 1.5, .2], { what: 'pegs', label: 'Coats' })
  }
}))
