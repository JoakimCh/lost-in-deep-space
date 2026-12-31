// The ship's cats. Strays keep to the room they are met in. The first one he feeds remembers him: it turns up again,
// watches him from a distance, and after the
// third meal it goes where he goes. It walks in his own footsteps (`trail`), so it never needs to find a way. It cannot
// climb ladders and will not get wet: it stays
// behind, and some time later it comes round the corner after all, by ways of its own. It looks at what moves behind
// the walls before he can hear it, and runs from it.
// It cannot be hurt and never starves. What is saved is only { cat: its coat, meals, hour: when it last ate }, never
// where it is.
import { pose } from '../render/poses.js'
import { MATERIAL } from '../ship/geo.js'
import { inst, start } from './insects.js'
import { Herd } from './fauna.js'
import { OPT } from '../ship/core.js'
import { chanceOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'
import { crowd, four } from '../lib/geometry.js'

const luck = luckOf('cats')
const TAU = Math.PI * 2
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle))
const clamp = (v, low, high) => Math.max(low, Math.min(high, v))
const flat = (from, to) => Math.hypot(from[0] - to[0], from[2] - to[2])

// rig: which part (0 trunk, 1 front leg, 2 back leg, 3 tail, 4 head, 5 eye), how far along it, step offset. a: step
// phase, walking 0-1, pose (0 up, 1 sitting, 2 loaf, 3 curled up), where the head looks.
const POSE = pose(`
  fn poseicat(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
    let P = 1. - isN;
    let part = i32(r.x + .5);
    let sit = max(0., 1. - abs(a.z - 1.));
    let down = clamp(a.z - 1., 0., 1.);
    let curl = clamp(a.z - 2., 0., 1.);
    let u = r.y;
    let still = 1. - a.y;
    let sd = sign(p.x);
    let th = .8 * sit;
    let ct = cos(th);
    let st = sin(th);
    var q = p;
    let hip = vec2f(.2, -.13);
    let to = vec2f(.2 - .095 * sit - .15 * down, -.13 + .03 * sit);
    if (part == 0) {
      if (isN < .5) {
        let b = q.yz - hip;
        q = vec3f(q.x * (1. + .025 * still * sin(a.x) + .16 * down), to.x + b.x * ct + b.y * st, to.y + b.y * ct -
          b.x * st);
        q.y += sin(a.x * 2.) * .004 * a.y;
      } else {
        q = vec3f(q.x, q.y * ct + q.z * st, q.z * ct - q.y * st);
      }
    } else if (part == 1) {
      if (isN < .5) {
        let c = sin(a.x + r.z);
        q.z += c * u * .075 * a.y - .045 * sit * (1. - u) - .03 * sit * u + down * u * .02;
        q.x *= 1. - .4 * curl;
        q.y = q.y * (1. + .3 * sit - .68 * down) + max(0., cos(a.x + r.z)) * u * .035 * a.y;
      }
    } else if (part == 2) {
      if (isN < .5) {
        let c = sin(a.x + r.z);
        let f = max(sit, down);
        q.z += c * u * .075 * a.y + (.045 + .1 * u) * f - .02 * down;
        q.x *= 1. + .3 * f - .75 * curl;
        q.y = q.y * (1. - .42 * f) + max(0., cos(a.x + r.z)) * u * .035 * a.y;
      }
    } else if (part == 3) {
      let L = .31;
      let s = max(sit, down);
      let a0 = .75;
      let a1 = .9 - .5 * u;
      let al = a0 + a1 * u;
      let sway = sin(a.x * .5 + u * 2.2) * u;
      let up = vec3f(sway * .05, .245 + (cos(a0) - cos(al)) / a1 * L, -.195 - (sin(al) - sin(a0)) / a1 * L);
      let bt = max(.02, 2.5 * u + sway * .22);
      let lay = vec3f((1. - cos(bt)) / 2.5 * L, .02 + .08 * pow(max(0., 1. - u * 3.6), 2.), to.y - .075 - sin(bt) /
        2.5 * L);
      let ring = vec3f(-.045 * u, .03, -.2 - u * .3);
      let nu = vec3f(p.x, p.y * cos(al), p.y * sin(al));
      let nl = vec3f(p.x * cos(bt), p.y, p.x * sin(bt));
      let nr = vec3f(p.x, p.y, 0.);
      q = mix(mix(nu, nl, s), nr, curl) + P * mix(mix(up, lay, s), ring, curl);
    } else {
      let N = vec3f(0., .325, .205);
      var h = p - N * P;
      if (part == 5) { h = mix(h, h * vec3f(.6, .7, .55), clamp((curl - .5) * 2., 0., 1.) * P); }
      let cy = cos(a.w);
      let sy = sin(a.w);
      h = vec3f(h.x * cy + h.z * sy, h.y, h.z * cy - h.x * sy);
      let b = N.yz - hip;
      q = h + P * vec3f(0., to.x + b.x * ct + b.y * st + .012 * sit - .06 * curl + sin(a.x * 2.) * .003 * a.y,
        to.y + b.y * ct - b.x * st + .01 * sit);
    }
    if (curl > .001) {
      let k = curl / .105;
      let f = select(q.z, clamp(p.z, -.2, .24), isN > .5 && part != 3) * k;
      let c = cos(f);
      let s = sin(f);
      if (isN < .5) {
        q = vec3f((1. - c) / k + q.x * c - curl * .105, q.y, s / k - q.x * s);
      } else {
        q = vec3f(q.x * c + q.z * s, q.y, q.z * c - q.x * s);
      }
    }
    let c = cos(ip.w);
    let s = sin(ip.w);
    return vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x) + ip.xyz * P;
  }
`)

const CLEAN = { rust: 0, grow: 0 }

const soft = (low, high, v) => {
  const time = clamp((v - low) / (high - low), 0, 1)
  return time * time * (3 - 2 * time)
}

const blend = (from, to, share) => from.map((v, i) => v + (to[i] - v) * share)

// Coats: colour of the back, of the stripes, of the belly; white bib and paws; eyes
export const COATS = [
  // brown tabby
  { back: [1.55, 1.3, 1.02], bar: [.42, .34, .27], belly: [2.3, 2, 1.65], white: 0 },
  // ginger with a white bib
  { back: [2.5, 1.32, .55], bar: [1.5, .66, .22], belly: [3.2, 2.4, 1.6], white: 1 },
  // black with white paws
  { back: [.3, .28, .28], bar: [.2, .19, .19], belly: [.36, .33, .32], white: 1 },
  { back: [1.15, 1.2, 1.3], bar: [.66, .7, .78], belly: [1.7, 1.75, 1.8], white: 0 } // grey
]

const BODY = [[-.212, .252, .004, .004], [-.2, .25, .034, .036], [-.165, .243, .054, .06], [-.11, .235, .06, .067], [
  -.04,
  .229,
  .058,
  .068
], [.04, .226, .058, .07], [.1, .234, .056, .072], [.145, .256, .05, .06], [.18, .289, .042, .046], [.208, .316, .034,
  .036]]

const row = v => {
  const count = BODY.length - 1
  const x = clamp(v, 0, 1) * count
  const i = Math.min(count - 1, x | 0)
  const time = x - i
  const bodyAt = key => BODY[clamp(key, 0, count)]
  return [0, 1, 2, 3].map(kind => {
    const start = bodyAt(i - 1)[kind]
    const before = bodyAt(i)[kind]
    const after = bodyAt(i + 1)[kind]
    const distance = bodyAt(i + 2)[kind]
    return before +
      .5 * time *
        (after - start +
          time * (2 * start - 5 * before + 4 * after - distance + time * (3 * (before - after) + distance - start)))
  })
}

function build(otherCoat, low) {
  const coat = COATS[otherCoat]
  const geo = start(520 + otherCoat)
  const rig = []
  const WEIGHTS = [3.9, 3.8, 3.6]
  const fur = (tint = coat.back) => geo.set(MATERIAL.FUR, tint, CLEAN)
  const part = (vertexStart, id, blend) => {
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
      const weights = blend ? blend(firstVertex) : [0, 0]
      rig[firstVertex * 4] = id
      rig[firstVertex * 4 + 1] = weights[0]
      rig[firstVertex * 4 + 2] = weights[1]
    }
  }
  geo.low = low
  // the colour at a place on the body: stripes across the back, light underneath, a bib at the front
  const shadeAt = (x, y, z, cy) => {
    const under = soft(.1, -.75, (y - cy) / .068)
    const bar = soft(.35, .75, Math.sin(z * 88 + Math.sin(z * 31 + Math.abs(x) * 40) * 1.3)) *
      soft(-.55, .1, (y - cy) / .068)
    const spine = soft(.012, .004, Math.abs(x)) * soft(.6, .9, (y - cy) / .068)
    let from = blend(blend(coat.back, coat.bar, Math.max(bar * .85, spine * .8)), coat.belly, under)
    if (coat.white) from = blend(from, WEIGHTS, soft(.1, .17, z) * soft(.55, -.25, (y - cy) / .055))
    return from
  }
  let fromVertex = geo.vertexCount
  fur()
  geo.sheet(low ? 14 : 22, low ? 22 : 40, (u, v) => {
    const [z, y, wide, thick] = row(v)
    const time = u * TAU
    return [Math.cos(time) * wide, y + Math.sin(time) * thick, z]
  }, 1)
  geo.paint(fromVertex, (u, v) => {
    const [z, y, width, height] = row(v)
    const time = u * TAU
    return shadeAt(Math.cos(time) * width, y + Math.sin(time) * height, z, y)
  })
  part(fromVertex, 0)
  for (const [id, z, phaseLeft, phaseRight] of [[1, .112, 0, Math.PI], [2, -.13, Math.PI + .5, .5]]) {
    for (const side of [-1, 1]) {
      // rows from the top: height, half width, half depth, forward
      const rows = id === 1
        ? [[.262, .008, .012, -.004], [.245, .026, .036, -.004], [.2, .028, .034, -.006], [.15, .0205, .023, -.008], [
          .1,
          .0165,
          .0175,
          -.002
        ], [.05, .0145, .0145, -.004], [.026, .0165, .019, .004], [.01, .0185, .026, .012], [0, .016, .023, .012]]
        : [[.272, .01, .015, -.01], [.25, .03, .05, .005], [.2, .034, .06, .015], [.155, .028, .046, .016], [.115, .019,
          .026, -.008], [.085, .0145, .0175, -.034], [.05, .0135, .0145, -.03], [.024, .016, .02, -.016], [.01, .0185,
          .028, -.004], [0, .016, .025, -.004]]
      const farX = id === 1 ? .034 : .036
      const pick = v => {
        const last = rows.length - 1
        const x = v * last
        const i = Math.min(last - 1, x | 0)
        const share = soft(0, 1, x - i) * .4 + (x - i) * .6
        return blend(rows[i], rows[i + 1], share)
      }
      fromVertex = geo.vertexCount
      fur()
      geo.sheet(low ? 9 : 12, low ? 16 : 24, (u, v) => {
        const [y, wide, thick, layer] = pick(v)
        const time = u * TAU
        return [side * farX + Math.cos(time) * wide, y, z + layer + Math.sin(time) * thick]
      })
      geo.paint(fromVertex, (u, v) => {
        const [y] = pick(v)
        const bar = soft(.3, .8, Math.sin(y * 130)) * soft(.05, .1, y)
        return coat.white && y < (id === 1 ? .075 : .05)
          ? WEIGHTS
          : blend(blend(coat.back, coat.bar, bar * .7), coat.belly, soft(.09, .03, y) * .4)
      })
      part(fromVertex, id, i => [1 - geo.pos[i * 3 + 1] / .2, side < 0 ? phaseLeft : phaseRight])
    }
  }
  fromVertex = geo.vertexCount
  fur()
  geo.sheet(low ? 7 : 9, low ? 12 : 20, (u, v) => {
    const time = u * TAU
    const radius = .0165 * (1.05 - v * .3) * Math.sqrt(Math.max(0, 1 - Math.pow(v, 14)))
    return [-Math.cos(time) * radius, Math.sin(time) * radius, -v * .31]
  })
  geo.paint(fromVertex,
    (u, v) => v > .86 ? (coat.white ? WEIGHTS : coat.bar) : blend(coat.back, coat.bar, soft(.2, .7, Math.sin(v * 34))))
  {
    const vertexStart = fromVertex
    part(fromVertex, 3, i => [-geo.pos[i * 3 + 2] / .31, 0])
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) geo.pos[firstVertex * 3 + 2] = 0
  }
  // head: skull, cheeks and muzzle in one skin
  fromVertex = geo.vertexCount
  const tall = .338
  const depth = .232
  const head = (u, v) => {
    const time = u * TAU
    const angle = v * Math.PI
    const cosine = -Math.cos(angle)
    const innerSine = Math.sin(angle)
    const blend = soft(.25, .95, cosine)
    const sine = Math.max(0, -Math.sin(time))
    return [Math.cos(time) * innerSine * (.05 - .013 * blend + .004 * Math.exp(-((cosine - .15) ** 2) * 9)),
      tall + Math.sin(time) * innerSine * (.0445 - .013 * blend) - blend * .011 - sine * innerSine * .002,
      depth + cosine * (.045 + .01 * blend)]
  }
  fur()
  geo.sheet(low ? 16 : 26, low ? 12 : 20, head)
  geo.paint(fromVertex, (u, v) => {
    const [x, y, z] = head(u, v)
    const height = (y - tall) / .04
    const frontZ = (z - depth) / .05
    const bar = soft(.2, .7, Math.cos(x * 420)) * soft(.25, .5, height) * soft(-.6, .1, frontZ)
    const eye = soft(.25, .6, Math.sin(y * 300 + 1)) * soft(.022, .034, Math.abs(x)) * .6
    let from = blend(coat.back, coat.bar, Math.max(bar, eye))
    from = blend(from, coat.belly, soft(-.1, -.45, height) * soft(-.2, .5, frontZ))
    return coat.white
      ? blend(from, WEIGHTS, soft(.012, .002, Math.abs(x) - Math.max(0, -height) * .022) * soft(.3, .7, frontZ) +
        soft(-.2, -.5, height) * soft(.1, .5, frontZ))
      : from
  })
  for (const side of [-1, 1]) {
    const earAt = (u, v, lift) => {
      const width = (1 - v) ** .8 * .0205 * lift
      const x = (u - .5) * 2
      return [side * (.029 + v * .009) + x * width, tall + .028 + v * .043 * lift - (1 - v) * Math.abs(x) * .006,
        depth - .006 - v * .004 - (1 - x * x) * .010 * (1 - v)]
    }
    fur(coat.back)
    geo.sheet(6, 5, (u, v) => earAt(1 - u, v, 1))
    geo.set(MATERIAL.FLESH, [1.5, .95, .85], CLEAN).sheet(6, 5, (u, v) => {
      const pos = earAt(u, v, .86)
      pos[2] += .0022
      return pos
    })
    geo.set(MATERIAL.FUR, coat.white ? WEIGHTS : coat.belly, CLEAN).blob(side * .0085, tall - .021, depth + .047, .0105,
      .0085, .009, 10, 0)
    geo.set(MATERIAL.CERAMIC, [2.6, 2.6, 2.4], { ...CLEAN, variant: 2 })
    if (!low) {
      for (let i = 0; i < 4; i++) {
        geo.cyl([side * .012, tall - .021 + i * .0015, depth + .05], [side * (.055 + (i % 2) * .008),
          tall - .03 + i * .009, depth + .044 - i * .003], .00045, .0002, 3, false)
      }
    }
  }
  geo.set(MATERIAL.FLESH, [2.1, 1.1, 1.05], CLEAN).blob(0, tall - .0125, depth + .0545, .0042, .0032, .0032, 8, 0)
  part(fromVertex, 4)
  fromVertex = geo.vertexCount
  for (const side of [-1, 1]) {
    geo.set(MATERIAL.CERAMIC, otherCoat === 2 ? [1.5, 1.15, .22] : [.95, 1.2, .35], { ...CLEAN, variant: 2 }).blob(
      side * .0205,
      tall + .005,
      depth + .0395,
      .0095,
      .0088,
      .007,
      12,
      0
    )
    geo.set(MATERIAL.EYE, [1, 1, 1], CLEAN).blob(side * .0217, tall + .005, depth + .0446, .0034, .0066, .0028, 8, 0)
  }
  part(fromVertex, 5)
  return inst(geo, rig)
}

const LIKES = [['rat', 'rat'], ['fish', 'fish'], ['can', 'ration can']]
const NOT = ['drift', 'tram', 'lift', 'duct', 'ladder', 'freezer']

export class Cats {
  constructor(game) {
    Object.assign(this, { game, world: game.world, herds: {}, strays: [], companion: null, list: [], trail: [],
      stepCount: 0, back: 12, time: 0, checkWait: 0, buffer: [] })
    game.world.listeners.push((event, loaded) => {
      if (event !== 'unload') return
      this.strays = this.strays.filter(stray => stray.loaded !== loaded)
      if (this.companion && !this.world.rooms.has(this.world.roomAtPos(...this.companion.pos)?.id)) this.leave(15)
    })
  }

  get known() {
    return this.game.save.cat
  }
  get friend() {
    return this.known?.meals > 2
  }
  herd(coat) {
    return this.herds[coat] ||= new Herd(this.game.renderer, 'c', 3, build(coat, this.game.renderer.tier.low), POSE)
  }

  make(cat, pos) {
    return { cat, pos: [...pos], yaw: luck.random() * TAU, phase: luck.random() * 6, speed: 0, pose: 0, want: 0,
      look: 0, rest: 0, time: 0, state: 'idle', path: [], stepCount: -1, luck: luck.split() }
  }

  leave(hours) {
    this.companion = null
    this.back = hours
  }

  unseen(spot) {
    const room = this.world.roomAtPos(...spot)
    if (!room || !this.world.visible.has(room.id)) return true
    const pos = this.game.player.pos
    const dir = this.game.player.dir()
    const v = [spot[0] - pos[0], spot[2] - pos[2]]
    const distance = Math.hypot(...v)
    return distance > 5 && (v[0] * dir[0] + v[1] * dir[2]) / distance < -.1
  }

  // ---- where he has walked
  steps() {
    const pos = this.game.player.pos
    const trail = this.trail
    const lastStep = trail.at(-1)
    const distance = lastStep
      ? Math.hypot(pos[0] - lastStep.pos[0], pos[1] - lastStep.pos[1], pos[2] - lastStep.pos[2])
      : 9
    if (distance > 4) {
      this.stepCount += 3
      this.trail = [{ pos: [...pos], stepCount: this.stepCount, room: this.world.current?.id }]
      return
    }
    if (distance < .45 || this.game.player.onLadder ||
      !this.game.player.onGround && Math.abs(pos[1] - lastStep.pos[1]) < .6)
    {
      return
    }
    const room = this.world.rooms.get(this.world.current?.id)
    const wet = room?.wet && this.world.level(room) > .03
    trail.push({ pos: [...pos], stepCount: ++this.stepCount, wet, room: this.world.current?.id })
    if (trail.length > 90) trail.shift()
  }

  point(count) {
    const trail = this.trail
    return trail.length ? trail[count - trail[0].stepCount] : null
  }

  appear() { // somewhere on the way he came, where he is not looking
    const trail = this.trail
    const pos = this.game.player.pos
    let distance = 0
    for (let i = trail.length - 1; i > 0; i--) {
      const step = trail[i]
      const before = trail[i - 1]
      distance += flat(step.pos, before.pos)
      if (step.wet || Math.abs(step.pos[1] - pos[1]) > .7) return false
      if (distance > 7 && flat(before.pos, pos) > 5 && this.world.rooms.has(before.room) && this.unseen(before.pos)) {
        const companion = this.companion = this.make(this.known.cat, before.pos)
        companion.stepCount = before.stepCount
        companion.yaw = Math.atan2(step.pos[0] - before.pos[0], step.pos[2] - before.pos[2])
        companion.state = 'follow'
        companion.stay = 90
        return true
      }
      if (distance > 30) return false
    }
    return false
  }

  // ---- getting about
  turn(cat, y, dt, pace = 8) {
    cat.yaw += wrap(y - cat.yaw) * Math.min(1, dt * pace)
  }

  // straight at a point. false: something is in the way (a door that has closed)
  go(cat, to, speed, dt) {
    cat.want = 0
    if (cat.pose > .35) {
      cat.speed = 0
      return true
    }
    const angle = Math.atan2(to[0] - cat.pos[0], to[2] - cat.pos[2])
    this.turn(cat, angle, dt, 9)
    cat.speed += (speed - cat.speed) * Math.min(1, dt * 5)
    const length = flat(cat.pos, to)
    const stride = Math.min(length, cat.speed * dt)
    const x = cat.pos[0] + (length ? (to[0] - cat.pos[0]) / length * stride : 0)
    const z = cat.pos[2] + (length ? (to[2] - cat.pos[2]) / length * stride : 0)
    for (const door of this.world.doors.values()) {
      if (door.leaf && (door.opening < .6 || door.big && !door.dead)) {
        const before = this.world.box(door)
        if (x > before[0] - .22 && x < before[3] + .22 && z > before[2] - .22 && z < before[5] + .22 &&
          cat.pos[1] + .2 > before[1] &&
          cat.pos[1] < before[4])
        {
          cat.speed = 0
          return false
        }
      }
    }
    cat.pos[0] = x
    cat.pos[2] = z
    cat.pos[1] += clamp(to[1] - cat.pos[1], -2.4 * dt, 2.4 * dt)
    cat.phase += cat.speed * dt * 15
    cat.rest = 0
    return true
  }

  nav(cat, to) {
    const room = this.world.rooms.get(this.world.roomAtPos(...cat.pos)?.id)
    if (!room || this.world.roomAtPos(...to)?.id !== room.id) return null
    return this.game.robots.way(room, cat.pos, to)
  }

  walk(cat, speed, dt) {
    if (!cat.path.length) return true
    const ok = this.go(cat, cat.path[0], speed, dt)
    if (flat(cat.pos, cat.path[0]) < .12) cat.path.shift()
    return ok
  }

  join(cat) { // back to his footsteps, from anywhere in the same room
    const room = this.world.roomAtPos(...cat.pos)?.id
    const trail = this.trail
    for (let i = trail.length - 1; i >= 0; i--) {
      if (trail[i].room === room && !trail[i].wet) {
        const path = this.nav(cat, trail[i].pos)
        if (!path) return false
        cat.path = path
        cat.stepCount = trail[i].stepCount
        return true
      }
    }
    return false
  }

  // ---- what it notices
  uneasy(cat) { // [where, how far it dares to let it come]
    const near = (foes, radius, flee) => {
      for (const foe of foes) {
        if (foe.state !== 'dead' && foe.pos && Math.abs(foe.pos[1] - cat.pos[1]) < 2.5) {
          const distance = flat(foe.pos, cat.pos)
          if (distance < radius) return [foe.pos, distance < flee]
        }
      }
    }
    return near(this.game.walkers.list, 15, 7) || near(this.game.brood.live, 9, 2.6) ||
      near(this.game.weavers.list, 9, 4)
  }

  update(dt) {
    const game = this.game
    const save = game.save
    const pos = game.player.pos
    this.steps()
    if ((this.time -= dt) < 0) {
      this.time = 1
      this.stray()
    }
    const cat = save.cat
    if (cat && !this.companion && save.hours > (cat.off || 0) && (this.back -= dt) < 0) {
      this.back = this.appear() ? 0 : 3
    }
    this.strays = this.strays.filter(stray => flat(stray.pos, pos) < 30 && Math.abs(stray.pos[1] - pos[1]) < 6)
    for (const stray of this.strays) this.idle(stray, dt)
    if (this.companion) this.mine(this.companion, dt)
    const cats = this.list = this.companion ? [...this.strays, this.companion] : this.strays
    const origin = game.renderer.origin
    for (const cat of cats) {
      cat.pose += clamp(cat.want - cat.pose, -dt * 2.4, dt * (cat.pose < 1 ? 2 : 1.1))
      if (cat.speed < .05) cat.phase += dt * (cat.state === 'stare' ? 3.4 : 1.5)
      cat.look += (clamp(cat.see || 0, -1.25, 1.25) * (cat.pose > 2.4 ? 0 : 1) - cat.look) * Math.min(1, dt * 5)
    }
    for (let index = 0; index < COATS.length; index++) {
      const mine = cats.filter(cat => cat.cat === index)
      if (!mine.length && !this.herds[index]) continue
      const herd = this.herd(index)
      crowd(herd, mine, (one, places, poses, i) => {
        four(places, i, one.pos[0] - origin[0], one.pos[1], one.pos[2] - origin[2], one.yaw)
        four(poses, i, one.phase, Math.min(1, one.speed / .5), one.pose, one.look)
      })
    }
  }

  settle(cat, dt, pose, long = 1) {
    cat.speed = 0
    cat.rest += dt
    cat.want = cat.rest < 1.4 ? 0 : cat.rest < 15 * long ? 1 : cat.rest < 45 * long ? 2 : 3
    if (pose) {
      const see = wrap(Math.atan2(pose[0] - cat.pos[0], pose[2] - cat.pos[2]) - cat.yaw)
      cat.see = see
      if (Math.abs(see) > 1.3 && cat.pose < 1.5) this.turn(cat, cat.yaw + see, dt, 2.5)
    } else {
      cat.see = Math.sin(cat.phase * .17) * .7
    }
  }

  stray() {
    if (this.strays.length > 1 || this.game.save.hours < (this.game.save.felt.nocats || 0) ||
      luck.random() > .1 * Math.min(1.5, OPT.creatures))
    {
      return
    }
    const pos = this.game.player.pos
    const rooms = [...this.world.rooms.values()].filter(loaded =>
      Math.abs(loaded.origin[1] - pos[1]) < 1 && !loaded.wet && !loaded.brood && !loaded.room.web && !loaded.room.odd &&
      !NOT.includes(loaded.room.type) &&
      !this.world.visible.has(loaded.id) && !this.strays.some(stray => stray.loaded === loaded)
    )
    const loaded = luck.pick(rooms)
    if (!loaded || luck.random() > { kept: .15, worn: .7, green: .8, foul: .8 }[loaded.cond]) return
    const { nx: columns, nz: rows, blocked } = this.game.robots.grid(loaded)
    for (let index = 0; index < 20; index++) {
      const i = luck.random() * columns * rows | 0
      if (blocked[i]) continue
      let coat =
        chanceOf('coat of a cat', loaded.room.cx / 12 | 0, loaded.room.cy, loaded.room.cz / 12 | 0) * COATS.length | 0
      if (coat === this.known?.cat) coat = (coat + 1) % COATS.length
      const cat = this.make(coat, this.game.robots.middle(loaded, i))
      cat.loaded = loaded
      cat.rest = luck.random() * 60
      cat.want = cat.pose = cat.rest > 45 ? 3 : cat.rest > 15 ? 2 : 1
      cat.time = 5 + luck.random() * 20
      this.strays.push(cat)
      return
    }
  }

  idle(cat, dt) { // one that does not know him
    if (cat.state === 'bolt') return this.bolt(cat, dt)
    const pos = this.game.player.pos
    const distance = flat(cat.pos, pos)
    cat.time -= dt
    if (cat.state === 'walk') {
      const pace = distance < 2.2 && this.game.player.moving > 2 ? 2.4 : .75
      if (!this.walk(cat, pace, dt) || !cat.path.length) {
        cat.state = 'idle'
        cat.path = []
        cat.time = 8 + cat.luck.random() * 30
      }
      cat.see = 0
      return
    }
    this.settle(cat, dt, distance < 7 ? pos : null, 1)
    if (distance < 7 && cat.want > 2) cat.want = 2
    if (distance < 1.9 && this.game.player.moving > 2) cat.time = Math.min(cat.time, 0)
    if (cat.time < 0) {
      cat.time = 6
      const { nx: columns, nz: rows, blocked } = this.game.robots.grid(cat.loaded)
      const i = cat.luck.random() * columns * rows | 0
      if (!blocked[i]) {
        const path = this.nav(cat, this.game.robots.middle(cat.loaded, i))
        if (path) {
          cat.path = path
          cat.state = 'walk'
          if (distance < 12 && cat.luck.chance(.25)) this.game.audio.meow(cat.pos)
        }
      }
    }
  }

  mine(cat, dt) {
    const game = this.game
    const save = game.save
    const pos = game.player.pos
    const distance = flat(cat.pos, pos)
    const level = Math.abs(cat.pos[1] - pos[1]) < 1.2
    const audio = game.audio
    cat.time -= dt
    this.checkWait -= dt
    if (cat.state === 'bolt') return this.bolt(cat, dt)
    if (distance > 28 || !level && cat.away > 20) {
      if (this.unseen(cat.pos)) return this.leave(20 + cat.luck.random() * 30)
    }
    cat.away = level ? 0 : (cat.away || 0) + dt
    if (this.checkWait < 0) {
      this.checkWait = .5
      const threat = this.uneasy(cat)
      const loud = (game.uproar || 0) > .5 && distance < 14
      if (threat?.[1] || loud) {
        if (cat.state !== 'flee') {
          cat.state = 'flee'
          cat.path = []
          if (threat) audio.hiss(cat.pos)
        }
      } else if (threat && distance < 6) {
        if (cat.state !== 'stare') audio.noise(cat.pos, .03, .5, 900, 1, 'bandpass', .3, .1)
        cat.state = 'stare'
        cat.at = threat[0]
        cat.time = 1.2
      } else if (cat.state === 'follow' && cat.rest > 1 && this.friend) this.whim(cat)
    }
    if (cat.state === 'flee') {
      cat.see = 0
      const back = cat.path.length ? null : this.point(cat.stepCount - 1)
      let ok = true
      if (cat.path.length) {
        ok = this.walk(cat, 4.2, dt)
      } else if (back) {
        ok = this.go(cat, back.pos, 4.2, dt)
        if (flat(cat.pos, back.pos) < .15) cat.stepCount--
      } else {
        ok = false
      }
      if (this.unseen(cat.pos) && distance > 6 || !ok && this.unseen(cat.pos)) {
        return this.leave(45 + cat.luck.random() * 50)
      }
      if (!ok) {
        this.settle(cat, dt, null)
        if ((game.uproar || 0) < .1 && !this.uneasy(cat)) {
          cat.state = 'follow'
          cat.stepCount = -1
        }
      }
      return
    }
    if (cat.state === 'stare') {
      if (cat.time < 0) cat.state = 'follow'
      cat.speed = 0
      cat.want = 1
      cat.rest = 5
      const see = wrap(Math.atan2(cat.at[0] - cat.pos[0], cat.at[2] - cat.pos[2]) - cat.yaw)
      cat.see = see
      if (Math.abs(see) > .5) this.turn(cat, cat.yaw + see, dt, 4)
      return
    }
    if (cat.state === 'nothing') {
      cat.speed = 0
      cat.want = 1
      cat.see = -1 + 2 * soft(5, 13, 16 - cat.time)
      if (cat.time < 0) {
        cat.state = 'follow'
        cat.rest = 2
      }
      return
    }
    if (cat.state === 'eat') {
      cat.speed = 0
      cat.want = 0
      cat.see = 0
      if (cat.time < 0) {
        cat.state = 'follow'
        cat.rest = 0
        cat.stepCount = -1
      }
      return
    }
    if (cat.state === 'bed') {
      cat.speed = 0
      cat.want = distance < 1.5 && cat.time < 0 ? 2 : 3
      cat.see = 0
      if (distance > 3.5 && cat.time < 0) {
        cat.state = 'follow'
        cat.stepCount = -1
        cat.rest = 0
      }
      return
    }
    if (cat.state === 'hunt') {
      const rat = cat.rat
      if (cat.time < 0 || !game.fauna.rats.list.includes(rat)) {
        cat.state = 'follow'
        cat.stepCount = -1
        cat.path = []
        return
      }
      cat.see = 0
      if ((cat.reloading = (cat.reloading || 0) - dt) < 0) {
        cat.reloading = .35
        cat.path = this.nav(cat, rat.pos) || []
      }
      if (cat.path.length < 2) cat.path = [[rat.pos[0], cat.pos[1], rat.pos[2]]]
      this.walk(cat, 3.4, dt)
      if (flat(cat.pos, rat.pos) < .38) {
        game.fauna.rats.list = game.fauna.rats.list.filter(x => x !== rat)
        audio.squeak(rat.pos)
        save.cat.hour = save.hours
        cat.state = 'eat'
        cat.time = 7
        cat.path = []
      }
      return
    }
    // going where he goes
    cat.see = 0
    const here = this.world.roomAtPos(...cat.pos)?.id === this.world.current?.id
    const shy = !this.friend
    const stop = (cat.speed > .1 ? 1.7 : 3) + (shy ? 1.2 : 0)
    if (shy && (cat.stay -= dt) < 0 && this.unseen(cat.pos)) {
      return this.leave(150 + cat.luck.random() * 150)
    }
    if (level && distance < stop && (here || distance < .9)) {
      cat.path = []
      cat.stuck = 0
      return this.settle(cat, dt, pos, game.sit ? .5 : 1)
    }
    if (cat.wait > 0) {
      cat.wait -= dt
      this.settle(cat, dt, cat.at)
      cat.see = 0
      return
    }
    let ok = true
    const run = distance > 6 ? 3.5 : Math.max(1.3, Math.min(3, (game.player.moving || 0) + .3))
    if (cat.path.length) {
      ok = this.walk(cat, run, dt)
    } else {
      const wallSpot = cat.stepCount > 0 && this.point(cat.stepCount)
      if (!wallSpot || flat(cat.pos, wallSpot.pos) > 1.4) { ok = this.join(cat) }
      else {
        const last = this.point(cat.stepCount + 1)
        if (!last) return this.settle(cat, dt, pos)
        if (last.wet || Math.abs(last.pos[1] - cat.pos[1]) > .7) {
          ok = false
        } else {
          ok = this.go(cat, last.pos, run, dt)
          if (flat(cat.pos, last.pos) < .13) cat.stepCount++
        }
        if (!ok) cat.at = last.pos
      }
    }
    if (ok) {
      cat.stuck = 0
    } else {
      cat.wait = 1
      cat.stuck = (cat.stuck || 0) + 1
      if (cat.stuck === 2 || cat.stuck === 9) audio.meow(cat.pos)
      if (cat.stuck > 25 && this.unseen(cat.pos)) this.leave(20 + cat.luck.random() * 20)
    }
  }

  // Shot at, or struck at. Nothing ever hits it: it is out of the room at once, and stays away for some hours
  spook(thisCat) {
    const game = this.game
    const save = game.save
    const cat = save.cat
    const LEFT = ['Eight', 'Seven', 'Six', 'Five', 'Four', 'Three', 'Two', 'One']
    if (thisCat.state === 'bolt') return
    game.audio.hiss(thisCat.pos)
    after(() => game.audio.meow(thisCat.pos), 160)
    thisCat.state = 'bolt'
    thisCat.pose = thisCat.want = 0
    thisCat.speed = 3
    thisCat.reloading = 0
    thisCat.path = this.out(thisCat)
    if (thisCat === this.companion) {
      cat.off = save.hours + 4 + thisCat.luck.random() * 3
    } else {
      save.felt.nocats = save.hours + 2
    }
    const nine = save.felt.nine = (save.felt.nine || 0) + 1
    game.ui.say(
      LEFT[nine - 1]
        ? `Nothing there but the place where it was. ${LEFT[nine - 1]} left.`
        : 'It should not be possible. You stop counting.',
      6
    )
  }

  // something stands between him and it
  hidden(spot) {
    const pos = this.game.player.pos
    const from = [pos[0], pos[1] + this.game.player.height, pos[2]]
    const v = [spot[0] - from[0], spot[1] + .15 - from[1], spot[2] - from[2]]
    const distance = Math.hypot(...v)
    return this.world.ray(from, v.map(x => x / distance), distance)[0] < distance - .3
  }

  out(cat) { // through an open door, away from him; or the far corner
    const world = this.world
    const nearRoom = world.roomAtPos(...cat.pos)
    const spot = this.game.player.pos
    const room = nearRoom && world.rooms.get(nearRoom.id)
    if (!room) return []
    let best = []
    let nearest = 1e9
    for (const door of world.doors.values()) {
      if (door.lock || door.kind === 'pane' || door.kind === 'vent' || door.kind === 'fan' ||
        door.leaf && door.opening < .7 ||
        door.roomA?.id !== nearRoom.id && door.roomB?.id !== nearRoom.id || Math.abs(door.pos[1] - cat.pos[1]) > 1)
      {
        continue
      }
      const i = door.axis === 'x' ? 0 : 2
      const sign = Math.sign(door.pos[i] - (room.origin[i] + room.size[i] / 2))
      const throughDoor = length => {
        const v = [door.pos[0], cat.pos[1], door.pos[2]]
        v[i] += sign * length
        return v
      }
      const cost = flat(cat.pos, door.pos) - 1.3 * flat(spot, door.pos)
      if (cost > nearest) continue
      const pos = this.nav(cat, throughDoor(-.6))
      if (pos) {
        nearest = cost
        best = [...pos, throughDoor(.7), throughDoor(1.6)]
      }
    }
    if (best.length) return best
    const { blocked } = this.game.robots.grid(room)
    let far = 0
    let to = null
    for (let i = 0; i < 40; i++) {
      const j = cat.luck.random() * blocked.length | 0
      if (blocked[j]) continue
      const from = this.game.robots.middle(room, j)
      const length = flat(from, spot)
      if (length + (this.hidden(from) ? 30 : 0) > far) {
        far = length + (this.hidden(from) ? 30 : 0)
        to = from
      }
    }
    return to && this.nav(cat, to) || []
  }

  bolt(cat, dt) {
    cat.see = 0
    cat.gone = this.hidden(cat.pos) ? (cat.gone || 0) + dt : 0
    if (cat.gone > .2 || this.unseen(cat.pos) || flat(cat.pos, this.game.player.pos) > 17) {
      if (cat === this.companion) return this.leave(20)
      this.strays = this.strays.filter(stray => stray !== cat)
      return
    }
    const ok = cat.path.length && this.walk(cat, 5.4, dt)
    if (!ok || !cat.path.length) {
      cat.speed = 0
      if ((cat.reloading -= dt) < 0) {
        cat.reloading = .6
        cat.path = this.out(cat)
      }
    }
  }

  whim(cat) {
    const game = this.game
    const save = game.save
    const room = this.world.roomAtPos(...cat.pos)?.id
    const rat = game.fauna.rats.list.find(other => !other.up && other.room.id === room && flat(other.pos, cat.pos) < 6)
    if (rat && cat.luck.chance(.3)) {
      cat.state = 'hunt'
      cat.rat = rat
      cat.time = 6
      cat.reloading = 0
      return
    }
    if (!save.felt.catsaw && save.hours > 20 && cat.rest > 6 && game.player.moving < .1 && !game.sit &&
      cat.luck.chance(.006))
    {
      save.felt.catsaw = 1
      cat.state = 'nothing'
      cat.time = 16
      cat.rest = 5
    }
    if (this.hungry && cat.rest > 5 && cat.luck.chance(.008)) game.audio.meow(cat.pos)
  }

  get hungry() {
    return !this.known || this.game.save.hours - this.known.hour > (this.friend ? 5 : 1)
  }

  // ---- what he can do
  see(see) {
    for (const cat of this.list) {
      see([cat.pos[0], cat.pos[1] + .22, cat.pos[2]], 2.1, .42, () => this.offer(cat))
    }
  }

  offer(cat) {
    const save = this.game.save
    const isMine = cat === this.companion
    const say = (text, count = 6) => this.game.ui.say(text, count)
    if (cat.state === 'nothing') {
      return { label: 'What is it?', act: () => {
        if (!cat.told) {
          cat.told = 1
          save.hints++
        }
        say(
          'It is following something with its eyes, slowly, from one end of the room to the other.\nThere is nothing there.',
          9
        )
      } }
    }
    const eat = (!isMine && !save.cat || isMine && this.hungry) && LIKES.find(([key]) => save.inventory[key] > 0)
    if (eat && cat.state !== 'eat') {
      return { label: `Give it the ${eat[1]}`, sub: isMine ? 'It is hungry' : '', act: () => this.feed(cat, eat[0]) }
    }
    return { label: isMine && this.friend ? 'Stroke the cat' : 'Pet the cat',
      sub: isMine && this.hungry ? 'It would rather have something to eat' : '', act: () => this.pet(cat) }
  }

  feed(companion, kind) {
    const save = this.game.save
    save.inventory[kind]--
    if (companion !== this.companion) {
      this.strays = this.strays.filter(stray => stray !== companion)
      this.companion = companion
      save.cat = { cat: companion.cat, meals: 0, hour: 0 }
      companion.stepCount = -1
    }
    const cat = save.cat
    cat.meals++
    cat.hour = save.hours
    companion.state = 'eat'
    companion.time = 8
    companion.path = []
    companion.stay = 40
    this.game.store()
    this.game.audio.purr(companion.pos, 5)
    this.game.ui.say(
      cat.meals === 1
        ? 'It eats all of it, looking at you the whole time. Then it washes, as if you had already left.'
        : cat.meals === 2
        ? 'The same one. It eats quicker this time, and does not look up.'
        : cat.meals === 3
        ? 'It eats, sits down beside your foot, and begins to wash.\nIt seems to have been decided.'
        : companion.luck.pick(['It eats with its eyes shut.', 'Gone before the tin has stopped rolling.',
          'It puts one paw on your hand, so that you do not take it back.']),
      8
    )
  }

  pet(cat) {
    const save = this.game.save
    const mine = cat === this.companion && this.friend
    if (cat.state === 'idle' || cat.state === 'follow') {
      cat.time = 12
      cat.path = []
      cat.rest = Math.max(cat.rest, 3)
    }
    if (this.game.elapsed - (this.petAt ?? -99) > 60) {
      this.petAt = this.game.elapsed
      save.rest = clamp(save.rest + 6, 0, 100)
      save.warmth = clamp(save.warmth + 4, 0, 100)
    }
    this.game.audio.purr(cat.pos, mine ? 6 : 3)
    this.game.ui.say(
      (mine
        ? ['It pushes its forehead into your palm and leaves it there.',
          'You find the place behind the ear. It has a small old scar there.',
          'You tell it where you mean to go next. It has no objections.', 'It smells of dust and warm machinery.']
        : ['It leans into your hand. It is so warm.', 'It allows this.',
          'You can feel it purring through the deck plates.'])[cat.luck.random() * (mine ? 4 : 3) | 0],
      5
    )
  }

  slept(u) { // it has found him in the night. Returns what there is to say about it, if anything
    if (!this.friend || this.game.save.hours < (this.known.off || 0) || !u || u.mod || u.room.wet ||
      !this.companion && luck.chance(.4) || this.companion && flat(this.companion.pos, this.game.player.pos) > 22)
    {
      return ''
    }
    const save = this.game.save
    const y = u.worldPos[1] + .5
    const [distance] = this.world.ray([u.worldPos[0], y, u.worldPos[2]], [0, -1, 0], 2)
    const companion = this.companion = this.make(this.known.cat, [u.worldPos[0], y - distance, u.worldPos[2]])
    companion.state = 'bed'
    companion.time = 3
    companion.pose = companion.want = 3
    companion.rest = 60
    const catbed = save.felt.catbed = (save.felt.catbed || 0) + 1
    if (catbed > 1 && luck.chance(.3)) {
      this.game.give('rat')
      return 'There is a rat beside your shoes, laid out neatly.\nIt is meant kindly, and it is watching to see what you do with it.'
    }
    return catbed === 1
      ? 'Something warm is lying against your legs. It opened the door by itself, or it was never shut.'
      : luck.chance(.5)
      ? ['You wake because it is standing on you.', 'It is asleep in the hollow where your knees were.',
        'It has been awake for a while, looking at the door. Now that you are up, it shuts its eyes.'][catbed % 3]
      : ''
  }
}
