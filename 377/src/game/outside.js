// Out of the lock. Two steps, so nobody does it by mistake: the first arms it, the second opens it. Then the picture is
// outside, and there is no sound.
import { Mesh, Group } from '../lib/things.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { man, DRIFT } from '../ship/man.js'
import { hull, FLOODS, loose, LOOSE } from '../ship/hull.js'

const ARMED = 14
const AWAY = .62 // seconds it stays armed; metres a second he drifts away
const LAST = ['INNER DOOR LOCKED. OUTER DOOR READY.\nHAVE YOU CHECKED YOUR SUIT? You are wearing overalls.',
  'INNER DOOR LOCKED. OUTER DOOR READY.\nThere is nothing on the other side. That is what the sign means by “outside”.',
  'INNER DOOR LOCKED. OUTER DOOR READY.\nEvery suit in here is still hanging on the wall.']

export class Lock {
  constructor(game) {
    this.game = game
    this.lockUse = null
    this.time = 0
    this.blow = 0
  }

  use(lockUse) {
    const game = this.game
    const audio = game.audio
    const save = game.save
    const on = this.lockUse === lockUse && this.time > 0
    if (on) {
      return { label: 'Open the outer door', sub: 'You are not wearing a suit', act: () => {
        if (save.safe) {
          this.lockUse = null
          return game.ui.say('The lever does not move. Somebody up there likes you.')
        }
        this.go(lockUse)
      } }
    }
    return { label: 'Outer door', sub: 'There is a lever under a cover', act: () => {
      this.lockUse = lockUse
      this.time = ARMED
      this.beat = 0
      const count = game.tally('lock')
      audio.clunk(lockUse.worldPos)
      audio.noise(lockUse.worldPos, .22, 1.4, 500, .7, 'bandpass', .5, .4)
      game.ui.say(LAST[(count - 1) % LAST.length], 9)
    } }
  }

  go(from) {
    const game = this.game
    this.blow = .001
    this.lockUse = null
    game.ui.say('')
    game.audio.boom(from.worldPos)
    game.audio.noise(null, .7, 1.5, 900, .4, 'bandpass', .02, .5, 200)
    game.shake = 1.8
    game.player.velocity = [0, 0, 0]
    this.from = from
  }

  update(dt) {
    const game = this.game
    if (game.dead) return
    if (this.blow) {
      this.blow += dt
      game.shake = 1.6
      const pos = game.player.pos
      const worldPos = this.from.worldPos
      for (const i of [0, 2]) pos[i] += (worldPos[i] - pos[i]) * Math.min(1, dt * 5)
      if (this.blow > .75) {
        this.blow = 0
        this.side = this.from.room.room.lock === 'z0' ? -1 : 1
        this.x = this.from.worldPos[0]
        this.y = this.from.worldPos[1]
        game.death.go('airlock')
      }
      return
    }
    if (this.time > 0 && (this.time -= dt, (this.beat -= dt) < 0)) {
      this.beat = 1.1
      if (this.lockUse) game.audio.noise(this.lockUse.worldPos, .1, .12, 240, 4, 'bandpass', .01)
    }
    if (this.lockUse && this.time <= 0) {
      this.lockUse = null
      game.audio.clunk(null)
      game.ui.say('The lever drops back under its cover. The inner door unlocks itself. Good.', 5)
    }
  }
}

export class Outside { // drawn from here on, instead of the ship
  constructor(game, lock) {
    const theGame = this.game = game
    const renderer = theGame.renderer
    const low = renderer.tier.low
    const side = this.side = lock.side
    const room = lock.from.room
    const z = side > 0 ? room.origin[2] + room.size[2] : room.origin[2]
    this.lockAt = [lock.x, lock.y, z]
    this.time = 0
    const group = this.suit = new Group()
    const mesh = (geo, rest) => {
      const mesh = new Mesh(toGeometry(geo.finish()), renderer.surface)
      mesh.frustumCulled = false
      mesh.rest = rest
      group.add(mesh)
      return mesh
    }
    const make = seed => {
      const geo = start(seed)
      geo.low = low
      geo.place?.({ rust: .5, grow: 0, grime: .3 })
      return geo
    }
    this.ship = mesh(hull(make(346), room.room.seed, low), [0, 40, 0])
    this.man = mesh(man(make(347), DRIFT, low), [3, 40, 9])
    this.bits = Array.from({ length: LOOSE }, (_, i) => {
      const body = mesh(loose(make(348), i), [i, 40, 3])
      const angle = i * 2.4
      body.way = [Math.cos(angle) * (.05 + i * .012), Math.sin(angle) * (.05 + i * .01), .1 - i * .035]
      body.from = [Math.cos(angle) * (.9 + i * .15), .3 + Math.sin(angle) * .8, .4 - i * .3]
      return body
    })
    group.rotation.y = side > 0 ? 0 : Math.PI
    renderer.scene.add(group)
    renderer.light.solo({}, [])
    this.draw = renderer.preDraw
    renderer.preDraw = () => {
      for (const child of renderer.scene.children) child.visible = child === group
    }
    theGame.audio.hold(true)
    renderer.env.fog = 0
  }

  // from the lock's own frame to the ship's
  at(pos) {
    return [this.lockAt[0] + pos[0] * this.side, this.lockAt[1] + pos[1], this.lockAt[2] + pos[2] * this.side]
  }

  // he comes out fast, the camera falls in beside him, and from then on only the ship moves
  film(dt) {
    const game = this.game
    const cam = game.renderer.camera
    const origin = game.renderer.origin
    const time = this.time += dt
    const out = 1.2 + AWAY * time + 2.2 * (1 - Math.exp(-time * 1.1))
    const middle = this.middle = [.35 * (1 - Math.exp(-time * .3)) + time * .02, .1 + time * .035, out]
    this.suit.position.set(this.lockAt[0] - origin[0], this.lockAt[1], this.lockAt[2] - origin[2])
    this.man.position.set(...middle)
    this.man.rotation.set(-.9 + time * .13, 2.6 + time * .075, .25 + time * .05)
    this.bits.forEach((bit, i) => {
      const { from, way } = bit
      bit.position.set(...middle.map((v, index) => v + from[index] + way[index] * time))
      bit.rotation.set(time * (.3 + i * .07), time * .21 + i, time * .13)
    })
    const angle = 1.05 + time * .055
    const radius = 3.1 + .5 * Math.sin(time * .09)
    const near = 1 - Math.exp(-time * .8)
    const center = [middle[0] + Math.sin(angle) * radius, middle[1] + .7 + .9 * Math.sin(time * .061 + .4),
      Math.max(1.2, 6 * (1 - near) + near * (middle[2] + Math.cos(angle) * radius))]
    const worldPos = this.at(center)
    const lamp = this.at(middle)
    cam.position.set(worldPos[0] - origin[0], worldPos[1], worldPos[2] - origin[2])
    cam.lookAt(lamp[0] - origin[0], lamp[1] + .15, lamp[2] - origin[2])
    cam.rotateZ(.12 + Math.sin(time * .07) * .16)
    cam.updateMatrixWorld()
  }

  // his own lamp drifts along with him, still burning. The rest are the lights of the ship
  light(lamp) {
    const origin = this.game.renderer.origin
    const angle = this.time * .06 + .4
    const middle = this.at(this.middle)
    const pos = this.at([this.middle[0] + Math.sin(angle) * 1.7, this.middle[1] + .75,
      this.middle[2] + Math.cos(angle) * 1.7])
    lamp.pos.set(pos[0] - origin[0], pos[1], pos[2] - origin[2])
    lamp.dir.set(middle[0] - pos[0], middle[1] - pos[1], middle[2] - pos[2]).normalize()
    lamp.power = 4.5
    this.game.renderer.bounce.brightness = 0
    const lamps = [
      ...FLOODS.map(flood => ({ pos: this.at([flood[0] * .93, flood[1] - .2, flood[2] + .35]), color: [.8, .9, 1],
        brightness: 48, reach: 90 })
      ),
      { pos: this.at([0, .2, -.9]), color: [1, .85, .6], brightness: 9, reach: 14 }
    ]
    for (const lamp of lamps) {
      lamp.burns = lamp.weight = 1
      lamp.distance = 99
      lamp.min = lamp.pos.map(v => v - 95)
      lamp.max = lamp.pos.map(v => v + 95)
    }
    lamps.near = 3
    this.game.renderer.lamps = lamps
  }
}
