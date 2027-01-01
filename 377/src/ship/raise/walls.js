// The walls: stretches between openings, their panels, what hangs on them, and the plates beside the doors.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor, chanceOf, numberOf } from '../../lib/chance.js'
import { each } from '../../rooms/index.js'
import { DECK, secX, secZ } from '../core.js'
import { HALF_WIDE, INWARD, HIGH, goesOn, passage } from '../crawlway.js'
import { pipe, rose } from '../fittings.js'
import { RING, balcony } from '../gallery.js'
import { MATERIAL, plank, TILED as PITCH } from '../geo.js'
import { lightSwitch, doorPlate } from '../innards.js'
import { planned } from '../pipes.js'
import { lookOf, wetRoom, COAMING, sectionName, nameOf, DISTRICTS, districtOf } from '../plan.js'
import { PICTURED } from '../posters.js'
import { text } from '../signs.js'
import { bay, crown } from '../walls.js'
import { codeTint } from './common.js'
import { LINED, bandsOf, infill, shoulder } from './infill.js'
import { torn, rathole } from './torn.js'
import { windowWall } from './windows.js'

const { PANEL, STEEL, TREAD, TILE, DIRT, CERAMIC, PAPER } = MATERIAL

// how often a wall panel has something on it, and what (the numbers are in posters.js)
const POSTERS = each('posters')

// how wide a plate's soft edge is: wider where the picture is coarse
const JOINT = [.012, .02, .032]

// a door frame wears the colour of what lies behind it
const doorTint = to => lookOf(to).color.map(v => Math.min(1.5, .12 + v * 2))

export function wall(build, side) {
  const { room, live, roomDice, geo, cut, corr, condName, tide, keypads, thick, fullHeight, wet, lining, accent, site,
    sides, highs, service, behind, ways, inWall, nooks, bits, slots, over } = build
  build.sideNow = side
  inWall(side, len => {
    const holes = sides[side].sort((a, b) => a.along - b.along)
    let u = 0
    const segs = []
    const cols = new Map()
    for (const hole of highs[side]) {
      const along = hole.along.toFixed(1)
      ;(cols.get(along) || cols.set(along, []).get(along)).push(hole)
    }
    // how far up the wall over a door goes before the next opening
    const lid = hole => {
      const col = cols.get(hole.along.toFixed(1))
      return col ? Math.min(...col.map(item => item.bottom)) * DECK : fullHeight
    }
    for (const hole of [...holes,
      ...[...cols.values()].map(list => list[0]).filter(hole =>
        !holes.some(item => Math.abs(item.along - hole.along) < 1)
      )]
      .sort((a, b) => a.along - b.along))
    {
      segs.push([u, hole.along - hole.width / 2])
      u = hole.along + hole.width / 2
    }
    segs.push([u, len])
    for (const col of cols.values()) {
      highDoors(build, col.sort((a, b) => a.bottom - b.bottom), holes.find(item =>
        Math.abs(item.along - col[0].along) < 1
      ), len)
    }
    for (const hole of holes) {
      if (hole.kind !== 'window') {
        const left = hole.along - hole.width / 2
        const right = hole.along + hole.width / 2
        // where the passage opens into a doorway the frame is cut
        const halfWide = side === service ? -HALF_WIDE : 0
        const jamb = (x0, x1, z0, y1, bevel) => {
          if (!halfWide) return geo.slab(x0, 0, z0, x1, y1, thick + .06, bevel)
          geo.slab(x0, 0, INWARD - .02, x1, y1, thick + .06, bevel).slab(x0, HIGH, halfWide + z0, x1, y1, thick + .05,
            bevel)
        }
        if (halfWide) {
          // the lining lies 4 mm behind the face of the frame: level with it the two flicker
          for (const [x, width] of [[left, -1], [right, 1]]) {
            geo.set(PANEL, [.62, .63, .6], { rust: .5 }).slab(Math.min(x + width * .004, x + width * .05),
              hole.height > HIGH ? HIGH : 0, halfWide, Math.max(x + width * .004, x + width * .05), hole.height + .02,
              thick, .004)
            geo.set(CERAMIC, [.9, .5, .08], { rust: .2, grow: .1 }).slab(x - .006, .12, INWARD + .01, x + .006,
              HIGH - .06, INWARD + .05, .001).slab(x - .006, HIGH, .06 - HALF_WIDE, x + .006, HIGH + .035, INWARD, .001)
            geo.hit(x + width * .03, (HIGH + hole.height) / 2 + .05, (thick - HALF_WIDE) / 2, .06, hole.height - HIGH,
              thick + HALF_WIDE)
          }
        }
        geo.set(STEEL, [.9, .9, .9], { rust: .6 }) // jambs + lintel
        if (hole.kind === 'open') {
          for (const x of [left, right]) {
            if (!behind(side, x)) jamb(x - .07, x + .07, -.005, hole.height, .012)
          }
          geo.set(...over, { rust: .6 }).slab(left, hole.height - .02, halfWide, right,
            lid(hole) + (lid(hole) < fullHeight ? 0 : .05), thick, .01)
        } else {
          const yel = room.type !== 'medbay' && roomDice.chance(.4)
          lining?.timber && hole.kind !== 'gate' && !corr
            ? geo.set(MATERIAL.TIMBER, lining.kind === 'boards' ? lining.wash : lining.wood, { rust: .1 })
            : geo.set(PANEL, corr && hole.to
              ? doorTint(hole.to)
              : hole.to?.type === 'corridor'
              ? codeTint(lookOf(hole.to).color)
              : yel
              ? [1.2, .8, .2]
              : accent, { rust: .8 })
          jamb(left - .16, left, 0, hole.height + .16, .02)
          jamb(right, right + .16, 0, hole.height + .16, .02)
          geo.slab(left, hole.height, halfWide, right, hole.height + .16, thick + .06, .02)
          if (fullHeight > hole.height + .16) {
            overDoor(build, hole, left - .16, right + .16, hole.height + .16, lid(hole), side)
          }
          if (!corr && hole.kind === 'door' && !build.switched && !wet && !room.den && !room.nest &&
            room.type !== 'lift')
          {
            build.switched = true
            lightSwitch(site, left - .08, thick + .06)
          }
          if ((hole.kind === 'door' || hole.kind === 'gate' || hole.kind === 'dead') && !hole.lock && !wet &&
            !(lining?.timber && hole.kind !== 'gate' && !corr) &&
            chanceOf('keypad', room.seed, hole.along * 4 | 0, side.charCodeAt(0) * 2 + +side[1]) < .72)
          {
            keypads.push(doorPlate(geo, right + .08, thick + .06, hole.key))
          }
          geo.set(TREAD, [.8, .8, .8], { rust: .7 }).slab(left, -.02, halfWide, right, .012, thick + .1, .005)
          if (fullHeight > hole.height + .42 && hole.to && hole.kind !== 'vent')
            nameplate(build, hole, (left + right) / 2, thick + .012)
          geo.hit((left + right) / 2, (hole.height + lid(hole)) / 2, (thick + halfWide) / 2, hole.width,
            lid(hole) - hole.height, thick - halfWide)
        }
      }
    }
    // a raised sill keeps the water where it is
    if (wet) {
      for (const hole of holes) {
        if (hole.kind !== 'window' && hole.kind !== 'vent' && !wetRoom(hole.to)) {
          const left = hole.along - hole.width / 2
          const width = hole.along + hole.width / 2
          geo.set(PANEL, [1.2, .8, .2], { rust: .9 }).slab(left, 0, .075, width, COAMING, thick + .04, .025).set(
            STEEL,
            [1.1, 1.05, 1],
            { rust: .5 }
          ).slab(left, COAMING - .012, .07, width, COAMING, thick + .045, .005)
          geo.hit(hole.along, COAMING / 2, (thick + .115) / 2, hole.width, COAMING, thick - .035)
        }
      }
    }
    for (const [breadth, wide] of segs) {
      if (wide - breadth > .05 && !(behind(side, breadth) && behind(side, wide))) {
        if (side === service) {
          const low = side === 'z0' || side === 'x1'
          const end = edge => goesOn(room, low === !!edge ? 1 : 0)
          const shut = [breadth === 0 && !end(0), wide === len && !end(1)]
          // 4 mm behind the wall across its end: level with it the two flicker
          passage({ site, geo, room, thick, live: live || !cut, cond: condName, doors: ways },
            breadth + (shut[0] ? .004 : 0), wide - (shut[1] ? .004 : 0), shut)
          shut.forEach((shutter, i) => {
            if (shutter) {
              geo.set(...over, { rust: .6 }).slab(i ? wide - .06 : breadth, 0, -HALF_WIDE, i ? wide : breadth + .06,
                fullHeight, thick - .012, .004)
            }
          }) /* what one sees of its end from a corridor without one */
          geo.hit((breadth + wide) / 2, fullHeight / 2, (thick + INWARD) / 2, wide - breadth, fullHeight,
            thick - INWARD)
        }
        // tide line
        if (wet && tide) {
          geo.solid = false
          geo.set(DIRT, [.75, .8, .55], { grow: .9 }).slab(breadth + .02, tide - .03, thick, wide - .02, tide + .045,
            thick + .02, .004)
          geo.solid = true
        }
        if (side !== service)
          geo.hit((breadth + wide) / 2, fullHeight / 2, thick / 2, wide - breadth, fullHeight, thick)
        geo.set(STEEL, [.55, .55, .55], { occlusion: .45, rust: .7 }).quad([breadth, 0, thick - .13], [wide, 0,
          thick - .13], [wide, fullHeight, thick - .13], [
          breadth,
          fullHeight,
          thick - .13
        ])
        const width = breadth === 0 ? thick : breadth + .16 * (breadth > 0)
        const count = wide === len ? len - thick : wide - .16
        bays(build, width, count, side, len - thick)
      }
    }
    if (holes.length < 1 || corr) { /* conduits along the whole wall */ }
    for (const hole of holes) {
      if (hole.kind === 'window') windowWall(build, hole, len)
    }
    // prop slots, one per 3-4 m of unbroken wall
    for (const [first, amount] of segs) {
      const long = amount - first - (first === 0 ? thick : .2) - (amount === len ? thick : .2)
      const start = first === 0 ? first + thick : first + .2
      const count = Math.floor(long / 3.0)
      for (let i = 0; i < count; i++) {
        slots.push([side, start + (i + .5) * long / count, undefined, [first === 0 ? thick : first + .12,
          amount === len ? len - thick : amount - .12]])
      }
      if (corr && !count && long > 2) nooks.push([side, start + long / 2])
      if (!corr && !count && long > .7) {
        bits.push([side, start + long / 2, undefined, [first === 0 ? thick : first + .12,
          amount === len ? len - thick : amount - .12]])
      }
    }
  })
}

// The wall over a door. Where the walls are wood it is boards, not one wide sheet that looks bought yesterday, and they
// end under the same rail as beside the door
function overDoor(build, hole, x0, x1, bottom, top, side) {
  const { room, geo, big, thick, fullHeight, lining, over } = build
  if (over[0] !== MATERIAL.TIMBER) return infill(build, x0, x1, bottom, top)
  const [up, rail, wash] = lining.flip ? [9, 0] : crown(lining.kind, big ? LINED : fullHeight)
  const end = Math.min(up, top)
  if (up + rail < top - .04) infill(build, x0, x1, Math.max(bottom, up + rail), top, { plain: [PANEL, wash] })
  if (end - bottom < .06) return
  infill(build, x0, x1, bottom, end)
  const was = geo.dice
  const dice = geo.dice = diceFor('door frame', room.seed, hole.along * 4 | 0, side.charCodeAt(0) * 2 + +side[1])
  const count = Math.max(1, Math.round((end - bottom) / .17))
  const height = (end - bottom) / count
  const solid = geo.solid
  geo.solid = false
  for (let i = 0; i < count; i++) {
    geo.set(MATERIAL.TIMBER, plank(dice, over[1], .6, .98)).slab(x0, bottom + i * height + .002, thick - .02, x1,
      bottom + (i + 1) * height - .003, thick + .008 + (i & 1) * .004, .004)
  }
  if (rail && up < top) {
    geo.set(MATERIAL.TIMBER, over[1], { rust: 0 }).slab(x0, up, thick - .1, x1, Math.min(up + rail, top), thick + .02,
      .008)
  }
  geo.dice = was
  geo.solid = solid
}

// one above the other in the same stretch of wall. below: the door on the floor there, if there is one
export function highDoors(build, col, below, len) {
  const { room, geo, thick, fullHeight, site, fronts, sides } = build
  const wide = Math.max(...col.map(hole => hole.width), below?.width || 0)
  const left = col[0].along - wide / 2
  const width = col[0].along + wide / 2
  const fill = (y0, top) => {
    if (top - y0 < .05) return
    infill(build, left - .16, width + .16, y0, top)
    geo.hit((left + width) / 2, (y0 + top) / 2, thick / 2, wide, top - y0, thick)
  }
  if (!below) fill(0, col[0].bottom * DECK)
  col.forEach((hole, i) => {
    const y = hole.bottom * DECK
    const top = col[i + 1] ? col[i + 1].bottom * DECK : fullHeight
    fill(y + hole.height, top)
    geo.set(STEEL, [.9, .9, .9], { rust: .6 })
    for (const width of [hole.along - hole.width / 2, hole.along + hole.width / 2]) {
      geo.slab(width - .07, y, -.005, width + .07, y + hole.height, thick + .06, .012)
    }
    geo.slab(hole.along - hole.width / 2, y + hole.height - .06, -.005, hole.along + hole.width / 2,
      y + hole.height + .06, thick + .06, .012)
    geo.set(TREAD, [.8, .8, .8], { rust: .7 }).slab(hole.along - hole.width / 2, y - .02, 0,
      hole.along + hole.width / 2, y + .012, thick + .1, .005)
    geo.hit(hole.along, y - .1, thick / 2, hole.width, .2, thick)
  })
  if (room.type !== 'atrium' && !RING.has(room.type)) {
    for (const hole of col) {
      const doorsAt = sides[build.sideNow].filter(other => other.kind !== 'window').map(other => other.along)
      const roomFor = spot => {
        const x = hole.along + spot * 2.4
        return x > 1.2 && x < len - 1.2 && !doorsAt.some(u => Math.abs(u - x) < 1.5) &&
          !col.some(other => other !== hole && other.go === spot)
      }
      hole.go = roomFor(1) ? 1 : roomFor(-1) ? -1 : hole.along < len / 2 ? 1 : -1
      const draw = balcony(site, hole, thick, hole.go)
      const pos = geo.point([draw[0], draw[1], draw[2]])
      const edge = geo.point([draw[3], draw[4], draw[5]])
      fronts.push([Math.min(pos[0], edge[0]), draw[1] + .1, Math.min(pos[2], edge[2]), Math.max(pos[0], edge[0]),
        draw[4], Math.max(pos[2], edge[2])])
    }
  }
}

export function hang(build, x0, x1, z, left, right, side) {
  const { room, roomDice, geo, big, condName, thick, hung, prints, posters, free, along, nearFrame, hangsIn } = build
  // something somebody hung up
  const poster = POSTERS[room.type]
  if (poster && !big && x1 - x0 > .62 && condName !== 'foul' &&
    chanceOf('picture', room.seed, x0 * 8 | 0, side.charCodeAt(0) * 2 + +side[1]) <
      poster[0] * (condName === 'green' ? .5 : 1) &&
    !(room.main && Math.abs((left + right) / 2 - (x0 + x1) / 2) < 1.7) &&
    !nearFrame(geo.point([(x0 + x1) / 2, 0, thick]), .5))
  {
    // unless something came to stand there
    const pictureSeed = numberOf('which picture', room.seed, x0 * 8 | 0, side.charCodeAt(1))
    const width = ((pictureSeed >> 8) % 100) / 100
    free([(x0 + x1) / 2 - .3, 1.4, thick, (x0 + x1) / 2 + .3, 2.2, thick + .2], () => {
      const at = geo.point([(x0 + x1) / 2, 0, thick])
      if (along.some(item => Math.hypot(item[0] - at[0], item[2] - at[2]) < 1.05)) return
      if (hangsIn(geo.aabb((x0 + x1) / 2, 1.8, thick + .06, .56, .72, .1))) return
      hung.push(at)
      geo.solid = false
      geo.push().move((x0 + x1) / 2 + (width - .5) * .08, 1.78 + ((pictureSeed >> 4) % 10) * .008, z).rotZ(
        (width - .5) * .07
      )
      const variant = poster[1][pictureSeed % poster[1].length]
      const name = PICTURED[variant]
      const seed = numberOf('crooked', room.seed, pictureSeed & 255)
      if (name) {
        prints.push({ name, seed, level: condName === 'kept' ? 'kept' : condName === 'worn' ? 'worn' : 'foul',
          matrix: geo.matrix.slice() })
      } else {
        geo.set(PAPER, [1, .97, .88], { variant, rust: .5, grow: .5 }).slab(-.24, -.32, 0, .24, .32, .004, .001)
      }
      const [power, phase] = name ? [.205, .325] : [.22, .3]
      geo.set(STEEL, [1.6, 1.6, 1.6], { rust: .4 })
      for (const [u, v] of [[-power, phase], [power, phase], [-power, -phase]]) {
        geo.slab(u - .012, v - .012, .003, u + .012, v + .012, .007, .001)
      }
      geo.hit(0, 0, .03, .46, .66, .06)
      geo.pop()
      geo.solid = true
    }, posters)
    for (let i = 0; i < 4; i++) roomDice.random()
  }
}

export function bays(build, left, right, side, inner) {
  const { room, roomDice, geo, style, corr, big, sx, sz, condName, cond, district, thick, fullHeight, flow, lamps,
    lining, liningDice, wallTint, site, late, meets, frames, ribs, signs, pipes, plates, duo, TILED, spill } = build
  const long = right - left
  const tone = style[1] === TILE && TILED ? TILED.wall : wallTint
  if (long < .08) return
  const count = Math.max(1, Math.round(long / (fullHeight > 9 ? 2 : 1.15)))
  const width = long / count
  const layer = style[1] === TILE ? TILE : PANEL
  // panels meet in a joint
  const tiled = !lining && layer === TILE
  const joint = x => tiled && x > left + .1 && x < right - .1 ? Math.round(x / PITCH) * PITCH : x
  // the line of light along a moulded wall: a soft lamp for every few metres that are lit. It only shines where no
  // ceiling lamp does (collectLamps)
  let from = null
  const strip = to => {
    if (from === null) return
    const rows = Math.ceil((to - from) / 4.5)
    const line = lining.line || [.75, .7, .6]
    for (let j = 0; j < rows; j++) {
      const pos = geo.point([from + (to - from) * (j + .5) / rows, 1.17, thick + .65])
      if (lamps.some(lamp => lamp[8] && Math.hypot(lamp[0] - pos[0], lamp[2] - pos[2]) < 3.4)) continue
      lamps.push([...pos, ...line.map(v => Math.min(1, v) * .42), 1, 3.9, 1])
    }
    from = null
  }
  for (let i = 0; i < count; i++) {
    const x0 = joint(left + i * width) - (i === 0 && left === thick ? .02 : 0)
    const x1 = joint(left + (i + 1) * width) +
      (i === count - 1 && right === inner
        ? .02
        : 0) /* into the corner, or a black line shows where two walls do not quite meet */
    const missing = width > .5 && roomDice.chance(.13 * cond.broken)
    const height = big ? LINED : fullHeight
    const liningHigh = lining
      ? (big ? bandsOf(build) : [0, fullHeight])
      : bandsOf(build)
    if (!lining || missing) strip(x0)
    if (lining && !missing) {
      if (bay(geo, liningDice, lining, x0, x1, thick, height, i)) {
        from ??= x0
        if (i === count - 1) strip(x1)
      } else {
        strip(x0)
      }
      hang(build, x0, x1, thick + (lining.kind === 'moulded'
        ? .018
        : lining.kind === 'boards' || lining.kind === 'panelled'
        ? .004
        : lining.kind === 'tiled' && !lining.line
        ? .016
        : 0), left, right, side)
    } else if (lining) torn(build, x0, x1, .02, height, width)
    for (let index = lining ? big ? 2 : 9 : 0; index < liningHigh.length - 1; index++) {
      const y0 = liningHigh[index]
      const y1 = liningHigh[index + 1]
      const z = thick - roomDice.between(0, .012)
      const top = index === liningHigh.length - 2
      if (index === 0) {
        geo.set(STEEL, [.8, .8, .8], { rust: .8, grow: .8 }).slab(x0 + .004, y0, thick - .1, x1 - .004, y1 - .006,
          thick + .015, .012)
        continue
      }
      // torn-off panel: guts of the ship
      if (missing && index === (i % 2) + 1 || roomDice.chance(.035 * cond.broken)) {
        torn(build, x0, x1, y0, y1, width)
        continue
      }
      const kind = roomDice.random()
      const lay = layer === TILE || !top || duo ? layer : STEEL
      const wallTint = duo ? duo[y1 < shoulder(big) ? 0 : 1] : tone
      // louvred: used air goes back through it, from the room to the corridor
      if (kind < .1 && width > .6 && lay === PANEL && spill((x0 + x1) / 2)) {
        geo.set(STEEL, [.7, .7, .7], { occlusion: .5 }).slab(x0 + .01, y0 + .01, thick - .1, x1 - .01, y1 - .01,
          thick - .06, .004)
        geo.set(PANEL, wallTint, { rust: .7 })
        for (let y = y0 + .05; y < y1 - .05; y += .06) {
          geo.push().move((x0 + x1) / 2, y, thick - .02).rotX(.6)
          geo.box(0, 0, 0, width - .06, .05, .008, .003)
          geo.pop()
        }
        for (const x of [x0 + .02, x1 - .02]) {
          geo.slab(x - .02, y0 + .01, thick - .1, x + .02, y1 - .01, thick + .01, .004)
        }
      } else {
        // the joint is a shallow groove in the plates themselves
        geo.set(lay, top && lay === STEEL ? [1, 1, 1] : wallTint, { rust: .5 + roomDice.between(-.15, .3) })
        if (tiled) {
          geo.skip = [numberOf('skip across', room.seed, i) % 8, numberOf('skip along', room.seed, index, i) % 8]
          geo.slab(x0, y0, thick - .1, x1, y1, thick - .006, 0)
          geo.skip = null
        } else {
          geo.press(x0, y0, x1, y1, z, JOINT[geo.low || 0], thick - .022, { back: thick - .1 })
        }
        // raised inner plate: soft edges, a square one is a black line one dot wide from across the room
        if (kind > .85 && width > .7 && index > 0) {
          if (tiled) {
            geo.dice?.random()
          } else {
            geo.press(x0 + .12, y0 + .1, x1 - .12, y1 - .1, z + .02, JOINT[geo.low || 0] * 1.4, z - .002, {
              steep: .75
            })
          }
        }
        if (index === 2 && !big) {
          hang(build, x0, x1, tiled ? thick - .002 : z + (kind > .85 ? .032 : .008), left, right, side)
        }
        if (kind > .6 && kind < .66 && !top && (corr || index > 1)) {
          geo.solid = false
          geo.set(PAPER, [1, .95, .8], { variant: 4 + roomDice.whole(0, 3), rust: .5 }).slab(x0 + .1, y1 - .42, z,
            x0 + .42, y1 - .12, z + .004, .001)
          geo.solid = true
        }
      }
    }
    if (!lining && i > 0 && roomDice.chance(corr || big ? .5 : .25)) {
      roomDice.random()
      ribs.push([geo.matrix.slice(), x0])
    }
  }
  // district stripe
  if (corr && !lining && long > .5 && roomDice.chance(condName === 'foul' ? .5 : .9)) {
    geo.set(PANEL, district.color.map(v => v * 1.9), { rust: .6 }).slab(left + .02, 1.24, thick, right - .02, 1.36,
      thick + .031, .003)
  }
  if (room.main && long > 3.2 && condName !== 'foul' && roomDice.chance(.45)) {
    const str = `DECK ${room.cy}  ${sectionName(sx, room.cy, sz)}`
    plates.push([geo.point([(left + right) / 2, 0, thick]), str.length * .052 + .85])
    signs.push(geo.aabb((left + right) / 2, 1.83, thick + .05, str.length * .104 + .28, .32, .1))
    geo.set(STEEL, [.8, .8, .8], { rust: .5 }).slab((left + right) / 2 - str.length * .052 - .12, 1.68, thick,
      (left + right) / 2 + str.length * .052 + .12, 1.98, thick + .05, .008)
    text(geo, str, (left + right) / 2, 1.83, thick + .052, .2, [.03, .035, .03], { width: str.length * .104 + .16 })
  }
  // conduits
  // nothing runs across the deck signs, or over the padding of the flying hall
  if (room.type === 'ladder' || room.type === 'drift') return
  // water and coolant only where the plan brings them
  const COATS = [[.7, .7, .72]] /* cables, everywhere */
  if (!planned(room) || flow.has('water')) COATS.push([1.5, .85, .55])
  if (!planned(room) || flow.has('coolant')) COATS.push([.55, .85, .8])
  // it stops at whatever tall thing stands there, as if it went in
  const many = corr ? roomDice.whole(1, 4) : lining ? 0 : roomDice.whole(0, 2)
  for (let i = 0; i < many && long > .7; i++) {
    const y = (big ? 3 : 2.4) + i * .13
    const width = roomDice.pick([.02, .03, .045])
    const col = roomDice.pick(COATS)
    const matrix = geo.matrix.slice()
    const kept = draw => site.keep?.some(to => [0, 1, 2].every(j => to[j] < draw[j + 3] && to[j + 3] > draw[j]))
    late.push(() => {
      geo.push()
      geo.matrix = matrix
      let x = left - .02
      let start = x
      const run = end => {
        const indexCount = geo.indexCount
        const inA = start < left && left > thick + .01
        const inB = end > right && right < frames[side][3] - thick - .01
        const place = [[start, y, thick + .1], [end, y, thick + .1]]
        if (end - start < .5) return /* beside a door it turns into the wall, with a collar round it */
        if (inA) place.splice(0, 1, [left + .05 + width, y, thick - .02], [left + .05 + width, y, thick + .1])
        if (inB) place.splice(-1, 1, [right - .05 - width, y, thick + .1], [right - .05 - width, y, thick - .02])
        pipe(site, place, width, col)
        if (inA) rose(geo, left + .05 + width, y, thick + .004, width * 1.7)
        if (inB) rose(geo, right - .05 - width, y, thick + .004, width * 1.7)
        pipes.push([indexCount, geo.indexCount])
      }
      for (; x < right; x += .1) {
        if (meets(geo.aabb(x + .05, y, thick + .1, .1, .06, .06), .01) ||
          kept(geo.aabb(x + .05, y, thick + .1, .1, .06, .06)))
        {
          if (start !== null) run(x + .03)
          start = null
        } else if (start === null) start = x - .03
      }
      if (start !== null) run(right + .02)
      geo.pop()
    })
  }
  if (roomDice.chance(.35)) {
    const x = roomDice.between(left, right)
    if (condName !== 'kept') rathole(build, x)
  }
}

export function nameplate(build, hole, x, z) {
  const { room, live, roomDice, geo, cut, corr, condName, district } = build // what is behind this door
  if (condName !== 'kept' && roomDice.chance({ worn: .08, green: .25, foul: .3 }[condName])) return
  const osx = secX(hole.other[0])
  const osz = secZ(hole.other[2])
  let str = hole.kind === 'gate' && corr
    ? sectionName(osx, room.cy, osz)
    : hole.to.type === 'corridor'
    ? (corr ? '' : 'EXIT')
    : nameOf(hole.to)
  let col = hole.kind === 'gate'
    ? DISTRICTS[districtOf(osx, room.cy, osz)].color
    : hole.to.type === 'corridor'
    ? [.05, .22, .1]
    : corr
    ? lookOf(hole.to).color
    : district.color
  if (!str) return
  if (hole.to.type !== 'corridor' && hole.kind !== 'gate' && str.length < 9) {
    str += ' ' + String(hole.to.index).padStart(2, '0')
  }
  geo.set(STEEL, [.8, .8, .8], { rust: .5 }).slab(x - hole.width / 2 - .1, hole.height + .19, z - .01,
    x + hole.width / 2 + .1, hole.height + .43, z + .03, .006)
  text(geo, str, x, hole.height + .31, z + .032, .2, col, { lamp: 1, width: hole.width + .14,
    ink: live || !cut && condName === 'kept' ? 2 : 0 })
}
