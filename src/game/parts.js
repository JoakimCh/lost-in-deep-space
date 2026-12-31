// Things that move when he touches them and things that break when he hits them. A room is one mesh; what can move
// (site.part in rooms.js) or break (Geo.fragile) is only a note
// of where in that mesh it lies, so none of it costs anything until it is used. A moved piece is then lifted out into a
// mesh of its own; a broken one is blanked in place.
import { pose } from '../render/poses.js'
import { Vec3 } from '../lib/maths.js'
import { Mesh, Ray } from '../lib/things.js'
import { touch } from './crawl.js'
import { MATERIAL, HOOP, BULB, PLAN } from '../ship/geo.js'
import { FLAME } from '../ship/core.js'
import { toGeometry } from '../render/shape.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { chanceOf, numberOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('things')
const STRIDE = 11 // numbers to a fragile thing: layer, first and last index, first and last corner, and its box
const POSE = pose(
  `
    fn posep(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      let c = cos(a.x);
      let s = sin(a.x);
      var q = vec3f(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
      let d = cos(ip.w);
      let e = sin(ip.w);
      q = vec3f(d * q.x + e * q.z, q.y, d * q.z - e * q.x);
      return select(q * a.z + ip.xyz, q, isN > .5);
    }
  `
)

const chip = (seed, layer, tint, x, y, z, variant = 2) => {
  const game = start(seed)
  game.set(layer, tint, { rust: 0, grow: 0, variant }).slab(-x, -y, -z, x, y, z * .4, 0)
  game.push().rotY(.7).slab(-x * .6, -y * .9, -z * .3, x * .8, y * .9, z, 0).pop()
  return inst(game, [])
}

const LOUD = { iron: 16, glass: 11, wood: 10, stone: 11, plastic: 8, soft: 4 }
// what CERAMIC may really be
const KIND = { iron: 'iron', wood: 'wood', soft: 'soft', card: 'soft', china: 'stone', plastic: 'plastic' }

const kindOf = length =>
  length <= MATERIAL.GRATE || length === MATERIAL.SIGN
    ? 'iron'
    : length === MATERIAL.TILE || length === MATERIAL.CERAMIC || length === MATERIAL.EYE
    ? 'stone'
    : length === MATERIAL.LAMP || length === MATERIAL.GLOW || length === MATERIAL.SCREEN
    ? 'glass'
    : length === MATERIAL.TIMBER || length === MATERIAL.BARK || length === MATERIAL.WALLPAPER
    ? 'wood'
    : 'soft'

const TORCH = 1 // the flashlight's bounced light, on the scale of power(loaded)

export class Parts {
  constructor(game) {
    const { renderer, ship } = Object.assign(this, { game, renderer: game.renderer, ship: game.world })
    this.states = new Map()
    this.live = new Map()
    this.taps = []
    this.herds = {
      pale: new Herd(renderer, 'p', 40, chip(321, MATERIAL.CERAMIC, [.95, .94, .9], .016, .0025, .011), POSE),
      dark: new Herd(renderer, 'p', 40, chip(322, MATERIAL.CERAMIC, [.12, .14, .15], .016, .0015, .013), POSE),
      meat: new Herd(renderer, 'p', 30, chip(326, MATERIAL.CERAMIC, [.34, .03, .025], .008, .005, .011), POSE),
      wood: new Herd(renderer, 'p', 28, chip(323, MATERIAL.TIMBER, [1.1, .85, .58], .13, .008, .028, 0), POSE),
      glass: new Herd(renderer, 'p', 60, chip(325, MATERIAL.CERAMIC, [.62, .78, .76], .02, .002, .013), POSE),
      sliver: new Herd(renderer, 'p', 40, chip(323, MATERIAL.TIMBER, [1.5, 1.15, .75], .026, .0016, .0035, 0), POSE),
      clod: new Herd(renderer, 'p', 30, chip(326, MATERIAL.CERAMIC, [.2, .15, .1], .009, .006, .008, 4), POSE),
      drop: new Herd(renderer, 'p', 90, chip(327, MATERIAL.CERAMIC, [.5, .6, .63], .0045, .0055, .0045), POSE),
      grain: new Herd(renderer, 'p', 160, chip(331, MATERIAL.CERAMIC, [.85, .64, .33], .0045, .004, .0065), POSE),
      feather: new Herd(renderer, 'p', 40, chip(332, MATERIAL.CERAMIC, [1, .98, .94], .011, .0012, .038), POSE),
      page: new Herd(renderer, 'p', 30, chip(333, MATERIAL.CERAMIC, [1, .93, .76], .07, .0006, .05), POSE),
      leaf: new Herd(renderer, 'p', 30, chip(334, MATERIAL.CERAMIC, [.2, .38, .1], .02, .001, .034, 4), POSE)
    }
    ship.listeners.push((event, loaded) => event === 'load' ? this.load(loaded) : this.unload(loaded))
  }

  get broken() {
    return this.game.save.broken ||= {}
  }
  world(loaded, pos) {
    return pos.map((v, i) => v + loaded.origin[i])
  }

  load(loaded) {
    const luck = luckOf('mended', loaded.room.seed)
    loaded.gone = new Set()
    const sounds = this.broken[loaded.id]
    if (sounds) {
      const boxes = []
      for (const [type, x, y, z] of sounds) {
        if (type === 'c') {
          const crate = loaded.crates.find(crate =>
            Math.hypot(crate.pos[0] - x, crate.pos[1] - y, crate.pos[2] - z) < .06
          )
          if (crate) this.crateGone(loaded, crate)
          continue
        }
        if (x === 'all') {
          for (let index = 0; index < loaded.frag.length; index += STRIDE) {
            if (loaded.frag[index] === type) this.blank(loaded, index, boxes)
          }
          this.dot(loaded)
          continue
        }
        const fitting = this.near(loaded, type, x, y, z)
        if (fitting >= 0) {
          this.blank(loaded, fitting, boxes)
          if (type === MATERIAL.SCREEN) this.dead(loaded, this.world(loaded, [x, y, z]))
        }
      }
      this.sweep(loaded, boxes)
    }
    // he turned it off. Now and then it is on again when he comes back
    const save = this.game.save
    const hour = save.dark?.[loaded.id]
    if (hour !== undefined) {
      if (save.hours - hour > 5 && luck.chance(.3)) {
        delete save.dark[loaded.id]
        save.hints++
      } else {
        this.light(loaded, false)
      }
    }
    if (this.game.save.steam?.[loaded.id]) {
      for (const air of loaded.airs) {
        if (air.kind === 'steam') this.states.set(loaded.id + ':' + air.part, 1)
      }
    }
    loaded.parts.forEach((part, i) => {
      const state = this.states.get(loaded.id + ':' + i)
      if (state) {
        const start = this.lift(loaded, i)
        start.shut = state
        start.open = part.kind === 'spin' ? 0 : 1
        this.place(start)
      }
    })
  }

  unload(loaded) {
    for (const [part, start] of this.live) {
      if (start.loaded === loaded) {
        this.ship.group.remove(start.mesh)
        start.mesh.geometry.dispose()
        this.live.delete(part)
      }
    }
    this.taps = this.taps.filter(tap => {
      if (tap.loaded !== loaded) return true
      this.renderer.scene.remove(tap.mesh)
      return false
    })
    for (const key in this.herds) this.herds[key].list = this.herds[key].list.filter(start => start.loaded !== loaded)
  }

  // ---- moving
  shut(it) {
    const part = it.shut >= 0 && it.room.parts[it.shut]
    return part ? !this.open(it.room, it.shut) : false
  }

  open(loaded, index) {
    return !!loaded.parts[index].open !== !!this.states.get(loaded.id + ':' + index)
  }

  lift(loaded, step) {
    const key = loaded.id + ':' + step
    let loose = this.live.get(key)
    if (loose) return loose
    const part = loaded.parts[step]
    const [start, vertexCount, end, count] = part.ranges
    const geometry = loaded.mesh.geometry
    const attributes = geometry.attributes
    const index = geometry.index
    const pos = attributes.position.array.slice(vertexCount * 3, count * 3)
    for (let index = 0; index < pos.length; index++) pos[index] -= part.pos[index % 3]
    const mesh = new Mesh(
      toGeometry({ pos, nor: attributes.normal.array.slice(vertexCount * 4, count * 4),
        uv: attributes.uv.array.slice(vertexCount * 2, count * 2),
        col: attributes.color.array.slice(vertexCount * 4, count * 4),
        mat: attributes.mat.array.slice(vertexCount * 4, count * 4),
        idx: Uint16Array.from(index.array.subarray(start, end), v => Math.max(0, v - vertexCount)) }),
      this.renderer.surface
    )
    mesh.rest = part.pos.map((v, index) => v + loaded.origin[index])
    this.ship.group.add(mesh)
    this.zero(index, start, end)
    loose = { loaded, index: step, part, mesh, shut: 0, open: 0, angle: 0, speed: 0,
      axis: new Vec3(...part.axis).normalize() }
    if (part.lamp) {
      const pos = this.world(loaded, part.at)
      loose.lamp = loaded.lampsW.find(lamp =>
        Math.hypot(lamp.pos[0] - pos[0], lamp.pos[1] - pos[1], lamp.pos[2] - pos[2]) < .4
      )
      loose.lampStart = loose.lamp && [...loose.lamp.pos]
    }
    this.live.set(key, loose)
    this.place(loose)
    return loose
  }

  zero(index, start, end) {
    index.array.fill(0, start, end)
    index.touch()
  }

  place(start) {
    const { loaded, part, mesh } = start
    const origin = this.renderer.origin
    const slide = part.slide
    const open = start.open
    const turn = part.kind === 'spin' || part.kind === 'swing'
      ? start.angle
      : part.kind === 'slide'
      ? 0
      : (part.to || 0) * open
    mesh.visible = loaded.mesh.visible && !start.hid
    if (!mesh.visible && start.shown !== undefined) return
    start.shown = 1
    mesh.position.set(loaded.origin[0] + part.pos[0] - origin[0], loaded.origin[1] + part.pos[1],
      loaded.origin[2] + part.pos[2] - origin[2])
    if (slide) mesh.position.add(new Vec3(...slide).multiplyScalar(open))
    mesh.quaternion.setFromAxisAngle(start.axis, turn)
    if (start.lamp) {
      const rows = start.lampStart.map((v, i) => v - loaded.origin[i] - part.pos[i])
      const v = new Vec3(...rows).applyQuaternion(mesh.quaternion)
      start.lamp.pos = [loaded.origin[0] + part.pos[0] + v.x, loaded.origin[1] + part.pos[1] + v.y,
        loaded.origin[2] + part.pos[2] + v.z]
    }
  }

  use(loaded, i, force = 1) {
    const part = loaded.parts[i]
    const game = this.game
    const audio = game.audio
    const pos = this.world(loaded, part.at)
    const key = loaded.id + ':' + i
    const save = game.save
    const say = (...start) => game.ui.say(...start)
    if (part.kind === 'flush') {
      if (game.elapsed < (part.time || 0)) return
      part.time = game.elapsed + 5
      audio.clunk(pos)
      if (save.ship.water < 4) return say('The handle goes down, and nothing comes.')
      part.yellow = part.show = 0
      audio.noise(pos, .28, 3.4, 1500, .5, 'bandpass', .4, .1, 320)
      audio.tone(pos, .05, 1.2, 170, 90, 'sine', .4, .4, 2.2)
      if (!save.felt.flush) {
        save.felt.flush = 1
        say('It flushes. After all these years, that is what works.', 6)
      }
      return
    }
    if (part.kind === 'tap') {
      const on = this.taps.findIndex(tap => tap.tap === part)
      audio.clunk(pos)
      if (on >= 0) {
        this.renderer.scene.remove(this.taps[on].mesh)
        return this.taps.splice(on, 1)
      }
      if (save.ship.water < 4) {
        audio.noise(pos, .1, .8, 300, 1)
        return say('It coughs up air and one brown drop.')
      }
      this.gush ||= (() => {
        const chip = start(330)
        chip.set(MATERIAL.CERAMIC, [.62, .72, .74], { rust: 0, grow: 0, variant: 2 }).cyl([0, -.115, 0], [0, 0, 0],
          .0045, .0065, 7, false)
        return toGeometry(chip.finish())
      })()
      const mesh = new Mesh(this.gush, this.renderer.surface)
      this.renderer.scene.add(mesh)
      this.taps.push({ loaded, tap: part, pos, mesh, time: 14, dripWait: 0 })
      if (!save.felt.tap) {
        save.felt.tap = 1
        say('It runs brown, then clear. You hold your hands under it for a while.', 6)
        save.rest = Math.min(100, save.rest + 3)
      }
      return
    }
    if (part.kind === 'switch') {
      const fittings = this.fittings(loaded)
      audio.noise(pos, .16, .02, 2600, 2, 'bandpass', .3, .001)
      audio.tone(pos, .05, .04, 900, 500, 'triangle', .3, .001)
      if (!fittings.length || save.ship.power < 3) {
        return say(
          ['Click. Nothing.', 'Click. You had not really expected it to.'][numberOf('click', loaded.room.seed) % 2],
          3
        )
      }
      const off = save.dark?.[loaded.id] !== undefined
      this.light(loaded, off)
      if (!off && !save.felt.switch) {
        save.felt.switch = 1
        say('You turn off the light, the way you were taught to.', 5)
      }
      return
    }
    if (part.jam && !save.forced?.[key]) {
      audio.clang(pos, 1.7, .75)
      if (!save.rounds.crowbar) return say('It is bent into its frame. Your fingers will not do it.')
      ;(save.forced ||= {})[key] = 1
      game.brood.hear(pos, 14)
      game.weavers.hear(pos, 14)
      audio.creak(pos)
      say('The lock gives with a bang.', 3)
    }
    const loose = this.lift(loaded, i)
    if (part.kind === 'spin') {
      loose.speed += (part.name === 'globe' ? 3.2 : 7.5) * force
      this.states.set(key, 0)
      audio.noise(pos, .07, .5, 900, 1.4, 'bandpass', .3, .04, 500)
      if (part.name === 'handwheel') {
        audio.creak(pos)
        loose.speed *= .8
      } else if (part.name !== 'globe') audio.tone(pos, .025, .5, 640, 520, 'sine', .3, .1)
    } else if (part.name === 'bag') {
      const dir = game.player.dir()
      const bag = save.felt.bag = (save.felt.bag || 0) + 1
      if (Math.abs(loose.speed) + Math.abs(loose.angle) < .06) loose.axis.set(-dir[2], 0, dir[0]).normalize()
      loose.speed += (Math.sign(loose.axis.z * dir[0] - loose.axis.x * dir[2]) || 1) * .75 * force
      audio.tone(pos, .3, .16, 95, 48, 'sine', .4, .001)
      audio.noise(pos, .22, .07, 420, .8, 'lowpass', .4, .001)
      after(() => audio.noise(pos, .04, .3, 2600, 3, 'bandpass', .4, .02), 120)
      game.shake = Math.max(game.shake, .12)
      const text =
        { 1: 'It hits back a little, on its way home.', 12: 'Twelve. You feel better than you have any right to.',
          40: 'Forty. Your knuckles would like a word.',
          100: 'A hundred. Whoever you were before you went to sleep, you were not this person.' }[bag]
      if (text) say(text, 5)
    } else if (part.kind === 'swing') {
      const dir = this.game.player.dir()
      const side = Math.sign(loose.axis.z * dir[0] - loose.axis.x * dir[2]) || 1
      loose.speed += side * (part.name === 'lamp' ? 1.5 : 1.3) * force
      audio.tone(pos, .04, .4, 520, 470, 'triangle', .4, .05)
    } else {
      loose.shut = loose.shut ? 0 : 1
      this.states.set(key, loose.shut)
      const now = this.open(loaded, i)
      if (part.kind === 'valve') {
        audio.creak(pos)
        for (const index of [500, 1050]) {
          after(() => audio.tone(pos, .035, .3, 300, 380, 'sawtooth', .4, .1), index)
        }
        this.game.steam.turn(loaded, loose.shut === 1)
      } else if (part.kind === 'tip') {
        audio.noise(pos, .2, .1, 500, 1, 'bandpass', .4)
        after(() => audio.clunk(pos), 380)
      } else if (part.kind === 'slide') {
        audio.noise(pos, .16, .35, 420, .9, 'bandpass', .3, .1, 700)
      } else {
        audio.tone(pos, .05, .45, now ? 340 : 420, now ? 460 : 300, 'sawtooth', .4, .12)
        if (!now) {
          after(() => audio.clang(pos, 1.9, .95), 330)
        } else {
          audio.clunk(pos)
          this.surprise(loaded, i, part, pos)
        }
      }
      if (part.glow) {
        loose.geometry ||= { pos: this.world(loaded, part.glow[0]), color: part.glow[1], burns: 1, reach: part.glow[2],
          min: loaded.min, max: loaded.max, brightness: 0, own: 1 }
        const lampIndex = loaded.lampsW.indexOf(loose.geometry)
        if (now && lampIndex < 0) {
          loaded.lampsW.push(loose.geometry)
        } else if (!now && lampIndex >= 0) loaded.lampsW.splice(lampIndex, 1)
      }
    }
  }

  gulp(pos, count, sounds) {
    const game = this.game
    const save = game.save
    save.water = Math.min(100, save.water + count)
    game.tally('drunk')
    game.audio.noise(pos, .12, .5, 900, 1.2, 'bandpass', .2, .06, 500)
    game.ui.say(sounds[game.save.tally.drunk % sounds.length], 4)
  }

  // the water in the bowl is there whether the pumps run or not, for two good mouthfuls until it is flushed
  bowl(use, pos) {
    const game = this.game
    const save = game.save
    const left = use.left ?? 2
    const go = (!use.used || save.pee > 30) && game.body.toilet(use, pos)
    if (go) return go
    if (save.water > 60 || !left) {
      return { label: 'Flush', act: () => {
        this.use(...this.partOf(use))
        if (save.ship.water >= 4) {
          use.left = 2
          use.used = 0
        }
      } }
    }
    return {
      label: 'Drink from the toilet',
      sub: left > 1 ? 'It is water. More or less' : 'There is a little left',
      act: () => {
        use.left = left - 1
        const times = game.tally('toilet')
        game.body.ate('toilet')
        this.gulp(pos, 34, [
          times === 1 ? 'You look at it for a long time. Then you kneel.' : 'You no longer look at it first.',
          'Cool, clear, and never to be spoken of.',
          'You have had worse. You cannot think of when.',
          'The lid falls on your head. Fair enough.'
        ])
      }
    }
  }

  lid(use, pos) { // up it goes, before he aims. Returns what there is to hit (stream.js)
    const [loaded, i] = this.partOf(use)
    const j = loaded.parts.findIndex((part, index) =>
      part.name === 'lid' && index > i && Math.hypot(part.pos[0] - use.pos[0], part.pos[2] - use.pos[2]) < .3
    )
    if (j >= 0 && !this.open(loaded, j)) {
      const start = this.lift(loaded, j)
      start.shut = start.shut ? 0 : 1
      this.states.set(loaded.id + ':' + j, start.shut)
      after(() => this.game.audio.clunk(pos), 350)
    }
    return { kind: 'bowl', part: use, reach: .165,
      at: [pos[0] + use.slide[0], loaded.origin[1] + (use.rim || .4), pos[2] + use.slide[2]] }
  }

  partOf(use) {
    for (const room of this.ship.rooms.values()) {
      const i = room.parts.indexOf(use)
      if (i >= 0) return [room, i]
    }
    return [this.ship.rooms.get(this.ship.current.id), 0]
  }

  surprise(loaded, i, use, pos) { // once in a while something was living in there
    if (use.name !== 'locker' || use.woke || chanceOf('startle', loaded.room.seed, i) > .07) return
    use.woke = 1
    const fauna = this.game.fauna
    const floor = [pos[0], loaded.origin[1], pos[2]]
    for (let index = 0; index < 2; index++) {
      if (fauna.rats.list.length >= fauna.rats.max) fauna.rats.list.shift()
      const room = fauna.make(loaded, floor, .8 + luck.random() * .5)
      room.state = 'flee'
      const holesW = loaded.holesW
      room.target = holesW.length ? holesW[index % holesW.length] : room.home
      fauna.rats.list.push(room)
    }
    this.game.audio.squeak(pos)
    this.game.shake = Math.max(this.game.shake, .25)
  }

  nudge(pos, force = 1, rad = .5, kinds = ['spin', 'swing']) {
    for (const loaded of this.ship.collidersNear(pos)) {
      const i = loaded.parts.findIndex(part =>
        kinds.includes(part.kind) && Math.hypot(...this.world(loaded, part.at).map((v, index) => v - pos[index])) < rad
      )
      if (i >= 0) {
        this.use(loaded, i, force)
        return true
      }
    }
  }

  see(see) {
    const pos = this.game.player.pos
    for (const loaded of this.ship.collidersNear(pos)) {
      for (let i = 0; i < loaded.parts.length; i++) {
        const part = loaded.parts[i]
        if (part.quiet) continue
        const worldPos = part.worldPos ||= this.world(loaded, part.at)
        if (Math.abs(worldPos[0] - pos[0]) > 2.4 || Math.abs(worldPos[2] - pos[2]) > 2.4) continue
        const state = this.states.get(loaded.id + ':' + i)
        if (part.kind === 'tip' && state) continue
        const swung = part.kind === 'door' && this.open(loaded, i)
        const at = swung ? this.leaf(loaded, i, part) : worldPos
        if (part.kind === 'switch') {
          see(worldPos, 1.7, .13, () => ({ label: 'Light switch', act: () => this.use(loaded, i) }))
          continue
        }
        see(at, 2, part.kind === 'door' && !swung ? part.name === 'locker' ? .42 : .3 : .27, () => ({
          act: () => this.use(loaded, i),
          ...part.kind === 'flush'
            ? this.bowl(part, worldPos)
            : part.kind === 'tap' && this.game.save.water < 88 && this.taps.some(tap => tap.tap === part)
            ? { label: 'Drink', sub: 'From the tap', act: () =>
              this.gulp(worldPos, 24, ['It tastes of coins.', 'You drink from your hands. It runs down your sleeves.',
                'Rusty for a second, then cold.']) }
            : part.kind === 'switch'
            ? { label: 'Light switch' }
            : part.kind === 'tap'
            ? { label: this.taps.some(tap =>
                tap.tap === part
              )
              ? 'Turn off the tap'
              : 'Turn on the tap' }
            : part.kind === 'tip'
            ? { label: 'Pick up the ' + part.name }
            : part.kind === 'valve'
            ? { label: state ? 'Open the valve' : 'Close the valve', sub: state ? '' : 'It is hot' }
            : part.kind === 'spin'
            ? { label: (part.name === 'handwheel' ? 'Turn the ' : 'Spin the ') + part.name }
            : part.kind === 'swing'
            ? { label: part.name === 'bag' ? 'Hit the bag' : 'Push the ' + part.name }
            : { label: (this.open(loaded, i) ? 'Close the ' : 'Open the ') + part.name,
              sub: part.jam && !this.game.save.forced?.[loaded.id + ':' + i]
                ? this.game.save.rounds.crowbar ? 'Bent. The crowbar would do it' : 'Bent into its frame'
                : '' }
        }))
      }
    }
  }

  leaf(loaded, i, part) {
    const v = new Vec3(...part.at.map((x, index) => x - part.pos[index]))
    const turn = part.open ? 0 : part.to
    v.applyAxisAngle(new Vec3(...part.axis).normalize(), turn)
    if (part.open && part.at) v.applyAxisAngle(new Vec3(0, 1, 0), -part.to)
    return [loaded.origin[0] + part.pos[0] + v.x, loaded.origin[1] + part.pos[1] + v.y,
      loaded.origin[2] + part.pos[2] + v.z]
  }

  // The big lamps of a room and the glass that belongs to each. Small lights on machines stay as they are
  fittings(loaded) {
    return loaded.fix ||= loaded.lampsW.filter(lamp =>
      lamp.burns !== FLAME && lamp.reach >= 4 && lamp.burns && !lamp.own
    ).map(lamp => {
      const frag = loaded.frag
      const from = []
      for (let index = 0; index < frag.length; index += STRIDE) {
        if (frag[index] === MATERIAL.LAMP &&
          Math.max(frag[index + 8] - frag[index + 5], frag[index + 9] - frag[index + 6],
              frag[index + 10] - frag[index + 7]) > .07 &&
          Math.hypot(
              ...[0, 1, 2].map(i => (frag[index + 5 + i] + frag[index + 8 + i]) / 2 + loaded.origin[i] - lamp.pos[i])
            ) < .85)
        {
          from.push(index)
        }
      }
      return { lamp, size: lamp.burns, from, keep: null }
    })
  }

  light(loaded, on) {
    const fittings = this.fittings(loaded)
    const dark = this.game.save.dark ||= {}
    this.was(loaded)
    if (on) {
      delete dark[loaded.id]
    } else {
      dark[loaded.id] ??= this.game.save.hours
    }
    for (const x of fittings) this.glass(loaded, x, on)
  }

  glass(loaded, x, on) { // one lamp and its glass
    const live = !x.from.length || x.from.some(key => !loaded.gone.has(key))
    x.lamp.burns = on && live && !x.lamp.dead ? x.size : 0
    for (const key of x.from) {
      if (!loaded.gone.has(key)) {
        const [game, , vertexCount] = this.meshOf(loaded, key)
        const frag = loaded.frag
        const first = (frag[key + 3] - vertexCount) * 4
        const count = (frag[key + 4] - vertexCount) * 4
        const { mat, color } = game.attributes
        const keep = x.keep ||= {}
        if (!on) {
          keep[key] ||= [mat.array.slice(first, count), color.array.slice(first, count)]
          for (let i = first; i < count; i += 4) {
            mat.array[i + 3] = 0
            color.array.set([7, 7, 6], i)
          }
        } else if (keep[key]) {
          mat.array.set(keep[key][0], first)
          color.array.set(keep[key][1], first)
        }
        mat.touch()
        color.touch()
      }
    }
  }

  // ---- breaking
  near(loaded, type, x, y, z) {
    const frag = loaded.frag
    for (let index = 0; index < frag.length; index += STRIDE) {
      if (frag[index] === type && Math.abs((frag[index + 5] + frag[index + 8]) / 2 - x) < .03 &&
        Math.abs((frag[index + 6] + frag[index + 9]) / 2 - y) < .03 &&
        Math.abs((frag[index + 7] + frag[index + 10]) / 2 - z) < .03)
      {
        return index
      }
    }
    return -1
  }

  meshOf(loaded, fitting) {
    const frag = loaded.frag
    for (let i = 0; i < loaded.parts.length; i++) {
      const ranges = loaded.parts[i].ranges
      const start = ranges && frag[fitting + 1] >= ranges[0] && frag[fitting + 2] <= ranges[2] &&
        this.live.get(loaded.id + ':' + i)
      if (start) return [start.mesh.geometry, ranges[0], ranges[1]]
    }
    return [loaded.mesh.geometry, 0, 0]
  }

  // Nearest breakable thing along a line: { kind, loaded, distance }. Boxes a little wider than the thing (fat), so
  // that a thin tube can be hit
  aim(eye, v, max, fat) {
    // it lies inside the pod's own box: past that only what is drawn counts
    let best = null
    let most = max
    const seen = new Set([...this.ship.collidersNear(eye),
      ...[...this.ship.visible].map(id => this.ship.rooms.get(id))])
    for (const loaded of seen) {
      if (!loaded?.frag) continue
      const frag = loaded.frag
      const origin = eye.map((at, i) => at - loaded.origin[i])
      for (let kind = 0; kind < frag.length; kind += STRIDE) {
        if (loaded.gone.has(kind)) continue
        if (frag[kind] === HOOP) {
          const limit = best ? most : max + .4
          const distance = this.hoop(loaded, kind, origin, v, best ? most : max + 2.5)
          if (distance < limit || !best && distance < max + 2.5 && !touch(loaded, origin, v, distance - .12)) {
            most = distance
            best = { kind, loaded, distance }
          }
          continue
        }
        if ((frag[kind] === MATERIAL.SIGN || frag[kind] === PLAN) && !this.isLit(loaded, kind) ||
          (loaded.room.type === 'lift' || loaded.room.type === 'tram') &&
            (frag[kind] === MATERIAL.SIGN ||
              frag[kind] === MATERIAL.LAMP &&
                Math.max(frag[kind + 8] - frag[kind + 5], frag[kind + 10] - frag[kind + 7]) > 1.5))
        {
          continue
        }
        let distance = 0
        let nearest = most
        for (let index = 0; index < 3 && distance <= nearest; index++) {
          const i = 1 / (v[index] || 1e-9)
          let u = (frag[kind + 5 + index] - fat - origin[index]) * i
          let width = (frag[kind + 8 + index] + fat - origin[index]) * i
          if (u > width) [u, width] = [width, u]
          if (u > distance) distance = u
          if (width < nearest) nearest = width
        }
        if (distance <= nearest && distance < most) {
          most = distance
          best = { kind, loaded, distance }
        }
      }
    }
    return best
  }

  hoop(loaded, fitting, origin, v, max) { // a thin ring is hit only where it is: how far along the line, or max
    const frag = loaded.frag
    const [game, , vertexCount] = this.meshOf(loaded, fitting)
    const points = game.attributes.position.array
    let best = max
    for (let index = frag[fitting + 3] - vertexCount; index < frag[fitting + 4] - vertexCount; index++) {
      const at = [points[index * 3] - origin[0], points[index * 3 + 1] - origin[1], points[index * 3 + 2] - origin[2]]
      const type = at[0] * v[0] + at[1] * v[1] + at[2] * v[2]
      if (type > 0 && type < best && at[0] ** 2 + at[1] ** 2 + at[2] ** 2 - type * type < .01) best = type
    }
    return best
  }

  hit(eye, v, max, fat) {
    // a bullet beside the glass is a bullet in the frame
    const game = this.game
    const hit = this.aim(eye, v, max, fat)
    if (!hit) return null
    let face = null
    if (hit.loaded.frag[hit.kind] === MATERIAL.SCREEN) {
      face = game.impacts.find(eye, v, hit.distance + .4)
      if (face?.layer !== MATERIAL.SCREEN) {
        if (fat < .05) return null
        face = null
      }
    }
    const { loaded, kind } = hit
    const frag = loaded.frag
    const lamp = frag[kind] === HOOP ? MATERIAL.LAMP : frag[kind]
    const center = [0, 1, 2].map(i => (frag[kind + 5 + i] + frag[kind + 8 + i]) / 2)
    const pos = this.world(loaded, center)
    const size = Math.max(...[0, 1, 2].map(i => frag[kind + 8 + i] - frag[kind + 5 + i]))
    const at = eye.map((at, i) => at + v[i] * Math.max(0, hit.distance))
    const lit = this.isLit(loaded, kind)
    // nobody breaks a flowerpot with a plant in it
    if (lamp === MATERIAL.CERAMIC &&
      loaded.pots.some(pot =>
        Math.hypot(pot[0] - center[0], pot[2] - center[2]) < .3 && Math.abs(pot[1] - center[1]) < .5
      ))
    {
      game.audio.clang(pos, 3.4, 1)
      return { loud: 8 }
    }
    this.was(loaded)
    if (lamp === PLAN) return this.field(loaded, kind, v, at, fat > .05)
    const hue = lamp === BULB &&
      [...this.meshOf(loaded, kind)[0].attributes.color.array.slice((frag[kind + 3] - this.meshOf(loaded, kind)[2]) * 4,
        (frag[kind + 3] - this.meshOf(loaded, kind)[2]) * 4 + 3)]
    const sounds = this.broken[loaded.id] ||= []
    const boxes = []
    for (const index of frag[kind] === MATERIAL.SIGN
      ? this.board(loaded, kind)
      : frag[kind] === MATERIAL.LAMP || lamp === MATERIAL.GLOW
      ? this.group(loaded, kind)
      : [kind])
    {
      this.blank(loaded, index, boxes)
      if (sounds.length < 60) {
        sounds.push([frag[index], ...[0, 1, 2].map(i => +((frag[index + 5 + i] + frag[index + 8 + i]) / 2).toFixed(3))])
      }
    }
    this.sweep(loaded, boxes)
    this.wake(pos, size * .7 + .1)
    const ids = Object.keys(this.broken)
    if (ids.length > 160) delete this.broken[ids[0]]
    if (lamp === BULB) {
      game.impacts.juice(pos, v, hue, Math.min(1.6, .5 + size * 4))
      game.audio.squelch(pos, Math.min(1, .45 + size * 2))
      return { loud: 4, soft: 1 }
    }
    if (lamp === MATERIAL.GLOW) {
      this.burst('glass', loaded, pos, v, 5 + size * 30 | 0, size)
      game.audio.smash(pos, size > .15)
    } else if (lamp === MATERIAL.CERAMIC) {
      this.burst('pale', loaded, pos, v, 5 + size * 26 | 0, size)
      game.audio.smash(pos, size > .2)
    } else {
      if (lamp === MATERIAL.SIGN || frag[kind] === HOOP) this.burst('glass', loaded, at, v, 9, .12)
      if (!face) {
        this.burst('dark', loaded, (lamp === MATERIAL.LAMP || lamp === MATERIAL.SIGN) && size > .5 ? at : pos, v,
          7 + size * 8 | 0, Math.min(.4, size))
      }
      if (lit) {
        this.burst('spark', loaded, at, v, 14, .1)
        game.audio.pop(pos)
      } else {
        game.audio.smash(pos, true)
      }
    }
    if (face) game.shards.screen(face, v, fat > .05)
    if (lamp === MATERIAL.SIGN) {
      const impact = game.impacts.find(eye, v, hit.distance + .4)
      if (impact) game.impacts.arrive(eye, v, impact, fat > .05)
    }
    if (lamp === MATERIAL.SCREEN) this.dead(loaded, pos)
    if (lamp === MATERIAL.LAMP) this.nudge(at, .8, .5, ['swing'])
    if (lit && lamp === MATERIAL.LAMP && size > .08 && !game.save.felt.smash) {
      game.save.felt.smash = 1
      game.ui.say('It goes out with a bang. A little more dark, and you made it.', 6)
    }
    return { loud: 11 }
  }

  // A bullet in the padding of a lit pod: the light round it hangs on wires behind there, and four times in ten that is
  // the end of it
  wires(hit, v) {
    const loaded = hit.loaded
    const frag = loaded?.frag
    if (!frag) return
    const pos = hit.pos.map((x, i) => x - loaded.origin[i])
    for (let key = 0; key < frag.length; key += STRIDE) {
      if (frag[key] !== HOOP || loaded.gone.has(key)) continue
      const along = [0, 1, 2].map(i => frag[key + 8 + i] - frag[key + 5 + i])
      const thin = along[0] < along[2] ? 0 : 2
      if (![0, 1, 2].every(i =>
        pos[i] > frag[key + 5 + i] - (i === thin ? .5 : 0) && pos[i] < frag[key + 8 + i] + (i === thin ? .5 : 0)
      )) {
        continue
      }
      if (luck.chance(.4)) {
        const [game, , vertexCount] = this.meshOf(loaded, key)
        const points = game.attributes.position.array
        const count = (frag[key + 3] - vertexCount) * 3
        this.hit([0, 1, 2].map(i => points[count + i] + loaded.origin[i] - v[i] * .1), v, .3, .02)
      }
      return
    }
  }

  dead(loaded, pos) {
    for (const use of loaded.uses) {
      if (use.type === 'terminal' && Math.hypot(...use.worldPos.map((v, i) => v - pos[i])) < 1) {
        use.off = use.shot = 1
      }
    }
  }

  board(loaded, kind) { // all the lines of one sign go out together
    const frag = loaded.frag
    const group = [kind]
    for (let i = 0; i < group.length; i++) {
      for (let key = 0; key < frag.length; key += STRIDE) {
        if (frag[key] === MATERIAL.SIGN && !group.includes(key) && !loaded.gone.has(key) &&
          [0, 1, 2].every(start =>
            frag[key + 5 + start] < frag[group[i] + 8 + start] + .06 &&
            frag[group[i] + 5 + start] < frag[key + 8 + start] + .06
          ))
        {
          group.push(key)
        }
      }
    }
    return group
  }

  isLit(loaded, fitting) {
    const [game, , count] = this.meshOf(loaded, fitting)
    return game.attributes.mat.array[(loaded.frag[fitting + 3] - count) * 4 + 3] > 0
  }

  // the other tubes in the same fitting
  group(loaded, fitting) {
    if (loaded.frag[fitting] === MATERIAL.GLOW) return this.glassware(loaded, fitting)
    const frag = loaded.frag
    const out = []
    const centerOf = at => [0, 1, 2].map(i => (frag[at + 5 + i] + frag[at + 8 + i]) / 2)
    const start = centerOf(fitting)
    const big = Math.max(...[0, 1, 2].map(i => frag[fitting + 8 + i] - frag[fitting + 5 + i])) > .07
    for (let key = 0; key < frag.length; key += STRIDE) {
      if (frag[key] === MATERIAL.LAMP && !loaded.gone.has(key) &&
        (key === fitting || big && Math.hypot(...centerOf(key).map((v, i) => v - start[i])) < .28))
      {
        out.push(key)
      }
    }
    return out
  }

  // a flask is what is in it, the glass above that, and a stopper: everything on the same axis that touches
  glassware(loaded, fitting) {
    const frag = loaded.frag
    const group = [fitting]
    const mid = (at, start) => (frag[at + 5 + start] + frag[at + 8 + start]) / 2
    for (let more = true; more;) {
      more = false
      for (let at = 0; at < frag.length; at += STRIDE) {
        if ((frag[at] === MATERIAL.GLOW || frag[at] === MATERIAL.CERAMIC) && !group.includes(at) &&
          !loaded.gone.has(at) &&
          group.some(other =>
            Math.hypot(mid(other, 0) - mid(at, 0), mid(other, 2) - mid(at, 2)) < .012 &&
            frag[other + 6] < frag[at + 9] + .006 &&
            frag[at + 6] < frag[other + 9] + .006
          ))
        {
          group.push(at)
          more = true
        }
      }
    }
    return group
  }

  // the red spot that says where he is
  dot(loaded) {
    const frag = loaded.frag
    const [game] = this.meshOf(loaded, 0)
    const marks = game.attributes.mat.array
    const centerOf = at => [0, 1, 2].map(i => (frag[at + 5 + i] + frag[at + 8 + i]) / 2)
    let on = null
    for (let at = 0; at < frag.length; at += STRIDE) {
      if (frag[at] === PLAN) {
        on = centerOf(at)
        break
      }
    }
    if (on) {
      for (let key = 0; key < frag.length; key += STRIDE) {
        if (frag[key] === MATERIAL.SIGN && !loaded.gone.has(key) && marks[frag[key + 3] * 4] === MATERIAL.GLOW &&
          frag[key + 9] - frag[key + 6] < .04 &&
          Math.hypot(...centerOf(key).map((x, i) => x - on[i])) < 2.6)
        {
          this.blank(loaded, key, [])
        }
      }
    }
  }

  // How much light the lamps of a room give. was(loaded) before anything is put out or on, and at the next picture the
  // bounced light is told
  power(loaded) {
    let sum = 0
    for (const lamp of loaded.lampsW) {
      if (lamp.burns && !lamp.own && !lamp.idle) sum += Math.max(...lamp.color) * (lamp.reach > 5 ? 3 : 1)
    }
    return sum
  }

  was(loaded) {
    this.before ||= new Map()
    if (!this.before.has(loaded)) this.before.set(loaded, this.power(loaded))
  }

  // the lit plan on the wall: what he hits goes dark, and sooner or later a wire goes, and everything with it
  field(loaded, fitting, v, at, bar) {
    const game = this.game
    const frag = loaded.frag
    const all = []
    const sounds = this.broken[loaded.id] ||= []
    let count = 0
    for (let key = 0; key < frag.length; key += STRIDE) {
      if (frag[key] === PLAN) loaded.gone.has(key) ? count++ : all.push(key)
    }
    const dead = luck.chance(.06 + count * .05) || all.length < 4
    const key = at => [frag[at], ...[0, 1, 2].map(i => +((frag[at + 5 + i] + frag[at + 8 + i]) / 2).toFixed(3))]
    for (const index of dead ? all : [fitting]) this.blank(loaded, index, [])
    if (dead) {
      this.dot(loaded)
      this.broken[loaded.id] = sounds.filter(at => at[0] !== PLAN)
      this.broken[loaded.id].push([PLAN, 'all'])
      game.audio.pop(at)
    } else {
      sounds.push(key(fitting))
      game.audio.pop(at)
    }
    this.burst('spark', loaded, at, v, dead ? 26 : 9, .1)
    const impact = game.impacts.find([0, 1, 2].map(i => at[i] - v[i] * .3), v, .6)
    if (impact) game.shards.other(impact, v, bar)
    return { loud: 13 }
  }

  // a lit sign, or a ring of light: only what shone goes dark, and the lamp that stood for it
  douse(loaded, fitting) {
    // digits and letters on a dark ground are a display: nothing is left on it. The first corners belong to its empty
    // margin
    const frag = loaded.frag
    const [game, , vertexCount] = this.meshOf(loaded, fitting)
    const { mat, color } = game.attributes
    const ring = frag[fitting] === HOOP
    for (let index = frag[fitting + 3] - vertexCount; index < frag[fitting + 4] - vertexCount; index++) {
      mat.array[index * 4 + 3] = 0
      if (ring) {
        color.array.set([7, 9, 10], index * 4)
      } else {
        const dim = mat.array[index * 4] === MATERIAL.GLOW ? .1 : .45
        for (let i = 0; i < 3; i++) color.array[index * 4 + i] *= dim
      }
    }
    const backTint = color.array.subarray((frag[fitting + 3] - vertexCount) * 4,
      (frag[fitting + 3] - vertexCount) * 4 + 3)
    const upper = Math.max(...backTint)
    if (!ring && mat.array[(frag[fitting + 3] - vertexCount) * 4] === MATERIAL.SIGN && upper < 20 &&
      upper - Math.min(...backTint) < 4)
    {
      const attributes = game.attributes.uv
      const start = frag[fitting + 3] - vertexCount
      const u = (attributes.array[start * 2] + attributes.array[start * 2 + 4]) / 2
      const v = (attributes.array[start * 2 + 1] + attributes.array[start * 2 + 5]) / 2
      for (let index = start; index < frag[fitting + 4] - vertexCount; index++) {
        if (mat.array[index * 4] === MATERIAL.SIGN) {
          attributes.array[index * 2] = u
          attributes.array[index * 2 + 1] = v
        }
      }
      attributes.touch()
    }
    mat.touch()
    color.touch()
    if (!ring && loaded.room.type === 'corridor') return
    const center = this.world(loaded, [0, 1, 2].map(i => (frag[fitting + 5 + i] + frag[fitting + 8 + i]) / 2))
    let bright = .8
    let thisLamp = null
    for (const lamp of loaded.lampsW) {
      const distance = Math.hypot(...lamp.pos.map((v, i) => v - center[i]))
      if (lamp.burns && lamp.reach <= 7 && distance < bright) {
        bright = distance
        thisLamp = lamp
      }
    }
    if (thisLamp) {
      thisLamp.burns = 0
      thisLamp.dead = 1
    }
  }

  // a lamp or screen goes dark where it is, china is swept away with its label and lid
  blank(loaded, fitting, boxes) {
    const frag = loaded.frag
    if (frag[fitting] === BULB) return this.pluck(loaded, fitting)
    if (frag[fitting] === MATERIAL.SIGN || frag[fitting] === HOOP || frag[fitting] === PLAN) {
      loaded.gone.add(fitting)
      return this.douse(loaded, fitting)
    }
    loaded.gone.add(fitting)
    const [game, firstIndex, vertexCount] = this.meshOf(loaded, fitting)
    if (frag[fitting] === MATERIAL.CERAMIC || frag[fitting] === MATERIAL.GLOW) {
      this.zero(game.index, frag[fitting + 1] - firstIndex, frag[fitting + 2] - firstIndex)
      if (!firstIndex) boxes.push([0, 1, 2, 3, 4, 5].map(i => frag[fitting + 5 + i] + (i < 3 ? -.012 : .012)))
      return
    }
    const { mat, color } = game.attributes
    for (let index = frag[fitting + 3] - vertexCount; index < frag[fitting + 4] - vertexCount; index++) {
      mat.array[index * 4 + 3] = 0
      if (frag[fitting] === MATERIAL.LAMP) color.array.set([5, 5, 5], index * 4)
    }
    mat.touch()
    color.touch()
    if (frag[fitting] !== MATERIAL.LAMP && frag[fitting] !== MATERIAL.SCREEN) return
    // a long tube: everything that hangs along it
    const center = this.world(loaded, [0, 1, 2].map(i => (frag[fitting + 5 + i] + frag[fitting + 8 + i]) / 2))
    if (frag[fitting] === MATERIAL.LAMP &&
      Math.max(...[0, 1, 2].map(i => frag[fitting + 8 + i] - frag[fitting + 5 + i])) > 1.5)
    {
      for (const lamp of loaded.lampsW) {
        if (lamp.burns && !lamp.own && Math.hypot(...[0, 1, 2].map(i => {
              const x = lamp.pos[i] - loaded.origin[i]
              return Math.max(frag[fitting + 5 + i] - x, 0, x - frag[fitting + 8 + i])
            })) < (lamp.reach > 12 ? 2 : .75))
        {
          lamp.burns = 0
        }
      }
      return
    }
    const own = Math.max(...[0, 1, 2].map(i => frag[fitting + 8 + i] - frag[fitting + 5 + i]))
    let limit = frag[fitting] === MATERIAL.LAMP ? own > .2 ? 1.1 : .75 : .52
    let thisLamp = null /* a tube's light hangs up to a metre in front of it */
    for (const lamp of loaded.lampsW) {
      const distance = Math.hypot(lamp.pos[0] - center[0], lamp.pos[1] - center[1], lamp.pos[2] - center[2]) +
        (lamp.own ? .4 : 0) /* a robot arm that happens to pass by */
      if (lamp.burns && distance < limit && !(lamp.own && own > .5)) {
        limit = distance
        thisLamp = lamp
      }
    }
    // small lamps that share one light: each takes its part of it
    if (thisLamp && frag[fitting] === MATERIAL.LAMP && own > .2 && own < .5) {
      let all = 0
      let left = 0
      for (let key = 0; key < frag.length; key += STRIDE) {
        if (frag[key] === MATERIAL.LAMP && Math.abs(Math.max(...[0, 1, 2].map(i =>
              frag[key + 8 + i] - frag[key + 5 + i]
            )) - own) < .01 &&
          Math.hypot(
              ...[0, 1, 2].map(i => (frag[key + 5 + i] + frag[key + 8 + i]) / 2 + loaded.origin[i] - thisLamp.pos[i])
            ) < 1.1)
        {
          all++
          if (!loaded.gone.has(key)) left++
        }
      }
      if (left) {
        thisLamp.full ||= [...thisLamp.color]
        thisLamp.color = thisLamp.full.map(v => v * left / all)
        return
      }
    }
    // a line of light in the wall: with the last piece of it
    if (frag[fitting] === MATERIAL.LAMP && own > .8) {
      for (const lamp of loaded.lampsW) {
        if (lamp.strip && lamp.burns && !lamp.dead) {
          let near = 0
          let left = 0
          for (let key = 0; key < frag.length; key += STRIDE) {
            if (frag[key] === MATERIAL.LAMP && frag[key + 8] - frag[key + 5] + frag[key + 10] - frag[key + 7] > .8 &&
              Math.hypot(...[0, 1, 2].map(i => {
                  const x = lamp.pos[i] - loaded.origin[i]
                  return Math.max(frag[key + 5 + i] - x, 0, x - frag[key + 8 + i])
                })) < 1.6)
            {
              near++
              if (!loaded.gone.has(key)) left++
            }
          }
          if (near && !left) {
            lamp.burns = 0
            lamp.dead = 1
          }
        }
      }
    }
    if (thisLamp &&
      (frag[fitting] === MATERIAL.SCREEN ||
        Math.max(...[0, 1, 2].map(i => frag[fitting + 8 + i] - frag[fitting + 5 + i])) > .05))
    {
      thisLamp.burns = 0
    }
  }

  bulbLamp(loaded, fitting) {
    let bright = 1.6
    let thisLamp = null
    for (const lamp of loaded.lampsW) {
      if ((lamp.reach > 3 && lamp.reach <= 3.5 || lamp.reach === 9) && (lamp.burns === 1 || lamp.full)) {
        const distance = Math.hypot(
          ...[0, 1, 2].map(i =>
            (loaded.frag[fitting + 5 + i] + loaded.frag[fitting + 8 + i]) / 2 + loaded.origin[i] - lamp.pos[i]
          )
        )
        if (distance < bright) {
          bright = distance
          thisLamp = lamp
        }
      }
    }
    return thisLamp
  }

  // one bulb less on a plant: its light is shared by those that shine, and goes out with the last
  pluck(loaded, fitting) {
    const frag = loaded.frag
    const shines = at => {
      const [game, , vertexCount] = this.meshOf(loaded, at)
      const colors = game.attributes.color.array
      const start = (frag[at + 3] - vertexCount) * 4
      return game.attributes.mat.array[start] === MATERIAL.GLOW &&
        Math.max(colors[start], colors[start + 1], colors[start + 2]) > 30
    }
    const lit = shines(fitting)
    loaded.gone.add(fitting)
    const [game, firstIndex] = this.meshOf(loaded, fitting)
    this.zero(game.index, frag[fitting + 1] - firstIndex, frag[fitting + 2] - firstIndex)
    const lamp = lit && this.bulbLamp(loaded, fitting)
    if (!lamp) return
    let left = 0
    let all = 0
    for (let at = 0; at < frag.length; at += STRIDE) {
      if (frag[at] === BULB && shines(at) && this.bulbLamp(loaded, at) === lamp) {
        all++
        if (!loaded.gone.has(at)) left++
      }
    }
    lamp.full ||= [...lamp.color]
    lamp.color = lamp.full.map(v => v * left / all)
    if (!left) lamp.burns = 0
  }

  sweep(loaded, boxes) {
    if (!boxes.length) return
    const geometry = loaded.mesh.geometry
    const points = geometry.attributes.position.array
    const indices = geometry.index.array
    let any = false
    const inside = (box, v) =>
      points[v] > box[0] && points[v] < box[3] && points[v + 1] > box[1] && points[v + 1] < box[4] &&
      points[v + 2] > box[2] && points[v + 2] < box[5]
    for (let i = 0; i < indices.length; i += 3) {
      const corner = indices[i] * 3
      for (const box of boxes) {
        if (inside(box, corner) && inside(box, indices[i + 1] * 3) && inside(box, indices[i + 2] * 3)) {
          indices[i] = indices[i + 1] = indices[i + 2] = 0
          any = true
          break
        }
      }
    }
    if (any) geometry.index.touch()
  }

  crateGone(loaded, crate) {
    crate.gone = 1
    this.zero(loaded.mesh.geometry.index, ...crate.ranges)
    loaded.colliders.fill(-99, crate.hit, crate.hit + 6)
  }

  // Whatever else the bar meets: the first triangle on the way tells what it is made of
  touch(eye, v, max) {
    const game = this.game
    const origin = this.renderer.origin
    const audio = game.audio
    const meshes = [...this.live.values()].filter(start => start.mesh.visible).map(start => start.mesh)
    for (const loaded of this.ship.collidersNear(eye)) {
      if (loaded.mesh.visible) meshes.push(loaded.mesh)
    }
    for (const door of this.ship.doors.values()) {
      if (door.mesh?.visible && Math.hypot(door.pos[0] - eye[0], door.pos[2] - eye[2]) < 3.5) meshes.push(door.mesh)
    }
    for (const limit of meshes) limit.updateMatrixWorld()
    const hit = new Ray(new Vec3(eye[0] - origin[0], eye[1], eye[2] - origin[2]), new Vec3(...v), max).first(meshes)
    if (!hit) return null
    const pos = [hit.point.x + origin[0], hit.point.y, hit.point.z + origin[2]]
    const impact = game.impacts.find(eye, v, max)
    const length = impact && Math.abs(impact.distance - hit.distance) < .02
      ? impact.layer
      : hit.mesh.geometry.attributes.mat.array[hit.corners[0] * 4]
    const of = length === MATERIAL.CERAMIC && impact?.layer === length ? impact.of : ''
    const fitting = of ? KIND[of] : kindOf(length)
    const before = pos.map((x, i) => x - v[i] * .03)
    const here = this.ship.rooms.get(this.ship.current?.id)
    for (const loaded of this.ship.collidersNear(eye)) {
      for (const crate of loaded.crates) {
        const eye = this.world(loaded, crate.pos)
        if (!crate.gone &&
          Math.hypot(pos[0] - eye[0], pos[2] - eye[2]) < Math.max(crate.size[0], crate.size[2]) * .72 &&
          pos[1] > eye[1] - .03 &&
          pos[1] < eye[1] + crate.size[1] + .05 && fitting === 'wood')
        {
          return this.crate(loaded, crate, eye, v, before)
        }
      }
    }
    if (of === 'card' || of === 'plastic') {
      game.impacts.dull(of, pos, 1)
    } else if (fitting === 'iron') {
      audio.clang(pos,
        length === MATERIAL.STEEL ? 1.15 : length === MATERIAL.GRATE ? 1.7 : length === MATERIAL.PANEL || of ? .78 : .9,
        length === MATERIAL.PANEL || of ? .25 : 0)
    } else if (fitting === 'stone') {
      audio.clang(pos, 3.4, 1)
    } else if (fitting === 'glass') {
      audio.clang(pos, 4, 1)
    } else if (fitting === 'wood') {
      audio.crack(pos)
    } else if (length === MATERIAL.FLESH || length === MATERIAL.MOSS || length === MATERIAL.LEAF) {
      audio.squelch(pos, .7)
    } else {
      audio.thud(pos)
    }
    if (impact) {
      if (impact.kind === 6 ||
        impact.layer === MATERIAL.WATER && impact.geometry.attributes.mat.array[impact.corner * 4 + 3] >= 132 ||
        impact.layer === MATERIAL.CERAMIC && impact.geometry.attributes.mat.array[impact.corner * 4 + 3] === 6)
      {
        const along = game.shards.other(impact, v, true)
        if (along) return along
      }
      game.impacts.arrive(eye, v, impact, true)
      game.react.hit(impact, v, true)
    }
    this.nudge(pos, .7, .55)
    return { loud: LOUD[fitting] }
  }

  crate(loaded, crate, eye, v, pos) {
    const game = this.game
    game.audio.crack(pos)
    crate.health = (crate.health ?? 2) - 1
    this.burst('wood', loaded, pos, v.map(x => -x), 2, .05)
    if (crate.health > 0) return { loud: 10 }
    this.crateGone(loaded, crate)
    this.wake(this.world(loaded, crate.pos), Math.max(...crate.size) + .1)
    ;(this.broken[loaded.id] ||= []).push(['c', ...crate.pos.map(x => +x.toFixed(3))])
    this.burst('wood', loaded, [eye[0], eye[1] + crate.size[1] / 2, eye[2]], v, 13, crate.size[0] * .6)
    game.audio.thud(eye)
    const normal = 300 + loaded.crates.indexOf(crate)
    const chance = chanceOf('crate', loaded.room.seed, normal)
    if (chance < .62) {
      game.drop(loaded,
        ['can', 'can', 'bottle', 'battery', 'rounds', 'meds', 'fuse', 'filter', 'coil',
          'gasket'][numberOf('in the crate', loaded.room.seed, normal) % 10], [eye[0], eye[1] + .015, eye[2]], normal)
    } else if (!game.save.felt.straw) {
      game.save.felt.straw = 1
      game.ui.say('Straw, and the shape of something that has already been taken out.', 5)
    }
    return { loud: 13 }
  }

  // How high the first thing drawn below a place is. Every loose bit asks for itself, or those that fly past the edge
  // of a table lie down in the air beside it
  below(loaded, pos) {
    const origin = loaded.origin
    const hit = touch(loaded, [pos[0] - origin[0], pos[1] - origin[1] + .03, pos[2] - origin[2]], [0, -1, 0], 6)
    if (hit) return pos[1] + .03 - hit[0]
    const [distance] = this.ship.ray([pos[0], pos[1] + .03, pos[2]], [0, -1, 0], 6)
    return distance < 5.9 ? pos[1] + .03 - distance : origin[1]
  }

  // what they lay on is gone
  wake(pos, radius) {
    for (const key in this.herds) {
      for (const start of this.herds[key].list) {
        if (start.rest && Math.abs(start.pos[0] - pos[0]) < radius && Math.abs(start.pos[2] - pos[2]) < radius &&
          Math.abs(start.pos[1] - pos[1]) < radius)
        {
          start.rest = 0
          start.velocity = [0, 0, 0]
          start.spin = 0
        }
      }
    }
  }

  burst(kind, loaded, pos, v, count, spread) {
    if (kind === 'spark') return this.game.impacts.sparks(pos, v, count, .8)
    const herd = this.herds[kind]
    const [down] = this.ship.ray([pos[0], pos[1] + .02, pos[2]], [0, -1, 0], 6)
    const floor = down < 5.9 ? pos[1] + .02 - down : loaded.origin[1]
    const swing = () => luck.random() * 2 - 1
    for (let i = 0; i < count; i++) {
      if (herd.list.length >= herd.max) herd.list.shift()
      const speed = kind === 'drop' ? 1.5 : 1.1
      herd.list.push({ loaded, pos: pos.map((at, index) => at + swing() * spread * .5),
        velocity: [v[0] * speed * .6 + swing() * speed, luck.random() * speed + .7,
          v[2] * speed * .6 + swing() * speed], yaw: swing() * 3, phase: swing() * 3, spin: swing() * 14, speed: 0,
        id: 0, size: .55 + luck.random() * .9, time: kind === 'drop' ? .5 + luck.random() * .4 : 90, floor })
    }
  }

  // His flashlight went out: what it threw back from walls and floor is still in the average, and has to go with it.
  // Not where the room's own lamps give most of the light: nobody sees it there
  unlit() {
    const world = this.ship
    const pos = this.game.player.pos
    const far = loaded => Math.hypot(...[0, 1, 2].map(i => Math.max(loaded.min[i] - pos[i], 0, pos[i] - loaded.max[i])))
    for (const loaded of [...world.rooms.values()].filter(loaded =>
      (loaded.id === world.current?.id || world.visible.has(loaded.id)) && far(loaded) < 12
    ).sort((
      one,
      other
    ) => far(one) - far(other)).slice(0, 4)) {
      const power = this.power(loaded)
      const left = power / (power + TORCH)
      if (left < .7) this.renderer.light.cut(loaded.id, loaded.min, loaded.max, left)
    }
  }

  update(dt) {
    if (this.before?.size) {
      for (const [loaded, amount] of this.before) {
        const power = this.power(loaded)
        if (this.ship.rooms.get(loaded.id) === loaded && Math.abs(amount - power) > .02 * amount) {
          this.renderer.light.cut(loaded.id, loaded.min, loaded.max, power / (amount || power))
        }
      }
      this.before.clear()
    }
    for (const start of this.live.values()) {
      const part = start.part
      if (part.kind === 'spin') {
        if (Math.abs(start.speed) > .02) {
          start.angle += start.speed * dt
          start.speed *= Math.exp(-dt * (part.name === 'globe' ? .28 : .85))
        } else {
          start.speed = 0
        }
      } else if (part.kind === 'swing') {
        const length = part.name === 'lamp' ? 1.1 : 1.5
        if (Math.abs(start.speed) + Math.abs(start.angle) > .004) {
          start.speed += (-9.8 / length * Math.sin(start.angle) - start.speed * .22) * dt
          start.angle += start.speed * dt
        } else {
          start.angle = start.speed = 0
        }
      } else {
        const shut = start.shut
        const pace = part.kind === 'valve' ? .55 : part.kind === 'tip' ? 2.4 : 3.2
        start.open += Math.sign(shut - start.open) * Math.min(Math.abs(shut - start.open), dt * pace)
      }
      this.place(start)
    }
    for (const tap of this.taps) {
      tap.mesh.visible = tap.loaded.mesh.visible
      tap.mesh.position.set(tap.pos[0] - this.renderer.origin[0], tap.pos[1], tap.pos[2] - this.renderer.origin[2])
      if ((tap.dripWait -= dt) < 0) {
        tap.dripWait = .45
        this.game.audio.noise(tap.pos, .05, .6, 2100, .6, 'bandpass', .3, .1)
      }
      tap.time -= dt
    }
    this.taps = this.taps.filter(tap => tap.time > 0 || (this.renderer.scene.remove(tap.mesh), false))
    this.looks = 10
    for (const key in this.herds) {
      const herd = this.herds[key]
      if (herd.list.length) {
        herd.list = herd.list.filter(start => (start.time -= dt) > 0)
        for (const bit of herd.list) {
          if (bit.rest) continue
          if (bit.velocity[1] > 0 && bit.velocity[1] <= 9.8 * dt && this.looks > 0) {
            this.looks--
            bit.floor = this.below(bit.loaded, bit.pos)
          } /* on its way down now: onto what? */
          bit.velocity[1] -= 9.8 * dt
          if (bit.slow) {
            const damp = Math.exp(-dt * 9.8 / bit.slow)
            const phase = bit.time * 3.1 + bit.offset
            bit.velocity[1] *= bit.velocity[1] > 0 ? Math.exp(-dt * 3) : damp
            for (const i of [0, 2]) {
              bit.velocity[i] = bit.velocity[i] * Math.exp(-dt * 2.2) + Math.sin(phase + i) * bit.slow * dt * 2.2
            }
            bit.spin *= Math.exp(-dt * 1.5)
            bit.phase += Math.sin(phase * 1.4) * dt * 1.6
          } /* feathers, pages, leaves */
          const pos = [bit.pos[0] + bit.velocity[0] * dt, bit.pos[1] + bit.velocity[1] * dt,
            bit.pos[2] + bit.velocity[2] * dt]
          if (pos[1] <= bit.floor + .004) {
            // past the edge of the table by now: further down it goes
            if (this.looks <= 0) continue
            this.looks--
            const floor = this.below(bit.loaded, [pos[0], Math.max(bit.pos[1], bit.floor + .004), pos[2]])
            if (floor < bit.floor - .008) {
              bit.floor = floor
              bit.pos = pos
              bit.phase += bit.spin * dt
              continue
            }
            bit.floor = floor
            pos[1] = bit.floor + .004
            bit.velocity[1] *= -.28
            bit.velocity[0] *= .5
            bit.velocity[2] *= .5
            bit.spin *= .4
            if (Math.abs(bit.velocity[1]) < .35) {
              bit.rest = 1
              bit.phase = 0
            }
          }
          bit.pos = pos
          bit.phase += bit.spin * dt
        }
      } else if (!herd.geometry.instanceCount) continue
      herd.sync(this.renderer.origin)
    }
  }
}
