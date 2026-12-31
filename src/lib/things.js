// What stands in the world: things, groups of things, things with a shape, the camera, and the line one looks or shoots
// along.
import { Vec3, Euler, Quat, Mat4, Ball } from './maths.js'

const UP = new Vec3(0, 1, 0)
const FORE = new Vec3(0, 0, 1)
const LOOK = new Mat4()
const ROLL = new Quat()

export class Thing {
  // its turn, written as three angles or as one turn. Whichever was asked for last holds
  #angles = new Euler()
  #turn = new Quat()
  #byTurn = false
  #was = new Float64Array(10).fill(NaN) // where it stood when its matrix was last worked out

  constructor() {
    this.position = new Vec3()
    this.scale = new Vec3(1, 1, 1)
    this.parent = null
    this.children = []
    this.visible = true
    // saw: which move of what it stands in it has followed. moves: goes up whenever it has moved. stale: worked out
    // anew even if it seems to stand still
    this.matrix = new Mat4()
    this.matrixWorld = new Mat4()
    this.moves = 0
    this.saw = -1
    this.stale = true
  }

  get rotation() {
    if (this.#byTurn) {
      this.#angles.setFromQuaternion(this.#turn)
      this.#byTurn = false
    }
    return this.#angles
  }

  get quaternion() {
    if (!this.#byTurn) {
      this.#turn.setFromEuler(this.#angles)
      this.#byTurn = true
    }
    return this.#turn
  }

  add(...L) {
    for (const c of L) {
      c.parent?.remove(c)
      c.parent = this
      c.stale = true
      this.children.push(c)
    }
    return this
  }

  remove(...L) {
    for (const c of L) {
      const i = this.children.indexOf(c)
      if (i >= 0) {
        this.children.splice(i, 1)
        c.parent = null
      }
    }
    return this
  }

  removeFromParent() {
    this.parent?.remove(this)
    return this
  }

  clear() {
    return this.remove(...this.children)
  }

  // seen from what it stands in
  lookAt(x, y, z) {
    const at = x instanceof Vec3 ? x : new Vec3(x, y, z)
    this.quaternion.setFromRotationMatrix(this.facing(at))
    return this
  }

  facing(at) {
    return LOOK.lookAt(at, this.position, UP)
  }

  rotateZ(a) {
    this.quaternion.multiply(ROLL.setFromAxisAngle(FORE, a))
    return this
  }

  // stands where this matrix says, whatever its position is
  fix(elements) {
    this.matrix.elements = [...elements]
    this.fixedAt = true
    this.stale = true
  }

  #compose() { // true: it has moved
    if (this.fixedAt) return this.stale
    // 9: no turn has that, so angles are never taken for one
    const w = this.#was
    const p = this.position
    const s = this.scale
    const q = this.#byTurn ? this.#turn : this.#angles
    const k = this.#byTurn ? q.w : 9
    if (w[0] === p.x && w[1] === p.y && w[2] === p.z && w[3] === q.x && w[4] === q.y && w[5] === q.z && w[6] === k &&
      w[7] === s.x && w[8] === s.y && w[9] === s.z)
    {
      return this.stale
    }
    w[0] = p.x
    w[1] = p.y
    w[2] = p.z
    w[3] = q.x
    w[4] = q.y
    w[5] = q.z
    w[6] = k
    w[7] = s.x
    w[8] = s.y
    w[9] = s.z
    this.matrix.compose(p, this.#byTurn ? q : ROLL.setFromEuler(q), s)
    return true
  }

  // Where it and everything in it stands in the world. What is out of sight is left as it is, and catches up when it is
  // seen again (or when it is asked itself): most of the ship is out of sight
  updateMatrixWorld(moved = false) {
    const up = this.parent
    if (this.#compose() || moved || up && up.moves !== this.saw) {
      if (up) this.saw = up.moves
      moved = true
      this.stale = false
      this.moves++
      if (this.parent) {
        this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)
      } else {
        this.matrixWorld.copy(this.matrix)
      }
    }
    for (const c of this.children) {
      if (c.visible || !c.moves) c.updateMatrixWorld(moved)
    }
    return moved
  }
}

export class Group extends Thing {}

export class Mesh extends Thing {
  constructor(geometry, material) {
    super()
    this.geometry = geometry
    this.material = material
    this.frustumCulled = true // left out when it is outside the picture
    this.renderOrder = 0 // see-through things only: higher comes later
    this.shadowless = false // his lamp shines through it
    this.own = null // a picture of its own (a poster)
    // for the surface shader: the spot in the ship its dirt belongs to, and whether it never moves
    this.rest = null
    this.fixed = false
    // for its shader, to use as it likes: which way of moving an animal has (render/poses.js), how brightly a pane is
    // lit
    this.number = 0
  }
}

export class Camera extends Thing {
  constructor(fov, aspect, near, far) {
    super()
    Object.assign(this, { fov, aspect, near, far })
    this.projectionMatrix = new Mat4()
    this.matrixWorldInverse = new Mat4()
    this.updateProjectionMatrix()
  }

  updateProjectionMatrix() {
    this.projectionMatrix.perspective(this.fov, this.aspect, this.near, this.far)
  }

  updateMatrixWorld(moved) {
    moved = super.updateMatrixWorld(moved)
    if (moved) this.matrixWorldInverse.copy(this.matrixWorld).invert()
    return moved
  }

  // a camera looks along -z, everything else faces along +z
  facing(at) {
    return LOOK.lookAt(this.position, at, UP)
  }
}

export class Ray {
  constructor(from = new Vec3(), way = new Vec3(0, 0, -1), far = Infinity) {
    this.from = from
    this.way = way
    this.far = far
  }

  // What it meets first of this shape: { distance, point, normal (as the shape has it, not yet turned), corners: three
  // numbers into its lists, index: where in the index that triangle begins, mesh }. both: the backs of triangles count
  // too
  hit(mesh, both = false) {
    const g = mesh.geometry
    const m = mesh.matrixWorld
    const back = BACK.copy(m).invert().elements
    const f = this.from
    const w = this.way
    const b = g.boundingSphere
    // along this one a step is still a metre in the world
    const o = new Vec3().copy(f).applyMatrix4(BACK)
    const dx = back[0] * w.x + back[4] * w.y + back[8] * w.z
    const dy = back[1] * w.x + back[5] * w.y + back[9] * w.z
    const dz = back[2] * w.x + back[6] * w.y + back[10] * w.z
    {
      const x = b.center.x - o.x
      const y = b.center.y - o.y
      const z = b.center.z - o.z
      const dd = dx * dx + dy * dy + dz * dz
      const t = Math.max(0, (x * dx + y * dy + z * dz) / dd)
      if ((x - dx * t) ** 2 + (y - dy * t) ** 2 + (z - dz * t) ** 2 > b.radius ** 2) return null
    }
    const P = g.attributes.position.array
    const I = g.index.array
    const end = g.end
    let best = this.far
    let at = -1
    for (let i = g.start; i < end; i += 3) {
      const a = I[i] * 3
      const b = I[i + 1] * 3
      const c = I[i + 2] * 3
      const ex = P[b] - P[a]
      const ey = P[b + 1] - P[a + 1]
      const ez = P[b + 2] - P[a + 2]
      const fx = P[c] - P[a]
      const fy = P[c + 1] - P[a + 1]
      const fz = P[c + 2] - P[a + 2]
      const px = dy * fz - dz * fy
      const py = dz * fx - dx * fz
      const pz = dx * fy - dy * fx
      const det = ex * px + ey * py + ez * pz
      if (both ? !det : !(det > 0)) continue
      const sx = o.x - P[a]
      const sy = o.y - P[a + 1]
      const sz = o.z - P[a + 2]
      const u = (sx * px + sy * py + sz * pz) / det
      if (u < 0 || u > 1) continue
      const qx = sy * ez - sz * ey
      const qy = sz * ex - sx * ez
      const qz = sx * ey - sy * ex
      const v = (dx * qx + dy * qy + dz * qz) / det
      if (v < 0 || u + v > 1) continue
      const t = (fx * qx + fy * qy + fz * qz) / det
      if (t >= 0 && t <= best) {
        best = t
        at = i
      }
    }
    if (at < 0) return null
    const [a, b2, c] = [I[at], I[at + 1], I[at + 2]]
    const V = i => new Vec3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])
    const A = V(a)
    return { distance: best, point: new Vec3().copy(f).addScaledVector(w, best),
      normal: new Vec3().crossVectors(V(b2).sub(A), V(c).sub(A)).normalize(), corners: [a, b2, c], index: at, mesh }
  }

  first(meshes) {
    let best = null
    for (const m of meshes) {
      const h = this.hit(m)
      if (h && (!best || h.distance < best.distance)) best = h
    }
    return best
  }
}

const BACK = new Mat4()
