// The posters with a real picture. Each one on a wall is its own small mesh with its own texture, made in the worker
// when its room loads (ship/sheets.js).
import { Mesh } from '../lib/things.js'
import { toGeometry } from '../render/shape.js'
import { Geo, M } from '../ship/geo.js'

const where = name => new URL(`posters/${name}.webp`, document.baseURI).href // beside the page

export class Sheets {
  constructor(R, w) {
    Object.assign(this, { R, w, n: 0, wait: new Map() })
    w.onSheet = s => this.hang(s)
    w.listeners.push((e, d) => {
      if (e === 'load') {
        this.load(d)
      } else if (e === 'unload') {
        for (const m of d.papers || []) {
          m.geometry.dispose()
          m.own.texture.destroy()
        }
      }
    })
  }

  mesh(s) {
    const m = new Mesh(toGeometry(s.geo), this.R.mat)
    m.own = this.R.sheet(this.R.picture2d(s.pix, s.W, s.H))
    m.fixed = true
    return m
  }

  load(d) {
    d.papers = []
    const low = this.R.t.low
    for (const p of d.prints || []) {
      const tag = ++this.n
      this.wait.set(tag, [d, p])
      this.w.sheet({ tag, url: where(p.name), level: p.level, seed: p.seed, W: low ? 256 : 384, low })
    }
  }

  hang(s) {
    const q = this.wait.get(s.sheet)
    this.wait.delete(s.sheet)
    if (!q || s.failed) return
    const [d, p] = q
    if (this.w.rooms.get(d.id) !== d) return
    const m = this.mesh(s)
    const a = p.m
    m.fix([a[0], a[1], a[2], 0, a[3], a[4], a[5], 0, a[6], a[7], a[8], 0, a[9], a[10], a[11], 1])
    d.mesh.add(m)
    d.papers.push(m)
  }
}
