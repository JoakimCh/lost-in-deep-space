// What a body does besides being hungry: it needs to go, it gets drunk, it gets ill, it falls asleep where it stands.
// Always from something he did, always with a warning first.
// save.pee, save.poo 0-100. save.soil: 1 wet, 2 worse, since save.soilAt. save.ill {kind, sickness 0-100, mild, cure}.
// save.drunk 0-100. Messes go away by themselves and are never saved.
import { Mesh } from '../lib/things.js'
import { MATERIAL } from '../ship/geo.js'
import { coldRoom } from '../ship/plan.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { touch } from './crawl.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('body')
const { CERAMIC, TIMBER } = MATERIAL
const TAU = Math.PI * 2
const CLEAN = { rust: 0, grow: 0 }
const pick = list => luck.pick(list)
const clamp = v => Math.max(0, Math.min(100, v))
// seconds: how long he can hold it, how long a mess lies there, how long he stays on his feet with no rest left
const HOLD = 100
const STAY = 480
const FASTEN = 45

const TURD = ['That’s a nice big turd.', 'I made that!', 'I thought it was bigger.', 'It has a certain presence.',
  'Two hundred years of engineering, and then this.', 'Still warm. You check so that nobody else has to.',
  'You feel lighter. The deck feels heavier.', 'If somebody else is aboard, they will know about you now.',
  'Not your best. Not your worst.', 'You look around to see if anybody saw. You are almost disappointed.']

const STUCK = ['You put a stick in it. It stands. You step back and look at it the way people look at flags.',
  'You put a stick in it. You claim this deck.', 'You put a stick in it. Nobody can say you left no mark.']
const PLANTED = ['It is still standing.', 'A small monument. No inscription.', 'The stick was a good idea.']
const PUDDLE = ['You did that.', 'It has found the lowest part of the floor. Water always does.',
  'It could be a leak. It is not a leak.']
const SICK = ['There was more in you than you ate.', 'You recognise some of it.']
const RISK = { rat: .3, fish: .16, can: .05, algae: .06, toilet: .16 }
const RATE = { gut: 3.6, dirty: 3.6, amoeba: 4.2, venom: 11 }

const FEEL = {
  gut: ['Your stomach turns over, slowly, like something in deep water.', 'You are sweating, and you are cold.'],
  dirty: ['You have a fever. It smells of what you are wearing.', 'Your skin itches where the cloth is stiff.'],
  amoeba: ['There is a headache behind your left eye. It feels as if it is looking for something.',
    'You forget the word for door. Then it comes back.', 'You smell oranges. There are no oranges.'],
  venom: ['The bite has gone dark round the edges.', 'You can feel your heart in your fingers.',
    'Your hand shakes. You tell it to stop, and it does not.']
}

const NAME = { gut: 'Food poisoning', dirty: 'An infection', amoeba: 'A fever, and a headache that moves',
  venom: 'Spider venom' }

export class Body {
  constructor(game) {
    this.game = game
    this.list = []
    this.hold = 0
    this.thick = 0
    this.next = 70
    this.up = 0
  }

  // ---- needing to go
  relieve(what, where) {
    const game = this.game
    const save = game.save
    const audio = game.audio
    if (what === 'pee') return game.stream.start(where)
    const many = game.tally(what)
    save.poo = 0
    audio.tone(null, .07, .34, 92, 58, 'sawtooth', .03, .06)
    after(() => audio.noise(null, .06, .12, 400, .8, 'lowpass', .1, .01), 620)
    if (where) {
      return game.ui.say(
        pick(['You sit there longer than you need to. It is the safest you have felt all day.',
          'There is no paper. There is a manual. There was a manual.', 'You feel like a new man, and a lighter one.']),
        6
      )
    }
    after(() => this.drop('turd'), 500)
    game.ui.say(
      many === 1
        ? 'You look left. You look right. Then you do what has to be done.'
        : pick(['Better.', 'Nobody will ever know. Everybody would understand.',
          'You are the only animal on this deck that feels bad about it.']),
      5
    )
  }

  accident() {
    const game = this.game
    const save = game.save
    const big = save.poo >= 100
    save.soil = Math.max(save.soil || 0, big ? 2 : 1)
    save.soilAt = save.hours
    if (big) {
      save.poo = 0
    } else {
      this.drop('puddle')
    }
    save.pee = 0
    this.hold = 0
    game.tally('accident')
    game.audio.tone(null, .08, .5, 88, 50, 'sawtooth', .03, .1)
    game.ui.say(
      big
        ? 'You shit your pants. Find new clothes, or you’ll get sick.'
        : 'You wet yourself. It is warm for a moment, and then it is not.\nFind dry clothes.',
      8
    )
  }

  // what he can do about it right here
  here() {
    const save = this.game.save
    const player = this.game.player
    const need = Math.max(save.pee || 0, save.poo || 0)
    if (!(need >= 100 || player.crouch && (need > 60 || save.pee > 45)) || player.swim || player.onLadder ||
      this.game.sit)
    {
      return null
    }
    const what = (save.poo || 0) >= (save.pee || 0) ? 'poo' : 'pee'
    return { label: what === 'poo' ? 'Poop right here' : 'Pee right here', sub: 'A toilet would be better',
      act: () => this.relieve(what) }
  }

  toilet(mark, pos) {
    const save = this.game.save
    const what = (save.poo || 0) > 35 && (save.poo || 0) >= (save.pee || 0)
      ? 'poo'
      : (save.pee || 0) > 30
      ? 'pee'
      : null
    return what && { label: 'Use the toilet', sub: what === 'poo' ? 'Sit down' : 'Aim with your eyes', act: () => {
      if (what === 'pee') return this.relieve(what, this.game.parts.lid(mark, pos))
      mark.left = 0
      mark.used = 1
      this.relieve(what, 1)
      save.pee = 0
    } }
  }

  // ---- on the floor
  drop(kind, on, radius, room, tint) { // on: where, if it is not right in front of him
    const game = this.game
    const nearRoom = room || game.world.rooms.get(game.world.current?.id)
    const pos = game.player.pos
    const up = on ? .1 : .5
    if (!nearRoom || nearRoom.wet || game.dead) return
    const center = game.player.dir()
    const distance = Math.hypot(center[0], center[2]) || 1
    const at = on || [pos[0] + center[0] / distance * .5, pos[1], pos[2] + center[2] / distance * .5]
    const origin = [at[0] - nearRoom.origin[0], at[1] - nearRoom.origin[1] + up, at[2] - nearRoom.origin[2]]
    const holes = touch(nearRoom, origin, [0, -1, 0], 1.2)
    if (!holes) return
    const y = at[1] + up - holes[0]
    const geo = start(349 + this.list.length)
    let mesh
    if (kind === 'turd') {
      this.turd(geo)
    } else {
      this.pool(geo, nearRoom, holes, origin, tint || (kind === 'sick' ? [1.15, .95, .45] : [1.25, 1.12, .5]),
        kind === 'sick' ? .24 : radius || .34)
    }
    if (kind === 'sick') {
      for (let i = 0; i < 9; i++) {
        const angle = i * 2.4
        const width = .03 + i * .017
        geo.set(CERAMIC, i % 3 ? [.5, .34, .12] : [.55, .2, .1], { ...CLEAN, variant: 2 }).blob(
          Math.cos(angle) * width,
          .006,
          Math.sin(angle) * width,
          .011,
          .006,
          .009,
          8,
          .3
        )
      }
    }
    mesh = new Mesh(toGeometry(geo.finish()), game.renderer.surface)
    mesh.rest = [at[0], y, at[2]]
    if (kind === 'turd') mesh.rotation.y = luck.random() * TAU
    game.renderer.scene.add(mesh)
    const mark = { kind, mesh, loaded: nearRoom, worldPos: [at[0], y, at[2]], time: 0, count: 0, ...on && { vol: 0 } }
    this.list.push(mark)
    if (this.list.length > 18) this.away(this.list[0])
    return mark
  }

  turd(geo) { // three turns and a point
    const many = 46
    const points = Array.from({ length: many }, (_, i) => {
      const time = i / (many - 1)
      const angle = time * TAU * 2.6
      const radius = .052 * (1 - time) ** .75
      return [Math.cos(angle) * radius, .02 + time * .062, Math.sin(angle) * radius]
    })
    geo.set(CERAMIC, [.125, .062, .026], { ...CLEAN, variant: 2 }).tube(points,
      time =>
        (.0225 - .012 * time) * Math.min(1, (1 - time) * 9 + .12, time * 14 + .35) * (1 + .06 * Math.sin(time * 60)),
      12, true)
  }

  // a patch of the very floor it lies on, wet, the way leaks do it (ship/leak.js)
  pool(geo, loaded, holes, origin, tint, radius) {
    const geometry = loaded.mesh.geometry
    const indices = geometry.index.array
    const i = holes[3]
    const points = geometry.attributes.position.array
    const uvs = geometry.attributes.uv.array
    const colors = geometry.attributes.color.array
    const layers = geometry.attributes.mat.array
    const v = [0, 1, 2].map(age => indices[i + age])
    const [first, second, third] = v.map(j => [points[j * 3], points[j * 3 + 2]])
    const [ua, ub, uc] = v.map(j => [uvs[j * 2], uvs[j * 2 + 1]])
    const determinant = (second[0] - first[0]) * (third[1] - first[1]) - (third[0] - first[0]) * (second[1] - first[1])
    const uvAt = (x, z) => {
      const share = ((x - first[0]) * (third[1] - first[1]) - (third[0] - first[0]) * (z - first[1])) / determinant
      const time = ((second[0] - first[0]) * (z - first[1]) - (x - first[0]) * (second[1] - first[1])) / determinant
      return [0, 1].map(age => ua[age] + (ub[age] - ua[age]) * share + (uc[age] - ua[age]) * time)
    }
    const phase0 = luck.random() * 6
    const phase1 = luck.random() * 6
    geo.set(CERAMIC, tint, CLEAN).sheet(28, 5, (u, v) => {
      const time = -u * TAU
      const edge = v * radius * (1 + .2 * Math.sin(2 * time + phase0) + .13 * Math.sin(3 * time + phase1))
      return [Math.sin(time) * edge, .005, Math.cos(time) * edge]
    })
    for (let j = 0; j < geo.vertexCount; j++) {
      const v1 = geo.uv[j * 2 + 1]
      const words = uvAt(origin[0] + geo.pos[j * 3], origin[2] + geo.pos[j * 3 + 2])
      for (let index = 0; index < 3; index++) {
        geo.col[j * 4 + index] = Math.min(255,
          colors[v[0] * 4 + index] * (1 + (tint[index] - 1) * Math.min(1, (1 - v1) / .3)))
      }
      geo.col[j * 4 + 3] = 255 * Math.max(0, (v1 - .76) / .24)
      geo.uv[j * 2] = words[0]
      geo.uv[j * 2 + 1] = words[1]
      geo.nor[j * 4] = geo.nor[j * 4 + 2] = 0
      geo.nor[j * 4 + 1] = 127
      for (let index = 0; index < 4; index++) geo.mat[j * 4 + index] = layers[v[0] * 4 + index]
    }
  }

  away(mark) {
    this.game.renderer.scene.remove(mark.mesh)
    mark.mesh.geometry.dispose()
    if (mark.stick) this.game.renderer.scene.remove(mark.stick)
    this.list = this.list.filter(value => value !== mark)
  }

  poke(mark) {
    const geo = start(350)
    geo.set(TIMBER, [1.1, .85, .6], CLEAN).tube([[0, .03, 0], [.006, .14, .004], [-.004, .27, .012], [.01, .4, .006]],
      time => .0065 - time * .0018, 7, true).tube([[-.002, .25, .01], [-.035, .31, .02]], .003, 6, true)
    mark.stick = new Mesh(this.stickGeo ||= toGeometry(geo.finish()), this.game.renderer.surface)
    mark.stick.rest = mark.worldPos
    mark.stick.rotation.set(.12, luck.random() * 6, .1)
    this.game.renderer.scene.add(mark.stick)
    this.game.audio.noise(mark.worldPos, .08, .12, 500, 1, 'lowpass', .1, .02)
    this.game.ui.say(STUCK[(this.game.tally('stick') - 1) % STUCK.length], 6)
  }

  see(see) {
    const game = this.game
    for (const mark of this.list) {
      const look = done => () => {
        const many = game.save.felt['at_' + mark.kind] = (game.save.felt['at_' + mark.kind] || 0) + 1
        mark.count++
        game.ui.say(done[(many - 1) % done.length], 5)
      }
      if (mark.kind === 'turd') {
        see([mark.worldPos[0], mark.worldPos[1] + .04, mark.worldPos[2]], 2.3, .22, () =>
          mark.stick
            ? { label: 'Turd, with stick', act: look(PLANTED) }
            : mark.count && (mark.count + mark.loaded.room.seed) % 2
            ? { label: 'Put a stick in it', act: () => this.poke(mark) }
            : { label: 'Turd', sub: 'Yours', facing: look(TURD) })
      } else {
        see(mark.worldPos, 2.2, .3,
          () => ({ label: mark.kind === 'sick' ? 'Vomit' : 'Puddle', sub: 'Yours',
            facing: look(mark.kind === 'sick' ? SICK : PUDDLE) }))
      }
    }
  }

  // ---- ill
  catch(kind, mild) {
    const save = this.game.save
    if (save.safe || save.ill && (save.ill.kind === kind || RATE[save.ill.kind] >= RATE[kind])) return
    save.ill = { kind, sickness: 3, mild: mild ? 1 : 0 }
  }

  // about every second time it passes by itself
  ate(kind) {
    if (luck.chance(RISK[kind] || 0)) this.catch('gut', luck.chance(.55))
  }
  bitten() {
    if (luck.chance(.5)) this.catch('venom')
  }

  cure(kind) { // kind: what he took
    const game = this.game
    const save = game.save
    const ill = save.ill
    if (kind === 'pills') {
      if (!ill) {
        return game.ui.say('You are not ill. You swallow them anyway. Now you are a little ill.')
      }
      if (ill.kind === 'venom') {
        return game.ui.say('They do nothing against venom. A med kit would.', 6)
      }
      ill.cure = 1
      return game.ui.say('Antibiotics. Best before a date that means nothing any more.\nGive them a few hours.', 7)
    }
    if (kind === 'meds' && ill?.kind === 'venom') {
      ill.cure = 1
      game.ui.say('There is an antivenom in the lid, under a picture of the animal. The picture is too small.', 8)
    }
  }

  puke() {
    const game = this.game
    const save = game.save
    const audio = game.audio
    for (const [index, pitch] of [[0, 500], [260, 340], [900, 460]]) {
      after(() => {
        audio.noise(null, .2, .3, pitch, 1.1, 'bandpass', .1, .04, pitch * .5)
        audio.tone(null, .05, .28, 130, 82, 'sawtooth', .05, .06)
      }, index)
    }
    game.shake = Math.max(game.shake, .5)
    game.player.pitch = Math.max(-1.1, game.player.pitch - .5)
    save.food = clamp(save.food - 10)
    save.water = clamp(save.water - 9)
    game.tally('puke')
    after(() => this.drop('sick'), 500)
    game.ui.say(
      pick(['You throw up. It takes its time.', 'Up it comes.',
        'You hold on to the wall, and the wall holds on to you.']),
      5
    )
  }

  drink() {
    const game = this.game
    const save = game.save
    game.booze.bottle()
    save.drunk = clamp((save.drunk || 0) + 34)
    const many = game.tally('booze')
    game.ui.say(
      save.drunk > 90
        ? 'That was one too many. The one before it was, too.'
        : pick(['It tastes of paint and plums. It is warm all the way down.',
          'You raise it to the captain. Whoever it was.',
          many > 2 ? 'You know this label by now.' : 'It burns, and then it is kind.']),
      6
    )
  }

  collapse(why) { // he sleeps where he falls. What is near may find him
    const game = this.game
    const save = game.save
    const world = game.world
    if (game.paused || game.dead) return
    if (game.player.swim) return game.death.go('drown')
    const cold = world.current && coldRoom(world.current)
    const pos = game.player.pos
    const near = game.walkers.list.some(walker =>
      walker.state !== 'dead' && Math.hypot(walker.pos[0] - pos[0], walker.pos[1] - pos[1], walker.pos[2] - pos[2]) < 15
    )
    game.paused = true
    game.fadeTo = 1
    game.audio.thud(null)
    game.tally('faint')
    if (why === 'drunk') save.felt.blotto = 1
    this.up = 0
    game.ui.say(
      why === 'drunk' ? 'The floor comes up to meet you, like an old friend.' : 'Your legs decide without you.',
      3
    )
    after(() => {
      game.paused = false
      if (near && !save.safe && luck.chance(.6)) {
        save.health = 0
        game.death.struck('walker')
        return game.death.go('walker')
      }
      save.hours += 3
      save.rest = Math.max(save.rest, 36)
      save.drunk = clamp((save.drunk || 0) - 45)
      save.food = clamp(save.food - 8)
      save.water = clamp(save.water - (why === 'drunk' ? 22 : 10))
      save.warmth = Math.max(cold ? 0 : 12, save.warmth - (cold ? 70 : 28))
      save.health = Math.max(6, save.health - 5)
      game.store()
      game.fadeTo = 0
      game.ui.say(
        why === 'drunk'
          ? pick(['You wake up on the floor. Your tongue has been replaced with a carpet.',
            'You wake up. The ship is much too loud, and it is not making a sound.'])
          : pick(['You wake up on the floor with the pattern of the deck in your cheek. You are cold through.',
            'You wake up where you fell. A rat is sitting on your chest. It leaves without hurry.',
            'You wake up on the floor. Your boots stand beside you, neatly. You do not remember taking them off.']),
        8
      )
    }, 3200)
  }

  update(dt, bath, chill) {
    const game = this.game
    const save = game.save
    const cur = game.world.current
    const hours = save.hours
    const hoursPassed = this.lastHour === undefined ? 0 : Math.min(12, Math.max(0, hours - this.lastHour))
    this.lastHour = hours
    const eat = Math.max(0, save.food - (this.lastFood ?? save.food))
    const wet = Math.max(0, save.water - (this.lastWater ?? save.water))
    this.lastFood = save.food
    this.lastWater = save.water
    const pee = save.pee || 0
    const poo = save.poo || 0
    save.pee = Math.min(100, pee + hoursPassed * 2 + (wet > 1.5 ? wet * .34 : 0))
    save.poo = Math.min(100, poo + hoursPassed * .8 + (eat > 1.5 ? eat * .34 : 0))
    if (pee < 78 && save.pee >= 78 && save.pee < 100) {
      game.ui.say('You need to pee. Not now. Soon.', 5)
    }
    if (poo < 80 && save.poo >= 80 && save.poo < 100) {
      game.ui.say(pick(['Your stomach speaks. It is not hunger.', 'You need to poop. There is time. Not a lot.']), 5)
    }
    if (save.pee >= 100 || save.poo >= 100) {
      if (!this.hold) {
        this.hold = HOLD
        game.ui.say(save.poo >= 100 ? 'You need a toilet. Now.' : 'You really have to pee now.', 5)
      }
      this.hold -= dt
      save.hold = Math.max(.6, this.hold / HOLD * 44)
      if (this.hold <= 0) this.accident()
    } else {
      this.hold = 0
      delete save.hold
    }
    if (save.soil) {
      const soiledFor = hours - save.soilAt
      if (bath > .5 || chill > .6) {
        save.soil = 0
        game.ui.say('The water takes it. You decide not to think about where.', 6)
      } else if (soiledFor > (save.soil > 1 ? 9 : 20)) {
        save.soilAt = hours
        this.catch('dirty')
      } else if (save.soil > 1 && soiledFor > 6 && !save.felt.stink) {
        save.felt.stink = 1
        game.ui.say('You can smell yourself round corners now. This is how people get sick.', 6)
      }
    }
    if (bath && game.renderer.env.under > .5 && ['green', 'foul'].includes(game.world.rooms.get(cur?.id)?.cond) &&
      hours > (save.gulped || -9) + 4)
    {
      save.gulped = hours
      game.ui.say('You swallow a mouthful. It is warm, and it is not only water.', 5)
      if (luck.chance(.4)) this.catch('amoeba')
    }
    const ill = save.ill
    if (ill) {
      ill.sickness += hoursPassed * (ill.cure ? -16 : ill.back ? -4 : RATE[ill.kind])
      if (ill.mild && ill.sickness > 42) ill.back = 1
      if (ill.sickness <= 0) {
        save.ill = null
        game.tally('well')
        game.ui.say(
          pick(['You are hungry, and nothing hurts. You had forgotten what that is like.',
            'The fever is gone. You left it somewhere on this deck.']),
          6
        )
      } else if (ill.sickness >= 100) {
        save.health = 0
        return game.death.go(ill.kind)
      } else if (ill.sickness > 78 && !ill.last && !ill.cure) {
        ill.last = 1
        game.ui.say(
          ill.kind === 'venom'
            ? 'You cannot feel your legs. A med kit, now, or not at all.'
            : 'You are burning. Find medicine now. There may not be a later.',
          8
        )
      }
    }
    if (save.drunk) {
      save.drunk = Math.max(0, save.drunk - hoursPassed * 13)
      if (save.drunk > 97) {
        this.collapse('drunk')
        save.drunk = Math.min(save.drunk, 90)
      }
    }
    if ((this.next -= dt) < 0) {
      this.next = 75 + luck.random() * 110
      if (ill && !ill.cure && ill.sickness > 14) {
        if ((ill.kind === 'gut' || ill.sickness > 60) && luck.chance(.55) && !game.player.swim) {
          this.puke()
        } else {
          game.ui.say(pick(FEEL[ill.kind]), 5)
        }
      } else if (save.drunk > 62 && !game.player.swim) this.puke()
    }
    if (save.rest < 6 && !this.tired) {
      this.tired = 1
      game.ui.say('Your eyes close by themselves. Lie down somewhere, or you will do it where you stand.', 8)
    }
    if (save.rest > 25) this.tired = 0
    if (save.rest <= .4) {
      this.up += dt
      if (this.up > FASTEN) this.collapse('tired')
    } else {
      this.up = 0
    }
    if ((save.drunk || 0) > 12) {
      game.player.yaw += Math.sin(game.elapsed * .9) * Math.sin(game.elapsed * .37 + 1) * dt * .0042 * save.drunk
    }
  }

  look(cam, dt) { // the picture sways when he does; what is on the floor stays where the ship is
    const game = this.game
    const save = game.save
    const origin = game.renderer.origin
    for (const mark of [...this.list]) {
      if (!game.paused) mark.time += dt
      if (mark.time > STAY || game.world.rooms.get(mark.loaded.id) !== mark.loaded) {
        this.away(mark)
        continue
      }
      const age = mark.vol === undefined
        ? Math.min(1, mark.time / 1.3, (STAY - mark.time) / 8)
        : Math.min((STAY - mark.time) / 8,
          mark.z = (mark.z || 0) + (Math.min(1, Math.sqrt(mark.vol / 26)) - (mark.z || 0)) * Math.min(1, dt * 3))
      const visible = game.world.visible.has(mark.loaded.id)
      mark.mesh.visible = visible
      mark.mesh.position.set(mark.worldPos[0] - origin[0], mark.worldPos[1] +
        (mark.kind === 'turd' ? 0 : .001 + (mark.number ||= this.number = ((this.number || 0) + 1) % 12) * .0004),
        mark.worldPos[2] - origin[2])
      const z = mark.kind === 'turd'
        ? Math.min(1, (STAY - mark.time) / 8)
        : (mark.vol === undefined ? .25 : .13) + (mark.vol === undefined ? .75 : .87) * age
      mark.mesh.scale.set(z, mark.kind === 'turd' ? z : 1, z)
      if (mark.stick) {
        mark.stick.visible = visible
        mark.stick.position.copy(mark.mesh.position)
      }
    }
    if (game.dead) return
    const alpha = Math.min(1,
      (save.drunk || 0) / 80 + (save.ill && save.ill.sickness > 40 ? (save.ill.sickness - 40) / 130 : 0) +
        this.up / FASTEN * .6)
    this.tilt = (this.tilt || 0) + (alpha - (this.tilt || 0)) * Math.min(1, dt)
    if (this.tilt > .02) {
      const elapsed = game.elapsed
      cam.rotation.z += Math.sin(elapsed * .8) * .075 * this.tilt
      cam.rotation.x += Math.sin(elapsed * .61 + 2) * .03 * this.tilt
      cam.updateMatrixWorld()
    }
  }

  get state() {
    const save = this.game.save
    const done = []
    if (save.pee > 60) done.push('You need to pee')
    if (save.poo > 60) done.push('You need to poop')
    done.push(...this.game.booze.state)
    if (save.soil) done.push(save.soil > 1 ? 'Your trousers are ruined' : 'Your trousers are wet')
    if (save.drunk > 12) done.push(save.drunk > 60 ? 'Very drunk' : 'Drunk')
    if (save.ill && save.ill.sickness > 10) {
      done.push(
        NAME[save.ill.kind] +
          (save.ill.cure ? ', getting better' : save.ill.back ? ', passing' : save.ill.sickness > 60 ? ', bad' : '')
      )
    }
    return done
  }
}
