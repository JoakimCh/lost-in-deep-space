// Small animals and bullets. A rat that is hit lies where it fell and can be taken; now and then there is nothing left
// to take. Spiders leave a yellow splash on whatever is behind them.
// Only bullets do that: the bar kills without a mark. A cat is never hit: it is gone before the echo is, for some hours
// (Cats.spook)
import { GUNS } from '../ship/guns.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('blood')
// how often a rat comes apart, and how often there is blood on the wall behind it
const RED = [.3, .012, .01]
const GOO = [.62, .5, .06]
const BURST = { colt: .38, beretta: .14, mac: .1, mp7: .16 }
const SPLASH = .55
const swing = () => luck.random() * 2 - 1
const alongRay = (points, v, time) => points.map((x, i) => x + v[i] * time)

const unit = v => {
  const distance = Math.hypot(...v) || 1
  return v.map(x => x / distance)
}

export class Gore {
  constructor(game) {
    this.game = game
    this.falls = []
  }

  aim(eye, dir, max, fat = 0) { // the nearest rat or cat along a line
    let best = null
    let nearest = max
    const see = (animal, kind, height, radius) => {
      const v = [animal.pos[0] - eye[0], animal.pos[1] + height - eye[1], animal.pos[2] - eye[2]]
      const distance = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]
      if (distance < .1 || distance > nearest) return
      if (Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - distance * distance)) < radius + fat) {
        nearest = distance
        best = { animal, kind, distance }
      }
    }
    for (const animal of this.game.fauna.rats.list) {
      if (animal.state !== 'in' || animal.through > .3) see(animal, 'rat', .05 * animal.size, .085 * animal.size)
    }
    for (const animal of this.game.cats.list) {
      see(animal, 'cat', .2, .16)
      see(animal, 'cat', .1, .14)
    }
    return best
  }

  stain(pos, v, max, kind, strength) {
    const impacts = this.game.impacts
    const impact = impacts.find(pos, unit(v), max)
    if (impact && impact.kind < 5) impacts.mark(impact, kind, strength * 2 * (.8 + luck.random() * .4), v)
  }

  spray(pos, dir, count, center, pow = 1) {
    for (let i = 0; i < count; i++) {
      const u = [dir[0] * 1.6 * pow + swing() * .9, .5 + luck.random() * 1.5 * pow, dir[2] * 1.6 * pow + swing() * .9]
      this.game.impacts.run([...pos], u, .3 + luck.random() * .25, center, .002 + luck.random() * .003, .9)
    }
  }

  hit({ animal, kind }, dir, gun) { // gun: the gun, or the bar
    const game = this.game
    const rats = game.fauna.rats
    if (kind === 'cat') return game.cats.spook(animal, dir)
    const bar = !!GUNS[gun].melee
    const pos = [animal.pos[0], animal.pos[1] + .05, animal.pos[2]]
    rats.list = rats.list.filter(rat => rat !== animal)
    game.audio.squeak(pos)
    game.audio.squelch(pos, bar ? .25 : .5)
    game.tally('rats')
    for (const rat of rats.list) {
      if (rat.state !== 'flee' && Math.hypot(rat.pos[0] - pos[0], rat.pos[2] - pos[2]) < 6) {
        rat.state = 'flee'
        rat.target = rat.home
      }
    }
    if (!bar && luck.chance(BURST[gun])) { // nothing left worth picking up
      this.spray(pos, dir, game.renderer.tier.low ? 9 : 20, RED, 1.4)
      game.impacts.puff(pos, [0, 1, 0], [.3, .03, .025], 2, .7)
      game.parts.burst('meat', animal.room, pos, dir, 9, .06)
      this.stain(pos, [0, -1, 0], .5, 8, .24 * animal.size)
      const distance = Math.hypot(dir[0], dir[2]) || 1
      const angle = Math.atan2(dir[0], dir[2])
      this.stain(pos, [dir[0] / distance, .35 + luck.random() * .35, dir[2] / distance], 3, 8, .26)
      for (let i = 0; i < 6; i++) {
        const bearing = angle + (i < 4 ? swing() * .9 : swing() * 3.14)
        this.stain(pos, [Math.sin(bearing), luck.random() * (i < 3 ? .9 : .35), Math.cos(bearing)], i < 4 ? 2.6 : 1.4,
          8, .06 + luck.random() * .1)
      } /* all over the walls round about */
      for (let i = 0; i < 3; i++) {
        this.stain([pos[0] + swing() * .4, pos[1], pos[2] + swing() * .4], [0, -1, 0], .5, 8, .05)
      }
      return
    }
    // off the shelf it goes, turning over on the way
    if (animal.up) {
      const perch = game.fauna.perch
      const landing = animal.jump?.to || perch.down(animal, dir)
      if (landing) {
        const rec = game.pack.lay('rat', 1, [landing[0], landing[1] + .002, landing[2]], animal.room, { y: animal.yaw,
          z: +animal.size.toFixed(2), at: game.elapsed })
        this.falls.push({ rec, jump: perch.leap(animal, [landing[0], landing[1] + .002, landing[2]], bar ? .4 : .9),
          spin: (luck.chance(.5) ? 1 : -1) * 6.283, bar })
        if (!bar) {
          this.spray(pos, dir, 6, RED)
          this.stain(pos, [0, -1, 0], .3, 8, .05)
          const distance = Math.hypot(dir[0], dir[2]) || 1
          if (luck.chance(SPLASH + .2))
            this.stain(pos, [dir[0] / distance, dir[1] * .5, dir[2] / distance], 2.2, 8, .13)
        }
        return
      }
    }
    const to = [pos[0] + dir[0] * .16, 0, pos[2] + dir[2] * .16]
    const free = !game.world.solid(to, .1, animal.pos[1] + .03, animal.pos[1] + .12, [], animal.room.room).length
    game.pack.lay('rat', 1, [free ? to[0] : animal.pos[0], animal.pos[1] + .002, free ? to[2] : animal.pos[2]],
      animal.room, { y: animal.yaw, z: +animal.size.toFixed(2), at: game.elapsed })
    if (bar) return
    this.spray(pos, dir, 5, RED)
    this.stain(pos, [0, -1, 0], .5, 8, .07 * animal.size)
    if (luck.chance(SPLASH)) {
      {
        const distance = Math.hypot(dir[0], dir[2]) || 1
        this.stain(pos, [dir[0] / distance, .28 + luck.random() * .4, dir[2] / distance], 2.2, 8, .14)
        if (luck.chance(.5)) {
          this.stain(pos, [dir[0] / distance + swing() * .5, .1 + luck.random() * .4, dir[2] / distance + swing() * .5],
            1.8, 8, .06)
        }
      }
      this.stain(alongRay(pos, [dir[0], 0, dir[2]], .25), [0, -1, 0], .5, 8, .09)
    }
  }

  update(dt) { // what is on its way to the floor
    if (!this.falls.length) return
    const game = this.game
    const origin = game.renderer.origin
    this.falls = this.falls.filter(fall => {
      const pos = game.fauna.perch.along(fall.jump, dt)
      const leap = fall.jump.time / fall.jump.lasts
      for (const [it, mesh] of game.items) {
        if (it.lay === fall.rec) {
          mesh.position.set(pos[0] - origin[0], pos[1] + Math.sin(leap * 3.14) * .04, pos[2] - origin[2])
          mesh.rotation.x = leap < 1 ? fall.spin * leap : 0
        }
      }
      if (leap < 1) return true
      game.audio.thud(pos)
      if (!fall.bar) {
        game.audio.squelch(pos, .3)
        this.stain([pos[0], pos[1] + .06, pos[2]], [0, -1, 0], .3, 8, .08)
      }
      return false
    })
  }

  // what was in it goes the way the bullet went
  spider(pos, dir, size) {
    this.spray(pos, dir, size > .2 ? 9 : 4, GOO)
    this.stain(alongRay(pos, dir, .04), dir, 1.8, 9, size)
  }
}
