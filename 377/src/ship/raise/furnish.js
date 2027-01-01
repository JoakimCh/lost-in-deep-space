// Furniture and lamps, in the order in which they are put in. What is placed first gets the best places.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { numberOf, diceFor } from '../../lib/chance.js'
import { rug } from '../middle.js'
import { branches } from '../pipes.js'
import { partAt } from '../sections.js'
import { burstIn } from '../steam.js'
import { debris } from './debris.js'
import { kit, grate, gridBox } from './kit.js'
import { ceilingLamp } from './lamps.js'

import { alongWalls, leakingWall } from './alongwalls.js'
import { pressureFrames, wayBoards, streetThings, loosePipes } from './corridor.js'
import { homely, centrePiece, supperTable, standingAbout, tallHall } from './centre.js'
import { ceilingLamps } from './lamps.js'

export function furnish(build) {
  const { room, home, roomDice, geo, fullWidth, fullDepth, middle, corr, big, condName, thick, fullHeight, kept, taps,
    wet, lamps, lining, site, pinUp, sides, slots, grow } = build
  if (room.show) return showPiece(build)
  // a cabin keeps its furniture when he moves in
  if (room.type === 'quarters') roomDice.seed = numberOf('number', room.seed)
  roomDice.shuffle(slots)
  if (room.lock) {
    const i = slots.findIndex(slot => slot[0] === room.lock)
    if (i > 0) slots.unshift(...slots.splice(i, 1))
    site.lock = i >= 0
  }
  site.who = [numberOf('first owner', room.seed), numberOf('second owner', room.seed)]
  if (!corr && !room.den) kit(build)
  alongWalls(build)
  carpet(build)
  if (room.must?.includes('floordrain') && !room.den && !room.nest) grate(build)
  if (corr) {
    for (const part of room.parts || []) gridBox(build, partAt(part))
    for (const mount of room.mounts || []) gridBox(build, { ...mount, cx: mount.x, cz: mount.z, id: mount.cell })
    if (room.main) {
      pressureFrames(build)
      wayBoards(build)
    }
    if (burstIn(room, condName, wet)) leakingWall(build)
    streetThings(build)
    loosePipes(build)
    pinUp()
  } else {
    branches({ site, geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, sides, lamps,
      fitted: !!lining && !big, kept }, taps)
  }
  if (home) homely(build)
  const large = fullWidth >= 8 && fullDepth >= 8
  const plain = !room.den && !room.nest && !room.sealed
  if (middle && large && plain) centrePiece(build)
  if (room.type === 'galley' && Math.min(fullWidth, fullDepth) < 8 && plain) supperTable(build)
  standingAbout(build)
  if (big && (room.type === 'mess' || room.type === 'library')) tallHall(build)
  ceilingLamps(build)
  debris(build)
  grow(1)
}

// the model page (src/models.js): nothing but what is to be looked at. Three lamps: from four on they would wait
// for somebody to move
function showPiece(build) {
  const { room, fullWidth, fullDepth, thick, fullHeight, site } = build
  site.who = [numberOf('first owner', room.seed), numberOf('second owner', room.seed)]
  site.lampState = () => 1
  room.show(site, { width: fullWidth, depth: fullDepth, height: fullHeight, thick })
  const alongX = fullWidth >= fullDepth
  for (const [halfWide, halfDeep] of [[.5, .72], [.2, .4], [.8, .4]]) {
    ceilingLamp(build, fullWidth * (alongX ? halfWide : halfDeep), fullDepth * (alongX ? halfDeep : halfWide), 1)
  }
}

// a carpet from the family cabins upwards
function carpet(build) {
  const { room, home, geo, fullWidth, fullDepth, wet } = build
  if (room.type === 'quarters' && room.comfort >= 2 && !home && !wet && Math.min(fullWidth, fullDepth) < 8) {
    const alongX = fullWidth >= fullDepth
    const long = Math.min(2.6, Math.max(fullWidth, fullDepth) - 2.6)
    const broad = Math.min(1.7, Math.min(fullWidth, fullDepth) - 2.4)
    const tint = [[.55, .14, .12], [.16, .24, .4], [.2, .34, .24]][room.seed % 3]
    rug({ geo, dice: diceFor('carpet', room.seed) }, fullWidth / 2, fullDepth / 2, alongX ? long : broad,
      alongX ? broad : long, room.comfort > 2 ? tint : undefined)
  }
}
