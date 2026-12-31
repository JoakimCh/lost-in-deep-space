// Turns a room description from layout.js into geometry, colliders, lamps, voxels, loot and things to use.
import { extinguisher, hose, HOSE } from './extinguisher.js'
import { supplied, needs as needsOf } from '../plan/manifest.js'
import { KINDS, each, those } from '../rooms/index.js'
import { groupOf } from '../plan/streets.js'
import { hang as hangKit, HANGS, floorDrain } from './kit.js'
import { viewport, opening } from './viewports.js'
import { fit } from './made.js'
import { rescue } from './rescue.js'
import { LAB } from './lab.js'
import { recycler } from './still.js'
import { stop, backwall, lineboard } from './stop.js'
import { PICTURED } from './posters.js'
import { OPT, DECKS, CELL, DECK, VOX, noise3, field, growthAt, rustAt, secX, secZ } from './core.js'
import { Geo, M, curve, LAYER_RGB, TILED as PITCH, plank } from './geo.js'
import { PROPS, cable, dangling, pipe, valve, rose } from './props.js'
import { plants, overgrowth } from './growth.js'
import { cobwebs, nest } from './nest.js'
import { doorsOf, roomAt, layout, panesOf } from './layout.js'
import { lookOf, hisBay, address, COAMING, levelAt, wetRoom, coldRoom, nameOf, COND, moodOf, conditionOf, DISTRICTS,
  districtOf, sectionName, ROOMNAME } from './plan.js'
import { text, hangSigns } from './signs.js'
import { ODD } from './odd.js'
import { FOOD } from './food.js'
import { GIANT } from './giant.js'
import { TOWN } from './town.js'
import { car } from './tram.js'
import { cab } from './cab.js'
import { platform } from './wait.js'
import { FLYING } from './flying.js'
import { yard } from './yard.js'
import { engineroom } from './industry.js'
import { street, underfoot } from './street.js'
import { floorLines, lineBoard } from './trails.js'
import { nearby, shipMap } from './shipmap.js'
import { liningOf, bay, boards, ceiling, fitting } from './walls.js'
import { cabinOf } from './cabin.js'
import './pods.js'
import './closet.js'
import './craft.js'
import './mess.js'
import { homes } from './bots.js'
import { gratings, loft, LOFT } from './loft.js'
import { serviceSide, goesOn, passage, hatchesOf, backHatches, BY, IN, HIGH } from './crawlway.js'
import { airways, ductLane } from './vents.js'
import './goods.js'
import './washer.js'
import './shower.js'
import './lock.js'
import './berth.js'
import './office.js'
import './family.js'
import './warden.js'
import './bathroom.js'
import { corners } from './corner.js'
import './fuse.js'
import './winder.js'
import './replicator.js'
import './coldwall.js'
import './lockers.js'
import { leaks } from './leak.js'
import './spares.js'
import './shared.js'
import './playroom.js'
import './household.js'
import { guides } from './modern.js'
import './solace.js'
import './sport.js'
import { litter } from './lair.js'
import { innards, doorPlate, lightSwitch } from './innards.js'
import { burst, burstIn } from './steam.js'
import { mossMap, rustMap } from './moss.js'
import { rail } from './rail.js'
import { supper, spot } from './supper.js'
import { BATH } from './bath.js'
import { DOME } from './dome.js'
import { reachable } from './access.js'
import { AQUA, aquawall, fishbowl } from './aqua.js'
Object.assign(PROPS, { aquawall, fishbowl, recycler, wares, crop: c => cropWall(c, c.crop), ...LAB })
import { tunnel, TUBE, collar, fanFrame, fanSwitch } from './tunnels.js'
import { wallscreens } from './screens.js'
import { stairs } from './stairs.js'
import { P, partAt, line } from './sections.js'
import { junction, wide } from './junction.js'
import { lanes, planned, plumb, risers, branches, hosePipe, carries } from './pipes.js'
import { balcony, railing, around, RING, HALL } from './gallery.js'
import { variantOf, cropWall, wares, CROPS } from './variants.js'
import { MIDDLE, homeWall, rug } from './middle.js'
import { Dice, diceFor, chanceOf, numberOf } from '../lib/chance.js'
import { PIECES } from './pieces.js' // after the others: it adds to PROPS

const BUILD = { ...ODD, ...FOOD, ...GIANT, ...TOWN, ...FLYING, ...BATH, ...AQUA, ...DOME, ...HALL }
const { PANEL, STEEL, TREAD, GRATE, RUBBER, BARK, FABRIC, TILE, DIRT, LEAF, SCREEN, LAMP, CERAMIC, GLOW, EYE, PAPER } =
  M

const TINTS = [[.95, .92, .8], [.62, .72, .68], [.8, .72, .5], [.6, .64, .7], [.74, .56, .44], [.85, .87, .85]]
const LAMPCOL = { warm: [1, .72, .4], cold: [.75, .9, 1], green: [.5, 1, .6], red: [1, .2, .1], sodium: [1, .55, .18] }

const STYLE = Object.fromEntries(
  Object.entries(KINDS).map(([name, k]) => [name, [M[k.floor], M[k.walls], k.lamps, k.wall || {}, k.centre || {}]])
)
// how often a wall panel has something on it, and what (the numbers are in posters.js)
const POSTERS = each('posters')
// below, above
const DUO = [[[.2, .36, .29], [1, .96, .78]], [[.21, .31, .42], [.94, .95, .9]], [[.42, .15, .1], [1, .93, .76]], [[.55,
  .39, .14], [.98, .93, .78]], [[.34, .38, .36], [.9, .9, .84]], [[.16, .34, .36], [.98, .94, .8]]]
const SEEDED = those('seeds') // where a packet of seeds may lie
// these need a whole wall behind them
const HUNG = new Set(['wallbars', 'kit', 'wishes', 'dressings', 'coils', 'mugs', 'letters', 'warden', 'planner', 'pegs',
  'vests', 'frames', 'hobby', 'mirror', 'bones', ...Object.keys(PIECES).filter(n => PIECES[n].hung)])
// these reach far into the room: in a narrow one never two face to face
const DEEP = { medbed: 'cabinet', scanner: 'cabinet', terminal: 'shelf', console: 'rack', typist: 'bookshelf' }

// one of a kind: where one hangs already, something else is chosen
const ONCE = new Set(['single', 'recycler', 'winder', 'treadmill', 'bicycle', 'kit', 'weights', 'organ', 'wishes',
  'dressings', 'cooler', 'hamper', 'loo', 'mugs', 'nookbooks', 'letters', 'warden', 'planner', 'pegs', 'bottles',
  'ironing', 'nook', 'fumehood', 'incubator', 'cubbies', 'nature', 'gallery', 'frames', 'plates', 'trolley', 'tub',
  'vanity', 'airbox', 'printer', 'scanner', 'fridge', 'aquawall', 'bones', 'xray', 'piano', 'bar', 'telly', 'fishbowl',
  ...Object.keys(PIECES).filter(n => PIECES[n].once)])

const TAPED = those('tapes') // where somebody would have had music
// how wide a plate's soft edge is: wider where the picture is coarse
const JOINT = [.012, .02, .032]

export const holeSize = (kind, big) =>
  kind === 'open'
    ? [2.6, 2.9]
    : kind === 'pane'
    ? [2.5, 2.25]
    : kind === 'gate'
    ? [1.9, 2.4]
    : kind === 'vent'
    ? [.92, 1.16]
    : kind === 'duct'
    ? big ? [3.24, 3.04] : [1.4, 1.34]
    : kind === 'fan'
    ? big ? [3.1, 3.1] : [1.3, 1.3]
    : [1.3, 2.25]

// One quad of black water per room, with what floats on it. The quad comes first, so a drained room can draw only the
// litter.
function waterGeo(d, low) {
  const r = diceFor('door leaf', d.seed)
  const g = new Geo(r)
  const [W, , D] = d.size
  g.low = low
  g.solid = false
  g.place(COND[d.cond])
  g.set(M.WATER, [1, 1, 1], { rust: 0, grow: 0 }).quad([0, 0, D], [W, 0, D], [W, 0, 0], [0, 0, 0], [0, 1, 0], [0, D, W,
    D, W, 0, 0, 0])
  for (let i = Math.round(W * D * .22); i--;) {
    const e = r.chance(.65)
    const x = e && r.chance(.5) ? r.pick([d.T + .25, W - d.T - .25]) + r.r(-.15, .15) : r.r(.8, W - .8)
    const z = e ? r.pick([d.T + .25, D - d.T - .25]) + r.r(-.15, .15) : r.r(.8, D - .8)
    const k = r.i(0, 6)
    g.push().move(x, 0, z).rotY(r.r(0, 6.3))
    if (k < 2) {
      g.set(M.PAPER, [.9, .85, .7], { ex: r.i(0, 2), rust: 0 }).box(0, .002, 0, .21, .003, .29, .001)
    } else if (k === 2) {
      g.set(M.STEEL, [1.3, 1.1, .9], { rust: .8 }).cyl([-.055, .008, 0], [.055, .008, 0], .036, .036, 12)
    } else if (k === 3) {
      g.set(M.BARK, [1.6, 1.4, 1.1], { rust: 0 }).box(0, .006, 0, r.r(.3, .8), .035, .09, .006)
    } else if (k === 4) {
      g.set(M.CERAMIC, [.5, .8, .6], { rust: 0 }).cyl([-.09, .01, 0], [.06, .01, 0], .034, .034, 12).cyl([.06, .01, 0],
        [.12, .012, 0], .014, .012, 8)
    } else {
      for (let q = r.i(3, 7); q--;) {
        const a = r.r(0, 6.3)
        const s = r.r(.03, .09)
        g.set(M.LEAF, [.4, .6, .2], { rust: r.f() }).leaf([r.r(-.2, .2), .004, r.r(-.2, .2)], [Math.cos(a), .02,
          Math.sin(a)], s * 2, s, 0, 2, 0)
      }
    }
    g.pop()
  }
  return g.finish()
}

// A freezer that still runs: everything in it is furred over with rime, most of all under the ceiling, along the foot
// of the walls and on whatever faces up.
const frost = (g, H, W, D, T) => {
  for (let i = 0; i < g.n; i++) {
    const x = g.pos[i * 3]
    const y = g.pos[i * 3 + 1]
    const z = g.pos[i * 3 + 2]
    const id = g.mat[i * 4]
    if (id === M.LAMP || id === M.GLOW || id === M.SCREEN || id === M.EYE || id === M.CERAMIC || id === M.SIGN) {
      continue
    }
    const edge = Math.min(x - T, W - T - x, z - T, D - T - z)
    const n = noise3(x / .8, y / .8, z / .8, 5) * .6 + noise3(x / .27, y / .27, z / .27, 6) * .4
    const up = g.nor[i * 4 + 1] / 127
    const k = Math.max(0,
      Math.min(.92,
        .12 + (n - .5) * 1.7 + Math.max(0, y / H - .6) * .9 + Math.max(0, .5 - y) * .5 * (edge < .5 ? 1.6 : .35) +
          Math.max(0, up) * (y > .1 ? .45 : .22 + (n - .5) * 1.5)))
    for (let q = 0; q < 3; q++) {
      g.col[i * 4 + q] += ([150, 163, 172][q] - g.col[i * 4 + q]) * k
    }
    g.mat[i * 4 + 1] *= 1 - k
    g.mat[i * 4 + 2] = 0
  }
}

// How much of the most a room could have it was given: where work needs light nearly always all of it, where people
// rest or things are stored often half, or a single lamp
const WORK = those('light', 'work')
const REST = those('light', 'rest')

const lampShare = room => {
  const h = chanceOf('window', room.seed)
  const [a, b] = WORK.has(room.type) ? [.75, .97] : REST.has(room.type) ? [.3, .75] : [.5, .85]
  return h < a ? 1 : h < b ? .6 : 0
}

// At the most one ceiling lamp for about 24 square metres, more floor each under a high ceiling, where the light
// spreads wider before it lands. Of the
// grids that come close, the one whose fields are nearest to square
function lampGrid(L, Q, H, share = 1) {
  const want = share * L * Q / (24 * Math.max(.9, Math.min(1.6, H / 3.4)))
  let best = [1, 1]
  let d = 1e9
  for (let n = 1; n < 9; n++) {
    for (let m = 1; m <= n; m++) {
      const e = Math.abs(Math.log(n * m / Math.max(1, want))) +
        (share < 1 ? .2 : .5) * Math.abs(Math.log(L / n / (Q / m)))
      if (e < d - 1e-6) {
        d = e
        best = [n, m]
      }
    }
  }
  return best
}

const NODDERS = those('bobble')
// the ship's colour code: ribs of a corridor and door frames towards it wear the colour of the section, old and
// chipped, so quieter than the signs
const codeTint = col => col.map(v => .1 + v * 1.35)
// a door frame wears the colour of what lies behind it
const doorTint = to => lookOf(to).col.map(v => Math.min(1.5, .12 + v * 2))
// what else lies about, by what is next door
const NEARBY = { homes: { can: .5, clothes: .5 }, social: { bottle: .8, choc: .5 }, care: { meds: 1, pills: .7 },
  science: { battery: .8, note: .5 }, grow: { bottle: .8, filter: .5 }, plant: { fuse: .7, coil: .7, gasket: .7 },
  store: { can: .8, battery: .5 }, command: { note: .7, battery: .5 } }
export function buildRoom(room, density = 1, live = false, low = density < .6) {
  return reachable(room, raise(room, density, live, low), i => raise(room, density, live, low, i))
}

// leave: this piece of furniture stays out, because it shut something off (access.js). // live: the player has restored
// power to this section
function raise(room, density, live, low, leave = -1) {
  // spilt: he broke the fish tank
  const raw = live
  const spilt = typeof live === 'string' && live.startsWith('x:')
  if (spilt) {
    live = live.slice(2)
    live = live === 'true' ? true : live === 'false' ? false : live
  }
  // a string: the cabin he lives in, and what he has collected
  const home = typeof live === 'string' ? live.split(':').slice(1).map(Number) : null
  live = !!live
  // a cab looks the same on every deck
  const isLift = room.type === 'lift'
  const isTram = room.type === 'tram'
  if (isLift || isTram) live = true
  const r = new Dice(room.seed)
  const g = new Geo(r).fragile()
  g.low = low
  const W = room.w * CELL
  const D = room.d * CELL
  const org = [room.cx * CELL, room.cy * DECK, room.cz * CELL]
  // vary: how this one differs from others of its kind (variants.js)
  const vary = room.den || room.start ? undefined : variantOf(room)
  const base = STYLE[room.den ? 'den' : room.type]
  const st = vary ? [base[0], base[1], vary.lamps || base[2], vary.wall || base[3], vary.centre || base[4]] : base
  const middle = !vary
    ? MIDDLE[room.type]
    : 'mid' in vary
    ? MIDDLE[vary.mid]
    : vary.centre
    ? undefined
    : vary.crop && room.type === 'hydro'
    ? (k, A, B) => CROPS[vary.crop](k, -A, A, B)
    : MIDDLE[room.type]
  const mood = moodOf(room)
  const cut = !live && (room.power || 'on') !== 'on' /* no power gets here */
  let lampN = 0
  const corr = room.type === 'corridor'
  const big = room.h > 1
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const condName = home ? 'kept' : conditionOf(room)
  const told = room.told
  const C0 = COND[condName]
  const cond = !told || home || room.nest
    ? C0
    : { ...C0, rust: C0.rust * (.75 + .5 * told.rust), grow: C0.grow * (.7 + .8 * told.growth),
      plants: C0.plants * (.7 + .8 * told.growth), wet: C0.wet * (.7 + .7 * told.damp) }
  const /* the plan knows how damp, rusty and overgrown it is; the word for its state is only the rough of it */ district =
    isLift || isTram ? DISTRICTS.cargo : lookOf(room)
  const tide = levelAt(sx, room.cy, sz)
  g.place(cond)
  const keypads = []
  const runs = []
  let switched = false
  let track = null
  let sheets = null
  const duct = room.type === 'duct'
  const T = duct ? .5 : room.air ? room.big ? .5 : .8 : room.main ? .42 : corr ? .6 : room.type === 'ladder' ? .5 : .2
  const H = duct
    ? room.big ? 3.05 : 1.5
    : room.type === 'fanroom'
    ? 3.7
    : big
    ? room.h * DECK - .7
    : room.main
    ? 3.35
    : corr
    ? 3.15
    : room.type === 'ladder' || room.type === 'stairs'
    ? DECK
    : r.pick([3.1, 3.4, 3.7])
  const F = (x, y, z) => field(org[0] + x, org[1] + y, org[2] + z)
  const lushMul = KINDS[room.type].lush ?? 1
  const growth = (x, y, z) => {
    const f = F(x, y, z)
    f.growth = Math.min(1,
      (f.growth * lushMul + (room.type === 'garden' || room.type === 'arbor' ? .35 : condName === 'green' ? .42 : 0)) *
        cond.plants)
    f.flesh = cond.flesh
    f.wet *= cond.wet
    return f
  }
  // nothing that needs a line the plan did not lay
  if (room.has) {
    const has = new Set(room.has)
    const keep = list => Object.fromEntries(Object.entries(list).filter(([n]) => supplied(n, has)))
    st[3] = keep(st[3])
    st[4] = keep(st[4])
  }
  const kept = [] /* wall that must stay clear, because of what the regulations hung there */
  const flow = new Set([...carries(room), ...room.has || []])
  const gets = n => !room.has || supplied(n, new Set(room.has))
  const taps = []
  if (room.type === 'quarters' && room.comfort !== undefined && !room.den && !room.start) {
    st[2] = [['cold'], ['cold', 'warm', 'sodium'], ['warm', 'warm', 'sodium'], ['warm']][Math.min(3, room.comfort)]
  }
  const wet = wetRoom(room)
  let small = 0
  const lamps = []
  const uses = []
  const turns = []
  const surfs = []
  const parts = []
  const stash = []
  const crates = []
  const panes = []
  const holes = []
  const tears = []
  const pots = []
  const hung = []
  const mapsAt = []
  const glowBudget = { n: 0 }
  const lin = home ? null : liningOf(room, sx, sz, room.district || districtOf(sx, room.cy, sz), district.col)
  const ln = diceFor('lining', room.seed)
  if (lin) lin.dim = live ? 0 : { kept: .08, worn: .4, green: .6, foul: .95 }[condName]
  const accent = r.chance(.6) ? district.col.map(v => Math.min(1.5, .12 + v * 2)) : r.pick(TINTS)
  const wallTint = lin
    ? (r.f(), r.f(), lin.tint)
    : room.type === 'hearth'
    ? [.78, .46, .28]
    : room.type === 'freezer'
    ? [1.05, 1.15, 1.22]
    : room.type === 'medbay' || room.type === 'washroom'
    ? [1, 1, 1]
    : r.chance(corr ? 1 : .8)
    ? district.walls[corr ? 0 : r.i(0, 1)]
    : r.pick(TINTS)
  const lit = r.f()
  const c = {
    crop: vary?.crop,
    wares: vary?.wares,
    cut,
    g,
    r,
    H,
    timber: lin?.timber,
    tint2: accent,
    W,
    D,
    start: room.start && (hisBay(room) ? 2 : 1),
    live,
    spilt,
    airs: [],
    tubes: [],
    holds: [],
    drips: [],
    balls: [],
    type: room.type,
    seed: room.seed,
    lampState: (p = .6) => {
      const q = r.f()
      const f = r.f()
      const k = r.i(2, 250)
      return live
        ? (f < .06 ? k : 1)
        : cut
        ? 0
        : q > p * cond.lit * OPT.light / .62
        ? 0
        : f < (condName === 'kept' ? .05 : .35)
        ? k
        : 1
    },
    lamp(p, col, seed, range) {
      const q = g.pt(p)
      if (seed && (range > 6 || small++ < 8)) lamps.push([...q, ...col, seed, range])
    },
    // f: which way somebody sitting here looks
    use(t, p, data = {}) {
      const q = { t, p: g.pt(p), n: uses.length, ...data }
      if (data.f) {
        const a = g.pt([0, 0, 0])
        const b = g.pt(data.f)
        q.face = Math.atan2(a[0] - b[0], a[2] - b[2])
      }
      uses.push(q)
    },
    // f draws something that goes round its x axis at p while the power is on, or round y always
    turning(p, f, ax = 'x', v = 1) {
      const i0 = g.ni
      const n0 = g.n
      f()
      if (g.n > n0 && (live || ax === 'y' || v === 'swing')) {
        const a = g.pt(p)
        const b = g.pt(ax === 'z' ? [p[0], p[1], p[2] + 1] : [p[0] + 1, p[1], p[2]])
        turns.push([i0, n0, g.ni, g.n, a, ax === 'y' ? 'y' : Math.abs(b[0] - a[0]) > .5 ? 'x' : 'z', v])
      }
    },
    surf(p) {
      surfs.push(g.pt(p))
    },
    // what is kept in here, for when it is shot (game/react.js)
    hold(k, x, y, z, sx, sy, sz, o) {
      const b = g.aabb(x, y, z, sx, sy, sz)
      this.holds.push({ k, a: b.slice(0, 3), b: b.slice(3), ...o })
    },
    // keep this much floor free in front of it
    front(x, z, w, d) {
      front = { b: g.aabb(x, 1, z + d / 2, w, 1.6, d) }
    },
    // A piece he can move: f draws it, p is what it turns about. to: how far (ax: the axis, up if left out), mv: where
    // it goes. open: it stands open as drawn. Stays part of the room until it is touched (game/parts.js)
    part(p, kind, f, { ax = [0, 1, 0], mv, at = p, ...o } = {}) {
      const i0 = g.ni
      const n0 = g.n
      f?.()
      if (f && g.n === n0) return -1
      const a = g.pt(p)
      const w = v => g.pt(p.map((q, i) => q + v[i])).map((q, i) => q - a[i])
      return parts.push({ r: f ? [i0, n0, g.ni, g.n] : null, p: a, kind, ax: w(ax), mv: mv ? w(mv) : null, at: g.pt(at),
        ...o, ...o.glow && { glow: [g.pt(o.glow[0]), o.glow[1], o.glow[2]] } }) - 1
    },
    stash(p, k, sure) {
      stash.push([g.pt(p), k, sure])
    }, // room for a find behind part k
    crates,
    // somebody waters these
    plant(p, s, kind) {
      const q = g.pt(p)
      if (pots.length < 40 && !pots.some(o => Math.hypot(o[0] - q[0], o[2] - q[2]) < .5)) {
        pots.push(q)
      }
      plant(p, s, kind)
    },
    vine(p, len) {
      vine(p, len)
    }
  }

  const { plant, vine, bulb, thinned } = plants({ g, r, c, growth, glowBudget })

  // ---- things that must not stand in each other -------------------------------------------------
  // built: colliders before the first piece of furniture. late: loose bits of the walls, drawn where nothing came to
  // stand in front of them
  let built = 0
  const late = []
  let torns = 0
  let ratholes = 0
  // how far one is inside the other, seen against the thinner of the two: a cell's wall is only 6 cm
  const meets = (b, e = .06, from = built, to = g.colliders.length) => {
    const C = g.colliders
    const deep = (i, k) => {
      const o = Math.min(C[i + k + 3], b[k + 3]) - Math.max(C[i + k], b[k])
      return o > e || o > .02 && o > .45 * Math.min(C[i + k + 3] - C[i + k], b[k + 3] - b[k])
    }
    for (let i = from; i < to; i += 6) {
      if (deep(i, 0) && deep(i, 1) && deep(i, 2)) return true
    }
    return false
  }
  const cross = (a, b) => [0, 1, 2].every(k => Math.min(a[k + 3], b[k + 3]) - Math.max(a[k], b[k]) > .05)
  const taken = p => {
    const C = g.colliders
    for (let i = built; i < C.length; i += 6) {
      if (p[0] > C[i] - .04 && p[0] < C[i + 3] + .04 && p[2] > C[i + 2] - .04 && p[2] < C[i + 5] + .04 &&
        p[1] > C[i + 1] - .3 && p[1] < C[i + 4] - .06)
      {
        return true
      }
    }
    return false
  }
  const prints = []
  const posters = []
  const free = (box, fn, L = late) => {
    const m = g.m.slice()
    const [x0, y0, z0, x1, y1, z1] = box
    L.push(() => {
      g.push()
      g.m = m
      if (!meets(g.aabb((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0), .02)) {
        fn(c.r)
      }
      g.pop()
    })
  }
  const runLate = () => {
    const was = [c.r, g.rng]
    late.forEach((f, i) => {
      c.r = g.rng = diceFor('put in last', room.seed, i)
      f()
    })
    if (!corr) pinUp()
    ;[c.r, g.rng] = was
  }
  // along: what stands against a corridor's walls. Posters come after it, and never behind it
  const pinUp = () => {
    const was = [c.r, g.rng]
    c.r = g.rng = diceFor('posters', room.seed)
    posters.forEach(f => f())
    ;[c.r, g.rng] = was
  }
  const along = []
  // Draws something against a wall. If it ends up in something else it is moved along the wall until it is clear, and
  // taken away again if there is no room for it
  const stood = []
  const move3 = (p, x, z) => {
    p[0] += x
    p[2] += z
  }
  // fronts: floor that has to stay free, because somebody must be able to stand there (c.front)
  const fronts = []
  let front = null
  // the row of beds in the middle: couches along the walls must leave a way past its ends
  if (room.type === 'medbay' && Math.min(W, D) >= 8 && !room.den && !room.nest && !room.sealed) {
    const X = W >= D
    const A = (X ? W : D) / 2 - 2.3
    const q = (A > 2.5 ? Math.min(A - .75, 3.6) : A - .1) + .66
    const a = X ? q : 1.85
    const b = X ? 1.85 : q
    fronts.push([W / 2 - a, .1, D / 2 - b, W / 2 + a, 2, D / 2 + b])
  }
  function stand(slot, draw, must) {
    front = null
    const ok = place(slot, draw, must)
    if (ok && front) {
      const go = slot[1] - front.u
      const a = frames[slot[0]][2]
      const x = go * Math.cos(a)
      const z = -go * Math.sin(a)
      const b = front.b
      fronts.push([b[0] + x, b[1], b[2] + z, b[3] + x, b[4], b[5] + z])
    }
    return ok
  }
  function place(slot, draw, must) {
    const [side, u, , [lo, hi]] = slot
    const C = g.colliders
    const S = g.solids
    const D = g.disc
    const Q = g.sq
    const L = [uses, surfs, lamps, parts, crates, turns, pots, stash, c.airs, c.balls, C, S, D, Q, g.frag || [],
      c.tubes, c.holds, g.made]
    const n = L.map(a => a.length)
    const s = [g.n, g.ni, small, glowBudget.n]
    const [ox, oz, a] = frames[side]
    const dx = Math.cos(a)
    const dz = -Math.sin(a)
    const n10 = n[10]
    draw(u)
    if (front) front.u = u
    const e = C.length
    let t0 = 1e9
    let t1 = -1e9
    for (let i = n10; i < e; i += 6) {
      for (const [x, z] of [[C[i], C[i + 2]], [C[i + 3], C[i + 5]]]) {
        const t = (x - ox) * dx + (z - oz) * dz
        t0 = Math.min(t0, t)
        t1 = Math.max(t1, t)
      }
    }
    // torn spots in this wall: also where it is moved to
    const holes = HUNG.has(slot[2])
      ? tears.map(
        o => [(o.p[0] - ox) * dx + (o.p[2] - oz) * dz, Math.abs((o.p[2] - oz) * dx - (o.p[0] - ox) * dz), o.w / 2]
      ).filter(o => o[1] < .6)
      : []
    const bad = (q, m) => {
      if (holes.some(o => t0 + q < o[0] + o[2] && t1 + q > o[0] - o[2])) return true
      for (let i = n10; i < e; i += 6) {
        const b = [C[i] + dx * q, C[i + 1], C[i + 2] + dz * q, C[i + 3] + dx * q, C[i + 4], C[i + 5] + dz * q]
        if (meets(b, m, built, n10) || fronts.some(f => cross(b, f))) return true
      }
      if (!front) return false
      const b = front.b
      return meets([b[0] + dx * q, b[1], b[2] + dz * q, b[3] + dx * q, b[4], b[5] + dz * q], m, built, n10)
    }
    const nth = stood.length
    const out = nth === leave
    stood.push([(C[n10] + C[n10 + 3]) / 2 || 0, (C[n10 + 2] + C[n10 + 5]) / 2 || 0, must ? 1 : 0])
    if (!out && !bad(0, .06)) return true
    let go = null
    if (!out) {
      for (const m of [.06, .13]) {
        for (let k = 1; k < 26 && go === null; k++) {
          const q = (k >> 1) * .12 * (k & 1 ? 1 : -1)
          if ((!q || t0 + q > lo - .03 && t1 + q < hi + .03) && !bad(q, m)) go = q
        }
      }
    }
    if (go === null) {
      if (must && !out) return true
      L.forEach((a, i) => {
        a.length = n[i]
      })
      ;[g.n, g.ni, small, glowBudget.n] = s
      return false
    }
    const x = go * dx
    const z = go * dz
    slot[1] += go
    for (let i = s[0]; i < g.n; i++) {
      g.pos[i * 3] += x
      g.pos[i * 3 + 2] += z
    }
    for (let i = n10; i < e; i += 6) {
      C[i] += x
      C[i + 3] += x
      C[i + 2] += z
      C[i + 5] += z
    }
    for (let i = n[11]; i < S.length; i += 10) {
      S[i] += x
      S[i + 3] += x
      S[i + 2] += z
      S[i + 5] += z
    }
    for (const [A, k] of [[D, 12], [Q, 13]]) {
      for (let i = n[k]; i < A.length; i += 5) {
        A[i] += x
        A[i + 1] += z
      }
    }
    const seen = new Set()
    const m = p => {
      if (p && typeof p[0] === 'number' && !seen.has(p)) {
        seen.add(p)
        move3(p, x, z)
      }
    }
    for (const o of uses.slice(n[0])) m(o.p)
    surfs.slice(n[1]).forEach(m)
    lamps.slice(n[2]).forEach(m)
    for (const o of parts.slice(n[3])) {
      m(o.p)
      m(o.at)
      o.glow && m(o.glow[0])
    }
    for (const o of crates.slice(n[4])) m(o.p)
    for (const o of turns.slice(n[5])) m(o[4])
    pots.slice(n[6]).forEach(m)
    for (const o of stash.slice(n[7])) m(o[0])
    for (const o of c.airs.slice(n[8])) m(o.p)
    for (const o of c.balls.slice(n[9])) m(o.p)
    for (const o of [...c.tubes.slice(n[15]), ...c.holds.slice(n[16])]) {
      m(o.a)
      m(o.b)
    }
    return true
  }

  // ---- shell ---------------------------------------------------------------------------------
  // highs: doorways on the decks above the floor of a hall
  const doors = [...doorsOf(room), ...panesOf(room)]
  const sides = { z0: [], z1: [], x0: [], x1: [] }
  const crossing = []
  const highs = { z0: [], z1: [], x0: [], x1: [] }
  for (const d of doors) {
    const ina = d.a[0] >= room.cx && d.a[0] < room.cx + room.w && d.a[2] >= room.cz && d.a[2] < room.cz + room.d
    const me = ina ? d.a : d.b
    const ot = ina ? d.b : d.a
    const lx = (me[0] - room.cx + .5) * CELL
    const lz = (me[2] - room.cz + .5) * CELL
    const side = ot[0] > me[0] ? 'x1' : ot[0] < me[0] ? 'x0' : ot[2] > me[2] ? 'z1' : 'z0'
    const u = side === 'z0' ? lx : side === 'z1' ? W - lx : side === 'x0' ? D - lz : lz
    // nobody puts a cupboard in a doorway
    const [w, h] = holeSize(d.kind, d.big)
    const e = me[1] - room.cy
    if (e) {
      highs[side].push({ u, w, h, e, kind: d.kind })
      continue
    }
    sides[side].push({ u, w, h: Math.min(h, H), kind: d.kind, dead: d.dead, key: d.key, lock: d.lock, to: roomAt(...ot),
      ot, ...d.kind === 'pane' && { kind: 'window', pane: 1, y0: .95 } })
    if (d.kind !== 'pane') {
      crossing.push([lx, lz])
      const n = side[0] === 'x' ? 0 : 2
      const s = side[1] === '0' ? 1 : -1
      const x = lx - (n ? 0 : s * (CELL / 2 - .55))
      const z = lz - (n ? s * (CELL / 2 - .55) : 0)
      const a = n ? .4 : .4
      const b = [x - a, .2, z - a, x + a, 1.9, z + a]
      fronts.push(b)
    }
  }
  if (room.ports) {
    for (const [s, x, z, style, cells, across] of room.ports) {
      const v = ((s[0] === 'x' ? z - room.cz : x - room.cx) + cells / 2) * CELL
      const f = corr ? 0 : chanceOf('floor panel', room.seed, x - room.cx, z - room.cz)
      sides[s].push({ u: s === 'z0' || s === 'x1' ? v : (s[0] === 'x' ? D : W) - v, w: across, ...opening(style, H),
        port: style, shut: f > .9 ? .55 : f > .82 ? .3 : 0, kind: 'window' })
    }
  } else if (room.port) {
    const L = W
    for (let q = 0; q < room.w; q++) {
      const f = chanceOf('floor panel', room.seed, q)
      if (room.w > 1 && f < .2) continue
      const w = room.port === 2 ? 2.7 : 1.5
      sides[room.open].push({ u: (q + .5) * CELL, w, h: 1.3, y0: 1, port: 'port',
        shut: f > .88 ? .55 : f > .78 ? .3 : 0, kind: 'window' })
    }
  } else if (room.open) {
    sides[room.open].push({ u: W / 2, w: W - 1, h: H - .5, y0: room.space ? .8 : 0, kind: 'window' })
  }
  const frames = { z0: [0, 0, 0, W], z1: [W, D, Math.PI, W], x0: [0, D, Math.PI / 2, D], x1: [W, 0, -Math.PI / 2, D] }
  // the wall with the robots' passage in it stands further in
  const service = corr ? serviceSide(room) : null
  if (service) {
    const f = frames[service]
    if (service[0] === 'z') {
      f[1] += service === 'z0' ? BY : -BY
    } else {
      f[0] += service === 'x0' ? BY : -BY
    }
  }
  // is this place on an end wall hidden behind it
  const behind = (side, u) => {
    if (!service || side[0] === service[0]) return false
    const x = side === 'x1' || side === 'z0' ? u : frames[side][3] - u
    return service[1] === '0' ? x < BY + T - .05 : x > frames[side][3] - BY - T + .05
  }
  // nor before a robots' hatch
  const ways = service && [true, false].map(out => hatchesOf(room, service, W, D, out))
  const back = !corr ? backHatches(room, W, D) : null
  if (back) {
    for (const u of back[1]) {
      const [fx, fz, fa] = frames[back[0]]
      const x = fx + Math.cos(fa) * u + Math.sin(fa) * .75
      const z = fz - Math.sin(fa) * u + Math.cos(fa) * .75
      fronts.push([x - .5, .05, z - .5, x + .5, 1, z + .5])
    }
  }
  // the air duct above the ceiling
  const grates = gratings(room, W, D)
  loft({ g, room, cond: condName, H, c }, grates)
  const inWall = (side, fn) => {
    const [x, z, a, len] = frames[side]
    g.push().move(x, 0, z).rotY(a)
    fn(len)
    g.pop()
  }

  // steel ribs down the walls wait until everything else is in place
  const ribs = []
  const signs = []
  const pipes = []
  let shell = 0
  const nearFrame = (p, e) => {
    const s = room.along === 'x' ? p[0] : p[2]
    return room.main && s > 6 && Math.abs(s - Math.round(s / 8) * 8) < e
  }
  // wall one can write on
  c.whole = p =>
    !nearFrame(p, .4) && !tears.some(o => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < o.w / 2 + .1) &&
    !plates.some(([o, l]) => Math.hypot(o[0] - p[0], o[2] - p[2]) < l + .1)
  const plates = []
  const nooks = []
  const bits = []
  const slots = [] // free wall positions for props
  // gloss paint to the shoulder, cream above it
  const duo = !lin && st[1] !== TILE &&
      !['hearth', 'freezer', 'lift', 'den', 'quiet', 'cryo', 'drift', 'arbor', 'garden'].includes(room.type) &&
      !room.den && !home
    ? DUO[numberOf('two colours', corr ? numberOf('floor of the block', sx, room.cy, sz) : room.seed) % DUO.length]
    : null
  // above the doors
  const over = lin?.over
    ? lin.over
    : duo
    ? [PANEL, duo[1]]
    : !lin
    ? [PANEL, wallTint]
    : lin.timber && (lin.kind !== 'papered' || lin.flip)
    ? [M.TIMBER, lin.kind === 'boards' ? lin.wash : lin.wood]
    : [PANEL, [1.05, 1, .88]]
  // each washroom had its own tiler; grow bays were done in plain quarry tiles
  const tr = diceFor('tiles', room.seed)
  const TILED = st[0] === TILE
    ? { floor: tr.pick([[.9, .92, .9], [.9, .92, .9], [.95, .5, .34], [.5, .72, .62], [.52, .64, .78], [.9, .82, .62]]),
      ex: tr.pick([0, 1, 1, 2, 2, 3]),
      wall: tr.pick([[1, 1, 1], [1, 1, 1], [.74, .95, .84], [.76, .9, 1], [1.05, .97, .78], [1.05, .82, .78]]) }
    : null
  if (room.type === 'hydro') {
    TILED.floor = tr.pick([[.62, .3, .2], [.5, .56, .5], [.72, .66, .52], [.4, .44, .46]])
    TILED.ex = 0
  }
  // moss gets no hold on glazed tiles: it stays in the joints and comes in patches
  const GLAZE = .27
  let sideNow
  function wall(side) {
    sideNow = side
    inWall(side, len => {
      const hs = sides[side].sort((a, b) => a.u - b.u)
      let u = 0
      const segs = []
      const cols = new Map()
      for (const h of highs[side]) {
        const k = h.u.toFixed(1)
        ;(cols.get(k) || cols.set(k, []).get(k)).push(h)
      }
      // how far up the wall over a door goes before the next opening
      const lid = h => {
        const L = cols.get(h.u.toFixed(1))
        return L ? Math.min(...L.map(q => q.e)) * DECK : H
      }
      for (const h of [...hs, ...[...cols.values()].map(L => L[0]).filter(h => !hs.some(q => Math.abs(q.u - h.u) < 1))]
        .sort((a, b) => a.u - b.u))
      {
        segs.push([u, h.u - h.w / 2])
        u = h.u + h.w / 2
      }
      segs.push([u, len])
      for (const L of cols.values()) {
        highDoors(L.sort((a, b) => a.e - b.e), hs.find(q => Math.abs(q.u - L[0].u) < 1), len)
      }
      for (const h of hs) {
        if (h.kind !== 'window') {
          const a = h.u - h.w / 2
          const b = h.u + h.w / 2
          // where the passage opens into a doorway the frame is cut
          const Z = side === service ? -BY : 0
          const jamb = (x0, x1, z0, y1, e) => {
            if (!Z) return g.slab(x0, 0, z0, x1, y1, T + .06, e)
            g.slab(x0, 0, IN - .02, x1, y1, T + .06, e).slab(x0, HIGH, Z + z0, x1, y1, T + .05, e)
          }
          if (Z) {
            for (const [x, s] of [[a, -1], [b, 1]]) {
              g.set(PANEL, [.62, .63, .6], { rust: .5 }).slab(Math.min(x, x + s * .05), h.h > HIGH ? HIGH : 0, Z,
                Math.max(x, x + s * .05), h.h + .02, T, .004)
              g.set(CERAMIC, [.9, .5, .08], { rust: .2, grow: .1 }).slab(x - .006, .12, IN + .01, x + .006, HIGH - .06,
                IN + .05, .001).slab(x - .006, HIGH, .06 - BY, x + .006, HIGH + .035, IN, .001)
              g.hit(x + s * .03, (HIGH + h.h) / 2 + .05, (T - BY) / 2, .06, h.h - HIGH, T + BY)
            }
          }
          g.set(STEEL, [.9, .9, .9], { rust: .6 }) // jambs + lintel
          if (h.kind === 'open') {
            for (const x of [a, b]) {
              if (!behind(side, x)) jamb(x - .07, x + .07, -.005, h.h, .012)
            }
            g.set(...over, { rust: .6 }).slab(a, h.h - .02, Z, b, lid(h) + (lid(h) < H ? 0 : .05), T, .01)
          } else {
            const yel = room.type !== 'medbay' && r.chance(.4)
            lin?.timber && h.kind !== 'gate' && !corr
              ? g.set(M.TIMBER, lin.kind === 'boards' ? lin.wash : lin.wood, { rust: .1 })
              : g.set(PANEL, corr && h.to
                ? doorTint(h.to)
                : h.to?.type === 'corridor'
                ? codeTint(lookOf(h.to).col)
                : yel
                ? [1.2, .8, .2]
                : accent, { rust: .8 })
            jamb(a - .16, a, 0, h.h + .16, .02)
            jamb(b, b + .16, 0, h.h + .16, .02)
            g.slab(a, h.h, Z, b, h.h + .16, T + .06, .02)
            if (H > h.h + .16) {
              g.set(...over, { rust: .55 }).slab(a - .16, h.h + .16, 0, b + .16, lid(h), T, .01)
              // boards, not one wide sheet that looks bought yesterday
              if (over[0] === M.TIMBER) {
                const was = g.rng
                const q = g.rng = diceFor('door frame', room.seed, h.u * 4 | 0, side.charCodeAt(0) * 2 + +side[1])
                const y0 = h.h + .16
                const m = Math.max(1, Math.round((Math.min(H, 9) - y0) / .17))
                const d = (Math.min(H, 9) - y0) / m
                const solid = g.solid
                g.solid = false
                for (let i = 0; i < m; i++) {
                  g.set(M.TIMBER, plank(q, over[1], .6, .98)).slab(a - .16, y0 + i * d + .002, T - .02, b + .16,
                    y0 + (i + 1) * d - .003, T + .008 + (i & 1) * .004, .004)
                }
                g.rng = was
                g.solid = solid
              }
            }
            if (!corr && h.kind === 'door' && !switched && !wet && !room.den && !room.nest && room.type !== 'lift') {
              switched = true
              lightSwitch(c, a - .08, T + .06)
            }
            if ((h.kind === 'door' || h.kind === 'gate' || h.kind === 'dead') && !h.lock && !wet &&
              !(lin?.timber && h.kind !== 'gate' && !corr) &&
              chanceOf('keypad', room.seed, h.u * 4 | 0, side.charCodeAt(0) * 2 + +side[1]) < .72)
            {
              keypads.push(doorPlate(g, b + .08, T + .06, h.key))
            }
            g.set(TREAD, [.8, .8, .8], { rust: .7 }).slab(a, -.02, Z, b, .012, T + .1, .005)
            if (H > h.h + .42 && h.to && h.kind !== 'vent')
              nameplate(h, (a + b) / 2, T + .012)
            g.hit((a + b) / 2, (h.h + lid(h)) / 2, (T + Z) / 2, h.w, lid(h) - h.h, T - Z)
          }
        }
      }
      // a raised sill keeps the water where it is
      if (wet) {
        for (const h of hs) {
          if (h.kind !== 'window' && h.kind !== 'vent' && !wetRoom(h.to)) {
            const a = h.u - h.w / 2
            const b = h.u + h.w / 2
            g.set(PANEL, [1.2, .8, .2], { rust: .9 }).slab(a, 0, .075, b, COAMING, T + .04, .025).set(STEEL, [1.1, 1.05,
              1], { rust: .5 }).slab(a, COAMING - .012, .07, b, COAMING, T + .045, .005)
            g.hit(h.u, COAMING / 2, (T + .115) / 2, h.w, COAMING, T - .035)
          }
        }
      }
      for (const [a, b] of segs) {
        if (b - a > .05 && !(behind(side, a) && behind(side, b))) {
          if (side === service) {
            const low = side === 'z0' || side === 'x1'
            const end = e => goesOn(room, low === !!e ? 1 : 0)
            const shut = [a === 0 && !end(0), b === len && !end(1)]
            passage({ c, g, room, T, live: live || !cut, cond: condName, doors: ways }, a, b, shut)
            shut.forEach((q, i) => {
              if (q) {
                g.set(...over, { rust: .6 }).slab(i ? b - .06 : a, 0, -BY, i ? b : a + .06, H, T - .012, .004)
              }
            }) /* what one sees of its end from a corridor without one */
            g.hit((a + b) / 2, H / 2, (T + IN) / 2, b - a, H, T - IN)
          }
          // tide line
          if (wet && tide) {
            g.solid = false
            g.set(DIRT, [.75, .8, .55], { grow: .9 }).slab(a + .02, tide - .03, T, b - .02, tide + .045, T + .02, .004)
            g.solid = true
          }
          if (side !== service) g.hit((a + b) / 2, H / 2, T / 2, b - a, H, T)
          g.set(STEEL, [.55, .55, .55], { ao: .45, rust: .7 }).quad([a, 0, T - .13], [b, 0, T - .13], [b, H, T - .13], [
            a,
            H,
            T - .13
          ])
          const a0 = a === 0 ? T : a + .16 * (a > 0)
          const b0 = b === len ? len - T : b - .16
          bays(a0, b0, side, len - T)
        }
      }
      if (hs.length < 1 || corr) { /* conduits along the whole wall */ }
      for (const h of hs) {
        if (h.kind === 'window') windowWall(h, len)
      }
      // prop slots, one per 3-4 m of unbroken wall
      for (const [a, b] of segs) {
        const L = b - a - (a === 0 ? T : .2) - (b === len ? T : .2)
        const s = a === 0 ? a + T : a + .2
        const n = Math.floor(L / 3.0)
        for (let i = 0; i < n; i++) {
          slots.push([side, s + (i + .5) * L / n, undefined, [a === 0 ? T : a + .12, b === len ? len - T : b - .12]])
        }
        if (corr && !n && L > 2) nooks.push([side, s + L / 2])
        if (!corr && !n && L > .7) {
          bits.push([side, s + L / 2, undefined, [a === 0 ? T : a + .12, b === len ? len - T : b - .12]])
        }
      }
    })
  }
  // one above the other in the same stretch of wall. below: the door on the floor there, if there is one
  function highDoors(L, below, len) {
    const w = Math.max(...L.map(h => h.w), below?.w || 0)
    const a = L[0].u - w / 2
    const b = L[0].u + w / 2
    const fill = (y0, y1) => {
      if (y1 - y0 < .05) return
      g.set(...over, { rust: .55 }).slab(a - .16, y0, 0, b + .16, y1, T, .01)
      g.hit((a + b) / 2, (y0 + y1) / 2, T / 2, w, y1 - y0, T)
    }
    if (!below) fill(0, L[0].e * DECK)
    L.forEach((h, i) => {
      const y = h.e * DECK
      const top = L[i + 1] ? L[i + 1].e * DECK : H
      fill(y + h.h, top)
      g.set(STEEL, [.9, .9, .9], { rust: .6 })
      for (const q of [h.u - h.w / 2, h.u + h.w / 2]) {
        g.slab(q - .07, y, -.005, q + .07, y + h.h, T + .06, .012)
      }
      g.slab(h.u - h.w / 2, y + h.h - .06, -.005, h.u + h.w / 2, y + h.h + .06, T + .06, .012)
      g.set(TREAD, [.8, .8, .8], { rust: .7 }).slab(h.u - h.w / 2, y - .02, 0, h.u + h.w / 2, y + .012, T + .1, .005)
      g.hit(h.u, y - .1, T / 2, h.w, .2, T)
    })
    if (room.type !== 'atrium' && !RING.has(room.type)) {
      for (const h of L) {
        const q = sides[sideNow].filter(o => o.kind !== 'window').map(o => o.u)
        const ok = s => {
          const x = h.u + s * 2.4
          return x > 1.2 && x < len - 1.2 && !q.some(u => Math.abs(u - x) < 1.5) && !L.some(o => o !== h && o.go === s)
        }
        h.go = ok(1) ? 1 : ok(-1) ? -1 : h.u < len / 2 ? 1 : -1
        const f = balcony(c, h, T, h.go)
        const p = g.pt([f[0], f[1], f[2]])
        const e = g.pt([f[3], f[4], f[5]])
        fronts.push([Math.min(p[0], e[0]), f[1] + .1, Math.min(p[2], e[2]), Math.max(p[0], e[0]), f[4],
          Math.max(p[2], e[2])])
      }
    }
  }
  // rusted through at the foot of the wall: where the rats really come out, if nothing stands in front of it. Throws no
  // dice. One or two to a room, a few in a corridor
  function rathole(x) {
    if (ratholes >= (corr || W * D > 60 ? 3 : 1) || chanceOf('which rat hole', room.seed, ratholes, x * 50 | 0) > .6) {
      return
    }
    ratholes++
    const at = g.pt([x, 0, T + .1])
    free([x - .12, 0, T, x + .12, .17, T + .3], () => {
      holes.push(at)
      const n = chanceOf('rat hole', room.seed, x * 37 | 0) * 40
      const z = T + (lin ? .034 : .017)
      const edge = (u, k) => {
        const a = Math.PI * u
        const q = 1 + Math.sin(u * 13 + n) * .09 + Math.sin(u * 29 + n * 3) * .06
        return [x - Math.cos(a) * (.068 + k * .022) * q, Math.sin(a) ** .8 * (.105 + k * .02) * q]
      }
      const solid = g.solid
      g.solid = false
      g.set(lin ? DIRT : STEEL, lin ? [.5, .4, .3] : [.55, .3, .16], { rust: lin ? 0 : 1, grow: .1 }).sheet(15, 2,
        (u, v) => {
          const [a, b] = edge(1 - u, 1 - v)
          return [a, b, z + (1 - v) * .002]
        })
      const n0 = g.n
      g.set(CERAMIC, [1, 1, 1], { rust: 0, grow: 0,
        ex: chanceOf('rat hole wall', room.seed, x * 37 | 0) < .5 ? 10 : 11 }).sheet(15, 2, (u, v) => {
          const [a, b] = edge(1 - u, 0)
          return [x + (a - x) * (1 - v), b * (1 - v), z + .0015]
        })
      for (let i = n0; i < g.n; i++) {
        const v = 1 - g.uv[i * 2 + 1]
        const [a, b] = edge(1 - g.uv[i * 2], 0)
        g.uv[i * 2] = (a - x) * v
        g.uv[i * 2 + 1] = b * v
      }
      g.solid = solid
    })
  }
  function torn(x0, x1, y0, y1, w) { // a piece of wall is gone: guts of the ship
    {
      const p = g.pt([(x0 + x1) / 2, (y0 + y1) / 2, T])
      const e = g.pt([(x0 + x1) / 2, (y0 + y1) / 2, T + 1])
      if (w > .55) {
        tears.push({ p, n: [Math.round(e[0] - p[0]), Math.round(e[2] - p[2])], w, y0, y1 })
      }
    }
    for (let q = 0; q < 5; q++) {
      const y = r.r(y0 + .05, y1 - .05)
      if (q < 3) {
        cable(c, [x0 + .02, y, T - .07], [x1 - .02, r.r(y0, y1), T - .07], r.r(-.05, .15), r.r(.008, .022),
          r.pick([[1, 1, 1], [1, 1, 1], [5, 1, .7], [4, 3.2, .7]]))
      } else {
        pipe(c, [[x0, y, T - .08], [x1, y, T - .08]], r.r(.015, .035), [1, .8, .6])
      }
    }
    if (r.chance(.6)) {
      free([x0, y0 + .1, T, x1, y1, T + .25], r =>
        dangling(c, [x0 + w * r.r(.2, .8), y0 + (y1 - y0) * .8, T - .02], (y1 - y0) * .9, r.i(2, 5)))
    }
    if (r.chance(.4) && w > .7) {
      free([x0, 0, T, x1, .4, T + .85], r =>
        g.push().move(x0 + w / 2, .02, T + .4).rotY(r.r(0, 3)).rotX(-1.5 + r.r(0, .1)).set(PANEL, wallTint, {
          rust: .9
        }).slab(-w * .45, -.4, 0, w * .45, .4, .02, .008).pop())
    }
    torns++
    if (y0 > .1) {
      rathole(x0 + w / 2)
    } else {
      const x = x0 + w / 2
      const at = g.pt([x, 0, T + .1])
      free([x - .12, 0, T, x + .12, .17, T + .3], () => holes.push(at))
    }
    if (w > .5 && y1 - y0 > .6) {
      innards(c, diceFor('innards', room.seed, torns), x0, x1, Math.max(y0, lin ? .5 : y0), Math.min(y1, 2.4), T, live,
        condName, free, Math.min(y1, 4.2), y0)
    }
  }
  function hang(x0, x1, z, a, b, side) {
    // something somebody hung up
    const pc = POSTERS[room.type]
    if (pc && !big && x1 - x0 > .62 && condName !== 'foul' &&
      chanceOf('picture', room.seed, x0 * 8 | 0, side.charCodeAt(0) * 2 + +side[1]) <
        pc[0] * (condName === 'green' ? .5 : 1) &&
      !(room.main && Math.abs((a + b) / 2 - (x0 + x1) / 2) < 1.7) && !nearFrame(g.pt([(x0 + x1) / 2, 0, T]), .5))
    {
      // unless something came to stand there
      const s = numberOf('which picture', room.seed, x0 * 8 | 0, side.charCodeAt(1))
      const q = ((s >> 8) % 100) / 100
      free([(x0 + x1) / 2 - .3, 1.4, T, (x0 + x1) / 2 + .3, 2.2, T + .2], () => {
        const at = g.pt([(x0 + x1) / 2, 0, T])
        if (along.some(q => Math.hypot(q[0] - at[0], q[2] - at[2]) < 1.05)) return
        hung.push(at)
        g.solid = false
        g.push().move((x0 + x1) / 2 + (q - .5) * .08, 1.78 + ((s >> 4) % 10) * .008, z).rotZ((q - .5) * .07)
        const ex = pc[1][s % pc[1].length]
        const name = PICTURED[ex]
        const seed = numberOf('crooked', room.seed, s & 255)
        if (name) {
          prints.push({ name, seed, level: condName === 'kept' ? 'kept' : condName === 'worn' ? 'worn' : 'foul',
            m: g.m.slice() })
        } else {
          g.set(PAPER, [1, .97, .88], { ex, rust: .5, grow: .5 }).slab(-.24, -.32, 0, .24, .32, .004, .001)
        }
        const [pw, ph] = name ? [.205, .325] : [.22, .3]
        g.set(STEEL, [1.6, 1.6, 1.6], { rust: .4 })
        for (const [u, v] of [[-pw, ph], [pw, ph], [-pw, -ph]]) {
          g.slab(u - .012, v - .012, .003, u + .012, v + .012, .007, .001)
        }
        g.hit(0, 0, .03, .46, .66, .06)
        g.pop()
        g.solid = true
      }, posters)
      for (let i = 0; i < 4; i++) r.f()
    }
  }
  const spill = x => {
    const p = g.pt([x, 0, -1])
    const n = roomAt(room.cx + Math.floor(p[0] / CELL), room.cy, room.cz + Math.floor(p[2] / CELL))
    return !!n && n !== room && (n.type === 'corridor') !== corr &&
      !['lift', 'ladder', 'stairs', 'duct', 'tram', 'freezer'].includes(corr ? n.type : room.type)
  }
  function bays(a, b, side, inner) {
    const L = b - a
    const tone = st[1] === TILE && TILED ? TILED.wall : wallTint
    if (L < .08) return
    const n = Math.max(1, Math.round(L / (H > 9 ? 2 : 1.15)))
    const w = L / n
    const layer = st[1] === TILE ? TILE : PANEL
    // panels meet in a joint
    const tiled = !lin && layer === TILE
    const joint = x => tiled && x > a + .1 && x < b - .1 ? Math.round(x / PITCH) * PITCH : x
    // the line of light along a moulded wall: a soft lamp for every few metres that are lit. It only shines where no
    // ceiling lamp does (collectLamps)
    let from = null
    const strip = to => {
      if (from === null) return
      const m = Math.ceil((to - from) / 4.5)
      const q = lin.line || [.75, .7, .6]
      for (let j = 0; j < m; j++) {
        const p = g.pt([from + (to - from) * (j + .5) / m, 1.17, T + .65])
        if (lamps.some(l => l[8] && Math.hypot(l[0] - p[0], l[2] - p[2]) < 3.4)) continue
        lamps.push([...p, ...q.map(v => Math.min(1, v) * .42), 1, 3.9, 1])
      }
      from = null
    }
    for (let i = 0; i < n; i++) {
      const x0 = joint(a + i * w) - (i === 0 && a === T ? .02 : 0)
      const x1 = joint(a + (i + 1) * w) +
        (i === n - 1 && b === inner
          ? .02
          : 0) /* into the corner, or a black line shows where two walls do not quite meet */
      const missing = w > .5 && r.chance(.13 * cond.broken)
      const lh = big ? 4.2 : H
      const hs = lin
        ? (big ? [0, 2.2, 4.2, 6.3, H] : [0, H])
        : H > 9
        ? [0, .3, 2.2, 5.2, 9, 13, H]
        : big
        ? [0, .3, 2.2, 4.2, 6.3, H]
        : tiled
        ? [0, PITCH * 2, PITCH * 7, PITCH * 15, H]
        : [0, .28, 1.12, 2.35, H]
      if (!lin || missing) strip(x0)
      if (lin && !missing) {
        if (bay(g, ln, lin, x0, x1, T, lh, i)) {
          from ??= x0
          if (i === n - 1) strip(x1)
        } else {
          strip(x0)
        }
        hang(x0, x1, T + (lin.kind === 'moulded'
          ? .018
          : lin.kind === 'boards' || lin.kind === 'panelled'
          ? .004
          : lin.kind === 'tiled' && !lin.line
          ? .016
          : 0), a, b, side)
      } else if (lin) torn(x0, x1, .02, lh, w)
      for (let k = lin ? big ? 2 : 9 : 0; k < hs.length - 1; k++) {
        const y0 = hs[k]
        const y1 = hs[k + 1]
        const z = T - r.r(0, .012)
        const top = k === hs.length - 2
        if (k === 0) {
          g.set(STEEL, [.8, .8, .8], { rust: .8, grow: .8 }).slab(x0 + .004, y0, T - .1, x1 - .004, y1 - .006, T + .015,
            .012)
          continue
        }
        // torn-off panel: guts of the ship
        if (missing && k === (i % 2) + 1 || r.chance(.035 * cond.broken)) {
          torn(x0, x1, y0, y1, w)
          continue
        }
        const kind = r.f()
        const lay = layer === TILE || !top || duo ? layer : STEEL
        const wallTint = duo ? duo[y1 < (big ? 2.4 : 1.3) ? 0 : 1] : tone
        // louvred: used air goes back through it, from the room to the corridor
        if (kind < .1 && w > .6 && lay === PANEL && spill((x0 + x1) / 2)) {
          g.set(STEEL, [.7, .7, .7], { ao: .5 }).slab(x0 + .01, y0 + .01, T - .1, x1 - .01, y1 - .01, T - .06, .004)
          g.set(PANEL, wallTint, { rust: .7 })
          for (let y = y0 + .05; y < y1 - .05; y += .06) {
            g.push().move((x0 + x1) / 2, y, T - .02).rotX(.6)
            g.box(0, 0, 0, w - .06, .05, .008, .003)
            g.pop()
          }
          for (const x of [x0 + .02, x1 - .02]) {
            g.slab(x - .02, y0 + .01, T - .1, x + .02, y1 - .01, T + .01, .004)
          }
        } else {
          // the joint is a shallow groove in the plates themselves
          g.set(lay, top && lay === STEEL ? [1, 1, 1] : wallTint, { rust: .5 + r.r(-.15, .3) })
          if (tiled) {
            g.skip = [numberOf('skip across', room.seed, i) % 8, numberOf('skip along', room.seed, k, i) % 8]
            g.slab(x0, y0, T - .1, x1, y1, T - .006, 0)
            g.skip = null
          } else {
            g.press(x0, y0, x1, y1, z, JOINT[g.low || 0], T - .022, { zb: T - .1 })
          }
          // raised inner plate: soft edges, a square one is a black line one dot wide from across the room
          if (kind > .85 && w > .7 && k > 0) {
            if (tiled) {
              g.rng?.f()
            } else {
              g.press(x0 + .12, y0 + .1, x1 - .12, y1 - .1, z + .02, JOINT[g.low || 0] * 1.4, z - .002, { k: .75 })
            }
          }
          if (k === 2 && !big) {
            hang(x0, x1, tiled ? T - .002 : z + (kind > .85 ? .028 : .004), a, b, side)
          }
          if (kind > .6 && kind < .66 && !top && (corr || k > 1)) {
            g.solid = false
            g.set(PAPER, [1, .95, .8], { ex: 4 + r.i(0, 3), rust: .5 }).slab(x0 + .1, y1 - .42, z, x0 + .42, y1 - .12,
              z + .004, .001)
            g.solid = true
          }
        }
      }
      if (!lin && i > 0 && r.chance(corr || big ? .5 : .25)) {
        r.f()
        ribs.push([g.m.slice(), x0])
      }
    }
    // district stripe
    if (corr && !lin && L > .5 && r.chance(condName === 'foul' ? .5 : .9)) {
      g.set(PANEL, district.col.map(v => v * 1.9), { rust: .6 }).slab(a + .02, 1.24, T, b - .02, 1.36, T + .031, .003)
    }
    if (room.main && L > 3.2 && condName !== 'foul' && r.chance(.45)) {
      const s = `DECK ${room.cy}  ${sectionName(sx, room.cy, sz)}`
      plates.push([g.pt([(a + b) / 2, 0, T]), s.length * .052 + .85])
      signs.push(g.aabb((a + b) / 2, 1.83, T + .05, s.length * .104 + .28, .32, .1))
      g.set(STEEL, [.8, .8, .8], { rust: .5 }).slab((a + b) / 2 - s.length * .052 - .12, 1.68, T,
        (a + b) / 2 + s.length * .052 + .12, 1.98, T + .05, .008)
      text(g, s, (a + b) / 2, 1.83, T + .052, .2, [.03, .035, .03], { width: s.length * .104 + .16 })
    }
    // conduits
    // nothing runs across the deck signs, or over the padding of the flying hall
    if (room.type === 'ladder' || room.type === 'drift') return
    // water and coolant only where the plan brings them
    const COATS = [[.7, .7, .72]] /* cables, everywhere */
    if (!planned(room) || flow.has('water')) COATS.push([1.5, .85, .55])
    if (!planned(room) || flow.has('coolant')) COATS.push([.55, .85, .8])
    // it stops at whatever tall thing stands there, as if it went in
    const m = corr ? r.i(1, 4) : lin ? 0 : r.i(0, 2)
    for (let i = 0; i < m && L > .7; i++) {
      const y = (big ? 3 : 2.4) + i * .13
      const R = r.pick([.02, .03, .045])
      const col = r.pick(COATS)
      const m = g.m.slice()
      const kept = f => c.keep?.some(b => [0, 1, 2].every(j => b[j] < f[j + 3] && b[j + 3] > f[j]))
      late.push(() => {
        g.push()
        g.m = m
        let x = a - .02
        let s = x
        const run = e => {
          const i = g.ni
          const inA = s < a && a > T + .01
          const inB = e > b && b < frames[side][3] - T - .01
          const P = [[s, y, T + .1], [e, y, T + .1]]
          if (e - s < .5) return /* beside a door it turns into the wall, with a collar round it */
          if (inA) P.splice(0, 1, [a + .05 + R, y, T - .02], [a + .05 + R, y, T + .1])
          if (inB) P.splice(-1, 1, [b - .05 - R, y, T + .1], [b - .05 - R, y, T - .02])
          pipe(c, P, R, col)
          if (inA) rose(g, a + .05 + R, y, T + .004, R * 1.7)
          if (inB) rose(g, b - .05 - R, y, T + .004, R * 1.7)
          pipes.push([i, g.ni])
        }
        for (; x < b; x += .1) {
          if (meets(g.aabb(x + .05, y, T + .1, .1, .06, .06), .01) || kept(g.aabb(x + .05, y, T + .1, .1, .06, .06))) {
            if (s !== null) run(x + .03)
            s = null
          } else if (s === null) s = x - .03
        }
        if (s !== null) run(b + .02)
        g.pop()
      })
    }
    if (r.chance(.35)) {
      const x = r.r(a, b)
      if (condName !== 'kept') rathole(x)
    }
  }
  function nameplate(h, x, z) { // what is behind this door
    if (condName !== 'kept' && r.chance({ worn: .08, green: .25, foul: .3 }[condName])) return
    const osx = secX(h.ot[0])
    const osz = secZ(h.ot[2])
    let s = h.kind === 'gate' && corr
      ? sectionName(osx, room.cy, osz)
      : h.to.type === 'corridor'
      ? (corr ? '' : 'EXIT')
      : nameOf(h.to)
    let col = h.kind === 'gate'
      ? DISTRICTS[districtOf(osx, room.cy, osz)].col
      : h.to.type === 'corridor'
      ? [.05, .22, .1]
      : corr
      ? lookOf(h.to).col
      : district.col
    if (!s) return
    if (h.to.type !== 'corridor' && h.kind !== 'gate' && s.length < 9) {
      s += ' ' + String(h.to.i).padStart(2, '0')
    }
    g.set(STEEL, [.8, .8, .8], { rust: .5 }).slab(x - h.w / 2 - .1, h.h + .19, z - .01, x + h.w / 2 + .1, h.h + .43,
      z + .03, .006)
    text(g, s, x, h.h + .31, z + .032, .2, col, { lamp: 1, width: h.w + .14,
      ink: live || !cut && condName === 'kept' ? 2 : 0 })
  }
  function windowWall(h, len) {
    const side0 = Object.values(sides).flat()
    // between a corridor and a room: thick glass in a rounded frame, and on the room's side perhaps a blind
    if (h.pane) {
      const a = h.u - h.w / 2
      const b = h.u + h.w / 2
      const y0 = h.y0
      const y1 = h.h
      const q = diceFor('high opening', room.seed, h.u * 4 | 0, side0.indexOf(h) + 2)
      const E = { rust: .45, grow: .35, ex: 4 }
      g.hit(h.u, y0 / 2, T / 2, h.w, y0, T)
      g.hit(h.u, (y1 + H) / 2, T / 2, h.w, H - y1, T)
      g.hit(h.u, (y0 + y1) / 2, T / 2, .04, y1 - y0, T)
      const glass = { key: h.key, at: [], blind: null }
      for (const s of [-1, 1]) {
        glass.at.push(g.colliders.length)
        g.hit(h.u + s * (h.w / 4 + .01), (y0 + y1) / 2, T / 2, h.w / 2 - .02, y1 - y0, T)
      }
      panes.push(glass)
      const own = st[1] === TILE && TILED ? [TILE, TILED.wall] : null
      if (duo) {
        g.set(PANEL, duo[0], { rust: .6 })
      } else {
        g.set(...(own || over), { rust: .6 })
      }
      g.slab(a, 0, 0, b, y0 - .04, T, .012)
      g.set(...(own || over), { rust: .6 }).slab(a, y1 + .04, 0, b, H, T, .012)
      g.set(CERAMIC, [.93, .92, .88], E).slab(a - .05, y0 - .09, .02, b + .05, y0, T + .05, .02).slab(a - .05, y1, .02,
        b + .05, y1 + .09, T + .05, .02).slab(a - .05, y0, .02, a + .04, y1, T + .045, .02).slab(b - .04, y0, .02,
          b + .05, y1, T + .045, .02)
      const was = g.solid
      g.solid = false
      for (const [x, s] of [[a + .04, 1], [b - .04, -1]]) {
        for (const [y, t] of [[y0, 1], [y1, -1]]) {
          g.push().move(x + s * .035, y + t * .035, T / 2 + .03).rotZ(s * t * -Math.PI / 4).box(0, 0, 0, .15, .05,
            T - .02, .01)
          g.pop()
        }
      }
      g.set(RUBBER, [.2, .2, .2], { rust: 0 })
      for (const y of [y0 + .008, y1 - .008]) {
        g.slab(a + .04, y - .008, .02, b - .04, y + .008, .05, 0)
      }
      for (const x of [a + .048, b - .048]) g.slab(x - .008, y0, .02, x + .008, y1, .05, 0)
      g.set(CERAMIC, [.93, .92, .88], E).slab(h.u - .018, y0, .015, h.u + .018, y1, .07, .006)
      if (!corr) {
        const f = q.f()
        const lo = f < .5 ? 0 : f < .8 ? q.r(.12, .45) : q.r(.6, 1)
        const n = Math.round((y1 - y0) / .05)
        const k = Math.max(2, Math.round(n * lo))
        const tilt = q.r(.2, 1.1)
        const skew = q.chance(.25) ? q.r(-.05, .05) : 0
        const i0 = g.ni
        g.set(STEEL, [1.25, 1.22, 1.1], { rust: .3 }).slab(a + .05, y1 - .035, T + .05, b - .05, y1 + .005, T + .09,
          .005)
        for (let i = 0; i < k; i++) {
          const y = y1 - .05 - i * (lo < .1 ? .009 : .05)
          g.push().move(h.u, y, T + .07).rotZ(skew * i / n * 2).rotX(lo < .1 ? 0 : tilt)
          g.quad([-h.w / 2 + .06, 0, -.022], [-h.w / 2 + .06, 0, .022], [h.w / 2 - .06, 0, .022], [h.w / 2 - .06, 0,
            -.022], [0, 1, 0]).quad([-h.w / 2 + .06, -.001, .022], [-h.w / 2 + .06, -.001, -.022], [h.w / 2 - .06,
              -.001, -.022], [h.w / 2 - .06, -.001, .022], [0, -1, 0])
          g.pop()
        }
        if (lo > .3) glass.blind = [i0, g.ni]
        g.solid = was
        if (lo < .5) surfs.push(g.pt([h.u - .5, y0 + .005, T * .6]))
        return
      }
      g.solid = was
      return
    }
    if (h.port) {
      return viewport({ g, T, H, tint: wallTint, accent, surf: p => surfs.push(g.pt(p)) }, h)
    }
    const a = h.u - h.w / 2
    const b = h.u + h.w / 2
    const y0 = h.y0
    const top = y0 + h.h - (y0 ? .6 : 0)
    if (y0) {
      g.set(PANEL, wallTint, { rust: .6 }).slab(a, 0, 0, b, y0, T + .25, .03)
      g.hit(h.u, H / 2, T / 2, h.w, H, T + .2)
    }
    g.set(PANEL, accent, { rust: .75 }).slab(a, top, 0, b, H, T + .1, .02)
    const n = Math.round(h.w / (room.space ? 1.7 : 3.6))
    for (let i = 0; i <= n; i++) {
      const x = a + i * h.w / n
      g.set(STEEL, [.9, .88, .85], { rust: .8, grow: .16 }).slab(x - .07, y0, -.05, x + .07, top, T + .16, .03)
    }
  }

  // floor and ceiling
  const laid = corr && !wet && condName !== 'foul' ? underfoot(lin) : null
  // Overgrown, but not a lawn: moss comes in from the walls and lies in patches, some rooms far gone and some hardly
  // touched. The floor is cut into squares of a metre to carry that
  const patchy = (condName === 'green' || condName === 'foul') && !['garden', 'arbor'].includes(room.type)
  const floor0 = g.n
  const mr = diceFor('moss', room.seed)
  const lush = mr.f()
  const ph = [mr.f() * 9, mr.f() * 9, mr.f() * 9]
  // shows: as gr in uber(). needs: the other way round
  let thing0 = 0
  const reach = Math.min(4, Math.min(W, D) * .32)
  const shows = (q, G) => 2 * q * (G + Math.max(q - .52, 0) * 1.5)
  const needs = (S, G) => {
    const q = S / Math.max(2 * G, 1e-6)
    return Math.min(1, q <= .52 ? q : (1.56 - 2 * G + Math.sqrt((2 * G - 1.56) ** 2 + 12 * S)) / 6)
  }
  // the lift cab must be the same on every deck
  const rusty = condName !== 'kept' && !['lift', 'tram', 'duct'].includes(room.type)
  // all: walls, floor and ceiling. Things have less moss than what is around them, never more, but always a share of it
  // (owner: a clean desk in an overgrown room looks wrong), and keep more of their own rust. Between pieces of steel in
  // one wall the differences are halved
  const even = (from, to, all) => {
    const seen = new Map()
    const mean = Math.min(255, .6 * 255 * g.kr)
    let e = null
    let last = -1
    for (let i = from; i < to; i++) {
      const m = i * 4
      const own = patchy ? g.mat[m + 2] : 0
      const ro = rusty && (g.mat[m] < 5 || g.mat[m] === CERAMIC && g.mat[m + 3] === 4) ? g.mat[m + 1] : 0
      if (!own && !ro) continue
      const x = g.pos[i * 3]
      const y = g.pos[i * 3 + 1]
      const z = g.pos[i * 3 + 2]
      const up = Math.max(0, g.nor[m + 1] / 127)
      const k = (Math.round(x * 8) + 512) * 4194304 + (Math.round(y * 8) + 512) * 2048 + Math.round(z * 8) + 512
      if (k !== last) {
        last = k
        e = seen.get(k)
      }
      if (!e) {
        const a = Math.round(x * 8) / 8
        const b = Math.round(y * 8) / 8
        const c = Math.round(z * 8) / 8
        const G = growthAt(a + org[0], b + org[1], c + org[2])
        const v = soft(a, b, c, G)
        const R = rusty ? rustAt(a + org[0], b + org[1], c + org[2]) : 1
        seen.set(k, e = [v, G, rusty ? rot(a, b, c, v) * (.3 + .7 * R) / Math.max(.25, R) : 1])
      }
      if (own) {
        const low = Math.max(0, 1 - y / 1.2) ** 2 * (1 + 2 * y / 1.2) * .22
        const q = 255 * Math.min(1, needs(e[0] / (.55 + .6 * up + low), e[1]))
        if (g.mat[m] === M.TIMBER) {
          const rot = 255 * Math.min(1, .2 + .6 * e[0])
          g.mat[m + 1] = all && own > 50 ? rot : Math.min(own + .3 * rot, rot)
        } /* sound where it is dry */
        if (g.mat[m] === CERAMIC && g.mat[m + 3] === 2) g.mat[m + 3] = 4 /* enamel and china too */
        g.mat[m + 2] = all && own > 50 ? q : Math.min(own + .3 * q, q)
      }
      if (ro) {
        g.mat[m + 1] = Math.min(255, (all && up < .8 && ro > 40 ? (ro + mean) / 2 : ro) * e[2])
      }
    }
  }
  // the open deck of a big hall is bare steel: it rusts, there is little for moss to hold on to
  const plate = big && [STEEL, TREAD, GRATE].includes(st[0]) ? .35 : 1
  // glazed tiles and smooth shells give it less to hold on to, and the floor along them follows
  const hold = .3 + 1.4 * (lin ? { papered: .5, tiled: .5, moulded: .3 }[lin.kind] ?? .35 : st[1] === TILE ? GLAZE : .5)
  // Which way this room is damp, and its map: moss.js. The map is made last of all, when the leaks and burst pipes are
  // known
  let soft = null
  let rot = null
  const dampen = () => {
    const doors = []
    if (!wet) {
      for (const s in sides) {
        for (const h of sides[s]) {
          if (h.to && !['window', 'vent', 'fan', 'duct'].includes(h.kind)) {
            const c = conditionOf(h.to)
            const [x, z] = s === 'z0' ? [h.u, 0] : s === 'z1' ? [W - h.u, D] : s === 'x0' ? [0, D - h.u] : [W, h.u]
            doors.push([x, z, c === 'green' || c === 'foul'
              ? .22 + .5 * growthAt(org[0] + x, org[1], org[2] + z)
              : c === 'worn'
              ? .22
              : .12])
          }
        }
      }
    }
    const springs = []
    for (const q of c.drips) {
      springs.push({ p: [q.p[0], 0, q.p[2]], r: 2.6 }, { p: [q.p[0], H, q.p[2]], r: 2.2 })
    }
    for (const a of c.airs) {
      if (a.t === 'steam') {
        springs.push({ p: a.p.map((v, i) => v + a.n[i] * .35), r: 3.4, hot: 1 })
      }
    }
    soft = mossMap({ room, W, D, H, T, org, hold, foul: condName === 'foul', low: room.cy < 2, doors, springs, plate,
      tide: wet ? tide : -1, fresh: chanceOf('fresh water', sx, room.cy, sz) < .35 })
    rot = rusty &&
      rustMap({ W, D, H, drips: c.drips.map(q => q.p), jets: c.airs.filter(a => a.t === 'steam').map(a => a.p),
        tide: wet ? tide : -1 })
  }
  const pieces = (p, uv, up = 1, step = 1) => {
    const len = (a, b) =>
      patchy || rusty ? Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / (patchy ? step : 2))) : 1
    const nu = len(p[0], p[1])
    const nv = len(p[0], p[3])
    const at = (a, u, v) =>
      a[0].map((_, i) => (a[0][i] * (1 - u) + a[1][i] * u) * (1 - v) + (a[3][i] * (1 - u) + a[2][i] * u) * v)
    const uvs = [0, 2, 4, 6].map(i => [uv[i], uv[i + 1]])
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / nu, b / nv])
        g.quad(...c.map(q => at(p, ...q)), [0, up, 0], c.flatMap(q => at(uvs, ...q)))
      }
    }
  }
  const uvo = [org[0] % 64, org[2] % 64]
  const floors = []
  const flat = (y, up, x0, z0, x1, z1, lay, tint, o) => {
    g.set(lay, tint, o)
    if (up && !y) floors.push({ b: [x0, z0, x1, z1], k: g.k.slice(), tint })
    const uv = up
      ? [x0 + uvo[0], z1 + uvo[1], x1 + uvo[0], z1 + uvo[1], x1 + uvo[0], z0 + uvo[1], x0 + uvo[0], z0 + uvo[1]]
      : [x0, z0, x1, z0, x1, z1, x0, z1]
    up
      ? pieces([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], uv)
      : pieces([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], uv, -1, big ? 3 : 1.5)
  }
  const { tree, grow } = overgrowth({ g, r, c, room, W, D, H, T, big, cond, condName, density, growth, sides, crossing,
    inWall, taken, plant, vine, bulb, thinned })
  const isLadder = room.type === 'ladder'
  const hole = [W / 2 - .55, D / 2 - .55, W / 2 + .55, D / 2 + .55]
  if (isTram) {
    const q = g.kd
    g.kd = .05
    g.push()
    if (room.open === 'z1') g.move(W, 0, D).rotY(Math.PI)
    car(c, g, r)
    g.pop()
    g.kd = q
  } else if (room.type === 'stairs') {
    const side = ['z0', 'z1'].find(s => sides[s].length) || 'z0'
    const steps = stairs({ c, g, room, W, D, T, H, flat, side, floorLay: [st[0], [.9, .9, .9], { rust: .7 }] })
    for (const s of ['z0', 'z1', 'x0', 'x1']) wall(s)
    built = g.colliders.length
    shell = g.ni
    thing0 = g.n
    g.kd = .16
    steps()
    deckSigns(side)
    runLate()
  } else if (duct) {
    sheets = tunnel({ c, g, room, W, D, sides, inWall, wall, cond: condName, live })
  } else {
    if (isLadder && room.down) {
      for (const [x0, z0, x1, z1] of [[0, 0, W, hole[1]], [0, hole[3], W, D], [0, hole[1], hole[0], hole[3]], [hole[2],
        hole[1], W, hole[3]]])
      {
        flat(0, 1, x0, z0, x1, z1, st[0], [.9, .9, .9], { rust: .7 })
        g.hit((x0 + x1) / 2, -.12, (z0 + z1) / 2, x1 - x0, .24, z1 - z0)
      }
      for (const [x, z, sx, sz] of [[W / 2, hole[1], 1.2, .1], [W / 2, hole[3], 1.2, .1], [hole[0], D / 2, .1, 1.2], [
        hole[2],
        D / 2,
        .1,
        1.2
      ]]) {
        g.set(PANEL, [1.2, .85, .2], { rust: .9 }).box(x, -.09, z, sx, .24, sz, .01)
      }
    } else {
      const tint = room.type === 'cinema'
        ? tr.pick([[.75, .17, .14], [.62, .2, .28], [.28, .38, .6], [.68, .42, .16]])
        : room.type === 'hearth'
        ? [.42, .25, .15]
        : TILED
        ? TILED.floor
        : st[0] === PANEL
        ? [.45, .43, .4]
        : [.85, .85, .85]
      if (laid) { // people do not live three hundred years on bare grating
        const X = room.along === 'x'
        const q = room.main ? .75 : .62
        const m = (X ? D : W) / 2
        const L = X ? W : D
        const strip = (a, b, y, lay, t, o) => {
          g.set(lay, t, { rust: .2, grow: .5, ...o })
          const P = X ? [[0, b], [L, b], [L, a], [0, a]] : [[a, L], [b, L], [b, 0], [a, 0]]
          pieces(P.map(([x, z]) => [x, y, z]), P.flatMap(([x, z]) =>
            X ? [z + uvo[1], x + uvo[0]] : [x + uvo[0], z + uvo[1]]
          ))
        }
        if (lin.kind === 'boards') {
          boards(g, diceFor('boards', room.seed), W, D, laid[1], X, pieces)
        } else {
          strip(0, 2 * m, 0, ...laid)
        }
        const col = district.col.map(v => .06 + v * .9)
        if (lin.kind === 'papered' || lin.kind === 'boards') {
          strip(m - q, m + q, .006, M.CARPET, col)
          for (const s of [-1, 1]) {
            strip(m + s * (q - .09) - .025, m + s * (q - .09) + .025, .009, M.CARPET, [.75, .62, .38])
          }
        } else {
          for (const s of [-1, 1]) {
            strip(m + s * q - .04, m + s * q + .04, .004,
              lin.kind === 'moulded' || lin.kind === 'tiled' || lin.kind === 'poured' ? PANEL : M.CARPET, col.map(v =>
                v * 1.6
              ), { rust: .5 })
          }
        }
      } else if (corr) {
        const X = room.along === 'x'
        if (X) {
          flat(0, 1, 0, 0, W, D / 2 - .45, TREAD, tint)
          flat(0, 1, 0, D / 2 - .45, W, D / 2 + .45, GRATE, tint)
          flat(0, 1, 0, D / 2 + .45, W, D, TREAD, tint)
        } else {
          flat(0, 1, 0, 0, W / 2 - .45, D, TREAD, tint)
          flat(0, 1, W / 2 - .45, 0, W / 2 + .45, D, GRATE, tint)
          flat(0, 1, W / 2 + .45, 0, W, D, TREAD, tint)
        }
      } else if (lin?.floor && !wet && (st[0] === PANEL || st[0] === TREAD) && !big) {
        lin.floor[0] === M.TIMBER
          ? boards(g, ln, W, D, lin.floor[1], W >= D, pieces)
          : flat(0, 1, 0, 0, W, D, ...lin.floor, { grow: lin.flip ? .1 : .5, ex: lin.ex })
      } else {
        flat(0, 1, 0, 0, W, D, st[0], tint, { ex: TILED ? TILED.ex : 0,
          grow: room.type === 'garden' || room.type === 'arbor' ? 1 : .5 })
      }
      if (room.trails) {
        floorLines({ g, r: diceFor('floor lines', room.seed), room, put: pieces,
          gone: { kept: .03, worn: .14, green: .24, foul: .4 }[condName] })
      }
      g.hit(W / 2, -.15, D / 2, W, .3, D)
    }
    // how much there really is: dampen(), at the end
    if (patchy) {
      for (let i = floor0; i < g.n; i++) {
        if (g.nor[i * 4 + 1] > 100) g.mat[i * 4 + 2] = 255
      }
    }
    const ch = isLadder && room.up
      ? [[0, 0, W, hole[1]], [0, hole[3], W, D], [0, hole[1], hole[0], hole[3]], [hole[2], hole[1], W, hole[3]]]
      : grates.reduce((L, o) => {
        const h = LOFT.hole
        const [a, b, e, f] = [o.x - h, o.z - h, o.x + h, o.z + h]
        return L.flatMap(q =>
          a >= q[2] || e <= q[0] || b >= q[3] || f <= q[1]
            ? [q]
            : [[q[0], q[1], q[2], b], [q[0], f, q[2], q[3]], [q[0], b, a, f], [e, b, q[2], f]].filter(q =>
              q[2] - q[0] > .01 && q[3] - q[1] > .01
            )
        )
      }, [[0, 0, W, D]])
    for (const q of ch) {
      flat(H - (isLadder && room.up ? .25 : 0), 0, ...q, corr || big ? STEEL : PANEL,
        corr || big ? [.8, .8, .8] : [.55, .55, .52], { ao: .85, rust: .75 })
    }
    const fitted = lin && !corr && !big && !isLadder && !isLift
    if (fitted) ceiling(g, diceFor('ceiling', room.seed), lin, W, D, H, T)
    // beams, ducts, broken ceiling panels
    if (!isLadder) {
      if (!fitted) {
        for (let x = 2; x < W; x += big ? 2 : 2) {
          if (room.along !== 'z') {
            g.set(STEEL, [.8, .78, .75], { rust: .85 }).slab(x - .06, H - (big ? .35 : .14), T, x + .06, H, D - T, .015)
          }
        }
      }
      if (!fitted && room.along === 'z') {
        for (let z = 2; z < D; z += 2) {
          g.set(STEEL, [.8, .78, .75], { rust: .85 }).slab(T, H - .14, z - .06, W - T, H, z + .06, .015)
        }
      }
      const alongX = room.along ? room.along === 'x' : W >= D
      const L = alongX ? W : D
      const Q = alongX ? D : W
      const P = (s, y, t) => alongX ? [s, y, t] : [t, y, s]
      const lane = ductLane({ room, W, D, H, T, big, fitted: lin && !corr && !big })
      // the rows the lamps will hang in (furnish): no pipe runs through them
      const lit = []
      const wide = lin && !corr && !big ? .34 : .18
      if (big || corr) {
        const q = big ? 6 : 5
        for (let t = Math.min(Q / 2, q / 2); t < Q; t += q) lit.push(Math.min(t, Q - 1))
      } else {
        const m = lampGrid(L, Q, H, lampShare(room))[1]
        for (let j = 0; j < m; j++) lit.push(Q * (j + .5) / m)
      }
      if (planned(room)) {
        plumb({ c, g, room, W, D, H, T, corr, cond: condName, sides, foot: T + .1 + (service?.[1] === '0' ? BY : 0) })
        if (corr) runs.push(...lanes(room))
      } else {
        for (let i = (q => !flow.has('water') && !flow.has('coolant') ? 0 : q)(
          fitted ? r.i(0, 1) : r.i(corr ? 3 : 1, corr ? 6 : 4)
        ); i--;) {
          let R = r.pick([.03, .05, .08, .13])
          let t = T + .15 + r.f() * (Q - 2 * T - .3)
          const lo = T + .15
          const span = Q - 2 * T - .3
          const held = t =>
            lit.some(a => Math.abs(a - t) < wide + R) || runs.some(([a, b]) => Math.abs(a - t) < b + R + .03) ||
            lane?.hi && t + R > lane.lo - .03 && t - R < lane.hi + .03
          // a low corridor: the thick ones keep to the sides, clear of the hanging boards
          if (corr && !room.main && R > .1) {
            const a = lo + .02
            const b = Q - lo - .02
            const p = t < Q / 2 ? [a, b] : [b, a]
            t = p.find(q => !held(q)) ?? t
            if (held(t)) R = .05
          }
          // never one inside another
          for (let k = 0; k < 24 && held(t); k++) t = lo + (t - lo + .13) % span
          runs.push([t, R])
          pipe(c, [P(0, H - .16 - R, t), P(L, H - .16 - R, t)], R,
            r.pick([[.7, .7, .72], [.7, .7, .72], [1.4, .8, .5], [.9, .5, .35], [.55, .85, .8]]),
            r.chance(.3) ? PANEL : STEEL)
        }
      }
      if (room.type !== 'planetarium') {
        for (let i = Math.ceil(W * D / 9); i--;) {
          const x = r.r(T + .3, W - T - .3)
          const z = r.r(T + .3, D - T - .3)
          if (!r.chance(cond.broken)) continue
          if (r.chance(.5)) dangling(c, [x, H, z], r.r(.3, big ? 3 : 1.1), r.i(2, 6))
          if (r.chance(.55)) {
            cable(c, [x, H - .02, z], [Math.min(W - T, Math.max(T, x + r.r(-2, 2))), H - .02,
              Math.min(D - T, Math.max(T, z + r.r(-2, 2)))], r.r(.1, big ? 1.6 : .55), r.r(.008, .025),
              r.pick([[1, 1, 1], [1, 1, 1], [5, 1, .7], [1, 2, 4]]), 11)
          }
        }
      }
    }
    // the damp stands low: up a tall wall the green gives out
    if (!lin && st[1] === TILE) g.kd = GLAZE
    for (const s of ['z0', 'z1', 'x0', 'x1']) wall(s)
    if (RING.has(room.type) && Object.values(highs).some(L => L.length)) {
      const was = c.r
      fronts.push(
        ...around(c, { W, D, T, seed: room.seed, decks: room.h, inWall,
          doors: Object.fromEntries(Object.keys(sides).map(s => [s, [...sides[s], ...highs[s]]])) })
      )
      c.r = was
    }
    built = g.colliders.length
    shell = g.ni
    if (big && patchy) {
      for (let i = floor0; i < g.n; i++) {
        const y = g.pos[i * 3 + 1]
        if (y > 1.8 && Math.abs(g.nor[i * 4 + 1]) < 40) {
          g.mat[i * 4 + 2] *= Math.max(.3, 1 - (y - 1.8) * .16)
        }
      }
    }
    thing0 = g.n
    // from here on it is things, not walls: metal and paint give moss little to hold on to
    g.kd = .16
    if (isLadder) {
      if (room.air) {
        for (const s in sides) {
          for (const h of sides[s]) {
            if (h.kind === 'duct') {
              inWall(s, () => {
                const q = g.solid
                g.solid = false
                collar(g, h.u, .012, h.w / 2, h.h, TUBE[+!!room.big].R - .005, TUBE[+!!room.big].y)
                g.solid = q
              })
            }
          }
        }
      }
      buildLadder()
    } else if (room.type === 'station') {
      buildStation()
    } else if (isLift) {
      buildLift()
    } else if (BUILD[room.type]) {
      r.shuffle(slots)
      const free = side => (u, w, y) =>
        !sides[side].some(h => Math.abs(h.u - u) < h.w / 2 + w && y < h.h + (h.port ? h.y0 : 0) + .25)
      BUILD[room.type]({ c, g, r, W, D, H, T, room, each: fn =>
        slots.forEach((q, i) =>
          stand(q, u =>
            inWall(q[0], () => {
              g.push().move(u, 0, T)
              fn(u, i, q[0])
              g.pop()
            }), i < 1 || room.giant)
        ), hull: room.open, innerSide: room.open === 'z0' ? 'z1' : 'z0', inner: free(room.open === 'z0' ? 'z1' : 'z0'),
        turn: fn => {
          g.push()
          if (room.open === 'z0')
            g.move(W, 0, D).rotY(Math.PI)
          fn()
          g.pop()
        }, walls: fn => {
          for (const s of ['z0', 'z1', 'x0', 'x1'])
            inWall(s, len =>
              fn(len, free(s)))
        } })
      if (room.type !== 'upside' &&
        (room.type !== 'quiet' && condName !== 'kept' || room.odd && room.type !== 'quiet'))
      {
        debris()
        grow(room.type === 'arbor' ? .07 : room.giant ? .3 : room.odd ? .4 : 1)
      }
      if (!room.den) {
        kit()
        if (room.must?.includes('floordrain') && !room.nest) grate()
      }
    } else {
      furnish()
    }
    runLate()
    if (room.type === 'fanroom') {
      for (const s in sides) {
        for (const h of sides[s]) {
          if (h.kind === 'fan') {
            inWall(s, len => {
              fanFrame(c, h.u, T, h.w / 2, h.h)
              const e = h.w / 2 + .4
              const w = (h.w + .3) / 9
              fanSwitch(c, h.u + (h.u + e + .25 < len ? e : -e), T, h.dead)
              const was = g.solid
              g.solid = false
              for (let i = 0; i < 9; i++) {
                g.set(PANEL, i & 1 ? [.1, .1, .1] : [1.3, .9, .18], { rust: .4 }).slab(h.u - w * 4.5 + i * w, .002,
                  T + .5, h.u - w * 3.5 + i * w, .008, T + .66, 0)
              }
              // somebody has been eating
              if (room.web) {
                const q = g.rng
                const lr = g.rng = diceFor('old silk', room.seed)
                for (let i = Math.ceil(room.web * 3); i--;) {
                  g.push().move(h.u + lr.r(-1, 1) * (h.w / 2 + .3), .01, T + lr.r(.35, 1)).rotY(lr.r(0, 6.3))
                  litter(g, lr)
                  g.pop()
                }
                g.rng = q
              }
              g.solid = was
            })
          }
        }
      }
    }
    if (corr) {
      hangSigns(g, room, doors, W, D, H, condName, live || !cut && condName === 'kept', r, runs)
    }
  }

  function buildLadder() {
    const y0 = room.down ? -.2 : 0
    const y1 = room.up ? DECK : 1.1
    const z = hole[1] + .02
    const Z = z + .06
    const YEL = [1.2, .85, .2]
    const P = { rust: .8, grow: .45 }
    g.solid = false
    g.set(PANEL, YEL, P)
    // where it ends, the sides open into two handrails to step out between
    for (const e of [-1, 1]) {
      const x = W / 2 + e * .24
      const X = W / 2 + e * .4
      g.set(PANEL, YEL, P)
      if (room.up || !room.down) {
        g.cyl([x, y0, Z], [x, y1, Z], .024, .024, 9)
      } else {
        g.cyl([x, y0, Z], [x, .3, Z], .024, .024, 9)
        g.tube([[x, .28, Z], [x + e * .012, .33, Z], [X - e * .012, .6, Z], [X, .65, Z], [X, .95, Z],
          ...Array.from({ length: 9 },
            (_, i) => [X, .97 + Math.sin(i * Math.PI / 8) * .15, Z - .17 + Math.cos(i * Math.PI / 8) * .17]), [X, .95,
          Z - .34], [X, .01, Z - .34]], .021, 9)
        g.solid = true
        g.hit(X, .55, Z - .2, .05, 1.1, .3)
        g.solid = false
      }
      g.set(STEEL, [.7, .7, .7], { rust: .6 })
      if (room.down) {
        g.slab(x - .03, -.12, hole[1] - .005, x + .03, -.05, Z, .003)
      } else {
        g.slab(x - .06, .02, Z - .07, x + .06, .032, Z + .07, .003)
        for (const q of [-.045, .045]) {
          g.cyl([x + q, .03, Z + .045], [x + q, .042, Z + .045], .009, .008, 6)
        }
      }
      if (room.up) g.slab(x - .025, H - .16, hole[1] - .06, x + .025, H - .1, Z, .003)
      if (!room.up && room.down) g.slab(X - .05, .005, Z - .39, X + .05, .017, Z - .29, .003)
    }
    // rungs in rubber sleeves
    g.set(PANEL, YEL, P)
    for (let y = room.down ? -.05 : .28; y < (room.up || !room.down ? y1 : .3); y += .3) {
      g.cyl([W / 2 - .24, y, Z], [W / 2 + .24, y, Z], .014, .014, 8, false)
      g.set(RUBBER, [.5, .5, .5], { rust: 0, grow: .1 }).cyl([W / 2 - .17, y, Z], [W / 2 + .17, y, Z], .0165, .0165, 8,
        false).set(PANEL, YEL, P)
    }
    g.solid = true
    if (!room.down) {
      g.set(STEEL).slab(hole[0], 0, hole[1] - .06, hole[2], .02, hole[1] + .3, .005)
    }
    const on = [W / 2, 0, Z + .42]
    const edge = [W / 2, 0, hole[3] + .34]
    const over = [W / 2, 0, hole[1] - .42]
    const at = (p, y) => g.pt([p[0], p[1] + y, p[2]])
    const way = (lo, top,
      y) => [lo ? at(edge, y) : at(on, y), at(on, y + .3), at(on, y + DECK - .1),
      top ? at(edge, y + DECK) : at(over, y + DECK)]
    const above = roomAt(room.cx, room.cy + 1, room.cz)
    c.use('ladder', [W / 2, 1.2, z + .1], { up: !!room.up, down: !!room.down,
      ups: room.up ? way(room.down, above?.up, 0) : null,
      downs: room.down ? way(roomAt(room.cx, room.cy - 1, room.cz)?.down, room.up, -DECK) : null })
    // a railing round the hole. The open side stops him too: he does not step into it by mistake
    if (room.down) {
      const was = g.rng
      g.rng = diceFor('railing', room.seed)
      for (const [x0, z0, x1, z1] of [[hole[0], hole[1], hole[0], hole[3]], [hole[2], hole[1], hole[2], hole[3]],
        ...(room.up ? [[hole[0], hole[1], hole[2], hole[1]]] : [])])
      {
        const p = [Math.sign(x0 + x1 - W) * .06, z0 === z1 ? -.06 : 0]
        if (room.up || x0 !== x1) railing(g, [x0 + p[0], z0 + p[1]], [x1 + p[0], z1 + p[1]], 0)
      }
      g.solid = true
      g.hit(W / 2, .5, hole[3] + .03, 1.1, 1, .05)
      if (!room.up) g.hit(W / 2, .5, hole[1] - .03, .74, 1, .05)
      g.rng = was
    }
    const up = risers(room)
    if (up) {
      up.forEach(([tint, R, band], i) => {
        const x = W - .72 - i * .17
        if (sides.z0.some(h => Math.abs(h.u - x) < h.w / 2 + .2)) return
        pipe(c, [[x, 0, .62], [x, H, .62]], R, tint, PANEL)
        g.set(PANEL, band, { rust: .3, grow: .1 }).cyl([x, 1.5, .62], [x, 1.62, .62], R + .002, R + .002, 12, false)
      })
    } else {
      for (let i = 0; i < 3; i++) {
        const s = slots.length && r.chance(.6) ? 1 : 0
        if (s) {
          const q = r.r(-1, 1)
          const x = q < 0 ? .7 - q * .28 : W - .7 - q * .28
          if (!sides.z0.some(h => Math.abs(h.u - x) < h.w / 2 + .25)) {
            pipe(c, [[x, 0, .62 + r.f() * .1], [x, H, .62 + r.f() * .1]], r.r(.03, .09))
          }
        }
      }
    }
    // one sign opposite each way in; a rescue line on a wall that has none
    const FACE = { z0: 'z1', z1: 'z0', x0: 'x1', x1: 'x0' }
    const bareW = ['z0', 'z1', 'x0', 'x1'].filter(s => !sides[s].length)
    const told = bareW.filter(s => sides[FACE[s]].length)
    if (!told.length && bareW.length) told.push(bareW[0])
    {
      const s = bareW.find(s => !told.includes(s))
      if (s) {
        inWall(s, len => {
          g.push().move(len / 2, 0, 0)
          rescue(g, room.seed, T)
          g.pop()
        })
      }
    }
    for (const s of told) {
      inWall(s, len => { // big enough to read from the crossroads
        const u = len / 2
        const low = room.down && room.up ? 1.64 : 1.88
        g.solid = false
        g.set(STEEL, [.32, .33, .34], { rust: .4, grow: .2 }).slab(u - 1.05, low, T + .085, u + 1.05, 2.56, T + .114,
          .006)
        for (const q of [-.7, .7]) {
          for (const y of [low + .1, 2.44]) {
            g.slab(u + q - .03, y - .03, T, u + q + .03, y + .03, T + .09, .003)
          }
        }
        g.solid = true
        text(g, 'DECK ' + room.cy, u, 2.35, T + .12, .34, [.03, .035, .03], { width: 2 })
        if (room.up) {
          text(g, `↑ ${room.cy + 1} ${districtOf(sx, room.cy + 1, sz).toUpperCase()}`, u, 2.02, T + .12, .2,
            DISTRICTS[districtOf(sx, room.cy + 1, sz)].col, { width: 2 })
        }
        if (room.down) {
          text(g, `↓ ${room.cy - 1} ${districtOf(sx, room.cy - 1, sz).toUpperCase()}`, u, room.up ? 1.78 : 2.02,
            T + .12, .2, DISTRICTS[districtOf(sx, room.cy - 1, sz)].col, { width: 2 })
        }
      })
    }
    ceilingLamp(W / 2 + 1, D / 2 + 1, .85)
    grow(.6)
  }
  // on the wall above the landing: which deck this is, and what is above and below
  function deckSigns(door) {
    inWall(door === 'z1' ? 'x0' : 'x1', len => {
      const u = door === 'z1' ? len - 1.5 : 1.5
      const dk = y => {
        const r = roomAt(room.cx, y, room.cz)
        return r && r !== room ? r : room
      }
      g.solid = false
      g.set(STEEL, [.32, .33, .34], { rust: .4, grow: .2 }).slab(u - 1.05, 1.5, T + .01, u + 1.05, 2.5, T + .03, .006)
      g.solid = true
      text(g, 'DECK ' + room.cy, u, 2.25, T + .036, .34, [.03, .035, .03], { width: 2 })
      const row = (y, s, q) =>
        text(g, `${s} ${q.cy} ${sectionName(sx, q.cy, sz)}`, u, y, T + .036, .2, lookOf(q).col, { width: 2 })
      if (room.up) row(1.92, '↑', dk(room.cy + 1))
      if (room.down) row(1.66, '↓', dk(room.cy - 1))
    })
    const [x, z] = door === 'z1' ? [W / 2, D - 1.5] : [W / 2, 1.5]
    ceilingLamp(x, z, .85)
    grow(.5)
  }
  // a freight cab: rails, a ribbed gate, a column of deck buttons by the door
  function buildLift() {
    const yel = [1.25, .85, .2]
    g.solid = false
    g.set(PANEL, yel, { rust: .6 })
    for (const [a, b, e, f] of [[T, T, W - T, T + .16], [T, D - T - .16, W - T, D - T], [T, T, T + .16, D - T], [
      W - T - .16,
      T,
      W - T,
      D - T
    ]]) {
      g.slab(a, 0, b, e, .012, f, .003)
    }
    g.solid = true
    g.set(STEEL, [1.1, 1.05, 1], { rust: .5 })
    for (const y of [.55, 1.05]) {
      g.cyl([T + .12, y, 1], [T + .12, y, D - .6], .03, .03, 10).cyl([W - T - .12, y, .6], [W - T - .12, y, D - .6],
        .03, .03, 10).cyl([.6, y, D - T - .12], [W - .6, y, D - T - .12], .03, .03, 10)
    }
    g.hit(T + .1, .6, D / 2, .16, 1.2, D - 1.5)
    g.hit(W - T - .1, .6, D / 2, .16, 1.2, D - 1)
    g.hit(W / 2, .6, D - T - .1, W - 1, 1.2, .16)
    for (let i = 0; i < 4; i++) {
      const x = W * (i + .5) / 4
      g.set(LAMP, [1, .82, .55], { ex: 1 }).slab(x - .55, H - .07, D / 2 - .12, x + .55, H - .04, D / 2 + .12, .005)
      g.set(STEEL, [.7, .7, .7]).slab(x - .6, H - .05, D / 2 - .17, x + .6, H, D / 2 + .17, .01)
    }
    c.lamp([W * .3, H - .3, D / 2], LAMPCOL.warm, 1, 9)
    c.lamp([W * .75, H - .3, D / 2], LAMPCOL.warm, 1, 9)
    cab({ c, g, W, D, H, T, inWall, seed: room.seed, accent })
    text(g, 'LOAD 9 TONNES', 4.6, 2.3, T + .02, .14, [.03, .03, .03], { width: 1.5 })
    g.push().move(0, .013, 0)
    debris()
    g.pop()
  }
  // the car stands behind the sliding door in the long wall, in its tunnel
  function buildStation() {
    // now the car is at z = D
    g.push()
    if (sides.z0.some(h => h.kind === 'gate' && Math.abs(h.u - W / 2) < .1)) {
      g.move(W, 0, D).rotY(Math.PI)
    }
    const on = live || !cut && condName === 'kept' || r.chance(.75)
    const tr = district.col.map(v => .1 + v * 2)
    const body = [.95, .9, .78]
    g.solid = false
    g.set(CERAMIC, [.85, .83, .74], { rust: .2, grow: .1, ex: 4 }).slab(T, 0, D - T - .87, W - T, .008, D - T - .72,
      .002)
    g.set(STEEL, [1.1, 1.05, .95], { rust: .4 })
    for (let i = 0; i < 9; i++) {
      g.slab(W / 2 - .9, .002, D - T - .62 + i * .065, W / 2 + .9, .012, D - T - .59 + i * .065, .002)
    }
    g.push().move(W / 2, 0, D - T).rotY(Math.PI)
    g.set(CERAMIC, [.92, .91, .86], { rust: .15, grow: .2, ex: 4 })
    for (const s of [-1, 1]) {
      g.slab(Math.min(s * 1.12, s * 1.6), 0, .0, Math.max(s * 1.12, s * 1.6), 2.75, .16, .04)
    }
    g.slab(-1.6, 2.52, 0, 1.6, 2.98, .2, .04)
    g.set(GLOW, on ? [.15, .95, .42] : [.03, .05, .04], { ex: 1, rust: 0, grow: 0 }).cyl([1.36, 1.5, .16], [1.36, 1.5,
      .175], .05, .046, 16)
    text(g, 'TRAMS', 0, 2.75, .204, .24, tr, { lamp: 1, ink: on ? 2 : 0, width: 1.6 })
    for (const s of [-1, 1]) {
      text(g, sectionName(sx, room.cy, sz), s * 4.4, 2.3, .03, .34, district.col, { lamp: 1, ink: on ? 2 : 0,
        width: 3 })
      g.hit(s * 4.4, 2.3, .03, 3, .36, .05)
      g.hit(s * 7.4, 1.45, .03, 1.5, 1, .06)
    }
    const names = line().map(q => sectionName(secX(q.station.cx), q.station.cy, secZ(q.station.cz)))
    const here = line().findIndex(q => q.station.id === room.id)
    {
      const L = names.map((q, i) => [q, i === here]).reverse()
      for (const x of [-7.4, 7.4]) {
        lineboard(g, x, { L, tint: tr, deck: room.cy, at: [(room.cx + 2) / P.L, room.cy / DECKS] })
      }
    }
    g.pop()
    if (on) c.lamp([W / 2, 2.35, D - T - .7], LAMPCOL.warm, 1, 7)
    g.set(LAMP, on ? LAMPCOL.warm : [.09, .085, .08], { ex: on ? 1 : 0 }).slab(W / 2 - .7, 2.49, D - T - .19,
      W / 2 + .7, 2.52, D - T - .03, .006)
    g.solid = true
    for (const x of [4, W - 4]) ceilingLamp(x, 2.4, .9)
    {
      const q = diceFor('departures', room.seed)
      const was = [g.rng, c.r]
      const L = []
      for (let i = 1; i < names.length; i++) {
        for (const s of [1, -1]) {
          if (L.length < 4 && names[here + i * s]) {
            L.push([names[here + i * s], q.pick(['HELD', 'DELAYED', 'BOARDING', 'BOARDING', 'NO CREW', 'BOARDING'])])
          }
        }
      }
      g.rng = c.r = q
      platform({ c, g, r: q, H, on, lines: L, col: district.col }, W, 6.9)
      ;[g.rng, c.r] = was
    }
    stop({ c, seed: room.seed, H: lin ? H - .1 : H, on, tint: tr, tile: lin?.tile || [.95, .97, .95] }, W, D, T,
      6.9 * .55)
    g.pop()
    {
      const back = sides.z0.some(h => h.kind === 'gate' && Math.abs(h.u - W / 2) < .1) ? 'z1' : 'z0'
      const flip = back === 'z1'
      const shown = flip ? [...names].reverse() : names
      if (names.length > 1) {
        inWall(back, () =>
          backwall({ c, seed: room.seed, on, tint: tr, names: shown, here: flip ? names.length - 1 - here : here,
            free: (u, w, y) =>
              !sides[back].some(h => Math.abs(h.u - u) < h.w / 2 + w) }, W, T))
      }
    }
    debris()
    grow(.7)
  }
  // a lamp beside the column, not through it: moved along its row until nothing that reaches the ceiling is in it
  function clear(x, z, X) {
    const C = g.colliders
    const hit = (x, z) => {
      const a = X ? .72 : .22
      const b = X ? .22 : .72
      for (let i = built; i < C.length; i += 6) {
        if (C[i + 4] > H - .3 && C[i] < x + a && C[i + 3] > x - a && C[i + 2] < z + b && C[i + 5] > z - b) {
          return true
        }
      }
      return false
    }
    if (!hit(x, z)) return [x, z]
    for (let k = 2; k < 50; k++) {
      const q = (k >> 1) * .1 * (k & 1 ? 1 : -1)
      const u = X ? x + q : x
      const v = X ? z : z + q
      if (u > T + .8 && u < W - T - .8 && v > T + .8 && v < D - T - .8 && !hit(u, v)) {
        return [u, v]
      }
    }
    return [x, z]
  }
  function ceilingLamp(x, z, p, y = H - (big ? .4 : .15), f = 1) {
    let col = LAMPCOL[r.pick(st[2])]
    let s = c.lampState(p)
    const h = chanceOf('lamp', room.seed, lampN++)
    // alarm: a few on the battery of the district, red and weak if (room.den) s = 0
    if (mood === 'amber' && h < .9) col = LAMPCOL.sodium
    if (mood === 'bright') {
      col = LAMPCOL.cold
      if (h < .85) s = 1
    }
    if (!live) {
      if (mood === 'alarm') {
        col = LAMPCOL.red
        s = lampN === 1 || h < .3 ? 1 : 0
        f *= .55
      } else if (mood === 'dying') {
        s = s && h < .8 ? 2 + Math.floor(h * 300) : s
      } else if (mood === 'dark') s = 0
    }
    const dead = [.95, .92, .82] /* glass without light is milky, not black */
    const q = big ? 4.5 : 1
    g.push().move(x, y, z)
    if (room.along === 'z' || (!room.along && D > W)) g.rotY(1.5708)
    if (r.chance(.15) && !big) g.rotZ(r.r(.1, .5)).move(0, -.1, 0)
    const type = r.i(0, 2)
    g.solid = false
    if (lin && !corr && !big && !isLift) {
      fitting(g, lin, s, s ? col : dead)
    } else if (type < 2) {
      g.set(PANEL, [.9, .9, .85], { rust: .6 }).slab(-.65, -.05, -.12, .65, .03, .12, .012)
      for (const k of [-.055, .055]) {
        g.set(LAMP, s ? col : dead, { ex: s }).cyl([-.6, -.075, k], [.6, -.075, k], .019, .019, 10)
      }
      g.set(STEEL, [1, 1, 1])
      for (const k of [-.62, .62]) g.slab(k - .02, -.1, -.09, k + .02, -.04, .09, .004)
    } else {
      g.set(STEEL, [.9, .85, .8], { rust: .8 }).lathe(0, -.06, 0, [[.05, 0], [.16, 0], [.15, .05], [.06, .1], [0, .1]],
        18)
      g.set(LAMP, s ? col : dead, { ex: s }).blob(0, -.1, 0, .085, .09, .085, 14, 0)
      g.set(STEEL, [.8, .8, .8], { rust: .7 })
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047
        g.tube(
          curve([[Math.cos(a) * .13, -.06, Math.sin(a) * .13], [Math.cos(a) * .12, -.17, Math.sin(a) * .12], [0, -.21,
            0]], 6),
          .005,
          5
        )
      }
    }
    c.lamp([0, -.22, 0], col.map(v => v * q * f), s, big ? 16 : 9 * (.6 + .4 * f))
    g.solid = true
    g.pop()
  }

  // a thing that needs a pipe: where it stands on its wall and how far it reaches, for branches() in pipes.js
  function tap(side, u, name, v0) {
    const need = needsOf(name)
    if (!need || !room.has || corr) return
    const wall = ['x0', 'x1', 'z0', 'z1'].indexOf(side)
    const p = [0, 0, 0]
    inWall(side, () => {
      p.splice(0, 3, ...g.pt([u, 0, T]))
    })
    const ax = wall < 2 ? 2 : 0
    const at = p[ax]
    let lo = at - .3
    let hi = at + .3
    for (let i = v0; i < g.n; i++) {
      if (g.pos[i * 3 + 1] < 1.3 && Math.abs(g.pos[i * 3 + 2 - ax] - p[2 - ax]) < .7) {
        lo = Math.min(lo, g.pos[i * 3 + ax])
        hi = Math.max(hi, g.pos[i * 3 + ax])
      }
    }
    taps.push({ need, wall, at, lo: Math.max(lo, at - 1.55), hi: Math.min(hi, at + 1.55), deep: !need.includes('any') })
  }
  // The room was told where the pipes come in (room.inputs), and arranges itself round that: what needs water mostly
  // stands on that side, what needs none leaves the place to it
  function near(list, side, u) {
    const at = room.inputs?.find(q => q[0] === 'water')
    if (!at) return list
    const [fx, fz, a] = frames[side]
    const d = Math.hypot(fx + Math.cos(a) * u - at[1], fz - Math.sin(a) * u - at[2])
    const k = d < 4.5 ? 2.6 : d < 7 ? 1 : .3
    return Object.fromEntries(Object.entries(list).map(([n, v]) => [n, needsOf(n)?.includes('water') ? v * k : v]))
  }
  // What the regulations want in here, on the free wall nearest to a door, before the furniture comes. In a run-down
  // room some of it was taken long ago
  function kit() {
    const was = [c.r, g.rng]
    const at = doors.filter(d => d.kind !== 'vent' && d.kind !== 'pane').map(d => {
      const i = d.a[0] >= room.cx && d.a[0] < room.cx + room.w && d.a[2] >= room.cz && d.a[2] < room.cz + room.d &&
          d.a[1] === room.cy
        ? 0
        : 1
      const m = [d.a, d.b][i]
      const o = [d.a, d.b][1 - i]
      return [(m[0] - room.cx + .5) * CELL + (o[0] - m[0]) * 2, (m[2] - room.cz + .5) * CELL + (o[2] - m[2]) * 2]
    })
    for (const [i, kind] of (room.must || []).entries()) {
      if (!HANGS(kind)) continue
      const q = c.r = g.rng = diceFor('safety', room.seed, i)
      const half = kind === 'extinguisher' ? .36 : .24
      const left = q.f() < { kept: 0, worn: .15, green: .3, foul: .5 }[condName] ? 'gone' : 'there'
      const L = []
      for (const sd of ['x0', 'x1', 'z0', 'z1']) {
        const [fx, fz, fa, len] = frames[sd]
        for (let u = T + half + .06; u < len - T - half - .06; u += .1) {
          if (sides[sd].some(h => Math.abs(h.u - u) < h.w / 2 + half + .34) ||
            tears.some(t =>
              Math.hypot(t.p[0] - fx - Math.cos(fa) * u, t.p[2] - fz + Math.sin(fa) * u) < t.w / 2 + half + .06
            ))
          {
            continue
          }
          const x = fx + Math.cos(fa) * u
          const z = fz - Math.sin(fa) * u
          L.push([Math.min(...at.map(p => Math.hypot(p[0] - x, p[1] - z)), 99), sd, u])
        }
      }
      L.sort((a, b) => a[0] - b[0])
      for (const [, sd, u] of L) {
        let hit = false
        inWall(sd, () => {
          hit = meets(g.aabb(u, 1, T + .14, half * 2, 1.9, .24), .02)
        })
        if (hit) continue
        inWall(sd, () => {
          g.push().move(u, 0, T)
          hangKit(kind, c, g, q, left)
          const wall = ['x0', 'x1', 'z0', 'z1'].indexOf(sd)
          const at = g.pt([0, 0, 0])[wall < 2 ? 2 : 0]
          kept.push({ wall, lo: at - half, hi: at + half })
          g.pop()
        })
        break
      }
    }
    ;[c.r, g.rng] = was
  }
  function grate() { // the drain, somewhere near the middle where nothing stands
    const q = diceFor('floor drain', room.seed)
    for (let i = 0; i < 40; i++) {
      const a = q.f() * 6.28
      const d = i * .06
      const x = W / 2 + Math.cos(a) * d
      const z = D / 2 + Math.sin(a) * d
      if (x < T + .5 || z < T + .5 || x > W - T - .5 || z > D - T - .5 || taken([x, .3, z]) ||
        meets([x - .2, .02, z - .2, x + .2, .6, z + .2], .01))
      {
        continue
      }
      return floorDrain(g, q, x, z)
    }
  }
  // a junction box or district board, at the free piece of wall nearest to where the plan has it
  function gridBox(part) {
    const fire = ['extinguisher', 'hose', 'lines'].includes(part.kind)
    const half = (fire ? { hose: .84, lines: 1.46 }[part.kind] || .4 : wide(part)) / 2
    const X = room.along !== 'z'
    const lx = (part.cx - room.cx + .5) * CELL
    const lz = (part.cz - room.cz + .5) * CELL
    let best = null
    for (const sd of ['z0', 'z1', 'x0', 'x1']) {
      const [fx, fz, fa, len] = frames[sd]
      for (let u = T + half + .1; u < len - T - half - .1; u += .15) {
        const x = fx + Math.cos(fa) * u
        const z = fz - Math.sin(fa) * u
        const d = Math.hypot(x - lx, z - lz) + ((sd[0] === 'z') === X ? 0 : 4) +
          (fire && sd !== ['x0', 'x1', 'z0', 'z1'][part.side] ? 3 : 0) +
          (numberOf('safety side', part.id, sd.charCodeAt(1)) % 100) * .003
        if (best && d >= best.d || room.main && Math.abs((X ? x : z) - Math.round((X ? x : z) / 8) * 8) < half + .4 ||
          sides[sd].some(h => Math.abs(h.u - u) < h.w / 2 + half + .1) || nearFrame([x, 0, z], half + .25) ||
          tears.some(t => Math.hypot(t.p[0] - x, t.p[2] - z) < t.w / 2 + half + .1) || mapsAt.some(o =>
            Math.hypot(o[0] - x, o[2] - z) < half + .6
          ) || plates.some(([o, l]) =>
            (part.kind === 'board' || part.kind === 'lines') && Math.hypot(o[0] - x, o[2] - z) < l + half
          ))
        {
          continue
        }
        best = { d, sd, u, x, z }
      }
    }
    if (!best) return
    const { sd, u } = best
    for (const L of [slots, nooks]) {
      for (let i = L.length; i--;) {
        if (L[i][0] === sd && Math.abs(L[i][1] - u) < half + 1.05) L.splice(i, 1)
      }
    }
    inWall(sd, () => {
      const p = g.pt([u, 0, T])
      mapsAt.push(p)
      along.push(p)
      g.push().move(u, 0, T)
      if (fire) {
        const was = [c.r, g.rng]
        const q = c.r = g.rng = diceFor('services', room.seed, part.id)
        ;(part.kind === 'hose' ? hose : part.kind === 'lines' ? lineBoard : extinguisher)(c, g, q, part)
        ;[c.r, g.rng] = was
      } else {
        junction(c, part)
      }
      if (part.kind === 'hose') {
        const n = g.pt([0, 0, 1])
        const o = g.pt([0, 0, 0])
        part.at = [o, n.map((v, i) => v - o[i])]
      }
      g.pop()
    })
    if (part.at) hosePipe({ c, g, room, H }, part, ...part.at, HOSE)
  }
  // Which sort of room lies behind this piece of a corridor's wall
  function beyond(side, p) {
    const [u, v] = { x0: [-1, 0], x1: [1, 0], z0: [0, -1], z1: [0, 1] }[side]
    const x = room.cx + Math.min(room.w - 1, Math.floor(p[0] / CELL)) + u
    const z = room.cz + Math.min(room.d - 1, Math.floor(p[2] / CELL)) + v
    return groupOf(P.rooms[P.own(x, z, room.cy)])
  }
  function furnish() {
    // the model page (src/models.js): nothing but what is to be looked at. Three lamps: from four on they would wait
    // for somebody to move
    if (room.show) {
      c.who = [numberOf('first owner', room.seed), numberOf('second owner', room.seed)]
      c.lampState = () => 1
      room.show(c, { W, D, H, T })
      const X = W >= D
      for (const [a, b] of [[.5, .72], [.2, .4], [.8, .4]]) {
        ceilingLamp(W * (X ? a : b), D * (X ? b : a), 1)
      }
      return
    }
    // a cabin keeps its furniture when he moves in
    const wallP = st[3]
    const n = Object.keys(wallP).length
    if (room.type === 'quarters') r.s = numberOf('number', room.seed)
    r.shuffle(slots)
    if (room.lock) {
      const i = slots.findIndex(q => q[0] === room.lock)
      if (i > 0) slots.unshift(...slots.splice(i, 1))
      c.lock = i >= 0
    }
    const mine = room.type === 'quarters' && !room.start && !room.den && !room.nest && !vary?.wall
      ? cabinOf(room.seed, diceFor('cabin', room.seed), room.comfort)
      : null
    c.who = [numberOf('first owner', room.seed), numberOf('second owner', room.seed)]
    if (!corr && !room.den) kit()
    let k = 0
    // what stood there is still drawn, into nothing, so the dice fall the same for the rest
    let settled = false
    const settle = (side, u) => {
      settled = true
      inWall(side, () => {
        g.push().move(u, 0, T)
        const was = [c.r, g.rng]
        c.r = g.rng = diceFor('home wall', room.seed)
        homeWall(c, home)
        ;[c.r, g.rng] = was
        g.pop()
      })
    }
    const blank = home && new Geo(r)
    const leak = () => {
      const q = diceFor('leaking wall', room.seed)
      const L = slots.filter(o =>
        !o[2] && !tears.some(t => {
          const [fx, fz, a] = frames[o[0]]
          return Math.hypot(t.p[0] - fx - Math.cos(a) * o[1], t.p[2] - fz + Math.sin(a) * o[1]) < t.w / 2 + .5
        })
      )
      if (L.length < (corr ? 1 : 3)) return
      const slot = L[q.i(corr ? 0 : 1, L.length - 1)]
      const was = [c.r, g.rng]
      c.r = g.rng = q
      if (stand(slot, u =>
        inWall(slot[0], () => {
          g.push().move(u, 0, T)
          burst(c, q)
          g.pop()
        })))
      {
        corr ? slot[2] = 'burst' : slots.splice(slots.indexOf(slot), 1)
      }
      ;[c.r, g.rng] = was
    }
    if (!corr && burstIn(room, condName, wet)) leak()
    // Something from next door has found its way in here: gumboots beside the grow bays, gas bottles beside the
    // machines (room.beside, src/plan/streets.js). In the place the dice leave empty
    const lent = room.beside && !corr && !room.den && !room.nest && !room.start && !home && !wet &&
      condName !== 'foul' && !['quarters', 'washroom', 'brig', 'armory', 'closet'].includes(room.type) &&
      chanceOf('closed', room.seed) < .55
    if (n) {
      for (const slot of slots) {
        if (r.chance(k < 1 || room.den ? 1 : .82) || slots.some(o =>
          o[4] && o[0] === slot[0] && Math.abs(o[1] - slot[1]) < 5
        ) || !(slot[4] = 1)) {
          const [side, u] = slot /* a place left empty, but never two beside each other */
          const TANK = ['aquawall', 'fishbowl']
          const has = n =>
            slots.some(o =>
              o[2] === n || n === 'single' && o[2] === 'sleeper' || TANK.includes(n) && TANK.includes(o[2])
            ) /* one tank to a room, of either sort */
          let name = r.weighted(near(wallP, side, u))
          for (let q = 0; q < 6 && ONCE.has(name) && has(name); q++) name = r.weighted(wallP)
          if (ONCE.has(name) && has(name)) {
            const L = Object.keys(wallP)
            name = L.find(q => !has(q)) || L.find(q => !ONCE.has(q)) || name
          }
          if (room.type === 'quarters' && k === 0) name = vary?.wall?.single ? 'single' : 'bunk'
          if (room.type === 'quarters' && k === 1 && (name === 'bunk' || name === 'sofa')) {
            name = 'lockers'
          }
          if (room.type === 'lab' && k === 1 && !vary && chanceOf('recycler', room.seed) < .4 && gets('recycler')) {
            name = 'recycler'
          }
          if (mine) name = k < 5 ? mine[k] : r.pick(['bookshelf', 'sofa'])
          if (room.type === 'quarters' && (name === 'bunk' || name === 'single') &&
            chanceOf('sleeper', room.seed) < .28)
          {
            name = 'sleeper'
          }
          if (home && k && !settled && name !== 'bunk' && name !== 'sofa' && name !== 'single' && name !== 'sleeper' &&
            (name !== 'hobby' || slots.length < 3))
          {
            settle(side, u)
            fit(PROPS, name)({ ...c, g: blank, lamp() {}, use() {}, surf() {} })
            k++
            continue
          }
          if (k === 0) {
            name = (vary?.wall ? { suitroom: 'airlock' } : {
              armory: 'gunrack',
              galley: 'galley',
              school: 'board',
              brig: 'cell',
              morgue: 'drawers',
              suitroom: 'airlock',
              closet: 'secret',
              chapel: 'candles',
              mess: 'counter',
              office: chanceOf('typewriter', room.seed) < .55 ? 'typist' : 'terminal',
              washroom: Math.min(W, D) <= 4 && slots.length < 4 ? 'loo' : 'toilet'
            })[room.type] || name
          }
          if (room.type === 'washroom' && k === 1 && !slots.some(o => o[2] === 'loo')) {
            name = r.chance(.5) ? 'sink' : 'vanity'
          }
          if (room.type === 'washroom' && k && slots.some(o => o[2] === 'loo') &&
            (name === 'sink' || name === 'vanity' || name === 'toilet'))
          {
            name = slots.some(o => o[2] === 'hamper') ? 'tub' : 'hamper'
          }
          if (room.type === 'workshop' && k === 1 && !vary && chanceOf('winder', room.seed) < .6) {
            name = 'winder'
          }
          if (room.start && k === 0) name = 'mypod'
          if (DEEP[name] && Math.min(W, D) <= 4 && k &&
            slots.some(([s2, u2, n2]) =>
              DEEP[n2] && s2 !== side && (s2[0] !== side[0] || Math.abs((side[0] === 'x' ? D : W) - u2 - u) < 2.2)
            ))
          {
            name = DEEP[name]
          }
          if (HUNG.has(name) && tears.some(o => {
            const [fx, fz, a] = frames[side]
            const wx = fx + Math.cos(a) * u
            const wz = fz - Math.sin(a) * u
            return Math.hypot(o.p[0] - wx, o.p[2] - wz) < o.w / 2 + 1.35
          })) {
            name = Object.keys(wallP).find(q => !HUNG.has(q) && !slots.some(o => o[2] === q)) || 'crates'
          }
          if (room.den) name = ['bedroll', 'camp', 'drawings', name][k]
          slot[2] = name
          const v0 = g.n
          if (!stand(slot, u =>
            inWall(side, () => {
              g.push().move(u, 0, T)
              fit(PROPS, name)(big && g.low && name === 'bookshelf'
                ? { ...c, far: 1 }
                : name === 'sofa' && room.type === 'observation'
                ? { ...c, use: (t, p) => c.use('seat', p, { what: 'view', f: [0, 0, 1] }) }
                : c)
              if (big && name === 'bookshelf') {
                for (const y of [2.32, 4.64]) {
                  g.push().move(0, y, 0)
                  PROPS.bookshelf({ ...c, surf() {}, far: 1 })
                  g.pop()
                }
              }
              g.pop()
            }), !k))
          {
            slot[2] = undefined
          } else {
            tap(side, slot[1], name, v0)
          }
          k++
        }
      }
    }
    if (lent) {
      const q = diceFor('lent wall', room.seed)
      const slot = slots.find(o => !o[2])
      if (slot) {
        slot[2] = 'lent'
        if (!stand(slot, u =>
          inWall(slot[0], () => {
            g.push().move(u, 0, T)
            c.street = c.busy = 1
            street(c, q, room.beside)
            c.street = c.busy = 0
            g.pop()
          }), 0))
        {
          slot[2] = undefined
        }
      }
    }
    // every wall has a door in it: something for the corners, one thing to a corner
    if (n && !slots.length && !corr && !big && !room.den && !room.nest) {
      const q = diceFor('corners', room.seed)
      const was = [c.r, g.rng]
      c.r = g.rng = q
      const L = q.shuffle(bits) || bits
      for (const f of corners(room.type)) {
        for (let i = 0; i < L.length; i++) {
          const slot = L[i]
          if (stand(slot, u =>
            inWall(slot[0], () => {
              g.push().move(u, 0, T)
              f(c)
              g.pop()
            })))
          {
            L.splice(i, 1)
            break
          }
        }
      }
      ;[c.r, g.rng] = was
    }
    if (home && !settled) {
      const q = slots.find(q => !q[2])
      if (q) settle(...q)
    }
    // a carpet from the family cabins upwards
    if (room.type === 'quarters' && room.comfort >= 2 && !home && !wet && Math.min(W, D) < 8) {
      const X = W >= D
      const long = Math.min(2.6, Math.max(W, D) - 2.6)
      const broad = Math.min(1.7, Math.min(W, D) - 2.4)
      const t = [[.55, .14, .12], [.16, .24, .4], [.2, .34, .24]][room.seed % 3]
      rug({ g, r: diceFor('carpet', room.seed) }, W / 2, D / 2, X ? long : broad, X ? broad : long,
        room.comfort > 2 ? t : undefined)
    }
    if (room.must?.includes('floordrain') && !room.den && !room.nest) grate()
    if (!corr) {
      branches({ c, g, room, W, D, H, T, sides, lamps, fitted: !!lin && !big, kept }, taps)
    }
    if (corr) {
      for (const id of room.parts || []) gridBox(partAt(id))
    }
    if (corr) {
      for (const m of room.mounts || []) gridBox({ ...m, cx: m.x, cz: m.z, id: m.cell })
    }
    // structure you can count: a pressure frame every eight metres, numbered from the stern
    if (room.main) {
      const X = room.along === 'x'
      const L = X ? W : D
      const base = (X ? room.cx : room.cz) * CELL
      for (let s = 8; s < L - 3; s += 8) {
        if (!doors.some(d => {
          const m = X ? (d.a[0] - room.cx + .5) * CELL : (d.a[2] - room.cz + .5) * CELL
          return Math.abs(m - s) < 1.1 && (X ? d.a[0] === d.b[0] : d.a[2] === d.b[2])
        }) && !signs.some(b => s + .2 > b[X ? 0 : 2] && s - .2 < b[X ? 3 : 5])) {
          g.push()
          X ? g.move(s, 0, D / 2) : g.move(W / 2, 0, s).rotY(Math.PI / 2)
          const q = 2 - T
          g.set(PANEL, codeTint(district.col), { rust: .95 })
          const hid = service
            ? service[1] === '0' ? -1 : 1
            : 0 /* the leg on the side of the passage stands before that wall */
          for (const k of [-1, 1]) {
            const o = k === hid ? -k * BY : 0
            g.slab(-.16, 0, (k > 0 ? q - .14 : -q) + o, .16, H, (k > 0 ? q : -q + .14) + o, .03)
            g.push().move(0, H - .2, k * (q - .2) + o).rotX(k * .785)
            g.box(0, 0, 0, .32, .12, .62, .03)
            g.pop()
          }
          g.slab(-.16, H - .16, -q, .16, H, q, .03)
          for (const k of [-1, 1]) {
            g.push().move(0, 1.62, k * (q - .142) + (k === hid ? -k * BY : 0))
            if (k > 0) g.rotY(Math.PI)
            text(g, 'FR' + (base + s), 0, 0, 0, .1, [.5, .34, .04], { ink: 1, pad: .1 })
            g.pop()
          }
          g.pop()
        }
      }
      const at = ([sd, u]) => {
        const [fx, fz, fa] = frames[sd]
        return X ? fx + Math.cos(fa) * u : fz - Math.sin(fa) * u
      }
      let first = null
      const free = slots.findIndex(([sd, u]) => {
        const [fx, fz, fa] = frames[sd]
        return (X ? sd[0] === 'z' : sd[0] === 'x') &&
          !nearFrame([fx + Math.cos(fa) * u, 0, fz - Math.sin(fa) * u], 1.45)
      })
      if (free >= 0 && condName !== 'foul') {
        const [sd, u] = first = slots.splice(free, 1)[0]
        inWall(sd, () => {
          g.push().move(u, 0, T + .035)
          const me = g.pt([0, 0, 0])
          c.plan = nearby(g, room)
          PROPS.directory(c, text)
          text(g, sectionName(sx, room.cy, sz), 0, 2.225, .056, .13, district.col, { width: 2.3, lamp: 1,
            ink: live || !cut && condName === 'kept' ? 2 : 0 })
          g.pop()
        })
        // on the other wall, as nearly opposite as there is space
        const near = doors.some(d => [d.a, d.b].some(q => ['lift', 'stairs', 'station'].includes(roomAt(...q)?.type)))
        const ok = !near && chanceOf('second wall', room.seed) > .3 ? [] : slots.filter(([sd, u]) => {
          const [fx, fz, fa] = frames[sd]
          return (X ? sd[0] === 'z' : sd[0] === 'x') && sd !== first?.[0] &&
            !nearFrame([fx + Math.cos(fa) * u, 0, fz - Math.sin(fa) * u], 1.45)
        }).sort((a, b) => first ? Math.abs(at(a) - at(first)) - Math.abs(at(b) - at(first)) : 0)
        if (ok.length) {
          const [sd, u] = slots.splice(slots.indexOf(ok[0]), 1)[0]
          inWall(sd, () => {
            g.push().move(u, 0, T + .035)
            mapsAt.push(g.pt([0, 0, 0]))
            shipMap(c, room)
            g.pop()
          })
        }
      }
    }
    if (corr && burstIn(room, condName, wet)) leak()
    const st5 = diceFor('street', room.seed)
    if (corr) {
      for (const q of [...slots, ...nooks]) {
        if (q[2] === 'burst') continue
        const [side, u] = q
        if (condName !== 'foul' && !room.nest && !wet && st5.chance(room.main ? .62 : .5)) {
          inWall(side, () => {
            const p = g.pt([u, 0, T])
            const s = room.along === 'x' ? p[0] : p[2]
            if (room.main && Math.abs(s - Math.round(s / 8) * 8) < 1 || uses.some(o =>
              Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < (o.t === 'plan' ? 1.75 : 1.5)
            ) || mapsAt.some(o => Math.hypot(o[0] - p[0], o[2] - p[2]) < 1.75)) {
              return
            }
            q[2] = 1
            c.rods = room.cy === 0 && numberOf('fishing rods', room.seed) % 3 === 0
            c.addr = address(sx, room.cy, sz)
            c.busy = plates.some(([o, l]) =>
              Math.hypot(o[0] - p[0], o[2] - p[2]) < l
            )
            g.push().move(u, 0, T)
            along.push(p)
            street(c, diceFor('street window', room.seed, s * 10 | 0, side.charCodeAt(1)),
              room.street ? beyond(side, p) || room.street.group : districtOf(sx, room.cy, sz))
            g.pop()
          })
        }
      }
    }
    if (corr) {
      for (const [side, u, taken] of slots) {
        if (!taken && r.chance(.16) && flow.has('water')) {
          inWall(side, () => {
            along.push(g.pt([u, 0, T]))
            g.push().move(u, 0, T)
            c.street = 1
            r.pick([() => pipe(c, [[-.6, 0, .1], [-.6, H, .1]], .06), () => valve(c, 0, 1.3, .12)])()
            c.street = 0
            g.pop()
          })
        }
      }
    }
    if (corr) pinUp()
    // centre pieces, kept off the straight line between doors where possible
    // a string of small lamps
    if (home) {
      const X = W >= D
      const L = (X ? W : D) / 2 - .5
      const y = H - .16
      const P = q =>
        X ? [W / 2 + q * L, y, D / 2 + Math.sin(q * 3) * .5] : [W / 2 + Math.sin(q * 3) * .5, y, D / 2 + q * L]
      if (Math.min(W, D) < 8) {
        rug({ g, r: diceFor('rug', room.seed) }, W / 2, D / 2, X ? 2.4 : 1.3, X ? 1.3 : 2.4, [.6, .28, .16])
      }
      for (let i = 0; i < 4; i++) {
        const a = P(-1 + i / 2)
        const b = P(-.5 + i / 2)
        const m = P(-.75 + i / 2)
        cable(c, a, b, .16, .005, [1, 1, 1], 9)
        g.solid = false
        for (const [p, d] of [[a, .03], [m, .19]]) {
          g.set(LAMP, [[1, .6, .25], [1, .8, .5]][i & 1], { ex: 1 }).blob(p[0], y - d, p[2], .024, .034, .024, 9, 0)
        }
        g.solid = true
      }
      c.lamp([W / 2, H - .5, D / 2], [1.1, .62, .28], 1, 7.5)
    }
    if (middle && W >= 8 && D >= 8 && !room.den && !room.nest && !room.sealed) {
      // everybody in the pews faces the lights
      const X = W >= D
      const gr = g.rng
      const mr = diceFor('pews', room.seed)
      const L = X ? W : D
      const Q = X ? D : W
      const cr = c.r
      const al = slots.find(q => q[2] === 'candles')
      const bo = slots.find(q => q[2] === 'board')
      g.rng = c.r = mr
      g.push().move(W / 2, 0, D / 2)
      if (!X) g.rotY(Math.PI / 2)
      ;(middle === MIDDLE[vary?.mid ?? room.type] ? middle.bind(MIDDLE) : middle)({ c, g, r: mr, H, farm: vary?.farm,
        sort: room.sort, stateful: condName !== 'foul', space: room.space, out: room.open === 'z0' ? -1 : 1,
        front: bo ? { x0: X ? 1 : 0, x1: X ? -1 : 2, z0: X ? 0 : -1, z1: X ? 2 : 1 }[bo[0]] * Math.PI / 2 : 0,
        face: al && al[0] === (X ? 'x1' : 'z0') ? -Math.PI / 2 : Math.PI / 2 }, L / 2 - 2.3, Q / 2 - 2.4)
      g.pop()
      g.rng = gr
      c.r = cr
    }
    // the table everybody ate at, where there is room to walk round it
    if (room.type === 'galley' && Math.min(W, D) < 8 && !room.den && !room.nest && !room.sealed) {
      const X = W >= D
      const C = g.colliders
      const go = (a, b) => spot(X ? W : D, X ? D : W, X, C, fronts, a, b)
      const wide = go(1.25, .74)
      const at = wide || go(.84, .74)
      if (at) {
        g.push().move(X ? at[0] : at[1], 0, X ? at[1] : at[0])
        if (!X) g.rotY(Math.PI / 2)
        supper(c, room.seed, !!wide)
        g.pop()
      }
    }
    const cp = middle ? {} : st[4]
    if (Object.keys(cp).length && W >= 8 && D >= 8) {
      const cells = []
      for (let z = 0; z < Math.floor((D - 3.2) / 4); z++) {
        for (let x = 0; x < Math.floor((W - 3.2) / 4); x++) {
          cells.push([W / 2 + (x - (Math.floor((W - 3.2) / 4) - 1) / 2) * 4,
            D / 2 + (z - (Math.floor((D - 3.2) / 4) - 1) / 2) * 4])
        }
      }
      // one container stands open
      const name = r.weighted(cp)
      const home = name === 'containers' ? cells[numberOf('open container', room.seed) % cells.length] : null
      if (name === 'reactor') {
        g.push().move(W / 2, 0, D / 2)
        PROPS.reactor(c, Math.min(W, D) / 9)
        g.pop()
      } else if (name === 'tree') {
        const x = W / 2 + r.r(-1, 1)
        const z = D / 2 + r.r(-1, 1)
        tree(x, z, H)
        if (room.type === 'garden' && condName !== 'foul') yard(c, g, room, x, z, W, D)
      } else if (name === 'engine') {
        const X = W >= D
        for (let q = -1; q <= 1; q += 2) {
          if (Math.min(W, D) >= 14 || q < 0) {
            g.push().move(W / 2, 0, D / 2)
            if (!X) g.rotY(1.5708)
            g.move(0, 0, Math.min(W, D) >= 14 ? q * 2.6 : 0)
            const eL = Math.max(3, Math.max(W, D) - 6.5)
            const eR = big ? 1.5 : Math.min(1, (Math.min(W, D) - 5) / 3)
            PROPS.engine(c, eL, eR)
            const gr = g.rng
            const cr = c.r
            g.rng = c.r = diceFor('engine room', room.seed)
            engineroom({ c, g, r: c.r, H }, eL, eR, q < 0)
            g.rng = gr
            c.r = cr
            g.pop()
          }
        }
      } else {
        for (const at of name === 'holo' ? [[W / 2, D / 2]] : cells) {
          const [x, z] = at
          if (name === 'holo' || at === home || r.chance(big ? .85 : .6) || room.pump || name === 'replicator') {
            g.push().move(x, 0, z).rotY(r.i(0, 3) * 1.5708 + r.r(-.06, .06))
            if (name === 'hydro2') {
              PROPS.hydro({ ...c })
            } else if (name === 'sofa') {
              PROPS.sofa(c)
            } else if (name === 'crates' || name === 'rack' || PIECES[name]) {
              g.move(0, 0, -(PIECES[name]?.size[2] / 2 || .4)), fit(PROPS, name)(c)
            } else {
              fit(PROPS, name)(c, at === home)
            }
            g.pop()
          }
        }
      }
    }
    // low pendants under a high ceiling, and the name in letters a metre tall
    if (big && (room.type === 'mess' || room.type === 'library')) {
      const col = LAMPCOL[st[2][0]]
      for (let z = 4; z < D - 2; z += 4) {
        for (let x = 4; x < W - 2; x += 4) {
          const y = 3 + r.r(-.05, .05)
          const s = c.lampState(.7)
          const a = r.chance(.12) ? r.r(-.3, .3) : 0
          g.solid = false
          g.set(STEEL, [.6, .6, .6], { rust: .6 }).cyl([x, y + .3, z], [x + a, H, z], .012, .012, 6, false)
          g.set(PANEL, accent, { rust: .6 }).lathe(x, y, z, [[.42, 0], [.4, .05], [.14, .24], [.05, .32], [0, .32]], 26)
          g.set(PANEL, [1.1, 1.05, .95], { rust: .2 }).lathe(x, y - .004, z, [[0, .24], [.12, .23], [.39, .04], [.42,
            0]], 26)
          g.set(LAMP, s ? col : [.09, .085, .08], { ex: s }).blob(x, y + .1, z, .07, .08, .07, 12, 0)
          g.solid = true
          if ((x + z) % 8 === 0) c.lamp([x, y - .12, z], col.map(v => v * 1.6), s, 9)
        }
      }
      const long = W >= D ? ['z0', 'z1'] : ['x0', 'x1']
      for (const s of long) {
        inWall(s, len => {
          text(g, ROOMNAME[room.type], len / 2, 6.9, T + .1, 1, wallTint.map(v => v * .45), { width: 7 })
          g.solid = false
          for (let u = 3; u < len - 2; u += 4) {
            if (!r.chance(.25) && Math.abs(u - len / 2) > 4.2) {
              const h = r.r(2.2, 3)
              const t = r.chance(.5) ? district.col.map(v => .15 + v * 2) : [.8, .74, .6]
              g.set(FABRIC, t, { rust: 0 })
              for (let i = 0; i < 6; i++) {
                g.slab(u - .6 + i * .2, 7.4 - h + r.r(0, .25), T + .12 + (i % 2) * .03, u - .4 + i * .2, 7.4,
                  T + .135 + (i % 2) * .03, .004)
              }
              g.set(STEEL, [1, 1, 1]).cyl([u - .7, 7.42, T + .14], [u + .7, 7.42, T + .14], .02, .02, 8)
            }
          }
          g.solid = true
        })
      }
    }
    const often = room.type === 'garden' || room.type === 'machinehall' ? .85 : lit < .12 ? .1 : .62
    if (big || corr) {
      const step = big ? 6 : 5
      for (let z = Math.min(D / 2, step / 2); z < D; z += step) {
        for (let x = Math.min(W / 2, step / 2); x < W; x += step) {
          ceilingLamp(Math.min(x, W - 1), Math.min(z, D - 1), often)
        }
      }
    } // the floor says how many there can be at the most. Each room has its own number up to that, and fewer are not made stronger: dark corners belong to it
    else {
      const X = W >= D
      const [L, Q] = X ? [W, D] : [D, W]
      const [n0, m0] = lampGrid(L, Q, H)
      const [n, m] = lampGrid(L, Q, H, lampShare(room))
      const f = Math.min(1.7, Math.max(1, (L * Q / n0 / m0 / 16) ** .7))
      for (let j = 0; j < m; j++) {
        for (let i = 0; i < n; i++) {
          const u = L * (i + .5) / n
          const v = Q * (j + .5) / m
          const [x, z] = clear(X ? u : v, X ? v : u, X)
          ceilingLamp(x, z, often, undefined, f)
        }
      }
    }
    debris()
    grow(1)
  }
  function debris() {
    const n = Math.round(W * D * .45 * cond.debris)
    g.solid = false
    for (let i = 0; i < n; i++) { // rubble collects along the walls
      const e = r.f()
      const x = e < .35 ? T + r.r(.05, .4) : e < .7 ? W - T - r.r(.05, .4) : r.r(T, W - T)
      const z = e < .7 ? r.r(T, D - T) : r.chance(.5) ? T + r.r(.05, .4) : D - T - r.r(.05, .4)
      g.push().move(x, 0, z).rotY(r.r(0, 6.3))
      const k = r.i(0, 7)
      const s = r.r(.03, .13)
      if (k < 2) {
        g.set(PANEL, wallTint, { rust: 1 }).rotX(r.r(-.12, .12)).box(0, .01, 0, s * 2.4, .012, s * 1.6, .003)
      } else if (k === 2) {
        g.set(STEEL, [1, .9, .8], { rust: 1 }).cyl([-s * 2, .015, 0], [s * 2, .015, 0], .014, .014, 8)
      } else if (k < 5) {
        g.set(DIRT, [1, 1, 1], { grow: .8 }).blob(0, 0, 0, s, s * .5, s * .8, 7, .3, true)
      } else if (k === 5) {
        g.set(PAPER, [1, .95, .8], { ex: r.i(0, 2) }).box(0, .004, 0, .21, .003, .29, .001)
      } else if (k === 6) {
        g.set(RUBBER, [1, 1, 1]).tube(
          curve([[0, .012, 0], [.2, .012, r.r(-.2, .2)], [.45, .012, r.r(-.3, .3)], [.8, .012, r.r(-.4, .4)]], 9),
          .012,
          5
        )
      } else {
        g.set(STEEL, [1.3, 1.2, 1.1], { rust: .7 }).cyl([0, 0, 0], [0, .012, 0], .015, .013, 6)
      }
      g.pop()
    }
    g.solid = true
  }

  if (room.h === 1 && room.type !== 'ladder' && !duct && !isTram) {
    cobwebs({ g, room, W, D, H, T, condName })
  }

  // before anything is hung on the walls
  const { eggs, spots, brood } = nest({ g, room, W, D, T, crossing, sides, inWall, plant, surfs,
    none: room.type === 'ladder' || duct || isTram })

  // a welder does not climb about on the signs
  const gone = tears.slice()
  {
    const ok = tears.filter(t =>
      !plates.some(([o, l]) => Math.hypot(o[0] - t.p[0], o[2] - t.p[2]) < l + .1) &&
      !uses.some(u => Math.hypot(u.p[0] - t.p[0], u.p[2] - t.p[2]) < 1.3)
    )
    tears.length = 0
    tears.push(...ok)
  }
  if (!isTram) guides({ c, g, room, T, sides, inWall, wet, cond: condName, live })
  if (!duct && !isTram) {
    airways({ c, g, room, W, D, H, T, big, fitted: lin && !corr && !big, inWall, sides, wet, cond: condName, plates })
  }
  if (!duct && !isTram && room.type !== 'quiet') {
    wallscreens({ nearFrame, c, g, room, W, D, T, inWall, wet, sides, cond: condName, tears: gone, uses, hung,
      maps: mapsAt, plates, slots })
  }
  // now the ribs, but never through a sign, a board, a shelf or anything else that came to hang or stand there
  {
    const N = []
    const skip = new Set([M.LEAF, M.FUR, M.WATER, M.BARK])
    const P = g.pos
    const I = g.idx
    g.rng = diceFor('ribs', room.seed)
    g.solid = true
    const B = ribs.map(([m, x]) => {
      g.push()
      g.m = m
      const b = g.aabb(x, 1.3, T + .035, .1, 2.1, .07)
      g.pop()
      return b
    })
    if (B.length) {
      for (let i = shell; i < g.ni; i += 3) {
        const q = pipes.find(q => i >= q[0] && i < q[1])
        if (q) {
          i = q[1] - 3
          continue
        }
        const a = I[i] * 3
        const b = I[i + 1] * 3
        const c = I[i + 2] * 3
        if (skip.has(g.mat[I[i] * 4])) continue
        for (let k = 0; k < B.length; k++) {
          const e = B[k]
          if (N[k]) continue
          let hit = 1
          for (let j = 0; j < 3 && hit; j++) {
            if (Math.max(P[a + j], P[b + j], P[c + j]) < e[j] || Math.min(P[a + j], P[b + j], P[c + j]) > e[j + 3]) {
              hit = 0
            }
          }
          if (hit) N[k] = 1
        }
      }
    }
    ribs.forEach(([m, x], k) => {
      const e = B[k]
      if (N[k] || signs.some(b => [0, 1, 2].every(j => b[j] < e[j + 3] && b[j + 3] > e[j]))) {
        return
      }
      if (c.keep) {
        g.push()
        g.m = m
        const f = g.aabb(x, H / 2, T, .1, H, .3)
        g.pop()
        if (c.keep.some(b => [0, 1, 2].every(j => b[j] < f[j + 3] && b[j + 3] > f[j]))) return
      }
      g.push()
      g.m = m
      g.set(STEEL, [.75, .73, .7], { rust: .85, grow: .5 }).slab(x - .05, 0, T - .05, x + .05, H, T + .09, .018)
      g.pop()
    })
    g.ribs = [ribs.length, N.filter(Boolean).length]
  }
  if (KINDS[room.type].rail && room.h === 1 && Math.max(W, D) >= 8 && Math.min(W, D) >= 4 && !wet && !room.nest &&
    !room.pump && (condName !== 'foul' || c.mend))
  {
    const q = diceFor('ceiling rail', room.seed)
    if (c.mend || q.chance(condName === 'kept' ? .5 : .28)) {
      track = rail({ over: c.mend, job: c.job, tray: c.tray, g, H, T, W, D, r: q, runs,
        alongX: room.along ? room.along === 'x' : W >= D })
    }
  }
  // a wind-up toy left on the floor
  {
    const k = KINDS[room.type].toy
    const q = diceFor('lost toy', room.seed)
    if (k && !wet && !room.nest && q.chance(k)) {
      const kind = q.chance(.55) ? 'tin' : 'duck'
      c.balls.push({ k: kind,
        ps: Array.from({ length: 14 }, () => [T + .4 + q.f() * (W - 2 * T - .8), T + .4 + q.f() * (D - 2 * T - .8)]),
        s: q.f() * 30 })
    }
  }
  if (corr && !duct && Math.max(W, D) >= 16 && !wet && !room.nest) {
    const q = diceFor('red ball', room.seed)
    if (q.chance(.16)) {
      c.balls.push({ k: 'red', p: [T + .5 + q.f() * (W - 2 * T - 1), 0, T + .5 + q.f() * (D - 2 * T - 1)],
        s: q.f() * 30 })
    }
  }
  const hatches = duct || isTram || room.type === 'quiet'
    ? []
    : homes({ nearFrame, service: service ? [service, ways[0]] : back || ['z0', []], c, g, room, W, D, T, sides,
      crossing, inWall, wet, cond: condName, live, tears: gone, uses, floors, uvo, grow: patchy && (() => 1) })
  if (!duct && !isTram) {
    leaks({ c, g, room, W, D, H, T, corr, wet, cond: condName, meets, crossing, floors, uvo, grow: patchy && (() =>
      1) })
  }

  // ---- loot & hints --------------------------------------------------------------------------
  const lr = diceFor('loot', room.seed) // own stream: loot must not depend on graphics quality
  const items = []
  const table = { ...KINDS[room.type].loot || { fuse: 1, filter: 1, coil: 1, gasket: 1, battery: 1, can: 1, note: 1 } }
  if (!corr) {
    for (const [k, v] of Object.entries(NEARBY[room.beside] || {})) {
      table[k] = (table[k] || 0) + v
    }
  }
  lr.shuffle(surfs)
  for (const p of surfs.slice(0, 5)) {
    if (lr.chance(.42)) {
      items.push({ t: lr.weighted(table), p, n: items.length, s: lr.i(0, 1e6) })
    }
  }
  const put = (t, k) => {
    const p = surfs[surfs.length - 1 - k % surfs.length]
    if (p) {
      items.push({ t, p: [p[0] + k * .16, p[1], p[2]], n: 90 + k, s: numberOf('stash', room.seed, k) % 1e6 })
    }
  }
  if (room.type === 'armory' && surfs.length) {
    put(lr.weighted({ colt: 3, beretta: 4, mac: 2, mp7: 2 }), 0)
    put('rounds', 1)
    if (lr.chance(.5)) put('rounds', 2)
    if (chanceOf('drum', room.seed) < .2) put('drum', 3)
  }
  if (room.nest && surfs.length) {
    put(lr.chance(.3) ? lr.pick(['mac', 'mp7']) : 'rounds', 0)
    put('rounds', 1)
    put(lr.pick(['fuse', 'fuse', 'coil', 'filter']), 2)
    put(lr.pick(['meds', 'fuse', 'battery']), 3)
  }
  if (room.sealed) {
    if (!surfs.length) surfs.push(g.pt([crossing[0][0], .02, crossing[0][1]]))
    put(lr.pick(['fuse', 'fuse', 'coil', 'filter', 'gasket']), 0)
    put(lr.pick(['meds', 'rounds', 'can', 'battery']), 1)
    put(lr.pick(['fuse', 'can', 'meds', 'note']), 2)
  }
  // lost in the silt, out of sight until the water is gone
  if (wet && !corr) {
    for (let i = 0; i < (tide > .5 ? 3 : 2); i++) {
      if (lr.chance(tide > .5 ? .7 : .5)) {
        for (let t = 0; t < 12; t++) {
          const x = lr.r(T + .6, W - T - .6)
          const z = lr.r(T + .6, D - T - .6)
          const P = g.pt([x, 0, z])
          const b = g.colliders
          let hit = false
          for (let k = 0; k < b.length && !hit; k += 6) {
            hit = P[0] > b[k] - .2 && P[0] < b[k + 3] + .2 && P[2] > b[k + 2] - .2 && P[2] < b[k + 5] + .2 &&
              b[k + 4] > .05 && b[k + 1] < 1
          }
          if (!hit) {
            items.push({ t: lr.weighted({ fuse: 3, coil: 2, filter: 2, can: 3, rounds: 1, meds: 1, battery: 2 }),
              p: [x, .015, z], n: 70 + i, s: lr.i(0, 1e6) })
            break
          }
        }
      }
    }
  }
  // a page of somebody's diary
  if (room.page >= 0) {
    items.push({ t: 'note',
      p: surfs[0] ? [surfs[0][0], surfs[0][1], surfs[0][2] + .08] : g.pt([crossing[0][0], .02, crossing[0][1]]), n: 95,
      s: 5e6 + room.page })
  }
  if (surfs.length &&
    (room.page === 0 && sx === 0 && room.cy === 25 && sz === 2 ||
      TAPED.has(room.type) && chanceOf('taped', room.seed) < .07))
  {
    const p = surfs[surfs.length >> 1]
    items.push({ t: 'tape', p: [p[0] + .1, p[1], p[2] - .06], n: 94, s: numberOf('tape', room.seed) % 1e6 })
  }
  if (surfs.length && (room.type === 'hydro' || SEEDED.has(room.type) && chanceOf('seeds', room.seed) < .1)) {
    const p = surfs[0]
    items.push({ t: 'seeds', p: [p[0] - .11, p[1], p[2] + .05], n: 95, s: numberOf('which seeds', room.seed) % 1e6 })
  }
  stash.forEach(([p, k, sure], i) => {
    const f = diceFor('food', room.seed, i)
    if (k >= 0 && f.chance(sure ? 1 : .38)) {
      items.push({
        t: f.weighted(sure
          ? { rounds: 3, meds: 2, battery: 3, fuse: 2, can: 1, choc: 1 }
          : f.chance(.45)
          ? { choc: 3, crisp: 2, battery: 2, rounds: 2, note: 1, pills: .6, booze: .5 }
          : table),
        p,
        n: 200 + i,
        s: f.i(0, 1e6),
        shut: k
      })
    }
  })
  const first = room.first && room.type !== 'armory'
  if (first || KINDS[room.type].crowbar && !wet && chanceOf('crowbar', room.seed) < .09) {
    items.push({ t: 'crowbar', p: surfs[1] || g.pt([crossing[0][0], .02, crossing[0][1]]), n: 97,
      s: numberOf('which crowbar', room.seed) % 1e6 })
  }
  if (surfs.length &&
    (room.type === 'armory' && (room.first || chanceOf('cupboard front', room.seed) < .5) ||
      KINDS[room.type].tracker && chanceOf('cupboard front', room.seed) < .05))
  {
    const p = surfs[surfs.length - 1]
    items.push({ t: 'tracker', p: [p[0] - .3, p[1], p[2]], n: 98, s: 1 })
  }
  // a figure with a nodding head (game/record.js)
  if (surfs.length && chanceOf('bobble', room.seed) < (NODDERS.has(room.type) ? .075 : .02)) {
    const k = stash.findIndex(q => q[1] >= 0)
    const p = k >= 0 && chanceOf('hidden bobble', room.seed) < .4 ? stash[k][0] : null
    const q = surfs[Math.min(5, surfs.length - 1)]
    items.push({ t: 'bobble', p: p || [q[0] - .13, q[1], q[2] - .04], n: 97,
      s: numberOf('which bobble', room.seed) % 1e6, ...(p ? { shut: stash[k][1] } : {}) })
  }
  // its last visitor carried a bag
  if (room.lair) {
    for (const [i, t] of ['rounds', 'meds', 'battery'].entries()) {
      items.push({ t, p: g.pt([6.2 + i * .75, .02, D / 2 + (i & 1 ? .12 : -.1)]), n: 90 + i,
        s: numberOf('last bag', room.seed, i) % 1e6 })
    }
  }
  // still warm
  if (surfs.length > 1 && chanceOf('mug', room.seed) < .035) {
    items.push({ t: 'mug', p: surfs[surfs.length - 1], n: 99, s: 1 })
  }

  if (patchy || rusty) {
    dampen()
    even(floor0, thing0, true)
    even(thing0, g.n, false)
  }
  if (coldRoom(room)) frost(g, H, W, D, T)
  return finish()

  function finish() {
    // voxelise: solid block, carve the interior and openings, then stamp every solid primitive
    const nx = W / VOX
    const ny = room.h * DECK / VOX
    const nz = D / VOX
    const vox = new Uint8Array(nx * ny * nz * 4)
    const wc = LAYER_RGB[st[1]].map((v, i) => v * (duo ? duo[0][i] * .35 + duo[1][i] * .65 : wallTint[i]))
    const fc = laid
      ? LAYER_RGB[laid[0]].map((v, i) => v * laid[1][i])
      : lin?.floor && !wet && (st[0] === PANEL || st[0] === TREAD) && !big
      ? LAYER_RGB[lin.floor[0]].map((v, i) => v * lin.floor[1][i])
      : LAYER_RGB[st[0]]
    const fill = (b, rgb, a) => {
      const q = [0, 1, 2].map(i => Math.max(0, Math.round(b[i] / VOX - .15)))
      const e = [nx, ny, nz].map((n, i) => Math.min(n, Math.max(q[i] + (a ? 1 : 0), Math.round(b[i + 3] / VOX + .15))))
      for (let z = q[2]; z < e[2]; z++) {
        for (let y = q[1]; y < e[1]; y++) {
          for (let x = q[0]; x < e[0]; x++) {
            const o = ((z * ny + y) * nx + x) * 4
            vox[o] = Math.min(255, rgb[0] * 255)
            vox[o + 1] = Math.min(255, rgb[1] * 255)
            vox[o + 2] = Math.min(255, rgb[2] * 255)
            vox[o + 3] = a
          }
        }
      }
    }
    if (isTram) {
      fill([0, 0, 0, W, 9, D], [0, 0, 0], 0)
      fill([2.5, 0, 0, 17.5, .2, D], [.2, .2, .2], 255)
    } else {
      // bottom voxel layer is the floor
      fill([0, 0, 0, W, room.h * DECK, D], wc, 255)
      fill([T, VOX, T, W - T, H, D - T], [0, 0, 0], 0)
      for (let z = 0; z < nz; z++) {
        for (let x = 0; x < nx; x++) {
          const o = z * ny * nx * 4 + x * 4
          vox[o] = fc[0] * 255
          vox[o + 1] = fc[1] * 255
          vox[o + 2] = fc[2] * 255
        }
      }
      if (isLadder) {
        if (room.up) fill([hole[0], 2, hole[1], hole[2], 9, hole[3]], [0, 0, 0], 0)
        if (room.down) fill([hole[0], 0, hole[1], hole[2], .3, hole[3]], [0, 0, 0], 0)
      }
      const saved = g.solids
      g.solids = []
      const wasS = g.solid
      g.solid = true
      for (const s in sides) {
        inWall(s, () => {
          for (const h of sides[s]) {
            const b = g.aabb(h.u, ((h.y0 || VOX) + h.h) / 2 + .1, T / 2, h.w, h.h - (h.y0 || VOX) + .1, T + .3)
            fill(b, [0, 0, 0], 0)
          }
        })
      }
      g.solids = saved
      g.solid = wasS
    }
    const S = g.solids
    for (let i = 0; i < S.length; i += 10) {
      const l = LAYER_RGB[S[i + 9]]
      const t = [S[i + 6], S[i + 7], S[i + 8]]
      const ext = Math.min(S[i + 3] - S[i], S[i + 4] - S[i + 1], S[i + 5] - S[i + 2])
      if (ext < .1) continue
      fill(S.slice(i, i + 6), l.map((v, k) => Math.min(1, v * t[k])), 255)
    }
    const skin = wet ? waterGeo({ seed: room.seed, cond: condName, size: [W, H, D], T }, g.low) : null
    const frag = g.shards()
    return {
      stood,
      gratings: grates,
      mapsAt,
      prints,
      ribs: g.ribs,
      frag,
      made: g.made,
      parts,
      crates,
      panes,
      turns: turns.map(t => ({ geo: g.cut(...t), p: t[4], ax: t[5], v: t[6] })),
      skin,
      id: room.id,
      cond: condName,
      live: raw,
      hatches,
      tears,
      pots,
      airs: c.airs,
      tubes: c.tubes,
      holds: c.holds,
      drips: c.drips,
      hush: laid ? laid[0] : 0,
      geo: g.finish(),
      org,
      size: [W, H, D],
      dims: [nx, ny, nz],
      vox,
      colliders: new Float32Array(g.colliders),
      rounds: g.rounds(),
      lamps,
      uses,
      items,
      eggs,
      spots,
      wet,
      nest: !!room.nest,
      brood,
      sheets,
      keypads,
      rail: track,
      pool: c.pool,
      dome: c.dome,
      perch: c.perch,
      balls: c.balls,
      holes,
      T,
      doors,
      facade: room.open && !room.space && !isTram
    }
  }
}
