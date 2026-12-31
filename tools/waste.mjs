// What is built and thrown away again, which only costs loading time, most of all on a phone. Two kinds:
// - a whole room, once more without this or that piece, because a spot could not be reached (src/ship/access.js). That
//   may be needed now and then. In vain (the spot is still out of reach) it is a mistake, and so is more than three times
// - a piece that found no room along its wall (place in src/ship/raise/stand.js)
//   node tools/waste.mjs [0 to 8]     every ninth room, beginning at that one. all: every room, five minutes
//     --seed 3   another ship. Must end with 0 wrong
import { buildRoom } from '../src/ship/rooms.js'
import { lost } from '../src/ship/access.js'
import { usePlan, allRooms } from '../src/ship/sections.js'
import { planShip } from '../src/plan/planner.js'

const args = process.argv.slice(2)
const seed = args.includes('--seed') ? args[args.indexOf('--seed') + 1] : undefined
const share = args[0] === 'all' ? null : +args[0] || 0
usePlan(planShip(seed && { seed }))
const rooms = allRooms().filter((room, i) => share === null || i % 9 === share)
const pieces = {}
const kinds = {}
let wrong = 0
let corners = 0
let wasted = 0

for (const room of rooms) {
  const built = buildRoom(room)
  corners += built.geo.pos.length / 3
  if (built.rebuilt) {
    const left = lost(room, built).length
    const isWrong = left > 0 || built.rebuilt > 3
    wrong += isWrong
    const spots = built.sought.slice(0, 3).map(spot => spot.map(v => v.toFixed(1)).join())
    console.log(
      `${isWrong ? 'WRONG' : 'fine '} ${room.type} ${room.id}: built ${built.rebuilt} more times for ${
        spots.join('  ')
      }${left ? ', in vain' : ''}`
    )
  }
  for (const [name, count] of built.thrown) {
    wasted += count
    for (const [list, key] of [[pieces, name || '?'], [kinds, room.type]]) {
      const sum = list[key] ??= [0, 0]
      sum[0]++
      sum[1] += count
    }
  }
}

const most = list =>
  Object.entries(list).sort((a, b) => b[1][1] - a[1][1]).slice(0, 8)
    .map(([name, [times, count]]) => `${name} ${times} times, ${Math.round(count / 1000)}k`).join(' | ')
console.log(`thrown away: ${(wasted / corners * 100).toFixed(1)}% of ${(corners / 1e6).toFixed(1)}M corners`)
console.log('  pieces: ' + most(pieces))
console.log('  rooms:  ' + most(kinds))
console.log(`${rooms.length} rooms, ${wrong} wrong`)
process.exitCode = wrong ? 1 : 0
