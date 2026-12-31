// The posters with a real picture. Each one on a wall is its own small mesh with its own texture, made in the worker
// when its room loads (ship/sheets.js).
import { Mesh } from '../lib/things.js'
import { toGeometry } from '../render/shape.js'

const where = name => new URL(`posters/${name}.webp`, document.baseURI).href // beside the page

export class Sheets {
  constructor(renderer, world) {
    Object.assign(this, { renderer, world, count: 0, wait: new Map() })
    world.onSheet = sheet => this.hang(sheet)
    world.listeners.push((event, loaded) => {
      if (event === 'load') {
        this.load(loaded)
      } else if (event === 'unload') {
        for (const paper of loaded.papers || []) {
          paper.geometry.dispose()
          paper.own.texture.destroy()
        }
      }
    })
  }

  mesh(sheet) {
    const mesh = new Mesh(toGeometry(sheet.geo), this.renderer.surface)
    mesh.own = this.renderer.sheet(this.renderer.picture2d(sheet.pix, sheet.width, sheet.height))
    mesh.fixed = true
    return mesh
  }

  load(loaded) {
    loaded.papers = []
    const low = this.renderer.tier.low
    for (const print of loaded.prints || []) {
      const tag = ++this.count
      this.wait.set(tag, [loaded, print])
      this.world.sheet({ tag, url: where(print.name), level: print.level, seed: print.seed, width: low ? 256 : 384,
        low })
    }
  }

  hang(sheet) {
    const waiting = this.wait.get(sheet.sheet)
    this.wait.delete(sheet.sheet)
    if (!waiting || sheet.failed) return
    const [loaded, print] = waiting
    if (this.world.rooms.get(loaded.id) !== loaded) return
    const mesh = this.mesh(sheet)
    const matrix = print.matrix
    mesh.fix([matrix[0], matrix[1], matrix[2], 0, matrix[3], matrix[4], matrix[5], 0, matrix[6], matrix[7], matrix[8],
      0, matrix[9], matrix[10], matrix[11], 1])
    loaded.mesh.add(mesh)
    loaded.papers.push(mesh)
  }
}
