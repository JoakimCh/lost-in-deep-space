// The beginning of a room: its dice, its look, what it collects while it is built, and `site`, which every builder of
// furniture gets.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { Dice, diceFor } from '../../lib/chance.js'
import { supplied } from '../../plan/manifest.js'
import { KINDS } from '../../rooms/index.js'
import { CELL, DECK, secX, secZ, field, OPT } from '../core.js'
import { MATERIAL, Geo } from '../geo.js'
import { plants } from '../growth.js'
import { MIDDLE } from '../middle.js'
import { carries } from '../pipes.js'
import { moodOf, conditionOf, COND, DISTRICTS, lookOf, levelAt, wetRoom, districtOf, hisBay } from '../plan.js'
import { spot } from '../supper.js'
import { variantOf, CROPS } from '../variants.js'
import { liningOf } from '../walls.js'
import { kit } from './kit.js'

const TINTS = [[.95, .92, .8], [.62, .72, .68], [.8, .72, .5], [.6, .64, .7], [.74, .56, .44], [.85, .87, .85]]

const STYLE = Object.fromEntries(
  Object.entries(KINDS).map((
    [name, key]
  ) => [name, [MATERIAL[key.floor], MATERIAL[key.walls], key.lamps, key.wall || {}, key.centre || {}]])
)

// density: how much of the small things. live: power is on, or a text with more about it. low: for a phone. leave: this
// piece of furniture stays out, because it shut something off (access.js)
export function begin(room, density, live, low, leave) {
  const build = {}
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
  const roomDice = new Dice(room.seed)
  const geo = new Geo(roomDice).fragile()
  geo.low = low
  const fullWidth = room.width * CELL
  const fullDepth = room.depth * CELL
  const org = [room.cx * CELL, room.cy * DECK, room.cz * CELL]
  // vary: how this one differs from others of its kind (variants.js)
  const vary = room.den || room.start ? undefined : variantOf(room)
  const base = STYLE[room.den ? 'den' : room.type]
  const style = vary ? [base[0], base[1], vary.lamps || base[2], vary.wall || base[3], vary.centre || base[4]] : base
  const middle = !vary
    ? MIDDLE[room.type]
    : 'middle' in vary
    ? MIDDLE[vary.middle]
    : vary.centre
    ? undefined
    : vary.crop && room.type === 'hydro'
    ? (kit, half, deep) => CROPS[vary.crop](kit, -half, half, deep)
    : MIDDLE[room.type]
  const mood = moodOf(room)
  const cut = !live && (room.power || 'on') !== 'on' /* no power gets here */
  build.lampN = 0
  const corr = room.type === 'corridor'
  const big = room.height > 1
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const condName = home ? 'kept' : conditionOf(room)
  const told = room.told
  const canvas = COND[condName]
  const cond = !told || home || room.nest
    ? canvas
    : { ...canvas, rust: canvas.rust * (.75 + .5 * told.rust), grow: canvas.grow * (.7 + .8 * told.growth),
      plants: canvas.plants * (.7 + .8 * told.growth), wet: canvas.wet * (.7 + .7 * told.damp) }
  // the plan knows how damp, rusty and overgrown it is; the word for its state is only the rough of it
  const district = isLift || isTram ? DISTRICTS.cargo : lookOf(room)
  const tide = levelAt(sx, room.cy, sz)
  geo.place(cond)
  const keypads = []
  const runs = []
  build.switched = false
  build.track = null
  build.sheets = null
  const duct = room.type === 'duct'
  const thick = duct
    ? .5
    : room.air
    ? room.big ? .5 : .8
    : room.main
    ? .42
    : corr
    ? .6
    : room.type === 'ladder'
    ? .5
    : .2
  const fullHeight = duct
    ? room.big ? 3.05 : 1.5
    : room.type === 'fanroom'
    ? 3.7
    : big
    ? room.height * DECK - .7
    : room.main
    ? 3.35
    : corr
    ? 3.15
    : room.type === 'ladder' || room.type === 'stairs'
    ? DECK
    : roomDice.pick([3.1, 3.4, 3.7])
  const noiseAt = (x, y, z) => field(org[0] + x, org[1] + y, org[2] + z)
  const lushMul = KINDS[room.type].lush ?? 1
  const growth = (x, y, z) => {
    const draw = noiseAt(x, y, z)
    draw.growth = Math.min(1, (draw.growth * lushMul +
      (room.type === 'garden' || room.type === 'arbor' ? .35 : condName === 'green' ? .42 : 0)) *
      cond.plants)
    draw.flesh = cond.flesh
    draw.wet *= cond.wet
    return draw
  }
  // nothing that needs a line the plan did not lay
  if (room.has) {
    const has = new Set(room.has)
    const keep = list => Object.fromEntries(Object.entries(list).filter(([name]) => supplied(name, has)))
    style[3] = keep(style[3])
    style[4] = keep(style[4])
  }
  const kept = [] /* wall that must stay clear, because of what the regulations hung there */
  const flow = new Set([...carries(room), ...room.has || []])
  const gets = name => !room.has || supplied(name, new Set(room.has))
  const taps = []
  if (room.type === 'quarters' && room.comfort !== undefined && !room.den && !room.start) {
    style[2] = [['cold'], ['cold', 'warm', 'sodium'], ['warm', 'warm', 'sodium'], ['warm']][Math.min(3, room.comfort)]
  }
  const wet = wetRoom(room)
  build.small = 0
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
  const glowBudget = { count: 0 }
  const lining = home ? null : liningOf(room, sx, sz, room.district || districtOf(sx, room.cy, sz), district.color)
  const liningDice = diceFor('lining', room.seed)
  if (lining) lining.dim = live ? 0 : { kept: .08, worn: .4, green: .6, foul: .95 }[condName]
  const accent = roomDice.chance(.6) ? district.color.map(v => Math.min(1.5, .12 + v * 2)) : roomDice.pick(TINTS)
  const wallTint = lining
    ? (roomDice.random(), roomDice.random(), lining.tint)
    : room.type === 'hearth'
    ? [.78, .46, .28]
    : room.type === 'freezer'
    ? [1.05, 1.15, 1.22]
    : room.type === 'medbay' || room.type === 'washroom'
    ? [1, 1, 1]
    : roomDice.chance(corr ? 1 : .8)
    ? district.walls[corr ? 0 : roomDice.whole(0, 1)]
    : roomDice.pick(TINTS)
  const lit = roomDice.random()
  const site = {
    crop: vary?.crop,
    wares: vary?.wares,
    cut,
    geo,
    dice: roomDice,
    height: fullHeight,
    timber: lining?.timber,
    tint2: accent,
    width: fullWidth,
    depth: fullDepth,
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
    lampState: (chance = .6) => {
      const roll = roomDice.random()
      const flicker = roomDice.random()
      const seed = roomDice.whole(2, 250)
      return live
        ? (flicker < .06 ? seed : 1)
        : cut
        ? 0
        : roll > chance * cond.lit * OPT.light / .62
        ? 0
        : flicker < (condName === 'kept' ? .05 : .35)
        ? seed
        : 1
    },
    lamp(pos, color, seed, range) {
      const item = geo.point(pos)
      if (seed && (range > 6 || build.small++ < 8)) lamps.push([...item, ...color, seed, range])
    },
    // facing: which way somebody sitting here looks
    use(kind, pos, data = {}) {
      const use = { type: kind, pos: geo.point(pos), number: uses.length, ...data }
      if (data.facing) {
        const from = geo.point([0, 0, 0])
        const to = geo.point(data.facing)
        use.face = Math.atan2(from[0] - to[0], from[2] - to[2])
      }
      uses.push(use)
    },
    // draw: something that goes round its x axis at pos while the power is on, or round y always
    turning(pos, draw, axis = 'x', v = 1) {
      const firstIndex = geo.indexCount
      const firstVertex = geo.vertexCount
      draw()
      if (geo.vertexCount > firstVertex && (live || axis === 'y' || v === 'swing')) {
        const from = geo.point(pos)
        const to = geo.point(axis === 'z' ? [pos[0], pos[1], pos[2] + 1] : [pos[0] + 1, pos[1], pos[2]])
        turns.push([firstIndex, firstVertex, geo.indexCount, geo.vertexCount, from,
          axis === 'y' ? 'y' : Math.abs(to[0] - from[0]) > .5 ? 'x' : 'z', v])
      }
    },
    surf(pos) {
      surfs.push(geo.point(pos))
    },
    // what is kept in here, for when it is shot (game/react.js)
    hold(kind, x, y, z, sx, sy, sz, more) {
      const box = geo.aabb(x, y, z, sx, sy, sz)
      this.holds.push({ kind, from: box.slice(0, 3), to: box.slice(3), ...more })
    },
    // keep this much floor free in front of it
    front(x, z, width, depth) {
      build.front = { box: geo.aabb(x, 1, z + depth / 2, width, 1.6, depth) }
    },
    // A piece he can move. draw: draws it, spot: what it turns about. to: how far (axis: the axis, up if left out),
    // slide: where it goes. open: it stands open as drawn. Stays part of the room until it is touched (game/parts.js)
    part(spot, kind, draw, { axis = [0, 1, 0], slide, at = spot, ...more } = {}) {
      const firstIndex = geo.indexCount
      const firstVertex = geo.vertexCount
      draw?.()
      if (draw && geo.vertexCount === firstVertex) return -1
      const pos = geo.point(spot)
      const turned = axis => geo.point(spot.map((item, i) => item + axis[i])).map((item, i) => item - pos[i])
      return parts.push({ ranges: draw ? [firstIndex, firstVertex, geo.indexCount, geo.vertexCount] : null, pos, kind,
        axis: turned(axis), slide: slide ? turned(slide) : null, at: geo.point(at), ...more,
        ...more.glow && { glow: [geo.point(more.glow[0]), more.glow[1], more.glow[2]] } }) - 1
    },
    stash(pos, part, sure) {
      stash.push([geo.point(pos), part, sure])
    }, // room for a find behind a part
    crates,
    // somebody waters these
    plant(pos, size, kind) {
      const item = geo.point(pos)
      if (pots.length < 40 && !pots.some(pot => Math.hypot(pot[0] - item[0], pot[2] - item[2]) < .5)) {
        pots.push(item)
      }
      plant(pos, size, kind)
    },
    vine(pos, length) {
      vine(pos, length)
    }
  }

  const { plant, vine, bulb, thinned } = plants({ geo, dice: roomDice, site, growth, glowBudget })

  // ---- things that must not stand in each other -------------------------------------------------
  // built: colliders before the first piece of furniture. late: loose bits of the walls, drawn where nothing came to
  // stand in front of them
  build.built = 0
  const late = []
  build.torns = 0
  build.ratholes = 0
  // how far one is inside the other, seen against the thinner of the two: a cell's wall is only 6 cm
  const meets = (box, margin = .06, from = build.built, to = geo.colliders.length) => {
    const colliders = geo.colliders
    const deep = (from, axis) => {
      const other = Math.min(colliders[from + axis + 3], box[axis + 3]) - Math.max(colliders[from + axis], box[axis])
      return other > margin ||
        other > .02 &&
          other > .45 * Math.min(colliders[from + axis + 3] - colliders[from + axis], box[axis + 3] - box[axis])
    }
    for (let source = from; source < to; source += 6) {
      if (deep(source, 0) && deep(source, 1) && deep(source, 2)) return true
    }
    return false
  }
  const cross = (from, front) =>
    [0, 1, 2].every(value => Math.min(from[value + 3], front[value + 3]) - Math.max(from[value], front[value]) > .05)
  const taken = pos => {
    const colliders = geo.colliders
    for (let before = build.built; before < colliders.length; before += 6) {
      if (pos[0] > colliders[before] - .04 && pos[0] < colliders[before + 3] + .04 &&
        pos[2] > colliders[before + 2] - .04 && pos[2] < colliders[before + 5] + .04 &&
        pos[1] > colliders[before + 1] - .3 && pos[1] < colliders[before + 4] - .06)
      {
        return true
      }
    }
    return false
  }
  const prints = []
  const posters = []
  const free = (box, draw, list = late) => {
    const matrix = geo.matrix.slice()
    const [x0, y0, z0, x1, y1, z1] = box
    list.push(() => {
      geo.push()
      geo.matrix = matrix
      if (!meets(geo.aabb((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0), .02)) {
        draw(site.dice)
      }
      geo.pop()
    })
  }
  const runLate = () => {
    const was = [site.dice, geo.dice]
    late.forEach((later, i) => {
      site.dice = geo.dice = diceFor('put in last', room.seed, i)
      later()
    })
    if (!corr) pinUp()
    ;[site.dice, geo.dice] = was
  }
  // along: what stands against a corridor's walls. Posters come after it, and never behind it
  const pinUp = () => {
    const was = [site.dice, geo.dice]
    site.dice = geo.dice = diceFor('posters', room.seed)
    posters.forEach(poster => poster())
    ;[site.dice, geo.dice] = was
  }
  const along = []
  // Draws something against a wall. If it ends up in something else it is moved along the wall until it is clear, and
  // taken away again if there is no room for it
  const stood = []
  const move3 = (pos, x, z) => {
    pos[0] += x
    pos[2] += z
  }
  // fronts: floor that has to stay free, because somebody must be able to stand there (site.front)
  const fronts = []
  build.front = null
  // the row of beds in the middle: couches along the walls must leave a way past its ends
  if (room.type === 'medbay' && Math.min(fullWidth, fullDepth) >= 8 && !room.den && !room.nest && !room.sealed) {
    const alongX = fullWidth >= fullDepth
    const half = (alongX ? fullWidth : fullDepth) / 2 - 2.3
    const reach = (half > 2.5 ? Math.min(half - .75, 3.6) : half - .1) + .66
    const halfX = alongX ? reach : 1.85
    const halfZ = alongX ? 1.85 : reach
    fronts.push([fullWidth / 2 - halfX, .1, fullDepth / 2 - halfZ, fullWidth / 2 + halfX, 2, fullDepth / 2 + halfZ])
  }
  return Object.assign(build, {
    room,
    density,
    live,
    leave,
    raw,
    home,
    isLift,
    isTram,
    roomDice,
    geo,
    fullWidth,
    fullDepth,
    org,
    vary,
    style,
    middle,
    mood,
    cut,
    corr,
    big,
    sx,
    sz,
    condName,
    cond,
    district,
    tide,
    keypads,
    runs,
    duct,
    thick,
    fullHeight,
    growth,
    kept,
    flow,
    gets,
    taps,
    wet,
    lamps,
    uses,
    turns,
    surfs,
    parts,
    stash,
    crates,
    panes,
    holes,
    tears,
    pots,
    hung,
    mapsAt,
    glowBudget,
    lining,
    liningDice,
    accent,
    wallTint,
    lit,
    site,
    plant,
    vine,
    bulb,
    thinned,
    late,
    meets,
    cross,
    taken,
    prints,
    posters,
    free,
    runLate,
    pinUp,
    along,
    stood,
    move3,
    fronts
  })
}
