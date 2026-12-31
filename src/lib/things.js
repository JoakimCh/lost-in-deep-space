// What stands in the world: things, groups of things, things with a shape, the camera, and the line one looks or shoots
// along.
import { Vec3, Euler, Quat, Mat4 } from './maths.js'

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

  add(...things) {
    for (const child of things) {
      child.parent?.remove(child)
      child.parent = this
      child.stale = true
      this.children.push(child)
    }
    return this
  }

  remove(...things) {
    for (const child of things) {
      const i = this.children.indexOf(child)
      if (i >= 0) {
        this.children.splice(i, 1)
        child.parent = null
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

  rotateZ(angle) {
    this.quaternion.multiply(ROLL.setFromAxisAngle(FORE, angle))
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
    const was = this.#was
    const position = this.position
    const scale = this.scale
    const turn = this.#byTurn ? this.#turn : this.#angles
    const known = this.#byTurn ? turn.w : 9
    if (was[0] === position.x && was[1] === position.y && was[2] === position.z && was[3] === turn.x &&
      was[4] === turn.y && was[5] === turn.z && was[6] === known &&
      was[7] === scale.x && was[8] === scale.y && was[9] === scale.z)
    {
      return this.stale
    }
    was[0] = position.x
    was[1] = position.y
    was[2] = position.z
    was[3] = turn.x
    was[4] = turn.y
    was[5] = turn.z
    was[6] = known
    was[7] = scale.x
    was[8] = scale.y
    was[9] = scale.z
    this.matrix.compose(position, this.#byTurn ? turn : ROLL.setFromEuler(turn), scale)
    return true
  }

  // Where it and everything in it stands in the world. What is out of sight is left as it is, and catches up when it is
  // seen again (or when it is asked itself): most of the ship is out of sight
  updateMatrixWorld(moved = false) {
    const parent = this.parent
    if (this.#compose() || moved || parent && parent.moves !== this.saw) {
      if (parent) this.saw = parent.moves
      moved = true
      this.stale = false
      this.moves++
      if (this.parent) {
        this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)
      } else {
        this.matrixWorld.copy(this.matrix)
      }
    }
    for (const child of this.children) {
      if (child.visible || !child.moves) child.updateMatrixWorld(moved)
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
    const geometry = mesh.geometry
    const matrixWorld = mesh.matrixWorld
    const back = BACK.copy(matrixWorld).invert().elements
    const from = this.from
    const way = this.way
    const boundingSphere = geometry.boundingSphere
    // along this one a step is still a metre in the world
    const startInside = new Vec3().copy(from).applyMatrix4(BACK)
    const dx = back[0] * way.x + back[4] * way.y + back[8] * way.z
    const dy = back[1] * way.x + back[5] * way.y + back[9] * way.z
    const dz = back[2] * way.x + back[6] * way.y + back[10] * way.z
    {
      const x = boundingSphere.center.x - startInside.x
      const y = boundingSphere.center.y - startInside.y
      const z = boundingSphere.center.z - startInside.z
      const squared = dx * dx + dy * dy + dz * dz
      const along = Math.max(0, (x * dx + y * dy + z * dz) / squared)
      if ((x - dx * along) ** 2 + (y - dy * along) ** 2 + (z - dz * along) ** 2 > boundingSphere.radius ** 2)
        return null
    }
    const points = geometry.attributes.position.array
    const indices = geometry.index.array
    const end = geometry.end
    let best = this.far
    let index = -1
    for (let start = geometry.start; start < end; start += 3) {
      const cornerA = indices[start] * 3
      const cornerB = indices[start + 1] * 3
      const cornerC = indices[start + 2] * 3
      const edge1x = points[cornerB] - points[cornerA]
      const edge1y = points[cornerB + 1] - points[cornerA + 1]
      const edge1z = points[cornerB + 2] - points[cornerA + 2]
      const edge2x = points[cornerC] - points[cornerA]
      const edge2y = points[cornerC + 1] - points[cornerA + 1]
      const edge2z = points[cornerC + 2] - points[cornerA + 2]
      const crossX = dy * edge2z - dz * edge2y
      const crossY = dz * edge2x - dx * edge2z
      const crossZ = dx * edge2y - dy * edge2x
      const det = edge1x * crossX + edge1y * crossY + edge1z * crossZ
      if (both ? !det : !(det > 0)) continue
      const sx = startInside.x - points[cornerA]
      const sy = startInside.y - points[cornerA + 1]
      const sz = startInside.z - points[cornerA + 2]
      const u = (sx * crossX + sy * crossY + sz * crossZ) / det
      if (u < 0 || u > 1) continue
      const sideX = sy * edge1z - sz * edge1y
      const sideY = sz * edge1x - sx * edge1z
      const sideZ = sx * edge1y - sy * edge1x
      const v = (dx * sideX + dy * sideY + dz * sideZ) / det
      if (v < 0 || u + v > 1) continue
      const along = (edge2x * sideX + edge2y * sideY + edge2z * sideZ) / det
      if (along >= 0 && along <= best) {
        best = along
        index = start
      }
    }
    if (index < 0) return null
    const [cornerA, cornerB, cornerC] = [indices[index], indices[index + 1], indices[index + 2]]
    const thisCorner = i => new Vec3(points[i * 3], points[i * 3 + 1], points[i * 3 + 2])
    const corner = thisCorner(cornerA)
    return { distance: best, point: new Vec3().copy(from).addScaledVector(way, best),
      normal: new Vec3().crossVectors(thisCorner(cornerB).sub(corner), thisCorner(cornerC).sub(corner)).normalize(),
      corners: [cornerA, cornerB, cornerC], index, mesh }
  }

  first(meshes) {
    let best = null
    for (const mesh of meshes) {
      const hit = this.hit(mesh)
      if (hit && (!best || hit.distance < best.distance)) best = hit
    }
    return best
  }
}

const BACK = new Mat4()
