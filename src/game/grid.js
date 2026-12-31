// The ship's electricity as he meets it: junction boxes and district boards on the corridor walls
// (src/ship/junction.js), and the fuse board of a room.
// They say what is wrong and where. A part or a fuse mended lights everything that hangs on it (mend in
// src/ship/sections.js), and stays mended for this life.
import { P, node, under, partAt, fuseOf } from '../ship/sections.js'
import { ROOMS } from '../plan/aboard.js'
import { CELL, DECK } from '../ship/core.js'

const KINDS = { board: 'District board', box: 'Junction box', main: 'Main switchboard', reactor: 'Reactor',
  fuse: 'Fuse' }

const nameOf = n => {
  const r = P.rooms[n.room]
  return r.type === 'corridor' ? 'the corridor lamps' : (r.kind || ROOMS[r.type].name).toLowerCase()
}

const spot = n => ({ x: (n.cell % P.L + .5) * CELL, z: (Math.floor(n.cell / P.L) % P.W + .5) * CELL,
  deck: Math.floor(n.cell / P.L / P.W) })

function way(n, p) { // where that is, from where he stands
  const q = spot(n)
  const dx = q.x - p[0]
  const dz = q.z - p[2]
  const up = q.deck - Math.round(p[1] / DECK)
  const L = []
  if (up) {
    L.push(`${Math.abs(up)} deck${Math.abs(up) > 1 ? 's' : ''} ${up > 0 ? 'up' : 'down'}`)
  }
  if (Math.abs(dx) > 6) {
    L.push(`${Math.round(Math.abs(dx))} m towards the ${dx > 0 ? 'bow' : 'stern'}`)
  }
  if (Math.abs(dz) > 6) {
    L.push(`${Math.round(Math.abs(dz))} m to ${dz > 0 ? 'starboard' : 'port'}`)
  }
  return L.join(', ') || 'close by'
}

const FAULT = { 'worn out': 'Burnt through, long ago', flooded: 'Water has got into it', burnt: 'Burnt black',
  blown: 'The fuse has blown' }

export class Grid {
  constructor(game) {
    this.g = game
  }

  mend(ids, u, words) {
    const g = this.g
    const s = g.save
    for (const id of ids) s.mended[id] = 1
    g.tally('fixed')
    const L = g.w.mend(ids)
    const lit = L.filter(r => r.power === 'on' && r.power0 !== 'on').length
    for (const id in s.map) {
      if (L.some(r => r.id === id)) {
        s.map[id] = s.map[id].filter(m => m[0] !== 'grid' || Math.hypot(m[1] - u.w[0], m[2] - u.w[2]) > 3)
      }
    }
    g.audio.clunk(u.w)
    if (lit) g.audio.relight(u.w)
    g.ui.say(words(lit), 8)
    g.store()
  }

  use(u) { // a box or a board on the wall
    const g = this.g
    const s = g.save
    const n = node(u.part)
    const q = partAt(u.part)
    const title = `${KINDS[n.kind]} ${n.name}`
    const dead = under(n.id).filter(k => k.kind === 'fuse' && k.fault)
    const no = t => {
      g.audio.clunk(u.w)
      g.ui.say(t, 7)
    }
    if (n.fault) {
      const wet = n.fault === 'flooded'
      const have = s.inv.fuse > 0 && (!wet || s.inv.gasket > 0)
      const need = wet ? 'a gasket and a fuse' : 'a fuse'
      return { label: title, sub: have ? `Fit ${need}` : `Dead. Needs ${need}`, f: () => {
        if (!have) {
          return no(
            `${FAULT[n.fault]}. ${
              wet
                ? 'It has to be dried and sealed, with a gasket, and then it needs a fuse.'
                : 'The rest of it looks willing. It needs a fuse.'
            }`
          )
        }
        s.inv.fuse--
        if (wet) s.inv.gasket--
        this.mend([n.id, ...dead.filter(q => q.light).map(q => q.id)], u, lit =>
          lit
            ? `${
              wet ? 'You wipe it dry, seal the door and press the fuse home.' : 'The fuse snaps into place.'
            }\nOne after another, away down the corridor, the lamps come on.`
            : `It is whole again, and still dark. No power comes in. ${this.trace(node(n.id), g.pl.p)}`)
      } }
    }
    if (!n.live) {
      return { label: title, sub: 'No power comes in', f: () => no(`This one is whole. ${this.trace(n, g.pl.p)}`) }
    }
    if (dead.length) {
      const k = dead[0]
      const ids = k.light ? dead.filter(q => q.light).map(q => q.id) : [k.id]
      const /* one fuse for all the lamps of the corridor */ have = s.inv.fuse > 0
      return { label: title, sub: have
        ? `Fit a fuse for ${nameOf(k)}`
        : `${dead.length > 1 ? dead.length + ' fuses have' : 'A fuse has'} blown`, f: () => {
          if (!have) {
            return no(`Blown: ${[...new Set(dead.map(nameOf))].join(', ')}. You have no fuse to put in.`)
          }
          s.inv.fuse--
          this.mend(ids, u, lit =>
            'It snaps into place. ' + (k.light
              ? lit ? 'The lamps tick, and come on.' : 'A lamp ticks somewhere along the ceiling.'
              : `Behind one of the doors a lamp comes on: ${nameOf(k)}.`))
        } }
    }
    return { label: title, sub: 'In order', f: () => {
      g.audio.beep(520)
      const L = under(n.id)
      const rooms = L.filter(k => !k.light)
      g.ui.say(
        n.kind === 'board'
          ? `It feeds ${L.length} junction boxes on this deck. Every breaker is up.`
          : `It feeds the corridor and ${rooms.length} room${rooms.length === 1 ? '' : 's'}: ${
            [...new Set(rooms.map(nameOf))].slice(0, 6).join(', ') || 'none'
          }.`,
        6
      )
    } }
  }

  trace(n, p) {
    const c = node(n.cause)
    if (!c || c === n) return ''
    return `What failed is ${KINDS[c.kind].toLowerCase()} ${c.name}: ${way(c, p)}.`
  }

  board(u) { // the fuse board that stands in a room: what this room hangs on
    const g = this.g
    const s = g.save
    const r = u.room.room
    const n = fuseOf(r)
    const box = node(n.parent)
    const on = g.w.powered(r.id)
    const have = s.inv.fuse > 0
    if (n.fault && box?.live) {
      return {
        label: 'Fuse board',
        sub: have ? 'Fit a fuse' : 'A fuse has blown',
        f: () => {
          if (!have) {
            g.audio.clunk(u.w)
            return g.ui.say('One fuse is missing. The rest of the board looks willing.')
          }
          s.inv.fuse--
          this.mend([n.id], u, () => 'It snaps into place, and the lamps think it over and come on.')
        }
      }
    }
    return {
      label: 'Fuse board',
      sub: on ? 'In order' : 'No power comes in',
      f: () => {
        g.audio.clunk(u.w)
        g.ui.say(
          on
            ? `Every breaker is up. It hums to itself. The cable comes from ${
              KINDS[box.kind].toLowerCase()
            } ${box.name}: ${way(box, g.pl.p)}.`
            : this.trace(n.fault ? box : n, g.pl.p) || 'Nothing comes in.',
          7
        )
      }
    }
  }
}
