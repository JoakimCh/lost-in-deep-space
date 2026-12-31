// How the scene is drawn, all in one pass. First only the depth of everything solid: a room is one mesh in no
// particular order, and the surface shader is nearly all the work there is, so it must
// not run for what ends up behind something else. Then everything, plain. Then the few rare surfaces (screens, mirrors,
// holes) once more in full. Last what one can see through, from far to near.
import { Sight } from '../lib/maths.js'
import { rareOf } from '../ship/geo.js'

// Where things stand, for the graphics chip: one long buffer with a slot for each mesh. Only what has moved is sent
// again. Nobody has to give his slot back: next() takes it
const SLOT = 256
const NUMBERS = SLOT / 4
const IDLE = 600 // bytes, numbers, pictures

class Slots {
  constructor(device, given) {
    this.device = device
    this.given = given
    this.of = []
    this.free = []
    this.frame = 0
    this.moved = []
    this.grow(1024)
  }

  grow(n) {
    if (this.buffer) this.send()
    this.old?.destroy()
    this.old = this.buffer /* the picture being drawn may still need it */
    const was = this.data
    this.data = new Float32Array(n * NUMBERS)
    if (was) this.data.set(was)
    this.max = n
    this.buffer = this.device.createBuffer({ size: n * SLOT, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.group = this.given.with({ me: { buffer: this.buffer, size: 96 } })
    if (was) this.device.queue.writeBuffer(this.buffer, 0, this.data)
  }

  find() {
    if (this.free.length) return this.free.pop()
    if (this.of.length === this.max) this.grow(this.max * 2)
    return this.of.length
  }

  // Called for every picture. What has not been drawn for a while loses its slot, and a room that is gone is not held
  // on to
  next() {
    if (++this.frame % IDLE) return
    this.free = []
    this.of.forEach((m, i) => {
      if (!m || m.drawn < this.frame - IDLE) {
        this.of[i] = null
        this.free.push(i)
      }
    })
  }

  put(mesh, O) {
    mesh.drawn = this.frame
    let i = mesh.slot
    if (i === undefined || this.of[i] !== mesh) {
      i = mesh.slot = this.find()
      this.of[i] = mesh
      mesh.told = -1
    }
    if (mesh.told === mesh.moves && mesh.toldRest === mesh.rest && mesh.toldNumber === mesh.number) {
      return
    }
    const e = mesh.matrixWorld.elements
    const d = this.data
    const o = i * NUMBERS
    for (let k = 0; k < 16; k++) d[o + k] = e[k]
    // Dirt, rust and moss come from a pattern that fills the whole ship. What stands still looks it up where it is;
    // anything that can move keeps to the spot it had when it was first seen
    // (or mesh.rest), or the stains would drift over it like the shadows of clouds. mesh.fixed: never moves (rooms,
    // water)
    if (mesh.fixed) {
      d[o + 19] = 0
    } else {
      const r = mesh.rest ||= [e[12] + O[0], e[13] + O[1], e[14] + O[2]]
      d[o + 16] = r[0]
      d[o + 17] = r[1]
      d[o + 18] = r[2]
      d[o + 19] = 1
    }
    d[o + 20] = mesh.number
    mesh.told = mesh.moves
    mesh.toldRest = mesh.rest
    mesh.toldNumber = mesh.number
    this.moved.push(i)
  }

  send() { // neighbours go together, small gaps too
    const L = this.moved
    if (!L.length) return
    L.sort((a, b) => a - b)
    const Q = this.device.queue
    let a = L[0]
    let b = a
    for (let i = 1; i <= L.length; i++) {
      const n = L[i]
      if (n <= b + 4) {
        b = n
        continue
      }
      Q.writeBuffer(this.buffer, a * SLOT, this.data, a * NUMBERS, (b - a) * NUMBERS + 24)
      a = b = n
    }
    L.length = 0
  }
}

const near = (a, b) => a.far - b.far
const late = (a, b) => a.renderOrder - b.renderOrder || b.far - a.far
const NONE = []

export class Picture {
  constructor(R) {
    this.R = R
    this.device = R.dev
    this.slots = new Slots(R.dev, R.stage.me)
    this.sight = new Sight()
    this.solid = []
    this.clear = []
    this.whole = [{ start: 0, count: 0 }]
    this.once = false /* a test: without depth first */
    this.ahead = 2 /* shapes sent in every picture before they are needed. 0: none */
  }

  // Everything in sight, solid things from near to far
  look(scene, camera, lamp) {
    const S = this.solid
    const C = this.clear
    const sight = this.sight.from(camera)
    const e = camera.matrixWorld.elements
    S.length = C.length = 0
    this.fresh = NONE
    const fresh = !lamp && this.ahead ? this.fresh = [] : null
    const walk = o => {
      for (const m of o.children) {
        const g = m.geometry
        if (!g) {
          if (m.visible) {
            walk(m)
          } else if (fresh) this.unsent(m, fresh)
          continue
        }
        // rooms are sent by themselves (World.work)
        if (!m.visible) {
          if (fresh && !g.sent && !m.boxes) fresh.push(m)
          if (fresh && m.children.length) this.unsent(m, fresh)
          continue
        }
        if (!lamp || !m.shadowless) {
          const w = m.matrixWorld.elements
          const b = g.boundingSphere
          const c = b.center
          const x = w[0] * c.x + w[4] * c.y + w[8] * c.z + w[12]
          const y = w[1] * c.x + w[5] * c.y + w[9] * c.z + w[13]
          const z = w[2] * c.x + w[6] * c.y + w[10] * c.z + w[14]
          const size = m.frustumCulled
            ? Math.sqrt(
              Math.max(w[0] ** 2 + w[1] ** 2 + w[2] ** 2, w[4] ** 2 + w[5] ** 2 + w[6] ** 2,
                w[8] ** 2 + w[9] ** 2 + w[10] ** 2)
            )
            : 0
          if (g.instanceCount && g.count && (!m.frustumCulled || sight.meets(x, y, z, b.radius * size))) {
            m.far = -(e[8] * (w[12] - e[12]) + e[9] * (w[13] - e[13]) + e[10] * (w[14] - e[14]))
            if (lamp || m.material.solid) {
              S.push(m)
            } else {
              C.push(m)
            }
          }
        }
        if (m.children.length) walk(m)
      }
    }
    walk(scene)
    S.sort(near)
    C.sort(late)
  }

  unsent(o, L) {
    for (const m of o.children) {
      if (m.geometry && !m.geometry.sent && !m.boxes) L.push(m)
      if (m.children.length) this.unsent(m, L)
    }
  }

  // Everything the lists need on the graphics chip
  ready(L) {
    const O = this.R.O
    const d = this.device
    for (const m of L) {
      const g = m.geometry
      if (!g.sent) this.first(m)
      g.send(d)
      this.slots.put(m, O)
    }
  }

  // shapes put together by hand (the tram) need not say themselves what is rare in them
  first(m) {
    const g = m.geometry
    const M = m.material
    for (const w of [...M.ways, M.lamp]) w.check(g)
    if (g.rare === null && g.attributes.mat) {
      g.rare = rareOf({ mat: g.attributes.mat.array, idx: g.index.array }) || NONE
    }
  }

  // The nearest few shapes that have never been drawn. Round a corner into a new corridor came thirty doors, drawers
  // and papers in one picture, and it came late
  sendAhead(camera) {
    if (!this.fresh.length) return
    const e = camera.matrixWorld.elements
    const far = m => {
      const p = m.matrixWorld.elements
      return (p[12] - e[12]) ** 2 + (p[13] - e[13]) ** 2 * 4 + (p[14] - e[14]) ** 2
    }
    for (let n = this.ahead; n-- && this.fresh.length;) {
      let b = 0
      let d = Infinity
      this.fresh.forEach((m, i) => {
        const q = far(m)
        if (q < d) {
          d = q
          b = i
        }
      })
      const [m] = this.fresh.splice(b, 1)
      this.first(m)
      m.geometry.send(this.device)
    }
  }

  begin(enc, target, given) {
    const p = this.pass = enc.beginRenderPass(target.pass)
    p.setBindGroup(0, given)
    this.way =
      this.geometry =
      this.own =
      this.mesh =
        null
    this.at = []
    return p
  }

  // One mesh, one way: the pieces of its index that `runs` lists
  draw(m, way, runs) {
    const pipe = way?.ready
    const p = this.pass
    if (!pipe || !runs.length) return
    const g = m.geometry
    if (this.way !== way) {
      p.setPipeline(pipe)
      this.way = way
    }
    if (this.mesh !== m) {
      p.setBindGroup(1, this.slots.group, [m.slot * SLOT])
      const own = m.own || m.material.own
      if (own && own !== this.own) {
        p.setBindGroup(2, own)
        this.own = own
      }
      this.mesh = m
    }
    if (this.geometry !== g) {
      p.setIndexBuffer(g.index.buffer, g.index.array.BYTES_PER_ELEMENT === 2 ? 'uint16' : 'uint32')
      this.geometry = g
    }
    const L = way.lists
    const at = this.at
    for (let i = 0; i < L.length; i++) {
      const b = g.attributes[L[i]].buffer
      if (at[i] !== b) {
        p.setVertexBuffer(i, b)
        at[i] = b
      }
    }
    const n = g.instanceCount
    for (const r of runs) p.drawIndexed(r.count, n, r.start)
  }

  all(g) {
    const r = this.whole[0]
    r.start = g.start
    r.count = g.end - g.start
    return this.whole
  }

  // How far it is from the flashlight to whatever its light meets first
  shadow(enc) {
    const { shadowRT, shadowCam, scene, stage } = this.R
    this.look(scene, shadowCam, true)
    this.ready(this.solid)
    this.begin(enc, shadowRT, stage.lamp.group)
    for (const m of this.solid) {
      this.draw(m, m.material.lamp, m.runs && m.lit || this.all(m.geometry))
    }
    this.pass.end()
  }

  paint(enc, target = this.R.rt) {
    const { scene, camera, stage } = this.R
    this.slots.next()
    this.look(scene, camera)
    const S = this.solid
    const C = this.clear
    this.ready(S)
    this.ready(C)
    if (this.ahead) this.sendAhead(camera)
    this.begin(enc, target, stage.scene.group)
    // Until all ways of a material are there nothing of it is drawn, or its depth alone would leave a black shape
    const there = m => {
      const M = m.material
      return M.there ||= [M.depth, M.full, M.hole, ...M.ways].every(w => !w || w.ready)
    }
    const runs = m => m.runs || this.all(m.geometry)
    if (!this.once) {
      for (const m of S) {
        if (m.material.depth && there(m)) this.draw(m, m.material.depth, runs(m))
      }
    }
    for (const m of S) {
      if (there(m)) this.draw(m, m.material.ways[0], runs(m))
    }
    for (const hole of [false, true]) {
      for (const m of S) {
        const M = m.material
        const way = hole ? M.hole : M.full
        const R = way && there(m) && (m.runs ? m.rare : m.geometry.rare)
        if (R?.length && R.some(r => !!r.hole === hole)) {
          this.draw(m, way, R.filter(r => !!r.hole === hole))
        }
      }
    }
    for (const m of C) {
      if (there(m)) {
        for (const w of m.material.ways) this.draw(m, w, runs(m))
      }
    }
    this.pass.end()
  }
}
