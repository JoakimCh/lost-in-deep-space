// The replicators (ship/replicator.js). A ship this size can run out, so they slowly make more of what one cannot do
// without: one thing at a time, whether he waits for it or not.
// save.makes[room] = { kind: what, many, from: ship hour, hours: how long it takes }
import { Mesh } from '../lib/things.js'
import { $ } from './ui.js'
import { ITEMS } from './items.js'
import { GUNS } from '../ship/guns.js'
import { Geo } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { headPiece, HEAD, PLATE } from '../ship/replicator.js'
import { Dice } from '../lib/chance.js'

// ship hours, 150 seconds each. He is shown minutes
const MAKES = { can: 3, bottle: 2, battery: 4, fuse: 6, gasket: 6, filter: 6, coil: 6, meds: 9 }
const ROUNDS = 6
const COST = 2
const NAMES = Object.keys(GUNS).filter(value => !GUNS[value].melee)
const time = hoursLeft => hoursLeft < .4 ? 'nearly done' : `${Math.round(hoursLeft * 2.5)} minutes`
const left = hoursLeft => hoursLeft < .4 ? time(hoursLeft) : time(hoursLeft) + ' left'

export class Replicators {
  constructor(game) {
    this.game = game
    this.shown = null
  }

  job(id) {
    return (this.game.save.makes ||= {})[id]
  }
  done(job) {
    return Math.min(1, (this.game.save.hours - job.from) / job.hours)
  }
  name(kind) {
    return ITEMS[kind].name
  }

  target(u) {
    const id = u.room.id
    const job = this.job(id)
    const on = this.game.world.powered(id)
    if (job && this.done(job) >= 1) {
      return { label: this.name(job.kind), sub: job.many > 1 ? `Finished, ${job.many} of them` : 'Finished', act: () =>
        this.take(u, job) }
    }
    return {
      label: 'Replicator',
      sub: !on
        ? 'Dark'
        : job
        ? `Making: ${this.name(job.kind).toLowerCase()}, ${left(job.hours * (1 - this.done(job)))}`
        : 'The plate is empty',
      act: () =>
        on
          ? this.open(u)
          : (this.game.audio.clunk(u.worldPos),
            this.game.ui.say('A white cupboard with nothing in it. It wants power before it wants anything else.'))
    }
  }

  take(u, job) {
    const game = this.game
    delete game.save.makes[u.room.id]
    game.give(job.kind, job.many)
    game.audio.clunk(u.worldPos)
    game.tally?.('made')
    game.ui.say(`${this.name(job.kind)}. It is still warm, and it smells of nothing at all.`, 5)
    game.store()
  }

  open(use) {
    const game = this.game
    this.use = use
    this.box = $('div', { className: 'loader' })
    game.freeze()
    this.draw()
    game.ui.panel('Replicator', this.box, () => {
      game.resume()
      game.store()
    })
  }

  draw() {
    const game = this.game
    const save = game.save
    const id = this.use.room.id
    const job = this.job(id)
    const row = (name, small, onclick) =>
      $('div', { className: 'it' }, $('span', {}, name), $('small', {}, small),
        $('button', { className: 'btn', onclick }, 'Make'))
    if (job) {
      const done = this.done(job)
      return this.box.replaceChildren(
        $('div', { className: 'sys' }, this.name(job.kind),
          $('i', {}, $('u', { style: `width:${Math.round(done * 100)}%` })), `${Math.round(done * 100)} %`),
        $('p', {}, 'It works on its own. Nobody has to stand here, and it keeps what it has made.'),
        $('div', { className: 'row' }, $('button', { className: 'btn', onclick: () => {
          delete save.makes[id]
          this.draw()
        } }, 'Stop, and throw it away'))
      )
    }
    const list = [
      ...NAMES.filter(name => save.rounds[name] !== undefined).map(
        name => ['r_' + name, Math.min(10, Math.ceil(GUNS[name].magSize / 2)), ROUNDS]
      ),
      ...Object.entries(MAKES).map(([key, entry]) => [key, 1, entry])
    ]
    this.box.replaceChildren($('p', {}, 'One thing at a time. It takes a while, so come back for it.'),
      $('div', { className: 'kit' },
        ...list.map(([kind, many, hours]) =>
          row(many > 1 ? `${this.name(kind)}, ${many}` : this.name(kind),
            `${time(hours)}. You have ${save.inventory[kind] || 0}`, () => {
            if (save.ship.power < 10) {
              return game.ui.say('LOAD TOO HIGH. The ring main is too weak for it.')
            }
            save.ship.power = Math.max(0, save.ship.power - COST)
            ;(save.makes ||= {})[id] = { kind, many, from: save.hours, hours }
            game.audio.charge(this.use.worldPos)
            game.store()
            this.draw()
          })
        )))
  }

  update(dt) { // the nearest one that is at work or has something on its plate
    const game = this.game
    const pos = game.player.pos
    const origin = game.renderer.origin
    let u = null
    let best = 14
    for (const room of game.world.rooms.values()) {
      if (game.world.visible.has(room.id) && this.job(room.id)) {
        for (const use of room.uses) {
          if (use.type === 'replicator') {
            const distance = Math.hypot(use.worldPos[0] - pos[0], use.worldPos[2] - pos[2])
            if (distance < best && Math.abs(use.worldPos[1] - pos[1]) < 3) {
              best = distance
              u = use
            }
          }
        }
      }
    }
    const job = u && this.job(u.room.id)
    const key = job ? u.room.id + job.kind + job.from : null
    if (key !== this.shown) {
      if (this.mesh) {
        game.renderer.scene.remove(this.mesh)
        this.mesh = null
      }
      if (this.head) this.head.visible = false
      this.shown = key
      if (job) {
        const mesh = this.mesh = new Mesh(game.shapeOf(job.kind), game.renderer.surface)
        game.renderer.scene.add(mesh)
        if (!this.head) {
          const geo = new Geo(new Dice(371))
          geo.solid = false
          geo.dirt = 10
          headPiece(geo)
          this.head = new Mesh(toGeometry(geo.finish()), game.renderer.surface)
          game.renderer.scene.add(this.head)
        }
      }
    }
    if (!job) return
    const done = this.done(job)
    const on = done < 1 && game.world.powered(u.room.id)
    const face = u.face || 0
    this.mesh.position.set(u.worldPos[0] - origin[0], u.worldPos[1] + .002, u.worldPos[2] - origin[2])
    this.mesh.rotation.y = face
    this.mesh.scale.set(1, Math.max(.02, done), 1)
    const x = on ? Math.sin(game.elapsed * 1.9) * .13 : .4
    this.x = (this.x ?? x) + (x - (this.x ?? x)) * Math.min(1, dt * 6)
    this.head.visible = true
    this.head.position.set(u.worldPos[0] - origin[0] + Math.cos(face) * this.x, u.worldPos[1] - PLATE[1] + HEAD,
      u.worldPos[2] - origin[2] - Math.sin(face) * this.x)
    this.head.rotation.y = face
    if (on && best < 8 && (this.hum = (this.hum || 0) - dt) < 0) {
      this.hum = .82
      game.audio.tone([...u.worldPos], .016, .8, 220 + 40 * Math.sin(game.elapsed), 260, 'triangle', .4, .2)
    }
  }
}
