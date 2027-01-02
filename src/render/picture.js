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

  grow(max) {
    if (this.buffer) this.send()
    this.old?.destroy()
    this.old = this.buffer /* the picture being drawn may still need it */
    const was = this.data
    this.data = new Float32Array(max * NUMBERS)
    if (was) this.data.set(was)
    this.max = max
    this.buffer = this.device.createBuffer({ size: max * SLOT,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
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
    this.of.forEach((mesh, i) => {
      if (!mesh || mesh.drawn < this.frame - IDLE) {
        this.of[i] = null
        this.free.push(i)
      }
    })
  }

  put(mesh, origin) {
    mesh.drawn = this.frame
    let slot = mesh.slot
    if (slot === undefined || this.of[slot] !== mesh) {
      slot = mesh.slot = this.find()
      this.of[slot] = mesh
      mesh.told = -1
    }
    if (mesh.told === mesh.moves && mesh.toldRest === mesh.rest && mesh.toldNumber === mesh.number) {
      return
    }
    const elements = mesh.matrixWorld.elements
    const numbers = this.data
    const start = slot * NUMBERS
    for (let index = 0; index < 16; index++) numbers[start + index] = elements[index]
    // Dirt, rust and moss come from a pattern that fills the whole ship. What stands still looks it up where it is;
    // anything that can move keeps to the spot it had when it was first seen
    // (or mesh.rest), or the stains would drift over it like the shadows of clouds. mesh.fixed: never moves (rooms,
    // water)
    if (mesh.fixed) {
      numbers[start + 19] = 0
    } else {
      const rest = mesh.rest ||= [elements[12] + origin[0], elements[13] + origin[1], elements[14] + origin[2]]
      numbers[start + 16] = rest[0]
      numbers[start + 17] = rest[1]
      numbers[start + 18] = rest[2]
      numbers[start + 19] = 1
    }
    numbers[start + 20] = mesh.number
    mesh.told = mesh.moves
    mesh.toldRest = mesh.rest
    mesh.toldNumber = mesh.number
    this.moved.push(slot)
  }

  send() { // neighbours go together, small gaps too
    const moved = this.moved
    if (!moved.length) return
    moved.sort((a, b) => a - b)
    const queue = this.device.queue
    let first = moved[0]
    let last = first
    for (let i = 1; i <= moved.length; i++) {
      const slot = moved[i]
      if (slot <= last + 4) {
        last = slot
        continue
      }
      queue.writeBuffer(this.buffer, first * SLOT, this.data, first * NUMBERS, (last - first) * NUMBERS + 24)
      first = last = slot
    }
    moved.length = 0
  }
}

const nearFirst = (one, other) => one.far - other.far
const drawnLater = (one, other) => one.renderOrder - other.renderOrder || other.far - one.far
const NONE = []

export class Picture {
  constructor(renderer) {
    this.renderer = renderer
    this.device = renderer.device
    this.slots = new Slots(renderer.device, renderer.stage.me)
    this.sight = new Sight()
    this.solid = []
    this.clear = []
    this.whole = [{ start: 0, count: 0 }]
    this.once = false /* a test: without depth first */
    this.ahead = 2 /* shapes sent in every picture before they are needed. 0: none */
  }

  // Everything in sight, solid things from near to far
  look(scene, camera, lamp) {
    const solid = this.solid
    const clear = this.clear
    const sight = this.sight.from(camera)
    const parts = camera.matrixWorld.elements
    solid.length = clear.length = 0
    this.fresh = NONE
    const fresh = !lamp && this.ahead ? this.fresh = [] : null
    const walk = object => {
      for (const child of object.children) {
        const geometry = child.geometry
        if (!geometry) {
          if (child.visible) {
            walk(child)
          } else if (fresh) this.unsent(child, fresh)
          continue
        }
        // rooms are sent by themselves (World.work)
        if (!child.visible) {
          if (fresh && !geometry.sent && !child.boxes) fresh.push(child)
          if (fresh && child.children.length) this.unsent(child, fresh)
          continue
        }
        if (!lamp || !child.shadowless) {
          const elements = child.matrixWorld.elements
          const boundingSphere = geometry.boundingSphere
          const center = boundingSphere.center
          const x = elements[0] * center.x + elements[4] * center.y + elements[8] * center.z + elements[12]
          const y = elements[1] * center.x + elements[5] * center.y + elements[9] * center.z + elements[13]
          const z = elements[2] * center.x + elements[6] * center.y + elements[10] * center.z + elements[14]
          const size = child.frustumCulled
            ? Math.sqrt(
              Math.max(elements[0] ** 2 + elements[1] ** 2 + elements[2] ** 2,
                elements[4] ** 2 + elements[5] ** 2 + elements[6] ** 2,
                elements[8] ** 2 + elements[9] ** 2 + elements[10] ** 2)
            )
            : 0
          if (geometry.instanceCount && geometry.count &&
            (!child.frustumCulled || sight.meets(x, y, z, boundingSphere.radius * size)))
          {
            child.far = -(parts[8] * (elements[12] - parts[12]) + parts[9] * (elements[13] - parts[13]) +
              parts[10] * (elements[14] - parts[14]))
            if (lamp || child.material.solid) {
              solid.push(child)
            } else {
              clear.push(child)
            }
          }
        }
        if (child.children.length) walk(child)
      }
    }
    walk(scene)
    solid.sort(nearFirst)
    clear.sort(drawnLater)
  }

  unsent(object, meshes) {
    for (const child of object.children) {
      if (child.geometry && !child.geometry.sent && !child.boxes) meshes.push(child)
      if (child.children.length) this.unsent(child, meshes)
    }
  }

  // Everything the lists need on the graphics chip
  ready(meshes) {
    const origin = this.renderer.origin
    const device = this.device
    for (const mesh of meshes) {
      const geometry = mesh.geometry
      if (!geometry.sent) this.first(mesh)
      geometry.send(device)
      this.slots.put(mesh, origin)
    }
  }

  // shapes put together by hand (the tram) need not say themselves what is rare in them
  first(mesh) {
    const geometry = mesh.geometry
    const material = mesh.material
    for (const way of [...material.ways, material.lamp]) way.check(geometry)
    if (geometry.rare === null && geometry.attributes.mat) {
      geometry.rare = rareOf({ mat: geometry.attributes.mat.array, idx: geometry.index.array }) || NONE
    }
  }

  // The nearest few shapes that have never been drawn. Round a corner into a new corridor came thirty doors, drawers
  // and papers in one picture, and it came late
  sendAhead(camera) {
    if (!this.fresh.length) return
    const parts = camera.matrixWorld.elements
    const far = mesh => {
      const elements = mesh.matrixWorld.elements
      return (elements[12] - parts[12]) ** 2 + (elements[13] - parts[13]) ** 2 * 4 + (elements[14] - parts[14]) ** 2
    }
    for (let ahead = this.ahead; ahead-- && this.fresh.length;) {
      let before = 0
      let away = Infinity
      this.fresh.forEach((mesh, i) => {
        const distance = far(mesh)
        if (distance < away) {
          away = distance
          before = i
        }
      })
      const [mesh] = this.fresh.splice(before, 1)
      this.first(mesh)
      mesh.geometry.send(this.device)
    }
  }

  begin(enc, target, given) {
    const pass = this.pass = enc.beginRenderPass(target.pass)
    pass.setBindGroup(0, given)
    this.way =
      this.geometry =
      this.own =
      this.mesh =
        null
    this.at = []
    return pass
  }

  // One mesh, one way: the pieces of its index that `runs` lists
  draw(mesh, way, runs) {
    const pipe = way?.ready
    const pass = this.pass
    if (!pipe || !runs.length) return
    const geometry = mesh.geometry
    if (this.way !== way) {
      pass.setPipeline(pipe)
      this.way = way
    }
    if (this.mesh !== mesh) {
      pass.setBindGroup(1, this.slots.group, [mesh.slot * SLOT])
      this.mesh = mesh
    }
    const own = way.own || mesh.own || mesh.material.own
    if (own && own !== this.own) {
      pass.setBindGroup(2, own)
      this.own = own
    }
    if (this.geometry !== geometry) {
      pass.setIndexBuffer(geometry.index.buffer, geometry.index.array.BYTES_PER_ELEMENT === 2 ? 'uint16' : 'uint32')
      this.geometry = geometry
    }
    const lists = way.lists
    const at = this.at
    for (let i = 0; i < lists.length; i++) {
      const buffer = geometry.attributes[lists[i]].buffer
      if (at[i] !== buffer) {
        pass.setVertexBuffer(i, buffer)
        at[i] = buffer
      }
    }
    const instanceCount = geometry.instanceCount
    for (const run of runs) pass.drawIndexed(run.count, instanceCount, run.start)
  }

  all(geo) {
    const room = this.whole[0]
    room.start = geo.start
    room.count = geo.end - geo.start
    return this.whole
  }

  // How far it is from the flashlight to whatever its light meets first
  shadow(enc) {
    const { shadowRT, shadowCam, scene, stage } = this.renderer
    this.look(scene, shadowCam, true)
    this.ready(this.solid)
    this.begin(enc, shadowRT, stage.lamp.group)
    for (const mesh of this.solid) {
      this.draw(mesh, mesh.material.lamp, mesh.runs && mesh.lit || this.all(mesh.geometry))
    }
    this.pass.end()
  }

  paint(enc, target = this.renderer.target) {
    const { scene, camera, stage } = this.renderer
    this.slots.next()
    this.look(scene, camera)
    const solid = this.solid
    const clear = this.clear
    this.ready(solid)
    this.ready(clear)
    if (this.ahead) this.sendAhead(camera)
    this.begin(enc, target, stage.scene.group)
    // Until all ways of a material are there nothing of it is drawn, or its depth alone would leave a black shape
    const there = mesh => {
      const material = mesh.material
      return material.there ||= [material.depth, material.full, material.hole, ...material.finishes || NONE,
        ...material.ways].every(way => !way || way.ready)
    }
    const runs = mesh => mesh.runs || this.all(mesh.geometry)
    if (!this.once) {
      for (const mesh of solid) {
        if (mesh.material.depth && there(mesh)) this.draw(mesh, mesh.material.depth, runs(mesh))
      }
    }
    // what the lab's materials draw (finished.js) is left out of the ordinary way
    const finishes = this.renderer.surface.finishes || NONE
    // only water is ever drawn in part, and that is always ordinary
    const kindsOf = ({ material, geometry, runs, kinds }) =>
      material.finishes && !geometry.start && (runs ? kinds : geometry.kinds)
    for (const mesh of solid) {
      if (there(mesh)) this.draw(mesh, mesh.material.ways[0], kindsOf(mesh)?.[0] || runs(mesh))
    }
    finishes.forEach((way, i) => {
      for (const mesh of solid) {
        const kind = kindsOf(mesh)?.[i + 1]
        if (kind?.length && there(mesh)) this.draw(mesh, way, kind)
      }
    })
    for (const hole of [false, true]) {
      for (const mesh of solid) {
        const material = mesh.material
        const way = hole ? material.hole : material.full
        const rare = way && there(mesh) && (mesh.runs ? mesh.rare : mesh.geometry.rare)
        if (rare?.length && rare.some(item => !!item.hole === hole)) {
          this.draw(mesh, way, rare.filter(item => !!item.hole === hole))
        }
      }
    }
    for (const mesh of clear) {
      if (there(mesh)) {
        for (const way of mesh.material.ways) this.draw(mesh, way, runs(mesh))
      }
    }
    this.pass.end()
  }
}
