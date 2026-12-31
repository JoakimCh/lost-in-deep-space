// The new ship's pipes, cable trays and air ducts: drawn from the plan and from nothing else, so one can follow a pipe
// to the plant it comes from.
// Every system has its own lane and height, the same on every deck, so lines cross without touching and meet from room
// to room. Thickness follows how many
// rooms hang on it. The idea and the lanes are from the voxel engine (js/lines.js); the sheet metal, the rust and the
// marking bands are ours.
import { MATERIAL } from './geo.js'
import { CELL } from './core.js'
import { pipe, valve, cable } from './props.js'
import { linesAt, roomIn } from './sections.js'
import { diceFor } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, CERAMIC } = MATERIAL
const ZINC = [1.35, 1.38, 1.4]
const SHELL = [.93, .93, .9]
const WORN = { rust: .5, grow: .36 }
// lane: metres from the edge of the cell. y: the middle of the pipe under a ceiling of LOW metres with beams 14 cm
// deep; under a higher one everything hangs that much higher (heightIn)
const LOW = 2.95
const LANE = { water: .96, drain: 1.1, coolant: 1.26, fire: 1.38, power: 1.52, network: 1.665 }
const HEIGHTS = { water: 2.75, drain: 2.75, fire: 2.7, coolant: 2.655, power: 2.585, network: 2.585 }
const AIR0 = { edge: 2.96, top: 2.565, height: .15 }
// the coloured ring that says what is in it, and the pipe itself
const BAND = { water: [.12, .5, .95], drain: [.25, .75, .45], coolant: [1.1, .25, .6], fire: [1, .98, .9],
  power: [1.3, .85, .1], network: [.75, .5, 1.6] }
const COAT = { water: [.72, .74, .76], drain: [.66, .68, .66], coolant: [.95, .93, .86], fire: [.72, .07, .05] }
const NONE = new Set(['ladder', 'lift', 'stairs', 'duct', 'tram', 'drift', 'quiet', 'upside', 'planetarium', 'pool',
  'station'])
const radius = (size, sys) =>
  sys === 'fire' ? size >= 40 ? .024 : .018 : size >= 40 ? .05 : size >= 14 ? .04 : size >= 4 ? .03 : .022
const width = size => size >= 40 ? .46 : size >= 14 ? .38 : size >= 4 ? .3 : .22

export const planned = room => !NONE.has(room.type) && room.height === 1

// In which lanes something runs along the corridor: [[metres across, half its width]], for the signs that hang there
export function lanes(room) {
  const out = []
  if (!planned(room)) return out
  const alongX = room.along !== 'z'
  const seen = {}
  for (let i = 0; i < (alongX ? room.width : room.depth); i++) {
    const lines = linesAt(room.cx + (alongX ? i : 0), room.cz + (alongX ? 0 : i), room.cy)
    for (const key in lines) {
      if (lines[key].side[alongX ? 0 : 2] || lines[key].side[alongX ? 1 : 3]) {
        seen[key] = Math.max(seen[key] || 0, ...lines[key].side)
      }
    }
  }
  for (const sys in seen) {
    sys === 'air'
      ? out.push([AIR0.edge - width(seen[sys]) / 2, width(seen[sys]) / 2])
      : out.push([LANE[sys], sys === 'power' ? .1 : sys === 'network' ? .04 : radius(seen[sys], sys)])
  }
  return out
}

// Where the plan brings air into a room: [[wall (0 to 3: x0, x1, z0, z1), metres along it]]. No planned duct, no
// outlet: there are no others on the ship
export function airInto(room) {
  const out = []
  for (let i = 0; i < room.width; i++) {
    for (let j = 0; j < room.depth; j++) {
      const air = linesAt(room.cx + i, room.cz + j, room.cy)?.air
      if (air) {
        ;[!i, i === room.width - 1, !j, j === room.depth - 1].forEach((margin, index) => {
          if (margin && air.side[index]) {
            out.push([index, (index > 1 ? i : j) * CELL + AIR0.edge - width(Math.max(...air.side)) / 2])
          }
        })
      }
    }
  }
  return out
}

// A white grille high on a wall, v metres along it, with a ribbon tied to it more often than not
export function outlet({ site, geo, thick: wallThick, size, sides, dice }, side, v, y) {
  // beside a door and its sign, not on them
  const wall = ['x0', 'x1', 'z0', 'z1'][side]
  const long = size[1 - (side >> 1)]
  const flip = !(wall === 'z0' || wall === 'x1')
  for (const hole of sides[wall]) {
    const u = flip ? long - hole.along : hole.along
    const far = hole.width / 2 + .75
    if (Math.abs(v - u) < far) {
      const list = [u + far, u - far].filter(place => place > .6 && place < long - .6).sort((one, other) =>
        Math.abs(one - v) - Math.abs(other - v)
      )
      if (list.length) v = list[0]
    }
  }
  const along = side & 1 ? -1 : 1
  const across = along > 0 ? wallThick : size[side >> 1] - wallThick
  const at = (end, y, margin) =>
    side > 1 ? [v + margin, y, across + along * end] : [across + along * end, y, v + margin]
  const box = (along0, y0, in0, along1, y1, in1, bevel) => {
    const pos = at(along0, y0, in0)
    const corner = at(along1, y1, in1)
    geo.slab(Math.min(pos[0], corner[0]), y0, Math.min(pos[2], corner[2]), Math.max(pos[0], corner[0]), y1,
      Math.max(pos[2], corner[2]), bevel)
  }
  geo.set(CERAMIC, SHELL, { ...WORN, variant: 4 })
  box(-.02, y - .12, -.3, .05, y + .12, .3, .015)
  geo.set(RUBBER, [.15, .15, .16], WORN)
  for (let height = 0; height < 4; height++) {
    box(.048, y - .085 + height * .046, -.25, .0515, y - .062 + height * .046, .25, 0)
  }
  if (dice.random() < .75) {
    const pos = geo.point(at(.06, y - .1, 0))
    const second = geo.point(at(1.06, y - .1, 0))
    site.airs.push({ kind: 'ribbon', pos, normal: second.map((v, i) => v - pos[i]), tint: dice.whole(0, 3), on: 1 })
  }
}

// foot: metres from the edge of the cell to a pipe that goes down at the wall
export function plumb(
  { site, geo, room, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, corr, cond, sides, foot }
) {
  if (!planned(room)) return
  const lift = roomHeight - LOW
  const axisY = Object.fromEntries(Object.entries(HEIGHTS).map(([side, y]) => [side, y + lift]))
  const AIR = { ...AIR0, top: AIR0.top + lift }
  const dice = diceFor('duct', room.seed)
  geo.own(dice, site)
  const rusty = { kept: 0, worn: .5, green: .5, foul: .95 }[cond] ?? .5
  const old = { green: [1.04, 1.07, 1.09], foul: [.93, .95, .97] }[cond] || ZINC
  const size = [roomWidth, roomDepth]
  // is there a passage and no wall here
  const open = (wall, key) => {
    const along = ['x0', 'x1', 'z0', 'z1'][wall]
    const v = along === 'z0' || along === 'x1' ? key : (wall < 2 ? roomDepth : roomWidth) - key
    return sides[along].some(hole => hole.kind === 'open' && Math.abs(hole.along - v) < hole.width / 2)
  }
  // a side corridor has a lower ceiling: what goes in there steps down first
  const lower = side => (u => {
    const [dx, dz] = [[-1, 0], [1, 0], [0, -1], [0, 1]][side]
    const under = roomIn(room.cx + (side === 1 ? room.width : side ? u : 0) + (side ? 0 : dx), room.cy,
      room.cz + (side === 3 ? room.depth : side === 2 ? 0 : u) + (side === 2 ? dz : 0))
    return room.main && under?.type === 'corridor' && !under.main ? roomHeight - 3.15 : 0
  })
  const grille = (side, v) =>
    outlet({ site, geo, thick: wallThick, size, sides, dice }, side, v, AIR.top - AIR.height / 2)
  for (const sys of ['air', 'water', 'drain', 'coolant', 'fire', 'power', 'network']) {
    // every stretch in this room: from node to node, or from a node out through the wall
    const cells = []
    const runs = [new Map(), new Map()]
    const air = sys === 'air'
    const lane = LANE[sys]
    for (let j = 0; j < room.depth; j++) {
      for (let i = 0; i < room.width; i++) {
        const line = linesAt(room.cx + i, room.cz + j, room.cy)?.[sys]
        if (line) cells.push({ room: line, i, j, most: Math.max(...line.side) })
      }
    }
    if (!cells.length) continue
    // Air that serves this room alone ends in a grille where it comes through the wall. A duct crosses a room only on
    // its way to others, or to reach the middle of a big one
    const edge = [({ i }) => !i, ({ i }) => i === room.width - 1, ({ j }) => !j, ({ j }) => j === room.depth - 1]
    const ins = air && !corr
      ? cells.flatMap(cell =>
        [0, 1, 2, 3].filter(side => cell.room.side[side] && edge[side](cell)).map(side => [cell, side])
      )
      : []
    const alone = ins.length === 1 && room.width * room.depth < 12 && !cells.some(({ room }) => room.up || room.down)
    if (ins.length) {
      const ends = ins.filter(([{ room }]) => alone || room.side.filter(Boolean).length === 1 && !room.up && !room.down)
      for (const [{ room, i, j, most }, side] of ends) {
        if (!open(side, (side > 1 ? i : j) * CELL + AIR.edge - width(most) / 2)) {
          grille(side, (side > 1 ? i : j) * CELL + AIR.edge - width(most) / 2)
        }
      }
      if (alone) continue
      for (const [end] of ends) cells.splice(cells.indexOf(end), 1)
      if (!cells.length) continue
    }
    const add = (axis, across, from, end, size) => {
      const key = across.toFixed(2)
      const list = runs[axis].get(key) || runs[axis].set(key, []).get(key)
      list.push([from, end, size])
    }
    for (const { room, i, j, most } of cells) {
      for (let index = 0; index < 4; index++) {
        const next = room.side[index]
        if (!next) continue
        const axis = index >> 1
        const middle = air ? AIR.edge - width(most) / 2 : lane
        const u = (axis ? j : i) * CELL + middle
        const v = (axis ? i : j) * CELL + middle
        const end = (axis ? j : i) * CELL + (index & 1 ? CELL : 0)
        add(axis, air ? (axis ? i : j) * CELL : v, Math.min(u, end), Math.max(u, end), next)
      }
    }
    // stretches that meet and are equally thick become one
    for (const end of [0, 1]) {
      for (const [key, list] of runs[end]) {
        list.sort((a, b) => a[0] - b[0])
        const joined = []
        for (const along of list) {
          const pos = joined.at(-1)
          if (pos && along[0] - pos[1] < .02 &&
            (air ? width(pos[2]) === width(along[2]) : radius(pos[2], sys) === radius(along[2], sys)))
          {
            pos[1] = Math.max(pos[1], along[1])
          } else {
            joined.push([...along])
          }
        }
        for (const [from, to, hanging] of joined) {
          const surfaceAt = (u, y, v) => end ? [v, y, u] : [u, y, v]
          const box = (u0, y0, v0, u1, y1, v1, second = .004) => {
            const pos = surfaceAt(u0, y0, v0)
            const end = surfaceAt(u1, y1, v1)
            geo.slab(...pos, ...end, second)
          }
          const ends = [[from, end * 2], [to, end * 2 + 1]].filter(([u]) => u < .01 || u > size[end] - .01)
          const walls = key => ends.filter(([, side]) => !open(side, key))
          const steps = key =>
            ends.filter(([, side]) => open(side, key)).map((
              [u, wall]
            ) => [u, wall & 1 ? u - wallThick - .12 : u + wallThick + .12, lower(wall)(Math.floor(key / CELL))]).filter(
              point => point[2] > .01
            )
          if (air) {
            const across = width(hanging)
            const v1 = +key + AIR.edge
            const v0 = v1 - across
            const top = AIR.top
            const y0 = top - AIR.height
            const count = Math.max(1, Math.round((to - from) / 2))
            const length = (to - from) / count
            const gone = count > 2 && (cond === 'foul' || cond === 'worn') && dice.chance(.35)
              ? dice.whole(1, count - 2)
              : -1
            for (let i = 0; i < count; i++) {
              const x = from + i * length
              if (i !== gone) {
                ;(cond === 'kept' || cond === 'worn'
                  ? geo.set(CERAMIC, [.78, .81, .82], { rust: rusty, grow: rusty * .6, variant: 4 })
                  : geo.set(STEEL, old, { rust: rusty, grow: rusty })),
                  box(x + .004, y0, v0, x + length - .004, top, v1, .006)
              } else {
                geo.set(RUBBER, [.12, .12, .12], WORN)
                box(x - .004, y0 + .012, v0 + .012, x + .004, top - .012, v1 - .012, 0)
                box(x + length - .004, y0 + .012, v0 + .012, x + length + .004, top - .012, v1 - .012, 0)
              }
              if (i || from > .01) {
                geo.set(STEEL, old.map(v => v * .82), { rust: Math.min(1, rusty * 1.4), grow: rusty })
                box(x - .016, y0 - .016, v0 - .016, x + .016, top + .016, v1 + .016, .003)
                geo.set(STEEL, [.6, .6, .6], { rust: .7, grow: .1 })
                for (const v of [v0 + .02, v1 - .02]) {
                  geo.cyl(surfaceAt(x, top + .01, v), surfaceAt(x, roomHeight, v), .005, .005, 5, false)
                }
              }
              if ((corr ? i % 3 === 1 : i === count >> 1) && i !== gone && length > 1.2) {
                const u = x + length / 2
                const z = v0
                geo.set(CERAMIC, SHELL, { ...WORN, variant: 4 })
                box(u - .22, y0 + .02, z - .02, u + .22, top - .02, z + .002)
                geo.set(RUBBER, [.15, .15, .16], WORN)
                for (let height = 0; height < 3; height++) {
                  box(u - .19, y0 + .035 + height * .034, z - .0225, u + .19, y0 + .055 + height * .034, z - .019, 0)
                }
                if (dice.random() < .5) {
                  const from = surfaceAt(u, y0 + .03, z - .03)
                  const pos = surfaceAt(u, y0 + .03, z - 1.03)
                  site.airs.push({ kind: 'ribbon', pos: geo.point(from), normal: geo.point(pos).map((v, i) =>
                    v - geo.point(from)[i]
                  ), tint: dice.whole(0, 3), on: 1 })
                }
              }
            }
            for (const [u, amount, height] of steps((v0 + v1) / 2)) {
              geo.set(STEEL, old, { rust: rusty, grow: rusty })
              box(amount - .12, y0 - height - .006, v0 - .006, amount + .12, top + .006, v1 + .006)
              box(Math.min(u, amount), y0 - height, v0, Math.max(u, amount), top - height, v1)
            }
            for (const [u, index] of walls((v0 + v1) / 2)) {
              const along = index & 1 ? u - wallThick : u + wallThick
              const distance = index & 1 ? -.03 : .03
              geo.set(STEEL, [.6, .62, .62], WORN)
              box(Math.min(along, along + distance), y0 - .05, v0 - .05, Math.max(along, along + distance), top + .05,
                v1 + .05)
            }
          } else if (sys === 'power') {
            const across = +key
            const power = axisY.power
            const half = .1
            geo.set(STEEL, [.75, .74, .7], { rust: rusty * .8, grow: .1 })
            box(from, power, across - half, to, power + .03, across - half + .012, 0)
            box(from, power, across + half - .012, to, power + .03, across + half, 0)
            for (let u = from + .2; u < to; u += .4) {
              box(u - .012, power, across - half, u + .012, power + .006, across + half, 0)
            }
            geo.set(STEEL, [.6, .6, .6], { rust: .7, grow: .1 })
            for (let u = from + .5; u < to; u += 2) {
              for (const index of [across - half, across + half])
                geo.cyl(surfaceAt(u, power + .02, index), surfaceAt(u, roomHeight, index), .005, .005, 5, false)
            }
            const many = Math.min(5, 2 + Math.floor(Math.log2(hanging) / 1.5))
            for (let index = 0; index < many; index++) {
              const y = across - half + .035 + index * .032
              cable(site, surfaceAt(from, power + .018, y), surfaceAt(to, power + .018, y), dice.between(-.004, .004),
                .009, [[1, 1, 1], [5, 1, .7], [1, 2, 4], [1, 1, 1], [4, 3.2, .7]][index], geo.low ? 3 : 5)
            }
            for (const [u, amount, height] of steps(across)) {
              geo.set(STEEL, [.75, .74, .7], { rust: rusty * .8, grow: .1 })
              box(amount - .012, power - height, across - half, amount + .012, power + .03, across + half)
              box(Math.min(u, amount), power - height, across - half, Math.max(u, amount), power - height + .03,
                across + half)
            }
            for (const [u, index] of walls(across)) {
              const along = index & 1 ? u - wallThick : u + wallThick
              const distance = index & 1 ? -.025 : .025
              geo.set(STEEL, [.5, .5, .5], WORN)
              box(Math.min(along, along + distance), power - .03, across - half - .03,
                Math.max(along, along + distance), power + .08, across + half + .03)
            }
          } else if (sys === 'network') { // a narrow basket beside the power tray, with violet cables in it
            const across = +key
            const network = axisY.network
            const half = .035
            geo.set(STEEL, [.95, .95, .95], { rust: rusty * .8, grow: .1 })
            for (const place of [-half, half - .004])
              box(from, network, across + place, to, network + .022, across + place + .004, 0)
            for (let u = from + .3; u < to; u += .6) {
              box(u - .004, network - .002, across - half, u + .004, network + .003, across + half, 0)
            }
            geo.set(STEEL, [.6, .6, .6], { rust: .7, grow: .1 })
            for (let u = from + .9; u < to; u += 2) {
              geo.cyl(surfaceAt(u, network + .02, across + half), surfaceAt(u, roomHeight, across + half), .004, .004,
                5, false)
            }
            const many = Math.min(3, 1 + Math.floor(Math.log2(hanging) / 2))
            for (let index = 0; index < many; index++) {
              const y = across - .018 + index * .018
              cable(site, surfaceAt(from, network + .012, y), surfaceAt(to, network + .012, y),
                dice.between(-.003, .003), .0065, [[1.7, 1.2, 4.2], [1.2, 1.2, 1.3], [1.7, 1.2, 4.2]][index], 3)
            }
            for (const [u, amount, height] of steps(across)) {
              geo.set(STEEL, [.95, .95, .95], { rust: rusty * .8, grow: .1 })
              box(amount - .006, network - height, across - half, amount + .006, network + .02, across + half)
              box(Math.min(u, amount), network - height, across - half, Math.max(u, amount), network - height + .02,
                across + half)
            }
            for (const [u, index] of walls(across)) {
              const along = index & 1 ? u - wallThick : u + wallThick
              const distance = index & 1 ? -.02 : .02
              geo.set(STEEL, [.5, .5, .5], WORN)
              box(Math.min(along, along + distance), network - .02, across - half - .02,
                Math.max(along, along + distance), network + .045, across + half + .02)
            }
          } else {
            const across = +key
            const y = axisY[sys]
            const tall = radius(hanging, sys)
            pipe(site, [surfaceAt(from, y, across), surfaceAt(to, y, across)], tall, COAT[sys], PANEL)
            geo.set(PANEL, BAND[sys], { rust: .3, grow: .1 })
            const count = Math.max(1, Math.round((to - from) / 5))
            for (let i = 0; i < count; i++) {
              const u = from + (to - from) * (i + .5) / count
              geo.cyl(surfaceAt(u - .06, y, across), surfaceAt(u + .06, y, across), tall + .002, tall + .002, 12, false)
            }
            geo.set(STEEL, [.6, .6, .6], { rust: .7, grow: .1 })
            for (let u = from + .7; u < to - .2; u += 2.4) {
              geo.cyl(surfaceAt(u, y + tall, across), surfaceAt(u, roomHeight, across), .006, .006, 5, false)
            }
            // sprinklers on the pipe itself
            if (corr && sys === 'fire') {
              for (let u = Math.ceil((from + .4) / 4) * 4; u < to - .4; u += 4)
                head(geo, ...surfaceAt(u, y - tall, across))
            }
            for (const [u, out, height] of steps(across)) {
              pipe(site, [surfaceAt(out, y, across), surfaceAt(out, y - height, across),
                surfaceAt(u, y - height, across)], tall, COAT[sys], PANEL)
            }
            for (const [u, index] of walls(across)) {
              const along = index & 1 ? u - wallThick : u + wallThick
              const distance = index & 1 ? -.03 : .03
              geo.set(STEEL, [.55, .55, .55], WORN).cyl(surfaceAt(along, y, across),
                surfaceAt(along + distance, y, across), tall + .035, tall + .03, 14)
            }
          }
        }
      }
    }
    // where it turns, branches, ends or goes to another deck
    for (const { room: nearRoom, i, j, most } of cells) {
      const ways = nearRoom.side.filter(Boolean).length
      const straight = ways === 2 && (nearRoom.side[0] && nearRoom.side[1] || nearRoom.side[2] && nearRoom.side[3])
      const middle = air ? AIR.edge - width(most) / 2 : lane
      const x = i * CELL + middle
      const z = j * CELL + middle
      if (air) {
        if (straight && !nearRoom.up && !nearRoom.down) continue
        const half = width(most) / 2 + .008
        if (cond === 'kept' || cond === 'worn') {
          geo.set(CERAMIC, [.72, .75, .76], { rust: rusty, grow: rusty * .6, variant: 4 })
        } else {
          geo.set(STEEL, old, { rust: rusty, grow: rusty })
        }
        geo.slab(x - half, AIR.top - AIR.height - .008, z - half, x + half, AIR.top + .006, z + half, .008)
        if (nearRoom.up) {
          geo.set(STEEL, old, { rust: rusty, grow: rusty }).slab(x - .13, AIR.top, z - .13, x + .13, roomHeight + .02,
            z + .13, .006)
        }
        continue
      }
      const y = axisY[sys]
      const height = sys === 'power' ? .1 : radius(most, sys)
      if (sys === 'network') {
        if (straight && !nearRoom.up && !nearRoom.down) continue
        geo.set(PANEL, [.82, .8, .92], { rust: rusty * .5, grow: .1 }).slab(x - .05, y - .008, z - .05, x + .05,
          y + .045, z + .05, .006)
        if (nearRoom.up) {
          geo.set(STEEL, [.7, .7, .7], WORN).cyl([x, y + .04, z], [x, roomHeight + .02, z], .014, .014, 8, false)
        }
        continue
      }
      if (sys === 'power') {
        if (straight && !nearRoom.up && !nearRoom.down) continue
        geo.set(PANEL, [.8, .8, .76], { rust: rusty * .6, grow: .1 }).slab(x - .13, y - .012, z - .13, x + .13,
          y + .075, z + .13, .01)
        if (ways === 1 || nearRoom.up) {
          geo.set(STEEL, [.7, .7, .7], WORN).cyl([x, y + .07, z], [x, roomHeight + .02, z], .022, .022, 10, false)
        }
      } else {
        if (!straight) {
          geo.set(STEEL, [.62, .62, .62], { rust: .75, grow: .1 }).blob(x, y, z, height * 1.5, height * 1.5,
            height * 1.5, 12, 0)
        }
        if (nearRoom.up || ways === 1 && corr && sys !== 'fire') {
          pipe(site, [[x, y, z], [x, roomHeight + .02, z]], height * .9, COAT[sys], PANEL)
          if (sys !== 'drain' && sys !== 'fire') {
            geo.push().move(x, y - height - .015, z).rotX(Math.PI / 2)
            valve(site, 0, 0, .1, .07)
            geo.pop()
          }
        }
      }
      // straight down through the floor, at the wall, where a deck has no shaft
      if (nearRoom.down && corr) {
        const alongX = room.along !== 'z'
        const pos = y => alongX ? [x, y, foot] : [foot, y, z]
        if (sys !== 'power') {
          pipe(site, [[x, y, z], pos(y), pos(0)], height, COAT[sys], PANEL)
          geo.solid = true
          geo.hit(...pos(1.2), .1, 2.4, .1)
          geo.solid = false
        }
      }
    }
  }
  geo.back()
}

// What runs up and down a shaft: [[colour, radius]]
export function risers(room) {
  const lines = linesAt(room.cx, room.cz, room.cy)
  const out = []
  for (const sys of ['water', 'drain', 'coolant', 'fire', 'power', 'network']) {
    if (lines?.[sys] && (lines[sys].up || lines[sys].down)) {
      out.push([COAT[sys] || [.8, .78, .7],
        sys === 'power' ? .035 : sys === 'network' ? .018 : radius(Math.max(lines[sys].up, lines[sys].down), sys),
        BAND[sys]])
    }
  }
  return out
}

// Which systems pass through the cells of a room
export function carries(room) {
  const out = new Set()
  for (let i = 0; i < room.width; i++) {
    for (let j = 0; j < room.depth; j++) {
      for (const key in linesAt(room.cx + i, room.cz + j, room.cy) || {}) out.add(key)
    }
  }
  return out
}

// A sprinkler: a rose on the ceiling or a stub on the pipe, the glass bulb that bursts when it gets hot, and the plate
// that spreads the water. y: where it hangs from
function head(geo, x, y, z, rose = false) {
  if (rose) {
    geo.set(CERAMIC, SHELL, { ...WORN, variant: 4 }).cyl([x, y - .012, z], [x, y, z], .042, .05, 14)
  }
  geo.set(STEEL, [1.6, 1.25, .6], { rust: .25, grow: .05 }).cyl([x, y - .045, z], [x, y, z], .013, .015, 8, false).cyl([
    x,
    y - .088,
    z
  ], [x, y - .084, z], .026, .026, 12)
  geo.set(CERAMIC, [.85, .06, .04], { rust: 0, grow: 0, variant: 2 }).cyl([x, y - .084, z], [x, y - .045, z], .005,
    .005, 6, false)
}

// The way from where a line enters the room to everything in it that asked for one: along the ceiling to that wall,
// along the wall, and down beside the thing.
// taps: { need, wall (0 to 3), at: metres along the wall, lo, hi: how far the thing reaches, deep: false if it only
// wants to be met at the ceiling }. Runs after the room is furnished
// kept: pieces of wall that must stay clear: { wall, lo, hi }
export function branches(
  { site, geo, room, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, sides, lamps, fitted,
    kept = [] },
  taps
) {
  if (!planned(room)) return
  const dice = diceFor('pipes', room.seed)
  const lift = roomHeight - LOW
  geo.own(dice, site)
  const ends = sys => {
    const out = []
    for (let i = 0; i < room.width; i++) {
      for (let j = 0; j < room.depth; j++) {
        const line = linesAt(room.cx + i, room.cz + j, room.cy)?.[sys]
        if (line) {
          out.push([i * CELL + LANE[sys], j * CELL + LANE[sys], line.side.filter(Boolean).length,
            Math.max(...line.side)])
        }
      }
    }
    return out.sort((a, b) => a[2] - b[2])[0]
  }
  const lit = (x, z) =>
    lamps.some(lamp => lamp[1] > roomHeight - .8 && Math.abs(lamp[0] - x) < .75 && Math.abs(lamp[2] - z) < .75)
  const size = [roomWidth, roomDepth]
  const clear = (wall, v) => {
    const side = ['x0', 'x1', 'z0', 'z1'][wall]
    const len = wall < 2 ? roomDepth : roomWidth
    return v > wallThick + .04 && v < len - wallThick - .04 &&
      !sides[side].some(hole =>
        Math.abs((side === 'z0' || side === 'x1' ? hole.along : len - hole.along) - v) < hole.width / 2 + .12
      ) &&
      !taps.some(tap => tap.wall === wall && v > tap.min - .03 && v < tap.max + .03) &&
      !kept.some(across => across.wall === wall && v > across.min - .06 && v < across.max + .06)
  }
  for (const sys of ['water', 'drain', 'coolant']) {
    const from = ends(sys)
    if (!from) continue
    const y = HEIGHTS[sys] + lift - (sys === 'drain' ? .1 : 0)
    const height = sys === 'drain' ? .034 : .02
    const far = sys === 'drain' ? .17 : .075
    const [x0, z0] = from
    const mine = taps.filter(tap =>
      tap.need.includes(sys) ||
      tap.need.includes('any') && (sys === 'coolant' || !room.has.includes('coolant')) && sys !== 'drain'
    )
    const pipeAlong = (...pos) => pipe(site, pos, height, COAT[sys], PANEL)
    const joint = (x, y, z) =>
      geo.set(STEEL, [.62, .62, .62], { rust: .6, grow: .1 }).blob(x, y, z, height * 1.5, height * 1.5, height * 1.5,
        10, 0)
    if (sys === 'drain') pipeAlong([x0, HEIGHTS.drain + lift, z0], [x0, y, z0])
    if (!mine.length) {
      pipeAlong([x0, y, z0], [x0, roomHeight + .02, z0])
      if (sys !== 'drain') {
        geo.push().move(x0, y - height - .015, z0).rotX(Math.PI / 2)
        valve(site, 0, 0, .09, .06)
        geo.pop()
      }
      continue
    }
    for (let wall = 0; wall < 4; wall++) {
      const taps = mine.filter(across => across.wall === wall)
      if (!taps.length) continue
      const axis = wall >> 1
      const deep = wall & 1 ? size[axis] - wallThick - far : wallThick + far
      const place = (v, high) => axis ? [v, high, deep] : [deep, high, v]
      const firstVertex = axis ? z0 : x0
      const v0 = axis ? x0 : z0
      const sgn = Math.sign(deep - firstVertex) || 1
      // round the lamps
      let v1 = v0
      for (let index = 0; index < 24; index++) {
        const v = v0 + (index >> 1) * .15 * (index & 1 ? 1 : -1)
        let hit = v < wallThick + .2 || v > size[1 - axis] - wallThick - .2
        for (let depth = Math.min(firstVertex, deep); !hit && depth < Math.max(firstVertex, deep); depth += .3) {
          hit = lit(...axis ? [v, depth] : [depth, v])
        }
        if (!hit) {
          v1 = v
          break
        }
      }
      const make = (v, depth) => axis ? [v, y, depth] : [depth, y, v]
      if (Math.abs(v1 - v0) > .01) {
        pipeAlong(make(v0, firstVertex), make(v1, firstVertex))
        joint(...make(v1, firstVertex))
      }
      pipeAlong(make(v1, firstVertex), make(v1, deep))
      joint(...place(v1, y))
      const stops = taps.map(across => {
        if (!across.deep) return [across.at, y, across]
        const margin = sys === 'drain' ? .15 : .06
        const stops = [across.max + margin, across.min - margin].filter(v => clear(wall, v))
        return stops.length
          ? [stops.find((v, i) => clear(wall, v + (sys === 'drain' ? 0 : .1) * (v > across.at ? 1 : -1))) ?? stops[0],
            .42, across]
          : [across.at, y, across]
      })
      const from = Math.min(v1, ...stops.map(stop => stop[0]))
      const to = Math.max(v1, ...stops.map(stop => stop[0]))
      if (to - from > .02) pipeAlong(place(from, y), place(to, y))
      geo.set(PANEL, BAND[sys], { rust: .3, grow: .1 })
      geo.cyl(place((from + to) / 2 - .05, y), place((from + to) / 2 + .05, y), height + .002, height + .002, 12, false)
      for (const [v, low, across] of stops) {
        joint(...place(v, y))
        if (low === y) {
          pipeAlong(place(v, y), place(v, roomHeight))
          continue
        }
        const into = v > across.at ? across.max - .1 : across.min + .1
        const distance = wallThick + .03
        const halfDeep = axis
          ? [into, low, wall & 1 ? roomDepth - distance : distance]
          : [wall & 1 ? roomWidth - distance : distance, low, into]
        pipeAlong(place(v, y), place(v, low), axis ? [into, low, deep] : [deep, low, into])
        pipeAlong(axis ? [into, low, deep] : [deep, low, into], halfDeep)
        geo.set(PANEL, BAND[sys], { rust: .3, grow: .1 }).cyl(place(v, 1.5), place(v, 1.6), height + .002,
          height + .002, 12, false)
        geo.set(STEEL, [.6, .6, .6], { rust: .7, grow: .1 })
        for (const height of [.9, 2.05]) {
          const across = wall & 1 ? size[axis] - wallThick : wallThick
          geo.cyl(place(v, height), axis ? [v, height, across] : [across, height, v], .008, .008, 5, false)
        }
        if (sys === 'water') {
          geo.push().move(...place(v, .75))
          geo.rotY([Math.PI / 2, -Math.PI / 2, 0, Math.PI][wall])
          valve(site, 0, 0, .05, .045)
          geo.pop()
        }
      }
    }
  }
  // Power and network share a conduit: from the tray up to the ceiling, along the wall, and down to every thing with a
  // cable of its own. A room without one still has its outlet
  const feed = ends('power')
  const net = ends('network')
  const start = feed || net
  if (start) {
    const y = roomHeight - .07
    const radius = .011
    const [x0, z0] = start
    const mine = taps.filter(tap => tap.need.includes('power'))
    const clip = [.62, .62, .6]
    const tube = (...pos) => pipe(site, pos, radius, [.86, .86, .83], PANEL)
    const box = (pos, width) =>
      geo.set(PANEL, [.86, .86, .83], { rust: .3, grow: .1 }).slab(pos[0] - width, pos[1] - width, pos[2] - width,
        pos[0] + width, pos[1] + width, pos[2] + width, .005)
    if (feed && net) {
      tube([net[0], HEIGHTS.network + lift + .03, net[1]], [net[0], y, net[1]], [x0, y, z0])
    }
    tube([x0, HEIGHTS.power + lift + .05, z0], [x0, y, z0])
    box([x0, y, z0], .035)
    const stops = mine.map(across => {
      const v = [across.max + .24, across.min - .24, across.max + .1, across.min - .1].find(v => clear(across.wall, v))
      return v === undefined ? null : [across.wall, v, .32, across]
    }).filter(Boolean)
    if (!stops.length) {
      const at = [0, 1, 2, 3].flatMap(wall => {
        const axis = wall >> 1
        const out = []
        for (let v = wallThick + .3; v < size[1 - axis] - wallThick - .3; v += .2) {
          if (clear(wall, v) && clear(wall, v - .1) && clear(wall, v + .1)) {
            out.push([
              Math.hypot(
                ...axis ? [v - x0, (wall & 1 ? roomDepth : 0) - z0] : [(wall & 1 ? roomWidth : 0) - x0, v - z0]
              ),
              wall,
              v
            ])
          }
        }
        return out
      }).sort((a, b) => a[0] - b[0])[0]
      if (at) stops.push([at[1], at[2], 1.12, null])
    }
    for (let wall = 0; wall < 4; wall++) {
      const taps = stops.filter(stop => stop[0] === wall)
      if (!taps.length) continue
      const axis = wall >> 1
      const inner = wall & 1 ? size[axis] - wallThick : wallThick
      const along = wall & 1 ? -1 : 1
      const deep = inner + along * .022
      const place = (v, high, out = deep) => axis ? [v, high, out] : [out, high, v]
      const firstVertex = axis ? z0 : x0
      const v0 = axis ? x0 : z0
      let v1 = v0
      for (let index = 0; index < 24; index++) {
        const v = v0 + (index >> 1) * .15 * (index & 1 ? 1 : -1)
        let hit = v < wallThick + .1 || v > size[1 - axis] - wallThick - .1
        for (let depth = Math.min(firstVertex, deep); !hit && depth < Math.max(firstVertex, deep); depth += .3) {
          hit = lit(...axis ? [v, depth] : [depth, v])
        }
        if (!hit) {
          v1 = v
          break
        }
      }
      if (Math.abs(v1 - v0) > .01) tube(place(v0, y, firstVertex), place(v1, y, firstVertex))
      tube(place(v1, y, firstVertex), place(v1, y))
      box(place(v1, y), .026)
      const from = Math.min(v1, ...taps.map(stop => stop[1]))
      const to = Math.max(v1, ...taps.map(stop => stop[1]))
      if (to - from > .02) tube(place(from, y), place(to, y))
      for (const [, v, low, innerAcross] of taps) {
        tube(place(v, y), place(v, low))
        geo.set(STEEL, clip, { rust: .6, grow: .1 })
        for (const height of [.8, 1.6, 2.3]) {
          if (height > low + .1 && height < y - .1) {
            const pos = place(v - .02, height - .008, inner)
            const end = place(v + .02, height + .008, inner + along * .036)
            geo.slab(Math.min(pos[0], end[0]), pos[1], Math.min(pos[2], end[2]), Math.max(pos[0], end[0]), end[1],
              Math.max(pos[2], end[2]), .002)
          }
        }
        const across = .075
        const face = (u0, tall, u1, height, near, depth, bevel = .001) => {
          const pos = place(u0, tall, inner + along * near)
          const end = place(u1, height, inner + along * depth)
          geo.slab(Math.min(pos[0], end[0]), tall, Math.min(pos[2], end[2]), Math.max(pos[0], end[0]), height,
            Math.max(pos[2], end[2]), bevel)
        }
        // power to the left, network to the right
        geo.set(CERAMIC, SHELL, { ...WORN, variant: 4 })
        face(v - across, low - .045, v + across, low + .045, 0, .032, .005)
        geo.set(RUBBER, [.12, .12, .13], WORN)
        face(v - .058, low - .024, v - .01, low + .024, .0315, .0335)
        if (net) {
          geo.set(RUBBER, [1.3, .9, 3], WORN)
          face(v + .02, low - .014, v + .05, low + .014, .0315, .0335)
        }
        if (innerAcross) {
          const into = v > innerAcross.at ? innerAcross.max - .08 : innerAcross.min + .08
          cable(site, place(v - .034, low, inner + along * .036), place(into, .12, inner + along * .05), .03, .006, [1,
            1, 1], 5)
          if (innerAcross.need.includes('network') && net) {
            cable(site, place(v + .035, low, inner + along * .036), place(into, .16, inner + along * .06), .05, .0045, [
              1.7,
              1.2,
              4.2
            ], 5)
          }
        }
      }
    }
  }
  // the room decides how: over every four metres of floor, staggered in two rows, or one row down the middle of a
  // narrow one. Under a ceiling that somebody lined the pipe is hidden above it
  if (room.sprinkler) {
    const from = ends('fire')
    const y = roomHeight - .055
    const long = roomWidth >= roomDepth
    const list = long ? roomWidth : roomDepth
    const radius = long ? roomDepth : roomWidth
    const dice = diceFor('sprinklers', room.seed)
    const rows = radius < 5 || radius < 9 && dice.chance(.55)
      ? [radius / 2]
      : Array(Math.round(radius / 4)).fill(radius / Math.round(radius / 4)).map((distance, i) => (i + .5) * distance)
    const step = rows.length > 1 ? 4 : dice.pick([3, 3.6, 4])
    const shift = rows.length > 1 && dice.chance(.4)
    const at = []
    rows.forEach((innerRow, index) => {
      const count = Math.max(1, Math.round((list - (shift && index & 1 ? step : 0)) / step))
      for (let i = 0; i < count; i++) {
        let u = (i + .5) * list / count
        let row = innerRow
        for (const [width, depth] of [[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]]) {
          if (!(long ? lit(u + width, row + depth) : lit(row + depth, u + width))) {
            u += width
            row += depth
            break
          }
        }
        at.push([u, row])
      }
    })
    if (from) {
      const [x0, z0] = from
      const pipeAlong = (...pos) => pipe(site, pos, .016, COAT.fire, PANEL)
      const turned = (u, v) => long ? [u, y, v] : [v, y, u]
      const u0 = long ? x0 : z0
      const v0 = long ? z0 : x0
      pipeAlong([x0, HEIGHTS.fire + lift, z0], [x0, fitted ? roomHeight + .02 : y, z0])
      if (!fitted) {
        const from = Math.min(u0, ...at.map(pos => pos[0]))
        const to = Math.max(u0, ...at.map(pos => pos[0]))
        if (to - from > .05) pipeAlong(turned(from, v0), turned(to, v0))
        for (const [u, v] of at) {
          if (Math.abs(v - v0) > .02) pipeAlong(turned(u, v0), turned(u, v))
        }
      }
      for (const [u, v] of at) {
        const pos = turned(u, v)
        head(geo, pos[0], fitted ? roomHeight : y - .012, pos[2], fitted)
      }
    }
  }
  geo.back()
}

// From the main in the corridor to the hose cabinet at pos, whose wall looks along normal
export function hosePipe({ site, geo, room, height: roomHeight }, spot, pos, normal, top) {
  const mains = linesAt(spot.x, spot.z, room.cy)?.fire
  if (!mains) return
  const y = HEIGHTS.fire + roomHeight - LOW
  const pointX = (spot.x - room.cx) * CELL
  const pointZ = (spot.z - room.cz) * CELL
  const alongX = Math.abs(normal[2]) > .5
  const fire = LANE.fire
  const at = alongX ? pointX + fire : pointZ + fire
  const v = alongX ? pointZ + fire : pointX + fire
  const otherAcross = alongX ? pos[0] : pos[2]
  const on = otherAcross > at ? mains.side[alongX ? 1 : 3] : mains.side[alongX ? 0 : 2]
  const place = (along, across, high = y) => alongX ? [along, high, across] : [across, high, along]
  const across = alongX ? pos[2] + normal[2] * .06 : pos[0] + normal[0] * .06
  const was = [geo.dice, geo.solid, site.dice]
  geo.dice = site.dice = diceFor('pipe drop', room.seed, spot.cell)
  geo.solid = false
  pipe(site, [...on || Math.abs(otherAcross - at) < .05 ? [] : [place(at, v)], place(otherAcross, v),
    place(otherAcross, across), place(otherAcross, across, top)], .018, COAT.fire, PANEL)
  ;[geo.dice, geo.solid, site.dice] = was
}
