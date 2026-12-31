// The guns, as they lie on a table, hang in an armoury and are held in his hand, and the hand itself. Muzzle towards
// -z, up is y, the top of the grip at the origin.
// Every part with a shape of its own is cut out of a side view: plate() takes the outline as [z, y] and gives it
// thickness and rounded edges.
import { MATERIAL, curve } from './geo.js'

const { STEEL, PANEL, RUBBER, TIMBER, FABRIC, PAPER, CERAMIC, GLOW } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const clear = { rust: 0, grow: 0, variant: 2 }

export const GUNS = {
  colt: { name: 'Old pistol', magSize: 8, damage: 44, gap: .27, spread: .008, kick: .046, noise: 27, reload: 1.35,
    muzzle: [.055, -.165], at: [.13, -.135, -.43], slide: .034, tilt: -.25, grip: [.0155, .022] },
  beretta: { name: 'Service pistol', magSize: 15, damage: 30, gap: .2, spread: .007, kick: .03, noise: 25, reload: 1.3,
    muzzle: [.0615, -.168], at: [.13, -.135, -.43], slide: .034, tilt: -.25, grip: [.0165, .024] },
  mac: { name: 'Machine pistol', big: 1, magSize: 32, damage: 14, gap: .063,
    /* 950 a minute: by feel (owner), the real one is faster */ slide: .045, spread: .042, kick: .017, noise: 31,
    reload: 1.8, auto: 1, muzzle: [.058, -.16], at: [.15, -.15, -.42], tilt: 0, grip: [.0165, .025] },
  mp7: { name: 'Submachine gun', big: 1, magSize: 30, damage: 19, gap: .0857, /* 700, by feel too */ pull: .055,
    spread: .018, kick: .011, noise: 30, reload: 2, auto: 1, muzzle: [.06, -.29], at: [.12, -.15, -.38], tilt: -.1,
    grip: [.017, .025] },
  crowbar: { name: 'Crowbar', magSize: 1, damage: 32, gap: .55, melee: 1.95, tilt: 0, grip: [.012, .012] }
}

// How a gun was finished and how it has aged: [steel, wear, what the grips are made of, their colour]
export const LOOK = {
  colt: [[[.4, .42, .48], .25, TIMBER, [.85, .42, .22]], [[1.15, 1.14, 1.08], .2, CERAMIC, [.92, .88, .72]], [[.5, .48,
    .42], .5, TIMBER, [.4, .24, .15]]],
  beretta: [[[.31, .32, .355], .15, RUBBER, [.4, .4, .42]], [[1.1, 1.1, 1.08], .15, RUBBER, [.35, .35, .36]], [[.43,
    .44, .39], .45, TIMBER, [.6, .33, .2]]],
  mac: [[[.35, .37, .37], .35, STEEL, [.34, .36, .36]], [[.48, .48, .41], .55, STEEL, [.5, .5, .42]], [[.3, .3, .33],
    .2, STEEL, [.3, .3, .33]]],
  mp7: [[[.3, .31, .33], .1, RUBBER, [.42, .43, .45]], [[.3, .31, .33], .1, RUBBER, [2.5, 2.1, 1.45]], [[.3, .31, .33],
    .2, RUBBER, [1.3, 1.5, 1.05]]],
  crowbar: [[]]
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]

const unit = v => {
  const distance = Math.hypot(...v) || 1
  return [v[0] / distance, v[1] / distance]
}

function ears(inner) { // cut a polygon that runs anticlockwise into triangles
  const INDICES = inner.map((_, i) => i)
  const out = []
  const area = (before, here, after) =>
    (here[0] - before[0]) * (after[1] - before[1]) - (here[1] - before[1]) * (after[0] - before[0])
  let guard = 400
  while (INDICES.length > 3 && guard--) {
    for (let i = 0; i < INDICES.length; i++) {
      const previous = INDICES[(i + INDICES.length - 1) % INDICES.length]
      const here = INDICES[i]
      const following = INDICES[(i + 1) % INDICES.length]
      if (area(inner[previous], inner[here], inner[following]) <= 1e-12) continue
      if (INDICES.some(corner =>
        corner !== previous && corner !== here && corner !== following &&
        area(inner[previous], inner[here], inner[corner]) >= 0 &&
        area(inner[here], inner[following], inner[corner]) >= 0 &&
        area(inner[following], inner[previous], inner[corner]) >= 0
      )) {
        continue
      }
      out.push([previous, here, following])
      INDICES.splice(i, 1)
      break
    }
  }
  out.push(INDICES)
  return out
}

// An edge that has been in and out of a holster for years: the finish is gone in places, and there it is bare and
// bright. geo.wear: how far that has gone
function rub(geo, corner, pos, x) {
  const wave = v => Math.sin(v)
  const count = .5 + .5 * wave(pos[0] * 210 + x * 900) * wave(pos[1] * 260 - x * 500 + 1.7) +
    .3 * wave(pos[0] * 610 + pos[1] * 480)
  const was = Math.max(0, Math.min(1, count * 1.5 - .75 + geo.wear)) * geo.wear
  for (let i = 0; i < 3; i++) {
    const after = geo.col[corner * 4 + i]
    geo.col[corner * 4 + i] = Math.min(255, Math.max(after, after + (72 - i * 2 - after) * was))
  }
}

// Lines of small print, too worn to read
function stamp(geo, x, y, z0, count, height) {
  let z = z0
  for (let i = 0; i < count; i++) {
    const sine = Math.abs(Math.sin(i * 12.9 + x * 700))
    const depth = .0008 + sine * .0012
    if (i % 6 !== 5) {
      geo.set(CERAMIC, [.5, .5, .48], clear).slab(x - .00012, y - height / 2, z, x + .00012,
        y + height / 2 * (sine > .6 ? .3 : 1), z + depth * .6, 0)
    }
    z += depth + .0012
  }
}

export function plate(geo, pts, halfWidth, bevel = .002, x = 0) {
  // outward normals
  let otherPts = pts
  let area = 0
  otherPts.forEach((pos, i) => {
    const normal = otherPts[(i + 1) % otherPts.length]
    area += pos[0] * normal[1] - normal[0] * pos[1]
  })
  if (area < 0) otherPts = [...otherPts].reverse()
  const ptCount = otherPts.length
  const edges = otherPts.map((pos, i) => {
    const next = unit(sub(otherPts[(i + 1) % ptCount], pos))
    return [next[1], -next[0]]
  })
  const face = (corner1, corner3, corner4, normalAt) => {
    const normal = [0, 1, 2].map(i => geo.pos[corner1 * 3 + i])
    const dir = [0, 1, 2].map(i => geo.pos[corner3 * 3 + i] - normal[i])
    const step = [0, 1, 2].map(i => geo.pos[corner4 * 3 + i] - normal[i])
    const corner = [dir[1] * step[2] - dir[2] * step[1], dir[2] * step[0] - dir[0] * step[2],
      dir[0] * step[1] - dir[1] * step[0]]
    const was = [0, 1, 2].map(i => geo.nor[normalAt * 4 + i])
    corner[0] * was[0] + corner[1] * was[1] + corner[2] * was[2] > 0
      ? geo.tri(corner1, corner3, corner4)
      : geo.tri(corner1, corner4, corner3)
  }
  if (geo.low) bevel = 0
  const inner = otherPts.map((pos, i) => {
    const u = edges[(i + ptCount - 1) % ptCount]
    const v = edges[i]
    const bend = 1 + Math.max(-.5, u[0] * v[0] + u[1] * v[1])
    return [pos[0] - (u[0] + v[0]) / bend * bevel, pos[1] - (u[1] + v[1]) / bend * bevel]
  })
  const triangles = ears(inner)
  const STEPS = 3
  for (const side of [-1, 1]) {
    const id = inner.map(pos =>
      geo.vertex([x + side * halfWidth, pos[1], pos[0]], [side, 0, 0], pos[0] * STEPS, pos[1] * STEPS)
    )
    for (const tint of triangles) face(id[tint[0]], id[tint[1]], id[tint[2]], id[tint[0]])
  }
  const soft = (i, j) => {
    const u = edges[i]
    const v = edges[(j + ptCount) % ptCount]
    return u[0] * v[0] + u[1] * v[1] > .7 ? unit([u[0] + v[0], u[1] + v[1]]) : u
  }
  for (let i = 0; i < ptCount; i++) {
    const j = (i + 1) % ptCount
    const before = otherPts[i]
    const there = otherPts[j]
    const normalA = soft(i, i - 1)
    const normalC = soft(i, i + 1)
    const away = Math.hypot(...sub(there, before))
    const count = bevel && geo.wear ? Math.max(1, Math.min(28, Math.round(away / .007))) : 1
    const rows = [[-halfWidth, inner, -.9], [-halfWidth + bevel, otherPts, 0], [halfWidth - bevel, otherPts, 0], [
      halfWidth,
      inner,
      .9
    ]].slice(bevel ? 0 : 1, bevel ? 4 : 3)
    const mix = (pos, normal, share) => [pos[0] + (normal[0] - pos[0]) * share, pos[1] + (normal[1] - pos[1]) * share]
    const row = rows.map(([farX, entries, slope]) =>
      Array.from({ length: count + 1 }, (_, innerI) => {
        const share = innerI / count
        const pos = mix(entries[i], entries[j], share)
        const normal = unit(mix(normalA, normalC, share))
        const distance = Math.hypot(1, slope)
        const corner = geo.vertex([x + farX, pos[1], pos[0]], [slope / distance, normal[1] / distance,
          normal[0] / distance], away * share * STEPS, farX * STEPS)
        if (count > 1 && !slope) rub(geo, corner, pos, farX)
        return corner
      })
    )
    for (let corner = 1; corner < row.length; corner++) {
      for (let index = 0; index < count; index++) {
        face(row[corner - 1][index], row[corner][index], row[corner][index + 1], row[corner][index])
        face(row[corner - 1][index], row[corner][index + 1], row[corner - 1][index + 1], row[corner][index])
      }
    }
  }
  return geo
}

const guard = (geo, outline, radius = .0026) => geo.tube(curve(outline.map(pos => [0, pos[1], pos[0]]), 14), radius, 6)

const SHAPE = {
  colt: {
    body: [[-.09, .04], [-.09, .027], [-.034, .022], [.002, .016], [.007, .0], [.028, -.088], [.066, -.094], [.05,
      -.02], [.055, .012], [.08, .03], [.078, .036], [.062, .04]],
    slide: [[-.15, .04], [-.15, .06], [-.144, .067], [.057, .067], [.062, .06], [.062, .04]]
  },
  beretta: {
    body: [[-.128, .041], [-.128, .028], [-.045, .023], [.0, .017], [.006, .0], [.024, -.088], [.03, -.096], [.068,
      -.1], [.053, -.02], [.055, .01], [.077, .027], [.076, .035], [.062, .041]],
    slide: [[-.152, .041], [-.152, .063], [-.146, .07], [-.136, .07], [-.128, .055], [-.022, .055], [-.012, .071], [
      .056,
      .071
    ], [.064, .063], [.064, .041]]
  },
  mac: { body: [[-.115, .034], [-.115, .083], [.108, .083], [.112, .079], [.112, .034]] },
  mp7: {
    body: [[-.225, .034], [-.225, .066], [-.2, .08], [.135, .08], [.142, .07], [.142, .034], [.07, .022], [-.05, .02], [
      -.075,
      .03
    ]]
  }
}

// The magazine by itself, where it sits in the gun. down: the way it comes out
// where the cases fly out; height of the sights and how far from the eye he holds them
export const MAG = { colt: { down: [0, -.96, .29], long: .11 }, beretta: { down: [0, -.96, .29], long: .115 },
  mac: { down: [0, -1, 0], long: .17 }, mp7: { down: [0, -.99, .1], long: .16 } }
export const PORT = { colt: [.013, .062, .003], beretta: [.012, .07, .0], mac: [.021, .062, -.01],
  mp7: [.024, .065, -.004] }
export const SIGHT = { colt: [.0735, -.4], beretta: [.0775, -.4], mac: [.1035, -.36], mp7: [.112, -.27] }

// fifty rounds wound up like a clock spring: a short neck, and the drum hanging under the grip
function drumGeo(geo, steel) {
  const clean = { rust: 0, grow: 0 }
  const paint = shade => geo.set(STEEL, steel.map(v => v * shade), clean)
  const rod = (before, here, radius0) => geo.cyl([before, -.196, .013], [here, -.196, .013], radius0, radius0, 26)
  const brass = y =>
    geo.set(STEEL, [1.9, 1.3, .55], clean).cyl([0, y, .0225], [0, y, .0065], .0045, .0045, 8).set(STEEL, [1.6, .8, .5],
      clean)
      .cyl([0, y, .0065], [0, y, -.001], .0044, .0018, 8)
  // the key it is wound with
  paint(.6).slab(-.0115, -.15, -.01, .0115, .01, .031, .002).slab(-.0145, -.16, -.014, .0145, -.142, .036, .002)
  paint(.5)
  rod(-.02, .02, .052)
  paint(.72)
  for (const side of [-1, 1]) {
    rod(side * .0195, side * .0225, .0485)
    rod(side * .022, side * .0245, .03)
  }
  paint(.34)
  for (const side of [-1, 1]) rod(side * .024, side * .0275, .012)
  paint(1)
  for (const side of [-1, 1]) {
    geo.slab(side * .0285 - .0015, -.1985, .003, side * .0285 + .0015, -.1935, .023, .0008)
  }
  paint(.42)
  for (let i = 0; i < 9; i++) {
    const before = -.5 + i * .5
    if (Math.sin(before) < .9) {
      geo.cyl([-.0185, -.196 + Math.sin(before) * .0522, .013 + Math.cos(before) * .0522], [.0185,
        -.196 + Math.sin(before) * .0522, .013 + Math.cos(before) * .0522], .0022, .0022, 6)
    }
  }
  brass(.0145)
}

export function magGeo(kind, geo, skin = 0, drum = 0) {
  if (drum) {
    const was = geo.solid
    geo.solid = false
    drumGeo(geo, LOOK[kind][skin % LOOK[kind].length][0])
    geo.solid = was
    return geo
  }
  const was = geo.solid
  geo.solid = false
  const steel = LOOK[kind][skin % LOOK[kind].length][0]
  const worn = { rust: .15, grow: 0 }
  const paint = shade => geo.set(STEEL, steel.map(v => v * shade), worn)
  const brass = (y, z) =>
    geo.set(STEEL, [1.9, 1.3, .55], CLEAN).cyl([0, y, z + .008], [0, y, z - .008], .0045, .0045, 8).set(STEEL, [1.6, .8,
      .5], CLEAN).cyl([0, y, z - .008], [0, y, z - .015], .0044, .0018, 8)
  if (kind === 'mac') {
    paint(.6).slab(-.012, -.158, -.0165, .012, .02, .0225, .002).slab(-.0138, -.166, -.019, .0138, -.157, .0255, .002)
    for (const side of [-1, 1]) {
      for (const z of [-.006, .012]) {
        paint(.34).slab(side * .012 - .0004, -.15, z - .0012, side * .012 + .0004, -.01, z + .0012, 0)
      }
    }
    brass(.0245, .003)
  } else if (kind === 'mp7') {
    paint(.6).slab(-.0115, -.15, -.01, .0115, .01, .031, .002).slab(-.0135, -.157, -.0125, .0135, -.149, .034, .002)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        paint(.3).slab(side * .0115 - .0004, -.136 + i * .02, .008, side * .0115 + .0004, -.132 + i * .02, .0125, 0)
      }
    }
    brass(.0145, .01)
  } else {
    const after = kind === 'colt'
    const y = after ? -.088 : -.093
    const z = after ? .029 : .0275
    paint(.55)
    plate(geo, [[.012, .012], [z + .004, y], [z + .031, y - .004], [.043, .012]], after ? .0078 : .0095, .001)
    paint(.4)
    plate(geo, [[z, y], [z + .001, y - .006], [z + .036, y - .01], [z + .035, y - .004]], after ? .0095 : .0125, .001)
    brass(.0165, .026)
  }
  geo.solid = was
  return geo
}

// part: 'slide' only what flies back when it fires, 'body' everything else, nothing: the whole gun
export function gunGeo(kind, geo, skin = 0, part) {
  const was = geo.solid
  geo.solid = false
  const [steel, wear, layer, gunTint] = LOOK[kind][skin % LOOK[kind].length]
  const aged = { rust: wear, grow: 0 }
  const body = part !== 'slide'
  const withSlide = part !== 'body'
  const paint = (shade = 1) => geo.set(STEEL, steel.map(v => v * (steel[0] > 1 && shade > 1 ? 1 : shade)), aged)
  const blued = shade => steel[0] > 1 ? paint() : geo.set(CERAMIC, steel.map(v => v * .28 * shade), clear)
  const frame = (scale = 1) =>
    steel[0] > 1
      ? geo.set(STEEL, steel.map(v => v * .82 * scale), aged)
      : geo.set(RUBBER, steel.map(v => v * .4 * scale), CLEAN)
  const dark = () => geo.set(RUBBER, [.12, .12, .13], CLEAN)
  const bright = () => geo.set(STEEL, [1.25, 1.24, 1.2], { rust: .1, grow: 0 })
  const few = geo.low
  const worn = geo.wear
  geo.wear = few ? 0 : [.75, .55, .95][skin % 3] * (kind === 'mp7' ? .45 : 1)
  if (kind === 'crowbar') { // held low on the bar, the hook up and forward
    // hexagonal bar stock. The paint is thick in the middle, darker where the hand goes, and off wherever it has been
    // used: at both ends, and in chips along the edges
    const red = [.62, .085, .05]
    const bare = [1.2, 1.2, 1.22]
    const radius = .0132
    const TURN = Math.PI / 6
    const outline = curve([[0, -.165, 0], [0, 0, 0], [0, .2, 0], [0, .4, 0], [0, .452, -.008], [0, .484, -.045], [0,
      .47, -.085]], few ? 16 : 54)
    const count = outline.length - 1
    const hash = v => {
      const cur = Math.sin(v * 127.1 + 3.3) * 43758.5
      return cur - Math.floor(cur)
    }
    const side = (i, point, scale = 1) => {
      const previous = outline[Math.max(0, i - 1)]
      const following = outline[Math.min(count, i + 1)]
      const slope = unit([following[1] - previous[1], following[2] - previous[2]])
      const cosine = Math.cos(point) * radius * scale
      const sine = Math.sin(point) * radius * scale
      return [outline[i][0] + cosine, outline[i][1] - slope[1] * sine, outline[i][2] + slope[0] * sine]
    }
    const wear = (i, step) => {
      const wear = Math.max(0, 1 - i / count * 9) + Math.max(0, (i / count - .84) * 6)
      return Math.max(0, Math.min(1, wear + (hash(i * 7 + step * 31) - .84) * 3))
    }
    const tone = i => (1 - .38 * Math.max(0, 1 - Math.abs(outline[i][1] - .02) / .11)) * (.9 + .2 * hash(i + .5))
    for (let hand = 0; hand < 6; hand++) {
      const angle = TURN + hand * Math.PI / 3
      const nextAngle = angle + Math.PI / 3
      const middle = (angle + nextAngle) / 2
      const innerEdge = .13
      for (const [u, v, edge] of [[angle + innerEdge, nextAngle - innerEdge, 0], [nextAngle - innerEdge,
        nextAngle + innerEdge, 1]])
      {
        geo.set(PANEL, red, { rust: .34, grow: 0 })
        const id = outline.map((_, i) =>
          [u, v].map((angle, index) => {
            const pos = side(i, angle, edge ? 1.0 : 1.0)
            const normal = side(i, edge ? angle : middle, 1)
            const lay = outline[i]
            const distance = Math.hypot(normal[0] - lay[0], normal[1] - lay[1], normal[2] - lay[2])
            const was = wear(i, edge ? hand : hand + .5) * (edge ? 1 : .8)
            const shade = tone(i)
            const vertex = geo.vertex(pos, [(normal[0] - lay[0]) / distance, (normal[1] - lay[1]) / distance,
              (normal[2] - lay[2]) / distance], index * .012 + hand * .1, outline[i][1] * 3)
            for (let y = 0; y < 3; y++) {
              geo.col[vertex * 4 + y] = Math.min(255, (red[y] * shade * (1 - was) + (.62 - y * .03) * was) * 63.75)
            }
            return vertex
          })
        )
        for (let i = 0; i < count; i++) {
          geo.tri(id[i][0], id[i + 1][0], id[i + 1][1])
          geo.tri(id[i][0], id[i + 1][1], id[i][1])
        }
      }
    }
    geo.set(STEEL, bare, { rust: .3, grow: 0 }).tube([outline[count], [0, .452, -.103], [0, .425, -.12]], share =>
      .0128 - share * .002, 8, true)
    for (const side of [-1, 1]) {
      geo.push().move(side * .009, .42, -.122).rotX(.5).slab(-.007, -.03, -.004, .007, .012, .004, .002).pop()
    }
    geo.set(STEEL, bare, { rust: .3, grow: 0 }).push().move(0, -.16, 0).rotX(-.28).slab(-.017, -.055, -.004, .017, .004,
      .005, .002).pop()
  } else if (kind === 'colt') {
    if (withSlide) {
      paint()
      plate(geo, SHAPE.colt.slide, .0118, .0035)
      bright().cyl([0, .055, -.156], [0, .055, -.149], .0088, .0088, 18).cyl([0, .055, -.158], [0, .055, -.15], .0066,
        .0066, 16)
      dark().cyl([0, .055, -.1586], [0, .055, -.157], .0047, .0047, 14)
      geo.cyl([0, .0435, -.1508], [0, .0435, -.149], .0058, .0058, 12)
      dark().slab(.004, .053, -.022, .0121, .0674, .028, .001)
      bright().slab(.003, .054, -.02, .0112, .0655, .026, .002)
      paint()
      if (!few) {
        for (let i = 0; i < 9; i++) {
          for (const side of [-1, 1]) {
            geo.set(STEEL, steel.map(v => v * .4), CLEAN).push().move(side * .0118, .053, .032 + i * .003).rotX(.18)
              .slab(
                -.0003,
                -.0095,
                -.0005,
                .0003,
                .0095,
                .0005,
                0
              ).pop()
          }
        }
      }
      paint().slab(-.0016, .066, -.14, .0016, .0705, -.133, .0006)
      for (const side of [-1, 1]) {
        geo.slab(side > 0 ? .0018 : -.007, .066, .046, side > 0 ? .007 : -.0018, .0725, .054, .0008)
      }
    }
    // hammer, grip safety
    if (body) {
      paint()
      frame()
      plate(geo, SHAPE.colt.body, .0102, .0025)
      paint()
      guard(geo, [[-.036, .024], [-.04, .008], [-.03, -.006], [-.008, -.008], [.006, .002]])
      bright()
      plate(geo, [[-.012, .018], [-.017, .004], [-.013, -.001], [-.007, .003], [-.004, .018]], .0032, .001)
      paint()
      plate(geo, [[.066, .042], [.063, .058], [.073, .066], [.079, .063], [.071, .057], [.074, .042]], .0038, .001)
      plate(geo, [[.05, -.004], [.066, .02], [.084, .032], [.084, .036], [.07, .034], [.056, .012]], .0075, .0015)
      geo.set(layer, gunTint, { rust: .1, grow: 0, variant: layer === CERAMIC ? 2 : 0 })
      plate(geo, [[.012, .004], [.0285, -.08], [.058, -.085], [.044, -.018], [.047, .006]], .0152, .0035)
      bright()
      for (const side of [-1, 1]) {
        for (const [z, y] of [[.03, -.004], [.046, -.074]]) {
          geo.cyl([side * .0146, y, z], [side * .0158, y, z], .0032, .003, 10)
        }
      }
      paint()
      plate(geo, [[-.01, .034], [-.01, .041], [.03, .041], [.034, .036], [.012, .033]], .0014, .0005, -.0114)
      plate(geo, [[.045, .033], [.04, .042], [.056, .042], [.06, .034]], .0016, .0005, -.0114)
      bright().cyl([-.0102, .012, .013], [-.0128, .012, .013], .0034, .003, 10)
      geo.set(STEEL, steel.map(v => v * .7), aged).slab(-.009, -.0985, .029, .009, -.09, .066, .002)
    }
  } else if (kind === 'beretta') { // the slide is open on top: two rails with the barrel lying between them, and a block at each end
    if (withSlide) {
      paint(.9)
      plate(geo, [[-.152, .041], [-.152, .0535], [.064, .0535], [.064, .041]], .0133, .002)
      for (const side of [-1, 1]) {
        plate(geo, [[-.14, .052], [-.137, .0605], [-.03, .0625], [-.018, .0685], [-.012, .052]], .0023, .001,
          side * .0111)
      }
      paint()
      plate(geo, [[-.153, .044], [-.153, .065], [-.147, .0716], [-.137, .0716], [-.131, .061], [-.129, .044]], .0135,
        .0042)
      plate(geo, [[-.024, .046], [-.02, .0605], [-.011, .0712], [.054, .0712], [.0635, .0635], [.0635, .046]], .0136,
        .0046)
      if (!few) {
        for (let i = 0; i < 9; i++) {
          for (const side of [-1, 1]) {
            geo.push().move(side * .0137, .0545, .0335 + i * .0029).rotX(.12).set(RUBBER, [.07, .07, .075], CLEAN).slab(
              -.0005,
              -.0095,
              -.00055,
              .0005,
              .0095,
              .00055,
              0
            ).pop()
          }
        }
      }
      // the port, and what is stamped in the side
      dark().slab(.0045, .0585, -.0165, .0141, .0705, .0125, .001)
      paint(.8).slab(.004, .0592, -.015, .0131, .0672, .0115, .0012)
      if (!few) stamp(geo, -.0137, .0535, -.118, 15, .0021)
      paint().slab(-.0016, .069, -.147, .0016, .0748, -.139, .0006)
      for (const side of [-1, 1]) {
        geo.slab(side > 0 ? .0019 : -.0076, .07, .046, side > 0 ? .0076 : -.0019, .0762, .054, .0008)
      }
      geo.set(CERAMIC, [.92, .9, .82], clear).cyl([0, .073, -.1392], [0, .073, -.1387], .0011, .0011, 8)
      for (const side of [-1, 1]) {
        geo.cyl([side * .0047, .0732, .0538], [side * .0047, .0732, .0543], .0011, .0011, 8)
      }
      paint(.85).cyl([-.0163, .0605, .0245], [.0163, .0605, .0245], .0056, .0056, 16)
      for (const side of [-1, 1]) {
        plate(geo, [[.0245, .055], [.0215, .0655], [.029, .0662], [.0435, .0608], [.044, .0568]], .0016, .0007,
          side * .0158)
      }
      geo.set(CERAMIC, [.9, .06, .04], clear).cyl([-.0139, .0685, .0335], [-.0143, .0685, .0335], .0016, .0016, 8)
    }
    if (body) {
      blued(1.3)
      geo.cyl([0, .0615, -.1655], [0, .0615, .0], .0074, .0074, 24).cyl([0, .0615, -.168], [0, .0615, -.1655], .0066,
        .0074, 24)
      dark().cyl([0, .0615, -.1686], [0, .0615, -.1675], .0047, .0047, 14)
      paint().cyl([0, .0452, -.1545], [0, .0452, -.14], .0048, .0048, 14)
      frame()
      plate(geo, SHAPE.beretta.body, .0124, .0034)
      guard(geo, [[-.05, .025], [-.059, .0135], [-.0605, .004], [-.054, -.004], [-.03, -.0075], [.004, -.004]], .0031)
      bright()
      plate(geo, [[-.018, .02], [-.027, .005], [-.021, -.002], [-.014, .004], [-.008, .02]], .0034, .0014)
      paint(1.1).tube(
        Array.from({ length: 15 },
          (_, i) => [0, .0635 + Math.cos(i * .4488) * .0056, .0745 + Math.sin(i * .4488) * .0056]),
        .0025,
        8
      ).slab(-.003, .044, .066, .003, .06, .0745, .001)
      paint()
      plate(geo, [[-.012, .033], [-.013, .0395], [.022, .0405], [.027, .0355], [.01, .0335]], .0015, .0006, -.0137)
      for (const side of [-1, 1]) {
        geo.cyl([side * .0122, .0335, -.052], [side * .0139, .0335, -.052], .0034, .0032, 12)
      }
      geo.slab(-.0148, .0315, -.053, -.0136, .0355, -.043, .0006)
      const FAINT = gunTint.map(v => v * .85)
      geo.set(layer, FAINT, { rust: .05, grow: 0 })
      for (const side of [-1, 1]) {
        plate(geo, [[.0125, .006], [.0275, -.084], [.0595, -.089], [.0455, -.022], [.0465, .008]], .0034, .0024,
          side * .0138)
      }
      if (!few) {
        for (const leftRight of [-1, 1]) {
          for (const side of [-1, 1]) {
            for (let i = 0; i < 9; i++) {
              geo.set(layer, gunTint.map(v => v * .42), CLEAN).push().move(leftRight * .0171, -.012 - i * .0083,
                .0305 + i * .0017).rotX(
                  side * .55 - .1
                ).slab(-.0003, -.0005, -.0112, .0003, .0005, .0112, 0).pop()
            }
          }
        }
      }
      for (const side of [-1, 1]) {
        geo.set(CERAMIC, [.1, .1, .105], clear).cyl([side * .0168, -.034, .0375], [side * .0177, -.034, .0375], .0062,
          .006, 18)
        paint(1.5).cyl([side * .0168, -.034, .0375], [side * .01785, -.034, .0375], .0042, .004, 3)
        for (const [z, y] of [[.029, -.003], [.0475, -.077]]) {
          paint(1.4).cyl([side * .0165, y, z], [side * .0178, y, z], .0031, .0028, 12)
          dark().slab(side * .01782 - .0002, y - .0024, z - .0004, side * .01782 + .0002, y + .0024, z + .0004, 0)
        }
      }
      // ribs on the front of the grip
      if (!few) {
        for (let i = 0; i < 9; i++) {
          frame(.6).push().move(0, -.022 - i * .0065, .0095 + i * .00155).slab(-.0085, -.0006, -.0006, .0085, .0006,
            .0008, 0).pop()
        }
      }
      geo.set(CERAMIC, [.1, .1, .11], clear).slab(-.0112, -.108, .026, .0112, -.097, .073, .003)
      paint().tube(
        Array.from({ length: 9 },
          (_, i) => [0, -.103 - Math.sin(i * .3927) * .009, .07 - Math.cos(i * .3927) * .007 + .004]),
        .0014,
        6
      )
    }
  } else if (kind === 'mac') { // a steel box with a pipe in it
    // the knob on top, which goes back and forth with the bolt
    if (withSlide) {
      paint().cyl([0, .082, -.042], [0, .094, -.042], .006, .006, 14).cyl([0, .094, -.042], [0, .1, -.042], .0095,
        .0085, 16)
    }
    if (body) {
      paint()
      frame(1.3)
      plate(geo, SHAPE.mac.body, .0195, .0035)
      paint()
      paint(.85).slab(-.0202, .034, -.114, .0202, .054, .111, .002)
      for (const z of [-.1, .098]) {
        for (const side of [-1, 1]) {
          bright().cyl([side * .0195, .044, z], [side * .0213, .044, z], .003, .003, 8)
        }
      }
      paint().cyl([0, .058, -.152], [0, .058, -.113], .0098, .0098, 16)
      if (!few) {
        for (let i = 0; i < 9; i++) {
          geo.cyl([0, .058, -.15 + i * .0036], [0, .058, -.1485 + i * .0036], .0108, .0108, 14)
        }
      }
      dark().cyl([0, .058, -.1528], [0, .058, -.151], .0058, .0058, 14)
      dark().slab(.0125, .058, -.03, .0199, .077, .028, .001)
      bright().slab(.012, .06, -.026, .0193, .075, .02, .002)
      dark().slab(-.0035, .0828, -.075, .0035, .0838, .05, 0)
      paint()
      plate(geo, [[-.112, .083], [-.112, .094], [-.106, .098], [-.1, .083]], .0016, .0005)
      for (const side of [-1, 1]) {
        plate(geo, [[.09, .083], [.092, .097], [.1, .097], [.104, .083]], .0014, .0005, side * .008)
      }
      geo.slab(-.009, .083, .096, .009, .0935, .0985, .0005)
      paint(.8)
      plate(geo, [[-.022, .034], [-.022, -.06], [-.018, -.064], [.028, -.064], [.03, -.058], [.03, .034]], .0155, .003)
      if (!few) {
        for (let i = 0; i < 8; i++) {
          for (const side of [-1, 1]) {
            paint(.5).slab(side * .0155 - .0005, -.05 + i * .009, -.016, side * .0155 + .0005, -.0465 + i * .009, .025,
              0)
          }
        }
      }
      paint()
      guard(geo, [[-.068, .036], [-.072, .012], [-.062, -.003], [-.034, -.004], [-.021, .0]])
      plate(geo, [[-.042, .036], [-.048, .012], [-.042, .008], [-.037, .014], [-.032, .036]], .003, .001)
      // wire stock pushed in, a loop of webbing to hold on to
      for (const side of [-1, 1]) {
        geo.tube(
          curve([[side * .012, .042, .1], [side * .012, .042, .128], [side * .013, .038, .136], [side * .013, -.004,
            .139]], 12),
          .0024,
          6
        )
      }
      geo.cyl([-.014, -.004, .139], [.014, -.004, .139], .0026, .0026, 7)
      geo.set(FABRIC, [.34, .36, .26], CLEAN)
      geo.tube(
        curve([[0, .034, -.108], [.006, .004, -.116], [.004, -.04, -.108], [-.004, -.04, -.098], [-.006, .0, -.092], [0,
          .034, -.1]], 16),
        .0032,
        6
      )
    }
  } else { // mostly plastic
    // the handle he cocks it with
    if (withSlide) {
      paint().slab(-.012, .083, .128, .012, .0905, .15, .002).slab(-.019, .0835, .14, .019, .09, .15, .002)
    }
    if (body) {
      const metal = () => geo.set(layer, gunTint, { rust: .08, grow: 0 })
      metal()
      plate(geo, SHAPE.mp7.body, .021, .005)
      plate(geo, [[-.02, .024], [-.012, -.08], [.036, -.086], [.034, -.02], [.05, .012], [.056, .026]], .0165, .005)
      metal()
      geo.slab(-.0225, .046, -.21, .0225, .052, .128, .0015)
      paint().slab(-.0118, .079, -.2, .0118, .0855, .126, .001)
      for (let i = 0; i < (few ? 0 : 26); i++) {
        paint(1.15).slab(-.0108, .0855, -.197 + i * .0124, .0108, .0888, -.1905 + i * .0124, .0004)
      }
      paint().cyl([0, .06, -.262], [0, .06, -.22], .0082, .0082, 14).cyl([0, .06, -.285], [0, .06, -.25], .0112, .0112,
        16)
      for (let i = 0; i < 4; i++) {
        for (const side of [-1, 1]) {
          dark().slab(side * .0108 - .001, .057, -.281 + i * .0075, side * .0108 + .001, .063, -.277 + i * .0075, 0)
        }
      }
      dark().cyl([0, .06, -.2857], [0, .06, -.284], .0062, .0062, 14).slab(.016, .056, -.03, .0214, .073, .022, .001)
      metal()
      plate(geo, [[-.186, .036], [-.182, -.052], [-.176, -.058], [-.158, -.058], [-.152, -.05], [-.144, .036]], .0135,
        .005)
      if (!few) {
        for (let i = 0; i < 6; i++) {
          geo.set(layer, gunTint.map(v => v * .7), CLEAN).slab(-.0142, -.044 + i * .011, -.176, .0142, -.041 + i * .011,
            -.158, .0005)
        }
      }
      metal()
      guard(geo, [[-.074, .032], [-.078, .012], [-.066, -.004], [-.034, -.006], [-.018, .0]], .0032)
      paint(.8)
      plate(geo, [[-.04, .024], [-.048, .004], [-.042, .0], [-.036, .005], [-.03, .024]], .0034, .001)
      for (const side of [-1, 1]) {
        geo.cyl([side * .013, .056, .1], [side * .013, .056, .165], .0034, .0034, 8)
      }
      metal()
      plate(geo, [[.158, .078], [.176, .078], [.18, .06], [.178, -.012], [.17, -.018], [.16, .02]], .0165, .005)
      paint().cyl([-.024, .03, .012], [.024, .03, .012], .005, .005, 10).slab(-.0265, .026, -.004, -.0225, .033, .013,
        .001)
      // a red dot sight: a short tube with glass at both ends
      paint().slab(-.012, .0885, -.045, .012, .096, .012, .002)
      geo.set(RUBBER, [.3, .31, .33], CLEAN).cyl([0, .112, -.044], [0, .112, .012], .0185, .0185, 24, false)
      geo.sheet(24, 1, (u, v) => {
        const angle = u * Math.PI * 2
        return [Math.cos(angle) * .0162, .112 + Math.sin(angle) * .0162, .013 - v * .058]
      })
      for (const [z, radius] of [[-.044, .0024], [.012, .0024], [-.03, .0012], [-.004, .0012]]) {
        geo.push().move(0, .112, z).tube(
          Array.from({ length: 29 }, (_, i) => [Math.cos(i * .2244) * .0175, Math.sin(i * .2244) * .0175, 0]),
          radius,
          6
        ).pop()
      }
      paint().cyl([.016, .113, -.012], [.024, .113, -.012], .006, .0055, 12)
      geo.set(GLOW, [1, .06, .03], { variant: 1, ...CLEAN }).cyl([0, .112, -.04], [0, .112, -.0398], .00055, .00055, 6)
    }
  }
  geo.wear = worn
  geo.solid = was
  if (!part && kind !== 'crowbar') magGeo(kind, geo, skin)
  return geo
}

export function shadow(geo, kind) { // the painted outline where one used to hang
  if (kind === 'crowbar') return
  const shape = SHAPE[kind]
  plate(geo, shape.body, .0006, 0)
  if (shape.slide) plate(geo, shape.slide, .0006, 0)
  if (kind === 'mac') {
    plate(geo, [[-.022, .034], [-.018, -.162], [.024, -.162], [.03, .034]], .0006, 0)
  }
  if (kind === 'mp7') {
    plate(geo, [[-.02, .024], [-.012, -.152], [.034, -.152], [.056, .026]], .0006, 0)
    plate(geo, [[-.186, .036], [-.18, -.056], [-.154, -.056], [-.144, .036]], .0006, 0)
  }
}

// A hand round something upright, in the frame of the grip: w and d are half its width and depth, m -1 makes it a left
// hand. It wears a leather work glove with the
// fingertips cut off, and the sleeve of the suit he woke up in. arm: where the elbow is
// small things need a finer weave
const SKIN = [.6, .335, .235]
const GLOVE = [2.5, 1.5, .9]

const fine = (geo, scale, draw) => {
  const vertexCount = geo.vertexCount
  draw()
  for (let i = vertexCount * 2; i < geo.vertexCount * 2; i++) geo.uv[i] *= scale
}

// only: 'hand' or 'arm', when the wrist has to bend
export function hand(geo,
  { width: wide, depth: deep, m: mirror = 1, trigger, arm = [.1, -.16, .42], y0 = 0, close = 0, only })
{
  const was = geo.solid
  geo.solid = false
  const low = geo.low
  const ring = low ? 6 : 11
  const at = (x, y, z) => [mirror * x, y + y0, z]
  const leather = (shade = 1) => geo.set(RUBBER, GLOVE.map(v => v * shade), { rust: .12, grow: 0 })
  const skin = (shade = 1) =>
    geo.set(PAPER, SKIN.map((v, i) => v * (i ? shade : Math.sqrt(shade))), { rust: 0, grow: 0, variant: 99 })
  // rows: middle x y z, half thickness, half height, and which way the thickness points (x, z)
  const loft = (rows, stepsU = 18) =>
    geo.sheet(stepsU, rows.length * (low ? 1 : 3), (u, v) => {
      const innerAt = Math.min(rows.length - 1.0001, v * (rows.length - 1))
      const i = innerAt | 0
      const share = innerAt - i
      const at = j => rows[Math.max(0, Math.min(rows.length - 1, j))]
      const lengthAt = what => {
        const before = at(i - 1)[what]
        const here = at(i)[what]
        const next = at(i + 1)[what]
        const afterNext = at(i + 2)[what]
        return .5 *
          (2 * here + (next - before) * share + (2 * before - 5 * here + 4 * next - afterNext) * share * share +
            (3 * here - before - 3 * next + afterNext) * share * share * share)
      }
      const angle = -mirror * u * Math.PI * 2
      const cosine = Math.cos(angle)
      const sine = Math.sin(angle)
      const squarer = cosine => Math.sign(cosine) * Math.pow(Math.abs(cosine), .8)
      return [mirror * lengthAt(0) + mirror * (squarer(cosine) * lengthAt(3)) * lengthAt(5) + 0,
        y0 + lengthAt(1) + squarer(sine) * lengthAt(4), lengthAt(2) + squarer(cosine) * lengthAt(3) * lengthAt(6)]
    }, 1)
  const finger = (path, radiusX, split, nail) => {
    const line = curve(path, low ? 7 : 16)
    const count = line.length - 1
    const splitAt = Math.round(count * split)
    const at = share => radiusX * (1 - .2 * share + .1 * Math.max(0, 1 - Math.abs(share - .46) * 7))
    leather().tube(line.slice(0, splitAt + 1), share => at(share * split) + .0013, ring)
    leather(.7).tube(line.slice(splitAt - 1, splitAt + 1), () => at(split) + .0028, ring)
    skin().tube(line.slice(splitAt - 1), share => at(split + share * (1 - split)), ring)
    const end = line[count]
    skin(.96).blob(end[0], end[1], end[2], radiusX * .8, radiusX * .8, radiusX * .8, low ? 6 : 10, 0)
    if (!low && nail) {
      const shade = line[count - 1]
      const normal = [0, 1, 2].map(i => (end[i] - shade[i]) * .5)
      const distance = Math.hypot(...normal) || 1
      geo.set(PAPER, [SKIN[0] * 1.16, SKIN[1] * 1.22, SKIN[2] * 1.3], { rust: 0, grow: 0, variant: 99 }).blob(
        end[0] - mirror * radiusX * .5 + normal[0] / distance * .001,
        end[1],
        end[2] + normal[2] / distance * .001,
        radiusX * .42,
        radiusX * .55,
        radiusX * .74,
        9,
        0
      )
    }
    return [line[count - 1], end]
  }
  const width = wide + .0085 - close
  const front = deep + .0085 - close
  const RADII = [.0094, .0093, .0088, .0076]
  if (only !== 'arm') {
    for (let i = trigger ? 1 : 0; i < 4; i++) {
      const y = -.004 - i * .0195
      const radiusX = RADII[i]
      const depth = i === 3 ? .006 : 0
      finger([at(width + .006, y, front * .55), at(width + .005, y - .001, -front * .45),
        at(width * .62, y - .002, -front - .004), at(-width * .35, y - .002, -front - .003),
        at(-width - .001, y - .001, -front * .45 + depth), at(-width - .002, y, front * .2 + depth)], radiusX, .52, 1)
    }
    if (trigger) {
      finger([at(width + .006, .0, front * .4), at(width + .003, .012, -front - .004),
        at(width * .8, .016, -front - .024), at(.004, .012, trigger - .002), at(-.006, .01, trigger)], RADII[0], .5)
    }
    // the back of the hand, from the knuckles to the wrist
    leather()
    loft([[width + .003, -.031, -front * .55, .001, .03, 1, 0], [width + .0045, -.031, -front * .42, .009, .04, 1, 0], [
      width + .005,
      -.031,
      front * .4,
      .0125,
      .0425,
      1,
      .1
    ], [width + .001, -.032, front + .012, .0165, .0405, .92, .4], [width - .012, -.036, front + .036, .0185, .034, .86,
      .5], [width - .02, -.043, front + .058, .0205, .0275, .88, .46], [width - .022, -.05, front + .074, .0225, .026,
      .9, .4]], 20)
    for (let i = trigger ? 1 : 0; i < 4; i++) {
      leather(1.05).blob(mirror * (width + .0095), y0 - .003 - i * .0195, -front * .42, .0065, .0088, .0105,
        low ? 6 : 10, 0)
    }
    // the ball of the thumb behind the grip
    leather().blob(mirror * (wide * .3), y0 - .02, front + .0095, .0165, .032, .0145, low ? 7 : 14, 0)
    // and the heel of the hand, which covers the rest of its back
    if (trigger) {
      leather(.96).blob(mirror * (wide * .45), y0 - .053, front + .0085, .0172, .033, .0135, low ? 7 : 14, 0)
    }
    const thumb = finger([at(width * .75, -.012, front + .017), at(.002, .006, front + .015),
      at(-width - .003, .011, front * .55), at(-width - .0055, .013, -front * .45),
      at(-width - .004, .013, -front - .012)], .0112, .56)
    skin(1.12).blob(thumb[1][0] - mirror * .0052, thumb[1][1], thumb[1][2] + .001, .0035, .0052, .0068, low ? 5 : 9, 0)
  }
  // strap at the wrist, sleeve, and its rolled edge
  const wrist = [width - .022, -.05, front + .074]
  const elbow = arm
  const pointAt =
    share => [mirror * (wrist[0] + (elbow[0] - wrist[0]) * share), y0 + wrist[1] + (elbow[1] - wrist[1]) * share,
      wrist[2] + (elbow[2] - wrist[2]) * share]
  if (only !== 'arm') {
    leather(.8).tube(only ? [pointAt(-.03), pointAt(0), pointAt(.022)] : [pointAt(-.02), pointAt(.03), pointAt(.08)],
      only ? share => .0262 + share * .0022 : .0268, low ? 9 : 18)
  }
  if (only !== 'arm') {
    geo.set(STEEL, [1.2, 1.1, .85], { rust: .2, grow: 0 }).blob(pointAt(.03)[0] + mirror * .025, pointAt(.03)[1] + .008,
      pointAt(.03)[2], .004, .005, .006, 8, 0)
  }
  if (only === 'hand') {
    geo.solid = was
    return geo
  }
  skin()
  if (only) geo.blob(...pointAt(0), .0245, .0245, .0245, low ? 8 : 18, 0)
  geo.tube([pointAt(only ? 0 : -.04), pointAt(.14)], .0235, low ? 9 : 16)
  const center = [.42, .5, .55]
  fine(geo, 4, () => {
    geo.set(FABRIC, center, { rust: .1, grow: 0 }).tube(
      Array.from({ length: low ? 9 : 26 }, (_, i, count = low ? 8 : 25) => pointAt(.1 + i / count * .95)),
      share =>
        .031 + share * .02 + Math.sin(share * 46 + Math.sin(share * 17) * 2) * .0013 * (1 - share * .5) +
        (share < .05 ? .002 : 0),
      low ? 10 : 22
    )
    geo.set(FABRIC, center.map(v => v * .8), { rust: .1, grow: 0 }).tube([pointAt(.092), pointAt(.104), pointAt(.15)],
      tint => .036, low ? 10 : 20)
    geo.set(FABRIC, [.75, .3, .12], { rust: .1, grow: 0 }).tube([pointAt(.158), pointAt(.17)], .0342, low ? 10 : 20)
  })
  geo.solid = was
  return geo
}

// Gun and hand, the way he carries it
// of the hand on the crowbar, seen from the grip
export const WRIST = [-.0015, -.015, .0945]
export const ELBOW = [.03, -.165, .36]

export function held(kind, geo, only) {
  const gun = GUNS[kind]
  const [width, depth] = gun.grip
  geo.push()
  if (kind === 'crowbar') {
    geo.move(0, .035, 0)
    hand(geo, { width, depth, arm: [.03, -.2, .36], only })
  } else {
    const z = { colt: .031, beretta: .031, mac: .004, mp7: .014 }[kind]
    const y = { colt: .008, beretta: .008, mac: .016, mp7: .012 }[kind]
    geo.move(0, y, z).rotX(gun.tilt)
    hand(geo, { width, depth, trigger: { colt: -.046, beretta: -.052, mac: -.05, mp7: -.058 }[kind],
      arm: [.07, -.2, .4] })
  }
  geo.pop()
  return geo
}

// The left hand: under the barrel of the big ones, and what loads all of them. fore: where it rests; foot: the lower
// end of the magazine; well: the lower end of the grip; bolt: what it pulls
export const LEFT = {
  colt: { foot: [0, -.099, .045], well: -.099, bolt: [0, .052, .036] },
  beretta: { foot: [0, -.104, .0455], well: -.106, bolt: [0, .055, .036] },
  mac: { fore: [0, -.002, -.105], foot: [0, -.166, .003], well: -.064, bolt: [0, .097, -.042] },
  mp7: { fore: [0, .022, -.166], foot: [0, -.157, .01], well: -.086, bolt: [0, .087, .14] }
}

export const left = (kind, geo) =>
  hand(geo, { m: -1,
    ...{ colt: { width: .011, depth: .0165, arm: [.12, -.13, .48] },
      beretta: { width: .0125, depth: .017, arm: [.12, -.13, .48] },
      mac: { width: .009, depth: .013, arm: [.18, -.17, .5] },
      mp7: { width: .0135, depth: .017, arm: [.17, -.19, .5] } }[kind] }) && geo

// What hangs along the walls of an armoury. Origin at the foot of the wall, z out into the room
const DRAB = [.42, .47, .36]
const WORN = { rust: .3, grow: .12 }

// text, body and the props' own surface are handed in, so this file stays free of the big ones
const ARM = {
  // a board with a painted outline for every gun, a shutter above it, drawers below
  rack(site, text) {
    const { geo, dice } = site
    const was = geo.solid
    geo.push().move(0, 0, .12)
    geo.solid = true
    geo.set(PANEL, DRAB, WORN).slab(-1.42, .6, -.12, 1.42, 2.3, .02, .01)
    geo.set(PANEL, [.5, .53, .5], WORN).slab(-1.4, .66, .02, 1.4, 2.12, .06, .01)
    geo.solid = false
    geo.set(STEEL, [.55, .56, .56], WORN)
    for (const x of [-1.42, 1.42]) geo.slab(x - .03, .6, .01, x + .03, 2.16, .3, .008)
    geo.set(PANEL, DRAB, WORN).slab(-1.47, 2.12, .01, 1.47, 2.38, .32, .02)
    const shutter = dice.between(.02, .22)
    for (let i = 0; i < shutter / .045; i++) {
      geo.set(STEEL, [.8, .8, .78], WORN).slab(-1.39, 2.12 - i * .045 - .043, .262, 1.39, 2.12 - i * .045, .275, .006)
    }
    text(geo, ['WATCH 1', 'WATCH 2', 'WATCH 3', 'RESERVE'][(site.boards = (site.boards ?? -1) + 1) % 4], 0, 2.25, .322,
      .085, [
      .8,
      .78,
      .66
    ], { ink: 1, width: .7 })
    const variant = site.lampState(.8)
    if (variant && !site.board) {
      site.board = 1
      site.lamp([0, 1.95, .55], [.42, .47, .48], variant, 4)
    }
    geo.set(MATERIAL.LAMP, variant ? [.8, .92, 1] : [.1, .1, .1], { variant }).slab(-1.2, 2.095, .1, 1.2, 2.119, .13,
      .004)
    let number = dice.whole(1, 60)
    for (const [y, kinds, amount] of [[1.72, ['mp7', 'mac'], .56], [1.32, ['mac', 'mp7'], .56], [.9, ['beretta',
      'colt'], .4]])
    {
      const count = Math.floor(2.7 / amount)
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * amount
        const kind = kinds[y < 1 ? +(i > 3) : 0]
        const there = dice.chance(.3)
        const missing = dice.whole(0, 2)
        const tag = dice.chance(.5)
        const turnedAt = z => geo.push().move(x, y, z).rotY(Math.PI / 2)
        geo.set(PAPER, [.13, .19, .18], clear)
        turnedAt(.0612)
        shadow(geo, kind)
        geo.pop()
        geo.set(STEEL, [1.1, 1.1, 1.05], WORN)
        for (const place of [-.03, .05]) {
          geo.cyl([x + place, y + .026, .06], [x + place, y + .026, .115], .0045, .0045, 7).cyl([x + place, y + .026,
            .113], [x + place, y + .036, .117], .0045, .003, 6)
        }
        geo.set(PANEL, [.95, .78, .24], WORN).slab(x - .035, y + .128, .06, x + .035, y + .158, .064, .002)
        text(geo, String(number + i).padStart(3, '0'), x, y + .143, .0645, .02, [.95, .78, .24], { ink: 1, pad: 0 })
        if (there) {
          turnedAt(.088)
          geo.dice.apart(() => gunGeo(kind, geo, missing))
          geo.pop()
          if (tag) {
            geo.push().move(x + .005, y - .02, .118).rotZ(dice.between(-.15, .15))
            geo.set(PAPER, [.85, .16, .1], clear).slab(-.018, -.085, 0, .018, -.02, .0012, 0)
            geo.set(FABRIC, [1, .9, .7], CLEAN).cyl([0, -.022, .001], [0, .03, -.004], .0009, .0009, 4, false)
            geo.pop()
          }
        }
      }
      number += count
    }
    geo.solid = true
    geo.set(PANEL, DRAB, WORN).slab(-1.4, 0, .02, 1.4, .6, .46, .015)
    geo.solid = false
    for (let i = 0; i < 4; i++) {
      for (const y of [.06, .33]) {
        const x = -1.36 + i * .685
        geo.set(PANEL, DRAB.map(v => v * 1.2), WORN).slab(x, y, .455, x + .665, y + .245, .478, .008)
        geo.set(STEEL, [1.2, 1.15, 1], WORN).slab(x + .26, y + .16, .476, x + .405, y + .18, .498, .006)
        geo.set(PAPER, [1, .95, .82], clear).slab(x + .27, y + .195, .478, x + .395, y + .222, .4795, 0)
      }
    }
    geo.set(RUBBER, [.7, .8, .7], WORN).slab(-1.36, .6, .05, 1.36, .606, .45, .002)
    geo.solid = was
    geo.hit(0, 1.2, .2, 2.86, 2.4, .42)
    site.use('look', [0, 1.4, .3], { what: 'gunboard', label: 'The gun board' })
    site.surf([-.7, .612, .3])
    site.surf([.7, .612, .3])
    geo.pop()
  },
  vests(site, text, body) { // what the watch wore
    const { geo, dice } = site
    const was = geo.solid
    geo.solid = false
    geo.set(STEEL, [.9, .9, .88], WORN)
    for (const y of [1.62, 1.93]) geo.cyl([-1.3, y, .3], [1.3, y, .3], .016, .016, 10)
    for (const x of [-1.3, 0, 1.3]) {
      for (const y of [1.62, 1.93]) {
        geo.cyl([x, y, .02], [x, y, .3], .014, .014, 8).cyl([x, y, .02], [x, y, .03], .04, .04, 12)
      }
    }
    geo.set(STEEL, [.7, .7, .68], WORN).slab(-1.32, 1.94, .06, 1.32, 1.96, .4, .004)
    for (let i = 0; i < 4; i++) {
      const x = -.98 + i * .65
      text(geo, 'POST ' + (i + 1), x, 1.79, .022, .05, [.8, .78, .66], { ink: 1 })
      if (dice.chance(.3)) {
        geo.set(STEEL, [1, 1, 1], WORN).tube(curve([[x - .19, 1.47, .3], [x, 1.55, .3], [x + .19, 1.47, .3]], 9), .006,
          6)
          .cyl([x, 1.55, .3], [x, 1.64, .3], .004, .004, 6)
      } else {
        geo.push().move(x, 0, .29).rotY(dice.between(-.14, .14))
        const tint = dice.pick([[.24, .29, .36], [.3, .33, .26], [.24, .29, .36]])
        fine(geo, 4, () => {
          geo.set(FABRIC, tint, { rust: .15, grow: .06 })
          body(geo, 0, 0, 0, [[.98, .17, .1, 0], [1.0, .19, .115, 0], [1.2, .205, .125, .005], [1.36, .2, .12, .005], [
            1.44,
            .155,
            .1,
            0
          ], [1.5, .13, .07, 0], [1.53, .125, .045, 0]])
        })
        for (const side of [-1, 1]) {
          geo.set(RUBBER, tint.map(v => v * 1.6), CLEAN).slab(side * .105 - .03, 1.42, -.075, side * .105 + .03, 1.56,
            .075, .02)
        }
        geo.set(RUBBER, tint.map(v => v * 1.7), CLEAN)
        for (let width = 0; width < 3; width++) {
          geo.slab(-.15 + width * .105, 1.04, .1, -.06 + width * .105, 1.17, .155, .012).slab(-.152 + width * .105,
            1.13, .1, -.058 + width * .105, 1.18, .162, .006)
        }
        geo.push().move(0, 1.3, .131).rotX(-.04)
        geo.set(PAPER, [.8, .78, .68], clear).slab(-.115, -.027, 0, .115, .027, .003, .001)
        text(geo, 'WATCH', 0, 0, .0035, .036, [.8, .78, .68], { ink: 1, pad: 0 })
        geo.pop()
        geo.set(STEEL, [1, 1, 1], WORN).cyl([0, 1.52, 0], [0, 1.64, .01], .004, .004, 6)
        geo.pop()
      }
      if (dice.chance(.7)) {
        geo.push().move(x + dice.between(-.05, .05), 1.96, .23).rotY(dice.between(-.5, .5))
        geo.set(CERAMIC, dice.pick([[.25, .3, .36], [.32, .35, .28], [.85, .85, .8]]), { rust: .15, grow: .05,
          variant: 4 }).blob(
            0,
            .035,
            0,
            .122,
            .128,
            .142,
            18,
            0,
            true
          ).cyl([0, .012, 0], [0, .04, 0], .124, .122, 20, false)
        geo.set(RUBBER, [.3, .3, .3], CLEAN).slab(-.1, .035, .118, .1, .052, .15, .006)
        geo.set(CERAMIC, [.07, .08, .09], clear).push().move(0, .085, .118).rotX(-.35).slab(-.095, -.035, 0, .095, .045,
          .02, .012).pop()
        geo.pop()
      }
      if (dice.chance(.6)) {
        for (const side of [-1, 1]) {
          geo.push().move(x + side * .075, 0, .24).rotY(side * -.1 + dice.between(-.1, .1))
          geo.set(RUBBER, [.35, .32, .3], WORN).slab(-.045, 0, -.13, .045, .03, .15, .012).slab(-.04, .025, -.12, .04,
            .1, .1, .03).slab(-.042, .09, -.12, .042, .27, .0, .028).blob(0, .045, .1, .043, .04, .05, 10, 0)
          geo.pop()
        }
      }
    }
    geo.solid = was
    geo.hit(0, 1, .22, 2.7, 2.1, .4)
  },
  rounds(site, text) { // cartridges by the case
    const { geo, dice } = site
    const was = geo.solid
    geo.solid = true
    geo.set(STEEL, [.62, .66, .62], WORN)
    for (const x of [-1.3, 0, 1.3]) {
      for (const z of [.05, .43]) geo.slab(x - .02, 0, z - .02, x + .02, 2.05, z + .02, .004)
    }
    for (const y of [.12, .68, 1.24, 1.8]) geo.slab(-1.32, y, .03, 1.32, y + .03, .46, .004)
    geo.solid = false
    for (const y of [.15, .71, 1.27]) {
      for (let x = -1.22; x < 1.1;) {
        const roll = dice.random()
        const width = roll < .55 ? .34 : .22
        if (x < 0 && x + width > -.03) {
          x = .06
          continue
        }
        if (dice.chance(.32)) {
          x += width + dice.between(.03, .2)
          continue
        }
        const count = dice.whole(1, 3)
        for (let i = 0; i < count; i++) {
          geo.push().move(x + width / 2, y + i * (roll < .55 ? .152 : .17), .25).rotY(dice.between(-.05, .05))
          if (roll < .55) {
            const tint = [1, .74, .46].map(v => v * dice.between(.8, 1.05))
            geo.set(TIMBER, tint, { rust: 0, grow: .04 }).slab(-.165, 0, -.13, .165, .15, .13, .006)
            geo.set(TIMBER, tint.map(v => v * .8), { rust: 0, grow: .04 })
            for (const width of [-.13, .1]) geo.slab(width, 0, .13, width + .03, .15, .142, .003)
            text(geo, i & 1 ? '9 MM' : '.45', -.015, .078, .1312, .05, [.8, .6, .4], { ink: 1, pad: 0 })
          } else {
            geo.set(PANEL, DRAB.map(v => v * 1.1), WORN).slab(-.1, 0, -.15, .1, .145, .15, .01).slab(-.105, .145, -.155,
              .105, .166, .155, .006)
            geo.set(STEEL, [1, 1, .95], WORN).tube(
              curve([[-.05, .166, 0], [-.05, .172, 0], [.05, .172, 0], [.05, .166, 0]], 8),
              .004,
              5
            ).slab(-.02, .09, .15, .02, .15, .158, .003)
            text(geo, '9 MM', 0, .055, .1512, .035, [.85, .72, .2], { ink: 1, pad: 0 })
          }
          geo.pop()
        }
        x += width + dice.between(.02, .06)
      }
    }
    if (dice.chance(.6)) {
      geo.push().move(dice.between(-.9, .9), 1.83, .22)
      for (let i = 0; i < 24; i++) {
        geo.set(STEEL, [1.9, 1.35, .6], CLEAN).cyl([-.1 + (i % 8) * .013, 0, (i >> 3) * .013], [-.1 + (i % 8) * .013,
          .019, (i >> 3) * .013], .0049, .0049, 8).set(STEEL, [1.6, .8, .5], CLEAN).cyl([-.1 + (i % 8) * .013, .019,
            (i >> 3) * .013], [-.1 + (i % 8) * .013, .028, (i >> 3) * .013], .0044, .002, 7)
      }
      geo.pop()
    }
    geo.solid = was
    geo.hit(0, 1, .24, 2.7, 2, .46)
    site.surf([-.6, 1.84, .28])
  }
}

export { ARM }
