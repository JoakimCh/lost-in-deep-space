// Which mark a bullet or the crowbar leaves on what, how large it is and how it lies. impact.js puts them on the ship,
// the bare wall of the texture lab (src/lab/wall.js) on whatever it shows. How they look: render/scar.js
import { Mesh } from '../lib/things.js'
import { Geometry, Attribute } from '../lib/geometry.js'
import { cross, unit } from '../lib/vectors.js'
import { MATERIAL } from '../ship/geo.js'

export const IRON = 0
export const STONE = 1
export const WOOD = 2
export const SOFT = 3
export const SOIL = 4
export const WET = 5
export const GLASS = 6

export const stuff = layer =>
  layer <= MATERIAL.GRATE || layer === MATERIAL.SIGN
    ? IRON
    : layer === MATERIAL.TILE || layer === MATERIAL.CERAMIC || layer === MATERIAL.EYE || layer === MATERIAL.WALLPAPER
    ? STONE
    : layer === MATERIAL.TIMBER || layer === MATERIAL.BARK
    ? WOOD
    : layer === MATERIAL.MOSS || layer === MATERIAL.DIRT || layer === MATERIAL.LEAF
    ? SOIL
    : layer === MATERIAL.WATER
    ? WET
    : layer === MATERIAL.LAMP || layer === MATERIAL.GLOW || layer === MATERIAL.SCREEN
    ? GLASS
    : SOFT

// how large on each kind, in metres from its middle. 0: it leaves none
export const HOLE = [.04, .06, .055, .024, .06]
export const BLOW = [.075, .075, .085, 0, .07]

// the bar scrapes metal and dents the rest
export const barMark = kind => kind === IRON ? 5 : 10
const byBar = kind => kind === 5 || kind === 10
// a blow is wider than it is high
export const flatOf = kind => byBar(kind) ? .55 : 1

// across and up for a mark on a face that looks along `normal`
export function lie(normal, kind, luck) {
  let across = Math.abs(normal[1]) > .9
    ? unit(cross(normal, [luck.random() + .1, 0, luck.swing()]))
    : unit(cross([0, 1, 0], normal))
  let up = cross(normal, across)
  if (byBar(kind) || kind === STONE || kind === IRON) {
    const angle = byBar(kind) ? .5 + luck.swing() * .4 : luck.random() * 6.3
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    ;[across, up] = [across.map((x, i) => x * cosine + up[i] * sine), up.map((x, i) => x * cosine - across[i] * sine)]
  }
  return [across, up]
}

export class Quads { // a handful of loose squares in one mesh
  constructor(renderer, mat, max, order) {
    this.max = max
    const count = max * 4
    const uint16Array = new Uint16Array(max * 6)
    const list = size => new Attribute(new Float32Array(count * size), size)
    const geometry = this.geometry = new Geometry({ position: list(3), normal: list(3), uv: list(2), aux: list(4),
      tone: list(3) }, uint16Array)
    for (let i = 0; i < max; i++) uint16Array.set([0, 1, 2, 0, 2, 3].map(corner => i * 4 + corner), i * 6)
    for (let i = 0; i < count; i++) {
      geometry.attributes.uv.array.set([[-1, -1], [1, -1], [1, 1], [-1, 1]][i & 3], i * 2)
    }
    this.mesh = new Mesh(geometry, mat)
    this.mesh.shadowless = true
    this.mesh.renderOrder = order
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    renderer.scene.add(this.mesh)
  }

  put(i, corners, uvs, v, normal, extra, tint) {
    const attributes = this.geometry.attributes
    for (let index = 0; index < 4; index++) {
      const scale = index === 1 || index === 2 ? 1 : -1
      const share = index > 1 ? 1 : -1
      const j = i * 4 + index
      for (let index = 0; index < 3; index++) {
        attributes.position.array[j * 3 + index] = corners[index] + uvs[index] * scale + v[index] * share
        attributes.normal.array[j * 3 + index] = normal[index]
        attributes.tone.array[j * 3 + index] = tint[index]
      }
      attributes.aux.array.set(extra, j * 4)
    }
  }

  done(count) {
    this.mesh.visible = count > 0
    this.geometry.setDrawRange(0, count * 6)
    if (count) {
      for (const name of ['position', 'normal', 'aux', 'tone']) {
        const attribute = this.geometry.attributes[name]
        attribute.touch(0, count * 4 * attribute.size)
      }
    }
  }
}
