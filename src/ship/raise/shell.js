// Floor, ceiling and walls of whatever kind of room it is, and then everything in it.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { AQUA } from '../aqua.js'
import { BATH } from '../bath.js'
import { DOME } from '../dome.js'
import { FLYING } from '../flying.js'
import { FOOD } from '../food.js'
import { HALL, RING, around } from '../gallery.js'
import { MATERIAL } from '../geo.js'
import { GIANT } from '../giant.js'
import { ODD } from '../odd.js'
import { hangSigns } from '../signs.js'
import { stairs } from '../stairs.js'
import { TOWN } from '../town.js'
import { car } from '../tram.js'
import { tunnel } from '../tunnels.js'
import { debris } from './debris.js'
import { furnish } from './furnish.js'
import { grate, kit } from './kit.js'
import { stand } from './stand.js'
import { floorCover } from './flooring.js'
import { overhead } from './overhead.js'
import { fans, collars } from './fans.js'
import { wall } from './walls.js'
import { deckSigns, buildLadder, buildStation, buildLift } from './wells.js'

const { TILE } = MATERIAL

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
    runs,
    duct,
    thick,
    fullHeight,
    lining,
    site,
    runLate,
    fronts,
    doors,
    sides,
    highs,
    inWall,
    GLAZE,
    patchy,
    floor0,
    flat,
    isLadder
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
    geo.bounds = []
    geo.growBase = .16
    steps()
    deckSigns(build, side)
    runLate()
  } else if (duct) {
    build.sheets = tunnel({ site, geo, room, width: fullWidth, depth: fullDepth, sides, inWall, wall: (...more) =>
      wall(build, ...more), cond: condName, live })
  } else {
    floorCover(build)
    overhead(build)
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
    geo.bounds = []
    // from here on it is things, not walls: metal and paint give moss little to hold on to
    geo.growBase = .16
    if (isLadder) {
      if (room.air) collars(build)
      buildLadder(build)
    } else if (room.type === 'station') {
      buildStation(build)
    } else if (isLift) {
      buildLift(build)
    } else if (BUILD[room.type]) {
      ownBuilder(build)
    } else {
      furnish(build)
    }
    runLate()
    if (room.type === 'fanroom') fans(build)
    if (corr) {
      hangSigns(geo, room, doors, fullWidth, fullDepth, fullHeight, condName, live || !cut && condName === 'kept',
        roomDice, runs)
    }
  }
}

// a kind of room that is built by a function of its own (BUILD)
function ownBuilder(build) {
  const { room, roomDice, geo, fullWidth, fullDepth, condName, thick, fullHeight, site, sides, inWall, slots, grow } =
    build
  roomDice.shuffle(slots)
  const free = side => (u, wide, y) =>
    !sides[side].some(hole =>
      Math.abs(hole.along - u) < hole.width / 2 + wide && y < hole.height + (hole.port ? hole.y0 : 0) + .25
    )
  BUILD[room.type]({ site, geo, dice: roomDice, width: fullWidth, depth: fullDepth, height: fullHeight, thick, room,
    each: draw =>
      slots.forEach((slot, i) => {
        const stands = stand(build, slot, u =>
          inWall(slot[0], () => {
            geo.push().move(u, 0, thick)
            draw(u, i, slot[0])
            geo.pop()
          }), i < 1)
        if (stands) slot[2] ||= room.type // taken: no terminal or lamp is hung in front of it
      }), hull: room.open, innerSide: room.open === 'z0' ? 'z1' : 'z0', inner: free(room.open === 'z0' ? 'z1' : 'z0'),
    turn: draw => {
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
}
