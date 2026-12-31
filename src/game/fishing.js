// Fishing. Carp were put in the lower decks in year ninety, when it was plain that the water would stay. Rods stand in
// tubs on the first dry deck and by the
// pond in the great garden. Look at open water, cast, wait; the float nods once or twice before it goes under. save.rod
// = 1, save.big = heaviest, in grams
import { Vec3, Quat, Euler } from '../lib/maths.js'
import { Mesh } from '../lib/things.js'
import { Geo, MATERIAL } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { Dice, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('fishing')

const make = flight => {
  const geo = new Geo(new Dice(5))
  geo.solid = false
  geo.dirt = 0
  flight(geo)
  return toGeometry(geo.finish())
}

const VEC3 = Vec3
const CLEAN = { rust: 0, grow: 0 }

const BOTTLE = [ // corked, and all of them written to nobody
  ['If you are reading this then the current goes round. I had a bet about it.', 'no name', 97],
  ['I caught nothing for nine days and I have never slept so well.', 'Old Marek, deck 3', 118],
  ['To the big one by the third pillar. I know. You know. Same time tomorrow.', 'H.', 101],
  ['We let the children name the first forty. After that they were just fish. The one with the torn fin is Admiral.',
    'Hydroponics', 91],
  [
    'There is a light down there some nights. It does not move like a lamp. I have stopped mentioning it and I have not stopped coming.',
    'Water watch',
    152
  ]
]

const OTHER = [ // once each, in turn, when it is not a fish
  ['A boot, left foot. It has been mended four times by somebody who was good at it.'],
  ['A can on the hook, tied on with a bow. You look at the water for a long time.', 'can', 1],
  ['A spoon. You wash it, and then you do not know what to do with it.'],
  ['A wooden duck on wheels. It has been under for a hundred years, and it still smiles.'],
  ['A battery, dry inside its rubber. Somebody lost it, and swore.', 'battery'],
  ['A paper boat. The paper is new.', null, 1],
  ['A bunch of keys. None of the numbers mean anything any more.'],
  ['Your own float, from last time. You had not noticed it was gone.', null, 1]
]

export class Fishing {
  constructor(game) {
    this.game = game
    this.had = new Map() // room: [taken, when], a place goes quiet for half a day
    this.on = null
    this.up = 0
    const renderer = game.renderer
    const add = geo => {
      const mesh = new Mesh(geo, renderer.surface)
      mesh.visible = false
      mesh.frustumCulled = false
      renderer.scene.add(mesh)
      return mesh
    }
    this.rod = add(make(geo => {
      geo.set(MATERIAL.TIMBER, [.95, .58, .28], CLEAN).cyl([0, 0, .12], [0, 0, -.7], .0066, .0052, 9).cyl([0, 0, -.7], [
        0,
        .012,
        -1.5
      ], .005, .0022, 8)
      geo.set(MATERIAL.TIMBER, [.95, .7, .46], CLEAN).cyl([0, 0, .14], [0, 0, -.14], .0112, .0104, 12)
      geo.set(MATERIAL.STEEL, [2, 1.45, .7], CLEAN).cyl([0, -.03, -.18], [.028, -.03, -.18], .03, .03, 16).cyl([0,
        -.002, -.2], [0, -.03, -.18], .004, .004, 6)
      geo.set(MATERIAL.FABRIC, [.5, .1, .08], CLEAN)
      for (const z of [-.7, -1, -1.25]) {
        geo.cyl([0, z < -.7 ? .004 : 0, z], [0, z < -.7 ? .004 : 0, z - .012], .0064, .0064, 8)
      }
    }))
    this.float = add(make(game => {
      game.set(MATERIAL.CERAMIC, [1.15, .1, .06], { ...CLEAN, variant: 2 }).lathe(0, 0, 0, [[0, -.002], [.024, .002], [
        .021,
        .02
      ], [.007, .034], [0, .036]], 14)
      game.set(MATERIAL.CERAMIC, [1.2, 1.15, 1.05], { ...CLEAN, variant: 2 }).lathe(0, -.024, 0, [[0, 0], [.018, .008],
        [.024, .024]], 14)
        .cyl([0, .03, 0], [0, .075, 0], .0025, .002, 6)
    }))
    this.line = add(
      make(game => game.set(MATERIAL.FABRIC, [1.1, 1.1, 1.05], CLEAN).cyl([0, 0, 0], [0, 0, 1], .0011, .0011, 4, false))
    )
    this.ring = [0, 1, 2].map(() => {
      const mesh = add(
        make(game =>
          game.set(MATERIAL.CERAMIC, [.2, .23, .24], { ...CLEAN, variant: 2 }).tube(
            Array.from({ length: 25 }, (_, i) => [Math.cos(i * .2618), 0, Math.sin(i * .2618)]),
            .012,
            4
          )
        )
      )
      mesh.time = 9
      return mesh
    })
  }

  water(from, dir) { // the open water he is looking at: [x, y, z], or nothing
    if (dir[1] > -.12) return null
    const world = this.game.world
    const hit = height => {
      const time = (height - from[1]) / dir[1]
      return time > 1 && time < 6.5 ? [from[0] + dir[0] * time, height, from[2] + dir[2] * time, time] : null
    }
    let points = null
    for (const loaded of world.collidersNear(this.game.player.pos)) {
      if (loaded.wet && world.level(loaded) > .12) {
        const water = hit(loaded.origin[1] + world.level(loaded))
        if (water && water[0] > loaded.origin[0] + .35 && water[2] > loaded.origin[2] + .35 &&
          water[0] < loaded.origin[0] + loaded.size[0] - .35 &&
          water[2] < loaded.origin[2] + loaded.size[2] - .35)
        {
          points = water
        }
      }
      for (const use of loaded.uses) {
        if (use.type === 'pond') {
          const water = hit(use.worldPos[1])
          if (water && Math.hypot(water[0] - use.worldPos[0], water[2] - use.worldPos[2]) < 2.2) points = water
        }
      }
    }
    return points && world.ray(from, dir, points[3])[0] >= points[3] - .05 ? points : null
  }

  target(eye, dir) {
    const save = this.game.save
    if (this.on) {
      return { label: this.on.state === 'bite' ? 'Now' : 'Pull it in', act: () => this.pull() }
    }
    if (!save.rod || this.game.arms.inHand) return null
    const pos = this.water(eye, dir)
    return pos ? { label: 'Cast', sub: '', act: () => this.cast(pos) } : null
  }

  tub(u) {
    const game = this.game
    const save = game.save
    return { label: save.rod ? 'The tub of rods' : 'Take a rod', act: () => {
      if (save.rod) {
        return game.ui.say(
          ['On the tub, in white paint: BACK BY SUPPER.',
            'You straighten the net. It was not crooked.'][(save.felt.tub = (save.felt.tub || 0) + 1) % 2],
          6
        )
      }
      save.rod = 1
      game.audio.pick()
      game.ui.say(
        'Cane, cork, a brass reel. It weighs nothing.\nCarp were let loose in the lower decks in year ninety, says a card on the tub, “as nobody could think of a reason not to”. Look at open water to cast.',
        11
      )
      game.store()
    } }
  }

  cast(pos) {
    const game = this.game
    const audio = game.audio
    this.on = { pos, from: [...game.player.pos], time: 0, state: 'fly', dip: 0,
      next: (7 + luck.random() * 24) * (1 + this.quiet() * .7), nods: luck.random() * 3 | 0 }
    audio.noise(null, .14, .35, 1800, .9, 'bandpass', .15, .1, 4200)
    if (!game.save.felt.cast) {
      game.save.felt.cast = 1
      game.ui.say('Now you wait. It may nod a little first. Pull when it goes under.', 7)
    }
  }

  quiet() {
    const water = this.had.get(this.game.world.current?.id)
    return water && this.game.save.hours - water[1] < 12 ? water[0] : 0
  }

  ripple(pos, size = 1) {
    const mesh = this.ring.reduce((sum, b) => sum.time > b.time ? sum : b)
    mesh.time = 0
    mesh.pos = pos
    mesh.size = size
  }

  pull() {
    const game = this.game
    const save = game.save
    const line = this.on
    const audio = game.audio
    const say = (text, seconds = 7) => game.ui.say(text, seconds)
    if (!line || line.state === 'fly') return
    this.on = null
    this.ripple(line.pos, 1.4)
    audio.noise(line.pos, .22, .4, 900, .8, 'lowpass', .5, .01, 300)
    audio.noise(null, .07, .5, 3800, 3, 'bandpass', .1, .02)
    if (line.state !== 'bite') {
      return say(
        line.dip > 0
          ? 'Too soon. It was only tasting.'
          : luck.pick(['Nothing. The worm looks relieved.', 'A bare hook, and a circle that goes on widening.',
            'Not today, says the water.']),
        4
      )
    }
    const fish = save.felt.fish = (save.felt.fish || 0) + 1
    const junk = save.felt.junk || 0
    save.rest = Math.min(100, save.rest + 2)
    if (fish > 2 && luck.chance(.26)) {
      if (luck.chance(.35) && (save.felt.bottle || 0) < BOTTLE.length) {
        const bottle = BOTTLE[save.felt.bottle = save.felt.bottle || 0]
        save.felt.bottle++
        save.notes.push({ text: bottle[0], who: bottle[1], year: bottle[2] })
        audio.pick()
        game.store()
        return say(`A bottle, corked, with a paper in it.\n“${bottle[0]}”\n${bottle[1]}, year ${bottle[2]}`, 12)
      }
      const origin = OTHER[junk]
      if (origin) {
        save.felt.junk = junk + 1
        if (origin[1]) game.give(origin[1])
        if (origin[2]) save.hints++
        audio.pick()
        game.store()
        return say(origin[0], 8)
      }
    }
    this.had.set(game.world.current?.id, [this.quiet() + 1, save.hours])
    const grams = Math.round(280 + Math.pow(luck.random(), 2.4) * 4200)
    const big = grams > (save.big || 0)
    if (big) save.big = grams
    game.tally('fish')
    game.give('fish', grams > 2600 ? 2 : 1)
    audio.squelch(line.pos, .5)
    for (let i = 0; i < 5; i++) {
      after(() => audio.noise(line.pos, .1, .05, 700 + luck.random() * 500, 1), 200 + i * 110)
    }
    const weight = grams > 999 ? `${(grams / 1000).toFixed(1)} kilos` : `${grams} grams`
    say(
      fish === 1
        ? `A carp, white as a plate, without eyes. ${
          weight[0].toUpperCase() + weight.slice(1)
        }. It has never needed them.`
        : big
        ? `${weight[0].toUpperCase() + weight.slice(1)}. The biggest so far.${
          grams > 2600 ? ' Enough for two meals.' : ''
        }`
        : [`A pale one, ${weight}.`, `${weight[0].toUpperCase() + weight.slice(1)}. It looks past you, politely.`,
          `Another. ${weight[0].toUpperCase() + weight.slice(1)}.`][fish % 3],
      6
    )
    game.store()
  }

  update(dt) {
    const game = this.game
    const renderer = game.renderer
    const origin = renderer.origin
    const camera = renderer.camera
    const audio = game.audio
    const cast = this.on
    for (const mesh of this.ring) {
      mesh.time += dt
      mesh.visible = mesh.time < 1.6
      if (mesh.visible) {
        mesh.position.set(mesh.pos[0] - origin[0], mesh.pos[1] + .004, mesh.pos[2] - origin[2])
        const pull = .04 + mesh.time * .42 * mesh.size
        mesh.scale.set(pull, Math.max(.02, .5 * (1 - mesh.time / 1.6)), pull)
      }
    }
    if (cast) {
      const pos = game.player.pos
      cast.time += dt
      cast.dip = Math.max(0, cast.dip - dt)
      if (Math.hypot(pos[0] - cast.from[0], pos[2] - cast.from[2]) > 1.2 || game.sit || game.arms.inHand) {
        this.on = null
        this.ripple(cast.pos)
      } else if (cast.state === 'fly') {
        if (cast.time > .55) {
          cast.state = 'wait'
          cast.time = 0
          this.ripple(cast.pos)
          audio.noise(cast.pos, .2, .1, 900, 1.2, 'bandpass', .6, .002, 500)
          audio.tone(cast.pos, .12, .12, 420, 900, 'sine', .6, .004)
        }
      } else if (cast.state === 'wait' && cast.time > cast.next) {
        if (cast.nods-- > 0) {
          cast.dip = .32
          cast.next = cast.time + .7 + luck.random() * 2.4
          this.ripple(cast.pos, .5)
          audio.tone(cast.pos, .1, .07, 700, 1100, 'sine', .5, .003)
        } else {
          cast.state = 'bite'
          cast.time = 0
          this.ripple(cast.pos, 1.5)
          audio.tone(cast.pos, .3, .16, 260, 620, 'sine', .7, .004)
          audio.noise(cast.pos, .24, .22, 700, 1, 'lowpass', .5, .004, 260)
          navigator.vibrate?.(60)
        }
      } else if (cast.state === 'bite' && cast.time > 1.9) {
        cast.state = 'wait'
        cast.time = 0
        cast.next = 9 + luck.random() * 20
        cast.nods = luck.random() * 3 | 0
        game.ui.say('It let go.', 3)
      }
    }
    const on = this.on
    this.up += ((on ? 1 : 0) - this.up) * Math.min(1, dt * 6)
    this.rod.visible = this.up > .03
    this.float.visible = this.line.visible = !!on
    if (!this.rod.visible) return
    const pull = on?.state === 'bite' ? .1 + .05 * Math.sin(on.time * 31) : on?.dip > 0 ? .035 : 0
    const whip = on?.state === 'fly' ? Math.sin(Math.min(1, on.time / .5) * Math.PI) * .7 : 0
    const tall = camera.aspect < 1
    this.rod.position.copy(camera.position).add(
      new VEC3(tall ? .11 : .2, -.24 - (1 - this.up) * .4, -.34).applyQuaternion(camera.quaternion)
    )
    this.rod.quaternion.copy(camera.quaternion).multiply(
      new Quat().setFromEuler(
        new Euler(.3 + whip - pull - camera.rotation.x * .75 + Math.sin(renderer.time * .9) * .006, tall ? .08 : .13, 0,
          'YXZ')
      )
    )
    if (!on) return
    const tip = new VEC3(0, .012, -1.5).applyQuaternion(this.rod.quaternion).add(this.rod.position)
    const flight = on.state === 'fly' ? Math.min(1, on.time / .55) : 1
    const float = this.float
    const sink = on.state === 'bite'
      ? -.07 - .03 * Math.sin(on.time * 23)
      : on.dip > 0
      ? -.022 * Math.sin(on.dip / .32 * Math.PI)
      : Math.sin(renderer.time * 1.7) * .003
    // a mesh looks along +z
    float.scale.setScalar(1.5)
    float.position.set(on.pos[0] - origin[0], on.pos[1] + sink, on.pos[2] - origin[2])
    if (flight < 1) {
      float.position.lerpVectors(tip, float.position.clone(), flight).add(
        new VEC3(0, Math.sin(flight * Math.PI) * .5, 0)
      )
    }
    float.rotation.set(Math.sin(renderer.time * 1.1) * .12, 0,
      Math.cos(renderer.time * .8) * .12 + (on.state === 'bite' ? .5 : 0))
    const line = this.line
    const position = float.position.clone().add(new VEC3(0, .07, 0))
    line.position.copy(tip)
    line.lookAt(position)
    line.scale.set(1, 1, tip.distanceTo(position))
  }
}
