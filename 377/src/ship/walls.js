// What people put over the bare metal in three hundred years. One lining to a room; a corridor keeps the same one
// through its whole section, so a district
// has a face. The colour of the district stays in it as a rail or a line of light. Own random stream; missing pieces
// are left to rooms.js (torn).
import { TILES } from './stop.js'
import { MATERIAL, plank } from './geo.js'
import { diceFor, numberOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'

const { DIRT, PANEL, STEEL, TILE, LAMP, CERAMIC, TIMBER, WALLPAPER, CARPET } = MATERIAL
const CLEAN = { rust: .1, grow: .35 }
const OAK = [[1.35, 1.2, 1], [.85, .62, .48], [1.7, 1.45, 1.15], [1.1, .72, .5]]
const WASH = [[2, 2.75, 3.4], [1.25, 2.25, 2.7], [2.1, 2.5, 2.3], [1.2, 1.95, 3]]
const ROLL = [[[.62, .6, .45], 0], [[.35, .5, .42], 0], [[.62, .36, .24], 4], [[.7, .62, .44], 1], [[.44, .5, .58], 1],
  [[.8, .55, .24], 2], [[.7, .66, .56], 6], [[.36, .44, .3], 0], [[.6, .34, .3], 1]]
const diceOf = each('lining') // metal: as the yard left it

// The lining of a corridor stands in the plan (src/plan/streets.js), so it tells which part of the ship one is in.
// Plated: dark steel bolted on in sheets, where the engines are. Poured: concrete, with the marks of its boards, where
// the cargo went.
// cabins by how well people lived there (comfort in src/plan/aboard.js): bunkroom, crew, family, officer
const RANK = [{ metal: 5, moulded: 1 }, { metal: 2, moulded: 3, boards: 2 }, { papered: 4, boards: 3 }, { panelled: 4,
  slats: 2, papered: 2 }]

export function liningOf(room, sx, sz, district, col) { // null: bare metal
  const corr = room.type === 'corridor'
  const chances = room.lining // the texture lab asks for one
    ? { [room.lining]: 1 }
    : corr
    ? { [room.street.lining]: 1 }
    : room.type === 'quarters' && room.comfort !== undefined
    ? RANK[Math.min(3, room.comfort)]
    : diceOf[room.type]
  if (!chances || room.den) return null
  const dice = diceFor('wall kind', corr ? numberOf('street wall', room.street.id) : room.seed)
  const kind = dice.weighted(chances)
  if (kind === 'metal') return null
  const [paper, pat] = dice.pick(ROLL)
  const wood = dice.pick(OAK)
  const wash = dice.pick(WASH)
  const tile = dice.pick([[.4, .62, .58], [1.05, .95, .7], [.75, .35, .24], [.45, .55, .7], [.95, .97, .95]])
  const line = corr ? col.map(v => .15 + v * 1.9) : null
  const tint =
    { papered: paper, boards: wash.map((v, i) => v * [.47, .34, .25][i]),
      panelled: wood.map((v, i) => v * [.47, .34, .25][i]), slats: wood.map((v, i) => v * [.42, .3, .22][i]),
      moulded: [1.15, 1.15, 1.1], tiled: [1, .97, .85], plated: [.4, .43, .46], poured: [.62, .6, .56] }[kind]
  const floor = kind === 'papered'
    ? dice.pick([[CARPET, dice.pick([[.8, .3, .22], [.42, .52, .4], [.8, .62, .36], [.4, .44, .6]])], [TIMBER, wood]])
    : kind === 'panelled' || kind === 'slats'
    ? dice.pick([[TIMBER, wood], [CARPET, [.5, .42, .36]]])
    : kind === 'boards'
    ? [TIMBER, OAK[0]]
    : room.type === 'station'
    ? [TILE, TILES[room.seed % 4][0]]
    : null
  // the whole room is the other way up: what was laid on the floor is on the ceiling
  const flip = room.type === 'upside'
  return {
    flip,
    laid: floor,
    kind,
    paper,
    pat,
    wood,
    wash,
    tile,
    line,
    tint,
    variant: flip ? 11 : room.type === 'station' ? TILES[room.seed % 4][1] : 0,
    floor: flip ? [WALLPAPER, [.86, .82, .7]] : floor,
    timber: ['moulded', 'tiled', 'plated', 'poured'].includes(kind) ? null : wood,
    over: kind === 'plated' ? [STEEL, tint] : kind === 'poured' ? [WALLPAPER, tint, { variant: 11 }] : null,
    off: dice.between(0, 9)
  }
}

// Where wood on a wall ends: how high it goes, how wide the rail on top of it is, and the paint from there to the ceiling
export function crown(kind, height) {
  const top = Math.min(height, 9)
  return {
    boards: [Math.min(top, 2.35), .05, [1.05, 1, .86]],
    panelled: [Math.min(top - .1, big(top)), .1, [.9, .84, .7]],
    slats: [Math.min(top, big(top) + .1), .06, [.5, .47, .42]]
  }[kind]
}

// One bay from x0 to x1, wall face at z = `thick`, up to the height `height`.
export function bay(geo, dice, lin, x0, x1, thick, height, i) { // true if its strip of light is on
  let glows = false
  if (lin.flip) {
    geo.push().move(x0 + x1, height - .1, 0).rotZ(Math.PI)
    const on = bay(geo, dice, { ...lin, flip: 0 }, x0, x1, thick, height - .1, i)
    geo.pop()
    return on
  }
  const otherWidth = x1 - x0
  const left = x0
  const span = x1
  // no slits between bays: thinner than a dot, they only flicker
  const top = Math.min(height, 9)
  const wood = lin.wood
  geo.solid = false
  // how far a rail stands out: its dark underside is thinner than a dot there, and shows as dashes
  const out = v => geo.low > 1 ? v * .3 : v
  const paint = (y0, height, tint) => {
    if (height - y0 > .05) {
      geo.set(PANEL, tint, { rust: .3 }).press(left, y0, span, height, thick - .004, [.012, .02, .032][geo.low || 0],
        thick - .02, {
        back: thick - .1
      })
    }
  }
  const skirt = wood => geo.set(TIMBER, wood, CLEAN).slab(left, 0, thick - .1, span, .13, thick + .014, .008)
  if (lin.kind === 'papered') { // a dado of wood, a rail, and paper to the picture rail
    const y = lin.line ? 1.12 : .86
    const up = Math.min(top - .16, top > 4 ? 3.6 : 2.52)
    skirt(wood)
    geo.set(TIMBER, wood, CLEAN).slab(left, .13, thick - .1, span, y, thick - .012, .003)
    if (otherWidth > .4) geo.slab(x0 + .09, .23, thick - .02, x1 - .09, y - .1, thick + .004, .012)
    geo.set(lin.line ? PANEL : TIMBER, lin.line || wood.map(v => v * .85), CLEAN).slab(left, y, thick - .1, span,
      y + .055, thick + out(.03), .012)
    geo.set(WALLPAPER, lin.paper, { variant: lin.pat, rust: 0, grow: .5 }).quad([x0, y + .05, thick - .004], [x1,
      y + .05, thick - .004], [
      x1,
      up,
      thick - .004
    ], [x0, up, thick - .004], [0, 0, 1], [x0 + lin.off, y, x1 + lin.off, y, x1 + lin.off, up, x0 + lin.off, up])
    geo.set(TIMBER, wood, CLEAN).slab(left, up, thick - .1, span, up + .045, thick + out(.018), .008)
    paint(up + .045, height, [1.05, 1, .86])
  } else if (lin.kind === 'boards') { // tongue and groove, painted often and not lately
    skirt(lin.wash)
    const count = Math.max(1, Math.round(otherWidth / .19))
    const wide = otherWidth / count
    const [upper, rail, wash] = crown(lin.kind, height)
    const gap = geo.low > 1 ? 0 : .002 /* thinner than a dot there: it breaks up into bright specks */
    for (let width = 0; width < count; width++) {
      geo.set(TIMBER, plank(dice, lin.wash, .88, 1.06), CLEAN).slab(x0 + width * wide + gap, .13, thick - .1,
        x0 + (width + 1) * wide - gap, upper, thick - dice.between(.002, .009) * (geo.low > 1 ? .2 : 1), .006)
    }
    geo.set(lin.line ? PANEL : TIMBER, lin.line || lin.wash.map(v => v * .8), CLEAN).slab(left, 1.2, thick - .02, span,
      1.3, thick + out(.022), .008)
    geo.set(TIMBER, lin.wash, CLEAN).slab(left, upper, thick - .1, span, upper + rail, thick + out(.02), .008)
    paint(upper + rail, height, wash)
  } else if (lin.kind === 'panelled') { // framed panels, floor to cornice
    skirt(wood)
    const [up, rail, wash] = crown(lin.kind, height)
    geo.set(TIMBER, wood, CLEAN).slab(left, .13, thick - .1, span, up, thick - .016, .003)
    const rows = lin.line ? [.13, 1.05, up] : [.13, .82, 1.0, up]
    geo.set(TIMBER, wood.map(v => v * .9), CLEAN)
    for (const x of [x0 + .045, x1 - .045]) {
      geo.slab(x - .044, .13, thick - .03, x + .044, up, thick, .005)
    }
    for (let index = 0; index < rows.length; index++) {
      const row = Math.min(rows[index], up - .09)
      geo.set(index === 1 && lin.line ? PANEL : TIMBER, index === 1 && lin.line ? lin.line : wood.map(v => v * .9),
        CLEAN).slab(
          left + .085,
          row,
          thick - .03,
          span - .085,
          row + .09,
          thick + (index === 1 ? .012 : 0),
          .005
        )
      if (index < rows.length - 1 && rows[index + 1] - rows[index] > .3 && otherWidth > .4) {
        geo.set(TIMBER, plank(dice, wood, .92, 1.1), CLEAN).slab(x0 + .14, row + .14, thick - .02, x1 - .14,
          Math.min(rows[index + 1], up - .09) - .05, thick - .004, .014)
      }
    }
    geo.set(TIMBER, wood, CLEAN).slab(left, up, thick - .1, span, up + rail, thick + out(.05), .02)
    paint(up + rail, height, wash)
  } else if (lin.kind === 'slats') { // upright battens over black cloth
    const [upper, rail, wash] = crown(lin.kind, height)
    const count = Math.max(2, Math.round(otherWidth / .115))
    const breadth = otherWidth / count
    geo.set(CARPET, [.16, .16, .17], { grow: .3 }).slab(left, 0, thick - .1, span, upper, thick - .034, .003)
    const two = geo.low > 1
    const solid = geo.solid
    if (two) geo.solid = false
    // half as many, twice as wide, where each would be two dots wide and break up into stairs
    for (let index = 0; index < count; index++) {
      const tint = plank(dice, wood, .85, 1.1)
      if (two && index % 2) {
        geo.dice?.random()
        continue
      }
      const wide = two && index < count - 1 ? index + 1 : index + .5
      const width = wide % 1 ? .033 : .068
      geo.set(TIMBER, tint, CLEAN).slab(x0 + wide * breadth - width, .1, thick - .04, x0 + wide * breadth + width,
        upper, thick, .004)
    }
    geo.solid = solid
    geo.set(STEEL, [.6, .6, .6], CLEAN).slab(left, 0, thick - .1, span, .1, thick + .008, .006)
    if (lin.line) geo.set(PANEL, lin.line, CLEAN).slab(left, 1.2, thick - .03, span, 1.27, thick + out(.02), .01)
    geo.set(TIMBER, wood, CLEAN).slab(left, upper, thick - .1, span, upper + rail, thick + out(.015), .008)
    paint(upper + rail, height, wash)
  } else if (lin.kind === 'moulded') { // white shells with soft corners, and a line of colour in the seam between them
    const innerPaint = [.98, .97, .92].map(v => v * dice.between(.95, 1.02))
    const up = Math.min(top - .14, 2.62)
    const painted = { rust: .3, grow: .3, variant: 4 }
    geo.set(STEEL, [.4, .4, .42], CLEAN).slab(left, 0, thick - .1, span, .1, thick - .02, .006).slab(left, .1,
      thick - .1, span, up + .02, thick - .05, .002)
    geo.set(CERAMIC, innerPaint, painted)
    if (geo.low > 1) {
      geo.press(x0, .11, x1, 1.1, thick + .012, .04, thick - .03, { back: thick - .08, steep: .4 }).press(x0, 1.24, x1,
        up, thick + .004, .04, thick - .03, { back: thick - .08, steep: .4 })
    } /* the gap is thinner than a dot there */ else {
      geo.slab(x0 + .012, .11, thick - .08, x1 - .012, 1.1, thick + .012, .035).slab(x0 + .012, 1.24, thick - .08,
        x1 - .012, up, thick + .004, .035)
    }
    if (otherWidth > .8 && i % 3 === 1) {
      geo.set(CERAMIC, innerPaint.map(v => v * .86), painted).slab(x0 + .2, 1.5, thick - .01, x1 - .2, up - .28,
        thick + .016, .02)
    }
    geo.set(LAMP, (lin.line || [.75, .7, .6]).map(v => Math.min(1, v) * .3), {
      variant: (glows = !dice.chance(lin.dim)) ? 1 : 0
    })
      .slab(left, 1.15, thick - .06, span, 1.185, thick - .03, .003)
    geo.set(CERAMIC, innerPaint, painted).push().move((x0 + x1) / 2, up + .1, thick - .02).rotX(.62).slab(
      -otherWidth / 2 + .012,
      -.11,
      -.03,
      otherWidth / 2 - .012,
      .16,
      .02,
      .015
    ).pop()
    paint(up + .2, height, [1, 1, .95])
  } else if (lin.kind === 'plated') { // steel sheets, one above the other, held by straps with bolts. Whoever is thin of patience has painted a line on it
    const tint = plank(dice, lin.tint, .86, 1.12)
    const worn = { rust: .45, grow: .5 }
    const upper = Math.min(top, 2.35)
    const bolt = (x, y) =>
      geo.low > 1 ? geo.dice?.random() : geo.slab(x - .014, y - .014, thick, x + .014, y + .014, thick + .022, .006)
    geo.set(STEEL, lin.tint.map(v => v * .7), worn).slab(left, 0, thick - .1, span, .24, thick + .02, .012)
    geo.set(STEEL, tint, worn).press(left, .24, span, 1.2, thick, .02, thick - .02, { back: thick - .1 }).press(left,
      1.2, span, upper, thick, .02, thick - .02, {
      back: thick - .1
    })
    geo.set(PANEL, lin.line, { rust: .7 }).slab(left, 1.2, thick - .02, span, 1.27, thick + out(.006), .002)
    geo.set(STEEL, lin.tint.map(v => v * .8), worn).slab(left, .24, thick - .02, left + .09, upper, thick + .012, .005)
    for (const y of [.36, 1.08, 1.42, upper - .14]) bolt(left + .045, y)
    geo.set(STEEL, lin.tint.map(v => v * .85), worn).slab(left, upper, thick - .1, span, height, thick - .015, .003)
  } else if (lin.kind === 'poured') { // concrete, a sheet of formwork to each bay: a shallow joint, and the holes where the bolts went through. A plank along it takes the knocks of the trolleys
    const tint = plank(dice, lin.tint, .93, 1.06)
    const finish = { variant: 11, rust: 0, grow: .7 }
    geo.set(WALLPAPER, tint, finish).press(left, 0, span, Math.min(top, 2.4), thick - .004, .012, thick - .02, {
      back: thick - .1
    })
    geo.set(WALLPAPER, tint.map(v => v * .92), finish)
    if (height > 2.45) geo.press(left, 2.4, span, height, thick - .004, .012, thick - .02, { back: thick - .1 })
    geo.set(DIRT, [.35, .33, .3], { rust: 0 })
    if (otherWidth > .5) {
      for (const x of [x0 + .2, x1 - .2]) {
        for (const y of [.5, 1.75]) {
          if (geo.low > 1) {
            geo.dice?.random()
          } else {
            geo.slab(x - .016, y - .016, thick - .02, x + .016, y + .016, thick - .002, 0)
          }
        }
      }
    }
    geo.set(PANEL, lin.line, { rust: .8 }).slab(left, 1.24, thick - .03, span, 1.32, thick + out(.001), 0)
    geo.set(TIMBER, [.5, .38, .27], CLEAN).slab(left, .72, thick - .03, span, .9, thick + .035, .008)
  } else { // tiled to the shoulder
    const up = lin.line ? 1.3 : 1.62
    geo.set(TILE, lin.tile, { rust: 0, grow: .5 }).slab(left, 0, thick - .1, span, up, thick - .002, .003)
    geo.set(CERAMIC, lin.line || lin.tile.map(v => v * .5), { rust: 0, grow: .2 }).slab(left, up, thick - .1, span,
      up + .06, thick + .014, .012)
    paint(up + .06, height, [1.12, 1.06, .9])
  }
  geo.solid = true
  return glows
}

const big = top => top > 4 ? 3.3 : 2.62

// a plank floor along the longer side
export function boards(geo, dice, width, depth, tint, alongX = width >= depth,
  put = (pos, uv) => geo.quad(...pos, [0, 1, 0], uv))
{
  const otherLong = alongX ? width : depth
  const across = alongX ? depth : width
  const count = Math.round(across / (geo.low ? .24 : .16))
  const pitch = across / count
  dice.apart(() => {
    for (let i = 0; i < count; i++) {
      for (let index = -dice.between(0, 2.4); index < otherLong;) {
        const long = Math.min(otherLong, index + dice.between(1.6, 3.2))
        const left = Math.max(0, index)
        const lay = dice.between(0, 9)
        const points = alongX
          ? [[left, (i + 1) * pitch], [long, (i + 1) * pitch], [long, i * pitch], [left, i * pitch]]
          : [[i * pitch, long], [(i + 1) * pitch, long], [(i + 1) * pitch, left], [i * pitch, left]]
        geo.set(TIMBER, plank(dice, tint, .8, 1.1), { grow: .5 })
        put(points.map(([x, z]) => [x, 0, z]), points.flatMap(([x, z]) => alongX ? [z + lay, x] : [x + lay, z]))
        index = long
      }
    }
  })
}

// What hangs under the bare deck above, to match the walls. Where a piece has come down the steel shows.
export function ceiling(geo, dice, lin, width, depth, fullHeight, girth) {
  // shapes draw from geo.dice too, and how many there are depends on the power
  const alongX = width >= depth
  const long = alongX ? width : depth
  const across = alongX ? depth : width
  const y = fullHeight - .1
  const gone = lin.dim * .2
  const place = (u, v) => alongX ? [u, v] : [v, u]
  const solid = geo.solid
  const rng = geo.dice
  geo.solid = false
  geo.dice = dice
  const bar = (along0, across0, along1, across1, y0, y1, bevel = .004) => {
    const from = place(along0, across0)
    const to = place(along1, across1)
    geo.slab(from[0], y0, from[1], to[0], y1, to[1], bevel)
  }
  const down = (along0, across0, along1, across1, height, lay = 0) => {
    const [left, right] = [place(along0, across0), place(along1, across1)]
    geo.quad([left[0], height, left[1]], [right[0], height, left[1]], [right[0], height, right[1]], [left[0], height,
      right[1]], [0, -1, 0], alongX
      ? [across0 + lay, along0, across0 + lay, along1, across1 + lay, along1, across1 + lay, along0]
      : [across0 + lay, along0, across1 + lay, along0, across1 + lay, along1, across0 + lay, along1])
  }
  const edge = (height, z) => {
    bar(girth, girth, long - girth, girth + z, y - height, fullHeight)
    bar(girth, across - girth - z, long - girth, across - girth, y - height, fullHeight)
    bar(girth, girth, girth + z, across - girth, y - height, fullHeight)
    bar(long - girth - z, girth, long - girth, across - girth, y - height, fullHeight)
  }
  const plaster = [.86, .82, .7]
  if (lin.flip) {
    const [layer, tint] = lin.laid
    if (layer === TIMBER) {
      boards(geo, dice, width, depth, tint, alongX, (points, uv) =>
        geo.quad(...[3, 2, 1, 0].map(i => [points[i][0], y, points[i][2]]), [0, -1, 0],
          [3, 2, 1, 0].flatMap(i => [uv[i * 2], uv[i * 2 + 1]])))
    } else {
      geo.set(layer, tint, { grow: .1 })
      down(girth, girth, long - girth, across - girth, y)
    }
    geo.set(TIMBER, lin.wood, CLEAN)
    for (const board of [[girth, girth, long - girth, girth + .06], [girth, across - girth - .06, long - girth,
      across - girth], [girth, girth, girth + .06, across - girth], [long - girth - .06, girth, long - girth,
      across - girth]])
    {
      bar(...board, 0, .05)
    }
  } else if (lin.kind === 'papered' || lin.kind === 'panelled') {
    geo.set(MATERIAL.WALLPAPER, plaster, { variant: 11, rust: 0, grow: .5 })
    down(girth, girth, long - girth, across - girth, y)
    geo.set(TIMBER, lin.wood, CLEAN)
    edge(.05, .07)
    if (lin.kind === 'panelled') {
      const total = Math.max(2, Math.round(long / 2))
      const count = Math.max(2, Math.round(across / 2))
      for (let i = 1; i < total; i++) {
        bar(i * long / total - .055, girth, i * long / total + .055, across - girth, y - .09, y + .02, .012)
      }
      for (let i = 1; i < count; i++) {
        bar(girth, i * across / count - .055, long - girth, i * across / count + .055, y - .085, y + .02, .012)
      }
    } else {
      geo.set(CERAMIC, [.95, .9, .78], { rust: 0, grow: .3, variant: 2 })
      const site = place(long / 2, across / 2)
      geo.lathe(site[0], y - .035, site[1], [[0, 0], [.12, .004], [.17, .016], [.26, .012], [.3, .035]],
        geo.low ? 20 : 32)
    }
  } else if (lin.kind === 'boards') {
    const count = Math.round((across - 2 * girth) / (geo.low ? .26 : .17))
    const pitch = (across - 2 * girth) / count
    const parts = lin.wash.map(v => v * 1.05)
    // half the joint between two boards: wide enough to stay a line on a coarse picture
    const joint = [.004, .006, .008][geo.low || 0]
    dice.apart(() => {
      for (let i = 0; i < count; i++) {
        let from = girth
        let to = long - girth
        if (dice.chance(gone)) {
          from = dice.between(girth, long * .5)
          to = Math.min(long - girth, from + dice.between(1, 4))
          geo.set(TIMBER, plank(dice, parts, .74, 1.06), CLEAN)
          down(girth, girth + i * pitch + joint, from, girth + (i + 1) * pitch - joint, y, i)
          from = to
          to = long - girth
        }
        geo.set(TIMBER, plank(dice, parts, .74, 1.06), CLEAN)
        if (to - from > .05)
          down(from, girth + i * pitch + joint, to, girth + (i + 1) * pitch - joint, y - dice.between(0, .004), i * 1.7)
      }
    })
    geo.set(TIMBER, lin.wash.map(v => v * .8), CLEAN)
    edge(.03, .05)
  } else if (lin.kind === 'slats') {
    const count = Math.round((across - 2 * girth) / .2)
    const pitch = (across - 2 * girth) / count
    for (let i = 0; i < count; i++) {
      if (!dice.chance(gone)) {
        geo.set(TIMBER, plank(dice, lin.wood, .85, 1.1), CLEAN)
        bar(girth, girth + (i + .5) * pitch - .022, long - girth, girth + (i + .5) * pitch + .022, y - .05, y + .03)
      }
    }
    geo.set(STEEL, [.4, .4, .4], CLEAN)
    for (let index = 1; index < long; index += 2)
      bar(index - .015, girth, index + .015, across - girth, y + .03, y + .05)
    geo.set(TIMBER, lin.wood, CLEAN)
    edge(.06, .05)
  } else { // plates in a hung frame
    const soft = lin.kind === 'moulded'
    const radius = soft ? 1.2 : .9
    const count = Math.max(1, Math.round((long - 2 * girth) / radius))
    const layers = Math.max(1, Math.round((across - 2 * girth) / radius))
    const u = (long - 2 * girth) / count
    const v = (across - 2 * girth) / layers
    for (let i = 0; i < count; i++) {
      for (let index = 0; index < layers; index++) {
        if (dice.chance(gone * .8)) continue
        const thick = girth + i * u
        const across = girth + index * v
        const shade = dice.between(.93, 1.03)
        if (soft) {
          geo.set(CERAMIC, [.98, .97, .92].map(wide => wide * shade), { rust: .3, grow: .3, variant: 4 })
          if (geo.low > 1) {
            const [left, right] = [place(thick, across), place(thick + u, across + v)]
            geo.push().rotX(Math.PI / 2).press(left[0], left[1], right[0], right[1], .02 - y, .04, -.01 - y, {
              steep: .4
            }).pop()
          } else {
            bar(thick + .012, across + .012, thick + u - .012, across + v - .012, y - .02, y + .02, .018)
          }
        } else {
          geo.set(MATERIAL.WALLPAPER, plaster.map(wide => wide * shade * 1.05), { variant: 11, rust: 0, grow: .5 })
          down(thick, across, thick + u, across + v, y - (dice.chance(lin.dim * .15) ? .03 : 0))
        }
      }
    }
    if (!soft) {
      const thick = [.012, .017, .024][geo.low || 0] /* wide enough to stay a line on a coarse picture */
      geo.set(STEEL, [1.5, 1.45, 1.35], { rust: .4, grow: .2 })
      for (let i = 0; i <= count; i++) {
        bar(girth + i * u - thick, girth, girth + i * u + thick, across - girth, y - .012, y + .02, 0)
      }
      for (let index = 0; index <= layers; index++) {
        bar(girth, girth + index * v - thick, long - girth, girth + index * v + thick, y - .011, y + .02, 0)
      }
    }
  }
  geo.solid = solid
  geo.dice = rng
}

// The lamp that belongs under it. Origin just below the ceiling, long side along x.
export function fitting(geo, lin, variant, col) {
  const brass = [1.7, 1.25, .65]
  const worn = { rust: .15, grow: .1 }
  const many = geo.low ? 14 : 22
  const glass = profile =>
    geo.set(LAMP, col.map(v => v * (variant ? .8 : 1.6)), { variant, rust: 0 }).lathe(0, 0, 0, profile, many)
  // a shallow glass bowl
  if (lin.kind === 'papered') {
    geo.set(STEEL, brass, worn).lathe(0, 0, 0, [[0, -.02], [.2, -.02], [.2, .02], [.17, .05]], many)
    glass([[0, -.12], [.07, -.115], [.14, -.085], [.18, -.03], [.18, -.015]])
    geo.set(STEEL, brass, worn).blob(0, -.128, 0, .014, .016, .014, 8, 0)
  } // a globe on a rod
  else if (lin.kind === 'panelled') {
    geo.set(STEEL, brass, worn).lathe(0, 0, 0, [[0, -.02], [.07, -.02], [.07, .02], [0, .05]], many).cyl([0, -.3, 0], [
      0,
      0,
      0
    ], .008, .008, 6).lathe(0, 0, 0, [[0, -.33], [.055, -.33], [.055, -.29], [0, -.28]], many)
    glass([[0, -.55], [.06, -.54], [.105, -.49], [.12, -.43], [.105, -.37], [.055, -.32]])
  } // one line of light among the battens
  else if (lin.kind === 'slats') {
    geo.set(STEEL, [.35, .35, .36], worn).slab(-.75, -.05, -.05, .75, .03, .05, .008)
    geo.set(LAMP, col, { variant }).slab(-.73, -.055, -.032, .73, -.045, .032, .003)
  } // a shallow box with a milky cover let into it. It ages with the ceiling it hangs on; without power the cover is only old plastic, yellowed, with the bars showing
  else if (lin.kind === 'moulded') {
    const color = [.9, .88, .82]
    const painted = { rust: .4, grow: .7, variant: 4 }
    const box = (...edges) => geo.set(CERAMIC, color, painted).slab(...edges)
    box(-.52, -.05, -.32, .52, .03, -.25, .008)
    box(-.52, -.05, .25, .52, .03, .32, .008)
    box(-.52, -.05, -.25, -.45, .03, .25, .008)
    box(.45, -.05, -.25, .52, .03, .25, .008)
    if (variant) {
      geo.set(LAMP, col.map(v => v * .75), { variant })
    } else {
      geo.set(CERAMIC, [.62, .59, .49], { rust: .12, grow: .3, variant: 4 })
    }
    geo.slab(-.45, -.034, -.25, .45, -.02, .25, 0)
    for (const x of [-.15, .15]) box(x - .008, -.042, -.25, x + .008, -.03, .25, 0)
  } // an enamel shade
  else if (lin.kind === 'boards') {
    geo.set(PANEL, [.3, .42, .36], { rust: .4 }).cyl([0, -.12, 0], [0, .05, 0], .012, .012, 6).lathe(0, 0, 0, [[.21,
      -.2], [.2, -.17], [.06, -.12], [0, -.11]], many).lathe(0, 0, 0, [[0, -.118], [.05, -.125], [.195, -.175], [.205,
        -.202]], many)
    geo.set(LAMP, col, { variant }).blob(0, -.17, 0, .04, .05, .04, 12, 0)
  } else {
    geo.set(STEEL, [1.3, 1.3, 1.25], worn).slab(-.6, -.03, -.15, .6, .03, .15, .01)
    for (const z of [-.07, .07]) {
      geo.set(LAMP, col, { variant }).slab(-.56, -.036, z - .05, .56, -.028, z + .05, .004)
    }
  }
}
