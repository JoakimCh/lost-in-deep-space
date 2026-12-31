// Floor, ceiling and walls of whatever kind of room it is, and then everything in it.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor } from '../../lib/chance.js'
import { AQUA } from '../aqua.js'
import { BATH } from '../bath.js'
import { HALF_WIDE } from '../crawlway.js'
import { DOME } from '../dome.js'
import { pipe, dangling, cable } from '../fittings.js'
import { FLYING } from '../flying.js'
import { FOOD } from '../food.js'
import { HALL, RING, around } from '../gallery.js'
import { MATERIAL } from '../geo.js'
import { GIANT } from '../giant.js'
import { wide } from '../junction.js'
import { litter } from '../lair.js'
import { LOFT } from '../loft.js'
import { ODD } from '../odd.js'
import { planned, plumb, lanes } from '../pipes.js'
import { hangSigns } from '../signs.js'
import { stairs } from '../stairs.js'
import { TOWN } from '../town.js'
import { floorLines } from '../trails.js'
import { car } from '../tram.js'
import { tunnel, collar, TUBE, fanFrame, fanSwitch } from '../tunnels.js'
import { boards, ceiling } from '../walls.js'
import { lampGrid, lampShare } from './common.js'
import { debris } from './debris.js'
import { furnish } from './furnish.js'
import { grate, near, kit } from './kit.js'
import { place, stand } from './stand.js'
import { wall } from './walls.js'
import { deckSigns, buildLadder, buildStation, buildLift } from './wells.js'

const { PANEL, STEEL, TREAD, GRATE, TILE } = MATERIAL

// after the others: it adds to PROPS

const BUILD = { ...ODD, ...FOOD, ...GIANT, ...TOWN, ...FLYING, ...BATH, ...AQUA, ...DOME, ...HALL }

export function shellAndThings(build) {
  const {
    room,
    live,
    isLift,
    isTram,
    roomDice,
    geo,
    fullWidth,
    fullDepth,
    style,
    cut,
    corr,
    big,
    condName,
    cond,
    district,
    runs,
    duct,
    thick,
    fullHeight,
    flow,
    wet,
    lining,
    liningDice,
    site,
    runLate,
    fronts,
    doors,
    sides,
    highs,
    service,
    grates,
    inWall,
    slots,
    tileDice,
    TILED,
    GLAZE,
    laid,
    patchy,
    floor0,
    pieces,
    uvo,
    flat,
    grow,
    isLadder,
    hole
  } = build
  if (isTram) {
    const growBase = geo.growBase
    geo.growBase = .05
    geo.push()
    if (room.open === 'z1') geo.move(fullWidth, 0, fullDepth).rotY(Math.PI)
    car(site, geo, roomDice)
    geo.pop()
    geo.growBase = growBase
  } else if (room.type === 'stairs') {
    const side = ['z0', 'z1'].find(side => sides[side].length) || 'z0'
    const steps = stairs({ site, geo, room, width: fullWidth, depth: fullDepth, thick, height: fullHeight, flat, side,
      floorLay: [style[0], [.9, .9, .9], { rust: .7 }] })
    for (const side of ['z0', 'z1', 'x0', 'x1']) wall(build, side)
    build.built = geo.colliders.length
    build.shell = geo.indexCount
    build.thing0 = geo.vertexCount
    geo.growBase = .16
    steps()
    deckSigns(build, side)
    runLate()
  } else if (duct) {
    build.sheets = tunnel({ site, geo, room, width: fullWidth, depth: fullDepth, sides, inWall, wall: (...more) =>
      wall(build, ...more), cond: condName, live })
  } else {
    if (isLadder && room.down) {
      for (const [x0, z0, x1, z1] of [[0, 0, fullWidth, hole[1]], [0, hole[3], fullWidth, fullDepth], [0, hole[1],
        hole[0], hole[3]], [hole[2], hole[1], fullWidth, hole[3]]])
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
      if (laid) { // people do not live three hundred years on bare grating
        const alongX = room.along === 'x'
        const halfWide = room.main ? .75 : .62
        const middle = (alongX ? fullDepth : fullWidth) / 2
        const long = alongX ? fullWidth : fullDepth
        const strip = (from, to, y, lay, tint, other) => {
          geo.set(lay, tint, { rust: .2, grow: .5, ...other })
          const place = alongX
            ? [[0, to], [long, to], [long, from], [0, from]]
            : [[from, long], [to, long], [to, 0], [from, 0]]
          pieces(place.map(([x, z]) => [x, y, z]), place.flatMap(([x, z]) =>
            alongX ? [z + uvo[1], x + uvo[0]] : [x + uvo[0], z + uvo[1]]
          ))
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
            strip(middle + side * (halfWide - .09) - .025, middle + side * (halfWide - .09) + .025, .009,
              MATERIAL.CARPET, [.75, .62, .38])
          }
        } else {
          for (const side of [-1, 1]) {
            strip(middle + side * halfWide - .04, middle + side * halfWide + .04, .004,
              lining.kind === 'moulded' || lining.kind === 'tiled' || lining.kind === 'poured'
                ? PANEL
                : MATERIAL.CARPET, col.map(v => v * 1.6), { rust: .5 })
          }
        }
      } else if (corr) {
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
    const channel = isLadder && room.up
      ? [[0, 0, fullWidth, hole[1]], [0, hole[3], fullWidth, fullDepth], [0, hole[1], hole[0], hole[3]], [hole[2],
        hole[1], fullWidth, hole[3]]]
      : grates.reduce((sum, grate) => {
        const halfHole = LOFT.hole
        const [x0, z0, x1, z1] = [grate.x - halfHole, grate.z - halfHole, grate.x + halfHole, grate.z + halfHole]
        return sum.flatMap(item =>
          x0 >= item[2] || x1 <= item[0] || z0 >= item[3] || z1 <= item[1]
            ? [item]
            : [[item[0], item[1], item[2], z0], [item[0], z1, item[2], item[3]], [item[0], z0, x0, z1], [x1, z0,
              item[2], z1]].filter(item => item[2] - item[0] > .01 && item[3] - item[1] > .01)
        )
      }, [[0, 0, fullWidth, fullDepth]])
    for (const item of channel) {
      flat(fullHeight - (isLadder && room.up ? .25 : 0), 0, ...item, corr || big ? STEEL : PANEL,
        corr || big ? [.8, .8, .8] : [.55, .55, .52], { occlusion: .85, rust: .75 })
    }
    const fitted = lining && !corr && !big && !isLadder && !isLift
    if (fitted) ceiling(geo, diceFor('ceiling', room.seed), lining, fullWidth, fullDepth, fullHeight, thick)
    // beams, ducts, broken ceiling panels
    if (!isLadder) {
      if (!fitted) {
        for (let x = 2; x < fullWidth; x += big ? 2 : 2) {
          if (room.along !== 'z') {
            geo.set(STEEL, [.8, .78, .75], { rust: .85 }).slab(x - .06, fullHeight - (big ? .35 : .14), thick, x + .06,
              fullHeight, fullDepth - thick, .015)
          }
        }
      }
      if (!fitted && room.along === 'z') {
        for (let z = 2; z < fullDepth; z += 2) {
          geo.set(STEEL, [.8, .78, .75], { rust: .85 }).slab(thick, fullHeight - .14, z - .06, fullWidth - thick,
            fullHeight, z + .06, .015)
        }
      }
      const alongX = room.along ? room.along === 'x' : fullWidth >= fullDepth
      const long = alongX ? fullWidth : fullDepth
      const count = alongX ? fullDepth : fullWidth
      const innerPlace = (side, y, tint) => alongX ? [side, y, tint] : [tint, y, side]
      // the rows the lamps will hang in (furnish): no pipe runs through them
      const lit = []
      const wide = lining && !corr && !big ? .34 : .18
      if (big || corr) {
        const pieces = big ? 6 : 5
        for (let index = Math.min(count / 2, pieces / 2); index < count; index += pieces)
          lit.push(Math.min(index, count - 1))
      } else {
        const rows = lampGrid(long, count, fullHeight, lampShare(room))[1]
        for (let j = 0; j < rows; j++) lit.push(count * (j + .5) / rows)
      }
      if (planned(room)) {
        plumb({ site, geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, corr, cond: condName,
          sides, foot: thick + .1 + (service?.[1] === '0' ? HALF_WIDE : 0) })
        if (corr) runs.push(...lanes(room))
      } else {
        for (let i = (item => !flow.has('water') && !flow.has('coolant') ? 0 : item)(
          fitted ? roomDice.whole(0, 1) : roomDice.whole(corr ? 3 : 1, corr ? 6 : 4)
        ); i--;) {
          let height = roomDice.pick([.03, .05, .08, .13])
          let place = thick + .15 + roomDice.random() * (count - 2 * thick - .3)
          const lower = thick + .15
          const span = count - 2 * thick - .3
          const held = type =>
            lit.some(from => Math.abs(from - type) < wide + height) ||
            runs.some(([from, to]) => Math.abs(from - type) < to + height + .03)
          // a low corridor: the thick ones keep to the sides, clear of the hanging boards
          if (corr && !room.main && height > .1) {
            const near = lower + .02
            const far = count - lower - .02
            const points = place < count / 2 ? [near, far] : [far, near]
            place = points.find(place => !held(place)) ?? place
            if (held(place)) height = .05
          }
          // never one inside another
          for (let index = 0; index < 24 && held(place); index++) place = lower + (place - lower + .13) % span
          runs.push([place, height])
          pipe(site, [innerPlace(0, fullHeight - .16 - height, place),
            innerPlace(long, fullHeight - .16 - height, place)], height,
            roomDice.pick([[.7, .7, .72], [.7, .7, .72], [1.4, .8, .5], [.9, .5, .35], [.55, .85, .8]]),
            roomDice.chance(.3) ? PANEL : STEEL)
        }
      }
      if (room.type !== 'planetarium') {
        for (let i = Math.ceil(fullWidth * fullDepth / 9); i--;) {
          const x = roomDice.between(thick + .3, fullWidth - thick - .3)
          const z = roomDice.between(thick + .3, fullDepth - thick - .3)
          if (!roomDice.chance(cond.broken)) continue
          if (roomDice.chance(.5))
            dangling(site, [x, fullHeight, z], roomDice.between(.3, big ? 3 : 1.1), roomDice.whole(2, 6))
          if (roomDice.chance(.55)) {
            cable(site, [x, fullHeight - .02, z], [
              Math.min(fullWidth - thick, Math.max(thick, x + roomDice.between(-2, 2))),
              fullHeight - .02,
              Math.min(fullDepth - thick, Math.max(thick, z + roomDice.between(-2, 2)))
            ], roomDice.between(.1, big ? 1.6 : .55), roomDice.between(.008, .025),
              roomDice.pick([[1, 1, 1], [1, 1, 1], [5, 1, .7], [1, 2, 4]]), 11)
          }
        }
      }
    }
    // the damp stands low: up a tall wall the green gives out
    if (!lining && style[1] === TILE) geo.growBase = GLAZE
    for (const side of ['z0', 'z1', 'x0', 'x1']) wall(build, side)
    if (RING.has(room.type) && Object.values(highs).some(list => list.length)) {
      const was = site.dice
      fronts.push(
        ...around(site, { width: fullWidth, depth: fullDepth, thick, seed: room.seed, decks: room.height, inWall,
          doors: Object.fromEntries(Object.keys(sides).map(side => [side, [...sides[side], ...highs[side]]])) })
      )
      site.dice = was
    }
    build.built = geo.colliders.length
    build.shell = geo.indexCount
    if (big && patchy) {
      for (let vertex = floor0; vertex < geo.vertexCount; vertex++) {
        const y = geo.pos[vertex * 3 + 1]
        if (y > 1.8 && Math.abs(geo.nor[vertex * 4 + 1]) < 40) {
          geo.mat[vertex * 4 + 2] *= Math.max(.3, 1 - (y - 1.8) * .16)
        }
      }
    }
    build.thing0 = geo.vertexCount
    // from here on it is things, not walls: metal and paint give moss little to hold on to
    geo.growBase = .16
    if (isLadder) {
      if (room.air) {
        for (const side in sides) {
          for (const hole of sides[side]) {
            if (hole.kind === 'duct') {
              inWall(side, () => {
                const solid = geo.solid
                geo.solid = false
                collar(geo, hole.along, .012, hole.width / 2, hole.height, TUBE[+!!room.big].radius - .005,
                  TUBE[+!!room.big].y)
                geo.solid = solid
              })
            }
          }
        }
      }
      buildLadder(build)
    } else if (room.type === 'station') {
      buildStation(build)
    } else if (isLift) {
      buildLift(build)
    } else if (BUILD[room.type]) {
      roomDice.shuffle(slots)
      const free = side => (u, wide, y) =>
        !sides[side].some(hole =>
          Math.abs(hole.along - u) < hole.width / 2 + wide && y < hole.height + (hole.port ? hole.y0 : 0) + .25
        )
      BUILD[room.type]({ site, geo, dice: roomDice, width: fullWidth, depth: fullDepth, height: fullHeight, thick, room,
        each: draw =>
          slots.forEach((slot, i) =>
            stand(build, slot, u =>
              inWall(slot[0], () => {
                geo.push().move(u, 0, thick)
                draw(u, i, slot[0])
                geo.pop()
              }), i < 1)
          ), hull: room.open, innerSide: room.open === 'z0' ? 'z1' : 'z0',
        inner: free(room.open === 'z0' ? 'z1' : 'z0'), turn: draw => {
          geo.push()
          if (room.open === 'z0')
            geo.move(fullWidth, 0, fullDepth).rotY(Math.PI)
          draw()
          geo.pop()
        }, walls: draw => {
          for (const wall of ['z0', 'z1', 'x0', 'x1'])
            inWall(wall, len => draw(len, free(wall)))
        } })
      if (room.type !== 'upside' &&
        (room.type !== 'quiet' && condName !== 'kept' || room.odd && room.type !== 'quiet'))
      {
        debris(build)
        grow(room.type === 'arbor' ? .07 : room.odd ? .4 : 1)
      }
      if (!room.den) {
        kit(build)
        if (room.must?.includes('floordrain') && !room.nest) grate(build)
      }
    } else {
      furnish(build)
    }
    runLate()
    if (room.type === 'fanroom') {
      for (const side in sides) {
        for (const hole of sides[side]) {
          if (hole.kind === 'fan') {
            inWall(side, len => {
              fanFrame(site, hole.along, thick, hole.width / 2, hole.height)
              const half = hole.width / 2 + .4
              const width = (hole.width + .3) / 9
              fanSwitch(site, hole.along + (hole.along + half + .25 < len ? half : -half), thick, hole.dead)
              const was = geo.solid
              geo.solid = false
              for (let i = 0; i < 9; i++) {
                geo.set(PANEL, i & 1 ? [.1, .1, .1] : [1.3, .9, .18], { rust: .4 }).slab(
                  hole.along - width * 4.5 + i * width,
                  .002,
                  thick + .5,
                  hole.along - width * 3.5 + i * width,
                  .008,
                  thick + .66,
                  0
                )
              }
              // somebody has been eating
              if (room.web) {
                const ownDice = geo.dice
                const dice = geo.dice = diceFor('old silk', room.seed)
                for (let i = Math.ceil(room.web * 3); i--;) {
                  geo.push().move(hole.along + dice.between(-1, 1) * (hole.width / 2 + .3), .01,
                    thick + dice.between(.35, 1)).rotY(dice.between(0, 6.3))
                  litter(geo, dice)
                  geo.pop()
                }
                geo.dice = ownDice
              }
              geo.solid = was
            })
          }
        }
      }
    }
    if (corr) {
      hangSigns(geo, room, doors, fullWidth, fullDepth, fullHeight, condName, live || !cut && condName === 'kept',
        roomDice, runs)
    }
  }
}
