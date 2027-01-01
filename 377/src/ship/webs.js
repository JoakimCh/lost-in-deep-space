// Where the weavers live: which air tunnels and which small ducts above the ceilings have one. Called by later(), on
// the page and in every worker alike: all dice come from the seed.
// It leaves on the rooms: lair, the length of tunnel with the funnel in it; web, 0 to 1, how near a tunnel or fan room
// lies to one; loftLair, on a corridor, the piece of duct above it that is lived in. lair.js draws it, and
// game/weaver.js is the animal.
import { OPT, CELL } from './core.js'
import { diceFor } from '../lib/chance.js'

const TUNNELS = .5 // of the tunnels, deck by deck
const LOFTS = 1 // ducts with one, for every nest of the brood the ship would have
const FAR = [1, .6, .3] // silk and bones in the lair itself, behind the next fan, and behind the one after it
const SHORT = 3 // cells: a lair needs room for the sheets on both sides of the funnel
const RUN = 4 // cells of straight duct, at least

export function webs(plan, all, roomIn, nearStart, other) {
  if (!(OPT.creatures > 0)) return
  const dice = diceFor('weavers')
  tunnels(plan, dice, roomIn, nearStart, other)
  lofts(plan, dice, all, nearStart)
}

function tunnels(plan, dice, roomIn, nearStart, other) {
  const rows = plan.trunks.flatMap(trunk => trunk.parts).map(row => row.map(room => roomIn(room.x, room.deck, room.z)))
  const homes = rows.map(row => row.filter(room => room?.type === 'duct' && room.width >= SHORT && !nearStart(room)))
    .filter(row => row.length)
  const chance = Math.min(1, TUNNELS * OPT.creatures)
  const lived = homes.filter(() => dice.chance(chance))
  // a ship with creatures has at least one
  if (!lived.length && homes.length) lived.push(dice.pick(homes))
  for (const row of lived) {
    const lair = dice.pick(row)
    lair.lair = 1
    let ring = [lair]
    for (const web of FAR) {
      const next = []
      for (const room of ring) {
        if ((room.web || 0) >= web) continue
        room.web = web
        // nobody has cleaned here for a long time
        if (room.type === 'duct' && web > .5) room.cond = 'foul'
        for (const door of room._doors) {
          const beyond = other(door, room)
          if (beyond && ['duct', 'fanroom'].includes(beyond.type)) next.push(beyond)
        }
      }
      ring = next
    }
  }
}

// Only ducts that run along the ship, in one corridor: the animal knows one straight line
function lofts(plan, dice, all, nearStart) {
  if (!plan.air) return
  const { used, grilles } = plan.air
  const LOW = 1
  const HIGH = 2
  const SIDEWAYS = 12 // the bits of a branch to either side
  const spots = []
  for (const section of all) {
    for (const room of section.rooms) {
      if (room.type !== 'corridor' || room.along !== 'x' || nearStart(room)) continue
      for (let j = 0; j < room.depth; j++) {
        const cellAt = i => room.cx + i + plan.cellsLong * (room.cz + j + plan.cellsWide * room.cy)
        const holed = i => grilles.some(grille => grille.cell === cellAt(i))
        let from = -1
        for (let i = 0; i < room.width; i++) {
          const bits = used[cellAt(i)]
          if (from < 0) from = bits & HIGH ? i : -1
          if (from < 0 || i < room.width - 1 && bits & HIGH && used[cellAt(i + 1)] & LOW) continue
          // the hole in the wall: where nothing branches off, and as far from a grating as can be
          const inside = Array.from({ length: i - from + 1 }, (_, step) => from + step)
          const homes = inside.filter(cell => !(used[cellAt(cell)] & SIDEWAYS) && !holed(cell))
          if (inside.length >= RUN && homes.length && inside.some(holed)) {
            spots.push({ room, from, to: i + 1, row: j, homes })
          }
          from = -1
        }
      }
    }
  }
  let left = Math.round(plan.nests.usual * LOFTS * OPT.creatures)
  for (const { room, from, to, row, homes } of dice.shuffle(spots)) {
    if (left < 1) break
    if (room.loftLair || room.infest > .5) continue
    // metres in the corridor's own measure
    room.loftLair = { from: from * CELL, to: to * CELL, z: (row + .5) * CELL, home: (dice.pick(homes) + .5) * CELL }
    left--
  }
}
