// What moved since the last picture: doors, fans, the gun in his hands. Each is a box with where it was before, so the resolve step can follow a point on it back exactly.
import * as THREE from 'three/webgpu'
export const MOVERS = 12
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), NW = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]
function where(h, k, ip) { // one animal or robot as a matrix, the same way its pose function in the vertex shader stands it up
  const c = Math.cos(ip[k + 3]), s = Math.sin(ip[k + 3]), z = h.sized ? h.ia[k + 2] : 1, m = new THREE.Matrix4(); if (h.wall) { const w = h.ia[k + 3], n = NW[w > 3.5 ? 3 : w > 2.5 ? 2 : w > 1.5 ? 1 : 0]; Y.set(...n); Z.set(n[2] * c, s, -n[0] * c); X.crossVectors(Y, Z) } else { X.set(c * z, 0, -s * z); Y.set(0, z, 0); Z.set(s * z, 0, c * z) }
  return m.makeBasis(X, Y, Z).setPosition(ip[k], ip[k + 1], ip[k + 2])
}
const inv = new THREE.Matrix4(), back = new THREE.Matrix4(), v = new THREE.Vector3()
export class Movers {
  constructor() { this.was = new WeakMap(); this.data = new Float32Array(MOVERS * 36); this.n = 0; this.t = 0 }
  find(scene, cam, O) { // call when every matrixWorld is up to date
    const t = ++this.t, same = this.O && O.every((x, i) => x === this.O[i]), L = []; this.O = [...O]
    scene.traverseVisible(m => { if (!m.isMesh) return; const e = m.matrixWorld.elements; let w = this.was.get(m)
      const h = m.userData.herd; if (h) { const g = m.geometry, n = g.instanceCount, p = w?.ip; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox
        if (p && same && w.t === t - 1 && b.max.y - b.min.y > .05) for (let i = 0; i < Math.min(n, w.n); i++) { const k = i * 4, a = h.ip, d = Math.hypot(a[k] - p[k], a[k + 1] - p[k + 1], a[k + 2] - p[k + 2]), far = v.set(a[k], a[k + 1], a[k + 2]).distanceTo(cam.position); if (d < .5 && far < 14) L.push([m, where(h, k, p).elements, far, where(h, k, a)]) }
        this.was.set(m, { ip: h.ip.slice(0, n * 4), n, t }); return }
      if (!w) { this.was.set(m, w = { e: new Float32Array(e), t }); return }
      let d = 0; for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(e[i] - w.e[i])); if (d > 1e-5) { if (same && w.t === t - 1) L.push([m, w.e.slice(), v.set(e[12], e[13], e[14]).distanceTo(cam.position)]); w.e.set(e) } w.t = t })
    L.sort((a, b) => a[2] - b[2]); const D = this.data, C = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, C1 = this.C ||= new Float32Array(C); this.n = 0
    for (const [m, e, , M] of L) { const now = M || m.matrixWorld, pad = M ? .05 : .004; if (this.n === MOVERS) break; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (!isFinite(b.min.x) || Math.abs(now.determinant()) < 1e-9) continue
      inv.copy(now).invert(); back.fromArray(e).multiply(inv); const k = this.n++ * 36, A = inv.elements, B = back.elements
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { D[k + r * 4 + c] = A[c * 4 + r]; D[k + 12 + r * 4 + c] = B[c * 4 + r] } D.set([b.min.x - pad, b.min.y - pad, b.min.z - pad, 0, b.max.x + pad, b.max.y + pad, b.max.z + pad, 0], k + 24)
      // where on the screen it is, or just was. Only there does the resolve step have to look for it, and be strict about edges
      let x0 = 1, y0 = 1, x1 = 0, y1 = 0; for (const [w, q] of [[now.elements, C], [e, C1]]) for (let i = 0; i < 8; i++) { const c = [i & 1 ? b.max.x + pad : b.min.x - pad, i & 2 ? b.max.y + pad : b.min.y - pad, i & 4 ? b.max.z + pad : b.min.z - pad], p = [0, 1, 2].map(r => w[r] * c[0] + w[4 + r] * c[1] + w[8 + r] * c[2] + w[12 + r]), Q = [0, 1, 3].map(r => q[r] * p[0] + q[4 + r] * p[1] + q[8 + r] * p[2] + q[12 + r])
        if (Q[2] < .05) { x0 = y0 = -1; x1 = y1 = 2; break } const x = Q[0] / Q[2] * .5 + .5, y = .5 - Q[1] / Q[2] * .5; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
      D.set([x0 - .006, y0 - .01, x1 + .006, y1 + .01], k + 32) }
    this.C.set(C)
    return this
  }
}
