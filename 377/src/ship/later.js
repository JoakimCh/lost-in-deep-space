// What came after the plan: nobody drew these on it. Something has moved into the foulest corners, somebody hid in a
// closet, some doors lost their power with
// a room still behind them, and here and there lies a room that is on no list. Called once by usePlan() (sections.js),
// on the page and in every worker alike:
// all dice come from the seed. Rooms keep their place and their number, only what they are and how one gets in changes.
import { drowned } from '../plan/basin.js'
import { LEVELS, NEVER } from '../plan/infest.js'
import { OPT, secX } from './core.js'
import { sideOf } from '../plan/crawl.js'
import { webs } from './webs.js'
import { diceFor } from '../lib/chance.js'
import { KINDS, those } from '../rooms/index.js'

// How strange a room may be at each step further in, and which need an open floor.
const DEPTH = [['hearth', 'modelroom', 'clockroom'], ['specimens', 'phones', 'quiet', 'tank', 'clockroom'], [
  'upside',
  'quiet',
  'hearth',
  'tank',
  'upside'
]]

const ROOMY = ['modelroom', 'tank', 'hearth']

const PLAIN = those('common') // rooms the ship has many of
const STEP = [[1, 0], [-1, 0], [0, 1], [0, -1]]
// One person's five pages: cabin, work, meals, company, and a corner to be alone in. See game/lives.js.
const PAGES = [0, 1, 2, 3, 4].map(i => Object.keys(KINDS).filter(tint => KINDS[tint].pages?.includes(i)))

export function later(plan, sections, starts, roomIn, link) {
  const all = [...sections]
  const taken = new Set(plan.crawl.hatches.map(hatch => hatch.room))
  const near = section => starts.some(([x, y, z]) => y === section.sy && Math.abs(x - section.sx) < 2)
  const other = (door, room) => {
    const first = roomIn(...door.from)
    return first === room ? roomIn(...door.to) : first
  }
  const cut = (section, door) => {
    for (const end of [door.from, door.to]) {
      const room = roomIn(...end)
      room._doors.splice(room._doors.indexOf(door), 1)
    }
    for (const section of all) {
      const i = section.doors.indexOf(door)
      if (i >= 0) section.doors.splice(i, 1)
    }
  }
  const free = room =>
    room && room.height === 1 && !room.odd && !room.den && !room.sealed && !room.nest && !room.start && !room.first &&
    !room.pump &&
    !drowned(plan, plan.rooms[room.plan]) && !room.lock && !taken.has(room.plan) && !plan.rooms[room.plan].vital
  const leaf = room =>
    free(room) && room._doors.length === 1 && ['door', 'stuck', 'open1'].includes(room._doors[0].kind)
  // A crawl hatch does not fit in the thick wall the robots' passage runs in
  const thick = nearRoom => {
    const door = nearRoom._doors[0]
    const room = other(door, nearRoom)
    if (room?.type !== 'corridor') return true
    const corridorFirst = roomIn(...door.from) === room
    const x = door.from[0] !== door.to[0]
    return sideOf(plan, room) === (x ? 'x' : 'z') + (corridorFirst ? 1 : 0)
  }
  // Nests: where the planner says something would settle (src/plan/infest.js), and how many the player asked for. It
  // spreads through the doors: infest: how near a room lies, hive: the section the nest is in
  let left = Math.round(plan.nests.usual * OPT.creatures)
  for (const nearRoom of plan.nests.rooms) {
    if (left < 1) break
    const section = all.find(section => section.rooms.some(room => room.plan === nearRoom && room.type !== 'corridor'))
    const room = section?.rooms.find(room => room.plan === nearRoom)
    if (!room || section.nest !== undefined || near(section) || !free(room)) continue
    left--
    room.nest = 1
    section.nest = room.index
    const hive = [section.sx, section.sy, section.sz].join()
    let ring = [room]
    room.infest = 0
    for (const level of LEVELS) {
      const next = []
      for (const here of ring) {
        if (here.infest > level) continue
        here.infest = level
        here.hive = hive
        if (level > .6 && !here.start) here.cond = 'foul'
        for (const door of here._doors) {
          const beyond = other(door, here)
          if (beyond && !beyond.start && !beyond.kept && !drowned(plan, plan.rooms[beyond.plan]) &&
            beyond.type !== 'tram' &&
            !((beyond.infest || 0) >= level))
          {
            next.push(beyond)
          }
        }
      }
      ring = next
    }
  }
  webs(plan, all, roomIn, room => starts.some(([x, y]) => y === room.cy && x === secX(room.cx)), other)
  for (const section of all) {
    const dice = diceFor('later', section.sx, section.sy, section.sz)
    const leaves = dice.shuffle(
      section.rooms.filter(room =>
        leaf(room) && PLAIN.has(room.type) && room.width * room.depth > 1 && room.width * room.depth < 13
      )
    )
    const used = new Set()
    const calm = section.nest === undefined && !near(section)
    // A plant room with a hatch behind the pipes, and each hatch leads on to something stranger. Or an odd room behind
    // an ordinary door
    const become = (room, depth) => {
      const types = DEPTH[depth].filter(key =>
        !used.has(key) && (!ROOMY.includes(key) || room.width > 1 && room.depth > 1)
      )
      room.type = dice.pick(types.length ? types : ['quiet'])
      used.add(room.type)
      room.odd = depth + 1
      delete room.sort
      delete room.name
      delete room.port
      delete room.ports
      delete room.out
    }
    const beside = thisLeaf => {
      const out = []
      for (let z = thisLeaf.cz; z < thisLeaf.cz + thisLeaf.depth; z++) {
        for (let x = thisLeaf.cx; x < thisLeaf.cx + thisLeaf.width; x++) {
          for (const [first, amount] of STEP) {
            const room = roomIn(x + first, thisLeaf.cy, z + amount)
            if (room && room !== thisLeaf && leaves.includes(room) && leaf(room))
              out.push([x, z, x + first, z + amount, room])
          }
        }
      }
      return out
    }
    if (calm && dice.chance(Math.min(1, .3 * OPT.odd))) {
      for (const thisLeaf of leaves) {
        let hatches = beside(thisLeaf)
        let depth = 1
        if (!hatches.length) continue
        thisLeaf.type = 'valves'
        thisLeaf.odd = 1
        delete thisLeaf.sort
        delete thisLeaf.name
        while (hatches.length && depth < 3) {
          const [x, z, nextX, nextZ, next] = dice.pick(hatches)
          if (depth > 1 && dice.chance(.35)) break
          cut(section, next._doors[0])
          const back = nextX < x || nextZ < z
          back
            ? link([nextX, nextZ, thisLeaf.cy], [x, z, thisLeaf.cy], +(nextZ !== z), 'vent')
            : link([x, z, thisLeaf.cy], [nextX, nextZ, thisLeaf.cy], +(nextZ !== z), 'vent')
          become(next, depth++)
          hatches = beside(next)
        }
        break
      }
    }
    if (calm && dice.chance(Math.min(1, .12 * OPT.odd))) {
      const thisLeaf = leaves.find(leaf)
      if (thisLeaf) become(thisLeaf, 0)
    }
    let deadDoors = 0
    for (const thisLeaf of leaves) {
      if (deadDoors < 2 && leaf(thisLeaf) && thisLeaf.type !== 'quarters' &&
        other(thisLeaf._doors[0], thisLeaf)?.type === 'corridor' && dice.chance(.1))
      {
        thisLeaf._doors[0].kind = 'dead'
        thisLeaf.sealed = 1
        deadDoors++
      }
    }
    const small = section.rooms.filter(room =>
      room.type === 'closet' && room.width * room.depth === 1 && leaf(room) && !thick(room)
    )
    if (small.length && section.nest === undefined && dice.chance(.45 * OPT.dens)) {
      const chosen = dice.pick(small)
      chosen._doors[0].kind = 'vent'
      chosen.den = 1
      delete chosen.sort
      delete chosen.name
    }
    if (section.nest === undefined && (section.rooms.some(room => room.start) || dice.chance(.3))) {
      const places = dice.shuffle(
        section.rooms.filter(room => free(room) && !NEVER.has(room.type) || room.type === 'station')
      )
      if (places.length > 8) {
        PAGES.forEach((page, i) => {
          const chosen = places.find(chosen => page.includes(chosen.type)) || places[0]
          chosen.page = i
          places.splice(places.indexOf(chosen), 1)
        })
      }
    }
  }
}
