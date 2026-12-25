// What moved since the last picture: doors, fans, the gun in his hands. Each is a box with where it was before, so the resolve step can follow a point on it back exactly.
import * as THREE from 'three/webgpu'
export const MOVERS = 8
const inv = new THREE.Matrix4(), back = new THREE.Matrix4(), v = new THREE.Vector3()
export class Movers {
  constructor() { this.was = new WeakMap(); this.data = new Float32Array(MOVERS * 32); this.n = 0; this.t = 0 }
  find(scene, cam, O) { // call when every matrixWorld is up to date
    const t = ++this.t, same = this.O && O.every((x, i) => x === this.O[i]), L = []; this.O = [...O]
    scene.traverseVisible(m => { if (!m.isMesh) return; const e = m.matrixWorld.elements; let w = this.was.get(m)
      if (!w) { this.was.set(m, w = { e: new Float32Array(e), t }); return }
      let d = 0; for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(e[i] - w.e[i])); if (d > 1e-5) { if (same && w.t === t - 1) L.push([m, w.e.slice(), v.set(e[12], e[13], e[14]).distanceTo(cam.position)]); w.e.set(e) } w.t = t })
    L.sort((a, b) => a[2] - b[2]); const D = this.data; this.n = 0
    for (const [m, e] of L) { if (this.n === MOVERS) break; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (!isFinite(b.min.x) || Math.abs(m.matrixWorld.determinant()) < 1e-9) continue
      inv.copy(m.matrixWorld).invert(); back.fromArray(e).multiply(inv); const k = this.n++ * 32, A = inv.elements, B = back.elements
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { D[k + r * 4 + c] = A[c * 4 + r]; D[k + 12 + r * 4 + c] = B[c * 4 + r] } D.set([b.min.x - .004, b.min.y - .004, b.min.z - .004, 0, b.max.x + .004, b.max.y + .004, b.max.z + .004, 0], k + 24) }
    return this
  }
}
