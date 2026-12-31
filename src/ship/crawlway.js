// The robots' own way through the ship, inside one wall of the main corridors. The plan (src/plan/crawl.js) says which
// wall, and where the hatches are.
// That wall stands BY metres further into the corridor than the other one (the frame of that side in rooms.js is
// moved), and the passage lies behind it.
// Doorways in it are deep recesses, and the passage opens into them on both sides: there a robot crosses, and there a
// crouched person gets in. A
// pressure door ends it, for that wall must hold. The hatches in the face of the wall are the robots' (homes in
// bots.js). Inside is z -BY + .04 to IN.
import { MATERIAL } from './geo.js'
import { CELL } from './core.js'
import { PLAN } from './sections.js'
import { roomAt, doorsOf } from './layout.js'
import { HOLE } from './bots.js'
import { diceFor } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, LAMP, GLOW, CERAMIC, GRATE } = MATERIAL
const SHELL = [.88, .88, .85]
// IN: how far behind the wall's face (at `thick`) it is hollow, from the wall's own plane. HIGH: clear height, as low
// as somebody crouching (.95 and a little) gets through
export const HALF_WIDE = .48
export const INWARD = .29
export const HIGH = 1.06
const SIDE = ['x0', 'x1', 'z0', 'z1']
const cellsOf = room =>
  Array.from({ length: Math.max(room.width, room.depth) }, (_, i) =>
    room.cx + (room.along === 'x' ? i : 0) +
    PLAN.cellsLong * (room.cz + (room.along === 'x' ? 0 : i) + PLAN.cellsWide * room.cy))

export function serviceSide(room) { // 'x0', 'x1', 'z0' or 'z1', or null
  if (!PLAN?.crawl || !room?.main) return null
  for (const cell of cellsOf(room)) {
    const side = PLAN.service[cell]
    if (PLAN.crawl.used[cell] && side >= 0 && side >> 1 === (room.along === 'x' ? 1 : 0)) return SIDE[side]
  }
  return null
}

// Does the passage go on into the next piece of the corridor at this end (end: 0 at the low end, 1 at the high one)?
export function goesOn(room, end) {
  const alongX = room.along === 'x'
  const x = room.cx + (alongX ? end ? room.width : -1 : 0)
  const z = room.cz + (alongX ? 0 : end ? room.depth : -1)
  const nearRoom = roomAt(x, room.cy, z)
  if (!nearRoom || nearRoom.along !== room.along || (alongX ? nearRoom.cz !== room.cz : nearRoom.cx !== room.cx) ||
    serviceSide(nearRoom) !== serviceSide(room))
  {
    return false
  }
  return doorsOf(room).some(door =>
    door.kind === 'open' && [door.from, door.to].some(site => site[0] === x && site[1] === room.cy && site[2] === z)
  )
}

export const hatchesOf = (room, side, width, depth, out = true) =>
  PLAN.crawl.hatches.filter(hatch =>
    !!hatch.out === out && hatch.deck === room.cy && hatch.x >= room.cx && hatch.x < room.cx + room.width &&
    hatch.z >= room.cz &&
    hatch.z < room.cz + room.depth
  ).map(hatch => {
    const x = (hatch.x - room.cx + .5) * CELL
    const z = (hatch.z - room.cz + .5) * CELL
    return side === 'z0' ? x : side === 'z1' ? width - x : side === 'x0' ? depth - z : z
  })

// The hatches from a passage into the room behind it: [side of the room, [places along that wall]], or null
export function backHatches(room, width, depth) {
  if (!PLAN?.crawl || room.type === 'corridor') return null
  const by = {}
  for (const hatch of PLAN.crawl.hatches) {
    if (hatch.out || hatch.room !== room.plan) continue
    const hand = hatch.side
    const x = hatch.x + (hand === 0 ? -1 : hand === 1 ? 1 : 0)
    const z = hatch.z + (hand === 2 ? -1 : hand === 3 ? 1 : 0)
    const side = SIDE[hand ^ 1]
    const u = (x - room.cx + .5) * CELL
    const v = (z - room.cz + .5) * CELL
    if (!serviceSide(roomAt(hatch.x, hatch.deck, hatch.z))) continue
    ;(by[side] ||= []).push(side === 'z0' ? u : side === 'z1' ? width - u : side === 'x0' ? depth - v : v)
  }
  const side = Object.keys(by).sort((a, b) => by[b].length - by[a].length)[0]
  return side ? [side, by[side]] : null
}

// the inside, between two doorways, in the frame of the wall. doors: [hatches into the corridor, hatches into the rooms
// behind]. shut: [at the start, at the end], a wall across it
export function passage({ site, geo, room, thick: wallThick, live, cond, doors }, start, end, shut) {
  const dice = diceFor('crawlway', room.seed, start * 10 | 0)
  const z0 = .04 - HALF_WIDE
  const list = end - start
  const count = Math.max(1, Math.round(list / 1.3))
  const broad = list / count
  const smooth = { rust: { kept: .05, worn: .25, green: .25, foul: .5 }[cond],
    grow: { kept: 0, worn: .1, green: .5, foul: .3 }[cond], variant: 2 }
  geo.own(dice, site)
  for (let i = 0; i < count; i++) {
    const x0 = start + i * broad + .003
    const x1 = start + (i + 1) * broad - .003
    const tint = SHELL.map(v => v * dice.between(.55, .66))
    geo.set(CERAMIC, tint, smooth).slab(x0, .06, z0 - .03, x1, HIGH, z0, .004).slab(x0, .06, INWARD, x1, HIGH,
      INWARD + .02, .004).slab(
        x0,
        HIGH,
        z0 - .03,
        x1,
        HIGH + .02,
        INWARD + .02,
        .004
      )
  }
  // worn bright by wheels
  geo.set(PANEL, [.3, .31, .32], { rust: .3, grow: .1 }).slab(start, .001, z0 - .03, end, .008, INWARD + .02, .001)
  geo.set(STEEL, [1.2, 1.2, 1.18], { rust: .1, grow: 0 })
  for (const z of [.2, .54]) geo.slab(start, .008, z0 + z - .035, end, .011, z0 + z + .035, .001)
  geo.set(GRATE, [.8, .8, .8], { rust: .4 }).slab(start, .87, z0, end, .885, z0 + .12, .002)
  for (let i = 0; i < 3; i++) {
    geo.set(RUBBER, [[.5, .2, .1], [.16, .16, .17], [.12, .25, .35]][i], { rust: 0, grow: .1 }).cyl([start, .903,
      z0 + .025 + i * .036], [end, .903, z0 + .025 + i * .036], .015, .015, 7)
  }
  for (let i = 0; i < count; i++) {
    const width = start + (i + .5) * broad
    geo.set(live ? LAMP : GLOW, live ? [.2, .75, .45] : [.03, .05, .04], { variant: live ? 1 : 0, rust: 0, grow: 0 })
      .slab(
        width - .05,
        .3,
        z0,
        width + .05,
        .312,
        z0 + .008,
        .001
      )
  }
  if (live && list > 1.5) {
    for (let lamps = Math.max(1, Math.round(list / 6)), j = 0; j < lamps; j++) {
      site.lamp([start + list * (j + .5) / lamps, .55, z0 + .3], [.035, .12, .075], 1, 2.6)
    }
  }
  // from in here
  doors.forEach((places, isBack) => {
    for (const u of places) {
      if (u > start + .45 && u < end - .45) {
        const width = HOLE.width / 2
        const height = HOLE.height
        const side = isBack ? 1 : -1
        const z = isBack ? z0 : INWARD
        const board = (x0, y0, near, x1, y1, depth, bevel) =>
          geo.slab(x0, y0, Math.min(z + side * near, z + side * depth), x1, y1,
            Math.max(z + side * near, z + side * depth), bevel)
        geo.set(CERAMIC, SHELL, smooth)
        board(u - width - .06, .01, 0, u - width, height + .06, .022, .006)
        board(u + width, .01, 0, u + width + .06, height + .06, .022, .006)
        board(u - width, height, 0, u + width, height + .06, .022, .006)
        for (let i = 0; i < 7; i++) {
          geo.set(CERAMIC, i & 1 ? [.6, .61, .6] : [.72, .72, .7], smooth)
          board(u - width, .012 + i * .104, 0, u + width, .108 + i * .104, .01, .003)
        }
        geo.set(live ? LAMP : GLOW, live ? [.45, 1, .5] : [.05, .09, .06], { variant: live ? 1 : 0, rust: 0, grow: 0 })
        board(u + width - .12, height + .02, .021, u + width - .03, height + .04, .024, .001)
      }
    }
  })
  geo.solid = true
  geo.hit((start + end) / 2, HIGH + .06, (INWARD - HALF_WIDE) / 2, list, .12, HALF_WIDE + INWARD)
  geo.hit((start + end) / 2, HIGH / 2, .02 - HALF_WIDE, list, HIGH, .04)
  shut.forEach((side, i) => {
    if (!side) return
    const x = i ? end : start
    const width = i ? -.05 : .05
    geo.solid = false
    geo.set(PANEL, [.42, .44, .45], smooth).slab(Math.min(x, x + width), 0, z0 - .03, Math.max(x, x + width), HIGH,
      INWARD + .02, .006)
    geo.solid = true
    geo.hit(x + width / 2, HIGH / 2, (INWARD - HALF_WIDE) / 2, .05, HIGH, HALF_WIDE + INWARD)
  })
  geo.back()
}
