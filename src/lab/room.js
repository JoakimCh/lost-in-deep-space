// The demo room of the texture lab: a real room of the ship with furniture along the walls, a board with every
// variation of the material, and the chosen one on a plate, a box, a pipe and a ball in front of it. Any other room of the ship can be
// looked at instead. Walls, floor and ceiling can be covered with the material in either.
import { PROPS } from '../ship/props.js'
import { buildRoom } from '../ship/rooms.js'
import { MATERIAL } from '../ship/geo.js'
import { glass } from '../ship/aqua.js'
import { text } from '../ship/signs.js'
import { diceFor } from '../lib/chance.js'
import { CATALOGUE } from './catalogue.js'

const FURNITURE = { left: ['bookshelf', 'sofa', 'drawers'], right: ['workbench', 'lockers', 'sink'],
  back: ['toolchest', 'table', 'crates'] }
const BOARD = { wide: 4.4, high: 1.55, foot: 1.2 } // over the samples, so they hide nothing of it

// One flat sample, `size` across, its middle at x, y, facing +z
function tile(geo, name, [, tint, variant], x, y, size) {
  const half = size / 2
  const { picture } = CATALOGUE[name]
  const how = { variant, rust: name === 'LEAF' ? .2 : .5 }
  if (name === 'SIGN') {
    text(geo, 'DECK 4', x, y, 0, size * .28, tint, { ink: variant })
    return
  }
  geo.set(MATERIAL[name], tint, how)
  if (name === 'LEAF') {
    for (let i = 0; i < 7; i++) {
      const turn = i / 7 * Math.PI * 2
      geo.leaf([x, y, .01], [Math.cos(turn), Math.sin(turn), .35], half, half * .5, .1, 5, 0)
    }
  } else if (name === 'EYE') {
    for (const side of [-1, 1]) geo.blob(x + side * half * .4, y, .02, half * .22, half * .22, half * .22, 14, 0)
  } else if (name === 'SCREEN') {
    geo.quad([x - half, y - half, .01], [x + half, y - half, .01], [x + half, y + half, .01], [x - half, y + half, .01],
      [0, 0, 1], [0, 1, 1, 1, 1, 0, 0, 0])
  } else {
    geo.slab(x - half, y - half, 0, x + half, y + half, .02, picture ? 0 : .008)
  }
}

function water(geo, look, x, z) {
  if (look[2] > 131) {
    glass(geo, x, z, 2, 2, 1)
    return
  }
  const half = .7
  const uvs = [[-half, half], [half, half], [half, -half], [-half, -half]].flatMap(([u, v]) => [u + 10, v + 10])
  geo.set(MATERIAL.WATER, look[1], { variant: look[2], rust: 0, grow: 0 }).quad([x - half, .06, z + half], [x + half,
    .06, z + half], [x + half, .06, z - half], [x - half, .06, z - half], [0, 1, 0], uvs)
}

// along: from left to right for whoever stands in the middle and looks at the board
const facing = (geo, { width, depth }, draw) => {
  const long = width >= depth
  geo.push()
  if (!long) geo.move(0, 0, depth).rotY(Math.PI / 2)
  draw(long ? width : depth, long ? depth : width)
  geo.pop()
}

function piece(site, kind, x, z, turn) {
  const kept = [site.dice, site.geo.dice]
  site.dice = site.geo.dice = diceFor('model', kind.length)
  site.geo.push().move(x, 0, z).rotY(turn)
  PROPS[kind](site)
  site.geo.pop()
  ;[site.dice, site.geo.dice] = kept
}

// what stands in it. labels: where each variation hangs, prints: posters the game loads by itself
const furnish = ({ material, look, labels, prints }) => (site, size) => {
  const { geo } = site
  const { looks, on } = CATALOGUE[material]
  const chosen = looks[look]
  facing(geo, size, (long, across) => {
    const { thick } = size
    const middle = long / 2
    FURNITURE.left.forEach((kind, i) => piece(site, kind, thick, across * (i + .6) / 3.2, Math.PI / 2))
    FURNITURE.right.forEach((kind, i) => piece(site, kind, long - thick, across * (i + .6) / 3.2, -Math.PI / 2))
    FURNITURE.back.forEach((kind, i) => piece(site, kind, middle + (i - 1) * 2.4, across - thick, Math.PI))
    // the board with all of them
    const solid = geo.solid
    geo.push().move(middle, BOARD.foot, thick + .35)
    geo.set(MATERIAL.STEEL, [.35, .35, .36], { rust: .1, grow: 0 }).slab(-BOARD.wide / 2 - .1, -.1, -.06,
      BOARD.wide / 2 + .1, BOARD.high + .1, -.01, .01)
    const rows = looks.length > 14 ? 3 : looks.length > 5 ? 2 : 1
    const columns = Math.ceil(looks.length / rows)
    const pitch = Math.min(BOARD.wide / columns, BOARD.high / rows, 1.1)
    looks.forEach((each, i) => {
      if (material === 'WATER') return // it only lies flat
      const row = Math.floor(i / columns)
      const inRow = Math.min(columns, looks.length - row * columns)
      const x = (i % columns - (inRow - 1) / 2) * pitch
      const y = BOARD.high / 2 + ((rows - 1) / 2 - row) * pitch
      if (material === 'POSTER') {
        prints.push({ name: each[0], place: geo.push().move(x, y, .005).matrix.slice(), small: pitch / .8 })
        geo.pop()
      } else tile(geo, material, each, x, y, pitch * .84)
      labels.push({ name: each[0], at: geo.point([x, y - pitch * .42, .03]) })
    })
    geo.pop()
    // the chosen one in the round
    const front = thick + 2
    if (material === 'POSTER') return
    if (material === 'WATER') return water(geo, chosen, middle, front)
    geo.push().move(middle, 0, front)
    if (on && !['FUR', 'LAMP', 'GLOW'].includes(material)) {
      tile(geo, material, chosen, 0, .75, .9)
    } else {
      geo.set(MATERIAL[material], chosen[1], { variant: chosen[2] })
      geo.slab(-1.7, 0, -.06, -.75, 1.25, 0, .012)
      geo.box(-.2, .3, 0, .6, .6, .5, .03)
      geo.cyl([.6, 0, 0], [.6, 1.1, 0], .16, .16, 28)
      geo.blob(1.3, .34, 0, .34, .34, .34, 30, 0)
    }
    geo.pop()
    geo.solid = solid
  })
}

// Nothing but one wide sheet of it, for measuring. It fills the view of whoever stands a metre and a half before it
const onlySheet = ({ material, look }) => (site, size) => {
  const [, tint, variant] = CATALOGUE[material].looks[look]
  const { geo } = site
  facing(geo, size, (long, across) => {
    const [x0, x1, z] = [long / 2 - 3.5, long / 2 + 3.5, across / 2]
    const uvs = CATALOGUE[material].picture || material === 'SIGN' ? [0, 1, 1, 1, 1, 0, 0, 0] : undefined
    geo.set(MATERIAL[material], tint, { variant }).quad([x0, 0, z], [x1, 0, z], [x1, size.height, z], [x0, size.height,
      z], [0, 0, 1], uvs)
  })
}

// Covers walls, floor or ceiling of a finished room. A corner belongs to a wall when it lies in its face and looks into
// the room, so furniture that stands against it keeps its own
function cover(built, { material, look, on }) {
  const [, tint, variant] = CATALOGUE[material].looks[look]
  const { pos, nor, mat, col } = built.geo
  const [width, height, depth] = built.size
  const { thick } = built
  const near = (value, face) => value > face - .12 && value < face + .035
  for (let i = 0; i < pos.length / 3; i++) {
    const [x, y, z] = pos.subarray(i * 3, i * 3 + 3)
    const [toX, toY, toZ] = nor.subarray(i * 4, i * 4 + 3)
    const wall = near(x, thick) && toX > 60 || near(width - x, thick) && toX < -60 || near(z, thick) && toZ > 60 ||
      near(depth - z, thick) && toZ < -60
    const place = wall ? 'walls' : toY > 100 && y < .02 ? 'floor' : toY < -100 && y > height - .13 ? 'ceiling' : ''
    if (!on.has(place)) continue
    mat[i * 4] = MATERIAL[material]
    mat[i * 4 + 3] = variant
    for (let part = 0; part < 3; part++) col[i * 4 + part] = Math.min(255, tint[part] * 63.75)
  }
}

// Builds the room as `state` has it and puts it in place of the one that is there.
// state: { material, look, cond, lining, on: a set of walls, floor, ceiling }, sheet: only the wide sheet
export function put(world, room, state, sheet) {
  const labels = []
  const prints = []
  const tools = { ...state, labels, prints }
  const asked = { ...room, ...state.cond && { cond: state.cond, told: undefined },
    ...state.lining && { lining: state.lining } }
  if (room.demo) {
    Object.assign(asked, { type: 'lounge', nest: 0, den: 0, wet: 0, show: sheet ? onlySheet(tools) : furnish(tools) })
  }
  const { low, density } = world.renderer.tier
  const built = buildRoom(asked, density, true, low)
  if (state.on.size && !sheet) cover(built, state)
  for (const { name, place, small } of prints) {
    const matrix = place.map((value, i) => i < 9 ? value * small : value)
    built.prints.push({ name, seed: 5, matrix, level: { kept: 'kept', worn: 'worn' }[built.cond] || 'foul' })
  }
  built.live = world.live(room.id)
  built.balls = []
  if (room.demo) built.tears = [] // no work for a welding robot: its light would change the picture
  world.finished = world.finished.filter(other => other.id !== room.id)
  world.remove(room.id)
  world.install(built)
  return labels.map(label => ({ ...label, at: label.at.map((value, i) => value + built.origin[i]) }))
}
