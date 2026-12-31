// Finds surfaces that flicker because they lie too close together, by turning his head a third of a dot at a time
// (fight.js), and says which lines of code drew them.
//   node tools/bench/fight.mjs [--rooms corridor,mess]   only these kinds of room. Without: a share of all kinds
//     --part 0 to 5   which share      --ref HEAD   the game as it was at an earlier commit
//     --dir <folder>   another copy of the game
//     --here 'HERE 195.37 9.00 ...'   from where the owner stood (the line out of the test panel), and close round it
//     --at 4,0,1,1    one room, by its number, seen from many places
// The worst views, with what jumps in pink: .bench/fight.jpg. About a minute
import { readFileSync, writeFileSync } from 'node:fs'
import { ROOT, B, arg, older, site, open } from './browser.mjs'

const ref = arg('ref')
const kinds = arg('rooms')
const here = arg('here')
const one = here ? here.match(/room (\S+)/)[1] : arg('at')
const part = +arg('part', 0)
const from = arg('dir') || (ref ? older(ref) : ROOT)
const SECONDS = 45
Object.assign(site, { dir: from, tier: 'old&gfx=' + arg('tier', 'medium') })
const { usePlan, allRooms } = await import(from + '/src/ship/sections.js')
const { planShip } = await import(from + '/src/plan/planner.js')
const { buildRoom } = await import(from + '/src/ship/rooms.js')
const { Geo } = await import(from + '/src/ship/geo.js')

// ---- who drew what lies at these spots of a room: it is built once more, and what comes close says who asked for it
const CLOSE = .012
function blame(id, spots) {
  const lines = spots.map(() => new Set())
  const { tri } = Geo.prototype
  Geo.prototype.tri = function(...corners) {
    const [a, b, c] = corners.map(i => this.pos.subarray(i * 3, i * 3 + 3))
    spots.forEach(({ pos }, index) => {
      for (let i = 0; i < 3; i++) {
        if (Math.min(a[i], b[i], c[i]) > pos[i] + CLOSE || Math.max(a[i], b[i], c[i]) < pos[i] - CLOSE) return
      }
      const [u, v] = [b, c].map(corner => [0, 1, 2].map(i => corner[i] - a[i]))
      const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      const away = normal.reduce((sum, value, i) => sum + value * (pos[i] - a[i]), 0) / Math.hypot(...normal)
      if (!(Math.abs(away) < CLOSE)) return
      lines[index].add(
        new Error().stack.split('\n').slice(2).map(text => (text.match(/src\/(\S+\.js:\d+):/) || [])[1])
          .filter(text => text && !/^ship\/geo\.js/.test(text)).slice(0, 2).join(' < ')
      )
    })
    return tri.apply(this, corners)
  }
  Error.stackTraceLimit = 14
  buildRoom(allRooms().find(room => room.id === id), 1)
  Geo.prototype.tri = tri
  return lines.map(names => [...names].join('\n    '))
}

usePlan(planShip())
const wanted = kinds?.split(',')
const byKind = new Map()
for (const room of allRooms()) {
  if (one ? room.id !== one : wanted && !wanted.includes(room.type)) continue
  byKind.set(room.type, [...(byKind.get(room.type) || []), room.id])
}
// far from the middle of the ship first: there the numbers are roughest
const ids = [...byKind.values()].filter((_, i) => wanted || one || i % 6 === part)
  .map(list => list[Math.floor(list.length * .8)])

const b = await open()
let bad = 0
try {
  await b.go('&test&ship=new', '!!window.G')
  await b.ev(readFileSync(new URL('fight.js', import.meta.url), 'utf8'))
  const found = await b.ev(`
    const game = G.game
    G.ui.titleScreen.classList.add('hide')
    game.save.safe = 1
    game.walkers.look = () => {}
    game.walkers.list.length = 0
    game.paused = game.lampOn = false
    const run = async count => {
      for (let i = 0; i < count; i++) {
        game.fade = game.fadeTo = 0
        G.frame(.03)
        if (i % 3 === 2) await G.renderer.device.queue.onSubmittedWorkDone()
        await new Promise(done => setTimeout(done, 1))
      }
    }
    await run(20)
    await new Promise(done => setTimeout(done, 1500))
    const turned = await __fight()
    const began = performance.now()
    const rooms = []
    const views = []
    for (const id of ${JSON.stringify(ids)}) {
      if (performance.now() - began > ${SECONDS * 1000}) break
      const room = G.all().find(room => room.id === id)
      game.goto(room)
      for (let i = 0; i < 100 && (G.world.current?.id !== id || !G.world.rooms.get(id) || i < 12); i++) await run(2)
      const loaded = G.world.rooms.get(id)
      if (G.world.current?.id !== id || !loaded) {
        rooms.push({ id, type: room.type, missed: 1 })
        continue
      }
      await run(10)
      const { player } = G
      const line = /HERE (\\S+) (\\S+) (\\S+) look (\\S+) (\\S+)/.exec(${
    JSON.stringify(here || '')
  })?.slice(1).map(Number)
      const home = [...player.pos]
      const long = loaded.size[0] > loaded.size[2] ? 0 : 2
      const spots = []
      for (const share of ${one ? '[.06, .16, .26, .36, .5, .6, .68, .8, .94]' : '[.12, .5]'}) {
        const pos = [...home]
        pos[long] = loaded.origin[long] + loaded.size[long] * share
        pos[2 - long] = loaded.origin[2 - long] + loaded.size[2 - long] / 2
        const free = !G.world.solid([pos[0], home[1], pos[2]], .25, home[1] + .3, home[1] + 1.7, [], loaded).length
        spots.push(free ? pos : home)
      }
      if (line) {
        spots.length = 0
        for (let i = 0; i < 8; i++) spots.push([line[0] + (i % 3 - 1) * .04 * i, line[1], line[2] + (i % 2) * .03 * i])
      }
      const seen = { id, type: room.type, count: 0, spots: [] }
      for (const pos of spots) {
        for (let turn = 0; turn < 4; turn++) {
          player.pos = [...pos]
          player.velocity = [0, 0, 0]
          player.yaw = line ? line[3] + turn * .01 : turn * Math.PI / 2 + .13
          player.pitch = line ? line[4] + turn * .007 : turn % 2 ? -.12 : .12
          game.fade = game.fadeTo = 0
          G.frame(.0001)
          const answer = await turned()
          seen.count += answer.count
          for (const spot of answer.spots) seen.spots.push(spot)
          if (answer.count > 60) {
            const { width, height, marked } = answer
            const sheet = new OffscreenCanvas(width, height)
            const pen = sheet.getContext('2d')
            G.frame(.0001)
            pen.drawImage(G.renderer.canvas, 0, 0, width, height)
            pen.fillStyle = '#f0f'
            marked.forEach((jumps, i) => jumps && pen.fillRect(i % width - 1, (i / width | 0) - 1, 3, 3))
            views.push([answer.count, room.type + ' ' + id + ': ' + answer.count + ' dots', sheet])
            views.sort((one, other) => other[0] - one[0]).splice(6)
          }
        }
      }
      rooms.push(seen)
    }
    const sheet = document.createElement('canvas')
    sheet.width = 1800
    sheet.height = Math.ceil(views.length / 2) * 422 || 1
    const pen = sheet.getContext('2d')
    pen.font = '20px sans-serif'
    views.forEach(([, words, view], i) => {
      const [x, y] = [i % 2 * 900, (i >> 1) * 422]
      pen.drawImage(view, x, y, 900, 422)
      pen.fillStyle = '#ff0'
      pen.fillText(words, x + 10, y + 24)
    })
    return { rooms, picture: views.length ? sheet.toDataURL('image/jpeg', .9) : '' }
  `)
  if (found.picture) writeFileSync(B + 'fight.jpg', Buffer.from(found.picture.split(',')[1], 'base64'))
  let sum = 0
  const spots = []
  for (const room of found.rooms) {
    sum += room.count || 0
    console.log(`${room.type} ${room.id}: ` + (room.missed ? 'could not get there' : `${room.count} dots jump`))
    for (const spot of room.spots || []) if (spot.dots > 8) spots.push(spot)
  }
  const makers = new Map()
  for (const id of new Set(spots.map(spot => spot.room))) {
    const here = spots.filter(spot => spot.room === id)
    blame(id, here).forEach((lines, i) => {
      const spot = here[i]
      const key = spot.on ? 'a door or a loose part' : lines
      const entry = makers.get(key) || { ...spot, dots: 0 }
      entry.dots += spot.dots
      makers.set(key, entry)
    })
  }
  const worst = [...makers].sort((one, other) => other[1].dots - one[1].dots).slice(0, 25)
  for (const [lines, { dots, room, type, pos, away }] of worst) {
    const at = pos.map(place => place.toFixed(3)).join(' ')
    console.log(`${dots} dots, ${type} ${room} at ${at}, ${away.toFixed(1)} m away\n    ${lines}`)
  }
  console.log(
    `${found.rooms.length} of ${ids.length} rooms, ${sum} dots jump` + (found.picture ? ', .bench/fight.jpg' : '')
  )
} catch (error) {
  bad = 1
  console.log('FAIL', error.message.slice(0, 900))
}
await b.close()
process.exit(bad)
