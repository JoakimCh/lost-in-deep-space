// The ship's electricity as he meets it: junction boxes and district boards on the corridor walls
// (src/ship/junction.js), and the fuse board of a room.
// They say what is wrong and where. A part or a fuse mended lights everything that hangs on it (mend in
// src/ship/sections.js), and stays mended for this life.
import { PLAN, node, under, partAt, fuseOf } from '../ship/sections.js'
import { ROOMS } from '../plan/aboard.js'
import { CELL, DECK } from '../ship/core.js'

const KINDS = { board: 'District board', box: 'Junction box', main: 'Main switchboard', reactor: 'Reactor',
  fuse: 'Fuse' }

const nameOf = node => {
  const room = PLAN.rooms[node.room]
  return room.type === 'corridor' ? 'the corridor lamps' : (room.kind || ROOMS[room.type].name).toLowerCase()
}

const spot = box => ({ x: (box.cell % PLAN.cellsLong + .5) * CELL,
  z: (Math.floor(box.cell / PLAN.cellsLong) % PLAN.cellsWide + .5) * CELL,
  deck: Math.floor(box.cell / PLAN.cellsLong / PLAN.cellsWide) })

function way(box, pos) { // where that is, from where he stands
  const place = spot(box)
  const dx = place.x - pos[0]
  const dz = place.z - pos[2]
  const up = place.deck - Math.round(pos[1] / DECK)
  const lines = []
  if (up) {
    lines.push(`${Math.abs(up)} deck${Math.abs(up) > 1 ? 's' : ''} ${up > 0 ? 'up' : 'down'}`)
  }
  if (Math.abs(dx) > 6) {
    lines.push(`${Math.round(Math.abs(dx))} m towards the ${dx > 0 ? 'bow' : 'stern'}`)
  }
  if (Math.abs(dz) > 6) {
    lines.push(`${Math.round(Math.abs(dz))} m to ${dz > 0 ? 'starboard' : 'port'}`)
  }
  return lines.join(', ') || 'close by'
}

const FAULT = { 'worn out': 'Burnt through, long ago', flooded: 'Water has got into it', burnt: 'Burnt black',
  blown: 'The fuse has blown' }

export class Grid {
  constructor(game) {
    this.game = game
  }

  mend(ids, u, words) {
    const game = this.game
    const save = game.save
    for (const id of ids) save.mended[id] = 1
    game.tally('fixed')
    const mended = game.world.mend(ids)
    const lit = mended.filter(item => item.power === 'on' && item.power0 !== 'on').length
    for (const id in save.map) {
      if (mended.some(item => item.id === id)) {
        save.map[id] = save.map[id].filter(point =>
          point[0] !== 'grid' || Math.hypot(point[1] - u.worldPos[0], point[2] - u.worldPos[2]) > 3
        )
      }
    }
    game.audio.clunk(u.worldPos)
    if (lit) game.audio.relight(u.worldPos)
    game.ui.say(words(lit), 8)
    game.store()
  }

  use(u) { // a box or a board on the wall
    const game = this.game
    const save = game.save
    const circuit = node(u.part)
    const part = partAt(u.part)
    const title = `${KINDS[circuit.kind]} ${circuit.name}`
    const dead = under(circuit.id).filter(fuse => fuse.kind === 'fuse' && fuse.fault)
    const refuse = text => {
      game.audio.clunk(u.worldPos)
      game.ui.say(text, 7)
    }
    if (circuit.fault) {
      const wet = circuit.fault === 'flooded'
      const have = save.inventory.fuse > 0 && (!wet || save.inventory.gasket > 0)
      const need = wet ? 'a gasket and a fuse' : 'a fuse'
      return { label: title, sub: have ? `Fit ${need}` : `Dead. Needs ${need}`, act: () => {
        if (!have) {
          return refuse(
            `${FAULT[circuit.fault]}. ${
              wet
                ? 'It has to be dried and sealed, with a gasket, and then it needs a fuse.'
                : 'The rest of it looks willing. It needs a fuse.'
            }`
          )
        }
        save.inventory.fuse--
        if (wet) save.inventory.gasket--
        this.mend([circuit.id, ...dead.filter(place => place.light).map(place => place.id)], u, lit =>
          lit
            ? `${
              wet ? 'You wipe it dry, seal the door and press the fuse home.' : 'The fuse snaps into place.'
            }\nOne after another, away down the corridor, the lamps come on.`
            : `It is whole again, and still dark. No power comes in. ${this.trace(node(circuit.id), game.player.pos)}`)
      } }
    }
    if (!circuit.live) {
      return { label: title, sub: 'No power comes in', act: () =>
        refuse(`This one is whole. ${this.trace(circuit, game.player.pos)}`) }
    }
    if (dead.length) {
      const fuse = dead[0]
      const ids = fuse.light ? dead.filter(place => place.light).map(place => place.id) : [fuse.id]
      // one fuse for all the lamps of the corridor
      const have = save.inventory.fuse > 0
      return { label: title, sub: have
        ? `Fit a fuse for ${nameOf(fuse)}`
        : `${dead.length > 1 ? dead.length + ' fuses have' : 'A fuse has'} blown`, act: () => {
          if (!have) {
            return refuse(`Blown: ${[...new Set(dead.map(nameOf))].join(', ')}. You have no fuse to put in.`)
          }
          save.inventory.fuse--
          this.mend(ids, u, lit =>
            'It snaps into place. ' + (fuse.light
              ? lit ? 'The lamps tick, and come on.' : 'A lamp ticks somewhere along the ceiling.'
              : `Behind one of the doors a lamp comes on: ${nameOf(fuse)}.`))
        } }
    }
    return { label: title, sub: 'In order', act: () => {
      game.audio.beep(520)
      const below = under(circuit.id)
      const rooms = below.filter(fuse => !fuse.light)
      game.ui.say(
        circuit.kind === 'board'
          ? `It feeds ${below.length} junction boxes on this deck. Every breaker is up.`
          : `It feeds the corridor and ${rooms.length} room${rooms.length === 1 ? '' : 's'}: ${
            [...new Set(rooms.map(nameOf))].slice(0, 6).join(', ') || 'none'
          }.`,
        6
      )
    } }
  }

  trace(circuit, pos) {
    const box = node(circuit.cause)
    if (!box || box === circuit) return ''
    return `What failed is ${KINDS[box.kind].toLowerCase()} ${box.name}: ${way(box, pos)}.`
  }

  board(u) { // the fuse board that stands in a room: what this room hangs on
    const game = this.game
    const save = game.save
    const room = u.room.room
    const fuse = fuseOf(room)
    const box = node(fuse.parent)
    const on = game.world.powered(room.id)
    const have = save.inventory.fuse > 0
    if (fuse.fault && box?.live) {
      return {
        label: 'Fuse board',
        sub: have ? 'Fit a fuse' : 'A fuse has blown',
        act: () => {
          if (!have) {
            game.audio.clunk(u.worldPos)
            return game.ui.say('One fuse is missing. The rest of the board looks willing.')
          }
          save.inventory.fuse--
          this.mend([fuse.id], u, () => 'It snaps into place, and the lamps think it over and come on.')
        }
      }
    }
    return {
      label: 'Fuse board',
      sub: on ? 'In order' : 'No power comes in',
      act: () => {
        game.audio.clunk(u.worldPos)
        game.ui.say(
          on
            ? `Every breaker is up. It hums to itself. The cable comes from ${
              KINDS[box.kind].toLowerCase()
            } ${box.name}: ${way(box, game.player.pos)}.`
            : this.trace(fuse.fault ? box : fuse, game.player.pos) || 'Nothing comes in.',
          7
        )
      }
    }
  }
}
