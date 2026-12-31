// The picture: everything that is on the graphics chip, and the order in which a picture is made. How the scene itself
// is drawn is in picture.js, what is done to it afterwards in finish.js.
import { Vec3, Mat4, Sight } from '../lib/maths.js'
import { Group, Camera } from '../lib/things.js'
import { openDevice, pictureOf, repaint, sampler, Target, Given, Uniform, making } from '../lib/gpu.js'
import { Material } from '../lib/material.js'
import { carry } from '../lib/carry.js'
import { Sender } from '../lib/send.js'
import { LIB, FIELD, BRDF, PLAIN, FULL, BARE, SMALL, SIGHTS, HOLES, HOLE, GL_DRAW, NUMBERS, GIVEN, SHEET,
  SLOTS } from './lib.js'
import { DIALS } from './gfx.js'
import { Pick } from './pick.js'
import { bakeMaterials } from './bake.js'
import { LightField } from './lightfield.js'
import { Shade } from './shade.js'
import { FarMemory } from './farmemory.js'
import { Numbers } from './numbers.js'
import { Picture } from './picture.js'
import { Finish } from './finish.js'
import { poseAny } from './poses.js'
import { noiseData, NOISE_N as N } from '../ship/core.js'
import { drawAtlas } from './atlas.js'

// of the graphics settings, those that take effect at once
const liveNumbers = g => {
  const n = g.numbers()
  const o = {}
  for (const i of DIALS) {
    if (i.live) {
      for (const k in i.of[g.get(i.k)][1]) o[k] = n[k]
    }
  }
  o.lamps = n.lamps
  return o
}

// What the builder (ship/geo.js) gives every corner
const LISTS = { position: 'float32x3', normal: 'snorm8x4', uv: 'float32x2', color: 'unorm8x4', mat: 'unorm8x4' }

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
    this.t = gfx.numbers() /* gfx.js: what the player has chosen */
    this.scale = this.t.scale
    this.lamps = []
    this.O = [0, 0, 0]
  }

  tune() { // a setting that takes effect at once
    const t = liveNumbers(this.gfx)
    const scale = t.scale !== this.t.scale
    const over = t.over !== this.t.over
    Object.assign(this.t, t)
    if (this.far) this.far.tpf = t.tpf
    if (scale || !t.auto && this.scale !== t.scale) {
      this.scale = t.scale
      this.resize()
    } else if (over) this.resize()
  }

  async init(progress) {
    const dev = this.dev = await openDevice()
    const t = this.t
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

    this.noise = dev.createTexture({ size: [N, N, N], dimension: '3d', format: 'rgba8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
    dev.queue.writeTexture({ texture: this.noise }, noiseData, { bytesPerRow: N * 4, rowsPerImage: N }, [N, N, N])
    progress('baking surfaces', 0)
    const { A, B, C } = await bakeMaterials(dev, t.tex, p => progress('baking surfaces', p), t.close || 8)
    this.A = A
    this.B = B
    this.light = new LightField(dev, this.numbers.buffer, this.noise, t)
    this.shade = new Shade(dev, this.light, t.cells)
    this.far = new FarMemory(dev, this.noise, A, t.far, t.tpf)
    this.finish = new Finish(dev, t)
    const [sh0, sh1, sh2] = this.light.sh
    const clamped = sampler(dev)
    const GB = this.numbers.buffer
    this.stage.scene.group = this.stage.scene.given[0].with({ GB, eye: this.eyes.scene, A, B, C,
      As: sampler(dev, { repeat: true, mips: true, sharp: t.aniso[0] }), N3: this.noise,
      Vs: sampler(dev, { repeat: true }), vox: this.light.vox, shade: this.shade.tex, sh0, sh1, sh2,
      fog: this.light.fog, Fs: clamped, shad: this.shadowRT.view })
    this.stage.lamp.group = this.stage.lamp.given[0].with({ GB, eye: this.eyes.lamp })
    this.mat.own = this.sheet(pictureOf(dev, drawAtlas(), 1024, 2560))
    this.many.own = this.mat.own

    this.scene = new Group()
    this.camera = new Camera(72, 1, .04, 260)
    this.shadowCam = new Camera(74, 1, .12, 30)
    this.picture = new Picture(this)
    this.flash = { on: false, pos: new Vec3(), dir: new Vec3(0, 0, -1), power: 0 }
    this.bounce = { p: new Vec3(), n: new Vec3(0, 1, 0), i: 0 }
    this.env = { fog: .028, amb: .0015, exposure: 1.5, sky: [0, 0, 0], power: 1, desat: 0, fade: 0 }
    this.time = 0
    this.frame = 0
    this.resize()
  }

  // The two pictures that are made of the scene, and what every shader in them is given: what he sees, and how far the
  // flashlight's light gets
  stages() {
    // the opening a robot is climbing through (game/walkers.js, poses.js)
    const dev = this.dev
    const t = this.t
    const eye = () => dev.createBuffer({ size: 96, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.eyes = { scene: eye(), lamp: eye() }
    this.hatch = [0, 0, 0, -99]
    this.rt = new Target(dev, { depth: 'depth24plus', samples: t.msaa || 1 })
    this.shadowRT = new Target(dev, { format: 'r16float', depth: 'depth24plus', clear: [1, 1, 1, 1] })
    this.shadowRT.resize(t.shadow || 8, t.shadow || 8)
    const me = new Given(dev, 1, { me: 'moving Me' })
    const all = new Given(dev, 0, GIVEN)
    const into = (rt, given) => ({ device: dev, format: rt.format, depth: rt.depth, samples: rt.samples,
      given: [given, me] })
    this.stage = { me, scene: into(this.rt, all),
      lamp: into(this.shadowRT, new Given(dev, 0, { GB: NUMBERS, eye: 'uniform Eye' })) }
  }

  // Nearly everything in the ship is one material, told apart by a number in each corner (M in ship/geo.js)
  surfaces() {
    const { t, stage } = this
    const small = this.half
    const code = (more, half = small) => [GL_DRAW, LIB, SMALL(half, half), BRDF, FIELD, ...more]
    const [plain, full] = t.bare ? BARE : [PLAIN, FULL]
    const own = this.sheets = new Given(this.dev, 2, SHEET)
    const base = { ...SURFACE, own, small }
    const m = this.mat = new Material(stage, { ...base, name: 'surface', code: code([plain]) })
    m.depth = m.depthWay()
    m.full = m.way('back', { name: 'surface, full', code: code([SIGHTS, full]) })
    m.hole = m.way('back', { name: 'hole', code: [GL_DRAW, LIB, FIELD, HOLES, HOLE], dot: IN_HOLE, small: false })
    // pick.js tries it
    this.otherHalf = () => m.way('back', { name: 'surface, other numbers', code: code([plain], !small), small: !small })
    // What moves by a shader of its own is small: all of it takes the big one, or each kind of animal would need two to
    // be made ready
    const moving = [poseAny()]
    const many = this.many = new Material(stage, {
      ...base,
      name: 'herd',
      attributes: { ...LISTS, rig: 'float32x4', ip: 'float32x4', ia: 'float32x4' },
      each: ['ip', 'ia'],
      placed: ['position', 'rig', 'ip', 'ia'],
      moving,
      place: posed('v.position', '0.'),
      code: code([SIGHTS, full, ...moving]),
      corner: SURFACE.corner.replace('turned(v.normal.xyz)', posed('v.normal.xyz', '1.')).replace('v.normal.w', '1.')
    })
    many.depth = many.depthWay()
  }

  // A material of its own kind (glass, scars, a film): see lib/material.js. It can use gl(), everything in lib.js, and
  // what the scene is given
  material(q) {
    return new Material(this.stage, { ...q, code: [GL_DRAW, LIB, ...(q.code || [])] })
  }

  // A picture on a surface instead of the atlas (a poster)
  sheet(texture) {
    const g = this.sheets.with({ atlas: texture,
      Ats: this.sheetSampler ||= sampler(this.dev, { mips: true, sharp: 4 }) })
    g.texture = texture
    return g
  }

  given(kinds) {
    return new Given(this.dev, 2, kinds)
  } // what only one material is given
  uniform(n) {
    return new Uniform(this.dev, n)
  }
  picture2d(source, w, h, options) {
    return pictureOf(this.dev, source, w, h, options)
  }
  repaint(texture, source) {
    repaint(this.dev, texture, source)
  }

  resize() {
    const w = innerWidth
    const h = innerHeight
    const d = Math.min(devicePixelRatio || 1, 2)
    const size = k => [w, h].map(v => Math.max(64, Math.round(v * d * k)))
    const [W, H] = size(Math.min(1, this.scale * this.t.over))
    this.canvas.width = W
    this.canvas.height = H
    this.size = size(this.scale)
    if (this.rt.resize(...this.size)) {
      this.finish.resize(this.rt, { GB: this.numbers.buffer, f0: this.far.tex[0], f1: this.far.tex[1],
        fog: this.light.fog })
    }
    const c = this.camera
    c.aspect = w / h
    c.fov = c.aspect > 1 ? 70 : 84
    c.updateProjectionMatrix()
  }

  // lights that live for a moment (a shot, a fire) come on top of the places given out: with no lamp in view there were
  // none, and a shot lit nothing
  extra(...l) {
    l.sort((a, b) => (b.brief || 0) - (a.brief || 0))
    const n = this.lamps.near ?? this.t.lamps
    this.lamps.unshift(...l)
    this.lamps.near = Math.min(SLOTS, n + l.length)
  }

  // a small glow whose whole reach is outside the picture lights nothing he can see, so it is not drawn. It keeps its
  // place, or the others would change as he turns his head
  inView() {
    const L = this.lamps
    const n = L.near
    const O = this.O
    if (n === undefined) return
    this.camera.updateMatrixWorld()
    const S = (this.sight ||= new Sight()).from(this.camera)
    const on = []
    const off = []
    for (let i = 0; i < n; i++) {
      const l = L[i]
      const ok = l.show !== false /* set by collectLamps, which also knows doorways */ &&
        (l.r > 5 || S.meets(l.p[0] - O[0], l.p[1], l.p[2] - O[2], l.r + .1))
      ;(ok ? on : off).push(l)
    }
    const M = [...on, ...off, ...L.slice(n)]
    M.near = on.length
    this.lamps = M
  }

  look(buffer, camera) {
    const d = this.looking ||= new Float32Array(24)
    d.set(VIEW.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements)
    d.set([...camera.position], 16)
    d.set(this.hatch, 20)
    this.dev.queue.writeBuffer(buffer, 0, d)
  }

  photo(W, H) {
    return this.finish.photo(this.canvas, W, H)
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
    const c = this.camera.position
    const { dev, O } = this
    let enc = dev.createCommandEncoder()
    this.far.update(enc, [c.x + O[0], c.y + O[1], c.z + O[2]], dt)
    this.shade.update(enc, this.lamps, Math.min(this.lamps.length, this.lamps.near ?? this.t.lamps), O, this.frame)
    this.numbers.write(this)
    const steady = this.lamps.findIndex(l => !l.brief)
    this.light.brief = steady < 0 ? this.lamps.length : steady
    this.light.update(enc)
    dev.queue.submit([enc.finish()])

    this.scene.updateMatrixWorld()
    enc = dev.createCommandEncoder()
    if (this.flash.power > 0 && this.t.shadow > 0) {
      this.look(this.eyes.lamp, this.shadowCam)
      this.preShadow?.()
      this.preLamp?.(this.shadowCam)
      this.picture.shadow(enc)
      this.postShadow?.()
    }
    this.look(this.eyes.scene, this.camera)
    this.picture.paint(enc)
    this.finish.glow(enc, this.t.glow)
    const measure = this.frame % 20 === 0 && !this.metering
    if (measure) this.finish.measure(enc)
    this.finish.show(enc, this.context.getCurrentTexture().createView())
    this.picture.slots.send()
    dev.queue.submit([enc.finish()])
    if (measure) {
      this.metering = true
      this.finish.measured().then(l => {
        if (l) this.lum = l
      }).catch(() => {}).finally(() => {
        this.metering = false
      })
    }
  }
}

const VIEW = new Mat4()
