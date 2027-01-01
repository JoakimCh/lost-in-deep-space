// What lies on the floor: boards, a runner of carpet, gratings, tiles, and the hole a ladder goes through.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor } from '../../lib/chance.js'
import { MATERIAL } from '../geo.js'
import { floorLines } from '../trails.js'
import { boards } from '../walls.js'

const { PANEL, TREAD, GRATE } = MATERIAL

// every room but stairs, ducts and the tram
export function floorCover(build) {
  const { room, geo, fullWidth, fullDepth, style, corr, big, condName, wet, lining, liningDice, tileDice, TILED, laid,
    patchy, floor0, pieces, flat, isLadder } = build
  if (isLadder && room.down) {
    ladderHole(build)
  } else {
    const tint = room.type === 'cinema'
      ? tileDice.pick([[.75, .17, .14], [.62, .2, .28], [.28, .38, .6], [.68, .42, .16]])
      : room.type === 'hearth'
      ? [.42, .25, .15]
      : TILED
      ? TILED.floor
      : style[0] === PANEL
      ? [.45, .43, .4]
      : [.85, .85, .85]
    if (laid) {
      runner(build)
    } else if (corr) {
      gratings(build, tint)
    } else if (lining?.floor && !wet && (style[0] === PANEL || style[0] === TREAD) && !big) {
      lining.floor[0] === MATERIAL.TIMBER
        ? boards(geo, liningDice, fullWidth, fullDepth, lining.floor[1], fullWidth >= fullDepth, pieces)
        : flat(0, 1, 0, 0, fullWidth, fullDepth, ...lining.floor, { grow: lining.flip ? .1 : .5,
          variant: lining.variant })
    } else {
      flat(0, 1, 0, 0, fullWidth, fullDepth, style[0], tint, { variant: TILED ? TILED.variant : 0,
        grow: room.type === 'garden' || room.type === 'arbor' ? 1 : .5 })
    }
    if (room.trails) {
      floorLines({ geo, dice: diceFor('floor lines', room.seed), room, put: pieces,
        gone: { kept: .03, worn: .14, green: .24, foul: .4 }[condName] })
    }
    geo.hit(fullWidth / 2, -.15, fullDepth / 2, fullWidth, .3, fullDepth)
  }
  // how much there really is: dampen(), at the end
  if (patchy) {
    for (let vertex = floor0; vertex < geo.vertexCount; vertex++) {
      if (geo.nor[vertex * 4 + 1] > 100) geo.mat[vertex * 4 + 2] = 255
    }
  }
}

// four plates round the hole, with a yellow rim
function ladderHole(build) {
  const { geo, fullWidth, fullDepth, style, flat, hole } = build
  for (const [x0, z0, x1, z1] of [[0, 0, fullWidth, hole[1]], [0, hole[3], fullWidth, fullDepth], [0, hole[1], hole[0],
    hole[3]], [hole[2], hole[1], fullWidth, hole[3]]])
  {
    flat(0, 1, x0, z0, x1, z1, style[0], [.9, .9, .9], { rust: .7 })
    geo.hit((x0 + x1) / 2, -.12, (z0 + z1) / 2, x1 - x0, .24, z1 - z0)
  }
  for (const [x, z, sx, sz] of [[fullWidth / 2, hole[1], 1.2, .1], [fullWidth / 2, hole[3], 1.2, .1], [hole[0],
    fullDepth / 2, .1, 1.2], [
    hole[2],
    fullDepth / 2,
    .1,
    1.2
  ]]) {
    geo.set(PANEL, [1.2, .85, .2], { rust: .9 }).box(x, -.09, z, sx, .24, sz, .01)
  }
}

// people do not live three hundred years on bare grating
function runner(build) {
  const { room, geo, fullWidth, fullDepth, district, lining, laid, pieces, uvo } = build
  const alongX = room.along === 'x'
  const halfWide = room.main ? .75 : .62
  const middle = (alongX ? fullDepth : fullWidth) / 2
  const long = alongX ? fullWidth : fullDepth
  const strip = (from, to, y, lay, tint, other) => {
    geo.set(lay, tint, { rust: .2, grow: .5, ...other })
    const place = alongX
      ? [[0, to], [long, to], [long, from], [0, from]]
      : [[from, long], [to, long], [to, 0], [from, 0]]
    pieces(place.map(([x, z]) => [x, y, z]),
      place.flatMap(([x, z]) => alongX ? [z + uvo[1], x + uvo[0]] : [x + uvo[0], z + uvo[1]]))
  }
  if (lining.kind === 'boards') {
    boards(geo, diceFor('boards', room.seed), fullWidth, fullDepth, laid[1], alongX, pieces)
  } else {
    strip(0, 2 * middle, 0, ...laid)
  }
  const col = district.color.map(v => .06 + v * .9)
  if (lining.kind === 'papered' || lining.kind === 'boards') {
    strip(middle - halfWide, middle + halfWide, .006, MATERIAL.CARPET, col)
    for (const side of [-1, 1]) {
      strip(middle + side * (halfWide - .09) - .025, middle + side * (halfWide - .09) + .025, .009, MATERIAL.CARPET, [
        .75,
        .62,
        .38
      ])
    }
  } else {
    for (const side of [-1, 1]) {
      strip(middle + side * halfWide - .04, middle + side * halfWide + .04, .004,
        lining.kind === 'moulded' || lining.kind === 'tiled' || lining.kind === 'poured'
          ? PANEL
          : MATERIAL.CARPET, col.map(v => v * 1.6), { rust: .5 })
    }
  }
}

// a corridor nobody made nicer: plates, and a grating along the middle
function gratings(build, tint) {
  const { room, fullWidth, fullDepth, flat } = build
  const alongX = room.along === 'x'
  if (alongX) {
    flat(0, 1, 0, 0, fullWidth, fullDepth / 2 - .45, TREAD, tint)
    flat(0, 1, 0, fullDepth / 2 - .45, fullWidth, fullDepth / 2 + .45, GRATE, tint)
    flat(0, 1, 0, fullDepth / 2 + .45, fullWidth, fullDepth, TREAD, tint)
  } else {
    flat(0, 1, 0, 0, fullWidth / 2 - .45, fullDepth, TREAD, tint)
    flat(0, 1, fullWidth / 2 - .45, 0, fullWidth / 2 + .45, fullDepth, GRATE, tint)
    flat(0, 1, fullWidth / 2 + .45, 0, fullWidth, fullDepth, TREAD, tint)
  }
}
