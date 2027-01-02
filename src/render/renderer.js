// The picture: everything that is on the graphics chip, and the order in which a picture is made. How the scene itself
// is drawn is in picture.js, what is done to it afterwards in finish.js.
import { Vec3, Mat4, Sight } from '../lib/maths.js'
import { Group, Camera } from '../lib/things.js'
import { openDevice, pictureOf, repaint, sampler, Target, Given, Uniform, making } from '../lib/gpu.js'
import { Material } from '../lib/material.js'
import { carry } from '../lib/carry.js'
import { Sender } from '../lib/send.js'
import { LIB, FIELD, surfaceShaders, SMALL, SIGHTS, HOLES, HOLE, GL_DRAW, NUMBERS, GIVEN, SHEET, SLOTS } from './lib.js'
import { BRDF } from './shine.js'
import { DIALS } from './gfx.js'
import { Pick } from './pick.js'
import { bakeMaterials } from './bake.js'
import { addFinishes, giveFinishes } from './finished.js'
import { TODAY } from '../looks/today.js'
import { LightField } from './lightfield.js'
import { Shade } from './shade.js'
import { FarMemory } from './farmemory.js'
import { Numbers } from './numbers.js'
import { Picture } from './picture.js'
import { Finish } from './finish.js'
import { poseAny } from './poses.js'
import { noiseData, NOISE_N } from '../ship/core.js'
import { drawAtlas } from './atlas.js'

// of the graphics settings, those that take effect at once
const liveNumbers = gfx => {
  const numbers = gfx.numbers()
  const used = {}
  for (const dial of DIALS) {
    if (dial.live) {
      for (const key in dial.of[gfx.get(dial.key)][1]) used[key] = numbers[key]
    }
  }
  used.lamps = numbers.lamps
  return used
}

// What the builder (ship/geo.js) gives every corner
const LISTS = { position: 'float32x3', normal: 'snorm8x4', uv: 'float32x2', color: 'unorm8x4', mat: 'unorm8x4' }

const MOVING = [poseAny()] // how animals and people move, for what is drawn as a herd
const SURFACE = {
  // ap: the spot in the ship its dirt belongs to. uvd: uv, and how dirty
  attributes: LISTS,
  gives: { wp: 'vec3f', ap: 'vec3f', fld: 'vec3f', nrm: 'vec3f', uvd: 'vec3f', color: 'vec4f', mat: 'vec4f' },
  corner:
    'o.wp = wp; o.ap = select(wp + gl(19).xyz, v.position + me.rest.xyz, me.rest.w > .5); o.fld = field(o.ap); o.nrm = turned(v.normal.xyz); o.uvd = vec3f(v.uv, v.normal.w); o.color = v.color; o.mat = v.mat;',
  dot: 'return uber(o.wp, o.ap, o.nrm, o.uvd.xy, o.color, o.mat, o.spot.xyxy, o.uvd.z, o.fld);'
}

const IN_HOLE = 'return hole(o.wp, o.ap, o.nrm, o.uvd.xy, o.mat, o.spot.xyxy, o.uvd.z);'
const posed = (what, turn) => `poseAny(me.number.x, ${what}, v.rig, v.ip, v.ia, ${turn}, eye.hatch, eye.at.xyz)`

export class Renderer {
  constructor(canvas, gfx) {
    this.canvas = canvas
    this.gfx = gfx
    this.tier = gfx.numbers() /* gfx.js: what the player has chosen */
    this.scale = this.tier.scale
    this.lamps = []
    this.origin = [0, 0, 0]
  }

  tune() { // a setting that takes effect at once
    const tier = liveNumbers(this.gfx)
    const scale = tier.scale !== this.tier.scale
    const over = tier.over !== this.tier.over
    Object.assign(this.tier, tier)
    if (this.far) this.far.tpf = tier.tpf
    if (scale || !tier.auto && this.scale !== tier.scale) {
      this.scale = tier.scale
      this.resize()
    } else if (over) this.resize()
  }

  async init(progress) {
    const dev = this.device = await openDevice()
    const tier = this.tier
    dev.lost.then(i => {
      if (i.reason !== 'destroyed') this.onLost?.(i.message)
    })
    this.context = this.canvas.getContext('webgpu')
    this.context.configure({ device: dev, format: navigator.gpu.getPreferredCanvasFormat(), alphaMode: 'opaque' })
    this.carry = carry(dev)
    this.send = new Sender(dev)
    this.wait = making
    this.numbers = new Numbers(dev)
    // 16-bit numbers in the surface shader. On a phone (Mali) it saves a third of the picture's time, on the Intel chip
    // it costs some: so main.js turns it on for phones only, or by ?half=1 / ?half=0
    this.half = this.halves && dev.features.has('shader-f16')
    // the shaders are made while the surfaces are being baked
    this.stages()
    this.surfaces()
    if (this.picks) this.pick = new Pick(this, this.picks)

    this.noise = dev.createTexture({ size: [NOISE_N, NOISE_N, NOISE_N], dimension: '3d', format: 'rgba8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
    dev.queue.writeTexture({ texture: this.noise }, noiseData, { bytesPerRow: NOISE_N * 4, rowsPerImage: NOISE_N }, [
      NOISE_N,
      NOISE_N,
      NOISE_N
    ])
    progress('baking surfaces', 0)
    const baked = this.baked = await bakeMaterials(dev, tier.tex, part => progress('baking surfaces', part),
      tier.close || 8, TODAY.paints)
    this.light = new LightField(dev, this.numbers.buffer, this.noise, tier)
    this.shade = new Shade(dev, this.light, tier.cells)
    this.far = new FarMemory(dev, this.noise, baked.A, tier.far, tier.tpf)
    this.finish = new Finish(dev, tier)
    const [sh0, sh1, sh2] = this.light.harmonics
    const clamped = sampler(dev)
    const buffer = this.numbers.buffer
    // baked: { A: colours and heights, B: slopes, C: close-ups }
    this.dress = baked =>
      this.stage.scene.given[0].with({ GB: buffer, eye: this.eyes.scene, ...baked,
        As: sampler(dev, { repeat: true, mips: true, sharp: tier.aniso[0] }), N3: this.noise,
        Vs: sampler(dev, { repeat: true }), vox: this.light.vox, shade: this.shade.tex, sh0, sh1, sh2,
        fog: this.light.fog, Fs: clamped, shad: this.shadowRT.view })
    this.stage.scene.group = this.dress(baked)
    this.stage.lamp.group = this.stage.lamp.given[0].with({ GB: buffer, eye: this.eyes.lamp })
    if (this.surface.finishes) giveFinishes(this)
    this.surface.own = this.sheet(pictureOf(dev, drawAtlas(), 1024, 2560))
    this.many.own = this.surface.own

    this.scene = new Group()
    this.camera = new Camera(72, 1, .04, 260)
    this.shadowCam = new Camera(74, 1, .12, 30)
    this.picture = new Picture(this)
    this.flash = { on: false, pos: new Vec3(), dir: new Vec3(0, 0, -1), power: 0 }
    this.bounce = { pos: new Vec3(), normal: new Vec3(0, 1, 0), brightness: 0 }
    this.env = { fog: .028, amb: .0015, exposure: 1.5, sky: [0, 0, 0], power: 1, desat: 0, fade: 0 }
    this.time = 0
    this.frame = 0
    this.resize()
  }

  // The two pictures that are made of the scene, and what every shader in them is given: what he sees, and how far the
  // flashlight's light gets
  stages() {
    // the opening a robot is climbing through (game/walkers.js, poses.js)
    const dev = this.device
    const tier = this.tier
    const eye = () => dev.createBuffer({ size: 96, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.eyes = { scene: eye(), lamp: eye() }
    this.hatch = [0, 0, 0, -99]
    this.target = new Target(dev, { depth: 'depth24plus', samples: tier.msaa || 1 })
    this.shadowRT = new Target(dev, { format: 'r16float', depth: 'depth24plus', clear: [1, 1, 1, 1] })
    this.shadowRT.resize(tier.shadow || 8, tier.shadow || 8)
    const moverGiven = new Given(dev, 1, { me: 'moving Me' })
    const all = new Given(dev, 0, GIVEN)
    const into = (target, given) => ({ device: dev, format: target.format, depth: target.depth, samples: target.samples,
      given: [given, moverGiven] })
    this.stage = { me: moverGiven, scene: into(this.target, all),
      lamp: into(this.shadowRT, new Given(dev, 0, { GB: NUMBERS, eye: 'uniform Eye' })) }
  }

  // The shaders for a look (src/looks), as text
  codesOf({ look }, half = this.half) {
    const code = (...more) => [GL_DRAW, LIB, SMALL(half, half), BRDF, FIELD, ...more]
    const [plain, full] = surfaceShaders(look, this.tier.bare)
    return { plain: code(plain), full: code(SIGHTS, full), many: code(SIGHTS, full, ...MOVING) }
  }

  // Nearly everything in the ship is one material, told apart by a number in each corner (MATERIAL in ship/geo.js)
  surfaces() {
    const { stage } = this
    const small = this.half
    const own = this.sheets = new Given(this.device, 2, SHEET)
    const base = { ...SURFACE, own, small }
    const codes = this.codesOf(TODAY)
    const surface = this.surface = new Material(stage, { ...base, name: 'surface', code: codes.plain })
    if (this.tier.finished) addFinishes(this, base)
    surface.depth = surface.depthWay()
    surface.full = surface.way('back', { name: 'surface, full', code: codes.full })
    surface.hole = surface.way('back', { name: 'hole', code: [GL_DRAW, LIB, FIELD, HOLES, HOLE], dot: IN_HOLE,
      small: false })
    // pick.js tries it
    this.otherHalf = () =>
      surface.way('back', { name: 'surface, other numbers', code: this.codesOf(TODAY, !small).plain, small: !small })
    // What moves by a shader of its own is small: all of it takes the big one, or each kind of animal would need two to
    // be made ready
    const many = this.many = new Material(stage, {
      ...base,
      name: 'herd',
      attributes: { ...LISTS, rig: 'float32x4', ip: 'float32x4', ia: 'float32x4' },
      each: ['ip', 'ia'],
      placed: ['position', 'rig', 'ip', 'ia'],
      moving: MOVING,
      place: posed('v.position', '0.'),
      code: codes.many,
      corner: SURFACE.corner.replace('turned(v.normal.xyz)', posed('v.normal.xyz', '1.')).replace('v.normal.w', '1.')
    })
    many.depth = many.depthWay()
  }

  // A material of its own kind (glass, scars, a film): see lib/material.js. It can use gl(), everything in lib.js, and
  // what the scene is given
  material(options) {
    return new Material(this.stage, { ...options, code: [GL_DRAW, LIB, ...(options.code || [])] })
  }

  // A picture on a surface instead of the atlas (a poster)
  sheet(texture) {
    const geo = this.sheets.with({ atlas: texture,
      Ats: this.sheetSampler ||= sampler(this.device, { mips: true, sharp: 4 }) })
    geo.texture = texture
    return geo
  }

  given(kinds) {
    return new Given(this.device, 2, kinds)
  } // what only one material is given
  uniform(numbers) {
    return new Uniform(this.device, numbers)
  }
  picture2d(source, width, height, options) {
    return pictureOf(this.device, source, width, height, options)
  }
  repaint(texture, source) {
    repaint(this.device, texture, source)
  }

  resize() {
    const wide = innerWidth
    const high = innerHeight
    const dotRatio = Math.min(devicePixelRatio || 1, 2)
    const size = scale => [wide, high].map(v => Math.max(64, Math.round(v * dotRatio * scale)))
    const [width, height] = size(Math.min(1, this.scale * this.tier.over))
    this.canvas.width = width
    this.canvas.height = height
    this.size = size(this.scale)
    if (this.target.resize(...this.size)) {
      this.finish.resize(this.target, { GB: this.numbers.buffer, f0: this.far.tex[0], f1: this.far.tex[1],
        fog: this.light.fog })
    }
    const camera = this.camera
    camera.aspect = wide / high
    camera.fov = camera.aspect > 1 ? 70 : 84
    camera.updateProjectionMatrix()
  }

  // lights that live for a moment (a shot, a fire) come on top of the places given out: with no lamp in view there were
  // none, and a shot lit nothing
  extra(...lamp) {
    lamp.sort((a, b) => (b.brief || 0) - (a.brief || 0))
    const near = this.lamps.near ?? this.tier.lamps
    this.lamps.unshift(...lamp)
    this.lamps.near = Math.min(SLOTS, near + lamp.length)
  }

  // a small glow whose whole reach is outside the picture lights nothing he can see, so it is not drawn. It keeps its
  // place, or the others would change as he turns his head
  inView() {
    const thisLamps = this.lamps
    const near = thisLamps.near
    const origin = this.origin
    if (near === undefined) return
    this.camera.updateMatrixWorld()
    const sight = (this.sight ||= new Sight()).from(this.camera)
    const on = []
    const off = []
    for (let i = 0; i < near; i++) {
      const lamp = thisLamps[i]
      const ok = lamp.show !== false /* set by collectLamps, which also knows doorways */ &&
        (lamp.reach > 5 || sight.meets(lamp.pos[0] - origin[0], lamp.pos[1], lamp.pos[2] - origin[2], lamp.reach + .1))
      ;(ok ? on : off).push(lamp)
    }
    const lamps = [...on, ...off, ...thisLamps.slice(near)]
    lamps.near = on.length
    this.lamps = lamps
  }

  look(buffer, camera) {
    const looking = this.looking ||= new Float32Array(24)
    const { x, y, z } = camera.position
    looking.set(VIEW.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements)
    // counted from the eye (EYE in lib/material.js)
    const parts = VIEW.elements
    for (let i = 0; i < 4; i++) looking[12 + i] = parts[i] * x + parts[4 + i] * y + parts[8 + i] * z + parts[12 + i]
    looking.set([x, y, z], 16)
    looking.set(this.hatch, 20)
    this.device.queue.writeBuffer(buffer, 0, looking)
  }

  photo(width, height) {
    return this.finish.photo(this.canvas, width, height)
  }

  // The first picture: everything it asks for is made side by side, and the picture drawn again until nothing is
  // missing
  async together(draw) {
    for (let i = 0; i < 6; i++) {
      draw()
      if (!making.size) break
      await Promise.all([...making])
    }
  }

  render(dt) {
    this.preDraw?.()
    this.inView()
    this.time += dt
    this.frame++
    const position = this.camera.position
    const { device: dev, origin } = this
    let enc = dev.createCommandEncoder()
    this.far.update(enc, [position.x + origin[0], position.y + origin[1], position.z + origin[2]], dt)
    this.shade.update(enc, this.lamps, Math.min(this.lamps.length, this.lamps.near ?? this.tier.lamps), origin,
      this.frame)
    this.numbers.write(this)
    const steady = this.lamps.findIndex(lamp => !lamp.brief)
    this.light.brief = steady < 0 ? this.lamps.length : steady
    this.light.update(enc)
    dev.queue.submit([enc.finish()])

    this.scene.updateMatrixWorld()
    enc = dev.createCommandEncoder()
    if (this.flash.power > 0 && this.tier.shadow > 0) {
      this.look(this.eyes.lamp, this.shadowCam)
      this.preShadow?.()
      this.preLamp?.(this.shadowCam)
      this.picture.shadow(enc)
      this.postShadow?.()
    }
    this.look(this.eyes.scene, this.camera)
    this.picture.paint(enc)
    this.finish.glow(enc, this.tier.glow)
    const measure = this.frame % 20 === 0 && !this.metering
    if (measure) this.finish.measure(enc)
    this.finish.show(enc, this.context.getCurrentTexture().createView())
    this.picture.slots.send()
    dev.queue.submit([enc.finish()])
    if (measure) {
      this.metering = true
      this.finish.measured().then(lamp => {
        if (lamp) this.brightness = lamp
      }).catch(() => {}).finally(() => {
        this.metering = false
      })
    }
  }
}

const VIEW = new Mat4()
