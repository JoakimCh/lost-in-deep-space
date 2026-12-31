// Dying is for good: the save is gone the moment it happens. The camera leaves him and drifts round the room, and a
// button starts over: the same ship, untouched,
// in another suspension bay. What is remembered from one life to the next (how many, the longest) lies outside the
// save.
import { Mesh } from '../lib/things.js'
import { start } from './insects.js'
import { toGeometry } from '../render/shape.js'
import { man, LIE } from '../ship/man.js'
import { coldRoom, starts } from '../ship/plan.js'
import { saveKey } from './game.js'
import { burn } from './sketch.js'
import { touch } from './crawl.js'
import { closing } from './record.js'
import { Outside } from './outside.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('death')
const key = () => saveKey() + '.lives'
const pick = choices => luck.pick(choices)

export const lives = () => {
  try {
    return { count: 0, best: 0, ...JSON.parse(localStorage.getItem(key())) }
  } catch {
    return { count: 0, best: 0 }
  }
}

export const keepLives = lives => {
  try {
    localStorage.setItem(key(), JSON.stringify(lives))
  } catch {}
}

// the very first life begins where it always has
export const nextStart = () => {
  const { last } = lives()
  const choices = starts().map((_, i) => i).filter(i => i !== last)
  return last === undefined ? 0 : pick(choices)
}

// begun again without dying
export const leaveLife = save => keepLives({ ...lives(), ...closing(save), last: save.start || 0 })
export const hours = seconds => (Math.floor(seconds / 360) / 10).toFixed(1) + 'h' // of play, with one decimal

export const END = {
  walker: ['You died. The monster got you! Next time: hide?',
    'You died. It was faster than you. Lockers have doors for a reason.',
    'You died. It heard you long before you saw it. Try crouching.'],
  mother: ['You were mauled to death by the thing that laid the eggs. Try arming yourself next time.',
    'You died. She was only looking after her children.'],
  brood: ['You were bitten to death by something the size of a cat. Try arming yourself next time.',
    'You died in a nest. The eggs were a hint.'],
  weaver: ['You died. The venom from that spider finally got to you.',
    'You died in a web. The sticky floor was the first clue.'],
  hunger: ['You died from hunger. Try eating more.', 'You starved. There were rats, you know.',
    'You died from hunger, surrounded by kitchens.'],
  thirst: ['You died from thirst. Try drinking something now and then.',
    'You died from thirst, on a ship that leaks everywhere.'],
  blast: ['You died. The red bottles are red for a reason.',
    'You were blown to pieces. Next time, stand further away and then shoot it.'],
  drown: ['You drowned. The air was up there.',
    'You drowned. Holding your breath has a time limit. It turns out to be about half a minute.',
    'You drowned, in a spaceship. That takes some doing.'],
  freezer: ['You froze to death in the freezer. Why did you stay that long?',
    'You froze to death. The door was right there.'],
  water: ['You died from hypothermia. Don’t spend that much time in the water without warming up again.',
    'You died from the cold. The water had been waiting for a hundred years. It could have waited a little longer.'],
  cold: ['You died from the cold. Find somewhere warm next time, and stay a while.'],
  air: ['You ran out of air. The plant that makes it was asking for a filter.',
    'You suffocated, very quietly. Look after the air plant next time.'],
  wounds: ['You died from your wounds. Med kits are the white ones.', 'You died. It was a combination of things.']
}

Object.assign(END, {
  gut: ['You died from food poisoning. Raw rat is a gamble.', 'You died from something you ate. It got its revenge.'],
  dirty: ['You died from an infection. Clean trousers save lives.',
    'You died in dirty clothes. Your mother warned you about that.'],
  amoeba: ['You died from a brain eating amoeba.',
    'You died. The green water was warm for a reason, and the reason moved in.'],
  venom: ['The venom from that spider bite finally got to you.',
    'You died from a spider bite. The med kit had the antidote in the lid.']
})

Object.assign(END, {
  booze: ['You drank yourself to death. The bottle did say something about that.',
    'You died from alcohol poisoning. You lay down for a moment.'],
  mix: ['You died from sedatives and alcohol. Together they stop the breathing.',
    'You fell asleep, and forgot to breathe. Never those two together.'],
  fit: ['You died from a seizure. Stopping all at once is dangerous. Less each time is safer.',
    'You died from a seizure. Your body had come to count on the bottle.'],
  dts: [
    'You died from delirium tremens, on the third day without a drink. Sedatives, water and warmth would have carried you through.',
    'You died from stopping too suddenly. Next time, a little less each day.'
  ]
})

Object.assign(END, { wire: ['Death by peeing on wire. Shame, shame on you...'],
  bot: ['You died from peeing on a robot. It only wanted to clean.'] })
END.airlock = ['You died from opening an airlock. That was stupid.', 'You opened the airlock. It worked perfectly.',
  'You died outside. There were suits on the wall. Several.',
  'You died from curiosity, and also from there being no air.']

const SOON = {
  dts: 'Your heart is running away from you. Sedatives or a drink, now. Then water, and lie down.',
  hunger: 'You have stopped feeling hungry. That is not a good sign. Eat something, now.',
  thirst: 'Your heart is racing and your mouth is like paper. Drink something, now.',
  cold: 'You have stopped shivering, and you feel almost warm. Get out of the cold, now.',
  air: 'Your lips are blue. There is hardly any air left in the air.'
}

export class Death {
  constructor(game) {
    this.game = game
    this.hit = null
    this.on = null
    this.said = {}
  }

  struck(who) {
    this.hit = { who, elapsed: this.game.elapsed }
  }

  // what the body is losing by itself, health per ship hour. In a freezer or black water it goes fast once he is cold
  // through
  drain(deep, cur) {
    const save = this.game.save
    const icy = cur && coldRoom(cur) ? 'freezer' : deep > .05 ? 'water' : 'cold'
    const dying = this.dying = { hunger: save.food < 1 ? 9 : 0, thirst: save.water < 1 ? 14 : 0,
      [icy]: save.warmth < 5 ? icy === 'cold' ? 9 : 60 : 0, air: save.ship.air < 3 ? 6 : 0,
      drown: this.game.dive.choking ? 1900 : 0, dts: this.game.booze.drain }
    const worst = Object.keys(dying).reduce((a, b) => dying[b] > dying[a] ? b : a)
    const innerWorst = worst === 'freezer' || worst === 'water' ? 'cold' : worst
    if (dying[worst] && worst !== 'drown' && save.health < 40 && !this.said[innerWorst]) {
      this.said[innerWorst] = 1
      this.game.ui.say(SOON[innerWorst], 8)
    }
    if (save.health > 60) this.said = {}
    return dying.hunger + dying.thirst + dying[icy] + dying.air + dying.drown + dying.dts
  }

  cause() {
    const game = this.game
    if (this.hit && game.elapsed - this.hit.elapsed < 12) return this.hit.who
    const dying = this.dying || {}
    const worst = Object.keys(dying).reduce((a, b) => dying[b] > (dying[a] || 0) ? b : a, null)
    return worst && dying[worst] ? worst : this.hit ? this.hit.who === 'weaver' ? 'weaver' : 'wounds' : 'wounds'
  }

  go(why = this.cause()) {
    if (this.on) return
    const game = this.game
    const save = game.save
    const record = lives()
    const played = save.played || 0
    const best = record.best
    game.hideouts.out()
    if (game.sit) {
      if (game.sit.back) game.player.pos = [...game.sit.back]
      game.unscope?.()
      game.sit = null
    }
    keepLives({ ...record, ...closing(save), count: record.count + 1, best: Math.max(best, played),
      last: save.start || 0, ways: { ...record.ways, [why]: (record.ways?.[why] || 0) + 1 } })
    burn()
    try {
      localStorage.removeItem(saveKey())
    } catch {}
    this.on = { why, elapsed: 0, angle: 0, text: pick(END[why] || END.wounds), time: played,
      record: played > best && record.count > 0, best, count: record.count + 1 }
    game.dead = this
    game.ui.crtClose?.()
    game.ui.nav = null
    game.ui.close()
    game.paused = true
    game.still = false
    save.gun = null
    game.arms.held = false
    game.lampOn = false
    if (game.input) game.input.enabled = false
    game.audio.hold(false)
    document.body.classList.add('dying')
    game.fadeTo = 1
    game.audio.thud(null)
  }

  // ---- after
  settle() { // where he lies: along the longest free line through the spot
    const game = this.game
    const world = game.world
    const pos = game.player.pos
    const room = world.rooms.get(world.current?.id)
    const free = (y, angle) => {
      const [distance, normal] = world.ray([pos[0], y, pos[2]], [Math.sin(angle), 0, Math.cos(angle)], 1.3)
      return normal ? distance : 1.3
    }
    const herd = game.renderer.camera.position.y
    let [distance, normal] = world.ray([pos[0], pos[1] + .4, pos[2]], [0, -1, 0], 7)
    let y = normal ? pos[1] + .4 - distance : pos[1]
    if (room && y < room.origin[1] && !room.room.down) y = room.origin[1]
    const level = room?.wet ? world.level(room) : 0
    const pool = room?.pool && pos[1] < room.origin[1] + room.pool.y - .3 ? room.pool.y : 0
    this.wet = level > .45 || pool
    if (this.wet) y = room.origin[1] + (level || pool) - .1
    let best = 0
    let yaw = 0
    for (let i = 0; i < 16; i++) {
      const angle = i * .3927
      const roomThere = Math.min(free(y + .25, angle), .95) + Math.min(free(y + .25, angle + Math.PI), .95)
      if (roomThere > best + .01) {
        best = roomThere
        yaw = angle
      }
    }
    const ahead = free(y + .25, yaw)
    const behind = free(y + .25, yaw + Math.PI)
    const shift = ahead < 1 ? (ahead - 1) : behind < 1 ? 1 - behind : 0
    this.at = [pos[0] + Math.sin(yaw) * shift, y, pos[2] + Math.cos(yaw) * shift]
    this.yaw = yaw + Math.PI
    const mesh = this.mesh = new Mesh(toGeometry(man(start(336), LIE, game.renderer.tier.low).finish()),
      game.renderer.surface)
    mesh.rotation.y = this.yaw
    mesh.frustumCulled = false
    game.renderer.scene.add(mesh)
    game.brood.small.list = game.brood.small.list.filter(animal => animal.state !== 'hunt')
    for (const walker of game.walkers.list) {
      if (walker.state !== 'dead') {
        walker.state = 'walk'
        walker.suspicion = 0
        walker.wind = 0
        walker.to = null
        walker.path = null
        game.walkers.rounds(walker)
      }
    }
    this.room = room
    this.top = room ? room.origin[1] + room.size[1] - .35 : y + 2.2
    let far = 0
    for (let i = 0; i < 12; i++) {
      const space = this.want(i * .5236)
      if (space[1] > far + .05) {
        far = space[1]
        this.on.angle = i * .5236
        this.cam = space[0]
      }
    }
  }

  want(angle) { // a place above him to look from, and how far away it is
    const from = [this.at[0], this.at[1] + .5, this.at[2]]
    const height = 1.15 + .3 * Math.sin(angle * 1.7)
    const v = [Math.sin(angle) * 2.1, Math.min(height, Math.max(.2, this.top - from[1])), Math.cos(angle) * 2.1]
    const gap = Math.hypot(...v)
    const dir = v.map(v => v / gap)
    const [away, hit] = this.game.world.ray(from, dir, gap + .3)
    const seen = this.room ? touch(this.room, from.map((v, i) => v - this.room.origin[i]), dir, gap + .3) : null
    const distance = Math.max(.35, Math.min(gap, hit ? away - .3 : gap, seen ? seen[0] - .25 : gap))
    return [from.map((v, i) => v + dir[i] * distance), distance]
  }

  film(dt) { // after the player's own camera has been set
    const fallen = this.on
    const game = this.game
    const cam = game.renderer.camera
    const origin = game.renderer.origin
    fallen.elapsed += dt
    if (fallen.why === 'airlock' && !this.out) {
      this.out = new Outside(game, game.lock)
      game.fade = 1
      game.fadeTo = 0
      after(() => this.show(), 5000)
    }
    if (fallen.elapsed < 2 && !this.out) {
      const fall = Math.min(1, fallen.elapsed / .9) ** 2
      cam.position.y -= (game.player.height - .25) * fall
      cam.rotation.z += fall * 1.1
      cam.updateMatrixWorld()
      return
    }
    if (this.out) return this.out.film(dt)
    if (!this.mesh) {
      this.settle()
      game.fadeTo = 0
      this.show()
    }
    this.mesh.position.set(this.at[0] - origin[0], this.at[1] + (this.wet ? Math.sin(game.elapsed * .7) * .025 : 0),
      this.at[2] - origin[2])
    if (this.wet) this.mesh.rotation.y = this.yaw + Math.sin(game.elapsed * .11) * .2
    fallen.angle += dt * .11
    if (!((this.count = (this.count || 0) + 1) % 6) || !this.goal) this.goal = this.want(fallen.angle)[0]
    const goal = this.goal
    for (let i = 0; i < 3; i++) this.cam[i] += (goal[i] - this.cam[i]) * Math.min(1, dt * .7)
    cam.position.set(this.cam[0] - origin[0], this.cam[1], this.cam[2] - origin[2])
    cam.lookAt(this.at[0] - origin[0], this.at[1] + .12, this.at[2] - origin[2])
    cam.rotateZ(Math.sin(game.elapsed * .23) * .035)
    cam.updateMatrixWorld()
  }

  light(lamp) { // his lamp has rolled a little way off, and still shines on him
    if (this.out) return this.out.light(lamp)
    if (!this.mesh) return
    const origin = this.game.renderer.origin
    const angle = this.yaw + 1.15
    const radius = 1.25
    const pos = [this.at[0] + Math.sin(angle) * radius, this.at[1] + .3, this.at[2] + Math.cos(angle) * radius]
    const [distance, normal] = this.game.world.ray([this.at[0], this.at[1] + .3, this.at[2]], [Math.sin(angle), 0,
      Math.cos(angle)], radius + .15)
    if (normal) {
      const dim = Math.max(.3, distance - .15)
      pos[0] = this.at[0] + Math.sin(angle) * dim
      pos[2] = this.at[2] + Math.cos(angle) * dim
    }
    lamp.pos.set(pos[0] - origin[0], pos[1], pos[2] - origin[2])
    lamp.dir.set(this.at[0] - pos[0], -.12, this.at[2] - pos[2]).normalize()
    lamp.power = 9
    const bounce = this.game.renderer.bounce
    bounce.brightness = .9
    bounce.pos.set(this.at[0] - origin[0], this.at[1] + .35, this.at[2] - origin[2])
    bounce.normal.set(0, 1, 0)
  }

  show() {
    document.exitPointerLock?.()
    const fallen = this.on
    this.game.ui.dead({
      time: hours(fallen.time),
      text: fallen.text,
      note: `${
        fallen.record ? 'Your longest life so far. ' : fallen.best ? `Your longest life: ${hours(fallen.best)}. ` : ''
      }${fallen.count === 1 ? 'Your first death.' : `Death number ${fallen.count}.`}`,
      again: () => {
        try {
          sessionStorage.setItem('erebos.again', '1')
        } catch {}
        location.reload()
      }
    })
  }
}
