// Finches and canaries that got loose in the great gardens and stayed. They sit in the old trees, come down to the path
// to feed, leave when he comes too
// close or makes a noise, and if he sits still on the bench long enough one of them comes to have a look at him. Never
// saved.
import { pose } from '../render/poses.js'
import { MATERIAL } from '../ship/geo.js'
import { inst, start } from './insects.js'
import { Herd } from './fauna.js'
import { luckOf } from '../lib/chance.js'
import { wrap } from '../lib/numbers.js'

const luck = luckOf('birds')

// rig: 1 wing vertex, shoulder x, shoulder z, 2 = leg. a: wing beat, flying (0 sits with folded wings, 1 flies), size,
// how far it bends down to peck
const POSE = pose(`
  fn poseb(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
    var q = p;
    let f = a.y;
    let P = 1. - isN;
    if (r.x > .5 && r.x < 1.5) {
      let s = sign(r.y);
      let o = vec3f(r.y, .046, r.z) * P;
      let l = q - o;
      let t = sin(a.x) * .95 + .12;
      let d = l.x * s;
      let fly = vec3f(s * (d * cos(t) - l.y * sin(t)), d * sin(t) + l.y * cos(t), l.z);
      let fold = vec3f(s * (l.y + (.0085 - d * .1) * P), l.z * .5 + .006 * P - d * .1, -d * .8 + l.z * .15);
      q = o + mix(fold, fly, f);
    } else if (r.x > 1.5) {
      q = mix(q, vec3f(q.x, .024 + (q.y - .024) * .3, q.z - .03), f * P);
    } else {
      let e = a.w * .9 * (1. - f);
      let y = q.y - .03 * P;
      q = vec3f(q.x, y * cos(e) - q.z * sin(e) + .03 * P, y * sin(e) + q.z * cos(e));
    }
    let c = cos(ip.w);
    let s = sin(ip.w);
    q = vec3f(q.x * c + q.z * s, q.y, q.z * c - q.x * s);
    return q * mix(a.z, 1., isN) + ip.xyz * P;
  }
`)

function bird(back, belly, wing, beak) {
  const geo = start(383)
  const rig = []
  const clean = { rust: 0, grow: 0 }
  geo.set(MATERIAL.FUR, back, clean).blob(0, .046, -.004, .021, .021, .036, 12, 0).blob(0, .072, .027, .0155, .0155,
    .0165, 11, 0)
  geo.set(MATERIAL.FUR, belly, clean).blob(0, .04, .003, .0195, .0185, .031, 11, 0).blob(0, .067, .031, .0135, .012,
    .0145, 9, 0)
  geo.set(MATERIAL.FUR, wing, clean)
  for (const side of [-1, 1]) {
    geo.leaf([side * .003, .048, -.034], [side * .1, -.12, -1], .046, .013, 0, 3, 0)
  }
  geo.set(MATERIAL.CERAMIC, beak, clean).cyl([0, .07, .041], [0, .068, .053], .005, .0006, 7)
  geo.set(MATERIAL.CERAMIC, [.02, .02, .02], { ...clean, variant: 2 })
  for (const side of [-1, 1]) geo.blob(side * .0128, .075, .034, .0026, .0028, .0028, 6, 0)
  for (let i = 0; i < geo.vertexCount; i++) {
    for (let index = 0; index < 4; index++) rig[i * 4 + index] = 0
  }
  let vertexStart = geo.vertexCount
  geo.set(MATERIAL.CERAMIC, [.5, .3, .24], clean)
  for (const side of [-1, 1]) {
    geo.cyl([side * .008, .03, 0], [side * .009, .002, .004], .0013, .0011, 4, false)
    for (const index of [-.6, 0, .6]) {
      geo.cyl([side * .009, .002, .004], [side * .009 + Math.sin(index) * .009, .001, .004 + Math.cos(index) * .01],
        .001, .0006, 3, false)
    }
  }
  for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
    rig[firstVertex * 4] = 2
    rig[firstVertex * 4 + 1] = rig[firstVertex * 4 + 2] = rig[firstVertex * 4 + 3] = 0
  }
  for (const side of [-1, 1]) {
    vertexStart = geo.vertexCount
    geo.set(MATERIAL.FUR, wing, clean)
    geo.leaf([side * .016, .046, .008], [side, 0, -.12], .062, .027, 0, 4, 0)
    geo.leaf([side * .016, .047, .004], [side, 0, -.5], .056, .022, 0, 3, 0)
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
      rig[firstVertex * 4] = 1
      rig[firstVertex * 4 + 1] = side * .016
      rig[firstVertex * 4 + 2] = .006
      rig[firstVertex * 4 + 3] = 0
    }
  }
  return inst(geo, rig)
}

const MANY = 9
const pick = perches => luck.pick(perches)

export class Birds {
  constructor(game) {
    this.game = game
    const share = [.4, .7, 1, 1.2][game.renderer.tier.life]
    const count = Math.round(MANY * share)
    this.herds = [
      new Herd(game.renderer, 'b', count, bird([4.2, 3, .5], [4.6, 3.8, 1], [2.6, 1.8, .4], [.95, .55, .35]), POSE),
      new Herd(game.renderer, 'b', count, bird([1.7, 1.05, .68], [3.4, 2.6, 2], [.85, .55, .38], [.95, .28, .12]), POSE)
    ]
    this.still = 0
    this.song = 3
    this.hush = 0
    game.world.listeners.push((event, loaded) => {
      if (event === 'load' && loaded.perch?.length) {
        this.load(loaded)
      } else if (event === 'unload') {
        for (const herd of this.herds) herd.list = herd.list.filter(bird => bird.loaded !== loaded)
      }
    })
  }

  load(loaded) {
    const luck = luckOf('birds here', loaded.room.seed)
    const perches = loaded.perch.map(perch => ({ pos: perch.slice(0, 3).map((v, i) => v + loaded.origin[i]),
      low: perch[3] || 0, by: null })
    )
    for (const [kind, herd] of this.herds.entries()) {
      for (let index = herd.max - herd.list.length; index--;) {
        const perch = luck.pick(perches)
        if (!perch.by) {
          herd.list.push(
            perch.by = { loaded, perches, i: kind, at: perch, pos: [...perch.pos], yaw: luck.random() * 6.28, phase: 0,
              speed: 0, size: .95 + luck.random() * .2, id: 0, time: luck.random() * 12, peck: 0, luck: luck.split() }
          )
        }
      }
    }
  }

  go(bird, perch, fast) {
    if (!perch || perch.by) return
    bird.at.by = null
    if (!perch.once) perch.by = bird
    bird.from = [...bird.pos]
    bird.at = perch
    bird.u = 0
    bird.duration = Math.max(.5, Math.hypot(...perch.pos.map((v, i) => v - bird.pos[i])) / (fast ? 6.5 : 4.2))
    bird.lift = Math.min(1.6, bird.duration * .45)
    bird.id = 0
    const distance = Math.hypot(bird.pos[0] - this.game.player.pos[0], bird.pos[2] - this.game.player.pos[2])
    if (distance < 9) {
      for (let i = 0; i < 5; i++) {
        this.game.audio.noise(bird.pos, .05 * (1 - distance / 10), .03, 900 + i * 90, 1.2, 'bandpass', .2, .004, 600)
      }
    }
  }

  call(bird) {
    const audio = this.game.audio
    const pitch = (bird.i ? 3100 : 3700) + bird.size * 400
    const pos = [...bird.pos]
    if (bird.i) {
      for (let i = 0, count = 2 + bird.luck.random() * 4 | 0; i < count; i++) {
        audio.tone(pos, .035, .05, pitch * 1.25, pitch * .85, 'sine', .55, .006, i * .16)
      }
    } else {
      let time = 0
      for (const [count, first, amount] of [[2, 1, .17], [7 + bird.luck.random() * 6 | 0, 1.22, .055], [3, .82, .12]]) {
        for (let i = 0; i < count; i++) {
          audio.tone(pos, .032, amount * .7, pitch * first, pitch * first * (i & 1 ? 1.12 : .94), 'sine', .6, .008,
            time)
          time += amount
        }
      }
    }
  }

  update(dt) {
    const game = this.game
    const spot = game.player.pos
    const world = game.world
    const near = this.herds.flatMap(herd => herd.list)
    if (!near.length) {
      for (const herd of this.herds) {
        if (herd.mesh.visible) herd.sync(game.renderer.origin)
      }
      return
    }
    if (!dt) return
    const loud = game.uproar > 0 || game.brood.danger > 0
    const loaded = near[0].loaded
    const here = world.current?.id === loaded.id
    this.still = game.player.moving > .1 && !game.sit ? 0 : this.still + dt
    this.hush = loud ? 12 : this.hush - dt
    const fear = loud
      ? 14
      : game.sit
      ? .35
      : game.player.moving > 2.5
      ? 4.2
      : game.player.crouch || this.still > 5
      ? 1.3
      : 2.7
    const wet = game.rain.strength > .2
    if (here && !game.save.felt.birds &&
      near.some(bird => Math.hypot(bird.pos[0] - spot[0], bird.pos[2] - spot[2]) < 9))
    {
      game.save.felt.birds = 1
      game.ui.say('Birds. Small, and perfectly at home. Nobody has told them that this is not a forest.', 8)
    }
    if (here && game.sit?.use.what === 'gardenseat' && this.still > 14 && !this.guest && this.hush < 0) {
      const use = game.sit.use
      const yaw = game.player.yaw
      const guest = near.filter(bird =>
        bird.u === undefined
      ).sort((one, other) =>
        Math.hypot(one.pos[0] - spot[0], one.pos[2] - spot[2]) -
        Math.hypot(other.pos[0] - spot[0], other.pos[2] - spot[2])
      )[0]
      const cosine = Math.cos(yaw)
      const sine = Math.sin(yaw)
      const pos = [use.worldPos[0] + cosine * .4 - sine * .1, use.worldPos[1] - .11,
        use.worldPos[2] - sine * .4 - cosine * .1]
      if (guest) {
        this.go(guest, { pos, once: 1, low: 2 })
        this.guest = guest
        guest.look = 0
      }
    }
    if (!game.sit && this.guest) {
      if (this.guest.u === undefined) this.guest.time = 0
      this.guest = null
    }
    for (const bird of near) {
      // in the air
      const dx = spot[0] - bird.pos[0]
      const dz = spot[2] - bird.pos[2]
      const distance = Math.hypot(dx, dz, (spot[1] + .8 - bird.pos[1]) * .7)
      if (bird.u !== undefined) {
        bird.u += dt / bird.duration
        const u = Math.min(1, bird.u)
        const eased = u * u * (3 - 2 * u)
        const pos = bird.at.pos
        const y = Math.atan2(pos[0] - bird.from[0], pos[2] - bird.from[2]) - bird.yaw
        bird.yaw += wrap(y) * Math.min(1, dt * 9)
        bird.phase += dt * 62
        const beat = Math.sin(bird.u * bird.duration * 7) > -.45 || u > .8
        if (!beat) bird.phase = Math.round(bird.phase / 6.283) * 6.283
        for (let i = 0; i < 3; i++) bird.pos[i] = bird.from[i] + (pos[i] - bird.from[i]) * eased
        bird.pos[1] += Math.sin(u * 3.1416) * bird.lift
        bird.speed = .5 * Math.min(1, u * 8, (1 - u) * 9)
        if (u >= 1) {
          bird.u = undefined
          bird.speed = 0
          bird.pos = [...pos]
          bird.time = bird.at.low ? 3 + luck.random() * 9 : 6 + luck.random() * 26
        }
        continue
      }
      if (distance < fear && !(bird === this.guest && !loud) || (bird.time -= dt) < 0 && bird !== this.guest) {
        const free = bird.perches.filter(perch =>
          !perch.by && Math.hypot(perch.pos[0] - spot[0], perch.pos[2] - spot[2]) > (distance < fear ? 5 : 2.5)
        )
        const low = free.filter(perch => perch.low)
        const highPerches = free.filter(perch => !perch.low)
        this.go(bird,
          pick(distance >= fear && !wet && this.hush < 0 && luck.chance(.5) && low.length ? low : highPerches),
          distance < fear)
        if (bird.u === undefined) bird.time = 1
        continue
      }
      if (bird === this.guest) {
        bird.look += dt
        const yaw = Math.atan2(dx, dz) + (Math.floor(bird.look / 1.7) & 1 ? .9 : -.9)
        bird.yaw = yaw
        bird.id = 0
        if (bird.look > 2 && !game.save.felt.bird) {
          game.save.felt.bird = 1
          game.ui.say('It looks at you with one eye, then with the other. You try to breathe as little as possible.', 9)
        }
        if (bird.look > 25) {
          this.guest = {}
          bird.time = 0
        }
        continue
      }
      if ((bird.peck -= dt) < 0) {
        bird.peck = .15 + luck.random() * (bird.at.low ? .7 : 2.6)
        if (bird.at.low && luck.chance(.6)) {
          bird.id = bird.id ? 0 : 1
        } else {
          bird.id = 0
          bird.yaw += (luck.random() - .5) * 1.7
          if (bird.at.low === 1) {
            const pos = [bird.pos[0] + Math.sin(bird.yaw) * .07, bird.pos[1], bird.pos[2] + Math.cos(bird.yaw) * .07]
            if (Math.hypot(pos[0] - bird.at.pos[0], pos[2] - bird.at.pos[2]) < .35) bird.pos = pos
          }
        }
      }
    }
    if ((this.song -= dt) < 0) {
      this.song = 1.2 + luck.random() * (wet ? 14 : 5)
      const bird = pick(near)
      if (this.hush < 0 && bird.u === undefined && Math.hypot(bird.pos[0] - spot[0], bird.pos[2] - spot[2]) < 26) {
        this.call(bird)
      }
    }
    for (const herd of this.herds) herd.sync(game.renderer.origin)
  }
}
