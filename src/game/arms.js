// Old guns, loud and scarce to feed, and a crowbar that is neither. Their shapes and numbers are in ship/guns.js. All
// of them are heard by everything around.
import { Vec3, Quat, Euler, Mat4 } from '../lib/maths.js'
import { Mesh, Group } from '../lib/things.js'
import { Geo, MATERIAL } from '../ship/geo.js'
import { GUNS, LOOK, WRIST, ELBOW, MAG, PORT, SIGHT, LEFT, gunGeo, magGeo, held, left } from '../ship/guns.js'
import { toGeometry } from '../render/shape.js'
import { Brass } from './brass.js'
import { touch } from './crawl.js'
import { loading, check } from './reload.js'
import { Dice, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('arms')
// places along the crowbar, seen from the grip: the bend, the claw, the bar, the hand, the foot
const BAR = [[0, .475, -.05], [0, .43, -.125], [0, .3, 0], [0, .08, -.01], [0, -.19, -.01]]

// Three blows. back: drawn back, hit: landed, each as three metres and three turns; time: when it starts down, when it
// lands, when it is back; hard: how much it does
const BLOWS = [
  // down across, from the right
  { back: [0, .0135, .027, .34, 0, 0], hit: [-.055, .05, -.1, -.9, .3, .38], time: [.08, .15, .48], hard: 1, hard2: 1 },
  // back again, from the left
  { back: [-.26, .03, .02, .2, .25, 1.15], hit: [.05, .05, -.13, -1.05, -.3, -.7], time: [.13, .21, .56], hard: 1.05,
    hard2: 1.15 },
  // over the head, with his weight behind it
  { back: [-.13, .3, .1, 1.05, 0, .12], hit: [-.17, -.02, -.17, -1.3, .2, .2], time: [.19, .28, .72], hard: 1.45,
    hard2: .8 }
]

const RANK = ['mp7', 'mac', 'beretta', 'colt'] // best first

// a hand whose thumb side points along y and whose arm goes off along z
const basis = (y, z) => {
  const axisY = new Vec3(...y).normalize()
  const axisZ = new Vec3(...z)
  const across = new Vec3().crossVectors(axisY, axisZ).normalize()
  axisZ.crossVectors(across, axisY)
  return new Quat().setFromRotationMatrix(new Mat4().makeBasis(across, axisY, axisZ))
}

export { GUNS, gunGeo }

const geoOf = draw => {
  const geo = new Geo(new Dice(6))
  geo.solid = false
  geo.dirt = 22
  draw(geo)
  return toGeometry(geo.finish())
}

export class Arms {
  constructor(renderer, ship, player, audio, game) {
    // ads: how far the sights are up, 0 to 1
    Object.assign(this, { renderer, ship, player, audio, game })
    this.view = new Group()
    this.view.rotation.order = 'YXZ'
    renderer.scene.add(this.view)
    this.meshes = {}
    this.slides = {}
    this.magazines = {}
    this.clips = {}
    this.leftHands = {}
    this.brass = new Brass(game)
    this.ads = 0
    const puff = center => {
      const geo = new Geo(new Dice(4))
      geo.solid = false
      geo.set(center ? MATERIAL.FLESH : MATERIAL.LAMP, center ? [1, .35, .25] : [1, .6, .25], { variant: 1, rust: 0,
        grow: 0 })
      for (let i = 0; i < 9; i++) {
        geo.blob(...[0, 0, 0].map(() => geo.dice.between(-1, 1)), .16, .16, .16, 5, .2)
      }
      return toGeometry(geo.finish())
    }
    const puffs = [puff(0), puff(1)]
    this.puffs = Array.from({ length: 8 }, (_, i) => {
      const mesh = new Mesh(puffs[i & 1], renderer.surface)
      mesh.visible = false
      mesh.time = 0
      renderer.scene.add(mesh)
      return mesh
    })
    this.nextPuff = 0
    this.cool = 0
    this.kick = 0
    this.flash = 0
    this.reloading = 0
    this.up = 0
    this.held = false
    this.sway = [0, 0]
    renderer.preShadow = () => {
      this.vis = this.view.visible
      this.view.visible = false
    }
    renderer.postShadow = () => {
      this.view.visible = this.vis
    }
  }

  shape(kind) { // made the first time it is held: which finish it has came with the one he found
    if (!GUNS[kind].melee) after(() => this.audio.arm(kind), 40)
    const inGun = (this.game.save.finish ||= {})[kind] || 0
    const mesh = factor => {
      const mesh = new Mesh(geoOf(game => {
        game.low = this.renderer.tier.low
        factor(game)
      }), this.renderer.surface)
      mesh.rest = [3, 1, 5]
      mesh.frustumCulled = false
      mesh.visible = false
      this.view.add(mesh)
      return mesh
    }
    this.meshes[kind] = mesh(geo => {
      gunGeo(kind, geo, inGun, 'body')
      held(kind, geo, GUNS[kind].melee && 'hand')
    })
    if (GUNS[kind].melee) this.fore = mesh(geo => held(kind, geo, 'arm'))
    if (!GUNS[kind].melee) {
      this.clips[kind] = [mesh(geo => magGeo(kind, geo, inGun)), kind === 'mp7' && mesh(geo =>
        magGeo(kind, geo, inGun, 1)
      )]
      this.fit(kind, this.drum(kind))
    }
    if (LEFT[kind]) this.leftHands[kind] = mesh(geo => left(kind, geo))
    if (GUNS[kind].slide || GUNS[kind].pull) this.slides[kind] = mesh(geo => gunGeo(kind, geo, inGun, 'slide'))
  }

  get inHand() {
    return this.game.save.gun
  }
  owned() {
    return Object.keys(GUNS).filter(value => this.game.save.rounds[value] !== undefined)
  }
  // Every gun has magazines of its own: what is in his pockets for it is save.inventory.r_<gun>
  spare(kind) {
    return this.loose(kind) + this.drums(kind) * 50
  }
  loose(kind) {
    return this.game.save.inventory['r_' + kind] || 0
  }
  // drums in his pockets, wound and full. Each is used once: it cannot be filled by hand
  drums(kind) {
    return kind === 'mp7' ? this.game.save.inventory.drum || 0 : 0
  }
  drum(kind) {
    return kind === 'mp7' && !!this.game.save.drumin
  } // one is in the gun

  // which of the two is seen in the gun or in his hand
  fit(kind, big) {
    const clip = this.clips[kind]
    if (!clip) return
    const part = clip[big && clip[1] ? 1 : 0]
    if (this.magazines[kind] && this.magazines[kind] !== part) this.magazines[kind].visible = false
    this.magazines[kind] = part
    if (kind === 'mp7') this.big = !!big
  }

  cap(kind) {
    return this.drum(kind) ? 50 : GUNS[kind].magSize
  }
  left(kind) {
    return GUNS[kind].melee ? 1 : this.game.save.rounds[kind] + this.spare(kind)
  }

  // Which gun a magazine lying about belongs to, some seldom. It does not ask what he carries: a loading machine
  // presses it over (loader.js)
  kind(seed) {
    return ['beretta', 'colt', 'beretta', 'mac', 'beretta', 'colt', 'mp7', 'beretta', 'colt',
      'mac'][(seed / 7 | 0) % 10]
  }

  // how full it is
  some(gun, seed) {
    const magSize = GUNS[gun].magSize
    return Math.ceil(magSize * (.45 + (seed % 12) / 20))
  }

  // Which one he would reach for: the best that has something to shoot, loaded or in his pocket, and the bar when
  // nothing has. inGun: how many rounds it takes to be worth it
  best(inGun = 10) {
    const save = this.game.save
    const rank = RANK.filter(kind => save.rounds[kind] !== undefined && this.left(kind) > 0)
    return rank.find(kind => this.left(kind) >= inGun) || rank.sort((a, b) => this.left(b) - this.left(a))[0] ||
      (save.rounds.crowbar !== undefined ? 'crowbar' : undefined)
  }

  // away with this one, out with that one: `next` is on its way while the old one goes down
  put(gun) {
    if (gun === this.inHand) {
      this.next = undefined
      return
    }
    this.next = gun
    this.act = null
    this.reloading = 0
    this.wait = 0
    this.aiming = false
    this.audio.noise(null, .1, .16, 700, .8, 'bandpass', .15, .04, 420)
    if (!this.inHand) this.swap()
  }

  swap() {
    this.game.save.gun = this.next
    this.next = undefined
    this.up = 0
    this.fresh = 1
    this.clicks = this.enough = 0
    this.was = this.held
    this.swing = undefined
    if (this.inHand) this.audio.clunk(this.player.pos)
    this.hud()
  }

  // It has gone dead in his hand: load it, or take the next one that has something in it, and in the end the bar
  empty() {
    const save = this.game.save
    if (!this.inHand || GUNS[this.inHand].melee || save.rounds[this.inHand] > 0) return
    if (this.spare(this.inHand) > 0) return this.reload()
    const kind = this.best(1)
    if (kind) this.put(kind)
  }

  // The next of those that are of any use, the best one first. He knows which ones are empty and leaves them where they
  // are
  cycle() {
    const innerOwned = this.owned()
    const best = this.best()
    if (!innerOwned.length) {
      return this.game.ui.say(
        'Your hands are empty. Security posts kept an armoury, and any workshop may have left a crowbar.'
      )
    }
    const now = this.next === undefined ? this.inHand : this.next
    const owned = [best,
      ...[...RANK, 'crowbar'].filter(kind =>
        kind !== best && this.game.save.rounds[kind] !== undefined && this.left(kind) > 0
      ), null]
      .filter(value => value !== undefined)
    if (!best && !now) return this.game.ui.say('Every gun you carry is empty.')
    this.put(owned[(owned.indexOf(now || null) + 1) % owned.length])
  }

  gain(gun, seed = 0) {
    const save = this.game.save
    if (save.rounds[gun] === undefined) {
      ;(save.finish ||= {})[gun] = seed % LOOK[gun].length
      for (const mesh of this.clips[gun] || []) {
        if (mesh) {
          this.view.remove(mesh)
          mesh.geometry.dispose()
        }
      }
      delete this.clips[gun]
      delete this.magazines[gun]
      for (const part of [this.meshes, this.slides, this.leftHands]) {
        if (part[gun]) {
          this.view.remove(part[gun])
          part[gun].geometry.dispose()
          delete part[gun]
        }
      }
    }
    if (GUNS[gun].melee) {
      const had = save.rounds[gun] !== undefined
      if (!had) {
        save.rounds[gun] = 1
        save.gun = gun
        this.up = 0
        this.hud()
      }
      return !had
    }
    if (save.rounds[gun] !== undefined) {
      this.game.give('r_' + gun, this.some(gun, seed))
      return false
    }
    save.rounds[gun] = GUNS[gun].magSize
    ;(save.cocked ||= {})[gun] = 0
    this.fresh = 1
    this.act = null
    this.reloading = 0
    save.gun = gun
    this.up = 0
    this.hud()
    return true
  }

  lose(kind) { // out of his hands: it lies somewhere now (pack.js)
    const save = this.game.save
    delete save.rounds[kind]
    if (save.cocked) delete save.cocked[kind]
    if (kind === 'mp7') save.drumin = 0
    if (this.next === kind) this.next = undefined
    if (save.gun === kind) {
      save.gun = null
      this.act = null
      this.reloading = this.wait = 0
      this.aiming = false
      this.swing = undefined
    }
    this.hud()
  }

  reload() {
    const save = this.game.save
    const inHand = this.inHand
    const gun = GUNS[inHand]
    if (!gun || gun.melee || this.reloading > 0 || this.next !== undefined ||
      save.rounds[inHand] >= this.cap(inHand) && !(this.drums(inHand) && !this.drum(inHand)))
    {
      return
    }
    if (this.drum(inHand) && save.rounds[inHand] > 0) {
      return this.game.ui.say('There is still something in the drum. When it is out, it is out.', 3)
    }
    if (!this.spare(inHand)) {
      this.audio.hammer()
      return this.game.ui.say('Nothing left for this one.', 2)
    }
    // cold, hurt or drunk hands do it badly; steady ones now and then, but never twice running
    const bad = (save.drunk > 40 ? .35 : 0) + (save.warmth < 30 ? .25 : 0) + (save.health < 35 ? .2 : 0)
    const out = !save.cocked?.[inHand]
    const mishaps = ['twice', 'scrape', 'drop', ...(out ? ['slip'] : [])]
    const how = luck.chance(this.botch ? bad : bad + .2) ? luck.pick(mishaps) : 'clean'
    this.botch = how !== 'clean'
    this.how = how
    const big = this.drums(inHand) > 0
    this.act = loading(inHand, gun.reload + (out ? .3 : 0) + (big ? .25 : 0), out,
      big && how === 'drop' ? 'twice' : how, luck.chance(.4), out && save.rounds[inHand] < 1)
    this.act.big = big
    this.act.on = 0
    this.reloading = this.act.time
    this.clicks = 0
  }

  // one press raises the sights, the next lowers them
  aim() {
    const gun = GUNS[this.inHand]
    if (this.game.paused || this.game.sit || !gun || gun.melee) return this.aiming = false
    this.aiming = !this.aiming
    this.audio.noise(null, .05, .12, 900, .8, 'bandpass', .1, .03)
  }

  world(v) {
    return new Vec3(...v).applyQuaternion(this.view.quaternion).add(this.view.position)
  }

  thrown(v, spread = 0) {
    const dir = new Vec3(...v.map(a => a + (luck.random() - .5) * spread)).applyQuaternion(this.view.quaternion)
    return [dir.x + this.player.velocity[0], dir.y, dir.z + this.player.velocity[2]]
  }

  abs(place) {
    const origin = this.renderer.origin
    return [place.x + origin[0], place.y, place.z + origin[2]]
  }

  drop() { // the empty magazine falls out of the gun and stays on the floor
    const inHand = this.inHand
    const magazine = this.magazines[inHand]
    if (!magazine) return
    if (!magazine.free) {
      const center = magazine.geometry.centred()
      magazine.free = center.geometry
      magazine.middle = center.middle
    }
    const mesh = new Mesh(magazine.free, this.renderer.surface)
    mesh.rest = [3, 1, 5]
    const alongRay = this.world([magazine.middle.x + magazine.position.x, magazine.middle.y + magazine.position.y,
      magazine.middle.z + magazine.position.z])
    this.brass.magazine(this.abs(alongRay), this.thrown(MAG[inHand].down.map(v => v * .6), .3), mesh,
      this.view.quaternion)
  }

  // the weapon button held down: sights up until it is let go. With empty hands he takes the best he has first. false:
  // nothing to aim with
  raise(up) {
    this.want = up
    if (!up) {
      this.aiming = false
      return
    }
    if (!this.inHand && this.next === undefined) {
      const kind = this.best()
      if (!kind) return this.cycle()
      this.put(kind)
      return
    }
    const gun = GUNS[this.next ?? this.inHand]
    if (gun && !gun.melee && this.next === undefined && !this.aiming) this.aim()
    return !!gun && !gun.melee
  }

  // The left hand in the gun's own frame. Each place is a point and which way hand and arm point
  place(spot, kind, magPlace) {
    const pose = LEFT[kind]
    const point = new Vec3()
    const low = kind === 'mp7' && this.big ? .088 : 0
    const grip = () => basis([0, 1, 0], [0, 0, 1])
    const gun = GUNS[kind]
    if (spot === 'fore') return [point.set(...pose.fore), grip()]
    if (spot === 'off') return [point.set(-.17, -.36, .06), basis([.25, 1, 0], [-.2, 0, 1])]
    if (spot === 'gone') return [point.set(-.06, -.24, .03), basis([.5, 1, 0], [-.3, 0, 1])]
    if (spot === 'over' || spot === 'back' || spot === 'off2') {
      const back = spot === 'over' ? 0 : (gun.slide || gun.pull) * (spot === 'back' ? 1 : 1.6)
      return [
        point.set(pose.bolt[0] - (spot === 'off2' ? .012 : 0), pose.bolt[1] + (spot === 'off2' ? .02 : 0),
          pose.bolt[2] + back),
        basis([.3, .1, .75], [-.72, -.35, .45])
      ]
    }
    if (spot === 'under' || spot === 'slap') {
      return [point.set(pose.foot[0], pose.foot[1] - low - (spot === 'slap' ? .008 : .05), pose.foot[2] + .004),
        basis([.15, 1, -.1], [-.25, 0, 1])]
    }
    const down = MAG[kind].down
    const tilt = magPlace || [.1, 0, 0, 0]
    const lift = Math.min(.062, tilt[0] + pose.well - pose.foot[1] - .008)
    return [
      point.set(pose.foot[0] + down[0] * tilt[0] + tilt[1], pose.foot[1] - low + down[1] * tilt[0] + tilt[2] + lift,
        pose.foot[2] + down[2] * tilt[0] + tilt[3]),
      basis([.08, 1, -.1], [-.25, 0, 1])
    ]
  }

  play(dt, gun, kind) { // one picture of loading or cocking
    const act = this.act
    const save = this.game.save
    act.on += dt
    if (act.free) {
      this.reloading = 0
    } else {
      this.reloading = Math.max(0, act.time - act.on)
    }
    while (act.events.length && act.events[0][0] <= act.on) {
      const event = act.events.shift()[1]
      if (event === 'fall' || event === 'lose') {
        const last = this.last || [0, 0, 0, 0]
        this.stow(kind, last)
        this.drop()
        if (event === 'fall') {
          if (this.drum(kind)) save.drumin = 0
          this.fit(kind, act.big)
        }
      }
      if (event === 'in') {
        if (act.big) {
          save.inventory.drum--
          save.inventory['r_' + kind] = this.loose(kind) + save.rounds[kind]
          save.rounds[kind] = 50
          save.drumin = 1
        } else {
          const inGun = Math.min(this.cap(kind) - save.rounds[kind], this.loose(kind))
          save.rounds[kind] += inGun
          save.inventory['r_' + kind] -= inGun
        }
        this.hud()
      }
      if (event === 'forward') (save.cocked ||= {})[kind] = 1
      this.audio.gun(event === 'lose' ? 'slip' : event, kind)
    }
    const middle = act.get('magazine', act.on)
    const last = middle && middle[0] &&
      (middle[1] ? middle[0].map((v, i) => v + (middle[1][i] - v) * middle[2]) : middle[0])
    this.magazines[kind].visible = !!last
    if (last) {
      this.last = last
      this.stow(kind, last)
    }
    const [a, second, x] = act.get('hand', act.on)
    const handFrom = this.place(a, kind, last)
    const handTo = this.place(second, kind, last)
    this.leftHands[kind].position.copy(handFrom[0].lerp(handTo[0], x))
    this.leftHands[kind].quaternion.copy(handFrom[1].slerp(handTo[1], x))
    const point = act.get('gun', act.on)
    const slide = act.get('slide', act.on)
    this.pose = point[0].map((v, i) => v + (point[1][i] - v) * point[2])
    this.back = slide[0] + (slide[1] - slide[0]) * slide[2]
    if (act.on >= act.time) {
      this.act = null
      this.reloading = 0
    }
  }

  stow(kind, slide) {
    const down = MAG[kind].down
    this.magazines[kind].position.set(down[0] * slide[0] + slide[1], down[1] * slide[0] + slide[2],
      down[2] * slide[0] + slide[3])
  }

  hud() {
    const save = this.game.save
    this.game.ui.ammo(
      GUNS[this.inHand]?.melee ? [] : this.inHand ? [save.rounds[this.inHand], this.spare(this.inHand)] : null,
      this.owned().length > 0
    )
  }

  puff(pos, flesh) {
    let puff = this.puffs[(this.nextPuff = (this.nextPuff + 2) % 8) + (flesh ? 1 : 0)]
    puff.at = pos
    puff.time = flesh ? .28 : .12
    puff.lasts = puff.time
    puff.visible = true
    puff.rotation.set(luck.random() * 6, luck.random() * 6, 0)
  }

  // How unsteady he is, 0 and up, everything added together: drink, withdrawal, no sleep, illness, wounds, cold, and
  // his own feet
  get shaky() {
    const save = this.game.save
    const player = this.player
    const ramp = (v, a, full) => Math.max(0, Math.min(1, (v - a) / (full - a)))
    const ill = save.ill
    return 1.5 * ramp(save.drunk || 0, 15, 100) + 1.2 * (this.game.booze.shake || 0) + .8 * ramp(save.rest, 40, 0) +
      (ill ? .8 * ramp(ill.sickness, 5, 80) : 0) + .5 * ramp(save.health, 40, 5) + .5 * ramp(save.warmth, 30, 0) +
      .5 * ramp(player.moving || 0, .3, 3.7) + (player.onGround ? 0 : .8)
  }

  // How far from the middle a shot can go, in radians: the gun's own part, wider the faster he fires, and that of his
  // hands. Crouching and aiming take both down, together to a seventh
  spread(kind) {
    return (GUNS[kind].spread * (1 + this.kick * 6) + .022 * this.shaky) * (this.player.crouch ? .6 : 1) *
      (1 - .75 * this.ads)
  }

  shoot() {
    const save = this.game.save
    const inHand = this.inHand
    const gun = GUNS[inHand]
    if (!gun || this.cool > 0 || this.reloading > 0 || this.game.paused || this.up < .7 || this.next !== undefined) {
      return
    }
    if (gun.melee) {
      this.blow = this.since < 1.3 ? (this.blow + 1) % 3 : luck.random() * 2 | 0
      const blow = BLOWS[this.blow]
      this.since = 0
      this.cool = Math.max(gun.gap, blow.time[2] - .02)
      this.swing = 0
      this.struck = false
      return this.audio.whoosh(blow.hard2)
    }
    if (save.rounds[inHand] < 1 && this.spare(inHand)) {
      if (!(this.wait > 0)) this.wait = .05
      return
    }
    if (save.rounds[inHand] < 1) {
      this.cool = .24 + luck.random() * .1
      this.kick = Math.max(this.kick, .12)
      this.audio.hammer()
      this.clicks = (this.clicks || 0) + 1
      if (this.clicks >= (this.enough ||= 2 + luck.random() * 2 | 0)) {
        this.wait = .3
        this.cool = .8
        this.enough = 0
      } else {
        this.wait = 1.2
      }
      return
    } /* nothing left for this one at all: a dead click or two before he believes it */
    if (this.act) {
      this.act = null
      this.back = 0
    }
    const pos = this.player.pos
    const from = [pos[0], pos[1] + this.player.height, pos[2]]
    const pace = this.spread(inHand)
    const ahead = this.player.dir()
    const scatter = () => (luck.random() + luck.random() - 1) * pace
    const dir = [ahead[0] + scatter(), ahead[1] + scatter(), ahead[2] + scatter()]
    const distance = Math.hypot(...dir)
    for (let i = 0; i < 3; i++) dir[i] /= distance
    if (this.glass(from, ahead)) return
    const back = this.game.panes.shot(from, dir)
    const [wall, normal] = this.ship.ray(from, dir, 40)
    back()
    save.rounds[inHand]--
    this.cool = (gun.auto ? Math.max(this.cool, -this.dt) : 0) + gun.gap /* the rest of the wait carries over */
    this.game.shards.shot(from, dir, wall + .7)
    const brood = this.game.brood
    const weavers = this.game.weavers
    const help = this.game.ui.touch ? .035 : .004
    const foe = this.creature(from, dir, wall, help)
    const bug = this.game.insects.aim(from, dir, foe ? foe.distance - .5 : wall + .06, help * .6)
    const wild = this.game.gore.aim(from, dir, bug ? bug.distance : foe ? foe.distance : wall + .06, help)
    if (wild) {
      this.beyond(this.lands(from, dir, wall, normal), dir, inHand)
      this.game.gore.hit(wild, dir, inHand)
    } else if (bug) {
      this.beyond(this.lands(from, dir, wall, normal), dir, inHand)
      this.squash(bug, dir, true)
    } else if (foe) {
      this.wound(foe, from, dir, inHand)
    } else if (this.toys(from, dir, wall, inHand)) {
    } else if (this.game.railarms.struck(from, dir, wall)) {
      this.audio.clang(pos, 1.6, .5)
    } else if (wall < 40) {
      const game = this.game
      const pos = from.map((v, i) => v + dir[i] * (wall - .05))
      game.parts.hit(from, dir, wall + .15, .02) || this.beyond(this.lands(from, dir, wall, normal), dir, inHand)
    }
    this.audio.shot(inHand, this.late)
    this.game.insects.scare(pos, 7)
    this.game.uproar = Math.max(this.game.uproar || 0, 1)
    brood.hear(pos, gun.noise)
    weavers.hear(pos, gun.noise)
    for (const rat of this.game.fauna.rats.list) {
      if (rat.state !== 'flee') {
        rat.state = 'flee'
        rat.target = rat.home
      }
    }
    this.kick = Math.min(1.6, this.kick + (gun.auto ? .45 : 1))
    this.player.pitch = Math.min(1.5, this.player.pitch + gun.kick * (1 - .35 * this.ads) * (.6 + luck.random() * .6))
    this.player.yaw += (luck.random() - .5) * gun.kick * .6
    this.flash = .045
    this.glow = 4.5 + luck.random() * 6.5 /* no two alike, so rapid fire flickers */
    if (gun.muzzle) {
      this.game.impacts.muzzle(this.abs(this.world([0, gun.muzzle[0], gun.muzzle[1]])), this.player.dir(),
        inHand === 'colt' ? 1.25 : inHand === 'mp7' ? .8 : 1)
    }
    this.brass.shell(this.abs(this.world(PORT[inHand])), this.thrown([1.9, 1.5, .5], .9),
      inHand === 'colt' ? 1.2 : inHand === 'mp7' ? .92 : 1)
    this.hud()
    if (save.rounds[inHand] < 1) {
      if (this.spare(inHand)) {
        this.wait = .18 /* he has counted, and changes it with one still up the spout: no click, and nothing to cock */
      } else {
        ;(save.cocked ||= {})[inHand] = 0
        this.clicks = this.enough = 0
        this.cool = Math.max(this.cool, .16)
      }
    }
  }

  // what moves by itself or rolls: robots, balls, billiards. true: it stopped the bullet
  toys(eye, dir, wall, kind) {
    const game = this.game
    const robot = game.robots.struck(eye, dir, wall)
    if (robot) {
      game.robots.hit(robot.bot, dir, eye.map((v, i) => v + dir[i] * robot.distance),
        kind === 'mac' || kind === 'mp7' ? 1 : 1.25)
      return true
    }
    return !!game.balls.struck(eye, dir, wall) || !!game.parlour.shot(eye, dir, wall)
  }

  // no creature in the way: the wall, or what stands in front of it
  lands(eye, dir, wall, normal, gun = this.inHand) {
    const game = this.game
    const impact = game.impacts.find(eye, dir, Math.min(40, wall + 1.6))
    const v = impact && impact.geometry.attributes.mat.array[impact.corner * 4 + 3]
    if (!impact) {
      const room = game.world.rooms.get(game.world.current?.id)
      if (normal && room?.room.port) {
        game.shards.hull(eye.map((v, i) => v + dir[i] * wall), typeof normal[0] === 'number' ? normal : [0, 0, 1], room)
      }
      return null
    }
    if (impact.kind === 6 || impact.layer === MATERIAL.WATER && v >= 132 ||
      impact.layer === MATERIAL.CERAMIC && v === 6)
    {
      game.shards.other(impact, dir)
      return null
    }
    impact.tank = game.react.bottled(impact, dir, gun)
    game.impacts.arrive(eye, dir, impact)
    game.react.hit(impact, dir)
    game.parts.wires(impact, dir)
    game.wicks.snuff(impact.pos, .3)
    return impact
  }

  // On through whatever it came out of (game/react.js): a door, a crate, a cupboard, and whoever stands behind it
  beyond(at, dir, kind, power, depth = 0) {
    const game = this.game
    const beyond = game.react.through(at, dir, kind, power)
    if (!beyond || depth > 4) return
    const back = game.panes.shot(beyond.eye, beyond.toward)
    const [wall, normal] = this.ship.ray(beyond.eye, beyond.toward, 30)
    back()
    const creature = this.creature(beyond.eye, beyond.toward, wall, .01)
    if (creature) {
      this.wound(creature, beyond.eye, beyond.toward, kind, beyond.strength)
      return
    }
    if (wall >= 30) return
    const met = game.parts.hit(beyond.eye, beyond.toward, wall + .15, .02)
    if (met && !met.soft) return /* the bulb of a plant stops nothing */
    this.beyond(this.lands(beyond.eye, beyond.toward, wall, normal), beyond.toward, kind, beyond.power, depth + 1)
  }

  creature(eye, dir, wall, help) {
    const game = this.game
    const bug = game.brood.aim(eye, dir, wall + .1, help)
    const hit = game.weavers.aim(eye, dir, bug ? bug.distance - 1.1 : wall, help) || bug
    return game.walkers.aim(eye, dir, hit ? hit.distance : wall, help) || hit
  }

  wound(foe, eye, dir, kind, factor = 1) {
    const game = this.game
    const pos = eye.map((v, i) => v + dir[i] * (foe.distance - .15))
    this.puff(pos, 1)
    this.audio.thud(pos)
    if (foe.kind === 'weaver') game.gore.spider(pos, dir, .3)
    foe.kind === 'egg'
      ? game.brood.pop(foe.animal)
      : (foe.kind === 'walker' ? game.walkers : foe.kind === 'weaver' ? game.weavers : game.brood).hurt(foe.animal,
        GUNS[kind].damage * factor * (foe.distance > 18 ? .6 : 1) * (foe.head ? 1.9 : 1), this.player.pos, foe.head)
  }

  // The muzzle is right at a pane: he knocks it out with the gun first, and the next shot goes through the hole. true:
  // he is at it
  glass(from, toward) {
    const game = this.game
    if (this.jab) {
      if (!this.was && this.jab.time > 0) this.jab.again = 1
      return true
    }
    const [wall] = this.ship.ray(from, toward, 1.1)
    const pane = wall < .95 && game.panes.meets(from, toward, 1, wall)
    const lid = !pane && game.shards.aim(from, toward, .95)
    if (!(pane && game.panes.of(pane.door, pane.half)[0] < 2) && !lid) return false
    this.jab = { time: 0, pane, lid, toward }
    this.act = null
    this.audio.whoosh(1.2)
    return true
  }

  butt(dt) { // back, the muzzle through it, and out again
    const jab = this.jab
    const game = this.game
    const BEAT = .13
    const REACH = .42
    jab.time += dt
    if (jab.time > BEAT && !jab.done) {
      jab.done = 1
      if (jab.pane) {
        game.panes.shatter(jab.pane.door, jab.pane.half, jab.toward)
      } else {
        game.shards.lid(jab.lid, jab.toward, true)
      }
      this.kick = .7
      game.brood.hear(this.player.pos, 20)
      game.weavers.hear(this.player.pos, 20)
    }
    const flash = jab.time < .05
      ? -jab.time / .05 * .3
      : jab.time < BEAT
      ? -.3 + 1.3 * (jab.time - .05) / (BEAT - .05)
      : Math.max(0, 1 - (jab.time - BEAT) / (REACH - BEAT)) ** 1.5
    if (jab.time > REACH) {
      this.jab = null
      this.cool = 0
      if (this.held || jab.again) {
        this
          .shoot() /* one click only knocks the pane out (owner). He shoots right after it if the trigger is still held, or was pulled again meanwhile */
      }
      return [0, 0, 0, 0, 0, 0]
    }
    return [-.07 * flash, .02 * flash, -.24 * flash, -.14 * flash, .1 * flash, -.18 * flash]
  }

  squash(bug, dir, shot) {
    const save = this.game.save
    const insects = this.game.insects
    if (shot && (bug.herd === insects.spiders || bug.herd === insects.hang)) {
      this.game.gore.spider([...bug.animal.pos], dir,
        .16 + .07 * bug.animal.size * (bug.herd === insects.hang ? .4 : 1))
    }
    insects.kill(bug, dir)
    if ((bug.herd === this.game.insects.spiders || bug.herd === this.game.insects.hang) && !save.felt.spider) {
      save.felt.spider = 1
      this.game.ui.say('It drops, and folds up. It had not done you any harm.', 6)
    }
  }

  // The bar arrives. What it meets decides the sound, and whether it survives
  strike() {
    const crowbar = GUNS.crowbar
    const game = this.game
    const pos = this.player.pos
    const from = [pos[0], pos[1] + this.player.height, pos[2]]
    const dir = this.player.dir()
    const audio = this.audio
    const [wall] = this.ship.ray(from, dir, crowbar.melee)
    const alongRay = distance => from.map((v, i) => v + dir[i] * distance)
    const innerBug = game.brood.aim(from, dir, wall + .15, .16)
    const nearest = game.weavers.aim(from, dir, innerBug ? innerBug.distance - 1.1 : wall - .3, .14) || innerBug
    const foe = game.walkers.aim(from, dir, Math.min(crowbar.melee + .15, nearest ? nearest.distance : wall), .1) ||
      nearest
    const wild = !foe && game.gore.aim(from, dir, Math.min(crowbar.melee, wall + .1), .1)
    if (wild) {
      this.kick = 1
      audio.thud(alongRay(wild.distance))
      return game.gore.hit(wild, dir, 'crowbar')
    }
    const bug = game.insects.aim(from, dir, foe ? foe.distance - .5 : wall + .08, .075)
    if (bug) {
      this.kick = 1
      audio.thud(alongRay(bug.distance))
      return this.squash(bug, dir)
    }
    if (foe) {
      this.puff(alongRay(foe.distance - .15), 1)
      audio.thud(alongRay(foe.distance))
      game.shake = Math.max(game.shake, .15)
      this.kick = 1
      return foe.kind === 'egg'
        ? game.brood.pop(foe.animal)
        : (foe.kind === 'walker' ? game.walkers : foe.kind === 'weaver' ? game.weavers : game.brood).hurt(foe.animal,
          crowbar.damage * BLOWS[this.blow || 0].hard, pos)
    }
    {
      const robot = game.robots.struck(from, dir, Math.min(1.9, wall + .2), .06)
      if (robot) {
        this.kick = 1
        game.shake = Math.max(game.shake, .1)
        return game.robots.hit(robot.bot, dir, alongRay(robot.distance), .7)
      }
    }
    if (game.railarms.struck(from, dir, 1.9)) {
      this.kick = 1
      audio.clang(alongRay(1), 1.6, .5)
      return game.ui.say('It snatches itself up under the ceiling and goes to the far end of its rail.', 5)
    }
    if (game.balls.struck(from, dir, Math.min(crowbar.melee, wall + .2), true)) {
      this.kick = 1
      return
    }
    const slide = game.shards.aim(from, dir, crowbar.melee)
    const hit = game.panes.strike(from, dir, crowbar.melee, wall) ||
      slide && game.shards.lid(Object.assign(slide, { bar: 1 }), dir) ||
      game.parts.hit(from, dir, Math.min(crowbar.melee, wall + .15), .07) || game.parts.touch(from, dir, crowbar.melee)
    if (!hit) return
    this.kick = 1
    game.shake = Math.max(game.shake, .08)
    game.brood.hear(pos, hit.loud)
    game.weavers.hear(pos, hit.loud)
    game.insects.scare(alongRay(1), 2.5)
    for (const rat of game.fauna.rats.list) {
      if (rat.state !== 'flee') {
        rat.state = 'flee'
        rat.target = rat.home
      }
    }
  }

  // The blow comes out of the wrist: the hand cocks back, snaps over and follows through, while the elbow stays about
  // where it was and the forearm only follows
  // how far the deepest of these places (seen from the eye) is inside what stands there: colliders for doors and such,
  // and what is really drawn
  sunk(pts, camera) {
    const renderer = this.renderer
    const ship = this.ship
    const from = [camera.position.x + renderer.origin[0], camera.position.y, camera.position.z + renderer.origin[2]]
    const room = ship.rooms.get(ship.current?.id)
    const local = room?.mesh && [from[0] - room.origin[0], from[1] - room.origin[1], from[2] - room.origin[2]]
    let deep = 0
    for (const pos of pts) {
      const reach = pos.length()
      const v = pos.clone().applyQuaternion(camera.quaternion).divideScalar(reach)
      const dir = [v.x, v.y, v.z]
      const far = reach + .025
      let [max, normal] = ship.ray(from, dir, far)
      if (!normal) max = far
      const foe = local && touch(room, local, dir, max)
      if (foe) max = Math.min(max, foe[0])
      deep = Math.max(deep, far - max)
    }
    return deep
  }

  wield(dt, camera) {
    const swing = this.swing
    const ease = x => x * x * (3 - 2 * x)
    const blow = BLOWS[this.blow || 0]
    const [start, middle, end] = blow.time
    const back = swing === undefined
      ? 0
      : swing < start
      ? ease(swing / start)
      : swing < middle
      ? 1 - (swing - start) / (middle - start)
      : 0
    const hit = swing === undefined || swing < start
      ? 0
      : swing < middle
      ? ((swing - start) / (middle - start)) ** 1.4
      : 1 - ease(Math.min(1, (swing - middle) / (end - middle)))
    const way = i => blow.back[i] * back + blow.hit[i] * hit
    const tall = camera.aspect < 1
    const low = 1 - this.up
    const bob = this.player.bob
    const moving = Math.min(1, this.player.moving / 3)
    const vec = (...a) => new Vec3(...a)
    const quat = (x, y, z) => new Quat().setFromEuler(new Euler(x, y, z))
    const innerBase = vec(tall ? .12 : .22, -.27, -.5)
    const baseTurn = quat(-.22, .25, .1)
    const base = vec(Math.cos(bob) * .008 * moving, -low * .4 + Math.abs(Math.sin(bob)) * .008 * moving, 0)
    const crowbar = this.meshes.crowbar
    this.view.position.copy(camera.position).add(base.applyQuaternion(camera.quaternion))
    this.view.quaternion.copy(camera.quaternion)
    // Close to something he takes it in: nearer, lower and upright. What is still too far out after that, a blow too,
    // stops against it
    const put = (pos, dir, owned = BAR) => owned.map(a => vec(...a).applyQuaternion(dir).add(pos))
    const want = Math.min(1, this.sunk(put(innerBase, baseTurn), camera) / .26)
    const tuck = this.tuck = (this.tuck || 0) +
      (want - (this.tuck || 0)) * Math.min(1, dt * (want > (this.tuck || 0) ? 14 : 5))
    const pos = innerBase.clone().add(
      vec(way(0) + tuck * .03, way(1) - tuck * .15, way(2) + this.kick * .025 + tuck * .26)
    )
    const bend = quat(-.22 + way(3) + this.kick * .12 + tuck * .32, .25 + way(4), .1 + way(5))
    const over = tuck > .02 || hit > .05 ? Math.min(.34, this.sunk(put(pos, bend), camera)) : 0
    this.off = Math.max(over, (this.off || 0) * Math.exp(-dt * 9))
    pos.z += this.off
    crowbar.position.copy(pos)
    crowbar.quaternion.copy(bend)
    const wrist = vec(...WRIST).applyQuaternion(bend).add(pos)
    const elbow = vec(...ELBOW).applyQuaternion(baseTurn).add(innerBase).add(
      pos.clone().sub(innerBase).multiplyScalar(.45)
    ).add(
      vec(hit * .015, hit * .1, 0)
    )
    const rest = vec(...ELBOW).sub(vec(...WRIST)).applyQuaternion(baseTurn).normalize()
    const turn = new Quat().setFromUnitVectors(rest, elbow.sub(wrist).normalize())
    this.fore.quaternion.copy(turn.multiply(baseTurn))
    this.fore.position.copy(wrist).sub(vec(...WRIST).applyQuaternion(this.fore.quaternion))
  }

  update(dt) {
    // as many as fit into one picture, or a slow phone would make all guns equally fast
    const save = this.game.save
    const inHand = this.inHand
    const gun = GUNS[inHand]
    const renderer = this.renderer
    const camera = renderer.camera
    this.dt = Math.min(.1, dt)
    this.cool -= dt
    this.flash -= dt
    this.kick *= Math.exp(-dt * 9)
    if (this.held && gun && (gun.auto || !this.was || this.held === 2 && this.cool < (gun.melee ? 0 : -.08))) {
      this.shoot()
      if (gun.auto) {
        for (let i = 1; i < 4 && this.cool <= 0 && save.rounds[inHand] > 0 && this.inHand === inHand && this.up >= .7;
          i++)
        {
          this.late = i * gun.gap
          const round = save.rounds[inHand]
          this.shoot()
          this.late = 0
          if (save.rounds[inHand] === round) break
        }
      }
    }
    /* 2: a finger on the glass, which goes on by itself with every weapon */ this.was = this.held
    this.since = (this.since ?? 9) + dt
    if (this.game.dead) this.next = undefined
    if (this.jab && (!gun || gun.melee || this.next !== undefined || this.game.dead)) {
      this.jab = null
    }
    if (this.next !== undefined && (this.up < .1 || this.player.swim)) return this.swap()
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.empty()
    this.pose = null
    this.back = 0
    if (this.act && !(this.act && gun && !gun.melee)) this.act = null
    if (this.fresh && this.up > .75 && gun) {
      this.fresh = 0
      if (!gun.melee) {
        if (save.rounds[inHand] < 1) {
          this.empty()
        } else if (!save.cocked?.[inHand]) {
          this.act = check(inHand)
          this.act.on = 0
          this.reloading = this.act.time
        } /* the first time he takes it out. After that it stays cocked, until it has gone dead */
      }
    }
    if (this.want && gun && !gun.melee && !this.aiming && this.next === undefined && this.up > .3 &&
      !(this.reloading > 0))
    {
      this.aim()
    }
    // otherwise the lamp has already measured it
    if (gun && !this.game.lampOn) {
      const pos = this.player.pos
      const [distance, normal] = this.ship.ray([pos[0], pos[1] + this.player.height, pos[2]], this.player.dir(), 3)
      this.game.wallT = normal ? distance : 9
    }
    // the sights come up to the eye: steadier, narrower, slower. Not while he loads, sits or stands with his nose to a
    // wall
    {
      if (this.aiming && (!gun || gun.melee || this.game.sit)) this.aiming = false
      const on = this.aiming && !(this.reloading > 0) && this.up > .8 && (this.game.wallT ?? 9) > .5 ? 1 : 0
      const was = this.ads
      this.ads += (on - this.ads) * Math.min(1, dt * 11)
      if (this.ads < .003) this.ads = 0
      if (this.ads || was) {
        const wide = camera.aspect > 1 ? 70 : 84
        camera.fov = wide * (1 - (inHand === 'mp7' ? .36 : .26) * this.ads)
        camera.updateProjectionMatrix()
        if (!this.game.sit) this.player.fine = this.ads > .5 ? .62 : 0
        this.game.ui.sights(this.ads > .6 ? inHand : '')
      }
    }
    this.up += ((gun && !this.player.swim && !this.player.climb && this.next === undefined ? 1 : 0) - this.up) *
      Math.min(1, dt * (this.next === undefined ? 7 : 13))
    if (gun && !this.meshes[inHand]) this.shape(inHand)
    for (const part of [this.meshes, this.slides, this.magazines, this.leftHands]) {
      for (const key in part) part[key].visible = key === inHand
    }
    if (gun && !gun.melee) {
      if (this.act) {
        this.play(dt, gun, inHand)
      } else {
        if (inHand === 'mp7' && this.big !== this.drum(inHand)) this.fit(inHand, this.drum(inHand))
        this.stow(inHand, [0, 0, 0, 0])
        const leftHand = this.leftHands[inHand]
        const fore = LEFT[inHand].fore
        leftHand.visible = !!fore
        if (fore) {
          leftHand.position.set(...fore)
          leftHand.quaternion.identity()
        }
      }
    }
    if (this.fore) this.fore.visible = !!gun?.melee
    if (this.slides[inHand]) {
      this.slides[inHand].position.z = this.act
        ? (gun.slide || gun.pull) * this.back
        : !gun.slide
        ? 0
        : gun.slide *
          (save.rounds[inHand] < 1 && !save.cocked?.[inHand]
            ? 1
            : Math.max(0, 1 - Math.abs((gun.gap - this.cool) / .035 - 1)))
    }
    this.view.visible = !!gun
    if (gun) { // hangs off the camera; tips up when a wall is close
      const near = this.jab ? 0 : Math.max(0, 1 - ((this.game.wallT ?? 9) - .35) / .5)
      const bob = this.player.bob
      const moving = Math.min(1, this.player.moving / 3)
      const low = 1 - this.up
      const gunPose = this.jab ? this.butt(dt) : this.pose || [0, 0, 0, 0, 0, 0]
      const tall = camera.aspect < 1
      const off = new Vec3(gun.at?.[0] * (tall ? .55 : 1) + Math.cos(bob) * .008 * moving,
        (gun.at?.[1] || 0) - low * .3 - near * .03 + Math.abs(Math.sin(bob)) * .008 * moving -
          Math.sin(renderer.time * 1.3) * .002, (gun.at?.[2] || 0) + this.kick * .05 + near * .12)
      const aim = this.ads * this.ads * (3 - 2 * this.ads)
      off.x += gunPose[0]
      off.y += gunPose[1]
      off.z += gunPose[2]
      if (aim) {
        off.lerp(
          new Vec3(Math.cos(bob) * .0012 * moving,
            -SIGHT[inHand][0] + Math.sin(renderer.time * 1.3) * .0004 + Math.abs(Math.sin(bob)) * .0015 * moving,
            SIGHT[inHand][1] + this.kick * .035),
          aim
        )
      }
      off.applyQuaternion(camera.quaternion)
      this.view.position.copy(camera.position).add(off)
      this.view.quaternion.copy(camera.quaternion).multiply(
        new Quat().setFromEuler(
          new Euler(this.kick * .16 * (1 - aim * .7) + near * .9 - low * .5 + gunPose[3], .035 * (1 - aim) + gunPose[4],
            gunPose[5])
        )
      )
    }
    if (gun?.melee && this.swing !== undefined) {
      const swing = this.swing += dt
      const when = BLOWS[this.blow].time
      if (swing > when[1] - .01 && !this.struck) {
        this.struck = true
        this.strike()
      }
      if (swing > when[2]) this.swing = undefined
    }
    if (gun?.melee) this.wield(dt, camera)
    this.game.react.light()
    if (this.flash > 0 && gun?.muzzle) {
      const position = camera.position
      const dir = this.player.dir()
      const FAR = 1e5
      const from = [position.x + renderer.origin[0], position.y, position.z + renderer.origin[2]]
      const factor = Math.max(.05,
        Math.min(.7, this.ship.ray(from, dir, 1.1)[0] - .3)) /* never inside the wall he stands at */
      renderer.extra({ pos: [from[0] + dir[0] * factor, from[1] + dir[1] * factor - .05, from[2] + dir[2] * factor],
        color: [1, .68, .34], brightness: this.glow, reach: 16, distance: 99, brief: 1, min: [-FAR, -FAR, -FAR],
        max: [FAR, FAR, FAR] })
    }
    this.brass.update(dt)
    for (const puff of this.puffs) {
      if (puff.visible) {
        puff.time -= dt
        if (puff.time <= 0) {
          puff.visible = false
        } else {
          const left = 1 - puff.time / puff.lasts
          puff.position.set(puff.at[0] - renderer.origin[0], puff.at[1] - left * left * .1,
            puff.at[2] - renderer.origin[2])
          puff.scale.setScalar((puff.lasts > .2 ? .05 : .02) + left * (puff.lasts > .2 ? .13 : .06))
        }
      }
    }
  }
}
