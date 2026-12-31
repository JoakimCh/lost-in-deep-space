// Paperwork: filing cabinets full of folders, the board where the watches were planned, and a typewriter with a sheet
// still in it.
import { MATERIAL, BLANK, curve } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { text } from './signs.js'
import { MIDDLE } from './middle.js'
import { screen, keys } from './props.js'
import { carton } from './carton.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, TIMBER, RUBBER, PAPER, LAMP, FABRIC } = MATERIAL
const PAINTED = { rust: .28, grow: .12, variant: 4 }
const SMOOTH = { rust: 0, grow: .03, variant: 2 }
const WORN = { rust: .25, grow: .03 }
const CLEAN = { rust: 0, grow: .04 }
const SHEET = { rust: 0, grow: .03, variant: BLANK }
const TAU = Math.PI * 2
const CHROME = [1.45, 1.45, 1.42]
const BRASS = [1.4, 1.05, .5]
const PAINT = [[.4, .46, .4], [.62, .6, .5], [.36, .42, .47], [.5, .46, .38]]
const CARD = [[.86, .72, .42], [.78, .5, .36], [.5, .66, .56], [.55, .62, .74], [.88, .84, .7]]

const put = (geo, x, y, z, yaw, roll) => {
  geo.push().move(x, y, z).rotY(yaw)
  roll()
  geo.pop()
}

function folder(geo, dice, width, height, depth, tint) { // lying down, papers looking out on one side
  geo.set(CERAMIC, tint, { ...SMOOTH, variant: 4 }).slab(-width / 2, 0, -depth / 2, width / 2, .0018, depth / 2, 0)
    .slab(-width / 2, height - .0018, -depth / 2, width / 2, height, depth / 2, 0).slab(-width / 2 - .001, 0,
      -depth / 2, -width / 2 + .002, height, depth / 2, 0)
  geo.set(PAPER, [1, .96, .86], SHEET).slab(-width / 2 + .003, .002, -depth / 2 + .006,
    width / 2 - .004 + dice.between(-.002, .006), height - .002, depth / 2 - .006, 0)
}

const pile = (geo, dice, count) => {
  let y = 0
  for (let i = 0; i < count; i++) {
    const height = dice.between(.01, .032)
    geo.push().move(dice.between(-.01, .01), y, dice.between(-.01, .01)).rotY(dice.between(-.14, .14))
    folder(geo, dice, .235, height, .32, dice.pick(CARD))
    geo.pop()
    y += height
  }
  return y
}

function typewriter(geo, dice) { // .4 wide, its keys towards +z
  const tint = dice.pick([[.13, .2, .19], [.08, .08, .09], [.42, .16, .12], [.62, .62, .54]])
  geo.set(CERAMIC, tint, PAINTED)
  // the case, folded out of one plate
  const place = [[-.17, .012], [-.17, .125], [-.13, .152], [-.03, .152], [.02, .128], [.045, .085], [.17, .045], [.182,
    .03], [.182, .012]]
  const WIDE = .185
  for (let i = 0; i < place.length - 1; i++) {
    const [z0, y0] = place[i]
    const [z1, y1] = place[i + 1]
    geo.quad([-WIDE, y1, z1], [WIDE, y1, z1], [WIDE, y0, z0], [-WIDE, y0, z0], null)
  }
  for (const side of [-1, 1]) {
    for (let i = 1; i < place.length - 1; i++) {
      const angle = [side * WIDE, place[0][1], place[0][0]]
      const corner = [side * WIDE, place[i][1], place[i][0]]
      const nextCorner = [side * WIDE, place[i + 1][1], place[i + 1][0]]
      geo.quad(...(side > 0 ? [angle, corner, nextCorner, nextCorner] : [angle, nextCorner, corner, corner]), [side, 0,
        0])
    }
  }
  // the type bars in their basket
  geo.set(CERAMIC, [.03, .03, .03], SMOOTH).quad([-.075, .1535, -.055], [.075, .1535, -.055], [.075, .1535, -.115], [
    -.075,
    .1535,
    -.115
  ], [0, 1, 0])
  geo.set(STEEL, CHROME, WORN)
  for (let i = 0; i < 13; i++) {
    const angle = (i - 6) * .16
    geo.cyl([Math.sin(angle) * .02, .154, -.06 - Math.cos(angle) * .02], [Math.sin(angle) * .06, .157,
      -.05 - Math.cos(angle) * .058], .0012, .0012, 4, false)
  }
  for (const side of [-1, 1]) {
    geo.set(CERAMIC, [.05, .05, .05], SMOOTH).cyl([side * .115, .15, -.08], [side * .115, .16, -.08], .034, .034, 18)
    geo.set(STEEL, CHROME, WORN).cyl([side * .115, .16, -.08], [side * .115, .165, -.08], .008, .008, 8)
  }
  const slope = -Math.atan2(.04, .125)
  const row = (j, count, x0) => {
    for (let i = 0; i < count; i++) {
      const z = .062 + j * .027
      const y = .094 - j * .0088
      const x = x0 + i * .0272
      geo.set(STEEL, [.7, .7, .7], WORN).cyl([x, y - .02, z], [x, y - .001, z], .0025, .0025, 4, false)
      geo.set(CERAMIC, [.88, .85, .74], SMOOTH).cyl([x, y, z], [x, y + .005, z + .0012], .0105, .0098, 10)
    }
  }
  row(0, 11, -.138)
  row(1, 11, -.131)
  row(2, 10, -.122)
  geo.set(CERAMIC, [.1, .1, .1], SMOOTH).slab(-.09, .06, .145, .09, .067, .158, .003)
  geo.set(CERAMIC, tint.map(v => v * .55), PAINTED).quad([-.165, .083, .052], [-.165, .0505, .162], [.165, .0505, .162],
    [.165, .083, .052], [0, .95, .3])
  // the carriage, pushed as far as the last line got
  const farX = dice.between(-.05, .03)
  geo.push().move(farX, 0, 0)
  geo.set(RUBBER, [.16, .16, .16], CLEAN).cyl([-.19, .178, -.125], [.19, .178, -.125], .021, .021, 18)
  geo.set(CERAMIC, [.06, .06, .06], SMOOTH)
  for (const side of [-1, 1]) {
    geo.cyl([side * .19, .178, -.125], [side * .222, .178, -.125], .018, .021, 14)
  }
  geo.set(STEEL, CHROME, WORN).slab(-.2, .155, -.165, .2, .163, -.095, .002).slab(-.19, .2, -.112, .19, .204, -.107, 0)
    .tube(
      curve([[-.2, .17, -.11], [-.225, .175, -.08], [-.24, .185, -.02]], 8),
      .004,
      6
    )
  {
    const vertexStart = geo.vertexCount
    geo.set(PAPER, [1, .97, .88], { rust: 0, grow: .02, variant: dice.pick([0, 1, 1]) })
    const y1 = .1
    const surfaceAt = (u, v) => {
      const angle = -.5 + v * 2.2
      return v < .35
        ? [(u - .5) * 2 * y1, .178 + Math.sin(-.2 + v * 5) * .0225, -.125 + Math.cos(-.2 + v * 5) * .0225]
        : [(u - .5) * 2 * y1, .2 + (v - .35) * .27, -.126 - (v - .35) * .09 - (v - .35) ** 2 * .06]
    }
    geo.sheet(4, 12, surfaceAt)
    const vertexCount = geo.vertexCount
    geo.sheet(4, 12, (u, v) => {
      const pos = surfaceAt(1 - u, v)
      return [pos[0], pos[1], pos[2] - .0006]
    })
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++)
      geo.uv[firstVertex * 2 + 1] = 1 - geo.uv[firstVertex * 2 + 1]
  }
  geo.pop()
}

function lamp(geo, variant, side) { // brass foot, green glass
  geo.set(STEEL, BRASS, WORN).lathe(0, 0, 0, [[.085, 0], [.085, .01], [.03, .02], [.012, .035], [.009, .2], [.012, .3],
    [0, .31]], 20).tube(curve([[0, .29, 0], [0, .345, .01], [0, .35, .05]], 8), .006, 6)
  geo.set(CERAMIC, variant ? [.1, .5, .26] : [.05, .26, .15], SMOOTH)
  const surfaceAt = (u, v) => {
    const angle = -.25 + v * 2.6
    const x = (.5 - u) * .27
    return [x, .315 + Math.sin(angle) * .052, .062 - Math.cos(angle) * .068]
  }
  geo.sheet(4, 9, surfaceAt).sheet(4, 9, (u, v) => {
    const pos = surfaceAt(1 - u, v)
    return [pos[0], pos[1] - .002, pos[2]]
  })
  geo.set(LAMP, variant ? [1, .8, .5] : [.1, .1, .08], { ...CLEAN, variant }).cyl([-.09, .328, .062], [.09, .328, .062],
    .011, .011, 10)
}

Object.assign(PROPS, alone({
  cooler(site) { // where everybody stood and talked: the water, the paper cups, the bin
    const { geo, dice } = site
    const x = dice.between(-.3, .3)
    const z = .24
    const full = dice.chance(.3) ? dice.between(.1, .3) : 0
    const tint = dice.pick([[.82, .8, .72], [.6, .66, .62], [.72, .62, .46]])
    geo.solid = false
    geo.push().move(x, 0, 0)
    geo.set(CERAMIC, tint, PAINTED).slab(-.16, .03, .06, .16, .98, .4, .014)
    geo.set(CERAMIC, tint.map(v => v * .4), PAINTED).slab(-.14, 0, .08, .14, .03, .37, 0).slab(-.11, .62, .392, .11,
      .84, .4015, .002)
    geo.set(STEEL, CHROME, WORN).slab(-.1, .6, .39, .1, .612, .47, .002)
    for (let i = 0; i < 6; i++) {
      geo.slab(-.085 + i * .032, .612, .41, -.075 + i * .032, .614, .462, 0)
    }
    for (const side of [-1, 1]) {
      geo.set(STEEL, CHROME, WORN).cyl([side * .055, .79, .395], [side * .055, .79, .44], .011, .011, 10).cyl([
        side * .055,
        .79,
        .434
      ], [side * .055, .76, .434], .009, .008, 10)
      geo.set(CERAMIC, side < 0 ? [.12, .3, .62] : [.72, .12, .08], SMOOTH).slab(side * .055 - .013, .795, .415,
        side * .055 + .013, .815, .452, .003)
    }
    // the bottle upside down in its collar, with rings pressed into it
    const turned = (rows, stepsU = 28) => {
      for (let i = 0; i + 1 < rows.length; i++) {
        const [radius0, y0] = rows[i]
        const [radius1, y1] = rows[i + 1]
        geo.sheet(stepsU, 1, (u, v) => {
          const radius = radius0 + (radius1 - radius0) * v
          const angle = u * TAU
          return [Math.sin(angle) * radius, y0 + (y1 - y0) * v, z + Math.cos(angle) * radius]
        })
      }
    }
    geo.set(CERAMIC, tint.map(v => v * .85), PAINTED)
    turned([[.1, .97], [.1, 1.0], [.07, 1.012], [.045, 1.0]])
    geo.set(CERAMIC, [.3, .46, .56], SMOOTH)
    turned([[.03, 1.0], [.034, 1.045], [.1, 1.09], [.128, 1.13], [.13, 1.19], [.123, 1.2], [.13, 1.21], [.13, 1.28], [
      .123,
      1.29
    ], [.13, 1.3], [.13, 1.36], [.118, 1.385], [.001, 1.39]])
    if (full) {
      geo.set(CERAMIC, [.12, .27, .36], SMOOTH)
      turned([[.129, 1.13], [.1312, 1.135], [.1312, 1.13 + full * .75]])
    }
    // cups in their tube on its side, two that missed the bin
    geo.set(CERAMIC, [.75, .75, .72], PAINTED).slab(-.215, .72, .2, -.16, .73, .28, 0)
    geo.set(CERAMIC, [.62, .68, .68], SMOOTH)
    for (const [amount, y0, y1] of [[.036, .72, 1.12]]) {
      const middle = [-.2, 0, .24]
      geo.sheet(16, 1, (u, v) => {
        const angle = .7 + u * 4.9
        return [middle[0] + Math.sin(angle) * amount, y0 + (y1 - y0) * v, middle[2] + Math.cos(angle) * amount]
      })
    }
    const cup = () => {
      geo.set(PAPER, [1, .98, .92], SHEET)
      geo.sheet(16, 1, (u, v) => {
        const angle = u * TAU
        const radius = .022 + .011 * v
        return [Math.sin(angle) * radius, v * .075, Math.cos(angle) * radius]
      }).sheet(16, 1, (u, v) => {
        const angle = -u * TAU
        const radius = .0215 + .011 * v
        return [Math.sin(angle) * radius, v * .075, Math.cos(angle) * radius]
      }).sheet(16, 1, (u, v) => {
        const angle = u * TAU
        return [Math.sin(angle) * .022 * (1 - v), .003, Math.cos(angle) * .022 * (1 - v)]
      })
    }
    for (let i = dice.whole(2, 7); i--;) put(geo, -.2, .705 + i * .012, .24, 0, cup)
    geo.push().move(.36, 0, .24)
    geo.set(CERAMIC, dice.pick([[.3, .34, .34], [.5, .3, .2], [.4, .46, .36]]), PAINTED)
    const bin = [[.095, .004], [.125, .3], [.119, .3], [.09, .014], [.001, .014]]
    for (let i = 0; i + 1 < bin.length; i++) {
      geo.sheet(24, 1, (u, v) => {
        const radius = bin[i][0] + (bin[i + 1][0] - bin[i][0]) * v
        const angle = u * TAU
        return [Math.sin(angle) * radius, bin[i][1] + (bin[i + 1][1] - bin[i][1]) * v, Math.cos(angle) * radius]
      })
    }
    for (let i = dice.whole(2, 6); i--;) {
      geo.push().move(dice.between(-.05, .05), .1 + i * .03, dice.between(-.05, .05)).rotX(dice.between(0, 3)).rotZ(
        dice.between(0, 3)
      )
      cup()
      geo.pop()
    }
    geo.pop()
    for (let i = dice.whole(0, 2); i--;) {
      geo.push().move(.36 + dice.between(-.2, .2), .034, .5 + dice.between(0, .2)).rotY(dice.between(0, 6)).rotZ(
        Math.PI / 2
      )
      cup()
      geo.pop()
    }
    geo.pop()
    geo.solid = true
    geo.hit(x, .7, .23, .32, 1.4, .34)
    geo.hit(x + .36, .15, .24, .24, .3, .24)
    if (full) site.hold?.('water', x, 1.1 + full / 2, z, .27, full + .1, .27, { full: 1 })
    site.use('look', [x, 1, .42], { what: 'cooler', label: 'The water cooler' })
  },
  filing(site) { // four in a row, four drawers each
    const { geo, dice } = site
    const tint = dice.pick(PAINT)
    const cabinets = site.width <= 4 && site.depth <= 4 ? 3 : 4
    const wide = .47
    const fullDepth = .58
    const fullHeight = 1.32
    geo.solid = false
    for (let index = 0; index < cabinets; index++) {
      const x = (index - (cabinets - 1) / 2) * (wide + .012)
      const paint = dice.chance(.2) ? dice.pick(PAINT) : tint
      const width = wide / 2
      geo.set(CERAMIC, paint, PAINTED).slab(x - width, .05, .02, x - width + .014, fullHeight, fullDepth, .004).slab(
        x + width - .014,
        .05,
        .02,
        x + width,
        fullHeight,
        fullDepth,
        .004
      ).slab(x - width, fullHeight - .016, .02, x + width, fullHeight, fullDepth, .005).slab(x - width, .05, .02,
        x + width, .066, fullDepth, .003)
      geo.set(CERAMIC, paint.map(v => v * .45), PAINTED).slab(x - width + .01, .06, .022, x + width - .01,
        fullHeight - .01, .03, 0).slab(
          x - width + .02,
          0,
          .05,
          x + width - .02,
          .055,
          fullDepth - .04,
          0
        )
      const height = (fullHeight - .085) / 4
      for (let i = 0; i < 4; i++) {
        const y = .068 + i * height
        const depth = dice.chance(.1) ? dice.between(.05, .3) : 0
        const deep = fullDepth - .05
        const tabs = dice.whole(5, 9)
        const colors = [dice.pick(CARD), dice.pick(CARD)]
        const id = site.part([x, y + height / 2, fullDepth + depth], 'slide', () => {
          geo.push().move(x, y, fullDepth + depth)
          geo.set(CERAMIC, paint, PAINTED).slab(-width + .017, .003, -.018, width - .017, height - .004, .006, .004)
          geo.set(CERAMIC, paint.map(v => v * .7), PAINTED).slab(-width + .03, .008, -deep, width - .03, .014, -.016, 0)
            .slab(-width + .03, .008, -deep, -width + .036, .15, -.016, 0).slab(width - .036, .008, -deep, width - .03,
              .15, -.016, 0).slab(-width + .03, .008, -deep, width - .03, .15, -deep + .006, 0)
          for (let j = 0; j < tabs; j++) {
            const z = -.05 - j * (deep - .1) / tabs
            const length = .012 + (j % 3) * .003
            geo.set(CERAMIC, colors[j & 1], { ...SMOOTH, variant: 4 }).slab(-width + .045, .016, z - length,
              width - .045, .232, z, 0)
            const farX = -width + .06 + (j % 4) * .085
            geo.set(PAPER, [1, .96, .86], SHEET).quad([farX, .232, z], [farX + .07, .232, z], [farX + .07, .247, z], [
              farX,
              .247,
              z
            ], [0, 0, 1])
          }
          geo.set(STEEL, CHROME, WORN).slab(-.05, height - .115, .006, .05, height - .108, .012, 0).slab(-.05,
            height - .068, .006, .05, height - .061, .012, 0)
          geo.set(PAPER, [1, .95, .8], SHEET).slab(-.048, height - .108, .006, .048, height - .068, .0085, 0)
          geo.set(CERAMIC, [.1, .1, .16], SMOOTH)
          for (let j = 0; j < 2; j++) {
            geo.slab(-.038, height - .083 - j * .013, .0086, -.038 + .03 + ((i * 7 + index * 5 + j * 3) % 5) * .009,
              height - .08 - j * .013, .0089, 0)
          }
          geo.set(STEEL, CHROME, WORN).slab(-.055, height - .17, .006, -.046, height - .155, .03, .002).slab(.046,
            height - .17, .006, .055, height - .155, .03, .002).slab(-.055, height - .17, .024, .055, height - .152,
              .031, .003)
          if (i === 3) geo.cyl([width - .055, height - .06, .006], [width - .055, height - .06, .014], .011, .01, 12)
          geo.pop()
        }, { slide: [0, 0, .4 - depth], at: [x, y + height / 2, fullDepth + depth + .04], name: 'drawer' })
        if (i === 1 || dice.chance(.3)) site.stash([x, y + .05, .4 + depth], id)
      }
    }
    // ring binders, or a plant that got out of its pot
    const top = [-.7, -.25, .22, .68].slice(0, cabinets)
    for (const x of top) {
      const roll = dice.random()
      if (roll < .45) {
        put(geo, x, fullHeight, .3, dice.between(-.2, .2) + Math.PI, () => pile(geo, dice, dice.whole(2, 6)))
      } else if (roll < .65) {
        put(geo, x, fullHeight, .28, dice.between(-.1, .1), () => {
          for (let i = 0; i < 4; i++) {
            const color = dice.pick(CARD).map(v => v * .7)
            geo.set(CERAMIC, color, PAINTED).slab(-.16 + i * .078, 0, -.13, -.088 + i * .078, .31, .13, .003)
            geo.set(PAPER, [1, .95, .8], SHEET).slab(-.15 + i * .078, .19, .13, -.098 + i * .078, .26, .1312, 0)
            geo.set(STEEL, CHROME, WORN).cyl([-.124 + i * .078, .07, .13], [-.124 + i * .078, .07, .133], .012, .012,
              12)
          }
        })
      } else if (roll < .8 && site.plant) site.plant([x, fullHeight + .01, .3], .2, 'fern')
    }
    site.front?.(0, fullDepth + .03, cabinets * wide, .55)
    geo.solid = true
    geo.hit(0, fullHeight / 2, fullDepth / 2, cabinets * (wide + .012), fullHeight, fullDepth)
    site.surf([top[cabinets - 1] - .02, fullHeight + .005, .46])
    site.use('look', [0, 1, .6], { what: 'filing', label: 'Files' })
  },
  // the watches, week after week: a coloured card in a slot for everybody
  planner(site) {
    site.hold?.('books', 0, 1.5, .03, 1.8, 1, .1)
    const { geo, dice } = site
    const fullWidth = .92
    const rise = .98
    const tall = 1.92
    const tint = dice.pick([[.42, .48, .44], [.55, .5, .4], [.36, .42, .5]])
    geo.solid = false
    geo.set(CERAMIC, tint.map(v => v * .55), PAINTED).slab(-fullWidth, rise, .015, fullWidth, tall, .028, .002)
    geo.set(CERAMIC, tint, PAINTED).slab(-fullWidth - .025, rise - .025, .01, fullWidth + .025, rise, .045, .004).slab(
      -fullWidth - .025,
      tall,
      .01,
      fullWidth + .025,
      tall + .025,
      .045,
      .004
    ).slab(-fullWidth - .025, rise, .01, -fullWidth, tall, .045, .004).slab(fullWidth, rise, .01, fullWidth + .025,
      tall, .045, .004)
    geo.slab(-.4, tall + .02, .012, .4, tall + .135, .045, .005)
    const cols = 7
    const rows = 13
    const width = fullWidth * 2 / cols
    const height = (tall - rise - .1) / rows
    text(geo, dice.pick(['WATCHES', 'WHO DOES WHAT', 'ROTA']), 0, tall + .078, .047, .07, [.72, .68, .56], { ink: 1 })
    for (let i = 0; i < cols; i++) {
      const x0 = -fullWidth + i * width
      geo.set(CERAMIC, tint.map(v => v * .8), PAINTED).slab(x0 + .004, rise + .004, .028, x0 + width - .004,
        tall - .085, .032, 0)
      geo.set(CERAMIC, tint.map(v => v * 1.25), PAINTED)
      for (let j = 0; j < rows; j++) {
        const y = rise + .008 + j * height
        geo.quad([x0 + .008, y, .046], [x0 + width - .008, y, .046], [x0 + width - .008, y + height * .42, .041], [
          x0 + .008,
          y + height * .42,
          .041
        ], null).quad([x0 + .008, y, .032], [x0 + width - .008, y, .032], [x0 + width - .008, y, .046], [
          x0 + .008,
          y,
          .046
        ], [0, -1, 0])
      }
      geo.set(PAPER, [1, .95, .82], SHEET).slab(x0 + .012, tall - .075, .028, x0 + width - .012, tall - .015, .0305, 0)
      text(geo, i ? 'WATCH ' + i : 'OFF', x0 + width / 2, tall - .045, .031, .03, [.8, .76, .64], { ink: 1, pad: 0 })
      // each name is only a line: whoever they were, it says little now
      let on = i ? dice.between(.35, .95) : dice.between(.1, .5)
      const tone = dice.pick(CARD)
      for (let j = rows - 1; j >= 0; j--) {
        if (!dice.chance(on)) continue
        const y = rise + .008 + j * height
        const col = dice.chance(.75) ? tone : dice.pick(CARD)
        const angle = dice.chance(.06) ? dice.between(-.12, .12) : 0
        geo.push().move(x0 + width / 2, y + height * .3, .0375).rotZ(angle)
        geo.set(PAPER, col.map(v => v * 1.15), SHEET).slab(-width / 2 + .018, 0, 0, width / 2 - .018, height * .72,
          .0016, 0)
        geo.set(CERAMIC, [.1, .1, .15], SMOOTH)
        const list = dice.between(.05, .15)
        geo.quad([-width / 2 + .028, height * .42, .0019], [-width / 2 + .028 + list, height * .42, .0019], [
          -width / 2 + .028 + list,
          height * .5,
          .0019
        ], [-width / 2 + .028, height * .5, .0019], [0, 0, 1])
        geo.pop()
      }
    }
    geo.set(TIMBER, [1.1, .85, .58], { rust: 0, grow: .08 }).slab(-.5, .8, .02, .5, .822, .17, .005)
    for (const width of [-.4, .4]) geo.slab(width - .01, .7, .02, width + .01, .8, .14, .002)
    put(geo, -.25, .822, .095, .1, () => {
      geo.set(CERAMIC, [.5, .36, .22], PAINTED).slab(-.13, 0, -.05, .13, .012, .05, .002).slab(-.13, 0, -.05, .13, .07,
        -.044, 0).slab(-.13, 0, .044, .13, .055, .05, 0).slab(-.13, 0, -.05, -.124, .06, .05, 0).slab(.124, 0, -.05,
          .13, .06, .05, 0)
      for (let i = 0; i < 7; i++) {
        geo.set(PAPER, dice.pick(CARD), SHEET).slab(-.115 + i * .03, .012, -.04, -.093 + i * .03,
          .075 + dice.between(0, .012), .04, 0)
      }
    })
    geo.set(CERAMIC, [.75, .14, .08], SMOOTH).cyl([.1, .828, .08], [.24, .828, .1], .0055, .0055, 8)
    site.front?.(0, .2, 1.2, .6)
    geo.solid = true
    geo.hit(0, 1.51, .03, fullWidth * 2 + .06, 1.12, .05)
    geo.hit(0, .81, .09, 1, .03, .16)
    site.surf([.36, .825, .1])
    site.use('look', [0, 1.45, .1], { what: 'planner', label: 'The rota' })
  },
  typist(site) { // a desk somebody wrote at
    const { geo, dice } = site
    const tint = dice.pick([[1.1, .85, .6], [.9, .66, .45], [1.3, 1.1, .82]])
    const clean = { rust: 0, grow: .06 }
    const fullWidth = .8
    const depth = .72
    const on = site.lampState(.55)
    const drawerSide = dice.chance(.5) ? 1 : -1
    geo.solid = false
    geo.set(TIMBER, tint, clean).slab(-fullWidth, .72, .03, fullWidth, .75, .03 + depth, .008)
    const width = drawerSide > 0 ? .36 : -.76
    geo.slab(width, .1, .06, width + .4, .72, depth - .02, .005)
    geo.set(TIMBER, tint.map(v => v * .8), clean).slab(width + .02, .02, .09, width + .38, .1, depth - .05, 0).slab(
      -drawerSide * .76 - .02,
      0,
      .06,
      -drawerSide * .76 + .02,
      .72,
      depth - .02,
      .005
    ).slab(-.74, .36, .07, .74, .72, .085, .002)
    for (let i = 0; i < 3; i++) {
      const y = .115 + [0, .24, .44][i]
      const height = [.23, .19, .155][i]
      const x = width + .2
      const opened = dice.chance(.15) ? dice.between(.05, .16) : 0
      const z = depth - .02 + opened
      const id = site.part([x, y + height / 2, z], 'slide', () => {
        geo.push().move(x, y, z)
        geo.set(TIMBER, tint, clean).slab(-.188, .003, 0, .188, height - .004, .018, .004)
        geo.set(TIMBER, tint.map(v => v * .7), clean).slab(-.17, .015, -.5, .17, .022, 0, 0).slab(-.17, .015, -.5,
          -.163, height - .05, 0, 0).slab(.163, .015, -.5, .17, height - .05, 0, 0).slab(-.17, .015, -.5, .17,
            height - .05, -.493, 0)
        geo.set(PAPER, [1, .96, .86], SHEET).slab(-.12, .022, -.36, .1, .034, -.06, 0)
        geo.set(STEEL, BRASS, WORN).slab(-.045, height * .55, .018, .045, height * .55 + .012, .036, .003)
        geo.pop()
      }, { slide: [0, 0, .32 - opened], at: [x, y + height / 2, z + .03], name: 'drawer' })
      if (i !== 2) site.stash([x, y + .05, .4 + opened], id)
    }
    put(geo, -drawerSide * .18, .752, .42, dice.between(-.05, .05), () => typewriter(geo, dice))
    put(geo, drawerSide * .62, .75, .2, -drawerSide * .5, () => lamp(geo, on))
    if (on) site.lamp([drawerSide * .56, 1.0, .34], [1, .72, .38], on, 3.4)
    // in and out
    put(geo, drawerSide * .5, .75, .55, dice.between(-.12, .12) + (drawerSide > 0 ? 0 : Math.PI),
      () => pile(geo, dice, dice.whole(1, 3)))
    put(geo, -drawerSide * .62, .75, .3, 0, () => {
      geo.set(STEEL, [.5, .5, .5], WORN)
      for (const y of [.012, .1]) {
        geo.slab(-.125, y, -.17, .125, y + .004, .17, 0).slab(-.125, y, -.17, -.121, y + .035, .17, 0).slab(.121, y,
          -.17, .125, y + .035, .17, 0).slab(-.125, y, -.17, .125, y + .035, -.166, 0)
        geo.set(PAPER, [1, .96, .85], SHEET).slab(-.105, y + .004, -.15, .105, y + .008 + dice.between(.002, .02), .15,
          0)
        geo.set(STEEL, [.5, .5, .5], WORN)
      }
      for (const x of [-.123, .123]) {
        for (const z of [-.168, .168]) geo.cyl([x, 0, z], [x, .1, z], .003, .003, 5, false)
      }
    })
    put(geo, drawerSide * .3, .75, .24, 0, () => {
      geo.set(CERAMIC, dice.pick([[.8, .78, .7], [.3, .42, .5], [.62, .3, .2]]), SMOOTH).lathe(0, 0, 0, [[.03, 0], [
        .034,
        .006
      ], [
        .034,
        .09
      ], [.031, .09], [.03, .012], [0, .01]], 18)
      for (let i = 0; i < 4; i++) {
        const angle = dice.between(0, TAU)
        const slot = [.02, .075 + dice.between(.05, .09)]
        geo.set(CERAMIC, dice.pick([[.8, .6, .12], [.75, .14, .08], [.12, .16, .4], [.1, .1, .1]]), SMOOTH).cyl([
          Math.cos(angle) * .006,
          .014,
          Math.sin(angle) * .006
        ], [Math.cos(angle) * .03, slot[1], Math.sin(angle) * .03], .0034, .0034, 6)
      }
    })
    // sheets that did not turn out well
    {
      const x = dice.between(-.14, .1)
      const z = .69
      geo.set(PAPER, [1, .95, .84], SHEET)
      for (let i = 0; i < 3; i++) {
        geo.push().move(-drawerSide * .18 + dice.between(-.3, .3), .004 + i * .0004, 1.25 + dice.between(-.25, .15))
          .rotY(
            dice.between(0, 6)
          )
        geo.slab(-.1, 0, -.14, .1, .001, .14, 0)
        geo.pop()
      }
    }
    geo.solid = true
    geo.hit(0, .735, .03 + depth / 2, fullWidth * 2, .05, depth)
    geo.hit(width + .2, .36, .37, .4, .72, .64)
    geo.hit(-drawerSide * .76, .36, .37, .04, .72, .64)
    site.surf([drawerSide * .15, .755, .62])
    site.use('look', [-drawerSide * .18, .95, .5], { what: 'typist', label: 'The typewriter' })
    PROPS.chair(site, -drawerSide * .18 + dice.between(-.1, .1), 1.12)
  }
}))

const NAMES = ['M. ODA', 'R. VANCE', 'I. SOLBERG', 'T. ABARA', 'L. QUINN', 'J. MORENO', 'K. LIND', 'S. HADDAD',
  'P. NOVAK', 'E. TANAKA']

function tray(geo, dice) {
  for (const y of [.012, .1]) {
    geo.set(STEEL, [.5, .5, .5], WORN).slab(-.125, y, -.17, .125, y + .004, .17, 0).slab(-.125, y, -.17, -.121,
      y + .035, .17, 0).slab(.121, y, -.17, .125, y + .035, .17, 0).slab(-.125, y, -.17, .125, y + .035, -.166, 0)
    geo.set(PAPER, [1, .96, .85], SHEET).slab(-.105, y + .004, -.15, .105, y + .008 + dice.between(.002, .02), .15, 0)
  }
  geo.set(STEEL, [.5, .5, .5], WORN)
  for (const x of [-.123, .123]) {
    for (const z of [-.168, .168]) geo.cyl([x, 0, z], [x, .1, z], .003, .003, 5, false)
  }
}

function pens(geo, dice) {
  geo.set(CERAMIC, dice.pick([[.8, .78, .7], [.3, .42, .5], [.62, .3, .2]]), SMOOTH).lathe(0, 0, 0, [[.03, 0], [.034,
    .006], [
    .034,
    .09
  ], [.031, .09], [.03, .012], [0, .01]], 18)
  for (let i = 0; i < 4; i++) {
    const angle = dice.between(0, TAU)
    geo.set(CERAMIC, dice.pick([[.8, .6, .12], [.75, .14, .08], [.12, .16, .4], [.1, .1, .1]]), SMOOTH).cyl([
      Math.cos(angle) * .006,
      .014,
      Math.sin(angle) * .006
    ], [Math.cos(angle) * .03, dice.between(.125, .165), Math.sin(angle) * .03], .0034, .0034, 6)
  }
}

// whoever worked here sat at +z; the back edge is at z = .05
function desk(site, dice, kind, top, paint, name) {
  const { geo } = site
  const drawerSide = dice.chance(.5) ? 1 : -1
  const fullWidth = .8
  const depth = .8
  const height = .74
  const wide = drawerSide > 0 ? .34 : -.76
  const on = kind < 1 ? site.lampState(.4) : 0
  geo.solid = false
  // the top with its dark edge, and the sheet that hides one's knees
  geo.set(CERAMIC, top, PAINTED).slab(-fullWidth, height - .03, .05, fullWidth, height, depth, .008)
  geo.set(CERAMIC, [.2, .2, .19], PAINTED).slab(-fullWidth - .002, height - .024, depth - .003, fullWidth + .002,
    height - .006, depth + .003, .002)
  geo.set(CERAMIC, paint, PAINTED).slab(-fullWidth + .03, .3, .08, fullWidth - .03, height - .03, .095, .003)
  geo.set(STEEL, [.62, .62, .62], WORN).slab(-drawerSide * .74 - .02, .02, .1, -drawerSide * .74 + .02, height - .03,
    .14, .004).slab(
      -drawerSide * .74 - .02,
      .02,
      depth - .1,
      -drawerSide * .74 + .02,
      height - .03,
      depth - .06,
      .004
    ).slab(-drawerSide * .74 - .018, .06, .12, -drawerSide * .74 + .018, .1, depth - .08, .003)
  geo.set(CERAMIC, paint, PAINTED).slab(wide, .05, .08, wide + .014, height - .03, depth - .05, .002).slab(wide + .406,
    .05, .08, wide + .42, height - .03, depth - .05, .002).slab(wide, .05, .08, wide + .42, .065, depth - .05, .002)
    .slab(wide, .05, .08, wide + .42, height - .03, .095, .002)
  geo.set(CERAMIC, paint.map(v => v * .4), PAINTED).slab(wide + .02, 0, .12, wide + .4, .05, depth - .09, 0)
  for (let i = 0; i < 3; i++) {
    const y = .07 + [0, .26, .45][i]
    const height = [.255, .185, .185][i]
    const x = wide + .21
    const opened = dice.chance(.12) ? dice.between(.05, .16) : 0
    const z = depth - .05 + opened
    const id = site.part([x, y + height / 2, z], 'slide', () => {
      geo.push().move(x, y, z)
      geo.set(CERAMIC, paint, PAINTED).slab(-.204, .003, -.004, .204, height - .003, .014, .004)
      geo.set(CERAMIC, paint.map(v => v * .7), PAINTED).slab(-.185, .012, -.55, .185, .018, 0, 0).slab(-.185, .012,
        -.55, -.179, height - .05, 0, 0).slab(.179, .012, -.55, .185, height - .05, 0, 0).slab(-.185, .012, -.55, .185,
          height - .05, -.544, 0)
      if (i) {
        geo.set(PAPER, [1, .96, .86], SHEET).slab(-.13, .018, -.4, .1, .03, -.06, 0)
      } else {
        for (let j = 0; j < 5; j++) {
          geo.set(CERAMIC, dice.pick(CARD), { ...SMOOTH, variant: 4 }).slab(-.16, .018, -.1 - j * .07, .16, .2,
            -.096 - j * .07, 0)
        }
      }
      geo.set(STEEL, CHROME, WORN).slab(-.06, height - .055, .014, .06, height - .043, .034, .003)
      geo.pop()
    }, { slide: [0, 0, .36 - opened], at: [x, y + height / 2, z + .03], name: 'drawer' })
    if (i !== 2) site.stash([x, y + .05, .42 + opened], id)
  }
  const width = -drawerSide * .2
  geo.set(RUBBER, dice.pick([[.16, .26, .2], [.3, .16, .12], [.18, .18, .2]]), CLEAN).slab(width - .29, height, .36,
    width + .29, height + .003, .76, .001)
  if (kind === 0) {
    screen(site, width, height + .24, .43, .36, .27, dice.chance(.35), -.06)
    keys(site, width, height + .003, .66, .4, .14)
  } else if (kind === 1) {
    put(geo, width, height + .003, .5, dice.between(-.05, .05), () => typewriter(geo, dice))
  } else if (kind === 2) {
    put(geo, width + dice.between(-.03, .03), height + .004, .56, dice.between(-.15, .15), () => {
      folder(geo, dice, .24, .012, .32, dice.pick(CARD))
      geo.set(PAPER, [1, .97, .88], { rust: 0, grow: .02, variant: dice.pick([0, 1, 5]) }).slab(-.1, .0125, -.14, .1,
        .0135, .14, 0)
    })
    put(geo, width - drawerSide * .16, height + .004, .6, -.5, () =>
      geo.set(CERAMIC, [.12, .16, .4], SMOOTH).cyl([-.07, .004, 0], [.07, .004, 0], .004, .004, 7))
  } // everything that was his, in one box
  else {put(geo, width, height + .003, .46, dice.between(-.3, .3), () => {
      carton(geo, dice, .42, .27, .32, '', true)
      geo.set(CERAMIC, dice.pick([[.8, .45, .3], [.4, .6, .62]]), SMOOTH).lathe(.12, .2, .04, [[0, 0], [.036, 0], [.038,
        .1], [
        .034,
        .1
      ], [0, .09]], 16)
      for (let i = 0; i < 3; i++) {
        geo.set(CERAMIC, dice.pick(CARD).map(v => v * .6), PAINTED).slab(-.17 + i * .045, .1, -.1, -.132 + i * .045,
          .33 + dice.between(-.02, .02), .1, .003)
      }
      geo.set(TIMBER, [.9, .62, .4], CLEAN).slab(-.02, .14, -.11, .17, .36, -.095, .003)
      geo.set(PAPER, [.75, .8, .8], SHEET).slab(0, .16, -.095, .15, .34, -.094, 0)
    })}
  if (kind < 3) {
    put(geo, drawerSide * .6, height, .28, drawerSide > 0 ? .1 : -.1, () => tray(geo, dice))
    put(geo, drawerSide * .36, height, .2, 0, () => pens(geo, dice))
    if (dice.chance(.6)) put(geo, -drawerSide * .66, height, .3, drawerSide * .5, () => lamp(geo, on))
    if (dice.chance(.6))
      put(geo, drawerSide * .5, height, .62, dice.between(-.2, .2), () => pile(geo, dice, dice.whole(1, 4)))
  }
  put(geo, drawerSide * .05, height, .12, 0, () => {
    geo.set(TIMBER, [.8, .52, .32], CLEAN).slab(-.12, 0, -.02, .12, .05, .02, .006)
    for (const angle of [0, Math.PI]) {
      geo.push().rotY(angle)
      text(geo, name, 0, .025, .0206, .028, [.9, .82, .55], { ink: 1, pad: .004 })
      geo.pop()
    }
  })
  geo.hit(0, height - .02, .425, fullWidth * 2, .05, depth - .05)
  geo.hit(wide + .21, .35, .42, .42, .7, .66)
  geo.hit(0, .5, .09, fullWidth * 2, .4, .03)
  site.surf([drawerSide * .1, height + .005, .62])
}

// desks in pairs, face to face, with a low screen of cloth between them
MIDDLE.office = (kit, halfWide) => {
  const { site, geo } = kit
  const dice = diceFor('office', site.seed)
  const count = halfWide > 2.5 ? 2 : 1
  const top = dice.pick([[.8, .74, .6], [.62, .66, .64], [.72, .54, .38]])
  const paint = dice.pick(PAINT)
  const cloth = dice.pick([[.5, .28, .22], [.3, .42, .42], [.55, .48, .32], [.32, .36, .46]])
  const who = dice.shuffle([...NAMES])
  geo.own(dice, site)
  for (let i = 0; i < count; i++) {
    geo.push().move(count > 1 ? (i ? 1 : -1) * 1.3 : 0, 0, 0)
    geo.set(STEEL, [.7, .7, .7], WORN)
    for (const x of [-.86, .86]) {
      geo.slab(x - .018, .02, -.022, x + .018, 1.22, .022, .004).slab(x - .022, 0, -.2, x + .022, .025, .2, .006)
    }
    geo.slab(-.86, 1.2, -.02, .86, 1.225, .02, .004).slab(-.86, .5, -.02, .86, .52, .02, .004)
    {
      const vertexCount = geo.vertexCount
      geo.set(FABRIC, cloth, CLEAN).slab(-.845, .52, -.016, .845, 1.2, .016, .003)
    }
    for (const side of [-1, 1]) {
      for (let j = dice.whole(3, 6); j--;) {
        const width = dice.between(.09, .16)
        const height = dice.between(.1, .2)
        const x = -.62 + j * .24
        const y = dice.between(.88, 1.02)
        geo.push().rotY(side > 0 ? 0 : Math.PI).move(x, y, .0165).rotZ(dice.between(-.07, .07))
        geo.set(PAPER, dice.pick([[1, .96, .84], [1, .96, .84], [.95, .85, .45], [.7, .85, .9]]),
          dice.chance(.3) ? { rust: 0, grow: .02, variant: dice.whole(0, 1) } : SHEET).slab(-width / 2, -height / 2, 0,
            width / 2, height / 2, .0008, 0)
        geo.set(CERAMIC, dice.pick([[.8, .14, .08], [.1, .3, .6], [.85, .65, .1]]), SMOOTH).cyl([0, height / 2 - .012,
          0], [0, height / 2 - .012, .008], .005, .004, 8)
        geo.pop()
      }
    }
    geo.hit(0, .62, 0, 1.76, 1.22, .05)
    for (const end of [0, 1]) {
      geo.push().rotY(end * Math.PI)
      desk(site, dice, dice.weighted({ 0: 3, 1: 1, 2: 2, 3: .7 }) | 0, top, paint, who.pop())
      geo.solid = true
      PROPS.chair(site, dice.between(-.35, .25), 1.12 + dice.between(-.05, .12))
      geo.solid = false
      geo.pop()
    }
    geo.pop()
  }
  geo.back()
}
