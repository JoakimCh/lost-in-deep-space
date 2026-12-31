// The arm on the ceiling rail (ship/rail.js). It goes along its rail, stops, and shines its eye on things as if it were
// counting them. When somebody walks in, that is more interesting.
import { Vec3 } from '../lib/maths.js'
import { Mesh } from '../lib/things.js'
import { Geo } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { PIECES, LINK, DROP, LIMBS, TOOLS, JOBS, ARM, TIP } from '../ship/rail.js'
import { ITEMS } from './ui.js'
import { Dice, numberOf, luckOf } from '../lib/chance.js'

const luck = luckOf('rail robots')
const vec = (...arm) => new Vec3(...arm)
const FORWARD = vec(0, 0, 1)
const NAME = { bots: 'Repair arm', surgery: 'Surgeon' }

const SAID = {
  bots: ['HELD TOGETHER BY HABIT. It means the robot on the table, probably.',
    'It turns the welder away from you before it turns to you.',
    'It holds a small screw up to the light, and puts it back where it was.'],
  surgery: ['It folds both hands before it looks at you.', 'NO APPOINTMENT. YOU MAY WAIT. There is one chair.',
    'It looks at the way you hold your arm, then at the table, then at you again. It does not insist.',
    'INSTRUMENTS: CLEAN. PATIENTS: NONE. It says it the way one reads a list.']
}

const SAY = ['STOCK COUNT. PLEASE HOLD STILL.', 'ITEM: ONE PERSON. SHELF: NONE. It thinks about that for a while.',
  'It looks at your shoes, then at the floor behind you, then at your shoes.',
  'It comes down until its eye is level with yours, and stays there. You are the first to blink.',
  'EVERYTHING IS WHERE IT WAS LEFT. It does not sound pleased about it.',
  'It tilts its head one way. You tilt yours. It tilts the other way.']

export class RailArms {
  constructor(game) {
    const { renderer, world } = Object.assign(this, { game, renderer: game.renderer, world: game.world })
    this.list = []
    world.listeners.push((event, loaded) => {
      if (event === 'load') {
        this.add(loaded)
      } else {
        this.list = this.list.filter(arm =>
          arm.loaded !== loaded ||
          ([...arm.mesh, ...arm.hands.flatMap(hand => hand.mesh)].forEach(value => renderer.scene.remove(value)),
            this.off(arm), false)
        )
      }
    })
  }

  shape(key, build) {
    return (this.shapes ||= new Map()).get(key) || (() => {
      const geo = new Geo(new Dice(360 + this.shapes.size))
      geo.solid = false
      geo.dirt = 10
      build(geo)
      const piece = toGeometry(geo.finish())
      this.shapes.set(key, piece)
      return piece
    })()
  }

  add(loaded) {
    if (!loaded.rail) return
    this.geo ||= PIECES.map((make, i) => {
      const geo = new Geo(new Dice(340 + i))
      geo.solid = false
      geo.dirt = 10
      make(geo)
      return toGeometry(geo.finish())
    })
    const inShip = pos => vec(...pos.map((v, i) => v + loaded.origin[i]))
    const mesh = this.geo.map(piece => {
      const mesh = new Mesh(piece, this.renderer.surface)
      mesh.visible = false
      this.renderer.scene.add(mesh)
      return mesh
    })
    const from = inShip(loaded.rail.from)
    const to = inShip(loaded.rail.to)
    const normal = to.clone().sub(from)
    const long = normal.length()
    normal.divideScalar(long)
    const own = luckOf('rail arm', loaded.room.seed)
    const along = own.between(0, long)
    const arm = {
      loaded,
      luck: own,
      mesh,
      start: from,
      normal,
      long,
      along,
      speed: 0,
      to: along,
      state: 'rest',
      time: own.between(0, 3),
      bored: 0,
      met: 0,
      shy: 0,
      eye: vec(),
      look: vec(),
      alongX: Math.abs(normal.x) > .5,
      key: loaded.id + ':arm',
      hands: (JOBS[loaded.rail.job] || []).map((tool, i) => ({ side: i ? 1 : -1, tool, time: 0, at: null, tip: null,
        mesh: [['upper', LIMBS[0]], ['fore', LIMBS[1]], [tool, TOOLS[tool]]].map(([piece, build]) => {
          const mesh = new Mesh(this.shape(piece, build), this.renderer.surface)
          mesh.visible = false
          this.renderer.scene.add(mesh)
          return mesh
        }) })
      )
    }
    arm.eye.copy(from).addScaledVector(normal, along).add(vec(0, -.6, 0))
    arm.look.copy(arm.eye).add(vec(0, -1, 0))
    this.list.push(arm)
    this.pick(arm)
  }

  base(arm, u = arm.along) {
    return arm.start.clone().addScaledVector(arm.normal, u).add(vec(0, -DROP, 0))
  }

  // in a robot bay mostly the robot on the table. Elsewhere the next thing to look at: something in reach of the rail,
  // with nothing in the way of the arm
  pick(arm) {
    arm.mending = 0
    if (arm.loaded.rail.mend && arm.luck.chance(.8)) {
      const pos = vec(...arm.loaded.rail.mend.map((v, i) => v + arm.loaded.origin[i]))
      arm.mending = 1
      arm.to = Math.max(0, Math.min(arm.long, pos.clone().sub(arm.start).dot(arm.normal) + arm.luck.between(-.15, .15)))
      arm.aim = pos.clone().add(vec(arm.luck.between(-.08, .08), -.02, arm.luck.between(-.08, .08)))
      arm.goal = pos.clone().add(
        vec(arm.luck.between(-.16, .16), arm.luck.between(.2, .3), arm.luck.between(-.16, .16))
      )
      arm.state = 'go'
      return
    }
    arm.to = arm.luck.between(0, arm.long)
    const base = this.base(arm, arm.to)
    const hand = arm.luck.chance(.5) ? 1 : -1
    const radius = arm.luck.between(.15, .75) * hand
    const side = arm.alongX ? vec(0, 0, radius) : vec(radius, 0, 0)
    arm.goal = base.clone().add(side).add(vec(0, -arm.luck.between(.35, .8), 0))
    arm.aim = arm.goal.clone().add(side.multiplyScalar(1.1)).add(
      vec(arm.luck.between(-.3, .3), -.8, arm.luck.between(-.3, .3))
    )
    if (this.world.solid([arm.goal.x, arm.goal.y, arm.goal.z], .16, arm.goal.y - .16, arm.goal.y + .16, []).length) {
      arm.goal = base.add(vec(0, -.4, 0))
    }
    arm.state = 'go'
  }

  hurt(arm) {
    arm.shy = 18
    arm.bored = 30
    arm.to =
      Math.hypot(...['x', 'z'].map(axis => this.base(arm, 0)[axis] - this.game.player.pos[axis === 'x' ? 0 : 2])) >
          arm.long / 2
        ? 0
        : arm.long
    arm.state = 'shy'
    this.game.audio.tone([...arm.eye], .06, .3, 900, 420, 'square', .4)
  }

  struck(innerEye, dir, max) {
    for (const arm of this.list) {
      const eye = arm.eye.clone().sub(vec(...innerEye))
      const time = eye.dot(vec(...dir))
      if (time > 0 && time < max && eye.lengthSq() - time * time < .035) {
        this.hurt(arm)
        return time
      }
    }
    return 0
  }

  see(see) {
    for (const arm of this.list) {
      if (!arm.shy) {
        see([arm.eye.x, arm.eye.y, arm.eye.z], 1.9, .3, () => {
          const save = this.game.save
          const gift = !save.taken[arm.key]
          return { label: NAME[arm.loaded.rail.job] || 'Stockkeeper',
            sub: gift && arm.bored > 1.5 ? 'It is holding something out to you' : 'It is looking at you', act: () => {
              this.game.audio.chirp([...arm.eye])
              arm.bored = Math.min(arm.bored, 5)
              if (gift && arm.bored > 1.5) {
                save.taken[arm.key] = 1
                const kind =
                  ['battery', 'fuse', 'can', 'coil', 'meds', 'filter'][numberOf('gift', arm.loaded.room.seed) % 6]
                this.game.give(kind)
                return this.game.ui.say(
                  `${
                    ITEMS[kind][0]
                  }. It must have come from the top of a shelf, right at the back.\nSOMEBODY SHOULD USE THIS, it says.`,
                  7
                )
              }
              const say = SAID[arm.loaded.rail.job] || SAY
              this.game.ui.say(luck.pick(say), 6)
            } }
        })
      }
    }
  }

  off(arm) {
    const lampsW = arm.loaded.lampsW
    const i = lampsW?.indexOf(arm.lamp) ?? -1
    if (i >= 0) lampsW.splice(i, 1)
  }

  update(dt) {
    const game = this.game
    const pos = game.player.pos
    const origin = this.renderer.origin
    const audio = game.audio
    const his = vec(pos[0], pos[1] + game.player.height, pos[2])
    for (const arm of this.list) {
      const visible = this.world.visible.has(arm.loaded.id)
      for (const mesh of arm.mesh) mesh.visible = visible
      for (const hand of arm.hands) {
        for (const mesh of hand.mesh) mesh.visible = visible
      }
      const far = Math.hypot(arm.eye.x - pos[0], arm.eye.z - pos[2])
      if (far > 26) {
        this.off(arm)
        continue
      }
      const here = this.world.current?.id === arm.loaded.id
      const long = Math.max(0, Math.min(arm.long, his.clone().sub(arm.start).dot(arm.normal)))
      const across = this.base(arm, long).setY(0).distanceTo(his.clone().setY(0))
      arm.time -= dt
      arm.shy = Math.max(0, arm.shy - dt)
      let goal
      let aim
      let pace = .55
      if (here && !arm.shy && across < 2.6 && arm.bored < 24) { // him
        arm.bored += dt
        const base = this.base(arm, long)
        const v = base.clone().sub(his).setY(0)
        const length = v.length()
        if (length < .25) v.copy(arm.normal).multiplyScalar(long > arm.long / 2 ? -1 : 1)
        v.normalize()
        arm.to = Math.max(0, Math.min(arm.long, long + (length < .7 ? (long > arm.long / 2 ? -.75 : .75) : 0)))
        goal = his.clone().addScaledVector(v, .82)
        if (length < .7) goal = his.clone().addScaledVector(arm.normal, (long > arm.long / 2 ? -1 : 1) * .82)
        goal.y = Math.max(arm.loaded.origin[1] + 1.35, his.y + .06 + .03 * Math.sin(game.elapsed * 1.7))
        aim = his
        pace = .95
        arm.state = 'him'
        if (!arm.met && far < 2.2) {
          arm.met = 1
          audio.chirp([...arm.eye])
        }
        // it does not care for a lamp in the eye
        if (game.lampOn && game.save.lamp > 0 && game.beamHits([...arm.eye])) {
          aim = his.clone().add(vec(arm.normal.z * .9, -.7, -arm.normal.x * .9))
          arm.bored += dt
        }
      } else {
        if (!here || across > 4) {
          arm.bored = Math.max(0, arm.bored - dt * .5)
          if (far > 7) arm.met = 0
        }
        if (arm.state === 'him') this.pick(arm)
        if (arm.state === 'shy' && !arm.shy) this.pick(arm)
        if (arm.shy) {
          const base = this.base(arm)
          goal = base.clone().addScaledVector(arm.normal, .2).add(vec(0, -.24, 0))
          aim = goal.clone().add(vec(0, -1, 0))
          pace = 1.6
        } else if (Math.abs(arm.along - arm.to) > .03) {
          const base = this.base(arm)
          goal = base.add(vec(0, -.5, 0)).addScaledVector(arm.normal, .22)
          aim = goal.clone().add(vec(0, -1, 0)).addScaledVector(arm.normal, Math.sign(arm.to - arm.along) * .7)
        } else {
          if (arm.state === 'go') {
            arm.state = 'work'
            arm.time = arm.luck.between(4, 9)
            this.servo(arm, far)
          }
          goal = arm.goal
          aim = arm.mending
            ? arm.aim
            : arm.aim.clone().add(vec(Math.sin(game.elapsed * .8) * .34, 0, Math.cos(game.elapsed * .63) * .34))
          if (arm.mending && this.world.powered(arm.loaded.id) && !arm.shy) {
            arm.arc = (arm.arc ?? 1) - dt
            if (arm.arc < 0) {
              arm.arc = arm.luck.chance(.3) ? arm.luck.between(1.2, 3) : arm.luck.between(.08, .22)
              if (visible && far < 16) {
                const tip = arm.hands.find(hand => hand.tool === 'welder')?.tip || arm.aim
                if (arm.loaded.rail.job !== 'surgery') {
                  game.impacts.sparks([...tip], [arm.luck.between(-.5, .5), 1, arm.luck.between(-.5, .5)], 3, .5)
                  audio.noise([...tip], .05, .09, 3200, 1.2, 'bandpass', .3, .02)
                }
              }
            }
          }
          if (arm.time < 0) {
            this.pick(arm)
            this.servo(arm, far)
          }
        }
      }
      const dx = arm.to - arm.along
      const want = Math.sign(dx) * Math.min(pace, Math.abs(dx) * 2.4)
      arm.speed += (want - arm.speed) * Math.min(1, dt * 3.5)
      arm.along = Math.max(0, Math.min(arm.long, arm.along + arm.speed * dt))
      const base = this.base(arm)
      const step = goal.clone().sub(arm.eye)
      const length = step.length()
      const ease = Math.min(1, dt * 2.6)
      if (length > .001) arm.eye.addScaledVector(step, Math.min(ease, dt * 1.5 / length))
      arm.look.lerp(aim, Math.min(1, dt * 4))
      const eye = arm.eye.clone().sub(base)
      const reach = LINK[0] + LINK[1] - .02
      const innerReach = Math.max(.2, Math.min(reach, eye.length()))
      eye.normalize()
      arm.eye.copy(base).addScaledVector(eye, innerReach)
      if (!visible) {
        this.off(arm)
        continue
      }
      const cosine = (innerReach * innerReach + LINK[0] ** 2 - LINK[1] ** 2) / (2 * innerReach)
      const hand = Math.sqrt(Math.max(0, LINK[0] ** 2 - cosine * cosine))
      const side = arm.pole ||= arm.normal.clone()
      const want2 = arm.normal.clone().multiplyScalar(arm.along > arm.long / 2 ? 1 : -1).add(vec(0, .12, 0))
      side.lerp(want2, Math.min(1, dt * 2))
      const pole = side.clone().addScaledVector(eye, -side.dot(eye))
      if (pole.lengthSq() < .01) pole.set(eye.z, 0, -eye.x)
      pole.normalize()
      const elbow = base.clone().addScaledVector(eye, cosine).addScaledVector(pole, hand)
      const toScene = v => v.clone().sub(vec(origin[0], 0, origin[2]))
      const [car, mesh, fore, head] = arm.mesh
      car.position.copy(toScene(base)).add(vec(0, DROP, 0))
      car.rotation.y = arm.alongX ? 0 : Math.PI / 2
      mesh.position.copy(toScene(base))
      mesh.quaternion.setFromUnitVectors(FORWARD, elbow.clone().sub(base).normalize())
      fore.position.copy(toScene(elbow))
      fore.quaternion.setFromUnitVectors(FORWARD, arm.eye.clone().sub(elbow).normalize())
      head.position.copy(toScene(arm.eye))
      head.lookAt(toScene(arm.look))
      arm.tilt = (arm.tilt || 0) +
        ((arm.state === 'him' ? Math.sin(game.elapsed * .55) * .45 : 0) - (arm.tilt || 0)) * Math.min(1, dt * 2)
      head.rotateZ(arm.tilt)
      if (arm.hands.length) this.work(arm, base, dt, toScene)
      const look = arm.look.clone().sub(arm.eye).normalize()
      const lamp = arm.loaded.lampsW.find(lamp => lamp !== arm.lamp)
      arm.lamp ||= { pos: [0, 0, 0], color: [.62, .58, .46], burns: 1, reach: 4.5, min: lamp?.min || arm.loaded.min,
        max: lamp?.max || arm.loaded.max, brightness: 0, own: 1 }
      arm.lamp.pos = [...arm.eye.clone().addScaledVector(look, .22)]
      if (!arm.loaded.lampsW.includes(arm.lamp)) arm.loaded.lampsW.push(arm.lamp)
      if (Math.abs(arm.speed) > .15 && (arm.hum = (arm.hum || 0) - dt) < 0 && far < 9) {
        arm.hum = .5
        audio.tone([...base], .018, .6, 150 + Math.abs(arm.speed) * 90, 150 + Math.abs(arm.speed) * 90, 'triangle', .3,
          .15)
      }
    }
  }

  // The two hands. At work each goes to a place on the table, or to the tray, and stays a moment. When somebody comes
  // near they are folded and held still, tools down
  work(arm, base, dt, relative) {
    const rail = arm.loaded.rail
    const busy = arm.state === 'work' && arm.mending && this.world.powered(arm.loaded.id)
    const inShip = pos => vec(...pos.map((v, i) => v + arm.loaded.origin[i]))
    const across = vec(arm.normal.z, 0, arm.normal.x)
    for (const otherHand of arm.hands) {
      const foot = base.clone().addScaledVector(arm.normal, otherHand.side * .12)
      otherHand.time -= dt
      if (otherHand.time < 0 || !otherHand.at) {
        const tray = rail.tray && arm.luck.chance(.35)
        const pos = inShip(tray ? rail.tray : rail.mend)
        otherHand.time = arm.luck.between(1.4, 4.5)
        otherHand.at = pos.addScaledVector(arm.normal, otherHand.side * arm.luck.between(.03, tray ? .2 : .16))
          .addScaledVector(across, arm.luck.between(-.12, .12))
          .add(vec(0, arm.luck.between(0, .02), 0))
        otherHand.lean = arm.luck.between(.1, .3)
      }
      const tip = busy
        ? otherHand.at.clone().add(vec(0, Math.sin(this.game.elapsed * 2.1 + otherHand.side) * .008, 0))
        : foot.clone().addScaledVector(arm.normal, otherHand.side * .1).add(vec(0, -.95, 0))
      const from = busy
        ? tip.clone().add(vec(0, 1, 0)).addScaledVector(arm.normal, otherHand.side * otherHand.lean)
        : tip.clone().add(vec(0, 1, 0))
      otherHand.tip ||= foot.clone().add(vec(0, -.95, 0))
      otherHand.dir ||= vec(0, -1, 0)
      const step = tip.clone().sub(otherHand.tip)
      const length = step.length()
      if (length > .001) otherHand.tip.addScaledVector(step, Math.min(1, dt * 3, dt * .7 / length))
      otherHand.dir.lerp(tip.clone().sub(from).normalize(), Math.min(1, dt * 4)).normalize()
      const hand = otherHand.tip.clone().addScaledVector(otherHand.dir, -TIP)
      const reaching = hand.clone().sub(foot)
      const reach = Math.max(.3, Math.min(ARM[0] + ARM[1] - .02, reaching.length()))
      reaching.normalize()
      hand.copy(foot).addScaledVector(reaching, reach)
      otherHand.tip.copy(hand).addScaledVector(otherHand.dir, TIP)
      const cosine = (reach * reach + ARM[0] ** 2 - ARM[1] ** 2) / (2 * reach)
      const out = Math.sqrt(Math.max(0, ARM[0] ** 2 - cosine * cosine))
      const pole = arm.normal.clone().multiplyScalar(reach < 1.2 ? (arm.along > arm.long / 2 ? -1 : 1) : otherHand.side)
      pole.addScaledVector(reaching, -pole.dot(reaching)).normalize()
      ;(otherHand.pole ||= pole.clone()).lerp(pole, Math.min(1, dt * 3))
      const side = otherHand.pole.clone().addScaledVector(reaching, -otherHand.pole.dot(reaching))
      if (side.lengthSq() < .01) side.copy(across)
      side.normalize()
      const elbow = foot.clone().addScaledVector(reaching, cosine).addScaledVector(side, out)
      const [mesh, fore, tool] = otherHand.mesh
      mesh.position.copy(relative(foot))
      mesh.quaternion.setFromUnitVectors(FORWARD, elbow.clone().sub(foot).normalize())
      fore.position.copy(relative(elbow))
      fore.quaternion.setFromUnitVectors(FORWARD, hand.clone().sub(elbow).normalize())
      tool.position.copy(relative(hand))
      tool.quaternion.setFromUnitVectors(FORWARD, otherHand.dir)
    }
  }

  servo(arm, far) {
    if (far < 9) this.game.audio.tone([...arm.eye], .025, .3, 380, 560, 'triangle', .3, .06)
  }
}
