// The washing machines (use 'washer' in ship/washer.js: glass = middle of the door's glass, door = its part, note = out
// of order). They wash and dry what he has on, which means that he stands there without it.
// Needs current and water, makes a noise others can hear, and he cannot leave it. Nothing is saved: walk away, or open
// the door, and he has his clothes back as they are, wet.
import { Mesh } from '../lib/things.js'
import { MATERIAL } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('laundry')
const LONG = 48
const SPIN = 34
const SMOOTH = { rust: 0, grow: 0, variant: 2 }

export class Laundry {
  constructor(game) {
    this.game = game
    this.on = null
    this.soundWait = this.far = 0
  }

  wants() {
    const save = this.game.save
    return save.soil || save.soak > .25
  }

  runs(u) {
    return u.lit && !u.note
  } // the small lamp on the panel tells which ones do

  target(use) {
    const game = this.game
    const save = game.save
    const audio = game.audio
    const load = this.on
    const say = (text, seconds = 6) => game.ui.say(text, seconds)
    if (load?.use === use) {
      return load.time >= LONG
        ? { label: 'Get dressed', sub: 'Dry, and warm', act: () => this.dress() }
        : { label: 'Stop it', sub: `${Math.ceil((LONG - load.time) / 5) * 5} seconds left`, act: () =>
          this.give('Heavy, cold, and full of soap. You put it on anyway.') }
    }
    return { label: 'Wash your clothes', sub: save.soil ? 'They need it' : save.soak > .25 ? 'It dries them too' : '',
      act: () => {
        audio.clunk(use.worldPos)
        if (load) return say('Everything you own is in the other one.')
        if (!this.wants()) return say('They have been worse. You keep them on.', 5)
        if (save.ship.water < 4) return say('It hums, and waits for water that does not come.', 5)
        if (!this.runs(use)) {
          return say(use.note ? 'The note was telling the truth.' : 'The dial turns. Nothing else does.', 5)
        }
        if (game.parts.open(use.room, use.door)) game.parts.use(use.room, use.door)
        game.tally('laundry')
        this.on = { use, loaded: use.room, time: 0, soil: save.soil,
          at: use.glass.map((v, i) => v + use.room.origin[i]) }
        save.soak = 0
        save.ship.water = Math.max(0, save.ship.water - 3)
        say('Everything goes in. You stand there with your lamp and your dignity, and only one of them is lit.', 7)
      } }
  }

  dress() {
    const game = this.game
    const save = game.save
    this.off()
    save.soil = 0
    save.soak = 0
    save.warmth = Math.min(100, save.warmth + 14)
    game.audio.noise(null, .12, .5, 1400, .6, 'bandpass', .1, .1)
    game.ui.say(
      save.felt.washed
        ? 'Warm all the way through. You are somebody again.'
        : 'Warm from the drum. You hold them against your face for longer than you would like to say.',
      7
    )
    save.felt.washed = 1
  }

  give(sentence) {
    const save = this.game.save
    const load = this.on
    this.off()
    save.soak = load.time < 3 ? .3 : 1
    if (load.time > 20) save.soil = 0
    this.game.audio.noise(null, .12, .5, 900, .6, 'bandpass', .1, .1)
    this.game.ui.say(sentence, 6)
  }

  off() {
    this.on = null
    if (this.mesh) this.mesh.visible = false
  }

  drum() { // what goes round behind the glass
    const game = start(359)
    const TINTS = [[.5, .46, .36], [.16, .2, .3], [.34, .12, .09], [.62, .62, .58]]
    const firstVertex = game.vertexCount
    game.set(MATERIAL.CERAMIC, [1, 1, 1], SMOOTH).sheet(40, 10, (u, v) => {
      const angle = -u * 6.28318
      const ring = Math.max(.001, v) * .156
      return [Math.cos(angle) * ring, Math.sin(angle) * ring, .012 * (1 - v * v)]
    })
    game.paint(firstVertex, (u, v) => { // four soft bundles, darker where they meet and towards the edge
      const x = Math.cos(u * 6.28318) * v
      const y = Math.sin(u * 6.28318) * v
      const thing = [0, 0, 0]
      let sum = 0
      let top = 0
      TINTS.forEach((tint, i) => {
        const angle = i * 1.7 + .4
        const radius = .42 + .12 * (i & 1)
        const dx = x - Math.cos(angle) * radius
        const dy = y - Math.sin(angle) * radius
        const width = Math.exp(-(dx * dx + dy * dy) * 7) *
          (.86 + .14 * Math.sin((dx * Math.cos(i * 2) + dy * Math.sin(i * 2)) * 15))
        sum += width
        top = Math.max(top, width)
        for (let index = 0; index < 3; index++) thing[index] += tint[index] * width
      })
      const wave = (.03 + .3 * top * top) * (1 - .75 * v ** 5)
      return thing.map(value => value / sum * wave)
    })
    return toGeometry(game.finish())
  }

  update(dt) {
    const load = this.on
    const game = this.game
    const save = game.save
    const audio = game.audio
    const pos = game.player.pos
    if (!load) return
    const origin = game.renderer.origin
    const was = load.time
    load.time += dt
    if (game.world.rooms.get(load.loaded.id) !== load.loaded ||
      Math.hypot(pos[0] - load.at[0], pos[2] - load.at[2]) > 9)
    {
      return this.give('You turn round. Not without trousers. They are still wet.')
    }
    if (load.time > 1.2 && load.time < LONG && game.parts.open(load.loaded, load.use.door)) {
      return this.give('It stops, and gives you everything back at once, water included.')
    }
    if (load.time < LONG) {
      const spin = load.time > SPIN
      const up = spin ? Math.min(1, (load.time - SPIN) / 5) * Math.min(1, (LONG - load.time) / 3) : 0
      load.angle = (load.angle || 0) + dt * (spin ? 2 + up * 22 : Math.sin(load.time * .9) > -.2 ? 3.6 : -3.6)
      save.warmth = Math.max(12, save.warmth - dt * .22)
      if ((this.soundWait -= dt) < 0) {
        this.soundWait = spin ? .5 : .85
        if (spin) {
          audio.tone(load.at, .1 + .12 * up, .75, 60 + 70 * up, 62 + 72 * up, 'triangle', .4, .15)
          audio.noise(load.at, .06 + .08 * up, .8, 500 + 500 * up, .8, 'bandpass', .4, .2)
        } else {
          audio.noise(load.at, .13, .5, 420 + luck.random() * 160, 1, 'lowpass', .4, .08, 260)
          audio.tone(load.at, .09, .16, 78, 58, 'sine', .4, .01)
        }
      }
      if ((this.far -= dt) < 0) {
        this.far = 4
        game.brood.hear(load.at, spin ? 11 : 7)
      }
    } else if (was < LONG) {
      audio.clunk(load.at)
      audio.noise(load.at, .1, 1.2, 300, 1, 'lowpass', .4, .1, 140)
      game.ui.say('It winds down and is quiet. So is everything else.', 5)
    }
    this.mesh ||= (() => {
      const mesh = new Mesh(this.drum(), game.renderer.surface)
      game.renderer.scene.add(mesh)
      return mesh
    })()
    const mesh = this.mesh
    mesh.rest = load.at
    mesh.visible = game.world.visible.has(load.loaded.id) && load.time > .7 &&
      !game.parts.open(load.loaded, load.use.door)
    mesh.position.set(load.at[0] - origin[0], load.at[1], load.at[2] - origin[2])
    mesh.rotation.order = 'YXZ'
    mesh.rotation.set(0, Math.atan2(load.use.ahead[0] - load.use.glass[0], load.use.ahead[2] - load.use.glass[2]),
      load.angle || 0)
  }
}
