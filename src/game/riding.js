// Lifts and the tram: choosing where to, the ride, and being set down there.
import { DECKS, DECK, CELL, secX, secZ } from '../ship/core.js'
import { liftOn, line } from '../ship/sections.js'
import { note } from './lore.js'
import { doorsOf } from '../ship/layout.js'
import { percent } from '../lib/numbers.js'
import { cap } from './dev.js'
import { sectionName } from '../ship/plan.js'
import { $ } from './ui.js'

// the lift: the cab is the same room on every deck, so he is moved while the gate is shut and the lamps are out
export function liftMenu(game, u) {
  const save = game.save
  const room = u.room.room
  const [sx, sy, sz] = room.id.split(',').map(Number)
  if (game.liftRide) return
  if (save.ship.power < 6) {
    game.audio.clunk(u.worldPos)
    return game.ui.say('You press, and press harder. Nothing in the shaft answers.')
  }
  if (!Array.from({ length: DECKS }).some((_, index) => liftOn(room, index))) {
    game.audio.clunk(u.worldPos)
    return game.ui.say('It hangs a little askew between two decks, and there it stays. The stairs, then.')
  }
  const stop = deck => liftOn(room, deck)
  const box = document.createElement('div')
  const grid = document.createElement('div')
  const note = document.createElement('p')
  let pick = null
  grid.className = 'decks'
  note.textContent = `Deck ${sy}. The top of the ship is ${DECKS - 1}, the bottom is 0.`
  game.freeze()
  for (let deck = DECKS - 1; deck >= 0; deck--) {
    const element = document.createElement('button')
    const ok = !!stop(deck)
    const been = game.map.decks.has(deck)
    element.className = 'btn' + (been ? ' been' : '') + (deck === sy ? ' here' : '')
    element.textContent = deck
    element.disabled = !ok || deck === sy
    element.title = !ok ? 'Gate jammed' : been ? 'You have been on this deck' : ''
    element.onclick = () => {
      pick = deck
      game.ui.close()
    }
    grid.append(element)
  }
  const key = document.createElement('p')
  key.textContent = 'Bright numbers are decks you have set foot on. Faded ones do not answer.'
  box.append(note, grid, key)
  game.ui.panel('Which deck?', box, () => {
    game.resume()
    if (pick !== null) liftGo(game, room, stop(pick))
  })
}

export function liftGo(game, from, to) {
  const world = game.world
  const decks = to.cy - from.cy
  const gate = from => doorsOf(from)[0].key
  game.liftRide = { from, to, decks, elapsed: 0, lasts: Math.min(13, 4 + Math.abs(decks) * .3), at: from.cy, dark: 1 }
  const door = world.doors.get(gate(from))
  if (door && door.target > .5) {
    world.toggle(door)
    game.audio.door(door.pos)
  }
  game.save.doors[gate(to)] = 0
  world.hold = to.id
  game.save.ship.power = percent(game.save.ship.power - 1)
}

export function liftTick(game, dt) {
  const liftRide = game.liftRide
  const world = game.world
  const pos = game.player.pos
  if (!liftRide) return
  const gate = world.doors.get(doorsOf(liftRide.moved ? liftRide.to : liftRide.from)[0].key)
  if (!liftRide.go) {
    if (gate && gate.opening > .01) return
    if (world.current?.id !== liftRide.from.id) {
      game.liftRide = null
      world.hold = null
      return
    }
    liftRide.go = 1
    game.audio.lift(liftRide.lasts)
    game.shake = .6
  }
  liftRide.elapsed += dt
  const share = Math.min(1, liftRide.elapsed / liftRide.lasts)
  const eased = share * share * (3 - 2 * share)
  const deck = Math.round(world.deck = liftRide.from.cy + liftRide.decks * eased)
  if (deck !== liftRide.at) {
    liftRide.at = deck
    game.ui.say(`DECK ${deck}`, 1.4)
  }
  game.shake = Math.max(game.shake, share < .95 ? .16 : 0)
  if (!liftRide.moved && share >= .5) {
    if (!world.rooms.has(liftRide.to.id)) {
      liftRide.elapsed = liftRide.lasts * .5
      liftRide.dark = .02
      return
    }
    pos[1] += liftRide.decks * DECK
    liftRide.moved = 1
    liftRide.movedAt = liftRide.elapsed
    world.current = liftRide.to
    world.hold = null
  }
  // a deck goes by; between two of them the lamps drop out
  const since = Math.abs(liftRide.elapsed - (liftRide.movedAt ?? liftRide.lasts * .5))
  liftRide.dark = since < .7 ? .02 : .72 + .28 * Math.sign(Math.sin(liftRide.elapsed * 5))
  if (share < 1) return
  game.liftRide = world.deck = null
  const door = world.doors.get(doorsOf(liftRide.to)[0].key)
  if (door && door.target < .5) {
    world.toggle(door)
    game.audio.door(door.pos)
  }
  const cell = liftRide.to.id.split(',').map(Number)
  game.ui.say(`Deck ${liftRide.to.cy}. ${cap(sectionName(cell[0], cell[1], cell[2]))}.`, 5)
  game.store()
}

// the tram, nobody at the lever
export function tram(game) {
  const save = game.save
  const current = game.world.current
  if (!current) return
  if (save.ship.power < 6) {
    return game.ui.say('The doors twitch. There is not enough power on the ring to move it.')
  }
  const $ = (tag, props = {}, ...children) => {
    const element = Object.assign(document.createElement(tag), props)
    element.append(...children)
    return element
  }
  const box = $('div', { id: 'stops' })
  game.freeze()
  let ride = null
  for (const stop of line()) {
    const dx = (stop.car.cx - current.cx) * CELL
    if (!dx) continue
    box.append($('button', { onclick: () => {
      ride = stop
      game.ui.close()
    } }, $('b', { textContent: sectionName(secX(stop.station.cx), stop.station.cy, secZ(stop.station.cz)) }),
      $('small', { textContent: game.map.known(stop.station.id) ? 'visited' : '' }),
      $('small', { textContent: `${Math.abs(dx)} m ${dx > 0 ? 'towards the bow' : 'towards the stern'}` })))
  }
  game.ui.panel('Where to?', box, () => ride ? travel(game, ride) : game.resume())
}

export function travel(game, stop) { // the doors close by themselves; the rest is game/tram.js
  const save = game.save
  const current = game.world.current
  game.resume()
  if (current?.type !== 'tram') return
  save.ship.power = percent(save.ship.power - 1.5)
  save.hours += .1
  game.trams.start(current, stop.car, sectionName(secX(stop.station.cx), stop.station.cy, secZ(stop.station.cz)))
  game.ui.say('The door closes on its own. Nobody is driving.', 4)
}
