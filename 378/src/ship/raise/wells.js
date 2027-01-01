// The rooms one goes through to another deck or another place: ladder, lift, tram stop.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor } from '../../lib/chance.js'
import { cab } from '../cab.js'
import { DECK, secX, secZ, DECKS } from '../core.js'
import { pipe } from '../fittings.js'
import { railing } from '../gallery.js'
import { MATERIAL } from '../geo.js'
import { roomAt } from '../layout.js'
import { risers } from '../pipes.js'
import { districtOf, DISTRICTS, sectionName, lookOf } from '../plan.js'
import { rescue } from '../rescue.js'
import { line, PLAN } from '../sections.js'
import { text } from '../signs.js'
import { lineboard, stop, backwall } from '../stop.js'
import { platform } from '../wait.js'
import { LAMPCOL } from './common.js'
import { debris } from './debris.js'
import { ceilingLamp } from './lamps.js'

const { PANEL, STEEL, RUBBER, LAMP, CERAMIC, GLOW } = MATERIAL

export function buildLadder(build) {
  const { room, roomDice, geo, fullWidth, fullDepth, sx, sz, thick, fullHeight, site, sides, inWall, slots, grow,
    hole } = build
  const y0 = room.down ? -.2 : 0
  const deck = room.up ? DECK : 1.1
  const z = hole[1] + .02
  const depth = z + .06
  const YEL = [1.2, .85, .2]
  const worn = { rust: .8, grow: .45 }
  geo.solid = false
  geo.set(PANEL, YEL, worn)
  // where it ends, the sides open into two handrails to step out between
  for (const side of [-1, 1]) {
    const x = fullWidth / 2 + side * .24
    const width = fullWidth / 2 + side * .4
    geo.set(PANEL, YEL, worn)
    if (room.up || !room.down) {
      geo.cyl([x, y0, depth], [x, deck, depth], .024, .024, 9)
    } else {
      geo.cyl([x, y0, depth], [x, .3, depth], .024, .024, 9)
      geo.tube([[x, .28, depth], [x + side * .012, .33, depth], [width - side * .012, .6, depth], [width, .65, depth], [
        width,
        .95,
        depth
      ],
        ...Array.from({ length: 9 },
          (_, i) => [width, .97 + Math.sin(i * Math.PI / 8) * .15, depth - .17 + Math.cos(i * Math.PI / 8) * .17]), [
        width,
        .95,
        depth - .34
      ], [width, .01, depth - .34]], .021, 9)
      geo.solid = true
      geo.hit(width, .55, depth - .2, .05, 1.1, .3)
      geo.solid = false
    }
    geo.set(STEEL, [.7, .7, .7], { rust: .6 })
    if (room.down) {
      geo.slab(x - .03, -.12, hole[1] - .005, x + .03, -.05, depth, .003)
    } else {
      geo.slab(x - .06, .02, depth - .07, x + .06, .032, depth + .07, .003)
      for (const place of [-.045, .045]) {
        geo.cyl([x + place, .03, depth + .045], [x + place, .042, depth + .045], .009, .008, 6)
      }
    }
    if (room.up) geo.slab(x - .025, fullHeight - .16, hole[1] - .06, x + .025, fullHeight - .1, depth, .003)
    if (!room.up && room.down) geo.slab(width - .05, .005, depth - .39, width + .05, .017, depth - .29, .003)
  }
  // rungs in rubber sleeves
  geo.set(PANEL, YEL, worn)
  for (let y = room.down ? -.05 : .28; y < (room.up || !room.down ? deck : .3); y += .3) {
    geo.cyl([fullWidth / 2 - .24, y, depth], [fullWidth / 2 + .24, y, depth], .014, .014, 8, false)
    geo.set(RUBBER, [.5, .5, .5], { rust: 0, grow: .1 }).cyl([fullWidth / 2 - .17, y, depth], [fullWidth / 2 + .17, y,
      depth], .0165, .0165, 8, false).set(PANEL, YEL, worn)
  }
  geo.solid = true
  if (!room.down) {
    geo.set(STEEL).slab(hole[0], 0, hole[1] - .06, hole[2], .02, hole[1] + .3, .005)
  }
  const on = [fullWidth / 2, 0, depth + .42]
  const edge = [fullWidth / 2, 0, hole[3] + .34]
  const over = [fullWidth / 2, 0, hole[1] - .42]
  const raised = (pos, y) => geo.point([pos[0], pos[1] + y, pos[2]])
  const way = (down, top,
    deck) => [down ? raised(edge, deck) : raised(on, deck), raised(on, deck + .3), raised(on, deck + DECK - .1),
    top ? raised(edge, deck + DECK) : raised(over, deck + DECK)]
  const above = roomAt(room.cx, room.cy + 1, room.cz)
  site.use('ladder', [fullWidth / 2, 1.2, z + .1], { up: !!room.up, down: !!room.down,
    ups: room.up ? way(room.down, above?.up, 0) : null,
    downs: room.down ? way(roomAt(room.cx, room.cy - 1, room.cz)?.down, room.up, -DECK) : null })
  // a railing round the hole. The open side stops him too: he does not step into it by mistake
  if (room.down) {
    const was = geo.dice
    geo.dice = diceFor('railing', room.seed)
    for (const [x0, z0, x1, z1] of [[hole[0], hole[1], hole[0], hole[3]], [hole[2], hole[1], hole[2], hole[3]],
      ...(room.up ? [[hole[0], hole[1], hole[2], hole[1]]] : [])])
    {
      const points = [Math.sign(x0 + x1 - fullWidth) * .06, z0 === z1 ? -.06 : 0]
      if (room.up || x0 !== x1) railing(geo, [x0 + points[0], z0 + points[1]], [x1 + points[0], z1 + points[1]], 0)
    }
    geo.solid = true
    geo.hit(fullWidth / 2, .5, hole[3] + .03, 1.1, 1, .05)
    if (!room.up) geo.hit(fullWidth / 2, .5, hole[1] - .03, .74, 1, .05)
    geo.dice = was
  }
  const up = risers(room)
  if (up) {
    up.forEach(([tint, radius, band], i) => {
      const x = fullWidth - .72 - i * .17
      if (sides.z0.some(hole => Math.abs(hole.along - x) < hole.width / 2 + .2)) return
      pipe(site, [[x, 0, .62], [x, fullHeight, .62]], radius, tint, PANEL)
      geo.set(PANEL, band, { rust: .3, grow: .1 }).cyl([x, 1.5, .62], [x, 1.62, .62], radius + .002, radius + .002, 12,
        false)
    })
  } else {
    for (let i = 0; i < 3; i++) {
      const many = slots.length && roomDice.chance(.6) ? 1 : 0
      if (many) {
        const shift = roomDice.between(-1, 1)
        const x = shift < 0 ? .7 - shift * .28 : fullWidth - .7 - shift * .28
        if (!sides.z0.some(hole => Math.abs(hole.along - x) < hole.width / 2 + .25)) {
          pipe(site, [[x, 0, .62 + roomDice.random() * .1], [x, fullHeight, .62 + roomDice.random() * .1]],
            roomDice.between(.03, .09))
        }
      }
    }
  }
  // The sign hangs on a wall beside the way in: opposite it, the ladder stands in front and hides a line. Only where
  // there is no such wall it hangs there. A rescue line on a wall that has none
  const FACE = { z0: 'z1', z1: 'z0', x0: 'x1', x1: 'x0' }
  const bareW = ['z0', 'z1', 'x0', 'x1'].filter(side => !sides[side].length)
  const beside = bareW.filter(side => !sides[FACE[side]].length)
  const told = beside.length ? beside.slice(0, 1) : bareW
  {
    const side = bareW.find(side => !told.includes(side))
    if (side) {
      inWall(side, len => {
        geo.push().move(len / 2, 0, 0)
        rescue(geo, room.seed, thick)
        geo.pop()
      })
    }
  }
  for (const side of told) {
    inWall(side, len => { // big enough to read from the crossroads
      const u = len / 2
      const low = room.down && room.up ? 1.64 : 1.88
      geo.solid = false
      geo.set(STEEL, [.32, .33, .34], { rust: .4, grow: .2 }).slab(u - 1.05, low, thick + .085, u + 1.05, 2.56,
        thick + .114, .006)
      for (const width of [-.7, .7]) {
        for (const y of [low + .1, 2.44]) {
          geo.slab(u + width - .03, y - .03, thick, u + width + .03, y + .03, thick + .09, .003)
        }
      }
      geo.solid = true
      text(geo, 'DECK ' + room.cy, u, 2.35, thick + .12, .34, [.03, .035, .03], { width: 2 })
      if (room.up) {
        text(geo, `↑ ${room.cy + 1} ${districtOf(sx, room.cy + 1, sz).toUpperCase()}`, u, 2.02, thick + .12, .2,
          DISTRICTS[districtOf(sx, room.cy + 1, sz)].color, { width: 2 })
      }
      if (room.down) {
        text(geo, `↓ ${room.cy - 1} ${districtOf(sx, room.cy - 1, sz).toUpperCase()}`, u, room.up ? 1.78 : 2.02,
          thick + .12, .2, DISTRICTS[districtOf(sx, room.cy - 1, sz)].color, { width: 2 })
      }
    })
  }
  ceilingLamp(build, fullWidth / 2 + 1, fullDepth / 2 + 1, .85)
  grow(.6)
}

// on the far wall, over the landing: which deck this is, and what is above and below. He sees it from the door, past the
// steps going up. On the top deck there is no landing and it hangs lower. The side walls will not do: there the landing
// cuts it in two
export function deckSigns(build, door) {
  const { room, geo, fullWidth, fullDepth, sx, sz, thick, inWall, grow } = build
  inWall(door === 'z1' ? 'z0' : 'z1', len => {
    const u = room.up ? len - 1.05 : len / 2
    const low = room.up ? DECK / 2 + .85 : 1.5
    const deckAt = y => {
      const there = roomAt(room.cx, y, room.cz)
      return there && there !== room ? there : room
    }
    const both = room.up && room.down
    geo.solid = false
    geo.set(STEEL, [.32, .33, .34], { rust: .4, grow: .2 }).slab(u - .82, low + (both ? 0 : .24), thick + .01, u + .82,
      low + .98, thick + .03, .006)
    geo.solid = true
    text(geo, 'DECK ' + room.cy, u, low + .75, thick + .036, .34, [.03, .035, .03], { width: 1.56 })
    const row = (y, arrow, room) => {
      const words = `${arrow} ${room.cy} ${sectionName(sx, room.cy, sz)}`
      text(geo, words, u, low + y, thick + .036, Math.min(.2, 1.56 / (words.length * .52 + .6)), lookOf(room).color, {
        width: 1.56
      })
    }
    if (room.up) row(.42, '↑', deckAt(room.cy + 1))
    if (room.down) row(both ? .16 : .42, '↓', deckAt(room.cy - 1))
  })
  const [x, z] = door === 'z1' ? [fullWidth / 2, fullDepth - 1.5] : [fullWidth / 2, 1.5]
  ceilingLamp(build, x, z, .85)
  grow(.5)
}

// a freight cab: rails, a ribbed gate, a column of deck buttons by the door
export function buildLift(build) {
  const { room, geo, fullWidth, fullDepth, thick, fullHeight, accent, site, inWall } = build
  const yel = [1.25, .85, .2]
  geo.solid = false
  geo.set(PANEL, yel, { rust: .6 })
  for (const [x0, z0, x1, z1] of [[thick, thick, fullWidth - thick, thick + .16], [thick, fullDepth - thick - .16,
    fullWidth - thick, fullDepth - thick], [thick, thick, thick + .16, fullDepth - thick], [
    fullWidth - thick - .16,
    thick,
    fullWidth - thick,
    fullDepth - thick
  ]]) {
    geo.slab(x0, 0, z0, x1, .008, z1, .003)
  }
  geo.solid = true
  geo.set(STEEL, [1.1, 1.05, 1], { rust: .5 })
  for (const y of [.55, 1.05]) {
    geo.cyl([thick + .12, y, 1], [thick + .12, y, fullDepth - .6], .03, .03, 10).cyl([fullWidth - thick - .12, y, .6], [
      fullWidth - thick - .12,
      y,
      fullDepth - .6
    ], .03, .03, 10).cyl([.6, y, fullDepth - thick - .12], [
      fullWidth - .6,
      y,
      fullDepth - thick - .12
    ], .03, .03, 10)
  }
  geo.hit(thick + .1, .6, fullDepth / 2, .16, 1.2, fullDepth - 1.5)
  geo.hit(fullWidth - thick - .1, .6, fullDepth / 2, .16, 1.2, fullDepth - 1)
  geo.hit(fullWidth / 2, .6, fullDepth - thick - .1, fullWidth - 1, 1.2, .16)
  for (let i = 0; i < 4; i++) {
    const x = fullWidth * (i + .5) / 4
    geo.set(LAMP, [1, .82, .55], { variant: 1 }).slab(x - .55, fullHeight - .07, fullDepth / 2 - .12, x + .55,
      fullHeight - .04, fullDepth / 2 + .12, .005)
    geo.set(STEEL, [.7, .7, .7]).slab(x - .6, fullHeight - .05, fullDepth / 2 - .17, x + .6, fullHeight,
      fullDepth / 2 + .17, .01)
  }
  site.lamp([fullWidth * .3, fullHeight - .3, fullDepth / 2], LAMPCOL.warm, 1, 9)
  site.lamp([fullWidth * .75, fullHeight - .3, fullDepth / 2], LAMPCOL.warm, 1, 9)
  cab({ site, geo, width: fullWidth, depth: fullDepth, height: fullHeight, thick, inWall, seed: room.seed, accent })
  text(geo, 'LOAD 9 TONNES', 4.6, 2.3, thick + .02, .14, [.03, .03, .03], { width: 1.5 })
  geo.push().move(0, .013, 0)
  debris(build)
  geo.pop()
}

// the car stands behind the sliding door in the long wall, in its tunnel
export function buildStation(build) {
  const { room, live, roomDice, geo, fullWidth, fullDepth, cut, sx, sz, condName, district, thick, fullHeight, lining,
    site, sides, inWall, grow } = build
  // now the car is at z = D
  geo.push()
  if (sides.z0.some(hole => hole.kind === 'gate' && Math.abs(hole.along - fullWidth / 2) < .1)) {
    geo.move(fullWidth, 0, fullDepth).rotY(Math.PI)
  }
  const works = live || !cut && condName === 'kept' || roomDice.chance(.75)
  const tint = district.color.map(v => .1 + v * 2)
  geo.solid = false
  geo.set(CERAMIC, [.85, .83, .74], { rust: .2, grow: .1, variant: 4 }).slab(thick, 0, fullDepth - thick - .87,
    fullWidth - thick, .008, fullDepth - thick - .72, .002)
  geo.set(STEEL, [1.1, 1.05, .95], { rust: .4 })
  for (let i = 0; i < 9; i++) {
    geo.slab(fullWidth / 2 - .9, .002, fullDepth - thick - .62 + i * .065, fullWidth / 2 + .9, .012,
      fullDepth - thick - .59 + i * .065, .002)
  }
  geo.push().move(fullWidth / 2, 0, fullDepth - thick).rotY(Math.PI)
  geo.set(CERAMIC, [.92, .91, .86], { rust: .15, grow: .2, variant: 4 })
  for (const side of [-1, 1]) {
    geo.slab(Math.min(side * 1.12, side * 1.6), 0, .0, Math.max(side * 1.12, side * 1.6), 2.75, .16, .04)
  }
  geo.slab(-1.6, 2.52, 0, 1.6, 2.98, .2, .04)
  geo.set(GLOW, works ? [.15, .95, .42] : [.03, .05, .04], { variant: 1, rust: 0, grow: 0 }).cyl([1.36, 1.5, .16], [
    1.36,
    1.5,
    .175
  ], .05, .046, 16)
  text(geo, 'TRAMS', 0, 2.75, .204, .24, tint, { lamp: 1, ink: works ? 2 : 0, width: 1.6 })
  for (const side of [-1, 1]) {
    text(geo, sectionName(sx, room.cy, sz), side * 4.4, 2.3, .03, .34, district.color, { lamp: 1, ink: works ? 2 : 0,
      width: 3 })
    geo.hit(side * 4.4, 2.3, .03, 3, .36, .05)
    geo.hit(side * 7.4, 1.45, .03, 1.5, 1, .06)
  }
  const names = line().map(item => sectionName(secX(item.station.cx), item.station.cy, secZ(item.station.cz)))
  const here = line().findIndex(item => item.station.id === room.id)
  {
    const rows = names.map((name, i) => [name, i === here]).reverse()
    for (const x of [-7.4, 7.4]) {
      lineboard(geo, x, { line: rows, tint, deck: room.cy, at: [(room.cx + 2) / PLAN.cellsLong, room.cy / DECKS] })
    }
  }
  geo.pop()
  if (works) site.lamp([fullWidth / 2, 2.35, fullDepth - thick - .7], LAMPCOL.warm, 1, 7)
  geo.set(LAMP, works ? LAMPCOL.warm : [.09, .085, .08], { variant: works ? 1 : 0 }).slab(fullWidth / 2 - .7, 2.49,
    fullDepth - thick - .19, fullWidth / 2 + .7, 2.52, fullDepth - thick - .03, .006)
  geo.solid = true
  for (const x of [4, fullWidth - 4]) ceilingLamp(build, x, 2.4, .9)
  {
    const dice = diceFor('departures', room.seed)
    const was = [geo.dice, site.dice]
    const lines = []
    for (let i = 1; i < names.length; i++) {
      for (const side of [1, -1]) {
        if (lines.length < 4 && names[here + i * side]) {
          lines.push([names[here + i * side],
            dice.pick(['HELD', 'DELAYED', 'BOARDING', 'BOARDING', 'NO CREW', 'BOARDING'])])
        }
      }
    }
    geo.dice = site.dice = dice
    platform({ site, geo, dice, height: fullHeight, on: works, lines, col: district.color }, fullWidth, 6.9)
    ;[geo.dice, site.dice] = was
  }
  stop({ site, seed: room.seed, height: lining ? fullHeight - .1 : fullHeight, on: works, tint,
    tile: lining?.tile || [.95, .97, .95] }, fullWidth, fullDepth, thick, 6.9 * .55)
  geo.pop()
  {
    const back = sides.z0.some(hole => hole.kind === 'gate' && Math.abs(hole.along - fullWidth / 2) < .1)
      ? 'z1'
      : 'z0'
    const flip = back === 'z1'
    const shown = flip ? [...names].reverse() : names
    if (names.length > 1) {
      inWall(back, () =>
        backwall({ site, seed: room.seed, on: works, tint, names: shown, here: flip ? names.length - 1 - here : here,
          free: (u, wide, y) =>
            !sides[back].some(hole => Math.abs(hole.along - u) < hole.width / 2 + wide) }, fullWidth, thick))
    }
  }
  debris(build)
  grow(.7)
}
