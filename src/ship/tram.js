// The tram in its tunnel under the great halls. The car is a room of its own; every stop has the very same one, so he
// can be moved from one to the other while the
// door is shut. What goes past outside during a ride (tunnel, rail, lamps, the shut gates of other stops) is drawn here
// too and moved by game/tram.js.
// All of it in the car's own frame: 20 by 4 metres, x along the line, the platform and the door at z = 4, the far wall
// of the tunnel towards -z.
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { rose } from './fittings.js'

const { PANEL, STEEL, RUBBER, FABRIC, CERAMIC, LAMP, GLOW, PAPER } = MATERIAL
// the middle of the car, and of the rail
const CAR = { x0: 2.5, x1: 17.5, z0: 1.2, z1: 3.88, middle: 10 }
const MIDDLE_Z = 2.54
const TRACK = MIDDLE_Z
const SHELL = { rust: .05, grow: .03, variant: 4 }
const IRON = { rust: .5, grow: .1 }
const CLEAN = { rust: .1, grow: .03 }
const WHITE = [.93, .92, .87]
const SILL = .92
const HEAD = 2.16
const SIDE = [2.62, 5.6, 8.52, 11.48, 14.4, 17.38]

// Panes: [middle, width, height, which way it faces (0: along z, 1: along x)]
export const PANES = [
  ...SIDE.slice(1).map((x,
    i) => [[(x + SIDE[i]) / 2, (SILL + HEAD) / 2, CAR.z0 + .05], x - SIDE[i] - .1, HEAD - SILL, 0]
  ),
  ...[[2.62, 5.6], [5.6, 8.9], [11.1, 14.4], [14.4, 17.38]].map((
    [from, to]
  ) => [[(from + to) / 2, (SILL + HEAD) / 2, CAR.z1 - .05], to - from - .1, HEAD - SILL, 0]),
  ...[CAR.x0 + .05, CAR.x1 - .05].map(x => [[x, (SILL + HEAD) / 2, MIDDLE_Z], CAR.z1 - CAR.z0 - .56, HEAD - SILL, 1])
]

// a long plate between two places, each [z, y]
const strip = (geo, x0, x1, from, to, height) => {
  const dy = to[1] - from[1]
  const dz = to[0] - from[0]
  geo.push().move(0, from[1], from[0]).rotX(Math.atan2(-dy, dz)).slab(x0, 0, -.004, x1, height,
    Math.hypot(dy, dz) + .004, .003)
    .pop()
}

const TEAL = [.1, .5, .52]
const NONE = { rust: 0, grow: 0 }
const LINE = [.42, .72, .75]
const GLASS = [.03, .036, .04]

const along = (curve, v) => {
  const cur = Math.min(.99999, Math.max(0, v)) * (curve.length - 1)
  const i = Math.floor(cur)
  const share = cur - i
  const here = curve[i]
  const next = curve[i + 1]
  return here.map((pitch, index) => pitch + (next[index] - pitch) * share)
}

// One smooth moulded surface along the car: its outline as [z, y], drawn from x0 to x1. It faces +z where the outline
// goes up, down where it goes towards +z
const skin = (geo, x0, x1, place, count = 14) => {
  const entries = curve(place.map(near => [near[0], near[1], 0]), count)
  return geo.sheet(Math.max(2, Math.ceil((x1 - x0) / 2.4)), count, (u, v) => {
    const near = along(entries, v)
    return [x0 + (x1 - x0) * u, near[1], near[0]]
  })
}

const line = (geo, x0, y0, z0, x1, y1, z1, col = LINE) =>
  geo.set(GLOW, col, { ...NONE, variant: 1 }).slab(x0, y0, z0, x1, y1, z1, 0)

// A row of seats in one shell, `width` long: x from 0 to width, its back against z = 0, looking towards -z. free: its
// back can be seen too
function seats(geo, width, count, free) {
  const was = geo.solid
  const pts = [[.16, 1.07], [.195, .98], [.215, .74], [.245, .55], [.33, .458], [.46, .45], [.575, .462], [.612, .435],
    [
      .58,
      .395
    ], [.42, .36], [.24, .3], [.1, .16]].map(([distance, y]) => [-distance, y, 0])
  const entries = curve(pts, 22)
  const marks = [-.3, .42]
  geo.solid = false
  const shell = (entries, stepsV) => {
    geo.set(CERAMIC, WHITE, SHELL).sheet(3, stepsV, (u, v) => {
      const near = along(entries, v)
      return [width * u, near[1], near[0]]
    })
    for (const [x, side] of [[0, 1], [width, -1]]) {
      geo.sheet(stepsV, 2, (u, v) => {
        const near = along(entries, side > 0 ? u : 1 - u)
        return [x, marks[1] + (near[1] - marks[1]) * (1 - v), marks[0] + (near[0] - marks[0]) * (1 - v)]
      })
    }
  }
  shell(entries, 22)
  if (free) {
    shell(curve([[-.1, .16, 0], [-.05, .3, 0], [-.06, .7, 0], [-.09, 1, 0], [-.12, 1.068, 0], [-.16, 1.07, 0]], 10), 10)
  }
  const pitch = width / count
  for (let i = 0; i < count; i++) {
    for (const [v0, v1] of [[.05, .27], [.33, .5]]) {
      const from = geo.vertexCount
      geo.set(FABRIC, TEAL, { ...NONE, grow: .04 }).sheet(8, 8, (u, v) => {
        const onward = v0 + (v1 - v0) * v
        const near = along(entries, onward)
        const before = along(entries, onward - .02)
        const after = along(entries, onward + .02)
        const dy = after[1] - before[1]
        const dz = after[0] - before[0]
        const distance = Math.hypot(dy, dz) || 1
        const sine = Math.sin((u - .5) * Math.PI)
        const place = Math.sin((v - .5) * Math.PI) * .5 + v - .5
        const dent =
          (1 - sine ** 6) * (1 - place ** 6) * (.052 - .02 * Math.exp(-(sine * sine + place * place) * 1.6)) - .004
        const edge = Math.max(0, Math.abs(place) - .7) / .3
        const width = pitch / 2 - .022 - .06 * (1 - Math.sqrt(Math.max(0, 1 - edge * edge)))
        return [(i + .5) * pitch + sine * width, near[1] - dz / distance * dent, near[0] + dy / distance * dent]
      })
      geo.weave(from, 1.4, .9)
    }
  }
  geo.solid = was
}

// The ship's own work: white moulded shells without a visible screw, dark glass, lines of light. The people who rode it
// have left only a glove and a paper
export function car(site, geo, dice) {
  // washed for longer than the rest of the ship
  const { x0, x1, z0, z1, middle: mid } = CAR
  const back = outline => outline.map(([distance, y]) => [z1 - distance, y]).reverse()
  const front = outline => outline.map(([distance, y]) => [z0 + distance, y])
  const was = [geo.rustScale, geo.growScale, geo.dirt]
  geo.solid = true
  geo.place({ rust: .15, grow: .12, grime: .22 })
  geo.set(CERAMIC, [.2, .215, .225], { rust: .02, grow: .03, variant: 4 }).slab(x0, -.12, z0, x1, 0, z1, .004).slab(
    mid - .95,
    -.1,
    z1 - .02,
    mid + .95,
    .004,
    4.02,
    .003
  )
  geo.solid = false
  geo.set(CERAMIC, [.62, .65, .65], { ...CLEAN, variant: 4 })
  for (const z of [2.36, 3.2]) geo.slab(x0 + .56, 0, z - .012, x1 - .56, .002, z + .012, 0)
  line(geo, mid - .9, .004, z1 - .05, mid + .9, .007, z1 - .02)
  geo.solid = true
  geo.hit(mid, -.15, 2, 16, .3, 4.2)
  // the sides: a thin hull outside, one moulded sheet inside, with a line of light under the sill
  const LOW = [[.2, .002], [.17, .05], [.12, .22], [.09, .5], [.1, .72], [.15, .84], [.155, .9], [.1, .93], [0, .932]]
  const HIGH = [[.02, 2.155], [.09, 2.165], [.105, 2.28], [.16, 2.4], [.3, 2.49], [.52, 2.535], [.74, 2.545]]
  const CROWN = [[.8, 2.545], [.85, 2.52], [.96, 2.5], [1.34, 2.49], [1.72, 2.5], [1.83, 2.52], [1.88, 2.545]]
  for (const [from, to, z, side] of [[x0, x1, z0, 1], [x0, mid - .97, z1, -1], [mid + .97, x1, z1, -1]]) {
    const near = Math.min(z, z + side * .06)
    const depth = Math.max(z, z + side * .06)
    geo.set(CERAMIC, WHITE, SHELL).slab(from, -.02, near, to, SILL, depth, .015).slab(from, HEAD, near, to, 2.36, depth,
      .015)
    geo.hit((from + to) / 2, 1.25, (near + depth) / 2, to - from, 2.5, .12)
    geo.solid = false
    geo.set(CERAMIC, WHITE, SHELL)
    skin(geo, from, to, side > 0 ? front(LOW) : back(LOW), 16)
    {
      const u = z + side * .1
      const v = z + side * .108
      line(geo, from + .1, .735, Math.min(u, v), to - .1, .748, Math.max(u, v))
    }
    geo.solid = true
  }
  geo.set(CERAMIC, WHITE, SHELL).slab(mid - .97, 2.4, z1 - .08, mid + .97, 2.5, 3.96, .008).slab(mid - 1.03, 0,
    z1 - .13, mid - .955, 2.5, 3.96, .03).slab(mid + .955, 0, z1 - .13, mid + 1.03, 2.5, 3.96, .03)
  // the door is framed in light, so it is found in the dark
  {
    const z = z1 - .132
    for (const side of [-1, 1]) {
      line(geo, mid + side * .99 - .006, .06, z - .002, mid + side * .99 + .006, 2.39, z + .004)
    }
    line(geo, mid - .996, 2.384, z - .002, mid + .996, 2.396, z + .054)
  }
  // windows with round corners
  geo.solid = false
  const pane = (point, frame, width, height) => {
    const radius = .17
    geo.set(CERAMIC, WHITE, SHELL)
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      for (const side of [1, -1]) {
        const at = (u, v) => {
          const angle = (i * j * side > 0 ? 1 - u : u) * 1.5708
          const x = width / 2 - radius + Math.sin(angle) * radius
          const hereY = height / 2 - radius + Math.cos(angle) * radius
          const farX = i * (x + (width / 2 + .01 - x) * v)
          const y = j * (hereY + (height / 2 + .01 - hereY) * v)
          return [point[0] + (frame ? 0 : farX) + (frame ? side * .022 : 0), point[1] + y,
            point[2] + (frame ? farX : side * .022)]
        }
        geo.sheet(6, 2, frame ? (u, v) => at(1 - u, v) : at)
      }
    }
  }
  for (const [origin, width, height, frame] of PANES) pane(origin, frame, width, height)
  for (const [doors, z] of [[SIDE, z0 + .045], [[2.62, 5.6, 8.96, 11.04, 14.4, 17.38], z1 - .045]]) {
    for (const x of doors) {
      geo.set(CERAMIC, WHITE, SHELL).slab(x - .05, SILL, z - .05, x + .05, HEAD, z + .05, .035)
    }
  }
  // the ceiling: two bands of light the whole way, and a shallow crown between them
  {
    const place = [[z0 + .02, 2.38], [z0 + .1, 2.5], [z0 + .42, 2.6], [MIDDLE_Z, 2.65], [z1 - .42, 2.6], [z1 - .1, 2.5],
      [
        z1 - .02,
        2.38
      ]]
    geo.set(CERAMIC, WHITE, SHELL)
    for (let i = 1; i < place.length; i++) strip(geo, x0, x1, place[i - 1], place[i], .05)
    skin(geo, x0, x1, front(HIGH), 14)
    skin(geo, x0, x1, front(CROWN), 10)
    for (const [from, to] of [[x0, mid - .97], [mid + .97, x1]]) skin(geo, from, to, back(HIGH), 14)
    skin(geo, mid - .97, mid + .97, back([[.02, 2.4], ...HIGH.slice(3)]), 8)
    for (const z of [z0 + .77, z1 - .77]) {
      geo.set(LAMP, [.92, 1, .97], { variant: 1 }).slab(x0 + .12, 2.542, z - .032, x1 - .12, 2.56, z + .032, 0)
    }
  }
  geo.solid = true
  geo.hit(mid, 2.62, MIDDLE_Z, 15, .1, z1 - z0)
  for (const x of [4.6, 10, 15.4]) site.lamp([x, 2.36, MIDDLE_Z], [1.0, 1.04, .98], 1, 5.6)
  // both ends alike: it never turns round, and nobody drives it. A desk the width of the car, with one dark pane let
  // into it
  for (const [x, side] of [[x0, 1], [x1, -1]]) {
    const from = Math.min(x, x + side * .08)
    const to = Math.max(x, x + side * .08)
    const xAt = distance => x + side * distance
    geo.solid = true
    geo.set(CERAMIC, WHITE, SHELL).slab(from, -.02, z0, to, SILL, z1, .02).slab(from, HEAD, z0, to, 2.6, z1, .02)
    for (const z of [z0 + .05, z1 - .05]) geo.slab(from, SILL, z - .05, to, HEAD, z + .05, .035)
    geo.hit((from + to) / 2, 1.3, MIDDLE_Z, .12, 2.6, z1 - z0)
    geo.hit(xAt(.27), .44, MIDDLE_Z, .4, .88, z1 - z0 - .16)
    geo.solid = false
    const outline = curve([[.3, .002, 0], [.25, .1, 0], [.22, .4, 0], [.34, .62, 0], [.49, .76, 0], [.5, .8, 0], [.46,
      .825, 0], [.12, .95, 0], [.02, .955, 0]], 18)
    const outline2 = curve([[.02, 2.155, 0], [.1, 2.17, 0], [.13, 2.3, 0], [.2, 2.45, 0], [.3, 2.56, 0]], 8)
    const wide = (entries, stepsV) =>
      geo.sheet(3, stepsV, (u, v) => {
        const point = along(entries, v)
        const onward = side > 0 ? 1 - u : u
        return [xAt(point[0]), point[1], z0 + .09 + (z1 - z0 - .18) * onward]
      })
    geo.set(CERAMIC, WHITE, SHELL)
    wide(outline, 18)
    wide(outline2, 8)
    const top = (out, z, dent = .004) => [xAt(out), .825 + (.46 - out) * .3677 + dent, z]
    const face = (near, far, x0, x1, layer, uv) =>
      geo.quad(
        ...(side > 0
          ? [top(far, x1, layer), top(far, x0, layer), top(near, x0, layer), top(near, x1, layer)]
          : [top(far, x0, layer), top(far, x1, layer), top(near, x1, layer), top(near, x0, layer)]),
        [0, 1, 0],
        uv
      )
    geo.set(CERAMIC, GLASS, { ...NONE, variant: 2 })
    face(.17, .43, z0 + .3, z1 - .3, .004)
    for (const [from, to, variant] of [[z0 + .36, z0 + .84, 82], [MIDDLE_Z - .33, MIDDLE_Z + .33, 83], [z1 - .84,
      z1 - .36, 81]])
    {
      geo.set(MATERIAL.SCREEN, [1, 1, 1], { ...NONE, variant })
      face(.2, .4, from, to, .007, [0, 1, 1, 1, 1, 0, 0, 0])
    }
    {
      const u = xAt(.226)
      const v = xAt(.234)
      line(geo, Math.min(u, v), .4, z0 + .3, Math.max(u, v), .412, z1 - .3)
    }
    geo.solid = true
  }
  for (const x of [x0 + .75, x1 - .75]) {
    site.use('look', [x, 1.0, MIDDLE_Z], { what: 'tramdrive', label: 'The controls' })
  }
  // seats: white shells growing out of the walls, nothing under them but light, and a pad for each passenger. A long
  // row on the side of the door, pairs face to face by the windows of the hall
  for (const [from, to] of [[4, 8.3], [11.7, 16]]) {
    geo.push().move(from, 0, z1)
    seats(geo, to - from, 7)
    geo.pop()
    geo.solid = false
    line(geo, from + .15, .318, z1 - .34, to - .15, .326, z1 - .325)
    geo.solid = true
    geo.hit((from + to) / 2, .22, z1 - .34, to - from, .46, .5)
    for (const x of [from + .92, to - .92]) {
      site.use('seat', [x, .6, z1 - .34], { what: 'tramseat', facing: [0, 0, -1] })
    }
  }
  {
    const depth = 1
    const u = z0 + .1
    for (const at of [4.25, 6.05, 12.15, 13.95]) {
      for (const [x, side] of [[at, 1], [at + 1.8, -1]]) {
        geo.push().move(x, 0, side > 0 ? u : u + depth).rotY(-side * Math.PI / 2)
        seats(geo, depth, 2, true)
        geo.pop()
        geo.hit(x + side * .15, .56, u + depth / 2, .14, 1.02, depth)
        geo.hit(x + side * .36, .24, u + depth / 2, .46, .46, depth)
        site.use('seat', [x + side * .34, .6, u + depth - .26], { what: 'tramseat', facing: [side, 0, 0] })
      }
    }
  }
  // something to hold on to: two rails out of the ceiling, soft loops on them, a pole on either side of the door, a bar
  // along the windows
  geo.solid = false
  const BAR = [1.35, 1.38, 1.4]
  geo.set(STEEL, BAR, CLEAN)
  for (const z of [2.2, 3.08]) {
    const pole = curve([[x0 + .5, 2.54, z], [x0 + .5, 2.32, z], [x0 + .57, 2.17, z], [x0 + .74, 2.12, z], [x0 + .95,
      2.12, z]], 14)
    geo.tube([...pole, ...pole.map(near => [2 * mid - near[0], near[1], z]).reverse()], .015, 8)
  }
  for (const z of [2.2, 3.08]) {
    for (const x of [6.8, 13.2]) geo.cyl([x, 2.12, z], [x, 2.55, z], .009, .009, 7)
  }
  for (const x of [mid - 1.2, mid + 1.2]) {
    geo.cyl([x, 0, 3.2], [x, 2.52, 3.2], .017, .017, 12)
    rose(geo, x, .004, 3.2, .001)
    geo.set(CERAMIC, WHITE, { ...CLEAN, variant: 2 }).cyl([x, .98, 3.2], [x, 1.62, 3.2], .024, .024, 14)
    line(geo, x - .025, 1.63, 3.175, x + .025, 1.638, 3.225)
    geo.set(STEEL, BAR, CLEAN)
  }
  geo.cyl([8.3, 1.02, z0 + .2], [11.7, 1.02, z0 + .2], .014, .014, 9)
  for (const x of [8.52, 10, 11.48]) {
    geo.cyl([x, 1.02, z0 + .08], [x, 1.02, z0 + .2], .009, .009, 7)
  }
  for (let i = 0; i < 16; i++) {
    const x = 3.5 + i * .86
    const z = i & 1 ? 2.2 : 3.08
    if (Math.abs(x - mid) < .8 || dice.chance(.12)) continue
    geo.push().move(x, 2.12, z).rotX(dice.between(-.04, .04))
    geo.set(RUBBER, [.45, .47, .48], NONE).slab(-.013, -.13, -.006, .013, .02, .006, .003)
    geo.set(CERAMIC, WHITE, { ...NONE, variant: 2 }).tube(Array.from({ length: 17 }, (_, i) => {
      const angle = i * .3927
      return [Math.sin(angle) * (.052 + .014 * Math.cos(angle + 3.1416)), -.185 - Math.cos(angle) * .06, 0]
    }), .0085, 6)
    geo.pop()
  }
  // over the seats a strip of dark glass: where the line goes, and what the owner of the line has to say
  geo.push().move(0, 2.258, z1 - .128).rotY(Math.PI)
  for (const x of [-6.15, -13.85]) {
    geo.set(CERAMIC, GLASS, { ...NONE, variant: 2 }).slab(x - 2.1, -.075, -.03, x + 2.1, .075, .006, .02)
  }
  {
    const on = (str, x, width) =>
      text(geo, str, x, .027, .0085, .075, [.012, .015, .017], { ink: 2, pad: .1, width, grow: 0 })
    on('STERN', -7.87, .42)
    on('EREBOS TRANSIT', -6.15, .95)
    on('BOW', -4.4, .3)
    on('HOLD ON. SHE LEANS.', -13.85, 1.25)
  }
  line(geo, -8.05, -.034, .0065, -4.25, -.03, .0075, [.2, .5, .52])
  for (let i = 0; i < 9; i++) {
    geo.set(GLOW, i === 4 ? [.75, .8, .7] : LINE, { ...NONE, variant: 1 }).cyl([-8.05 + i * .475, -.032, .0065], [
      -8.05 + i * .475,
      -.032,
      .009
    ], i === 4 ? .02 : .012, i === 4 ? .02 : .012, 14)
  }
  geo.pop()
  // by the door: a white tablet on the pole, and a ring to put a thumb in
  geo.push().move(mid + 1.2, 1.28, 3.2).rotY(Math.PI)
  geo.set(CERAMIC, WHITE, { ...CLEAN, variant: 2 }).slab(-.075, -.19, .012, .075, .19, .06, .022)
  geo.set(CERAMIC, GLASS, { ...NONE, variant: 2 }).slab(-.058, -.172, .055, .058, .172, .063, .003)
  text(geo, 'STOPS', 0, .115, .0645, .03, [.012, .015, .017], { ink: 2, pad: 0, grow: 0 })
  geo.set(GLOW, [.15, .95, .5], { ...NONE, variant: 1 }).tube(
    Array.from({ length: 21 }, (_, i) => [Math.sin(i * .31416) * .034, Math.cos(i * .31416) * .034 - .01, .064]),
    .0035,
    5
  )
  geo.set(CERAMIC, [.7, .73, .73], { ...NONE, variant: 2 }).cyl([0, -.01, .06], [0, -.01, .066], .024, .022, 16)
  line(geo, -.03, -.115, .0632, .03, -.111, .0645)
  geo.pop()
  site.use('tram', [mid + 1.2, 1.28, 3.08])
  // what the last passengers left
  geo.push().move(15.3, .487, z1 - .36).rotY(.5)
  geo.set(FABRIC, [.5, .1, .09], NONE).slab(-.09, 0, -.045, .05, .022, .045, .01)
  for (let i = 0; i < 4; i++) {
    geo.slab(.045, .002, -.045 + i * .023, .115 - Math.abs(i - 1.4) * .012, .02, -.026 + i * .023, .006)
  }
  geo.pop()
  geo.set(PAPER, [.9, .86, .72], { rust: 0, variant: 8 }).push().move(6.1, .483, z1 - .37).rotY(-.3).slab(-.12, 0, -.17,
    .12, .008, .17, .001).pop()
  geo.solid = true
  ;[geo.rustScale, geo.growScale, geo.dirt] = was
}

const hoop = (geo, x, width, height) => {
  const PROFILE = [[-.55, -1.1], [-.55, 2.5], [.15, 3.35], [2.15, 3.6], [3.95, 3.35], [4.2, 2.9]]
  for (let i = 1; i < PROFILE.length; i++) strip(geo, x - width, x + width, PROFILE[i - 1], PROFILE[i], height)
}

// the tunnel from start to end. At a stop there is a hole for the door
export function tube(geo, room, start = -10, end = 30, stop = true) {
  const worn = { rust: .3, grow: .1 }
  geo.solid = false
  geo.set(STEEL, [.62, .66, .66], worn)
  const PROFILE = [[-.6, -1.1], [-.6, 2.5], [.1, 3.42], [2.15, 3.68], [4.05, 3.4]]
  for (let x = start; x < end; x += 4) {
    for (let i = 1; i < PROFILE.length; i++) { strip(geo, x + .02, x + 3.98, PROFILE[i - 1], PROFILE[i], .06) }
  }
  geo.set(PANEL, [.5, .52, .5], worn).slab(start, -1.16, -.6, end, -1.1, 4.3, .01)
  geo.set(STEEL, [.62, .66, .66], worn)
  for (let x = start; x < end; x += 4) {
    if (!stop || x < 6 || x > 10) geo.slab(x + .02, -1.1, 4.06, x + 3.98, 3.42, 4.12, .01)
  }
  if (stop) {
    geo.slab(6.02, -1.1, 4.06, 8.98, 3.42, 4.12, .01).slab(11.02, -1.1, 4.06, 13.98, 3.42, 4.12, .01).slab(8.98, 2.46,
      4.06, 11.02, 3.42, 4.12, .01).slab(8.98, -1.1, 4.06, 11.02, -.03, 4.12, .01)
  }
  geo.set(STEEL, [.75, .72, .68], { rust: .8, grow: .3 })
  for (let x = start; x <= end; x += 4) {
    hoop(geo, x, .09, .14)
    if (!stop || Math.abs(x - 10) > 1.2) geo.slab(x - .09, -1.1, 3.95, x + .09, 3.4, 4.08, .02)
  }
  for (const x of [start, end]) hoop(geo, x, .3, .3)
  for (const [y, z, radius0, color] of [[.1, -.42, .09, [.9, .5, .35]], [.4, -.45, .055, [.55, .6, .6]], [2.75, -.2,
    .05, [1.2, .85, .3]], [3.02, .06, .035, [.4, .4, .4]], [1.32, -.5, .035, [1.1, .3, .16]], [1.46, -.5, .035, [.25,
    .45, .55]], [
    1.95,
    -.47,
    .06,
    [.8, .8, .76]
  ]]) {
    geo.set(STEEL, color, worn).cyl([start, y, z], [end, y, z], radius0, radius0, 10, false)
    for (let x = start + 2; x < end; x += 4) {
      geo.cyl([x - .06, y, z], [x + .06, y, z], radius0 + .02, radius0 + .02, 10)
    }
  }
  // the same places as in TUBELAMPS
  for (let x = start + 2; x < end; x += 8) {
    geo.set(STEEL, [.8, .8, .8], worn).slab(x - .7, 3.05, .25, x + .7, 3.2, .5, .02)
    geo.set(LAMP, [1, .72, .4], { variant: 1 }).slab(x - .62, 3.02, .28, x + .62, 3.06, .47, .008)
  }
  for (let i = 0; start + 5 + i * 13 < end; i++) {
    geo.push().move(start + 5 + i * 13, 1.68, -.52)
    text(geo, 'KEEP INSIDE', 0, 0, .01, .22, [.85, .82, .7], { ink: 1 })
    geo.pop()
  }
}

export function hatch(geo) { // the door at either end of the tube, lifted out of the way for a car
  geo.solid = false
  geo.set(PANEL, [.5, .53, .52], { rust: .5, grow: .1 }).slab(-.12, -1.1, -.55, .12, 3.6, 4.08, .02)
  geo.set(STEEL, [.8, .8, .78], { rust: .5, grow: .1 })
  for (const y of [-.7, .5, 1.7, 2.9]) geo.slab(-.24, y - .1, -.5, .24, y + .1, 4.04, .03)
  for (const z of [.6, 3]) geo.slab(-.2, -1, z - .09, .2, 3.5, z + .09, .02)
  for (let i = 0; i < 16; i++) {
    geo.set(PANEL, i & 1 ? [.1, .1, .1] : [1.3, .9, .18], { rust: .4, grow: 0 }).slab(-.13, -1.12, -.5 + i * .284, .13,
      -.86, -.5 + (i + 1) * .284, .003)
  }
}

// where tube() hangs them
export const lampsAlong = (from, to) => {
  const list = []
  for (let x = from + 2; x < to; x += 8) list.push([x, 2.8, .4])
  return list
}

export function rail(geo, from, to) { // the beam it rides on
  geo.solid = false
  geo.set(PANEL, [.42, .45, .45], { rust: .7, grow: .2 }).slab(from, -1.5, TRACK - .42, to, -1.1, TRACK + .42, .02)
    .slab(from, -1.1, TRACK - .16, to, -.86, TRACK + .16, .01)
  geo.set(STEEL, [1.3, 1.25, 1.2], { rust: .3, grow: 0 }).slab(from, -.86, TRACK - .2, to, -.82, TRACK + .2, .005)
  geo.set(STEEL, [.7, .5, .35], IRON)
  for (let x = from + .5; x < to; x += 1) {
    geo.slab(x - .08, -1.12, TRACK - .5, x + .08, -1.04, TRACK + .5, .008)
  }
}

// the shut gate of a stop he does not get off at: two leaves with a window each, light behind them, the name above
export function stopGate(geo, name) {
  geo.solid = false
  geo.set(CERAMIC, WHITE, SHELL).slab(8.9, -.03, 4.14, 11.1, 2.5, 4.18, .006)
  for (const x of [9.12, 10.12]) {
    geo.set(GLOW, [.16, .11, .06], { ...NONE, variant: 1 }).slab(x, SILL, 4.13, x + .76, HEAD, 4.145, .01)
  }
  geo.set(CERAMIC, TEAL, { ...CLEAN, variant: 4 }).slab(8.98, .7, 4.125, 11.02, .8, 4.14, .003)
  geo.set(RUBBER, [.3, .3, .3], NONE).slab(9.985, 0, 4.125, 10.015, 2.46, 4.14, .002)
  geo.push().move(10, 2.82, 4.05).rotY(Math.PI)
  text(geo, name, 0, 0, 0, .34, [.1, .5, .52], { ink: 2, width: 3 })
  geo.pop()
}

export function gate(geo, size) { // the car's own sliding door: white, two panes, a rubber edge
  const width = size.width / 2
  const height = size.height
  const shell = width - .004 // the rubber ends the leaf, not the white: level with each other they flicker
  geo.place({ rust: .2, grow: .12, grime: .28 })
  geo.set(CERAMIC, WHITE, SHELL).slab(-shell, 0, -.035, shell, SILL, .035, .012).slab(-shell, HEAD, -.035, shell,
    height, .035, .012)
  for (const x of [-shell, -.07, shell - .14]) geo.slab(x, SILL, -.035, x + .14, HEAD, .035, .012)
  geo.set(CERAMIC, TEAL, { ...CLEAN, variant: 4 }).slab(-shell, .7, -.038, shell, .8, .038, .003)
  geo.set(STEEL, [1.3, 1.3, 1.25], CLEAN)
  for (const side of [-1, 1]) {
    for (const x of [-.13, .13]) {
      geo.cyl([x, .95, side * .065], [x, 1.35, side * .065], .012, .012, 8).cyl([x, .97, 0], [x, .97, side * .065],
        .008, .008, 6)
        .cyl([x, 1.33, 0], [x, 1.33, side * .065], .008, .008, 6)
    }
  }
  geo.set(RUBBER, [.3, .3, .3], NONE)
  for (const x of [-width, width - .02]) geo.slab(x, 0, -.04, x + .02, height, .04, .004)
}
