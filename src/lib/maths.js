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

  setScalar(s) {
    return this.set(s, s, s)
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
  addScaledVector(v, s) {
    return this.set(this.x + v.x * s, this.y + v.y * s, this.z + v.z * s)
  }
  multiplyScalar(s) {
    return this.set(this.x * s, this.y * s, this.z * s)
  }
  divideScalar(s) {
    return this.multiplyScalar(1 / s)
  }
  crossVectors(a, b) {
    return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
  }
  lerp(v, k) {
    return this.lerpVectors(this, v, k)
  }
  lerpVectors(a, b, k) {
    return this.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k)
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

  applyQuaternion(q) {
    const { x, y, z } = this
    const tx = 2 * (q.y * z - q.z * y)
    const ty = 2 * (q.z * x - q.x * z)
    const tz = 2 * (q.x * y - q.y * x)
    return this.set(x + q.w * tx + q.y * tz - q.z * ty, y + q.w * ty + q.z * tx - q.x * tz,
      z + q.w * tz + q.x * ty - q.y * tx)
  }

  applyAxisAngle(axis, a) {
    return this.applyQuaternion(TURN.setFromAxisAngle(axis, a))
  }

  // a point: moved as well, and divided by w, so it works for a camera's projection too
  applyMatrix4(m) {
    const { x, y, z } = this
    const e = m.elements
    const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15])
    return this.set((e[0] * x + e[4] * y + e[8] * z + e[12]) * w, (e[1] * x + e[5] * y + e[9] * z + e[13]) * w,
      (e[2] * x + e[6] * y + e[10] * z + e[14]) * w)
  }

  transformDirection(m) { // a direction: only turned
    const { x, y, z } = this
    const e = m.elements
    return this.set(e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z)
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

  setFromQuaternion(q) {
    return this.setFromRotationMatrix(FRAME.setFromQuaternion(q))
  }

  setFromRotationMatrix(m) {
    const [a, d, g, , b, e, h, , c, f, i] = m.elements
    const asin = v => Math.asin(Math.max(-1, Math.min(1, v)))
    const flat = v => Math.abs(v) >= .9999999
    if (this.order === 'YXZ') {
      return flat(f) ? this.set(asin(-f), Math.atan2(-g, a), 0) : this.set(asin(-f), Math.atan2(c, i), Math.atan2(d, e))
    }
    if (this.order === 'XYZ') {
      return flat(c) ? this.set(Math.atan2(h, e), asin(c), 0) : this.set(Math.atan2(-f, i), asin(c), Math.atan2(-b, a))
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

  copy(q) {
    return this.set(q.x, q.y, q.z, q.w)
  }
  clone() {
    return new Quat(this.x, this.y, this.z, this.w)
  }
  identity() {
    return this.set(0, 0, 0, 1)
  }

  normalize() {
    const l = Math.hypot(this.x, this.y, this.z, this.w)
    return l ? this.set(this.x / l, this.y / l, this.z / l, this.w / l) : this.identity()
  }

  multiply(q) {
    return this.product(this, q)
  } // first q, then what this was
  premultiply(q) {
    return this.product(q, this)
  }

  product(a, b) {
    return this.set(a.x * b.w + a.w * b.x + a.y * b.z - a.z * b.y, a.y * b.w + a.w * b.y + a.z * b.x - a.x * b.z,
      a.z * b.w + a.w * b.z + a.x * b.y - a.y * b.x, a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z)
  }

  slerp(q, k) { // k of the way over to q, the short way round
    let c = this.x * q.x + this.y * q.y + this.z * q.z + this.w * q.w
    let s = 1
    if (c < 0) {
      c = -c
      s = -1
    }
    let a = 1 - k
    let b = k
    if (c < .9995) {
      const t = Math.acos(c)
      const n = Math.sin(t)
      a = Math.sin(a * t) / n
      b = Math.sin(b * t) / n
    }
    b *= s
    this.set(this.x * a + q.x * b, this.y * a + q.y * b, this.z * a + q.z * b, this.w * a + q.w * b)
    return c < .9995 ? this : this.normalize()
  }

  setFromAxisAngle(axis, a) {
    const s = Math.sin(a / 2)
    return this.set(axis.x * s, axis.y * s, axis.z * s, Math.cos(a / 2))
  }

  setFromEuler({ x, y, z, order }) {
    this.identity()
    for (const o of order) {
      const a = (o === 'X' ? x : o === 'Y' ? y : z) / 2
      const s = Math.sin(a)
      const c = Math.cos(a)
      STEP.set(o === 'X' ? s : 0, o === 'Y' ? s : 0, o === 'Z' ? s : 0, c)
      this.multiply(STEP)
    }
    return this
  }

  setFromUnitVectors(a, b) { // the shortest turn that takes a to b
    // straight back: any way round will do
    const w = a.dot(b) + 1
    if (w < 1e-7) {
      return (Math.abs(a.x) > Math.abs(a.z) ? this.set(-a.y, a.x, 0, 0) : this.set(0, -a.z, a.y, 0)).normalize()
    }
    return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x, w).normalize()
  }

  setFromRotationMatrix(m) {
    const [a, d, g, , b, e, h, , c, f, i] = m.elements
    const t = a + e + i
    if (t > 0) {
      const s = .5 / Math.sqrt(t + 1)
      return this.set((h - f) * s, (c - g) * s, (d - b) * s, .25 / s)
    }
    if (a > e && a > i) {
      const s = 2 * Math.sqrt(1 + a - e - i)
      return this.set(.25 * s, (b + d) / s, (c + g) / s, (h - f) / s)
    }
    if (e > i) {
      const s = 2 * Math.sqrt(1 + e - a - i)
      return this.set((b + d) / s, .25 * s, (f + h) / s, (c - g) / s)
    }
    const s = 2 * Math.sqrt(1 + i - a - e)
    return this.set((c + g) / s, (f + h) / s, .25 * s, (d - b) / s)
  }
}

// Place, turn and size in one, as the graphics chip wants it: column after column in `elements`
export class Mat4 {
  constructor() {
    this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
  }

  copy(m) {
    const a = this.elements
    const b = m.elements
    for (let i = 0; i < 16; i++) a[i] = b[i]
    return this
  }

  clone() {
    return new Mat4().copy(this)
  }

  makeBasis(x, y, z) {
    this.elements = [x.x, x.y, x.z, 0, y.x, y.y, y.z, 0, z.x, z.y, z.z, 0, 0, 0, 0, 1]
    return this
  }

  setFromQuaternion(q) {
    return this.compose(ZERO, q, ONE)
  }

  compose(p, { x, y, z, w }, s) {
    const e = this.elements
    const xx = 2 * x * x
    const yy = 2 * y * y
    const zz = 2 * z * z
    const xy = 2 * x * y
    const xz = 2 * x * z
    const yz = 2 * y * z
    const wx = 2 * w * x
    const wy = 2 * w * y
    const wz = 2 * w * z
    e[0] = (1 - yy - zz) * s.x
    e[1] = (xy + wz) * s.x
    e[2] = (xz - wy) * s.x
    e[3] = 0
    e[4] = (xy - wz) * s.y
    e[5] = (1 - xx - zz) * s.y
    e[6] = (yz + wx) * s.y
    e[7] = 0
    e[8] = (xz + wy) * s.z
    e[9] = (yz - wx) * s.z
    e[10] = (1 - xx - yy) * s.z
    e[11] = 0
    e[12] = p.x
    e[13] = p.y
    e[14] = p.z
    e[15] = 1
    return this
  }

  extractRotation(m) { // without its size and place
    const a = m.elements
    const e = this.elements
    for (let c = 0; c < 12; c += 4) {
      const l = 1 / Math.hypot(a[c], a[c + 1], a[c + 2])
      for (let i = 0; i < 3; i++) e[c + i] = a[c + i] * l
      e[c + 3] = 0
    }
    e[12] = e[13] = e[14] = 0
    e[15] = 1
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
    const k = far / (near - far)
    this.elements = [y / aspect, 0, 0, 0, 0, y, 0, 0, 0, 0, k, -1, 0, 0, k * near, 0]
    return this
  }

  multiplyMatrices(A, B) { // first B, then A
    const a = A.elements
    const b = B.elements
    const e = this === A || this === B ? this.elements = [] : this.elements
    for (let c = 0; c < 16; c += 4) {
      const x = b[c]
      const y = b[c + 1]
      const z = b[c + 2]
      const w = b[c + 3]
      for (let r = 0; r < 4; r++) {
        e[c + r] = a[r] * x + a[r + 4] * y + a[r + 8] * z + a[r + 12] * w
      }
    }
    return this
  }

  invert() {
    const m = this.elements
    const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m
    const s0 = a * f - b * e
    const s1 = a * g - c * e
    const s2 = a * h - d * e
    const s3 = b * g - c * f
    const s4 = b * h - d * f
    const s5 = c * h - d * g
    const t0 = i * o - j * n
    const t1 = i * p - k * n
    const t2 = i * q - l * n
    const t3 = j * p - k * o
    const t4 = j * q - l * o
    const t5 = k * q - l * p
    const D = s0 * t5 - s1 * t4 + s2 * t3 + s3 * t2 - s4 * t1 + s5 * t0
    const v = D ? 1 / D : 0
    this.elements = [f * t5 - g * t4 + h * t3, c * t4 - b * t5 - d * t3, o * s5 - p * s4 + q * s3,
      k * s4 - j * s5 - l * s3, g * t2 - e * t5 - h * t1, a * t5 - c * t2 + d * t1, p * s2 - n * s5 - q * s1,
      i * s5 - k * s2 + l * s1, e * t4 - f * t2 + h * t0, b * t2 - a * t4 - d * t0, n * s4 - o * s2 + q * s0,
      j * s2 - i * s4 - l * s0, f * t1 - e * t3 - g * t0, a * t3 - b * t1 + c * t0, o * s1 - n * s3 - p * s0,
      i * s3 - j * s1 + k * s0].map(x => x * v)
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
    const e = VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements
    const S = this.sides
    // k = 4: depth begins at 0, not at -1
    for (let k = 0; k < 6; k++) {
      const a = k >> 1
      const s = k & 1 ? -1 : 1
      const o = k * 4
      const w = k === 4 ? 0 : 1
      for (let i = 0; i < 4; i++) S[o + i] = w * e[i * 4 + 3] + s * e[i * 4 + a]
      const l = Math.hypot(S[o], S[o + 1], S[o + 2])
      for (let i = 0; i < 4; i++) S[o + i] /= l
    }
    return this
  }

  meets(x, y, z, radius) {
    const S = this.sides
    for (let o = 0; o < 24; o += 4) {
      if (S[o] * x + S[o + 1] * y + S[o + 2] * z + S[o + 3] < -radius) return false
    }
    return true
  }
}

const VP = new Mat4()

const HALF = new DataView(new ArrayBuffer(4))

export const fromHalf = h => { // a 16-bit number, as pictures are stored
  const s = h & 0x8000 ? -1 : 1
  const e = h >> 10 & 31
  const f = h & 1023
  if (e === 31) return f ? NaN : s * Infinity
  if (!e) return s * f * 2 ** -24
  HALF.setUint32(0, (e + 112) << 23 | f << 13)
  return s * HALF.getFloat32(0)
}
