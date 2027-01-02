// Tiny geometry kit. Everything in the ship is merged into one vertex format so a whole room is one draw call.
// Vertex: position f32x3 | normal snorm8x4 | uv f32x2 (metres) | color unorm8x4 (tint, ao) | mat uint8x4 (layer, rust,
// growth, extra) | face snorm16x4 (where on its flat face, as uv runs, and half the size of that; 0: on none)
import * as V from '../lib/vectors.js'

export const BLANK = 99 // ex for PAPER with nothing printed on it

export const MATERIAL = {
  PANEL: 0,
  STEEL: 1,
  RUST: 2,
  TREAD: 3,
  GRATE: 4,
  RUBBER: 5,
  MOSS: 6,
  FLESH: 7,
  BARK: 8,
  FABRIC: 9,
  TILE: 10,
  DIRT: 11,
  LEAF: 12,
  SCREEN: 13,
  LAMP: 14,
  CERAMIC: 15,
  FUR: 16,
  GLOW: 17,
  EYE: 18,
  PAPER: 19,
  SIGN: 20,
  WATER: 21,
  // baked like the first twelve. Timber: grain along the longest side. Wallpaper: ex 0 leaves, 1 stripes, 2 squares, 3
  // plain; +4 a dark motif
  TIMBER: 22,
  WALLPAPER: 23,
  CARPET: 24
}

// Which of the material lab's finishes (looks/finishes.js) each of them gets, where those are in use. What is not here stays
// with the old shader: leaves, screens, lamps, water and the like. Its place in the list is its number, 0 is the old one
const { PANEL, STEEL, RUST, TREAD, GRATE, RUBBER, MOSS, FLESH, BARK, FABRIC, TILE, DIRT, CERAMIC, TIMBER, WALLPAPER,
  CARPET } = MATERIAL
export const FINISHED = { panel: [PANEL], steel: [STEEL, RUST], tread: [TREAD], grate: [GRATE], rubber: [RUBBER],
  earth: [DIRT, MOSS], flesh: [FLESH], bark: [BARK], cloth: [FABRIC], tiles: [TILE], shell: [CERAMIC], timber: [TIMBER],
  wallpaper: [WALLPAPER], carpet: [CARPET] }
// by material
export const FINISHES = Array.from({ length: 25 },
  (_, id) => Object.values(FINISHED).findIndex(ids => ids.includes(id)) + 1)
export const PLAIN_CERAMIC = 5 // the last of its variants that is only a surface: after it come mirrors, domes and holes
const finishOf = (id, variant) => id === CERAMIC && variant > PLAIN_CERAMIC ? 0 : FINISHES[id] ?? 0

// not a material either: what glows on a plant. It bursts wet, and its share of the plant's light goes with it
export const BULB = 115
// nor this: one lit field of the section plan on the wall, which goes out by itself or with all the others
export const PLAN = 116
export const HOOP = 114 // not a material: a ring of light, hit only on the ring itself

// four bytes written at once
const toByte = v => Math.trunc(v) & 255
const pack = kind => (toByte(kind[0]) | toByte(kind[1]) << 8 | toByte(kind[2]) << 16 | toByte(kind[3]) << 24) >>> 0

// Which triangles need the big shader: busy screens, mirrors, planetarium domes and aquariums (see FULL in
// render/lib.js). Runs of the index,
// joined over small gaps, 64 at the most: the big shader can draw anything, so a run may hold ordinary triangles too.
const RARE = new Set([MATERIAL.SCREEN, MATERIAL.LAMP, MATERIAL.FUR, MATERIAL.GLOW, MATERIAL.EYE, MATERIAL.PAPER,
  MATERIAL.SIGN, MATERIAL.WATER])
const isRare = (id, variant) => RARE.has(id) || id === MATERIAL.CERAMIC && variant > 5
// a space behind a wall: drawn by a shader of its own (HOLE in render/lib.js), so never in one run with the others
const isHole = (id, variant) => id === MATERIAL.CERAMIC && variant > 7

export function rareOf(geo) {
  const { mat, idx } = geo
  const round = []
  for (let start = 0; start < idx.length; start += 3) {
    const v = idx[start] * 4
    if (!isRare(mat[v], mat[v + 3])) continue
    const lamp = round.at(-1)
    const hole = isHole(mat[v], mat[v + 3])
    if (lamp && lamp.hole === hole && start - lamp.start - lamp.count < (hole ? 1 : 60)) {
      lamp.count = start + 3 - lamp.start
    } else {
      round.push({ start, count: 3, hole })
    }
  }
  while (round.length > 64) {
    let section = 0
    let turn = 1e9
    for (let i = 1; i < round.length; i++) {
      if (round[i].hole || round[i - 1].hole) continue
      const v = round[i].start - round[i - 1].start - round[i - 1].count
      if (v < turn) {
        turn = v
        section = i
      }
    }
    if (!section) break
    round[section - 1].count = round[section].start + round[section].count - round[section - 1].start
    round.splice(section, 1)
  }
  return round
}

// The runs of the index that each finish has, by its number. Over a small gap they go on: the corners of others are thrown
// away by the shader (render/finished.js), and that is cheaper than one more run
const GAP = 24 * 3

export function finishRuns({ mat, idx }) {
  const kinds = Array.from({ length: Object.keys(FINISHED).length + 1 }, () => [])
  for (let start = 0; start < idx.length; start += 3) {
    const corner = idx[start] * 4
    const runs = kinds[finishOf(mat[corner], mat[corner + 3])]
    const last = runs.at(-1)
    if (last && start - last.start - last.count <= GAP) last.count = start + 3 - last.start
    else runs.push({ start, count: 3 })
  }
  return kinds
}

// A room is one mesh, but built thing by thing, so triangles that follow each other lie close together. A box round
// every BLOCK of them lets World.cull
// leave out what is behind him or cannot be seen through the doorway: x y z x y z for each block
const FAR = 5 // metres: no wide surface has longer edges
// FINE: smaller ones, for whoever feels for a surface (touch in game/crawl.js)
export const BLOCK = 256
export const FINE = 32

export function boxesOf(geo, block = BLOCK) {
  const { pos, idx } = geo
  const blockLength = block * 3
  const boxes = new Float32Array(Math.ceil(idx.length / blockLength) * 6)
  for (let step = 0, index = 0; index < idx.length; step += 6, index += blockLength) {
    let x0 = 1e9
    let y0 = 1e9
    let z0 = 1e9
    let x1 = -1e9
    let y1 = -1e9
    let z1 = -1e9
    for (let i = index, count = Math.min(idx.length, index + blockLength); i < count; i++) {
      const v = idx[i] * 3
      const x = pos[v]
      const y = pos[v + 1]
      const z = pos[v + 2]
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
      if (z < z0) z0 = z
      if (z > z1) z1 = z
    }
    boxes[step] = x0
    boxes[step + 1] = y0
    boxes[step + 2] = z0
    boxes[step + 3] = x1
    boxes[step + 4] = y1
    boxes[step + 5] = z1
  }
  return boxes
}

export function sphereOf(pos) { // bounding sphere [x, y, z, r]
  let x0 = 1e9
  let y0 = 1e9
  let z0 = 1e9
  let x1 = -1e9
  let y1 = -1e9
  let z1 = -1e9
  let corners = 0
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i]
    const y = pos[i + 1]
    const z = pos[i + 2]
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  const across = (x0 + x1) / 2
  const cornerY = (y0 + y1) / 2
  const otherZ = (z0 + z1) / 2
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i] - across
    const y = pos[i + 1] - cornerY
    const z = pos[i + 2] - otherZ
    const v = x * x + y * y + z * z
    if (v > corners) corners = v
  }
  return [across, cornerY, otherZ, Math.sqrt(corners)]
}

// One piece of wood is lighter or darker than the next, not pinker or greener. Draws as often as the tint has numbers
// a tile and its joint. geo.skip = [across, up] moves the picture by whole tiles, so that cracks do not come back every
// eight
export const TILED = .15625

export const plank = (dice, along, dark, bright) => {
  const shade = dice.between(dark, bright)
  const wide = (dice.random() - .5) * .07
  dice.random()
  return along.map((v, i) => v * shade * (1 + (1 - i) * wide))
}

const SOAKS = new Set([FABRIC, TILE, WALLPAPER, CARPET, RUBBER, BARK, DIRT])
export const FACE = 16 // metres: the largest half face that fits in `face`

// Shapes drawn many times over (seats in a cinema, sweets in a jar) are only worked out once: every corner's place and
// normal, by a name that holds all that changes the shape. '' for one of a kind
const SHAPES = new Map()

function remembered(name, make) {
  const known = name && SHAPES.get(name)
  if (known) return known
  const corners = make()
  if (name) {
    if (SHAPES.size > 99) SHAPES.clear()
    SHAPES.set(name, corners)
  }
  return corners
}

export class Geo {
  constructor(rng) {
    // phone detail: no bevels on small parts, fewer sides on thin round ones. 2: for old devices, no bevels at all and
    // fewer sides still. Never touches the random stream, solids or colliders
    this.low = false
    this.vertexCount = 0
    this.indexCount = 0
    this.cap = 4096
    this.icap = 8192
    this.dice = rng
    this.pos = new Float32Array(this.cap * 3)
    this.nor = new Int8Array(this.cap * 4)
    this.uv = new Float32Array(this.cap * 2)
    this.col = new Uint8Array(this.cap * 4)
    this.mat = new Uint8Array(this.cap * 4)
    this.face = new Int16Array(this.cap * 4)
    this.idx = new Uint32Array(this.icap)
    this.col32 = new Uint32Array(this.col.buffer)
    this.mat32 = new Uint32Array(this.mat.buffer)
    this.matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] // columns x,y,z,t
    this.stack = []
    this.set(MATERIAL.STEEL)
    // upright round things and boxes drawn: rounds() finds out from them which colliders are really cylinders
    this.solids = []
    this.colliders = []
    this.solid = true
    this.collide = false
    // the bounds of every single thing drawn, six numbers each, once somebody asks for them. Unlike the corners they
    // are the same on phone and computer
    this.bounds = null
    this.worn = []
    this.disc = []
    this.squares = []
    // condition of the place: scales rust and growth; dirt goes into normal.w (negative: flesh)
    this.rustScale = this.growScale = 1
    this.growBase = .5
    this.dirt = 48
    this.damp = 0
  }

  set(layer, tint = [1, 1, 1], how = {}) {
    // tints are stored /4 so paint can be brighter than its base
    this.color = [...tint.map(v => Math.min(255, v * 63.75)), (how.occlusion ?? 1) * 255]
    this.kind = [layer, Math.min(255, (how.rust ?? .5) * 255 * (this.rustScale ?? 1)),
      Math.min(255, (how.grow ?? this.growBase) * 255 * (this.growScale ?? 1)), how.variant ?? 0]
    // what has no rust has damp there: wood rots of it, and cloth and plaster get stains
    if (SOAKS.has(layer)) this.kind[1] = this.damp * 255
    if (layer === MATERIAL.TIMBER) this.kind[1] = Math.max(this.kind[2], this.damp * 255 - 50)
    this.tint = tint
    this.packedTint = pack(this.color)
    this.packedKind = pack(this.kind)
    this.plain = layer === 19 && how.variant === BLANK
    if (this.plain) {
      this.kind[3] = 0
      this.packedKind = pack(this.kind)
    }
    return this
  }

  place(condition) {
    this.damp = Math.min(1, condition.damp ?? 0)
    this.rustScale = condition.rust
    this.growScale = condition.grow
    this.dirt = Math.round(Math.min(127, condition.grime * 64)) * (condition.flesh ? -1 : 1)
    return this
  }

  push() {
    this.stack.push(this.matrix.slice())
    return this
  }

  pop() {
    this.matrix = this.stack.pop()
    return this
  }

  // draws it there, turned, and comes back by itself
  at(x, y, z, turn, draw = turn) {
    this.push().move(x, y, z)
    if (draw !== turn) this.rotY(turn)
    draw(this)
    return this.pop()
  }

  both(draw) {
    draw(-1)
    draw(1)
    return this
  } // left and right, or front and back

  times(count, draw) {
    for (let i = 0; i < count; i++) draw(i)
    return this
  }

  // from here to back(): other dice, and nothing to bump into. With site: whatever is called with it throws them too
  own(dice, site) {
    ;(this.kept ||= []).push([this.solid, this.dice, site, site?.dice])
    this.solid = false
    this.dice = dice
    if (site) site.dice = dice
    return dice
  }

  back() {
    const [solid, dice, site, ownDice] = this.kept.pop()
    this.solid = solid
    this.dice = dice
    if (site) site.dice = ownDice
    return this
  }

  // the same for one function
  loose(dice, draw, site) {
    this.own(dice, site)
    draw(this, dice)
    return this.back()
  }

  // where this stands, for diceFor: two of a kind in one room then differ
  spot(at = [0, 0, 0]) {
    return this.point(at).map(v => Math.round(v * 20))
  }

  move(x, y, z) {
    const matrix = this.matrix
    for (let i = 0; i < 3; i++) matrix[9 + i] += matrix[i] * x + matrix[3 + i] * y + matrix[6 + i] * z
    return this
  }

  basis(across, cornerY, z) {
    const matrix = this.matrix
    const turned = v => [0, 1, 2].map(i => matrix[i] * v[0] + matrix[3 + i] * v[1] + matrix[6 + i] * v[2])
    this.matrix = [...turned(across), ...turned(cornerY), ...turned(z), matrix[9], matrix[10], matrix[11]]
    return this
  }

  rotY(angle) {
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    return this.basis([cosine, 0, -sine], [0, 1, 0], [sine, 0, cosine])
  }

  rotX(angle) {
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    return this.basis([1, 0, 0], [0, cosine, sine], [0, -sine, cosine])
  }

  rotZ(angle) {
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    return this.basis([cosine, sine, 0], [-sine, cosine, 0], [0, 0, 1])
  }

  point(pos) {
    const matrix = this.matrix
    return [matrix[0] * pos[0] + matrix[3] * pos[1] + matrix[6] * pos[2] + matrix[9],
      matrix[1] * pos[0] + matrix[4] * pos[1] + matrix[7] * pos[2] + matrix[10],
      matrix[2] * pos[0] + matrix[5] * pos[1] + matrix[8] * pos[2] + matrix[11]]
  }

  grow() {
    this.cap *= 2
    const grown = (corner, thick, size) => {
      const grown = new thick(this.cap * size)
      grown.set(corner)
      return grown
    }
    this.pos = grown(this.pos, Float32Array, 3)
    this.nor = grown(this.nor, Int8Array, 4)
    this.uv = grown(this.uv, Float32Array, 2)
    this.col = grown(this.col, Uint8Array, 4)
    this.mat = grown(this.mat, Uint8Array, 4)
    this.face = grown(this.face, Int16Array, 4)
    this.col32 = new Uint32Array(this.col.buffer)
    this.mat32 = new Uint32Array(this.mat.buffer)
  }

  vertex(spot, normal, u, v) {
    if (this.vertexCount >= this.cap) this.grow()
    const i = this.vertexCount++
    const matrix = this.matrix
    const pos = this.pos
    const nor = this.nor
    pos[i * 3] = matrix[0] * spot[0] + matrix[3] * spot[1] + matrix[6] * spot[2] + matrix[9]
    pos[i * 3 + 1] = matrix[1] * spot[0] + matrix[4] * spot[1] + matrix[7] * spot[2] + matrix[10]
    pos[i * 3 + 2] = matrix[2] * spot[0] + matrix[5] * spot[1] + matrix[8] * spot[2] + matrix[11]
    nor[i * 4] = (matrix[0] * normal[0] + matrix[3] * normal[1] + matrix[6] * normal[2]) * 127
    nor[i * 4 + 1] = (matrix[1] * normal[0] + matrix[4] * normal[1] + matrix[7] * normal[2]) * 127
    nor[i * 4 + 2] = (matrix[2] * normal[0] + matrix[5] * normal[1] + matrix[8] * normal[2]) * 127
    nor[i * 4 + 3] = this.dirt
    if (this.plain) u = v = .02 // the empty corner every sheet has
    this.uv[i * 2] = u
    this.uv[i * 2 + 1] = v
    this.col32[i] = this.packedTint
    this.mat32[i] = this.packedKind
    return i
  }

  // where corner i lies on its flat face: so far from the middle, as uv runs, and half the size of that
  faced(i, x, y, halfX, halfY) {
    for (const [j, metres] of [x, y, halfX, halfY].entries()) {
      this.face[i * 4 + j] = Math.max(-1, Math.min(1, metres / FACE)) * 32767
    }
  }

  tri(first, second, third) {
    if (this.indexCount + 3 > this.icap) {
      this.icap *= 2
      const uint32Array = new Uint32Array(this.icap)
      uint32Array.set(this.idx)
      this.idx = uint32Array
    }
    this.idx[this.indexCount++] = first
    this.idx[this.indexCount++] = second
    this.idx[this.indexCount++] = third
  }

  // Splits what was drawn since firstIndex until no wide surface has an edge over FAR: where moss, rust and water are
  // is only read in the corners (FIELD in render/lib.js). Neighbours split alike, so no gaps
  long(firstIndex) {
    const mid = new Map()
    const coord = (i, section) => this.pos[i * 3 + section]
    const len = (corner, turn) =>
      Math.hypot(coord(corner, 0) - coord(turn, 0), coord(corner, 1) - coord(turn, 1),
        coord(corner, 2) - coord(turn, 2))
    const key = (corner, turn) => corner < turn ? corner * 1e7 + turn : turn * 1e7 + corner
    for (let pass = 0; pass < 6; pass++) {
      const idx = this.idx.slice(firstIndex, this.indexCount)
      const cut = new Set()
      for (let index = 0; index < idx.length; index += 3) {
        const [cornerA, cornerB, cornerC] = [idx[index], idx[index + 1], idx[index + 2]]
        const x = len(cornerA, cornerB)
        const y = len(cornerB, cornerC)
        const z = len(cornerC, cornerA)
        const halfSum = (x + y + z) / 2
        const long = Math.max(x, y, z)
        if (long <= FAR ||
          2 * Math.sqrt(Math.max(0, halfSum * (halfSum - x) * (halfSum - y) * (halfSum - z))) / long < .4)
        {
          continue
        }
        if (x === long) {
          cut.add(key(cornerA, cornerB))
        } else if (y === long) {
          cut.add(key(cornerB, cornerC))
        } else {
          cut.add(key(cornerC, cornerA))
        }
      }
      if (!cut.size) return this
      this.indexCount = firstIndex
      for (let index = 0; index < idx.length; index += 3) {
        const todo = [[idx[index], idx[index + 1], idx[index + 2]]]
        while (todo.length) {
          const [thisCornerA, thisCornerB, third] = todo.pop()
          const edge = [[thisCornerA, thisCornerB, third], [thisCornerB, third, thisCornerA], [third, thisCornerA,
            thisCornerB]].find(v => cut.has(key(v[0], v[1])))
          if (!edge) {
            this.tri(thisCornerA, thisCornerB, third)
            continue
          }
          const [cornerA, cornerB, cornerC] = edge
          const code = key(cornerA, cornerB)
          let wound = mid.get(code)
          if (wound === undefined) mid.set(code, wound = this.half(cornerA, cornerB))
          todo.push([wound, cornerB, cornerC], [cornerA, wound, cornerC])
        }
      }
    }
    return this
  }

  half(first, second) {
    if (this.vertexCount >= this.cap) this.grow()
    const i = this.vertexCount++
    for (const [list, rows] of [[this.pos, 3], [this.uv, 2], [this.nor, 4], [this.col, 4], [this.mat, 4], [this.face,
      4]])
    {
      for (let j = 0; j < rows; j++) list[i * rows + j] = (list[first * rows + j] + list[second * rows + j]) / 2
    }
    return i
  }

  quad(corner1, corner2, corner3, corner4, normal, uvs) { // counter-clockwise
    normal = normal || V.unit(V.cross(V.sub(corner2, corner1), V.sub(corner4, corner1)))
    const edgeU = V.len(V.sub(corner2, corner1))
    const window = V.len(V.sub(corner4, corner1))
    uvs = uvs || [0, 0, edgeU, 0, edgeU, window, 0, window]
    const i = this.vertex(corner1, normal, uvs[0], uvs[1])
    this.vertex(corner2, normal, uvs[2], uvs[3])
    this.vertex(corner3, normal, uvs[4], uvs[5])
    this.vertex(corner4, normal, uvs[6], uvs[7])
    const sideways = Math.abs(uvs[2] - uvs[0]) < Math.abs(uvs[3] - uvs[1]) // v runs along its first edge
    for (const [j, sx, sy] of [[0, -1, -1], [1, 1, -1], [2, 1, 1], [3, -1, 1]]) {
      const [x, y] = [edgeU / 2, window / 2]
      this.faced(i + j, ...sideways ? [sy * y, sx * x, y, x] : [sx * x, sy * y, x, y])
    }
    const firstIndex = this.indexCount
    this.tri(i, i + 1, i + 2)
    this.tri(i, i + 2, i + 3)
    return Math.max(edgeU, window) > FAR && Math.min(edgeU, window) > .4 && this.kind[0] !== MATERIAL.WATER &&
        this.kind[0] !== MATERIAL.SIGN &&
        this.kind[0] !== MATERIAL.PAPER
      ? this.long(firstIndex)
      : this
  }

  // Paint and bare steel wear in one piece: a face (from corner `source` up to `to`, `stride` corners apart) that lies
  // on another of the same material, or right above or below it, goes on with its chips.
  // Side by side with a groove between is another plate, or the same damage would come back every two metres along a
  // wall
  carry(source, to, stride) {
    const pos = this.pos
    const uvs = this.uv
    const nor = this.nor
    const layer = this.kind[0]
    const axis = [0, 1, 2].find(i => Math.abs(nor[source * 4 + i]) > 122)
    if (axis === undefined) return
    const u = axis === 0 ? 2 : 0
    const wide = axis === 1 ? 2 : 1
    const opposite = source + 2 * stride
    const u0 = Math.min(pos[source * 3 + u], pos[opposite * 3 + u])
    const u1 = Math.max(pos[source * 3 + u], pos[opposite * 3 + u])
    const edge0 = Math.min(pos[source * 3 + wide], pos[opposite * 3 + wide])
    const width = Math.max(pos[source * 3 + wide], pos[opposite * 3 + wide])
    if (u1 - u0 < .04 || width - edge0 < .03) return
    const upper = nor[source * 4 + axis] > 0
    const at = pos[source * 3 + axis]
    const worn = this.worn
    for (let i = worn.length - 1; i >= 0; i--) {
      const track = worn[i]
      if (track.layer !== layer || track.axis !== axis || track.size !== upper || Math.abs(track.at - at) > .025)
        continue
      const x = Math.min(u1, track.u1) - Math.max(u0, track.u0)
      const y = Math.min(width, track.w1) - Math.max(edge0, track.w0)
      if (x < .04 || y < (axis === 1 ? .04 : -.03)) continue
      for (let from = source; from < to; from++) {
        const at = pos[from * 3 + u] - track.u0
        const v = pos[from * 3 + wide] - track.w0
        for (let index = 0; index < 2; index++)
          uvs[from * 2 + index] = track.kind[index] + track.kind[2 + index] * at + track.kind[4 + index] * v
      }
      break
    }
    const other = source + stride
    const depth = source + 3 * stride
    const edgeOf = (i, v) => pos[i * 3 + v] - pos[source * 3 + v]
    const uvEdge = (i, along) => uvs[i * 2 + along] - uvs[source * 2 + along]
    const det = edgeOf(other, u) * edgeOf(depth, wide) - edgeOf(other, wide) * edgeOf(depth, u)
    if (Math.abs(det) < 1e-6) return
    const kind = [0, 0, 0, 0, 0, 0]
    for (let along = 0; along < 2; along++) {
      kind[2 + along] = (uvEdge(other, along) * edgeOf(depth, wide) - uvEdge(depth, along) * edgeOf(other, wide)) / det
      kind[4 + along] = (uvEdge(depth, along) * edgeOf(other, u) - uvEdge(other, along) * edgeOf(depth, u)) / det
      kind[along] = uvs[source * 2 + along] + kind[2 + along] * (u0 - pos[source * 3 + u]) +
        kind[4 + along] * (edge0 - pos[source * 3 + wide])
    }
    worn.push({ layer, axis, size: upper, at, u0, u1, w0: edge0, w1: width, kind })
    if (worn.length > 80) worn.splice(0, 40)
  }

  aabb(x, y, z, sx, sy, sz) { // transformed bounds of a centred box. Asked for every piece: no lists on the way
    const matrix = this.matrix
    const atX = matrix[0] * x + matrix[3] * y + matrix[6] * z + matrix[9]
    const atY = matrix[1] * x + matrix[4] * y + matrix[7] * z + matrix[10]
    const atZ = matrix[2] * x + matrix[5] * y + matrix[8] * z + matrix[11]
    const halfX = (Math.abs(matrix[0]) * sx + Math.abs(matrix[3]) * sy + Math.abs(matrix[6]) * sz) / 2
    const halfY = (Math.abs(matrix[1]) * sx + Math.abs(matrix[4]) * sy + Math.abs(matrix[7]) * sz) / 2
    const halfZ = (Math.abs(matrix[2]) * sx + Math.abs(matrix[5]) * sy + Math.abs(matrix[8]) * sz) / 2
    return [atX - halfX, atY - halfY, atZ - halfZ, atX + halfX, atY + halfY, atZ + halfZ]
  }

  mark(x, y, z, sx, sy, sz) {
    const box = this.aabb(x, y, z, sx, sy, sz)
    if (this.bounds) this.bounds.push(...box)
    if (this.solid && Math.min(sx, sy, sz) > .035 && sx * sy * sz > .012) {
      this.solids.push(...box, ...this.tint, this.kind[0])
    }
    if (this.collide) this.colliders.push(...box)
  }

  hit(x, y, z, sx, sy, sz) {
    this.colliders.push(...this.aabb(x, y, z, sx, sy, sz))
  }

  ring(x, y0, y1, z, radius) {
    if (radius < .13 || Math.abs(this.matrix[4]) < .97) return
    const corner = this.point([x, y0, z])
    const turn = this.point([x, y1, z])
    this.disc.push(corner[0], corner[2], radius, Math.min(corner[1], turn[1]), Math.max(corner[1], turn[1]))
  }

  rounds() { // per collider: 0 for a box, else the radius of the cylinder that stands in its place
    const colliders = this.colliders
    const disc = this.disc
    const squares = this.squares
    const out = new Float32Array(colliders.length / 6)
    for (let i = 0; i < colliders.length; i += 6) {
      const height = (colliders[i + 3] - colliders[i]) / 2
      const halfDeep = (colliders[i + 5] - colliders[i + 2]) / 2
      if (height < .1 || height > 4 || Math.abs(height - halfDeep) > .04 * height) continue
      const x = colliders[i] + height
      const z = colliders[i + 2] + halfDeep
      const innerCollider = colliders[i + 1]
      const collider = colliders[i + 4]
      let round = 0
      let box = 0
      for (let j = 0; j < disc.length; j += 5) {
        if (disc[j + 2] > height * .78 && disc[j + 2] < height * 1.4 && Math.abs(disc[j] - x) < height * .12 &&
          Math.abs(disc[j + 1] - z) < height * .12 && disc[j + 3] < collider - .02 && disc[j + 4] > innerCollider + .02)
        {
          round = Math.max(round, disc[j + 2])
        }
      }
      if (round) {
        for (let j = 0; j < squares.length && !box; j += 5) {
          box = squares[j + 2] > height * .8 && Math.abs(squares[j] - x) < height * .3 &&
            Math.abs(squares[j + 1] - z) < height * .3 &&
            squares[j + 3] < collider - .02 && squares[j + 4] > Math.max(innerCollider, .12)
        }
      }
      if (round && !box) out[i / 6] = round
    }
    return out
  }

  // Bevelled box. The bevel is a real rounded-normal chamfer: it is what makes hard surface look real up close.
  box(x, y, z, sx, sy, sz, bevel = .012) {
    this.mark(x, y, z, sx, sy, sz)
    if (sx > .25 && sz > .25) {
      const center = this.point([x, y, z])
      this.squares.push(center[0], center[2], Math.min(sx, sz) / 2, center[1] - sy / 2, center[1] + sy / 2)
    }
    const heading = [sx / 2, sy / 2, sz / 2]
    bevel = Math.min(bevel, heading[0] * .5, heading[1] * .5, heading[2] * .5)
    const firstIndex = this.indexCount
    const how = this.dice ? this.dice.random() * 7 : 0
    const flat = !bevel || this.low > 1 ||
      this.low && (bevel < .009 || sx + sy + sz - Math.max(sx, sy, sz) - Math.min(sx, sy, sz) < .13)
    for (let index = 0; index < 3; index++) {
      for (const side of [1, -1]) {
        const u = (index + 1) % 3
        const wide = (index + 2) % 3
        const id = []
        const cells = [x, y, z]
        // UV orientation: keep v vertical on side faces
        const flip = u === 1
        for (let ring = 0; ring < (flat ? 1 : 2); ring++) {
          for (const [signU, amount] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
            const at = [0, 0, 0]
            const normal = [0, 0, 0]
            at[index] = side * (heading[index] - (ring ? bevel * .5 : 0))
            at[u] = signU * (heading[u] - (flat ? 0 : ring ? bevel * .5 : bevel))
            at[wide] = amount * (heading[wide] - (flat ? 0 : ring ? bevel * .5 : bevel))
            normal[index] = side
            if (ring) {
              normal[u] = signU * .9
              normal[wide] = amount * .9
            } else {
              normal[u] = signU * .0
              normal[wide] = amount * .0
            }
            const distance = Math.hypot(...normal)
            normal[0] /= distance
            normal[1] /= distance
            normal[2] /= distance
            let across = u // which way u runs on this face, and v
            let along = wide
            let shiftU = at[u] + how
            let shiftV = at[wide] + how * 1.7
            if (this.kind[0] === 10) {
              shiftU = at[u] + cells[u]
              shiftV = at[wide] + cells[wide]
            } /* tiles follow one grid, wherever a panel begins */
            if (flip) {
              ;[shiftU, shiftV] = [shiftV, shiftU]
              ;[across, along] = [along, across]
            }
            if (this.kind[0] === 10 && this.skip) {
              shiftU += this.skip[0] * TILED
              shiftV += this.skip[1] * TILED
            }
            // timber: grain runs the long way
            if (this.kind[0] === 22 && heading[u] !== heading[wide] && (heading[u] > heading[wide]) !== flip) {
              ;[shiftU, shiftV] = [shiftV, shiftU]
              ;[across, along] = [along, across]
            }
            // paper: the whole print, upright and readable from every side; thin edges stay blank
            if (this.kind[0] === 19) {
              const share = i => .5 + at[i] / heading[i] * .495
              if (Math.min(heading[u], heading[wide]) < .3 * Math.max(heading[u], heading[wide]) &&
                Math.max(...heading) !== Math.min(heading[u], heading[wide]))
              {
                shiftU = shiftV = .02
              } else if (index === 1) {
                shiftU = side > 0 ? share(0) : 1 - share(0)
                shiftV = share(2)
              } else {
                shiftU = (index === 2) === (side > 0) ? share(index === 2 ? 0 : 2) : 1 - share(index === 2 ? 0 : 2)
                shiftV = 1 - share(1)
              }
            }
            const corner = this.vertex([cells[0] + at[0], cells[1] + at[1], cells[2] + at[2]], normal, shiftU, shiftV)
            this.faced(corner, at[across], at[along], heading[across], heading[along])
            id.push(corner)
          }
        }
        if (this.kind[0] < 2) this.carry(id[0], this.vertexCount, 1)
        const face = (first, second, third, fourth) => {
          if (side > 0) {
            this.tri(first, second, third)
            this.tri(first, third, fourth)
          } else {
            this.tri(first, third, second)
            this.tri(first, fourth, third)
          }
        }
        face(id[0], id[1], id[2], id[3])
        if (!flat) {
          for (let index = 0; index < 4; index++)
            face(id[4 + index], id[4 + (index + 1) % 4], id[(index + 1) % 4], id[index])
        }
      }
    }
    const big = [sx, sy, sz].sort((a, b) => b - a)
    return big[0] > FAR && big[1] > .4 ? this.long(firstIndex) : this
  }

  slab(x0, y0, z0, x1, y1, z1, bevel) {
    return this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, bevel)
  }

  // A pressed plate seen from +z: the face at z, and round it a soft edge, `edge` wide, that sinks to `sunk` and gets
  // darker (steep). Plates side by side share that edge, so a joint is a shallow groove with nothing
  // behind it to see: no slit that breaks up into dashes on a coarse picture. back: how far back its sides go; cut:
  // rounded corners. One throw of the dice, like a slab
  press(x0, y0, x1, y1, z, edge, sunk, { back, cut = 0, steep = .5 } = {}) {
    if (back !== undefined) {
      this.mark((x0 + x1) / 2, (y0 + y1) / 2, (z + back) / 2, x1 - x0, y1 - y0, z - back)
    }
    const how = this.dice ? this.dice.random() * 7 : 0
    // paint has few large chips: turned and mirrored in eight ways, plate for plate, nobody sees the same one again
    const turned = this.kind[0] === MATERIAL.PANEL ? Math.floor(how * 997) & 7 : 0
    const firstIndex = this.indexCount
    const rows = cut ? this.low > 1 ? 2 : this.low ? 3 : 5 : 1
    const place = []
    edge = Math.min(edge, (x1 - x0) / 4, (y1 - y0) / 4)
    for (const [cornerX, cornerY, sx, sy, amount] of [[x0, y0, -1, -1, Math.PI], [x1, y0, 1, -1, Math.PI * 1.5], [x1,
      y1, 1, 1, 0], [x0, y1, -1, 1, Math.PI / 2]])
    {
      for (let j = 0; j < rows; j++) {
        const angle = amount + (cut ? j / (rows - 1) * Math.PI / 2 : 0)
        const dx = cut ? Math.cos(angle) : sx
        const dy = cut ? Math.sin(angle) : sy
        place.push([cornerX - sx * cut, cornerY - sy * cut, dx, dy])
      }
    }
    const count = place.length
    const ring = (rise, back, along, rows) =>
      place.map(([across, cornerY, dx, dy]) => {
        const x = across + dx * (cut - rise)
        const y = cornerY + dy * (cut - rise)
        const [alongU, alongV] = turned & 4 ? [y, x] : [x, y]
        const corner = this.vertex([x, y, back], V.unit([dx * along, dy * along, rows]),
          (turned & 1 ? -alongU : alongU) + how, (turned & 2 ? -alongV : alongV) + how * 1.7)
        const [halfX, halfY] = [(x1 - x0) / 2, (y1 - y0) / 2]
        const [fromX, fromY] = [x - x0 - halfX, y - y0 - halfY]
        this.faced(corner, ...turned & 4 ? [fromY, fromX, halfY, halfX] : [fromX, fromY, halfX, halfY])
        return corner
      })
    const inn = ring(edge, z, 0, 1)
    const out = ring(0, sunk, .7, 1)
    if (this.kind[0] < 2) this.carry(inn[0], this.vertexCount, rows)
    for (const i of out) {
      for (let index = 0; index < 3; index++) this.col[i * 4 + index] *= steep
    }
    for (let i = 1; i < count - 1; i++) this.tri(inn[0], inn[i], inn[i + 1])
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count
      this.tri(out[i], out[j], inn[j])
      this.tri(out[i], inn[j], inn[i])
    }
    if (back !== undefined) {
      for (let i = 0; i < count; i++) {
        const [corner, turn] = [place[i], place[(i + 1) % count]]
        const normal = V.unit([turn[1] - corner[1], corner[0] - turn[0], 0])
        const quad = [[corner, back], [turn, back], [turn, sunk], [corner, sunk]].map(([at, z]) =>
          this.vertex([at[0] + at[2] * cut, at[1] + at[3] * cut, z], normal, at[0] + at[1] + how, z + how)
        )
        this.tri(quad[0], quad[1], quad[2])
        this.tri(quad[0], quad[2], quad[3])
      }
    }
    return x1 - x0 > FAR || y1 - y0 > FAR ? this.long(firstIndex) : this
  }

  // A smooth cloth: shape(u, v) gives the point, u and v from 0 to 1. Seen from the side where u runs right and v runs
  // up. known: its name, if it is drawn many times over (see remembered)
  sheet(stepsU, stepsV, shape, uvScale = 1, known = '') {
    if (this.low) {
      const fewer = this.low > 1 && stepsU * stepsV > 40 ? .45 : .6
      stepsU = Math.max(3, Math.ceil(stepsU * fewer), stepsU > 17 && stepsV < 7 ? 14 : 0)
      stepsV = Math.max(2, Math.ceil(stepsV * fewer))
    }
    const STEP = .004
    const corners = remembered(known && [known, stepsU, stepsV].join(' '), () => {
      const list = []
      for (let j = 0; j <= stepsV; j++) {
        for (let i = 0; i <= stepsU; i++) {
          const u = i / stepsU
          const v = j / stepsV
          const alongU = V.sub(shape(Math.min(1, u + STEP), v), shape(Math.max(0, u - STEP), v))
          const alongV = V.sub(shape(u, Math.min(1, v + STEP)), shape(u, Math.max(0, v - STEP)))
          const normal = V.cross(alongU, alongV)
          list.push([shape(u, v), V.len(normal) > 1e-12 ? V.unit(normal) : [0, 0, 1]])
        }
      }
      return list
    })
    const id = corners.map(([pos, normal], i) =>
      this.vertex(pos, normal, i % (stepsU + 1) / stepsU * uvScale, Math.floor(i / (stepsU + 1)) / stepsV * uvScale)
    )
    for (let j = 0; j < stepsV; j++) {
      for (let i = 0; i < stepsU; i++) {
        const corner = j * (stepsU + 1) + i
        this.tri(id[corner], id[corner + 1], id[corner + stepsU + 2])
        this.tri(id[corner], id[corner + stepsU + 2], id[corner + stepsU + 1])
      }
    }
    return this
  }

  // hanging cloth: its size in metres times about 3
  weave(from, scaleU, scaleV = scaleU) {
    for (let source = from; source < this.vertexCount; source++) {
      this.uv[source * 2] *= scaleU
      this.uv[source * 2 + 1] *= scaleV
    }
    return this
  }

  // a colour for every corner of a sheet, from its own u and v
  paint(from, tintAt) {
    for (let source = from; source < this.vertexCount; source++) {
      const uv = tintAt(this.uv[source * 2], this.uv[source * 2 + 1])
      for (let index = 0; index < 3; index++)
        this.col[source * 4 + index] = Math.max(0, Math.min(255, uv[index] * 63.75))
    }
    return this
  }

  // the pattern straight down from above: for round and lying sheets, whose own runs in rings
  laid(from, scale = 1) {
    for (let source = from; source < this.vertexCount; source++) {
      this.uv[source * 2] = this.pos[source * 3] * scale
      this.uv[source * 2 + 1] = this.pos[source * 3 + 2] * scale
    }
    return this
  }

  frame(dir) {
    dir = V.unit(dir)
    const corner = Math.abs(dir[1]) < .9 ? [0, 1, 0] : [1, 0, 0]
    const x = V.unit(V.cross(corner, dir))
    return [x, V.cross(dir, x), dir]
  }

  few(seg, radius) {
    return this.low > 1
      ? Math.min(seg, radius < .013
        ? 3
        : radius < .03
        ? 4
        : radius < .05
        ? 6
        : radius < .08
        ? 8
        : radius < .2
        ? 10
        : radius < .5
        ? 14
        : 20)
      : this.low
      ? Math.min(seg, radius < .006
        ? 3
        : radius < .013
        ? 4
        : radius < .03
        ? 5
        : radius < .05
        ? 8
        : radius < .08
        ? 11
        : radius < .2
        ? 14
        : 99)
      : seg
  }

  cyl(start, end, radius0, radius1 = radius0, seg = 14, caps = true) {
    seg = this.few(seg, Math.max(radius0, radius1))
    if (this.low && radius0 < .012 && radius1 < .012) caps = false
    const [across, cornerY, z] = this.frame(V.sub(end, start))
    const long = V.len(V.sub(end, start))
    const how = this.dice ? this.dice.random() * 5 : 0
    const base = this.vertexCount
    const slope = (radius0 - radius1) / long
    const circ = Math.max(1, Math.round(2 * Math.PI * Math.max(radius0, radius1) / .5)) * .5
    for (let i = 0; i <= seg; i++) {
      const corner = i / seg * Math.PI * 2
      const cosine = Math.cos(corner)
      const sine = Math.sin(corner)
      const outward = V.add(V.mul(across, cosine), V.mul(cornerY, sine))
      const normal = V.unit(V.add(outward, V.mul(z, slope)))
      this.vertex(V.add(start, V.mul(outward, radius0)), normal, i / seg * circ + how, how)
      this.vertex(V.add(end, V.mul(outward, radius1)), normal, i / seg * circ + how, how + long)
    }
    for (let i = 0; i < seg; i++) {
      const corner = base + i * 2
      this.tri(corner, corner + 2, corner + 3)
      this.tri(corner, corner + 3, corner + 1)
    }
    if (caps) {
      for (const [pos, radius, normal, index] of [[start, radius0, V.mul(z, -1), 1], [end, radius1, z, 0]]) {
        if (radius > .001) {
          const card = this.kind[0] === 19
          const hub = this.vertex(pos, normal, card ? .5 : how, card ? .5 : how)
          for (let i = 0; i <= seg; i++) {
            const corner = i / seg * Math.PI * 2
            const x = Math.cos(corner) * radius
            const y = Math.sin(corner) * radius
            this.vertex(V.add(pos, V.add(V.mul(across, x), V.mul(cornerY, y))), normal,
              ...(card ? [.5 + x / radius * .49, .5 - y / radius * .49] : [how + x, how + y]))
          }
          for (let i = 0; i < seg; i++) {
            index ? this.tri(hub, hub + 2 + i, hub + 1 + i) : this.tri(hub, hub + 1 + i, hub + 2 + i)
          }
        }
      }
    }
    const center = V.mul(V.add(start, end), .5)
    const radius = Math.max(radius0, radius1) * 1.8
    const edge = [0, 1, 2].map(i => Math.abs(z[i]) * long + (1 - Math.abs(z[i])) * radius)
    this.mark(...center, ...edge)
    if (Math.abs(z[1]) > .97) {
      this.ring(center[0], Math.min(start[1], end[1]), Math.max(start[1], end[1]), center[2],
        Math.max(radius0, radius1))
    }
    return this
  }

  // Tube along a polyline (parallel-transported frame). radius may be a function of t.
  tube(points, radius, seg = 7, caps = false) {
    const pointCount = points.length
    const radiusAt = typeof radius === 'function' ? radius : () => radius
    const base = this.vertexCount
    const how = this.dice ? this.dice.random() * 5 : 0
    let across = this.frame(V.sub(points[1], points[0]))[0]
    let len = 0
    let walked = 0
    let last = null
    seg = this.few(seg, radiusAt(0))
    const thin = this.low && pointCount > 3 && Math.max(radiusAt(0), radiusAt(.5)) < .05
    const circ = Math.max(.25, Math.round(2 * Math.PI * radiusAt(0) / .25) * .25)
    for (let i = 0; i < pointCount; i++) {
      const z = V.unit(V.sub(points[Math.min(pointCount - 1, i + 1)], points[Math.max(0, i - 1)]))
      across = V.unit(V.sub(across, V.mul(z, V.dot(across, z))))
      const cornerY = V.cross(z, across)
      const radius = radiusAt(i / (pointCount - 1))
      if (i) len += V.len(V.sub(points[i], points[i - 1]))
      // phones: no ring where it runs straight on
      if (thin && i && i < pointCount - 1 &&
        V.dot(last, V.unit(V.sub(points[i + 1], points[i]))) > .985)
      {
        continue
      }
      walked++
      if (i < pointCount - 1) last = V.unit(V.sub(points[i + 1], points[i]))
      for (let index = 0; index <= seg; index++) {
        const corner = index / seg * 6.28318
        const outward = V.add(V.mul(across, Math.cos(corner)), V.mul(cornerY, Math.sin(corner)))
        this.vertex(V.add(points[i], V.mul(outward, radius)), outward, index / seg * circ + how, len + how)
      }
    }
    for (let i = 0; i < walked - 1; i++) {
      for (let index = 0; index < seg; index++) {
        const corner = base + i * (seg + 1) + index
        const third = corner + seg + 1
        this.tri(corner, corner + 1, third + 1)
        this.tri(corner, third + 1, third)
      }
    }
    if (radiusAt(0) > .09 && this.solid) {
      for (let i = 0; i < pointCount - 1; i += 2) {
        const j = Math.min(pointCount - 1, i + 2)
        const scale = V.mul(V.add(points[i], points[j]), .5)
        const dir = V.sub(points[j], points[i])
        this.mark(...scale, Math.abs(dir[0]) + radiusAt(0), Math.abs(dir[1]) + radiusAt(0),
          Math.abs(dir[2]) + radiusAt(0))
      }
    }
    return this
  }

  // a trunk: ridges that run up it, turn slowly and spread into the roots
  stem(points, reach, { seg = 34, lobes = 5, amp = .13, twist = 1.4, flare = 2.6 } = {}) {
    if (this.low) seg = Math.round(seg * .66)
    const pointCount = points.length
    const how = this.dice.random() * 5
    const phase = how * 7
    const place = []
    const count = Math.max(1, Math.round(2 * Math.PI * reach(.4) / .5)) * .5
    let across = this.frame(V.sub(points[1], points[0]))[0]
    let len = 0
    for (let i = 0; i < pointCount; i++) {
      const along = i / (pointCount - 1)
      const z = V.unit(V.sub(points[Math.min(pointCount - 1, i + 1)], points[Math.max(0, i - 1)]))
      across = V.unit(V.sub(across, V.mul(z, V.dot(across, z))))
      const cornerY = V.cross(z, across)
      const round = reach(along)
      const swell = amp * (1 + flare * Math.exp(-along * 8))
      const row = []
      for (let index = 0; index <= seg; index++) {
        const corner = index / seg * 6.28318
        const wide = corner + twist * along
        const radius = round *
          (1 +
            swell *
              (.62 * Math.cos(lobes * wide + phase) + .3 * Math.cos((lobes + 3) * wide - phase * 2 + along * 3) +
                .2 * Math.cos((2 * lobes + 1) * wide + phase * 3 - along * 5)))
        row.push(
          V.add(points[i], V.add(V.mul(across, Math.cos(corner) * radius), V.mul(cornerY, Math.sin(corner) * radius)))
        )
      }
      place.push(row)
    }
    const base = this.vertexCount
    for (let i = 0; i < pointCount; i++) {
      if (i) len += V.len(V.sub(points[i], points[i - 1]))
      for (let index = 0; index <= seg; index++) {
        const around = V.sub(place[i][index === seg ? 1 : index + 1], place[i][index ? index - 1 : seg - 1])
        const dir = V.sub(place[Math.min(pointCount - 1, i + 1)][index], place[Math.max(0, i - 1)][index])
        this.vertex(place[i][index], V.unit(V.cross(around, dir)), index / seg * count + how, len * .5 + how)
      }
    }
    for (let i = 0; i < pointCount - 1; i++) {
      for (let index = 0; index < seg; index++) {
        const corner = base + i * (seg + 1) + index
        const third = corner + seg + 1
        this.tri(corner, corner + 1, third + 1)
        this.tri(corner, third + 1, third)
      }
    }
    if (this.solid) {
      for (let i = 0; i < pointCount - 1; i += 2) {
        const j = Math.min(pointCount - 1, i + 2)
        const scale = V.mul(V.add(points[i], points[j]), .5)
        const dir = V.sub(points[j], points[i])
        const innerRound = reach(0)
        this.mark(...scale, Math.abs(dir[0]) + innerRound, Math.abs(dir[1]) + innerRound, Math.abs(dir[2]) + innerRound)
      }
    }
    return this
  }

  // thin roots winding down round a trunk; own numbers, so nothing else moves
  cords(points, round, count, wide = .05) {
    const pointCount = points.length
    for (let index = 0; index < count; index++) {
      const height = (index * 2.399 + points[0][0] * 1.7) % 6.283
      const turn = (index % 2 ? -1 : 1) * (.9 + (index * .37) % 1)
      const end = .55 + (index * .23) % .4
      const strands = []
      for (let i = 0; i <= 14; i++) {
        const along = i / 14 * end
        const section = Math.min(pointCount - 2, Math.floor(along * (pointCount - 1)))
        const share = along * (pointCount - 1) - section
        const outward = V.add(V.mul(points[section], 1 - share), V.mul(points[section + 1], share))
        const corner = height + turn * along * 3 + Math.sin(i * 1.3 + index) * .16
        const radius = round(along) * (1.03 + .5 * Math.exp(-along * 16))
        strands.push([outward[0] + Math.cos(corner) * radius, outward[1], outward[2] + Math.sin(corner) * radius])
      }
      this.tube(strands, along => wide * (1.25 - along) * (.7 + (index * .41) % .6), 7)
    }
    return this
  }

  lathe(x, y, z, profile, seg = 16) { // profile [[r,y],...] bottom to top
    seg = this.few(seg, Math.max(...profile.map(at => at[0])))
    const base = this.vertexCount
    let len = 0
    for (let i = 0; i < profile.length; i++) {
      const corner = profile[Math.max(0, i - 1)]
      const turn = profile[Math.min(profile.length - 1, i + 1)]
      const distance = Math.hypot(turn[0] - corner[0], turn[1] - corner[1]) || 1
      const innerNormalY = (turn[1] - corner[1]) / distance
      const normalY = -(turn[0] - corner[0]) / distance
      if (i) len += Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1])
      for (let index = 0; index <= seg; index++) {
        const wide = index / seg * 6.28318
        const cosine = Math.cos(wide)
        const sine = Math.sin(wide)
        this.vertex([x + cosine * profile[i][0], y + profile[i][1], z + sine * profile[i][0]], [cosine * innerNormalY,
          normalY, sine * innerNormalY], index / seg * 2, len)
      }
    }
    // a round top is sawn from planks: its grain runs straight across
    const flat = i =>
      this.kind[0] === 22 && Math.max(profile[i][0], profile[i + 1][0]) > .1 &&
      Math.abs(profile[i + 1][1] - profile[i][1]) < .35 * Math.abs(profile[i + 1][0] - profile[i][0])
    const rows = []
    for (let i = 0; i < profile.length - 1; i++) {
      rows.push(base + i * (seg + 1))
      if (flat(i)) {
        const firstVertex = base + i * (seg + 1)
        rows[i] = this.vertexCount
        for (let index = 0; index < 2 * (seg + 1); index++) {
          const wide = index % (seg + 1) / seg * 6.28318
          const [round, cornerY] = profile[i + (index > seg ? 1 : 0)]
          const nor = this.nor
          const j = (firstVertex + index) * 4
          this.vertex([x + Math.cos(wide) * round, y + cornerY, z + Math.sin(wide) * round], [0, 1, 0],
            x + Math.cos(wide) * round, z + Math.sin(wide) * round)
          for (let index = 0; index < 4; index++) nor[(this.vertexCount - 1) * 4 + index] = nor[j + index]
        }
      }
    }
    for (let i = 0; i < profile.length - 1; i++) {
      for (let index = 0; index < seg; index++) {
        const corner = rows[i] + index
        const turn = corner + seg + 1
        if (profile[i][0]) this.tri(corner, turn + 1, corner + 1)
        if (profile[i + 1][0]) this.tri(corner, turn, turn + 1)
      }
    }
    const round = Math.max(...profile.map(at => at[0]))
    const y0 = Math.min(...profile.map(at => at[1]))
    const y1 = Math.max(...profile.map(at => at[1]))
    this.mark(x, y + (y0 + y1) / 2, z, round * 1.7, y1 - y0, round * 1.7)
    this.ring(x, y + y0, y + y1, z, round)
    return this
  }

  // Noisy ellipsoid; cut: keep only the upper part (mounds on a surface)
  blob(x, y, z, radiusX, radiusY, radiusZ, seg = 10, amp = .2, half = false) {
    if (this.low) {
      seg = Math.min(seg, this.low > 1
        ? radiusX < .05 ? 4 : radiusX < .16 ? 5 : radiusX < .4 ? 8 : 12
        : radiusX < .05
        ? 5
        : radiusX < .16
        ? 7
        : 99)
    }
    const rows = half ? Math.ceil(seg / 2) : seg
    const base = this.vertexCount
    const seed = this.dice.random() * 99
    const bump = (corner, at) =>
      1 +
      amp *
        (Math.sin(corner * 2 + seed) * Math.sin(at * 3 + seed * 2) +
          .6 * Math.sin(corner * 5 + seed * 3) * Math.sin(at * 6 + seed) * Math.sin(at))
    const pos = (i, column) => {
      const turn = i / rows * Math.PI * (half ? .56 : 1)
      const angle = column / seg * 6.28318
      const radius = bump(angle, turn)
      return [Math.sin(turn) * Math.cos(angle) * radiusX * radius, Math.cos(turn) * radiusY * radius,
        Math.sin(turn) * Math.sin(angle) * radiusZ * radius]
    }
    const corners = remembered(amp ? '' : ['blob', radiusX, radiusY, radiusZ, seg, half].join(' '), () => {
      const list = []
      for (let i = 0; i <= rows; i++) {
        for (let column = 0; column <= seg; column++) {
          const at = pos(i, column)
          const around = V.sub(pos(i, column + .1), pos(i, column - .1))
          const alongV = V.sub(pos(i + .1, column), pos(i - .1, column))
          const normal = V.cross(around, alongV)
          list.push([at, i === 0 ? [0, 1, 0] : V.unit(V.dot(normal, at) < 0 ? V.mul(normal, -1) : normal)])
        }
      }
      return list
    })
    const flat = half && radiusX > .6
    corners.forEach(([at, normal], index) => {
      const column = index % (seg + 1)
      const row = Math.floor(index / (seg + 1))
      this.vertex([x + at[0], y + at[1], z + at[2]], normal, flat ? at[0] : column / seg * 6.28 * radiusX * .7,
        flat ? at[2] : row / rows * 3 * radiusY)
    })
    // none without an area at the tips
    for (let i = 0; i < rows; i++) {
      for (let index = 0; index < seg; index++) {
        const corner = base + i * (seg + 1) + index
        const third = corner + seg + 1
        if (i) this.tri(corner, corner + 1, third + 1)
        if (half || i < rows - 1) this.tri(corner, third + 1, third)
      }
    }
    if (Math.abs(radiusX - radiusZ) < radiusX * .12) this.ring(x, y - radiusY, y + radiusY, z, radiusX)
    if (radiusX > .25) this.mark(x, y, z, radiusX * 1.3, radiusY * 1.2, radiusZ * 1.3)
    return this
  }

  // Curved two-sided leaf strip; ex carries the sway amount (0 at the root).
  leaf(spot, dir, length, width, droop, seg = 4, sway = 1) {
    dir = V.unit(dir)
    let side = V.unit(V.cross(dir, [0, 1, 0.01]))
    let pos = spot
    let heading = dir
    const base = this.vertexCount
    const edgeX = this.kind[3]
    const twist = this.dice.between(-.4, .4)
    const thin = this.low && (length < .16 || width < .07)
    if (this.low && length < .5) seg = Math.min(seg, 3)
    side = V.unit(V.add(side, [0, twist, 0]))
    // a small leaf on a phone: a diamond of four points, bent at the middle
    if (thin && length < .2 || this.far && this.low || this.flat) {
      const normal0 = V.unit(V.cross(side, heading))
      const normal = normal0[1] < 0 ? V.mul(normal0, -1) : normal0
      const wide = width * .5
      const mid = V.add(pos, V.mul(heading, length * .45))
      const end = V.add(mid, V.mul(V.unit(V.add(heading, [0, -droop * .55, 0])), length * .55))
      const addVertex = (variant, normal, u, v) => {
        this.kind[3] = Math.min(255, sway * v * 60)
        this.packedKind = pack(this.kind)
        this.vertex(variant, normal, u, v)
      }
      addVertex(pos, normal, .5, 0)
      addVertex(V.add(mid, V.mul(side, -wide)), V.unit(V.add(normal, V.mul(side, -.5))), 0, .45)
      addVertex(V.add(mid, V.mul(side, wide)), V.unit(V.add(normal, V.mul(side, .5))), 1, .45)
      addVertex(end, normal, .5, 1)
      this.tri(base, base + 1, base + 3)
      this.tri(base, base + 3, base + 2)
      this.tri(base, base + 3, base + 1)
      this.tri(base, base + 2, base + 3)
      this.kind[3] = edgeX
      this.packedKind = pack(this.kind)
      return this
    }
    for (let i = 0; i <= seg; i++) {
      const along = i / seg
      const wide = width * Math.sin(Math.PI * Math.min(1, along * .88 + .1)) * .5
      const facing = V.unit(V.cross(side, heading))
      const normal = facing[1] < 0 ? V.mul(facing, -1) : facing
      this.kind[3] = Math.min(255, sway * along * 60)
      this.packedKind = pack(this.kind)
      this.vertex(V.add(pos, V.mul(side, -wide)), V.unit(V.add(normal, V.mul(side, -.5))), 0, along)
      if (!thin) this.vertex(V.add(pos, V.mul(normal, -wide * .35)), normal, .5, along)
      this.vertex(V.add(pos, V.mul(side, wide)), V.unit(V.add(normal, V.mul(side, .5))), 1, along)
      pos = V.add(pos, V.mul(heading, length / seg))
      heading = V.unit(V.add(heading, [0, -droop / seg, 0]))
    }
    if (thin) {
      for (let i = 0; i < seg; i++) {
        const corner = base + i * 2
        this.tri(corner, corner + 1, corner + 3)
        this.tri(corner, corner + 3, corner + 2)
        this.tri(corner, corner + 3, corner + 1)
        this.tri(corner, corner + 2, corner + 3)
      }
    } else {
      for (let i = 0; i < seg; i++) {
        for (let index = 0; index < 2; index++) {
          const corner = base + i * 3 + index
          this.tri(corner, corner + 1, corner + 4)
          this.tri(corner, corner + 4, corner + 3)
          this.tri(corner, corner + 4, corner + 1)
          this.tri(corner, corner + 3, corner + 4)
        }
      }
    }
    this.kind[3] = edgeX
    this.packedKind = pack(this.kind)
    return this
  }

  // From here on, remember where every lamp, screen and small round thing of china or glass lies, so that it can be
  // broken (game/parts.js). tough: not this one
  fragile() {
    this.frag = []
    this.made = []
    for (const [index, section] of ['box', 'quad', 'cyl', 'lathe', 'blob', 'tube'].entries()) {
      const method = Geo.prototype[section]
      this[section] = function(...args) {
        const lamp = this.kind[0]
        if (this.deep || this.tough ||
          !(lamp === MATERIAL.LAMP && index !== 1 || lamp === MATERIAL.SCREEN ||
            (lamp === MATERIAL.CERAMIC || lamp === MATERIAL.GLOW) && index > 1 && index < 5))
        {
          return method.apply(this, args)
        }
        this.deep = true
        const firstVertex = this.vertexCount
        const indexCount = this.indexCount
        method.apply(this, args)
        this.deep = false
        if (this.vertexCount > firstVertex)
          this.frag.push(lamp, indexCount, this.indexCount, firstVertex, this.vertexCount)
        return this
      }
    }
    return this
  }

  // everything drawn in it is really made of this (made.js)
  as(kind, draw) {
    const indexCount = this.indexCount
    const radius = draw()
    if (this.indexCount > indexCount) this.made?.push(indexCount, this.indexCount, kind)
    return radius
  }

  // what was drawn since then is one lit thing: a sign (MATERIAL.SIGN) or a ring of light (HOOP), which goes out when
  // it is hit
  lit(kind, firstIndex, firstVertex) {
    if (this.frag && !this.tough && this.vertexCount > firstVertex) {
      this.frag.push(kind, firstIndex, this.indexCount, firstVertex, this.vertexCount)
    }
    return this
  }

  // the last `count` squares are a screen (its first corner is found in shards)
  pane(count) {
    this.frag?.push(MATERIAL.SCREEN, this.indexCount - 6 * count, this.indexCount, 0, this.vertexCount)
    return this
  }

  shards() { // [layer, first and last index, first and last corner, its box] of each that is small enough
    const frag = this.frag || []
    const out = []
    for (let index = 0; index < frag.length; index += 5) {
      if (!frag[index + 3]) {
        let lowest = 1e9
        for (let i = frag[index + 1]; i < frag[index + 2]; i++) lowest = Math.min(lowest, this.idx[i])
        frag[index + 3] = lowest
      }
      const lower = [1e9, 1e9, 1e9]
      const upper = [-1e9, -1e9, -1e9]
      for (let v = frag[index + 3]; v < frag[index + 4]; v++) {
        for (let index = 0; index < 3; index++) {
          const value = this.pos[v * 3 + index]
          if (value < lower[index]) lower[index] = value
          if (value > upper[index]) upper[index] = value
        }
      }
      const size = Math.max(upper[0] - lower[0], upper[1] - lower[1], upper[2] - lower[2])
      if (size > .008 &&
        size <
          (frag[index] === MATERIAL.CERAMIC
            ? .36
            : frag[index] === MATERIAL.GLOW
            ? .5
            : frag[index] === MATERIAL.LAMP
            ? 16
            : frag[index] === MATERIAL.SIGN
            ? 6
            : frag[index] === HOOP
            ? 3
            : 1.3))
      {
        out.push(frag[index], frag[index + 1], frag[index + 2], frag[index + 3], frag[index + 4], ...lower, ...upper)
      }
    }
    return Float64Array.from(out)
  }

  // take a stretch of what was drawn out as a mesh of its own, origin at `spot`; it leaves nothing behind
  cut(firstIndex, firstVertex, lastIndex, lastVertex, spot) {
    const pos = this.pos.slice(firstVertex * 3, lastVertex * 3)
    const idx = Uint32Array.from(this.idx.subarray(firstIndex, lastIndex), i => i - firstVertex)
    for (let i = 0; i < pos.length; i++) pos[i] -= spot[i % 3]
    this.idx.fill(0, firstIndex, lastIndex)
    return { pos, nor: this.nor.slice(firstVertex * 4, lastVertex * 4),
      uv: this.uv.slice(firstVertex * 2, lastVertex * 2), col: this.col.slice(firstVertex * 4, lastVertex * 4),
      mat: this.mat.slice(firstVertex * 4, lastVertex * 4), face: this.face.slice(firstVertex * 4, lastVertex * 4),
      idx }
  }

  finish() {
    const firstVertex = this.vertexCount
    return {
      pos: this.pos.slice(0, firstVertex * 3),
      nor: this.nor.slice(0, firstVertex * 4),
      uv: this.uv.slice(0, firstVertex * 2),
      col: this.col.slice(0, firstVertex * 4),
      mat: this.mat.slice(0, firstVertex * 4),
      face: this.face.slice(0, firstVertex * 4),
      idx: firstVertex < 65536
        ? Uint16Array.from(this.idx.subarray(0, this.indexCount))
        : this.idx.slice(0, this.indexCount)
    }
  }
}

export function curve(pts, count) { // Catmull-Rom resample
  const out = []
  const last = pts.length - 1
  for (let i = 0; i <= count; i++) {
    const cur = i / count * last
    const piece = Math.min(last - 1, Math.floor(cur))
    const share = cur - piece
    const pointAt = j => pts[Math.max(0, Math.min(last, j))]
    const before = pointAt(piece - 1)
    const here = pointAt(piece)
    const after = pointAt(piece + 1)
    const afterNext = pointAt(piece + 2)
    out.push(
      [0, 1, 2].map(j =>
        .5 *
        (2 * here[j] + (after[j] - before[j]) * share +
          (2 * before[j] - 5 * here[j] + 4 * after[j] - afterNext[j]) * share * share +
          (3 * here[j] - before[j] - 3 * after[j] + afterNext[j]) * share * share * share)
      )
    )
  }
  return out
}

// average albedo per layer, for the voxel light field
export const LAYER_RGB = [[.42, .43, .40], [.16, .16, .17], [.28, .13, .06], [.2, .2, .2], [.1, .1, .1], [.04, .04,
  .04], [.07, .12, .03], [.22, .09, .07], [.14, .1, .07], [.25, .23, .2], [.5, .52, .5], [.1, .075, .05], [.08, .16,
  .04], [.02, .1, .04], [.7, .7, .7], [.5, .5, .5], [.1, .08, .07], [.1, .3, .25], [0, 0, 0], [.5, .46, .36], [.2, .2,
  .18], [.02, .03, .02], [.18, .125, .08], [.42, .42, .42], [.22, .21, .2]]
