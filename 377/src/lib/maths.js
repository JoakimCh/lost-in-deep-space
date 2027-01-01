// Points, turns and matrices. y is up, a camera looks along -z, lengths are metres, angles radians.
// Everything changes the thing it is called on and hands it back, so calls can be chained: a.clone().sub(b).normalize()

export class Vec3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x
    this.y = y
    this.z = z
  }

  set(x, y, z) {
    this.x = x
    this.y = y
    this.z = z
    return this
  }

  setScalar(scale) {
    return this.set(scale, scale, scale)
  }

  setY(y) {
    this.y = y
    return this
  }

  copy(v) {
    return this.set(v.x, v.y, v.z)
  }
  clone() {
    return new Vec3(this.x, this.y, this.z)
  }
  toArray() {
    return [this.x, this.y, this.z]
  }

  *[Symbol.iterator]() {
    yield this.x
    yield this.y
    yield this.z
  }

  add(v) {
    return this.set(this.x + v.x, this.y + v.y, this.z + v.z)
  }
  sub(v) {
    return this.set(this.x - v.x, this.y - v.y, this.z - v.z)
  }
  addScaledVector(v, scale) {
    return this.set(this.x + v.x * scale, this.y + v.y * scale, this.z + v.z * scale)
  }
  multiplyScalar(scale) {
    return this.set(this.x * scale, this.y * scale, this.z * scale)
  }
  divideScalar(scale) {
    return this.multiplyScalar(1 / scale)
  }
  crossVectors(first, second) {
    return this.set(first.y * second.z - first.z * second.y, first.z * second.x - first.x * second.z,
      first.x * second.y - first.y * second.x)
  }
  lerp(v, share) {
    return this.lerpVectors(this, v, share)
  }
  lerpVectors(from, to, share) {
    return this.set(from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share,
      from.z + (to.z - from.z) * share)
  }
  normalize() {
    return this.divideScalar(this.length() || 1)
  }

  dot(v) {
    return this.x * v.x + this.y * v.y + this.z * v.z
  }
  lengthSq() {
    return this.dot(this)
  }
  length() {
    return Math.sqrt(this.lengthSq())
  }
  distanceTo(v) {
    return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z)
  }

  applyQuaternion(quat) {
    const { x, y, z } = this
    const twiceX = 2 * (quat.y * z - quat.z * y)
    const twiceY = 2 * (quat.z * x - quat.x * z)
    const twiceZ = 2 * (quat.x * y - quat.y * x)
    return this.set(x + quat.w * twiceX + quat.y * twiceZ - quat.z * twiceY,
      y + quat.w * twiceY + quat.z * twiceX - quat.x * twiceZ, z + quat.w * twiceZ + quat.x * twiceY - quat.y * twiceX)
  }

  applyAxisAngle(axis, angle) {
    return this.applyQuaternion(TURN.setFromAxisAngle(axis, angle))
  }

  // a point: moved as well, and divided by w, so it works for a camera's projection too
  applyMatrix4(matrix) {
    const { x, y, z } = this
    const elements = matrix.elements
    const w = 1 / (elements[3] * x + elements[7] * y + elements[11] * z + elements[15])
    return this.set((elements[0] * x + elements[4] * y + elements[8] * z + elements[12]) * w,
      (elements[1] * x + elements[5] * y + elements[9] * z + elements[13]) * w,
      (elements[2] * x + elements[6] * y + elements[10] * z + elements[14]) * w)
  }

  transformDirection(matrix) { // a direction: only turned
    const { x, y, z } = this
    const elements = matrix.elements
    return this.set(elements[0] * x + elements[4] * y + elements[8] * z,
      elements[1] * x + elements[5] * y + elements[9] * z, elements[2] * x + elements[6] * y + elements[10] * z)
      .normalize()
  }
}

// Three angles, one after the other in `order`. Good for writing down, bad for blending: that is what Quat is for
export class Euler {
  constructor(x = 0, y = 0, z = 0, order = 'XYZ') {
    this.set(x, y, z, order)
  }

  set(x, y, z, order = this.order) {
    this.x = x
    this.y = y
    this.z = z
    this.order = order
    return this
  }

  setFromQuaternion(quat) {
    return this.setFromRotationMatrix(FRAME.setFromQuaternion(quat))
  }

  setFromRotationMatrix(matrix) {
    const [m00, m01, m02, , m10, m11, m12, , m20, m21, m22] = matrix.elements
    const asin = v => Math.asin(Math.max(-1, Math.min(1, v)))
    const flat = v => Math.abs(v) >= .9999999
    if (this.order === 'YXZ') {
      return flat(m21)
        ? this.set(asin(-m21), Math.atan2(-m02, m00), 0)
        : this.set(asin(-m21), Math.atan2(m20, m22), Math.atan2(m01, m11))
    }
    if (this.order === 'XYZ') {
      return flat(m20)
        ? this.set(Math.atan2(m12, m11), asin(m20), 0)
        : this.set(Math.atan2(-m21, m22), asin(m20), Math.atan2(-m10, m00))
    }
    throw new Error('angles in the order ' + this.order + ' are not worked out here')
  }
}

// A turn in space
export class Quat {
  constructor(x = 0, y = 0, z = 0, w = 1) {
    this.x = x
    this.y = y
    this.z = z
    this.w = w
  }

  set(x, y, z, w) {
    this.x = x
    this.y = y
    this.z = z
    this.w = w
    return this
  }

  copy(other) {
    return this.set(other.x, other.y, other.z, other.w)
  }
  clone() {
    return new Quat(this.x, this.y, this.z, this.w)
  }
  identity() {
    return this.set(0, 0, 0, 1)
  }

  normalize() {
    const distance = Math.hypot(this.x, this.y, this.z, this.w)
    return distance
      ? this.set(this.x / distance, this.y / distance, this.z / distance, this.w / distance)
      : this.identity()
  }

  multiply(other) {
    return this.product(this, other)
  } // first the other one, then what this was
  premultiply(other) {
    return this.product(other, this)
  }

  product(first, second) {
    return this.set(first.x * second.w + first.w * second.x + first.y * second.z - first.z * second.y,
      first.y * second.w + first.w * second.y + first.z * second.x - first.x * second.z,
      first.z * second.w + first.w * second.z + first.x * second.y - first.y * second.x,
      first.w * second.w - first.x * second.x - first.y * second.y - first.z * second.z)
  }

  slerp(other, share) { // `share` of the way over to the other, the short way round
    let cosine = this.x * other.x + this.y * other.y + this.z * other.z + this.w * other.w
    let sign = 1
    if (cosine < 0) {
      cosine = -cosine
      sign = -1
    }
    let from = 1 - share
    let rest = share
    if (cosine < .9995) {
      const angle = Math.acos(cosine)
      const sine = Math.sin(angle)
      from = Math.sin(from * angle) / sine
      rest = Math.sin(rest * angle) / sine
    }
    rest *= sign
    this.set(this.x * from + other.x * rest, this.y * from + other.y * rest, this.z * from + other.z * rest,
      this.w * from + other.w * rest)
    return cosine < .9995 ? this : this.normalize()
  }

  setFromAxisAngle(axis, angle) {
    const sine = Math.sin(angle / 2)
    return this.set(axis.x * sine, axis.y * sine, axis.z * sine, Math.cos(angle / 2))
  }

  setFromEuler({ x, y, z, order }) {
    this.identity()
    for (const letter of order) {
      const half = (letter === 'X' ? x : letter === 'Y' ? y : z) / 2
      const sine = Math.sin(half)
      const cosine = Math.cos(half)
      STEP.set(letter === 'X' ? sine : 0, letter === 'Y' ? sine : 0, letter === 'Z' ? sine : 0, cosine)
      this.multiply(STEP)
    }
    return this
  }

  setFromUnitVectors(from, to) { // the shortest turn that takes one direction to the other
    // straight back: any way round will do
    const w = from.dot(to) + 1
    if (w < 1e-7) {
      return (Math.abs(from.x) > Math.abs(from.z) ? this.set(-from.y, from.x, 0, 0) : this.set(0, -from.z, from.y, 0))
        .normalize()
    }
    return this.set(from.y * to.z - from.z * to.y, from.z * to.x - from.x * to.z, from.x * to.y - from.y * to.x, w)
      .normalize()
  }

  setFromRotationMatrix(matrix) {
    const [m00, m01, m02, , m10, m11, m12, , m20, m21, m22] = matrix.elements
    const trace = m00 + m11 + m22
    if (trace > 0) {
      const scale = .5 / Math.sqrt(trace + 1)
      return this.set((m12 - m21) * scale, (m20 - m02) * scale, (m01 - m10) * scale, .25 / scale)
    }
    if (m00 > m11 && m00 > m22) {
      const scale = 2 * Math.sqrt(1 + m00 - m11 - m22)
      return this.set(.25 * scale, (m10 + m01) / scale, (m20 + m02) / scale, (m12 - m21) / scale)
    }
    if (m11 > m22) {
      const scale = 2 * Math.sqrt(1 + m11 - m00 - m22)
      return this.set((m10 + m01) / scale, .25 * scale, (m21 + m12) / scale, (m20 - m02) / scale)
    }
    const scale = 2 * Math.sqrt(1 + m22 - m00 - m11)
    return this.set((m20 + m02) / scale, (m21 + m12) / scale, .25 * scale, (m01 - m10) / scale)
  }
}

// Place, turn and size in one, as the graphics chip wants it: column after column in `elements`
export class Mat4 {
  constructor() {
    this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
  }

  copy(matrix) {
    const parts = this.elements
    const elements = matrix.elements
    for (let i = 0; i < 16; i++) parts[i] = elements[i]
    return this
  }

  clone() {
    return new Mat4().copy(this)
  }

  makeBasis(x, y, z) {
    this.elements = [x.x, x.y, x.z, 0, y.x, y.y, y.z, 0, z.x, z.y, z.z, 0, 0, 0, 0, 1]
    return this
  }

  setFromQuaternion(quat) {
    return this.compose(ZERO, quat, ONE)
  }

  compose(pos, { x, y, z, w }, scale) {
    const elements = this.elements
    const xx = 2 * x * x
    const yy = 2 * y * y
    const zz = 2 * z * z
    const xy = 2 * x * y
    const xz = 2 * x * z
    const yz = 2 * y * z
    const wx = 2 * w * x
    const wy = 2 * w * y
    const wz = 2 * w * z
    elements[0] = (1 - yy - zz) * scale.x
    elements[1] = (xy + wz) * scale.x
    elements[2] = (xz - wy) * scale.x
    elements[3] = 0
    elements[4] = (xy - wz) * scale.y
    elements[5] = (1 - xx - zz) * scale.y
    elements[6] = (yz + wx) * scale.y
    elements[7] = 0
    elements[8] = (xz + wy) * scale.z
    elements[9] = (yz - wx) * scale.z
    elements[10] = (1 - xx - yy) * scale.z
    elements[11] = 0
    elements[12] = pos.x
    elements[13] = pos.y
    elements[14] = pos.z
    elements[15] = 1
    return this
  }

  extractRotation(matrix) { // without its size and place
    const source = matrix.elements
    const elements = this.elements
    for (let index = 0; index < 12; index += 4) {
      const length = 1 / Math.hypot(source[index], source[index + 1], source[index + 2])
      for (let i = 0; i < 3; i++) elements[index + i] = source[index + i] * length
      elements[index + 3] = 0
    }
    elements[12] = elements[13] = elements[14] = 0
    elements[15] = 1
    return this
  }

  lookAt(eye, target, up) { // turned so that z points from the target to the eye
    const z = new Vec3().copy(eye).sub(target)
    const x = new Vec3()
    if (!z.lengthSq()) z.z = 1
    z.normalize()
    if (!x.crossVectors(up, z).lengthSq()) {
      if (Math.abs(up.z) === 1) {
        z.x += 1e-4
      } else {
        z.z += 1e-4
      }
      x.crossVectors(up, z.normalize())
    }
    x.normalize()
    return this.makeBasis(x, new Vec3().crossVectors(z, x), z)
  }

  // fov: from top to bottom, in degrees. Depth runs from 0 to 1
  perspective(fov, aspect, near, far) {
    const y = 1 / Math.tan(fov * Math.PI / 360)
    const depth = far / (near - far)
    this.elements = [y / aspect, 0, 0, 0, 0, y, 0, 0, 0, 0, depth, -1, 0, 0, depth * near, 0]
    return this
  }

  multiplyMatrices(first, second) { // the second is done first, then the first
    const firstCells = first.elements
    const secondCells = second.elements
    const elements = this === first || this === second ? this.elements = [] : this.elements
    for (let column = 0; column < 16; column += 4) {
      const x = secondCells[column]
      const y = secondCells[column + 1]
      const z = secondCells[column + 2]
      const w = secondCells[column + 3]
      for (let index = 0; index < 4; index++) {
        elements[column + index] = firstCells[index] * x + firstCells[index + 4] * y + firstCells[index + 8] * z +
          firstCells[index + 12] * w
      }
    }
    return this
  }

  invert() {
    const elements = this.elements
    const [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14, m15] = elements
    const low0 = m0 * m5 - m1 * m4
    const low1 = m0 * m6 - m2 * m4
    const low2 = m0 * m7 - m3 * m4
    const low3 = m1 * m6 - m2 * m5
    const low4 = m1 * m7 - m3 * m5
    const low5 = m2 * m7 - m3 * m6
    const high0 = m8 * m13 - m9 * m12
    const high1 = m8 * m14 - m10 * m12
    const high2 = m8 * m15 - m11 * m12
    const high3 = m9 * m14 - m10 * m13
    const high4 = m9 * m15 - m11 * m13
    const high5 = m10 * m15 - m11 * m14
    const determinant = low0 * high5 - low1 * high4 + low2 * high3 + low3 * high2 - low4 * high1 + low5 * high0
    const v = determinant ? 1 / determinant : 0
    this.elements = [m5 * high5 - m6 * high4 + m7 * high3, m2 * high4 - m1 * high5 - m3 * high3,
      m13 * low5 - m14 * low4 + m15 * low3, m10 * low4 - m9 * low5 - m11 * low3, m6 * high2 - m4 * high5 - m7 * high1,
      m0 * high5 - m2 * high2 + m3 * high1, m14 * low2 - m12 * low5 - m15 * low1, m8 * low5 - m10 * low2 + m11 * low1,
      m4 * high4 - m5 * high2 + m7 * high0, m1 * high2 - m0 * high4 - m3 * high0, m12 * low4 - m13 * low2 + m15 * low0,
      m9 * low2 - m8 * low4 - m11 * low0, m5 * high1 - m4 * high3 - m6 * high0, m0 * high3 - m1 * high1 + m2 * high0,
      m13 * low1 - m12 * low3 - m14 * low0, m8 * low3 - m9 * low1 + m10 * low0].map(x => x * v)
    return this
  }
}

const ZERO = new Vec3()
const ONE = new Vec3(1, 1, 1)
const TURN = new Quat()
const STEP = new Quat()
const FRAME = new Mat4()

export class Ball {
  constructor(center = new Vec3(), radius = 0) {
    this.center = center
    this.radius = radius
  }
}

// The six sides of what a camera sees
export class Sight {
  constructor() {
    this.sides = new Float64Array(24)
  }

  from(camera) {
    const elements = viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements
    const sides = this.sides
    // index 4: depth begins at 0, not at -1
    for (let index = 0; index < 6; index++) {
      const half = index >> 1
      const sign = index & 1 ? -1 : 1
      const side = index * 4
      const last = index === 4 ? 0 : 1
      for (let i = 0; i < 4; i++) sides[side + i] = last * elements[i * 4 + 3] + sign * elements[i * 4 + half]
      const distance = Math.hypot(sides[side], sides[side + 1], sides[side + 2])
      for (let i = 0; i < 4; i++) sides[side + i] /= distance
    }
    return this
  }

  meets(x, y, z, radius) {
    const sides = this.sides
    for (let index = 0; index < 24; index += 4) {
      if (sides[index] * x + sides[index + 1] * y + sides[index + 2] * z + sides[index + 3] < -radius) return false
    }
    return true
  }
}

const viewProjection = new Mat4()

const HALF = new DataView(new ArrayBuffer(4))

export const fromHalf = bits => { // a 16-bit number, as pictures are stored
  const scale = bits & 0x8000 ? -1 : 1
  const exponent = bits >> 10 & 31
  const fraction = bits & 1023
  if (exponent === 31) return fraction ? NaN : scale * Infinity
  if (!exponent) return scale * fraction * 2 ** -24
  HALF.setUint32(0, (exponent + 112) << 23 | fraction << 13)
  return scale * HALF.getFloat32(0)
}
