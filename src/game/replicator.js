// The replicators (ship/replicator.js). A ship this size can run out, so they slowly make more of what one cannot do
// without: one thing at a time, whether he waits for it or not.
// save.makes[room] = { k: what, n: how many, from: ship hour, hours: how long it takes }
import { Mesh } from '../lib/things.js'
import { $, ITEMS } from './ui.js'
import { GUNS } from '../ship/guns.js'
import { Geo } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { headPiece, HEAD, PLATE } from '../ship/replicator.js'
import { Dice } from '../lib/chance.js'

// ship hours, 150 seconds each. He is shown minutes
const MAKES = { can: 3, bottle: 2, battery: 4, fuse: 6, gasket: 6, filter: 6, coil: 6, meds: 9 }
const ROUNDS = 6
const COST = 2
const NAMES = Object.keys(GUNS).filter(k => !GUNS[k].melee)
const time = h => h < .4 ? 'nearly done' : `${Math.round(h * 2.5)} minutes`
const left = h => h < .4 ? time(h) : time(h) + ' left'

export class Replicators {
  constructor(game) {
    this.g = game
    this.shown = null
  }

  job(id) {
    return (this.g.save.makes ||= {})[id]
  }
  done(q) {
    return Math.min(1, (this.g.save.hours - q.from) / q.hours)
  }
  name(k) {
    return ITEMS[k][0]
  }

  target(u) {
    const id = u.room.id
    const q = this.job(id)
    const on = this.g.w.powered(id)
    if (q && this.done(q) >= 1) {
      return { label: this.name(q.k), sub: q.n > 1 ? `Finished, ${q.n} of them` : 'Finished', f: () => this.take(u, q) }
    }
    return {
      label: 'Replicator',
      sub: !on
        ? 'Dark'
        : q
        ? `Making: ${this.name(q.k).toLowerCase()}, ${left(q.hours * (1 - this.done(q)))}`
        : 'The plate is empty',
      f: () =>
        on
          ? this.open(u)
          : (this.g.audio.clunk(u.w),
            this.g.ui.say('A white cupboard with nothing in it. It wants power before it wants anything else.'))
    }
  }

  take(u, q) {
    const g = this.g
    delete g.save.makes[u.room.id]
    g.give(q.k, q.n)
    g.audio.clunk(u.w)
    g.tally?.('made')
    g.ui.say(`${this.name(q.k)}. It is still warm, and it smells of nothing at all.`, 5)
    g.store()
  }

  open(u) {
    const g = this.g
    this.u = u
    this.box = $('div', { className: 'loader' })
    g.freeze()
    this.draw()
    g.ui.panel('Replicator', this.box, () => {
      g.resume()
      g.store()
    })
  }

  draw() {
    const g = this.g
    const s = g.save
    const id = this.u.room.id
    const q = this.job(id)
    const row = (name, small, f) =>
      $('div', { className: 'it' }, $('span', {}, name), $('small', {}, small),
        $('button', { className: 'btn', onclick: f }, 'Make'))
    if (q) {
      const d = this.done(q)
      return this.box.replaceChildren(
        $('div', { className: 'sys' }, this.name(q.k), $('i', {}, $('u', { style: `width:${Math.round(d * 100)}%` })),
          `${Math.round(d * 100)} %`),
        $('p', {}, 'It works on its own. Nobody has to stand here, and it keeps what it has made.'),
        $('div', { className: 'row' }, $('button', { className: 'btn', onclick: () => {
          delete s.makes[id]
          this.draw()
        } }, 'Stop, and throw it away'))
      )
    }
    const list = [
      ...NAMES.filter(k => s.mag[k] !== undefined).map(
        k => ['r_' + k, Math.min(10, Math.ceil(GUNS[k].mag / 2)), ROUNDS]
      ),
      ...Object.entries(MAKES).map(([k, h]) => [k, 1, h])
    ]
    this.box.replaceChildren($('p', {}, 'One thing at a time. It takes a while, so come back for it.'),
      $('div', { className: 'kit' },
        ...list.map(([k, n, h]) =>
          row(n > 1 ? `${this.name(k)}, ${n}` : this.name(k), `${time(h)}. You have ${s.inv[k] || 0}`, () => {
            if (s.ship.power < 10) {
              return g.ui.say('LOAD TOO HIGH. The ring main is too weak for it.')
            }
            s.ship.power = Math.max(0, s.ship.power - COST)
            ;(s.makes ||= {})[id] = { k, n, from: s.hours, hours: h }
            g.audio.charge(this.u.w)
            g.store()
            this.draw()
          })
        )))
  }

  update(dt) { // the nearest one that is at work or has something on its plate
    const g = this.g
    const P = g.pl.p
    const O = g.R.O
    let u = null
    let best = 14
    for (const d of g.w.rooms.values()) {
      if (g.w.visible.has(d.id) && this.job(d.id)) {
        for (const q of d.uses) {
          if (q.t === 'replicator') {
            const l = Math.hypot(q.w[0] - P[0], q.w[2] - P[2])
            if (l < best && Math.abs(q.w[1] - P[1]) < 3) {
              best = l
              u = q
            }
          }
        }
      }
    }
    const q = u && this.job(u.room.id)
    const key = q ? u.room.id + q.k + q.from : null
    if (key !== this.shown) {
      if (this.m) {
        g.R.scene.remove(this.m)
        this.m = null
      }
      if (this.h) this.h.visible = false
      this.shown = key
      if (q) {
        const m = this.m = new Mesh(g.geo(q.k), g.R.mat)
        g.R.scene.add(m)
        if (!this.h) {
          const G = new Geo(new Dice(371))
          G.solid = false
          G.dirt = 10
          headPiece(G)
          this.h = new Mesh(toGeometry(G.finish()), g.R.mat)
          g.R.scene.add(this.h)
        }
      }
    }
    if (!q) return
    const d = this.done(q)
    const on = d < 1 && g.w.powered(u.room.id)
    const a = u.face || 0
    this.m.position.set(u.w[0] - O[0], u.w[1] + .002, u.w[2] - O[2])
    this.m.rotation.y = a
    this.m.scale.set(1, Math.max(.02, d), 1)
    const x = on ? Math.sin(g.t * 1.9) * .13 : .4
    this.x = (this.x ?? x) + (x - (this.x ?? x)) * Math.min(1, dt * 6)
    this.h.visible = true
    this.h.position.set(u.w[0] - O[0] + Math.cos(a) * this.x, u.w[1] - PLATE[1] + HEAD,
      u.w[2] - O[2] - Math.sin(a) * this.x)
    this.h.rotation.y = a
    if (on && best < 8 && (this.hum = (this.hum || 0) - dt) < 0) {
      this.hum = .82
      g.audio.tone([...u.w], .016, .8, 220 + 40 * Math.sin(g.t), 260, 'triangle', .4, .2)
    }
  }
}
