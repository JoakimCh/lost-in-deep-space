// The posters with a real picture. Each one on a wall is its own small mesh with its own texture, made in the worker when its room loads (ship/sheets.js).
import * as THREE from 'three/webgpu'
import { toGeometry } from './world.js'
import { Geo, M } from '../ship/geo.js'
import { Rng } from '../ship/core.js'
const files = import.meta.glob('../../posters/*.webp', { eager: true, query: '?url', import: 'default' }), where = name => new URL(files[`../../posters/${name}.webp`], location.href).href
export class Sheets {
  constructor(R, w) {
    Object.assign(this, { R, w, n: 0, wait: new Map() }); const g = new Geo(new Rng(1)); g.solid = false; g.set(M.PAPER, [1, 1, 1], { ex: 40 }).box(0, 0, 0, .001, .001, .001, 0); const one = this.mesh({ geo: g.finish(), pix: new Uint8Array(4).fill(255), W: 1, H: 1 }); one.frustumCulled = false; one.position.set(0, -50, 0); R.scene.add(this.first = one) // drawn once out of sight while the game loads, so that the first poster does not stop the picture
    w.onSheet = s => this.hang(s); w.listeners.push((e, d) => { if (e === 'load') this.load(d); else if (e === 'unload') for (const m of d.papers || []) { m.geometry.dispose(); m.userData.sheet.dispose() } })
  }
  mesh(s) {
    const t = new THREE.DataTexture(s.pix, s.W, s.H); t.colorSpace = THREE.NoColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true
    const m = new THREE.Mesh(toGeometry(s.geo), this.R.paper); m.userData.sheet = t; m.userData.fixed = 1; return m
  }
  load(d) { d.papers = []; const low = this.R.t.low; for (const p of d.prints || []) { const tag = ++this.n; this.wait.set(tag, [d, p]); this.w.sheet({ tag, url: where(p.name), level: p.level, seed: p.seed, W: low ? 256 : 384, low }) } }
  hang(s) {
    const q = this.wait.get(s.sheet); this.wait.delete(s.sheet); if (!q || s.failed) return; const [d, p] = q; if (this.w.rooms.get(d.id) !== d) return
    const m = this.mesh(s), a = p.m; m.matrixAutoUpdate = false; m.matrix.set(a[0], a[3], a[6], a[9], a[1], a[4], a[7], a[10], a[2], a[5], a[8], a[11], 0, 0, 0, 1); d.mesh.add(m); m.matrixWorldNeedsUpdate = true; m.updateWorldMatrix(true, false); d.papers.push(m); this.R.r.initTexture(m.userData.sheet)
  }
  update() { if (this.first && (this.shown = (this.shown || 0) + 1) > 8) { this.R.scene.remove(this.first); this.first = null } }
}
