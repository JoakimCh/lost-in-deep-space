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
import { Geo, MATERIAL, curve, LAYER_RGB, TILED as PITCH, plank } from './geo.js'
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
import { serviceSide, goesOn, passage, hatchesOf, backHatches, HALF_WIDE, INWARD, HIGH } from './crawlway.js'
import { airways } from './vents.js'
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
Object.assign(PROPS, { aquawall, fishbowl, recycler, wares, crop: site => cropWall(site, site.crop), ...LAB })
import { tunnel, TUBE, collar, fanFrame, fanSwitch } from './tunnels.js'
import { wallscreens } from './screens.js'
import { stairs } from './stairs.js'
import { PLAN, partAt, line } from './sections.js'
import { junction, wide } from './junction.js'
import { lanes, planned, plumb, risers, branches, hosePipe, carries } from './pipes.js'
import { balcony, railing, around, RING, HALL } from './gallery.js'
import { variantOf, cropWall, wares, CROPS } from './variants.js'
import { MIDDLE, homeWall, rug } from './middle.js'
import { Dice, diceFor, chanceOf, numberOf } from '../lib/chance.js'
import { PIECES } from './pieces.js' // after the others: it adds to PROPS

const BUILD = { ...ODD, ...FOOD, ...GIANT, ...TOWN, ...FLYING, ...BATH, ...AQUA, ...DOME, ...HALL }
const { PANEL, STEEL, TREAD, GRATE, RUBBER, BARK, FABRIC, TILE, DIRT, LEAF, SCREEN, LAMP, CERAMIC, GLOW, EYE, PAPER } =
  MATERIAL

const TINTS = [[.95, .92, .8], [.62, .72, .68], [.8, .72, .5], [.6, .64, .7], [.74, .56, .44], [.85, .87, .85]]
const LAMPCOL = { warm: [1, .72, .4], cold: [.75, .9, 1], green: [.5, 1, .6], red: [1, .2, .1], sodium: [1, .55, .18] }

const STYLE = Object.fromEntries(
  Object.entries(KINDS).map((
    [name, key]
  ) => [name, [MATERIAL[key.floor], MATERIAL[key.walls], key.lamps, key.wall || {}, key.centre || {}]])
)
// how often a wall panel has something on it, and what (the numbers are in posters.js)
const POSTERS = each('posters')
// below, above
const DUO = [[[.2, .36, .29], [1, .96, .78]], [[.21, .31, .42], [.94, .95, .9]], [[.42, .15, .1], [1, .93, .76]], [[.55,
  .39, .14], [.98, .93, .78]], [[.34, .38, .36], [.9, .9, .84]], [[.16, .34, .36], [.98, .94, .8]]]
const SEEDED = those('seeds') // where a packet of seeds may lie
// these need a whole wall behind them
const HUNG = new Set(['wallbars', 'kit', 'wishes', 'dressings', 'coils', 'mugs', 'letters', 'warden', 'planner', 'pegs',
  'vests', 'frames', 'hobby', 'mirror', 'bones', ...Object.keys(PIECES).filter(normal => PIECES[normal].hung)])
// these reach far into the room: in a narrow one never two face to face
const DEEP = { medbed: 'cabinet', scanner: 'cabinet', terminal: 'shelf', console: 'rack', typist: 'bookshelf' }

// one of a kind: where one hangs already, something else is chosen
const ONCE = new Set(['single', 'recycler', 'winder', 'treadmill', 'bicycle', 'kit', 'weights', 'organ', 'wishes',
  'dressings', 'cooler', 'hamper', 'loo', 'mugs', 'nookbooks', 'letters', 'warden', 'planner', 'pegs', 'bottles',
  'ironing', 'nook', 'fumehood', 'incubator', 'cubbies', 'nature', 'gallery', 'frames', 'plates', 'trolley', 'tub',
  'vanity', 'airbox', 'printer', 'scanner', 'fridge', 'aquawall', 'bones', 'xray', 'piano', 'bar', 'telly', 'fishbowl',
  ...Object.keys(PIECES).filter(normal => PIECES[normal].once)])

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
function waterGeo(pool, low) {
  const dice = diceFor('door leaf', pool.seed)
  const geo = new Geo(dice)
  const [wide, , deep] = pool.size
  geo.low = low
  geo.solid = false
  geo.place(COND[pool.cond])
  geo.set(MATERIAL.WATER, [1, 1, 1], { rust: 0, grow: 0 }).quad([0, 0, deep], [wide, 0, deep], [wide, 0, 0], [0, 0, 0],
    [0, 1, 0], [0, deep, wide, deep, wide, 0, 0, 0])
  for (let i = Math.round(wide * deep * .22); i--;) {
    const edge = dice.chance(.65)
    const x = edge && dice.chance(.5)
      ? dice.pick([pool.thick + .25, wide - pool.thick - .25]) + dice.between(-.15, .15)
      : dice.between(.8, wide - .8)
    const z = edge
      ? dice.pick([pool.thick + .25, deep - pool.thick - .25]) + dice.between(-.15, .15)
      : dice.between(.8, deep - .8)
    const roll = dice.whole(0, 6)
    geo.push().move(x, 0, z).rotY(dice.between(0, 6.3))
    if (roll < 2) {
      geo.set(MATERIAL.PAPER, [.9, .85, .7], { variant: dice.whole(0, 2), rust: 0 }).box(0, .002, 0, .21, .003, .29,
        .001)
    } else if (roll === 2) {
      geo.set(MATERIAL.STEEL, [1.3, 1.1, .9], { rust: .8 }).cyl([-.055, .008, 0], [.055, .008, 0], .036, .036, 12)
    } else if (roll === 3) {
      geo.set(MATERIAL.BARK, [1.6, 1.4, 1.1], { rust: 0 }).box(0, .006, 0, dice.between(.3, .8), .035, .09, .006)
    } else if (roll === 4) {
      geo.set(MATERIAL.CERAMIC, [.5, .8, .6], { rust: 0 }).cyl([-.09, .01, 0], [.06, .01, 0], .034, .034, 12).cyl([.06,
        .01, 0], [.12, .012, 0], .014, .012, 8)
    } else {
      for (let index = dice.whole(3, 7); index--;) {
        const from = dice.between(0, 6.3)
        const width = dice.between(.03, .09)
        geo.set(MATERIAL.LEAF, [.4, .6, .2], { rust: dice.random() }).leaf([dice.between(-.2, .2), .004,
          dice.between(-.2, .2)], [Math.cos(from), .02, Math.sin(from)], width * 2, width, 0, 2, 0)
      }
    }
    geo.pop()
  }
  return geo.finish()
}

// A freezer that still runs: everything in it is furred over with rime, most of all under the ceiling, along the foot
// of the walls and on whatever faces up.
const frost = (geo, height, width, depth, thick) => {
  for (let i = 0; i < geo.vertexCount; i++) {
    const x = geo.pos[i * 3]
    const y = geo.pos[i * 3 + 1]
    const z = geo.pos[i * 3 + 2]
    const id = geo.mat[i * 4]
    if (id === MATERIAL.LAMP || id === MATERIAL.GLOW || id === MATERIAL.SCREEN || id === MATERIAL.EYE ||
      id === MATERIAL.CERAMIC || id === MATERIAL.SIGN)
    {
      continue
    }
    const edge = Math.min(x - thick, width - thick - x, z - thick, depth - thick - z)
    const count = noise3(x / .8, y / .8, z / .8, 5) * .6 + noise3(x / .27, y / .27, z / .27, 6) * .4
    const up = geo.nor[i * 4 + 1] / 127
    const share = Math.max(0, Math.min(.92, .12 + (count - .5) * 1.7 + Math.max(0, y / height - .6) * .9 +
      Math.max(0, .5 - y) * .5 * (edge < .5 ? 1.6 : .35) +
      Math.max(0, up) * (y > .1 ? .45 : .22 + (count - .5) * 1.5)))
    for (let index = 0; index < 3; index++) {
      geo.col[i * 4 + index] += ([150, 163, 172][index] - geo.col[i * 4 + index]) * share
    }
    geo.mat[i * 4 + 1] *= 1 - share
    geo.mat[i * 4 + 2] = 0
  }
}

// How much of the most a room could have it was given: where work needs light nearly always all of it, where people
// rest or things are stored often half, or a single lamp
const WORK = those('light', 'work')
const REST = those('light', 'rest')

const lampShare = room => {
  const chance = chanceOf('window', room.seed)
  const [low, high] = WORK.has(room.type) ? [.75, .97] : REST.has(room.type) ? [.3, .75] : [.5, .85]
  return chance < low ? 1 : chance < high ? .6 : 0
}

// At the most one ceiling lamp for about 24 square metres, more floor each under a high ceiling, where the light
// spreads wider before it lands. Of the
// grids that come close, the one whose fields are nearest to square
function lampGrid(list, across, height, share = 1) {
  const want = share * list * across / (24 * Math.max(.9, Math.min(1.6, height / 3.4)))
  let best = [1, 1]
  let distance = 1e9
  for (let count = 1; count < 9; count++) {
    for (let index = 1; index <= count; index++) {
      const error = Math.abs(Math.log(count * index / Math.max(1, want))) +
        (share < 1 ? .2 : .5) * Math.abs(Math.log(list / count / (across / index)))
      if (error < distance - 1e-6) {
        distance = error
        best = [count, index]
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
const doorTint = to => lookOf(to).color.map(v => Math.min(1.5, .12 + v * 2))
// what else lies about, by what is next door
const NEARBY = { homes: { can: .5, clothes: .5 }, social: { bottle: .8, choc: .5 }, care: { meds: 1, pills: .7 },
  science: { battery: .8, note: .5 }, grow: { bottle: .8, filter: .5 }, plant: { fuse: .7, coil: .7, gasket: .7 },
  store: { can: .8, battery: .5 }, command: { note: .7, battery: .5 } }
export function buildRoom(room, density = 1, live = false, low = density < .6) {
  return reachable(room, raise(room, density, live, low), i => raise(room, density, live, low, i))
}

// leave: this piece of furniture stays out, because it shut something off (access.js). live: the player has restored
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
  let lampN = 0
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
  let switched = false
  let track = null
  let sheets = null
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
      if (seed && (range > 6 || small++ < 8)) lamps.push([...item, ...color, seed, range])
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
      front = { box: geo.aabb(x, 1, z + depth / 2, width, 1.6, depth) }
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
  let built = 0
  const late = []
  let torns = 0
  let ratholes = 0
  // how far one is inside the other, seen against the thinner of the two: a cell's wall is only 6 cm
  const meets = (box, margin = .06, from = built, to = geo.colliders.length) => {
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
    for (let before = built; before < colliders.length; before += 6) {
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
  let front = null
  // the row of beds in the middle: couches along the walls must leave a way past its ends
  if (room.type === 'medbay' && Math.min(fullWidth, fullDepth) >= 8 && !room.den && !room.nest && !room.sealed) {
    const alongX = fullWidth >= fullDepth
    const half = (alongX ? fullWidth : fullDepth) / 2 - 2.3
    const reach = (half > 2.5 ? Math.min(half - .75, 3.6) : half - .1) + .66
    const halfX = alongX ? reach : 1.85
    const halfZ = alongX ? 1.85 : reach
    fronts.push([fullWidth / 2 - halfX, .1, fullDepth / 2 - halfZ, fullWidth / 2 + halfX, 2, fullDepth / 2 + halfZ])
  }
  function stand(slot, draw, must) {
    front = null
    const ok = place(slot, draw, must)
    if (ok && front) {
      const go = slot[1] - front.along
      const turn = frames[slot[0]][2]
      const x = go * Math.cos(turn)
      const z = -go * Math.sin(turn)
      const box = front.box
      fronts.push([box[0] + x, box[1], box[2] + z, box[3] + x, box[4], box[5] + z])
    }
    return ok
  }
  function place(slot, draw, must) {
    const [side, along, , [lower, upper]] = slot
    const colliders = geo.colliders
    const solids = geo.solids
    const disc = geo.disc
    const squares = geo.squares
    const lists = [uses, surfs, lamps, parts, crates, turns, pots, stash, site.airs, site.balls, colliders, solids,
      disc, squares, geo.frag || [], site.tubes, site.holds, geo.made]
    const counts = lists.map(from => from.length)
    const hand = [geo.vertexCount, geo.indexCount, small, glowBudget.count]
    const [wallX, wallZ, turn] = frames[side]
    const cosine = Math.cos(turn)
    const sine = -Math.sin(turn)
    const count = counts[10]
    draw(along)
    if (front) front.along = along
    const colliderCount = colliders.length
    let least = 1e9
    let most = -1e9
    for (let i = count; i < colliderCount; i += 6) {
      for (const [x, z] of [[colliders[i], colliders[i + 2]], [colliders[i + 3], colliders[i + 5]]]) {
        const along = (x - wallX) * cosine + (z - wallZ) * sine
        least = Math.min(least, along)
        most = Math.max(most, along)
      }
    }
    // torn spots in this wall: also where it is moved to
    const holes = HUNG.has(slot[2])
      ? tears.map(
        tear => [(tear.pos[0] - wallX) * cosine + (tear.pos[2] - wallZ) * sine,
          Math.abs((tear.pos[2] - wallZ) * cosine - (tear.pos[0] - wallX) * sine), tear.width / 2]
      ).filter(other => other[1] < .6)
      : []
    const bad = (shift, margin) => {
      if (holes.some(hole => least + shift < hole[0] + hole[2] && most + shift > hole[0] - hole[2])) return true
      for (let i = count; i < colliderCount; i += 6) {
        const others = [colliders[i] + cosine * shift, colliders[i + 1], colliders[i + 2] + sine * shift,
          colliders[i + 3] + cosine * shift, colliders[i + 4], colliders[i + 5] + sine * shift]
        if (meets(others, margin, built, count) || fronts.some(front => cross(others, front))) return true
      }
      if (!front) return false
      const box = front.box
      return meets([box[0] + cosine * shift, box[1], box[2] + sine * shift, box[3] + cosine * shift, box[4],
        box[5] + sine * shift], margin, built, count)
    }
    const nth = stood.length
    const out = nth === leave
    stood.push([(colliders[count] + colliders[count + 3]) / 2 || 0,
      (colliders[count + 2] + colliders[count + 5]) / 2 || 0, must ? 1 : 0])
    if (!out && !bad(0, .06)) return true
    let go = null
    if (!out) {
      for (const measure of [.06, .13]) {
        for (let index = 1; index < 26 && go === null; index++) {
          const shift = (index >> 1) * .12 * (index & 1 ? 1 : -1)
          if ((!shift || least + shift > lower - .03 && most + shift < upper + .03) && !bad(shift, measure)) go = shift
        }
      }
    }
    if (go === null) {
      if (must && !out) return true
      lists.forEach((list, i) => {
        list.length = counts[i]
      })
      ;[geo.vertexCount, geo.indexCount, small, glowBudget.count] = hand
      return false
    }
    const x = go * cosine
    const z = go * sine
    slot[1] += go
    for (let i = hand[0]; i < geo.vertexCount; i++) {
      geo.pos[i * 3] += x
      geo.pos[i * 3 + 2] += z
    }
    for (let i = count; i < colliderCount; i += 6) {
      colliders[i] += x
      colliders[i + 3] += x
      colliders[i + 2] += z
      colliders[i + 5] += z
    }
    for (let i = counts[11]; i < solids.length; i += 10) {
      solids[i] += x
      solids[i + 3] += x
      solids[i + 2] += z
      solids[i + 5] += z
    }
    for (const [list, index] of [[disc, 12], [squares, 13]]) {
      for (let i = counts[index]; i < list.length; i += 5) {
        list[i] += x
        list[i + 1] += z
      }
    }
    const seen = new Set()
    const shift = key => {
      if (key && typeof key[0] === 'number' && !seen.has(key)) {
        seen.add(key)
        move3(key, x, z)
      }
    }
    for (const use of uses.slice(counts[0])) shift(use.pos)
    surfs.slice(counts[1]).forEach(shift)
    lamps.slice(counts[2]).forEach(shift)
    for (const part of parts.slice(counts[3])) {
      shift(part.pos)
      shift(part.at)
      part.glow && shift(part.glow[0])
    }
    for (const crate of crates.slice(counts[4])) shift(crate.pos)
    for (const turn of turns.slice(counts[5])) shift(turn[4])
    pots.slice(counts[6]).forEach(shift)
    for (const other of stash.slice(counts[7])) shift(other[0])
    for (const air of site.airs.slice(counts[8])) shift(air.pos)
    for (const ball of site.balls.slice(counts[9])) shift(ball.pos)
    for (const thing of [...site.tubes.slice(counts[15]), ...site.holds.slice(counts[16])]) {
      shift(thing.from)
      shift(thing.to)
    }
    return true
  }

  // ---- shell ---------------------------------------------------------------------------------
  // highs: doorways on the decks above the floor of a hall
  const doors = [...doorsOf(room), ...panesOf(room)]
  const sides = { z0: [], z1: [], x0: [], x1: [] }
  const crossing = []
  const highs = { z0: [], z1: [], x0: [], x1: [] }
  for (const door of doors) {
    const ina = door.from[0] >= room.cx && door.from[0] < room.cx + room.width && door.from[2] >= room.cz &&
      door.from[2] < room.cz + room.depth
    const me = ina ? door.from : door.to
    const there = ina ? door.to : door.from
    const pointX = (me[0] - room.cx + .5) * CELL
    const pointZ = (me[2] - room.cz + .5) * CELL
    const side = there[0] > me[0] ? 'x1' : there[0] < me[0] ? 'x0' : there[2] > me[2] ? 'z1' : 'z0'
    const along = side === 'z0'
      ? pointX
      : side === 'z1'
      ? fullWidth - pointX
      : side === 'x0'
      ? fullDepth - pointZ
      : pointZ
    // nobody puts a cupboard in a doorway
    const [width, height] = holeSize(door.kind, door.big)
    const bottom = me[1] - room.cy
    if (bottom) {
      highs[side].push({ along, width, height, bottom, kind: door.kind })
      continue
    }
    sides[side].push({ along, width, height: Math.min(height, fullHeight), kind: door.kind, dead: door.dead,
      key: door.key, lock: door.lock, to: roomAt(...there), other: there,
      ...door.kind === 'pane' && { kind: 'window', pane: 1, y0: .95 } })
    if (door.kind !== 'pane') {
      crossing.push([pointX, pointZ])
      const normal = side[0] === 'x' ? 0 : 2
      const hand = side[1] === '0' ? 1 : -1
      const x = pointX - (normal ? 0 : hand * (CELL / 2 - .55))
      const z = pointZ - (normal ? hand * (CELL / 2 - .55) : 0)
      const half = normal ? .4 : .4
      const box = [x - half, .2, z - half, x + half, 1.9, z + half]
      fronts.push(box)
    }
  }
  if (room.ports) {
    for (const [side, x, z, style, cells, across] of room.ports) {
      const v = ((side[0] === 'x' ? z - room.cz : x - room.cx) + cells / 2) * CELL
      const chance = corr ? 0 : chanceOf('floor panel', room.seed, x - room.cx, z - room.cz)
      sides[side].push({ along: side === 'z0' || side === 'x1' ? v : (side[0] === 'x' ? fullDepth : fullWidth) - v,
        width: across, ...opening(style, fullHeight), port: style, shut: chance > .9 ? .55 : chance > .82 ? .3 : 0,
        kind: 'window' })
    }
  } else if (room.port) {
    const width = fullWidth
    for (let index = 0; index < room.width; index++) {
      const chance = chanceOf('floor panel', room.seed, index)
      if (room.width > 1 && chance < .2) continue
      const width = room.port === 2 ? 2.7 : 1.5
      sides[room.open].push({ along: (index + .5) * CELL, width, height: 1.3, y0: 1, port: 'port',
        shut: chance > .88 ? .55 : chance > .78 ? .3 : 0, kind: 'window' })
    }
  } else if (room.open) {
    sides[room.open].push({ along: fullWidth / 2, width: fullWidth - 1, height: fullHeight - .5,
      y0: room.space ? .8 : 0, kind: 'window' })
  }
  const frames = { z0: [0, 0, 0, fullWidth], z1: [fullWidth, fullDepth, Math.PI, fullWidth],
    x0: [0, fullDepth, Math.PI / 2, fullDepth], x1: [fullWidth, 0, -Math.PI / 2, fullDepth] }
  // the wall with the robots' passage in it stands further in
  const service = corr ? serviceSide(room) : null
  if (service) {
    const frame = frames[service]
    if (service[0] === 'z') {
      frame[1] += service === 'z0' ? HALF_WIDE : -HALF_WIDE
    } else {
      frame[0] += service === 'x0' ? HALF_WIDE : -HALF_WIDE
    }
  }
  // is this place on an end wall hidden behind it
  const behind = (side, u) => {
    if (!service || side[0] === service[0]) return false
    const x = side === 'x1' || side === 'z0' ? u : frames[side][3] - u
    return service[1] === '0' ? x < HALF_WIDE + thick - .05 : x > frames[side][3] - HALF_WIDE - thick + .05
  }
  // nor before a robots' hatch
  const ways = service && [true, false].map(out => hatchesOf(room, service, fullWidth, fullDepth, out))
  const back = !corr ? backHatches(room, fullWidth, fullDepth) : null
  if (back) {
    for (const u of back[1]) {
      const [wallX, wallZ, frontAngle] = frames[back[0]]
      const x = wallX + Math.cos(frontAngle) * u + Math.sin(frontAngle) * .75
      const z = wallZ - Math.sin(frontAngle) * u + Math.cos(frontAngle) * .75
      fronts.push([x - .5, .05, z - .5, x + .5, 1, z + .5])
    }
  }
  // the air duct above the ceiling
  const grates = gratings(room, fullWidth, fullDepth)
  loft({ geo, room, cond: condName, height: fullHeight, site }, grates)
  const inWall = (side, draw) => {
    const [x, z, angle, len] = frames[side]
    geo.push().move(x, 0, z).rotY(angle)
    draw(len)
    geo.pop()
  }

  // steel ribs down the walls wait until everything else is in place
  const ribs = []
  const signs = []
  const pipes = []
  let shell = 0
  const nearFrame = (pos, margin) => {
    const along = room.along === 'x' ? pos[0] : pos[2]
    return room.main && along > 6 && Math.abs(along - Math.round(along / 8) * 8) < margin
  }
  // wall one can write on
  site.whole = pos =>
    !nearFrame(pos, .4) && !tears.some(tear =>
      Math.hypot(tear.pos[0] - pos[0], tear.pos[2] - pos[2]) < tear.width / 2 + .1
    ) &&
    !plates.some(([other, length]) => Math.hypot(other[0] - pos[0], other[2] - pos[2]) < length + .1)
  const plates = []
  const nooks = []
  const bits = []
  const slots = [] // free wall positions for props
  // gloss paint to the shoulder, cream above it
  const duo = !lining && style[1] !== TILE &&
      !['hearth', 'freezer', 'lift', 'den', 'quiet', 'cryo', 'drift', 'arbor', 'garden'].includes(room.type) &&
      !room.den && !home
    ? DUO[numberOf('two colours', corr ? numberOf('floor of the block', sx, room.cy, sz) : room.seed) % DUO.length]
    : null
  // above the doors
  const over = lining?.over
    ? lining.over
    : duo
    ? [PANEL, duo[1]]
    : !lining
    ? [PANEL, wallTint]
    : lining.timber && (lining.kind !== 'papered' || lining.flip)
    ? [MATERIAL.TIMBER, lining.kind === 'boards' ? lining.wash : lining.wood]
    : [PANEL, [1.05, 1, .88]]
  // each washroom had its own tiler; grow bays were done in plain quarry tiles
  const tileDice = diceFor('tiles', room.seed)
  const TILED = style[0] === TILE
    ? {
      floor: tileDice.pick([[.9, .92, .9], [.9, .92, .9], [.95, .5, .34], [.5, .72, .62], [.52, .64, .78], [.9, .82,
        .62]]),
      variant: tileDice.pick([0, 1, 1, 2, 2, 3]),
      wall: tileDice.pick([[1, 1, 1], [1, 1, 1], [.74, .95, .84], [.76, .9, 1], [1.05, .97, .78], [1.05, .82, .78]])
    }
    : null
  if (room.type === 'hydro') {
    TILED.floor = tileDice.pick([[.62, .3, .2], [.5, .56, .5], [.72, .66, .52], [.4, .44, .46]])
    TILED.variant = 0
  }
  // moss gets no hold on glazed tiles: it stays in the joints and comes in patches
  const GLAZE = .27
  let sideNow
  function wall(side) {
    sideNow = side
    inWall(side, len => {
      const holes = sides[side].sort((a, b) => a.along - b.along)
      let u = 0
      const segs = []
      const cols = new Map()
      for (const hole of highs[side]) {
        const along = hole.along.toFixed(1)
        ;(cols.get(along) || cols.set(along, []).get(along)).push(hole)
      }
      // how far up the wall over a door goes before the next opening
      const lid = hole => {
        const col = cols.get(hole.along.toFixed(1))
        return col ? Math.min(...col.map(item => item.bottom)) * DECK : fullHeight
      }
      for (const hole of [...holes,
        ...[...cols.values()].map(list => list[0]).filter(hole =>
          !holes.some(item => Math.abs(item.along - hole.along) < 1)
        )]
        .sort((a, b) => a.along - b.along))
      {
        segs.push([u, hole.along - hole.width / 2])
        u = hole.along + hole.width / 2
      }
      segs.push([u, len])
      for (const col of cols.values()) {
        highDoors(col.sort((a, b) => a.bottom - b.bottom), holes.find(item => Math.abs(item.along - col[0].along) < 1),
          len)
      }
      for (const hole of holes) {
        if (hole.kind !== 'window') {
          const left = hole.along - hole.width / 2
          const right = hole.along + hole.width / 2
          // where the passage opens into a doorway the frame is cut
          const halfWide = side === service ? -HALF_WIDE : 0
          const jamb = (x0, x1, z0, y1, bevel) => {
            if (!halfWide) return geo.slab(x0, 0, z0, x1, y1, thick + .06, bevel)
            geo.slab(x0, 0, INWARD - .02, x1, y1, thick + .06, bevel).slab(x0, HIGH, halfWide + z0, x1, y1, thick + .05,
              bevel)
          }
          if (halfWide) {
            for (const [x, width] of [[left, -1], [right, 1]]) {
              geo.set(PANEL, [.62, .63, .6], { rust: .5 }).slab(Math.min(x, x + width * .05),
                hole.height > HIGH ? HIGH : 0, halfWide, Math.max(x, x + width * .05), hole.height + .02, thick, .004)
              geo.set(CERAMIC, [.9, .5, .08], { rust: .2, grow: .1 }).slab(x - .006, .12, INWARD + .01, x + .006,
                HIGH - .06, INWARD + .05, .001).slab(x - .006, HIGH, .06 - HALF_WIDE, x + .006, HIGH + .035, INWARD,
                  .001)
              geo.hit(x + width * .03, (HIGH + hole.height) / 2 + .05, (thick - HALF_WIDE) / 2, .06, hole.height - HIGH,
                thick + HALF_WIDE)
            }
          }
          geo.set(STEEL, [.9, .9, .9], { rust: .6 }) // jambs + lintel
          if (hole.kind === 'open') {
            for (const x of [left, right]) {
              if (!behind(side, x)) jamb(x - .07, x + .07, -.005, hole.height, .012)
            }
            geo.set(...over, { rust: .6 }).slab(left, hole.height - .02, halfWide, right,
              lid(hole) + (lid(hole) < fullHeight ? 0 : .05), thick, .01)
          } else {
            const yel = room.type !== 'medbay' && roomDice.chance(.4)
            lining?.timber && hole.kind !== 'gate' && !corr
              ? geo.set(MATERIAL.TIMBER, lining.kind === 'boards' ? lining.wash : lining.wood, { rust: .1 })
              : geo.set(PANEL, corr && hole.to
                ? doorTint(hole.to)
                : hole.to?.type === 'corridor'
                ? codeTint(lookOf(hole.to).color)
                : yel
                ? [1.2, .8, .2]
                : accent, { rust: .8 })
            jamb(left - .16, left, 0, hole.height + .16, .02)
            jamb(right, right + .16, 0, hole.height + .16, .02)
            geo.slab(left, hole.height, halfWide, right, hole.height + .16, thick + .06, .02)
            if (fullHeight > hole.height + .16) {
              geo.set(...over, { rust: .55 }).slab(left - .16, hole.height + .16, 0, right + .16, lid(hole), thick, .01)
              // boards, not one wide sheet that looks bought yesterday
              if (over[0] === MATERIAL.TIMBER) {
                const was = geo.dice
                const dice = geo.dice = diceFor('door frame', room.seed, hole.along * 4 | 0,
                  side.charCodeAt(0) * 2 + +side[1])
                const y0 = hole.height + .16
                const count = Math.max(1, Math.round((Math.min(fullHeight, 9) - y0) / .17))
                const height = (Math.min(fullHeight, 9) - y0) / count
                const solid = geo.solid
                geo.solid = false
                for (let i = 0; i < count; i++) {
                  geo.set(MATERIAL.TIMBER, plank(dice, over[1], .6, .98)).slab(left - .16, y0 + i * height + .002,
                    thick - .02, right + .16, y0 + (i + 1) * height - .003, thick + .008 + (i & 1) * .004, .004)
                }
                geo.dice = was
                geo.solid = solid
              }
            }
            if (!corr && hole.kind === 'door' && !switched && !wet && !room.den && !room.nest && room.type !== 'lift') {
              switched = true
              lightSwitch(site, left - .08, thick + .06)
            }
            if ((hole.kind === 'door' || hole.kind === 'gate' || hole.kind === 'dead') && !hole.lock && !wet &&
              !(lining?.timber && hole.kind !== 'gate' && !corr) &&
              chanceOf('keypad', room.seed, hole.along * 4 | 0, side.charCodeAt(0) * 2 + +side[1]) < .72)
            {
              keypads.push(doorPlate(geo, right + .08, thick + .06, hole.key))
            }
            geo.set(TREAD, [.8, .8, .8], { rust: .7 }).slab(left, -.02, halfWide, right, .012, thick + .1, .005)
            if (fullHeight > hole.height + .42 && hole.to && hole.kind !== 'vent')
              nameplate(hole, (left + right) / 2, thick + .012)
            geo.hit((left + right) / 2, (hole.height + lid(hole)) / 2, (thick + halfWide) / 2, hole.width,
              lid(hole) - hole.height, thick - halfWide)
          }
        }
      }
      // a raised sill keeps the water where it is
      if (wet) {
        for (const hole of holes) {
          if (hole.kind !== 'window' && hole.kind !== 'vent' && !wetRoom(hole.to)) {
            const left = hole.along - hole.width / 2
            const width = hole.along + hole.width / 2
            geo.set(PANEL, [1.2, .8, .2], { rust: .9 }).slab(left, 0, .075, width, COAMING, thick + .04, .025).set(
              STEEL,
              [1.1, 1.05, 1],
              { rust: .5 }
            ).slab(left, COAMING - .012, .07, width, COAMING, thick + .045, .005)
            geo.hit(hole.along, COAMING / 2, (thick + .115) / 2, hole.width, COAMING, thick - .035)
          }
        }
      }
      for (const [breadth, wide] of segs) {
        if (wide - breadth > .05 && !(behind(side, breadth) && behind(side, wide))) {
          if (side === service) {
            const low = side === 'z0' || side === 'x1'
            const end = edge => goesOn(room, low === !!edge ? 1 : 0)
            const shut = [breadth === 0 && !end(0), wide === len && !end(1)]
            passage({ site, geo, room, thick, live: live || !cut, cond: condName, doors: ways }, breadth, wide, shut)
            shut.forEach((shutter, i) => {
              if (shutter) {
                geo.set(...over, { rust: .6 }).slab(i ? wide - .06 : breadth, 0, -HALF_WIDE, i ? wide : breadth + .06,
                  fullHeight, thick - .012, .004)
              }
            }) /* what one sees of its end from a corridor without one */
            geo.hit((breadth + wide) / 2, fullHeight / 2, (thick + INWARD) / 2, wide - breadth, fullHeight,
              thick - INWARD)
          }
          // tide line
          if (wet && tide) {
            geo.solid = false
            geo.set(DIRT, [.75, .8, .55], { grow: .9 }).slab(breadth + .02, tide - .03, thick, wide - .02, tide + .045,
              thick + .02, .004)
            geo.solid = true
          }
          if (side !== service)
            geo.hit((breadth + wide) / 2, fullHeight / 2, thick / 2, wide - breadth, fullHeight, thick)
          geo.set(STEEL, [.55, .55, .55], { occlusion: .45, rust: .7 }).quad([breadth, 0, thick - .13], [wide, 0,
            thick - .13], [wide, fullHeight, thick - .13], [
            breadth,
            fullHeight,
            thick - .13
          ])
          const width = breadth === 0 ? thick : breadth + .16 * (breadth > 0)
          const count = wide === len ? len - thick : wide - .16
          bays(width, count, side, len - thick)
        }
      }
      if (holes.length < 1 || corr) { /* conduits along the whole wall */ }
      for (const hole of holes) {
        if (hole.kind === 'window') windowWall(hole, len)
      }
      // prop slots, one per 3-4 m of unbroken wall
      for (const [first, amount] of segs) {
        const long = amount - first - (first === 0 ? thick : .2) - (amount === len ? thick : .2)
        const start = first === 0 ? first + thick : first + .2
        const count = Math.floor(long / 3.0)
        for (let i = 0; i < count; i++) {
          slots.push([side, start + (i + .5) * long / count, undefined, [first === 0 ? thick : first + .12,
            amount === len ? len - thick : amount - .12]])
        }
        if (corr && !count && long > 2) nooks.push([side, start + long / 2])
        if (!corr && !count && long > .7) {
          bits.push([side, start + long / 2, undefined, [first === 0 ? thick : first + .12,
            amount === len ? len - thick : amount - .12]])
        }
      }
    })
  }
  // one above the other in the same stretch of wall. below: the door on the floor there, if there is one
  function highDoors(col, below, len) {
    const wide = Math.max(...col.map(hole => hole.width), below?.width || 0)
    const left = col[0].along - wide / 2
    const width = col[0].along + wide / 2
    const fill = (y0, top) => {
      if (top - y0 < .05) return
      geo.set(...over, { rust: .55 }).slab(left - .16, y0, 0, width + .16, top, thick, .01)
      geo.hit((left + width) / 2, (y0 + top) / 2, thick / 2, wide, top - y0, thick)
    }
    if (!below) fill(0, col[0].bottom * DECK)
    col.forEach((hole, i) => {
      const y = hole.bottom * DECK
      const top = col[i + 1] ? col[i + 1].bottom * DECK : fullHeight
      fill(y + hole.height, top)
      geo.set(STEEL, [.9, .9, .9], { rust: .6 })
      for (const width of [hole.along - hole.width / 2, hole.along + hole.width / 2]) {
        geo.slab(width - .07, y, -.005, width + .07, y + hole.height, thick + .06, .012)
      }
      geo.slab(hole.along - hole.width / 2, y + hole.height - .06, -.005, hole.along + hole.width / 2,
        y + hole.height + .06, thick + .06, .012)
      geo.set(TREAD, [.8, .8, .8], { rust: .7 }).slab(hole.along - hole.width / 2, y - .02, 0,
        hole.along + hole.width / 2, y + .012, thick + .1, .005)
      geo.hit(hole.along, y - .1, thick / 2, hole.width, .2, thick)
    })
    if (room.type !== 'atrium' && !RING.has(room.type)) {
      for (const hole of col) {
        const doorsAt = sides[sideNow].filter(other => other.kind !== 'window').map(other => other.along)
        const roomFor = spot => {
          const x = hole.along + spot * 2.4
          return x > 1.2 && x < len - 1.2 && !doorsAt.some(u => Math.abs(u - x) < 1.5) &&
            !col.some(other => other !== hole && other.go === spot)
        }
        hole.go = roomFor(1) ? 1 : roomFor(-1) ? -1 : hole.along < len / 2 ? 1 : -1
        const draw = balcony(site, hole, thick, hole.go)
        const pos = geo.point([draw[0], draw[1], draw[2]])
        const edge = geo.point([draw[3], draw[4], draw[5]])
        fronts.push([Math.min(pos[0], edge[0]), draw[1] + .1, Math.min(pos[2], edge[2]), Math.max(pos[0], edge[0]),
          draw[4], Math.max(pos[2], edge[2])])
      }
    }
  }
  // rusted through at the foot of the wall: where the rats really come out, if nothing stands in front of it. Throws no
  // dice. One or two to a room, a few in a corridor
  function rathole(x) {
    if (ratholes >= (corr || fullWidth * fullDepth > 60 ? 3 : 1) ||
      chanceOf('which rat hole', room.seed, ratholes, x * 50 | 0) > .6)
    {
      return
    }
    ratholes++
    const at = geo.point([x, 0, thick + .1])
    free([x - .12, 0, thick, x + .12, .17, thick + .3], () => {
      holes.push(at)
      const count = chanceOf('rat hole', room.seed, x * 37 | 0) * 40
      const z = thick + (lining ? .034 : .017)
      const edge = (u, v) => {
        const from = Math.PI * u
        const wobble = 1 + Math.sin(u * 13 + count) * .09 + Math.sin(u * 29 + count * 3) * .06
        return [x - Math.cos(from) * (.068 + v * .022) * wobble, Math.sin(from) ** .8 * (.105 + v * .02) * wobble]
      }
      const solid = geo.solid
      geo.solid = false
      geo.set(lining ? DIRT : STEEL, lining ? [.5, .4, .3] : [.55, .3, .16], { rust: lining ? 0 : 1, grow: .1 }).sheet(
        15,
        2,
        (u, v) => {
          const [across, up] = edge(1 - u, 1 - v)
          return [across, up, z + (1 - v) * .002]
        }
      )
      const vertexStart = geo.vertexCount
      geo.set(CERAMIC, [1, 1, 1], { rust: 0, grow: 0,
        variant: chanceOf('rat hole wall', room.seed, x * 37 | 0) < .5 ? 10 : 11 }).sheet(15, 2, (u, v) => {
          const [across, up] = edge(1 - u, 0)
          return [x + (across - x) * (1 - v), up * (1 - v), z + .0015]
        })
      for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
        const v = 1 - geo.uv[firstVertex * 2 + 1]
        const [across, up] = edge(1 - geo.uv[firstVertex * 2], 0)
        geo.uv[firstVertex * 2] = (across - x) * v
        geo.uv[firstVertex * 2 + 1] = up * v
      }
      geo.solid = solid
    })
  }
  function torn(x0, x1, y0, height, width) { // a piece of wall is gone: guts of the ship
    {
      const pos = geo.point([(x0 + x1) / 2, (y0 + height) / 2, thick])
      const edge = geo.point([(x0 + x1) / 2, (y0 + height) / 2, thick + 1])
      if (width > .55) {
        tears.push({ pos, normal: [Math.round(edge[0] - pos[0]), Math.round(edge[2] - pos[2])], width, y0, y1: height })
      }
    }
    for (let index = 0; index < 5; index++) {
      const y = roomDice.between(y0 + .05, height - .05)
      if (index < 3) {
        cable(site, [x0 + .02, y, thick - .07], [x1 - .02, roomDice.between(y0, height), thick - .07],
          roomDice.between(-.05, .15), roomDice.between(.008, .022),
          roomDice.pick([[1, 1, 1], [1, 1, 1], [5, 1, .7], [4, 3.2, .7]]))
      } else {
        pipe(site, [[x0, y, thick - .08], [x1, y, thick - .08]], roomDice.between(.015, .035), [1, .8, .6])
      }
    }
    if (roomDice.chance(.6)) {
      free([x0, y0 + .1, thick, x1, height, thick + .25], dice =>
        dangling(site, [x0 + width * dice.between(.2, .8), y0 + (height - y0) * .8, thick - .02], (height - y0) * .9,
          dice.whole(2, 5)))
    }
    if (roomDice.chance(.4) && width > .7) {
      free([x0, 0, thick, x1, .4, thick + .85], dice =>
        geo.push().move(x0 + width / 2, .02, thick + .4).rotY(dice.between(0, 3)).rotX(-1.5 + dice.between(0, .1)).set(
          PANEL,
          wallTint,
          {
            rust: .9
          }
        ).slab(-width * .45, -.4, 0, width * .45, .4, .02, .008).pop())
    }
    torns++
    if (y0 > .1) {
      rathole(x0 + width / 2)
    } else {
      const x = x0 + width / 2
      const at = geo.point([x, 0, thick + .1])
      free([x - .12, 0, thick, x + .12, .17, thick + .3], () => holes.push(at))
    }
    if (width > .5 && height - y0 > .6) {
      innards(site, diceFor('innards', room.seed, torns), x0, x1, Math.max(y0, lining ? .5 : y0), Math.min(height, 2.4),
        thick, live, condName, free, Math.min(height, 4.2), y0)
    }
  }
  function hang(x0, x1, z, left, right, side) {
    // something somebody hung up
    const poster = POSTERS[room.type]
    if (poster && !big && x1 - x0 > .62 && condName !== 'foul' &&
      chanceOf('picture', room.seed, x0 * 8 | 0, side.charCodeAt(0) * 2 + +side[1]) <
        poster[0] * (condName === 'green' ? .5 : 1) &&
      !(room.main && Math.abs((left + right) / 2 - (x0 + x1) / 2) < 1.7) &&
      !nearFrame(geo.point([(x0 + x1) / 2, 0, thick]), .5))
    {
      // unless something came to stand there
      const pictureSeed = numberOf('which picture', room.seed, x0 * 8 | 0, side.charCodeAt(1))
      const width = ((pictureSeed >> 8) % 100) / 100
      free([(x0 + x1) / 2 - .3, 1.4, thick, (x0 + x1) / 2 + .3, 2.2, thick + .2], () => {
        const at = geo.point([(x0 + x1) / 2, 0, thick])
        if (along.some(item => Math.hypot(item[0] - at[0], item[2] - at[2]) < 1.05)) return
        hung.push(at)
        geo.solid = false
        geo.push().move((x0 + x1) / 2 + (width - .5) * .08, 1.78 + ((pictureSeed >> 4) % 10) * .008, z).rotZ(
          (width - .5) * .07
        )
        const variant = poster[1][pictureSeed % poster[1].length]
        const name = PICTURED[variant]
        const seed = numberOf('crooked', room.seed, pictureSeed & 255)
        if (name) {
          prints.push({ name, seed, level: condName === 'kept' ? 'kept' : condName === 'worn' ? 'worn' : 'foul',
            matrix: geo.matrix.slice() })
        } else {
          geo.set(PAPER, [1, .97, .88], { variant, rust: .5, grow: .5 }).slab(-.24, -.32, 0, .24, .32, .004, .001)
        }
        const [power, phase] = name ? [.205, .325] : [.22, .3]
        geo.set(STEEL, [1.6, 1.6, 1.6], { rust: .4 })
        for (const [u, v] of [[-power, phase], [power, phase], [-power, -phase]]) {
          geo.slab(u - .012, v - .012, .003, u + .012, v + .012, .007, .001)
        }
        geo.hit(0, 0, .03, .46, .66, .06)
        geo.pop()
        geo.solid = true
      }, posters)
      for (let i = 0; i < 4; i++) roomDice.random()
    }
  }
  const spill = x => {
    const pos = geo.point([x, 0, -1])
    const neighbour = roomAt(room.cx + Math.floor(pos[0] / CELL), room.cy, room.cz + Math.floor(pos[2] / CELL))
    return !!neighbour && neighbour !== room && (neighbour.type === 'corridor') !== corr &&
      !['lift', 'ladder', 'stairs', 'duct', 'tram', 'freezer'].includes(corr ? neighbour.type : room.type)
  }
  function bays(left, right, side, inner) {
    const long = right - left
    const tone = style[1] === TILE && TILED ? TILED.wall : wallTint
    if (long < .08) return
    const count = Math.max(1, Math.round(long / (fullHeight > 9 ? 2 : 1.15)))
    const width = long / count
    const layer = style[1] === TILE ? TILE : PANEL
    // panels meet in a joint
    const tiled = !lining && layer === TILE
    const joint = x => tiled && x > left + .1 && x < right - .1 ? Math.round(x / PITCH) * PITCH : x
    // the line of light along a moulded wall: a soft lamp for every few metres that are lit. It only shines where no
    // ceiling lamp does (collectLamps)
    let from = null
    const strip = to => {
      if (from === null) return
      const rows = Math.ceil((to - from) / 4.5)
      const line = lining.line || [.75, .7, .6]
      for (let j = 0; j < rows; j++) {
        const pos = geo.point([from + (to - from) * (j + .5) / rows, 1.17, thick + .65])
        if (lamps.some(lamp => lamp[8] && Math.hypot(lamp[0] - pos[0], lamp[2] - pos[2]) < 3.4)) continue
        lamps.push([...pos, ...line.map(v => Math.min(1, v) * .42), 1, 3.9, 1])
      }
      from = null
    }
    for (let i = 0; i < count; i++) {
      const x0 = joint(left + i * width) - (i === 0 && left === thick ? .02 : 0)
      const x1 = joint(left + (i + 1) * width) +
        (i === count - 1 && right === inner
          ? .02
          : 0) /* into the corner, or a black line shows where two walls do not quite meet */
      const missing = width > .5 && roomDice.chance(.13 * cond.broken)
      const height = big ? 4.2 : fullHeight
      const liningHigh = lining
        ? (big ? [0, 2.2, 4.2, 6.3, fullHeight] : [0, fullHeight])
        : fullHeight > 9
        ? [0, .3, 2.2, 5.2, 9, 13, fullHeight]
        : big
        ? [0, .3, 2.2, 4.2, 6.3, fullHeight]
        : tiled
        ? [0, PITCH * 2, PITCH * 7, PITCH * 15, fullHeight]
        : [0, .28, 1.12, 2.35, fullHeight]
      if (!lining || missing) strip(x0)
      if (lining && !missing) {
        if (bay(geo, liningDice, lining, x0, x1, thick, height, i)) {
          from ??= x0
          if (i === count - 1) strip(x1)
        } else {
          strip(x0)
        }
        hang(x0, x1, thick + (lining.kind === 'moulded'
          ? .018
          : lining.kind === 'boards' || lining.kind === 'panelled'
          ? .004
          : lining.kind === 'tiled' && !lining.line
          ? .016
          : 0), left, right, side)
      } else if (lining) torn(x0, x1, .02, height, width)
      for (let index = lining ? big ? 2 : 9 : 0; index < liningHigh.length - 1; index++) {
        const y0 = liningHigh[index]
        const y1 = liningHigh[index + 1]
        const z = thick - roomDice.between(0, .012)
        const top = index === liningHigh.length - 2
        if (index === 0) {
          geo.set(STEEL, [.8, .8, .8], { rust: .8, grow: .8 }).slab(x0 + .004, y0, thick - .1, x1 - .004, y1 - .006,
            thick + .015, .012)
          continue
        }
        // torn-off panel: guts of the ship
        if (missing && index === (i % 2) + 1 || roomDice.chance(.035 * cond.broken)) {
          torn(x0, x1, y0, y1, width)
          continue
        }
        const kind = roomDice.random()
        const lay = layer === TILE || !top || duo ? layer : STEEL
        const wallTint = duo ? duo[y1 < (big ? 2.4 : 1.3) ? 0 : 1] : tone
        // louvred: used air goes back through it, from the room to the corridor
        if (kind < .1 && width > .6 && lay === PANEL && spill((x0 + x1) / 2)) {
          geo.set(STEEL, [.7, .7, .7], { occlusion: .5 }).slab(x0 + .01, y0 + .01, thick - .1, x1 - .01, y1 - .01,
            thick - .06, .004)
          geo.set(PANEL, wallTint, { rust: .7 })
          for (let y = y0 + .05; y < y1 - .05; y += .06) {
            geo.push().move((x0 + x1) / 2, y, thick - .02).rotX(.6)
            geo.box(0, 0, 0, width - .06, .05, .008, .003)
            geo.pop()
          }
          for (const x of [x0 + .02, x1 - .02]) {
            geo.slab(x - .02, y0 + .01, thick - .1, x + .02, y1 - .01, thick + .01, .004)
          }
        } else {
          // the joint is a shallow groove in the plates themselves
          geo.set(lay, top && lay === STEEL ? [1, 1, 1] : wallTint, { rust: .5 + roomDice.between(-.15, .3) })
          if (tiled) {
            geo.skip = [numberOf('skip across', room.seed, i) % 8, numberOf('skip along', room.seed, index, i) % 8]
            geo.slab(x0, y0, thick - .1, x1, y1, thick - .006, 0)
            geo.skip = null
          } else {
            geo.press(x0, y0, x1, y1, z, JOINT[geo.low || 0], thick - .022, { back: thick - .1 })
          }
          // raised inner plate: soft edges, a square one is a black line one dot wide from across the room
          if (kind > .85 && width > .7 && index > 0) {
            if (tiled) {
              geo.dice?.random()
            } else {
              geo.press(x0 + .12, y0 + .1, x1 - .12, y1 - .1, z + .02, JOINT[geo.low || 0] * 1.4, z - .002, {
                steep: .75
              })
            }
          }
          if (index === 2 && !big) {
            hang(x0, x1, tiled ? thick - .002 : z + (kind > .85 ? .028 : .004), left, right, side)
          }
          if (kind > .6 && kind < .66 && !top && (corr || index > 1)) {
            geo.solid = false
            geo.set(PAPER, [1, .95, .8], { variant: 4 + roomDice.whole(0, 3), rust: .5 }).slab(x0 + .1, y1 - .42, z,
              x0 + .42, y1 - .12, z + .004, .001)
            geo.solid = true
          }
        }
      }
      if (!lining && i > 0 && roomDice.chance(corr || big ? .5 : .25)) {
        roomDice.random()
        ribs.push([geo.matrix.slice(), x0])
      }
    }
    // district stripe
    if (corr && !lining && long > .5 && roomDice.chance(condName === 'foul' ? .5 : .9)) {
      geo.set(PANEL, district.color.map(v => v * 1.9), { rust: .6 }).slab(left + .02, 1.24, thick, right - .02, 1.36,
        thick + .031, .003)
    }
    if (room.main && long > 3.2 && condName !== 'foul' && roomDice.chance(.45)) {
      const str = `DECK ${room.cy}  ${sectionName(sx, room.cy, sz)}`
      plates.push([geo.point([(left + right) / 2, 0, thick]), str.length * .052 + .85])
      signs.push(geo.aabb((left + right) / 2, 1.83, thick + .05, str.length * .104 + .28, .32, .1))
      geo.set(STEEL, [.8, .8, .8], { rust: .5 }).slab((left + right) / 2 - str.length * .052 - .12, 1.68, thick,
        (left + right) / 2 + str.length * .052 + .12, 1.98, thick + .05, .008)
      text(geo, str, (left + right) / 2, 1.83, thick + .052, .2, [.03, .035, .03], { width: str.length * .104 + .16 })
    }
    // conduits
    // nothing runs across the deck signs, or over the padding of the flying hall
    if (room.type === 'ladder' || room.type === 'drift') return
    // water and coolant only where the plan brings them
    const COATS = [[.7, .7, .72]] /* cables, everywhere */
    if (!planned(room) || flow.has('water')) COATS.push([1.5, .85, .55])
    if (!planned(room) || flow.has('coolant')) COATS.push([.55, .85, .8])
    // it stops at whatever tall thing stands there, as if it went in
    const many = corr ? roomDice.whole(1, 4) : lining ? 0 : roomDice.whole(0, 2)
    for (let i = 0; i < many && long > .7; i++) {
      const y = (big ? 3 : 2.4) + i * .13
      const width = roomDice.pick([.02, .03, .045])
      const col = roomDice.pick(COATS)
      const matrix = geo.matrix.slice()
      const kept = draw => site.keep?.some(to => [0, 1, 2].every(j => to[j] < draw[j + 3] && to[j + 3] > draw[j]))
      late.push(() => {
        geo.push()
        geo.matrix = matrix
        let x = left - .02
        let start = x
        const run = end => {
          const indexCount = geo.indexCount
          const inA = start < left && left > thick + .01
          const inB = end > right && right < frames[side][3] - thick - .01
          const place = [[start, y, thick + .1], [end, y, thick + .1]]
          if (end - start < .5) return /* beside a door it turns into the wall, with a collar round it */
          if (inA) place.splice(0, 1, [left + .05 + width, y, thick - .02], [left + .05 + width, y, thick + .1])
          if (inB) place.splice(-1, 1, [right - .05 - width, y, thick + .1], [right - .05 - width, y, thick - .02])
          pipe(site, place, width, col)
          if (inA) rose(geo, left + .05 + width, y, thick + .004, width * 1.7)
          if (inB) rose(geo, right - .05 - width, y, thick + .004, width * 1.7)
          pipes.push([indexCount, geo.indexCount])
        }
        for (; x < right; x += .1) {
          if (meets(geo.aabb(x + .05, y, thick + .1, .1, .06, .06), .01) ||
            kept(geo.aabb(x + .05, y, thick + .1, .1, .06, .06)))
          {
            if (start !== null) run(x + .03)
            start = null
          } else if (start === null) start = x - .03
        }
        if (start !== null) run(right + .02)
        geo.pop()
      })
    }
    if (roomDice.chance(.35)) {
      const x = roomDice.between(left, right)
      if (condName !== 'kept') rathole(x)
    }
  }
  function nameplate(hole, x, z) { // what is behind this door
    if (condName !== 'kept' && roomDice.chance({ worn: .08, green: .25, foul: .3 }[condName])) return
    const osx = secX(hole.other[0])
    const osz = secZ(hole.other[2])
    let str = hole.kind === 'gate' && corr
      ? sectionName(osx, room.cy, osz)
      : hole.to.type === 'corridor'
      ? (corr ? '' : 'EXIT')
      : nameOf(hole.to)
    let col = hole.kind === 'gate'
      ? DISTRICTS[districtOf(osx, room.cy, osz)].color
      : hole.to.type === 'corridor'
      ? [.05, .22, .1]
      : corr
      ? lookOf(hole.to).color
      : district.color
    if (!str) return
    if (hole.to.type !== 'corridor' && hole.kind !== 'gate' && str.length < 9) {
      str += ' ' + String(hole.to.index).padStart(2, '0')
    }
    geo.set(STEEL, [.8, .8, .8], { rust: .5 }).slab(x - hole.width / 2 - .1, hole.height + .19, z - .01,
      x + hole.width / 2 + .1, hole.height + .43, z + .03, .006)
    text(geo, str, x, hole.height + .31, z + .032, .2, col, { lamp: 1, width: hole.width + .14,
      ink: live || !cut && condName === 'kept' ? 2 : 0 })
  }
  function windowWall(hole, len) {
    const side0 = Object.values(sides).flat()
    // between a corridor and a room: thick glass in a rounded frame, and on the room's side perhaps a blind
    if (hole.pane) {
      const left = hole.along - hole.width / 2
      const right = hole.along + hole.width / 2
      const y0 = hole.y0
      const tall = hole.height
      const dice = diceFor('high opening', room.seed, hole.along * 4 | 0, side0.indexOf(hole) + 2)
      const painted = { rust: .45, grow: .35, variant: 4 }
      geo.hit(hole.along, y0 / 2, thick / 2, hole.width, y0, thick)
      geo.hit(hole.along, (tall + fullHeight) / 2, thick / 2, hole.width, fullHeight - tall, thick)
      geo.hit(hole.along, (y0 + tall) / 2, thick / 2, .04, tall - y0, thick)
      const glass = { key: hole.key, at: [], blind: null }
      for (const side of [-1, 1]) {
        glass.at.push(geo.colliders.length)
        geo.hit(hole.along + side * (hole.width / 4 + .01), (y0 + tall) / 2, thick / 2, hole.width / 2 - .02, tall - y0,
          thick)
      }
      panes.push(glass)
      const own = style[1] === TILE && TILED ? [TILE, TILED.wall] : null
      if (duo) {
        geo.set(PANEL, duo[0], { rust: .6 })
      } else {
        geo.set(...(own || over), { rust: .6 })
      }
      geo.slab(left, 0, 0, right, y0 - .04, thick, .012)
      geo.set(...(own || over), { rust: .6 }).slab(left, tall + .04, 0, right, fullHeight, thick, .012)
      geo.set(CERAMIC, [.93, .92, .88], painted).slab(left - .05, y0 - .09, .02, right + .05, y0, thick + .05, .02)
        .slab(left - .05, tall, .02, right + .05, tall + .09, thick + .05, .02).slab(left - .05, y0, .02, left + .04,
          tall, thick + .045, .02).slab(right - .04, y0, .02, right + .05, tall, thick + .045, .02)
      const was = geo.solid
      geo.solid = false
      for (const [x, width] of [[left + .04, 1], [right - .04, -1]]) {
        for (const [y, height] of [[y0, 1], [tall, -1]]) {
          geo.push().move(x + width * .035, y + height * .035, thick / 2 + .03).rotZ(width * height * -Math.PI / 4).box(
            0,
            0,
            0,
            .15,
            .05,
            thick - .02,
            .01
          )
          geo.pop()
        }
      }
      geo.set(RUBBER, [.2, .2, .2], { rust: 0 })
      for (const y of [y0 + .008, tall - .008]) {
        geo.slab(left + .04, y - .008, .02, right - .04, y + .008, .05, 0)
      }
      for (const x of [left + .048, right - .048]) geo.slab(x - .008, y0, .02, x + .008, tall, .05, 0)
      geo.set(CERAMIC, [.93, .92, .88], painted).slab(hole.along - .018, y0, .015, hole.along + .018, tall, .07, .006)
      if (!corr) {
        const roll = dice.random()
        const lower = roll < .5 ? 0 : roll < .8 ? dice.between(.12, .45) : dice.between(.6, 1)
        const slats = Math.round((tall - y0) / .05)
        const count = Math.max(2, Math.round(slats * lower))
        const tilt = dice.between(.2, 1.1)
        const skew = dice.chance(.25) ? dice.between(-.05, .05) : 0
        const firstIndex = geo.indexCount
        geo.set(STEEL, [1.25, 1.22, 1.1], { rust: .3 }).slab(left + .05, tall - .035, thick + .05, right - .05,
          tall + .005, thick + .09, .005)
        for (let i = 0; i < count; i++) {
          const y = tall - .05 - i * (lower < .1 ? .009 : .05)
          geo.push().move(hole.along, y, thick + .07).rotZ(skew * i / slats * 2).rotX(lower < .1 ? 0 : tilt)
          geo.quad([-hole.width / 2 + .06, 0, -.022], [-hole.width / 2 + .06, 0, .022], [hole.width / 2 - .06, 0, .022],
            [hole.width / 2 - .06, 0, -.022], [0, 1, 0]).quad([-hole.width / 2 + .06, -.001, .022], [
              -hole.width / 2 + .06,
              -.001,
              -.022
            ], [hole.width / 2 - .06, -.001, -.022], [hole.width / 2 - .06, -.001, .022], [0, -1, 0])
          geo.pop()
        }
        if (lower > .3) glass.blind = [firstIndex, geo.indexCount]
        geo.solid = was
        if (lower < .5) surfs.push(geo.point([hole.along - .5, y0 + .005, thick * .6]))
        return
      }
      geo.solid = was
      return
    }
    if (hole.port) {
      return viewport({ geo, thick, height: fullHeight, tint: wallTint, accent, surf: pos =>
        surfs.push(geo.point(pos)) }, hole)
    }
    const left = hole.along - hole.width / 2
    const width = hole.along + hole.width / 2
    const y0 = hole.y0
    const top = y0 + hole.height - (y0 ? .6 : 0)
    if (y0) {
      geo.set(PANEL, wallTint, { rust: .6 }).slab(left, 0, 0, width, y0, thick + .25, .03)
      geo.hit(hole.along, fullHeight / 2, thick / 2, hole.width, fullHeight, thick + .2)
    }
    geo.set(PANEL, accent, { rust: .75 }).slab(left, top, 0, width, fullHeight, thick + .1, .02)
    const count = Math.round(hole.width / (room.space ? 1.7 : 3.6))
    for (let i = 0; i <= count; i++) {
      const x = left + i * hole.width / count
      geo.set(STEEL, [.9, .88, .85], { rust: .8, grow: .16 }).slab(x - .07, y0, -.05, x + .07, top, thick + .16, .03)
    }
  }

  // floor and ceiling
  const laid = corr && !wet && condName !== 'foul' ? underfoot(lining) : null
  // Overgrown, but not a lawn: moss comes in from the walls and lies in patches, some rooms far gone and some hardly
  // touched. The floor is cut into squares of a metre to carry that
  const patchy = (condName === 'green' || condName === 'foul') && !['garden', 'arbor'].includes(room.type)
  const floor0 = geo.vertexCount
  const mossDice = diceFor('moss', room.seed)
  const lush = mossDice.random()
  const phase = [mossDice.random() * 9, mossDice.random() * 9, mossDice.random() * 9]
  // shows: as gr in uber(). needs: the other way round
  let thing0 = 0
  const reach = Math.min(4, Math.min(fullWidth, fullDepth) * .32)
  const shows = (item, amount) => 2 * item * (amount + Math.max(item - .52, 0) * 1.5)
  const needs = (area, doubleArea) => {
    const thin = area / Math.max(2 * doubleArea, 1e-6)
    return Math.min(1,
      thin <= .52 ? thin : (1.56 - 2 * doubleArea + Math.sqrt((2 * doubleArea - 1.56) ** 2 + 12 * area)) / 6)
  }
  // the lift cab must be the same on every deck
  const rusty = condName !== 'kept' && !['lift', 'tram', 'duct'].includes(room.type)
  // all: walls, floor and ceiling. Things have less moss than what is around them, never more, but always a share of it
  // (owner: a clean desk in an overgrown room looks wrong), and keep more of their own rust. Between pieces of steel in
  // one wall the differences are halved
  const even = (from, thing0, all) => {
    const seen = new Map()
    const mean = Math.min(255, .6 * 255 * geo.rustScale)
    let edge = null
    let last = -1
    for (let source = from; source < thing0; source++) {
      const at = source * 4
      const own = patchy ? geo.mat[at + 2] : 0
      const roughness = rusty && (geo.mat[at] < 5 || geo.mat[at] === CERAMIC && geo.mat[at + 3] === 4)
        ? geo.mat[at + 1]
        : 0
      if (!own && !roughness) continue
      const x = geo.pos[source * 3]
      const y = geo.pos[source * 3 + 1]
      const z = geo.pos[source * 3 + 2]
      const up = Math.max(0, geo.nor[at + 1] / 127)
      const key = (Math.round(x * 8) + 512) * 4194304 + (Math.round(y * 8) + 512) * 2048 + Math.round(z * 8) + 512
      if (key !== last) {
        last = key
        edge = seen.get(key)
      }
      if (!edge) {
        const width = Math.round(x * 8) / 8
        const height = Math.round(y * 8) / 8
        const depth = Math.round(z * 8) / 8
        const growth = growthAt(width + org[0], height + org[1], depth + org[2])
        const v = soft(width, height, depth, growth)
        const rust = rusty ? rustAt(width + org[0], height + org[1], depth + org[2]) : 1
        seen.set(key,
          edge = [v, growth, rusty ? rot(width, height, depth, v) * (.3 + .7 * rust) / Math.max(.25, rust) : 1])
      }
      if (own) {
        const low = Math.max(0, 1 - y / 1.2) ** 2 * (1 + 2 * y / 1.2) * .22
        const need = 255 * Math.min(1, needs(edge[0] / (.55 + .6 * up + low), edge[1]))
        if (geo.mat[at] === MATERIAL.TIMBER) {
          const rot = 255 * Math.min(1, .2 + .6 * edge[0])
          geo.mat[at + 1] = all && own > 50 ? rot : Math.min(own + .3 * rot, rot)
        } /* sound where it is dry */
        if (geo.mat[at] === CERAMIC && geo.mat[at + 3] === 2) geo.mat[at + 3] = 4 /* enamel and china too */
        geo.mat[at + 2] = all && own > 50 ? need : Math.min(own + .3 * need, need)
      }
      if (roughness) {
        geo.mat[at + 1] = Math.min(255,
          (all && up < .8 && roughness > 40 ? (roughness + mean) / 2 : roughness) * edge[2])
      }
    }
  }
  // the open deck of a big hall is bare steel: it rusts, there is little for moss to hold on to
  const plate = big && [STEEL, TREAD, GRATE].includes(style[0]) ? .35 : 1
  // glazed tiles and smooth shells give it less to hold on to, and the floor along them follows
  const hold = .3 +
    1.4 * (lining ? { papered: .5, tiled: .5, moulded: .3 }[lining.kind] ?? .35 : style[1] === TILE ? GLAZE : .5)
  // Which way this room is damp, and its map: moss.js. The map is made last of all, when the leaks and burst pipes are
  // known
  let soft = null
  let rot = null
  const dampen = () => {
    const doors = []
    if (!wet) {
      for (const key in sides) {
        for (const hole of sides[key]) {
          if (hole.to && !['window', 'vent', 'fan', 'duct'].includes(hole.kind)) {
            const condition = conditionOf(hole.to)
            const [x, z] = key === 'z0'
              ? [hole.along, 0]
              : key === 'z1'
              ? [fullWidth - hole.along, fullDepth]
              : key === 'x0'
              ? [0, fullDepth - hole.along]
              : [fullWidth, hole.along]
            doors.push([x, z, condition === 'green' || condition === 'foul'
              ? .22 + .5 * growthAt(org[0] + x, org[1], org[2] + z)
              : condition === 'worn'
              ? .22
              : .12])
          }
        }
      }
    }
    const springs = []
    for (const drip of site.drips) {
      springs.push({ pos: [drip.pos[0], 0, drip.pos[2]], radius: 2.6 }, { pos: [drip.pos[0], fullHeight, drip.pos[2]],
        radius: 2.2 })
    }
    for (const air of site.airs) {
      if (air.kind === 'steam') {
        springs.push({ pos: air.pos.map((v, i) => v + air.normal[i] * .35), radius: 3.4, hot: 1 })
      }
    }
    soft = mossMap({ room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, origin: org, hold,
      foul: condName === 'foul', low: room.cy < 2, doors, springs, plate, tide: wet ? tide : -1,
      fresh: chanceOf('fresh water', sx, room.cy, sz) < .35 })
    rot = rusty &&
      rustMap({ width: fullWidth, depth: fullDepth, height: fullHeight, drips: site.drips.map(drip => drip.pos),
        jets: site.airs.filter(air => air.kind === 'steam').map(air => air.pos), tide: wet ? tide : -1 })
  }
  const pieces = (corners, uv, up = 1, step = 1) => {
    const len = (from, to) =>
      patchy || rusty ? Math.max(1, Math.ceil(Math.hypot(from[0] - to[0], from[2] - to[2]) / (patchy ? step : 2))) : 1
    const count = len(corners[0], corners[1])
    const rows = len(corners[0], corners[3])
    const onQuad = (uvs, u, v) =>
      uvs[0].map((_, i) => (uvs[0][i] * (1 - u) + uvs[1][i] * u) * (1 - v) + (uvs[3][i] * (1 - u) + uvs[2][i] * u) * v)
    const uvs = [0, 2, 4, 6].map(i => [uv[i], uv[i + 1]])
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < count; i++) {
        const site = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([from, to]) => [from / count, to / rows])
        geo.quad(...site.map(item => onQuad(corners, ...item)), [0, up, 0], site.flatMap(item => onQuad(uvs, ...item)))
      }
    }
  }
  const uvo = [org[0] % 64, org[2] % 64]
  const floors = []
  const flat = (y, up, x0, z0, width, depth, lay, tint, other) => {
    geo.set(lay, tint, other)
    if (up && !y) floors.push({ box: [x0, z0, width, depth], kind: geo.kind.slice(), tint })
    const uv = up
      ? [x0 + uvo[0], depth + uvo[1], width + uvo[0], depth + uvo[1], width + uvo[0], z0 + uvo[1], x0 + uvo[0],
        z0 + uvo[1]]
      : [x0, z0, width, z0, width, depth, x0, depth]
    up
      ? pieces([[x0, y, depth], [width, y, depth], [width, y, z0], [x0, y, z0]], uv)
      : pieces([[x0, y, z0], [width, y, z0], [width, y, depth], [x0, y, depth]], uv, -1, big ? 3 : 1.5)
  }
  const { tree, grow } = overgrowth({ geo, dice: roomDice, site, room, width: fullWidth, depth: fullDepth,
    height: fullHeight, thick, big, cond, condName, density, growth, sides, crossing, inWall, taken, plant, vine, bulb,
    thinned })
  const isLadder = room.type === 'ladder'
  const hole = [fullWidth / 2 - .55, fullDepth / 2 - .55, fullWidth / 2 + .55, fullDepth / 2 + .55]
  if (isTram) {
    const growBase = geo.growBase
    geo.growBase = .05
    geo.push()
    if (room.open === 'z1') geo.move(fullWidth, 0, fullDepth).rotY(Math.PI)
    car(site, geo, roomDice)
    geo.pop()
    geo.growBase = growBase
  } else if (room.type === 'stairs') {
    const side = ['z0', 'z1'].find(side => sides[side].length) || 'z0'
    const steps = stairs({ site, geo, room, width: fullWidth, depth: fullDepth, thick, height: fullHeight, flat, side,
      floorLay: [style[0], [.9, .9, .9], { rust: .7 }] })
    for (const side of ['z0', 'z1', 'x0', 'x1']) wall(side)
    built = geo.colliders.length
    shell = geo.indexCount
    thing0 = geo.vertexCount
    geo.growBase = .16
    steps()
    deckSigns(side)
    runLate()
  } else if (duct) {
    sheets = tunnel({ site, geo, room, width: fullWidth, depth: fullDepth, sides, inWall, wall, cond: condName, live })
  } else {
    if (isLadder && room.down) {
      for (const [x0, z0, x1, z1] of [[0, 0, fullWidth, hole[1]], [0, hole[3], fullWidth, fullDepth], [0, hole[1],
        hole[0], hole[3]], [hole[2], hole[1], fullWidth, hole[3]]])
      {
        flat(0, 1, x0, z0, x1, z1, style[0], [.9, .9, .9], { rust: .7 })
        geo.hit((x0 + x1) / 2, -.12, (z0 + z1) / 2, x1 - x0, .24, z1 - z0)
      }
      for (const [x, z, sx, sz] of [[fullWidth / 2, hole[1], 1.2, .1], [fullWidth / 2, hole[3], 1.2, .1], [hole[0],
        fullDepth / 2, .1, 1.2], [
        hole[2],
        fullDepth / 2,
        .1,
        1.2
      ]]) {
        geo.set(PANEL, [1.2, .85, .2], { rust: .9 }).box(x, -.09, z, sx, .24, sz, .01)
      }
    } else {
      const tint = room.type === 'cinema'
        ? tileDice.pick([[.75, .17, .14], [.62, .2, .28], [.28, .38, .6], [.68, .42, .16]])
        : room.type === 'hearth'
        ? [.42, .25, .15]
        : TILED
        ? TILED.floor
        : style[0] === PANEL
        ? [.45, .43, .4]
        : [.85, .85, .85]
      if (laid) { // people do not live three hundred years on bare grating
        const alongX = room.along === 'x'
        const halfWide = room.main ? .75 : .62
        const middle = (alongX ? fullDepth : fullWidth) / 2
        const long = alongX ? fullWidth : fullDepth
        const strip = (from, to, y, lay, tint, other) => {
          geo.set(lay, tint, { rust: .2, grow: .5, ...other })
          const place = alongX
            ? [[0, to], [long, to], [long, from], [0, from]]
            : [[from, long], [to, long], [to, 0], [from, 0]]
          pieces(place.map(([x, z]) => [x, y, z]), place.flatMap(([x, z]) =>
            alongX ? [z + uvo[1], x + uvo[0]] : [x + uvo[0], z + uvo[1]]
          ))
        }
        if (lining.kind === 'boards') {
          boards(geo, diceFor('boards', room.seed), fullWidth, fullDepth, laid[1], alongX, pieces)
        } else {
          strip(0, 2 * middle, 0, ...laid)
        }
        const col = district.color.map(v => .06 + v * .9)
        if (lining.kind === 'papered' || lining.kind === 'boards') {
          strip(middle - halfWide, middle + halfWide, .006, MATERIAL.CARPET, col)
          for (const side of [-1, 1]) {
            strip(middle + side * (halfWide - .09) - .025, middle + side * (halfWide - .09) + .025, .009,
              MATERIAL.CARPET, [.75, .62, .38])
          }
        } else {
          for (const side of [-1, 1]) {
            strip(middle + side * halfWide - .04, middle + side * halfWide + .04, .004,
              lining.kind === 'moulded' || lining.kind === 'tiled' || lining.kind === 'poured'
                ? PANEL
                : MATERIAL.CARPET, col.map(v => v * 1.6), { rust: .5 })
          }
        }
      } else if (corr) {
        const alongX = room.along === 'x'
        if (alongX) {
          flat(0, 1, 0, 0, fullWidth, fullDepth / 2 - .45, TREAD, tint)
          flat(0, 1, 0, fullDepth / 2 - .45, fullWidth, fullDepth / 2 + .45, GRATE, tint)
          flat(0, 1, 0, fullDepth / 2 + .45, fullWidth, fullDepth, TREAD, tint)
        } else {
          flat(0, 1, 0, 0, fullWidth / 2 - .45, fullDepth, TREAD, tint)
          flat(0, 1, fullWidth / 2 - .45, 0, fullWidth / 2 + .45, fullDepth, GRATE, tint)
          flat(0, 1, fullWidth / 2 + .45, 0, fullWidth, fullDepth, TREAD, tint)
        }
      } else if (lining?.floor && !wet && (style[0] === PANEL || style[0] === TREAD) && !big) {
        lining.floor[0] === MATERIAL.TIMBER
          ? boards(geo, liningDice, fullWidth, fullDepth, lining.floor[1], fullWidth >= fullDepth, pieces)
          : flat(0, 1, 0, 0, fullWidth, fullDepth, ...lining.floor, { grow: lining.flip ? .1 : .5,
            variant: lining.variant })
      } else {
        flat(0, 1, 0, 0, fullWidth, fullDepth, style[0], tint, { variant: TILED ? TILED.variant : 0,
          grow: room.type === 'garden' || room.type === 'arbor' ? 1 : .5 })
      }
      if (room.trails) {
        floorLines({ geo, dice: diceFor('floor lines', room.seed), room, put: pieces,
          gone: { kept: .03, worn: .14, green: .24, foul: .4 }[condName] })
      }
      geo.hit(fullWidth / 2, -.15, fullDepth / 2, fullWidth, .3, fullDepth)
    }
    // how much there really is: dampen(), at the end
    if (patchy) {
      for (let vertex = floor0; vertex < geo.vertexCount; vertex++) {
        if (geo.nor[vertex * 4 + 1] > 100) geo.mat[vertex * 4 + 2] = 255
      }
    }
    const channel = isLadder && room.up
      ? [[0, 0, fullWidth, hole[1]], [0, hole[3], fullWidth, fullDepth], [0, hole[1], hole[0], hole[3]], [hole[2],
        hole[1], fullWidth, hole[3]]]
      : grates.reduce((sum, grate) => {
        const halfHole = LOFT.hole
        const [x0, z0, x1, z1] = [grate.x - halfHole, grate.z - halfHole, grate.x + halfHole, grate.z + halfHole]
        return sum.flatMap(item =>
          x0 >= item[2] || x1 <= item[0] || z0 >= item[3] || z1 <= item[1]
            ? [item]
            : [[item[0], item[1], item[2], z0], [item[0], z1, item[2], item[3]], [item[0], z0, x0, z1], [x1, z0,
              item[2], z1]].filter(item => item[2] - item[0] > .01 && item[3] - item[1] > .01)
        )
      }, [[0, 0, fullWidth, fullDepth]])
    for (const item of channel) {
      flat(fullHeight - (isLadder && room.up ? .25 : 0), 0, ...item, corr || big ? STEEL : PANEL,
        corr || big ? [.8, .8, .8] : [.55, .55, .52], { occlusion: .85, rust: .75 })
    }
    const fitted = lining && !corr && !big && !isLadder && !isLift
    if (fitted) ceiling(geo, diceFor('ceiling', room.seed), lining, fullWidth, fullDepth, fullHeight, thick)
    // beams, ducts, broken ceiling panels
    if (!isLadder) {
      if (!fitted) {
        for (let x = 2; x < fullWidth; x += big ? 2 : 2) {
          if (room.along !== 'z') {
            geo.set(STEEL, [.8, .78, .75], { rust: .85 }).slab(x - .06, fullHeight - (big ? .35 : .14), thick, x + .06,
              fullHeight, fullDepth - thick, .015)
          }
        }
      }
      if (!fitted && room.along === 'z') {
        for (let z = 2; z < fullDepth; z += 2) {
          geo.set(STEEL, [.8, .78, .75], { rust: .85 }).slab(thick, fullHeight - .14, z - .06, fullWidth - thick,
            fullHeight, z + .06, .015)
        }
      }
      const alongX = room.along ? room.along === 'x' : fullWidth >= fullDepth
      const long = alongX ? fullWidth : fullDepth
      const count = alongX ? fullDepth : fullWidth
      const innerPlace = (side, y, tint) => alongX ? [side, y, tint] : [tint, y, side]
      // the rows the lamps will hang in (furnish): no pipe runs through them
      const lit = []
      const wide = lining && !corr && !big ? .34 : .18
      if (big || corr) {
        const pieces = big ? 6 : 5
        for (let index = Math.min(count / 2, pieces / 2); index < count; index += pieces)
          lit.push(Math.min(index, count - 1))
      } else {
        const rows = lampGrid(long, count, fullHeight, lampShare(room))[1]
        for (let j = 0; j < rows; j++) lit.push(count * (j + .5) / rows)
      }
      if (planned(room)) {
        plumb({ site, geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, corr, cond: condName,
          sides, foot: thick + .1 + (service?.[1] === '0' ? HALF_WIDE : 0) })
        if (corr) runs.push(...lanes(room))
      } else {
        for (let i = (item => !flow.has('water') && !flow.has('coolant') ? 0 : item)(
          fitted ? roomDice.whole(0, 1) : roomDice.whole(corr ? 3 : 1, corr ? 6 : 4)
        ); i--;) {
          let height = roomDice.pick([.03, .05, .08, .13])
          let place = thick + .15 + roomDice.random() * (count - 2 * thick - .3)
          const lower = thick + .15
          const span = count - 2 * thick - .3
          const held = type =>
            lit.some(from => Math.abs(from - type) < wide + height) ||
            runs.some(([from, to]) => Math.abs(from - type) < to + height + .03)
          // a low corridor: the thick ones keep to the sides, clear of the hanging boards
          if (corr && !room.main && height > .1) {
            const near = lower + .02
            const far = count - lower - .02
            const points = place < count / 2 ? [near, far] : [far, near]
            place = points.find(place => !held(place)) ?? place
            if (held(place)) height = .05
          }
          // never one inside another
          for (let index = 0; index < 24 && held(place); index++) place = lower + (place - lower + .13) % span
          runs.push([place, height])
          pipe(site, [innerPlace(0, fullHeight - .16 - height, place),
            innerPlace(long, fullHeight - .16 - height, place)], height,
            roomDice.pick([[.7, .7, .72], [.7, .7, .72], [1.4, .8, .5], [.9, .5, .35], [.55, .85, .8]]),
            roomDice.chance(.3) ? PANEL : STEEL)
        }
      }
      if (room.type !== 'planetarium') {
        for (let i = Math.ceil(fullWidth * fullDepth / 9); i--;) {
          const x = roomDice.between(thick + .3, fullWidth - thick - .3)
          const z = roomDice.between(thick + .3, fullDepth - thick - .3)
          if (!roomDice.chance(cond.broken)) continue
          if (roomDice.chance(.5))
            dangling(site, [x, fullHeight, z], roomDice.between(.3, big ? 3 : 1.1), roomDice.whole(2, 6))
          if (roomDice.chance(.55)) {
            cable(site, [x, fullHeight - .02, z], [
              Math.min(fullWidth - thick, Math.max(thick, x + roomDice.between(-2, 2))),
              fullHeight - .02,
              Math.min(fullDepth - thick, Math.max(thick, z + roomDice.between(-2, 2)))
            ], roomDice.between(.1, big ? 1.6 : .55), roomDice.between(.008, .025),
              roomDice.pick([[1, 1, 1], [1, 1, 1], [5, 1, .7], [1, 2, 4]]), 11)
          }
        }
      }
    }
    // the damp stands low: up a tall wall the green gives out
    if (!lining && style[1] === TILE) geo.growBase = GLAZE
    for (const side of ['z0', 'z1', 'x0', 'x1']) wall(side)
    if (RING.has(room.type) && Object.values(highs).some(list => list.length)) {
      const was = site.dice
      fronts.push(
        ...around(site, { width: fullWidth, depth: fullDepth, thick, seed: room.seed, decks: room.height, inWall,
          doors: Object.fromEntries(Object.keys(sides).map(side => [side, [...sides[side], ...highs[side]]])) })
      )
      site.dice = was
    }
    built = geo.colliders.length
    shell = geo.indexCount
    if (big && patchy) {
      for (let vertex = floor0; vertex < geo.vertexCount; vertex++) {
        const y = geo.pos[vertex * 3 + 1]
        if (y > 1.8 && Math.abs(geo.nor[vertex * 4 + 1]) < 40) {
          geo.mat[vertex * 4 + 2] *= Math.max(.3, 1 - (y - 1.8) * .16)
        }
      }
    }
    thing0 = geo.vertexCount
    // from here on it is things, not walls: metal and paint give moss little to hold on to
    geo.growBase = .16
    if (isLadder) {
      if (room.air) {
        for (const side in sides) {
          for (const hole of sides[side]) {
            if (hole.kind === 'duct') {
              inWall(side, () => {
                const solid = geo.solid
                geo.solid = false
                collar(geo, hole.along, .012, hole.width / 2, hole.height, TUBE[+!!room.big].radius - .005,
                  TUBE[+!!room.big].y)
                geo.solid = solid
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
      roomDice.shuffle(slots)
      const free = side => (u, wide, y) =>
        !sides[side].some(hole =>
          Math.abs(hole.along - u) < hole.width / 2 + wide && y < hole.height + (hole.port ? hole.y0 : 0) + .25
        )
      BUILD[room.type]({ site, geo, dice: roomDice, width: fullWidth, depth: fullDepth, height: fullHeight, thick, room,
        each: draw =>
          slots.forEach((slot, i) =>
            stand(slot, u =>
              inWall(slot[0], () => {
                geo.push().move(u, 0, thick)
                draw(u, i, slot[0])
                geo.pop()
              }), i < 1)
          ), hull: room.open, innerSide: room.open === 'z0' ? 'z1' : 'z0',
        inner: free(room.open === 'z0' ? 'z1' : 'z0'), turn: draw => {
          geo.push()
          if (room.open === 'z0')
            geo.move(fullWidth, 0, fullDepth).rotY(Math.PI)
          draw()
          geo.pop()
        }, walls: draw => {
          for (const wall of ['z0', 'z1', 'x0', 'x1'])
            inWall(wall, len => draw(len, free(wall)))
        } })
      if (room.type !== 'upside' &&
        (room.type !== 'quiet' && condName !== 'kept' || room.odd && room.type !== 'quiet'))
      {
        debris()
        grow(room.type === 'arbor' ? .07 : room.odd ? .4 : 1)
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
      for (const side in sides) {
        for (const hole of sides[side]) {
          if (hole.kind === 'fan') {
            inWall(side, len => {
              fanFrame(site, hole.along, thick, hole.width / 2, hole.height)
              const half = hole.width / 2 + .4
              const width = (hole.width + .3) / 9
              fanSwitch(site, hole.along + (hole.along + half + .25 < len ? half : -half), thick, hole.dead)
              const was = geo.solid
              geo.solid = false
              for (let i = 0; i < 9; i++) {
                geo.set(PANEL, i & 1 ? [.1, .1, .1] : [1.3, .9, .18], { rust: .4 }).slab(
                  hole.along - width * 4.5 + i * width,
                  .002,
                  thick + .5,
                  hole.along - width * 3.5 + i * width,
                  .008,
                  thick + .66,
                  0
                )
              }
              // somebody has been eating
              if (room.web) {
                const ownDice = geo.dice
                const dice = geo.dice = diceFor('old silk', room.seed)
                for (let i = Math.ceil(room.web * 3); i--;) {
                  geo.push().move(hole.along + dice.between(-1, 1) * (hole.width / 2 + .3), .01,
                    thick + dice.between(.35, 1)).rotY(dice.between(0, 6.3))
                  litter(geo, dice)
                  geo.pop()
                }
                geo.dice = ownDice
              }
              geo.solid = was
            })
          }
        }
      }
    }
    if (corr) {
      hangSigns(geo, room, doors, fullWidth, fullDepth, fullHeight, condName, live || !cut && condName === 'kept',
        roomDice, runs)
    }
  }

  function buildLadder() {
    const y0 = room.down ? -.2 : 0
    const deck = room.up ? DECK : 1.1
    const z = hole[1] + .02
    const depth = z + .06
    const YEL = [1.2, .85, .2]
    const worn = { rust: .8, grow: .45 }
    geo.solid = false
    geo.set(PANEL, YEL, worn)
    // where it ends, the sides open into two handrails to step out between
    for (const side of [-1, 1]) {
      const x = fullWidth / 2 + side * .24
      const width = fullWidth / 2 + side * .4
      geo.set(PANEL, YEL, worn)
      if (room.up || !room.down) {
        geo.cyl([x, y0, depth], [x, deck, depth], .024, .024, 9)
      } else {
        geo.cyl([x, y0, depth], [x, .3, depth], .024, .024, 9)
        geo.tube([[x, .28, depth], [x + side * .012, .33, depth], [width - side * .012, .6, depth], [width, .65, depth],
          [width, .95, depth],
          ...Array.from({ length: 9 },
            (_, i) => [width, .97 + Math.sin(i * Math.PI / 8) * .15, depth - .17 + Math.cos(i * Math.PI / 8) * .17]), [
          width,
          .95,
          depth - .34
        ], [width, .01, depth - .34]], .021, 9)
        geo.solid = true
        geo.hit(width, .55, depth - .2, .05, 1.1, .3)
        geo.solid = false
      }
      geo.set(STEEL, [.7, .7, .7], { rust: .6 })
      if (room.down) {
        geo.slab(x - .03, -.12, hole[1] - .005, x + .03, -.05, depth, .003)
      } else {
        geo.slab(x - .06, .02, depth - .07, x + .06, .032, depth + .07, .003)
        for (const place of [-.045, .045]) {
          geo.cyl([x + place, .03, depth + .045], [x + place, .042, depth + .045], .009, .008, 6)
        }
      }
      if (room.up) geo.slab(x - .025, fullHeight - .16, hole[1] - .06, x + .025, fullHeight - .1, depth, .003)
      if (!room.up && room.down) geo.slab(width - .05, .005, depth - .39, width + .05, .017, depth - .29, .003)
    }
    // rungs in rubber sleeves
    geo.set(PANEL, YEL, worn)
    for (let y = room.down ? -.05 : .28; y < (room.up || !room.down ? deck : .3); y += .3) {
      geo.cyl([fullWidth / 2 - .24, y, depth], [fullWidth / 2 + .24, y, depth], .014, .014, 8, false)
      geo.set(RUBBER, [.5, .5, .5], { rust: 0, grow: .1 }).cyl([fullWidth / 2 - .17, y, depth], [fullWidth / 2 + .17, y,
        depth], .0165, .0165, 8, false).set(PANEL, YEL, worn)
    }
    geo.solid = true
    if (!room.down) {
      geo.set(STEEL).slab(hole[0], 0, hole[1] - .06, hole[2], .02, hole[1] + .3, .005)
    }
    const on = [fullWidth / 2, 0, depth + .42]
    const edge = [fullWidth / 2, 0, hole[3] + .34]
    const over = [fullWidth / 2, 0, hole[1] - .42]
    const raised = (pos, y) => geo.point([pos[0], pos[1] + y, pos[2]])
    const way = (down, top,
      deck) => [down ? raised(edge, deck) : raised(on, deck), raised(on, deck + .3), raised(on, deck + DECK - .1),
      top ? raised(edge, deck + DECK) : raised(over, deck + DECK)]
    const above = roomAt(room.cx, room.cy + 1, room.cz)
    site.use('ladder', [fullWidth / 2, 1.2, z + .1], { up: !!room.up, down: !!room.down,
      ups: room.up ? way(room.down, above?.up, 0) : null,
      downs: room.down ? way(roomAt(room.cx, room.cy - 1, room.cz)?.down, room.up, -DECK) : null })
    // a railing round the hole. The open side stops him too: he does not step into it by mistake
    if (room.down) {
      const was = geo.dice
      geo.dice = diceFor('railing', room.seed)
      for (const [x0, z0, x1, z1] of [[hole[0], hole[1], hole[0], hole[3]], [hole[2], hole[1], hole[2], hole[3]],
        ...(room.up ? [[hole[0], hole[1], hole[2], hole[1]]] : [])])
      {
        const points = [Math.sign(x0 + x1 - fullWidth) * .06, z0 === z1 ? -.06 : 0]
        if (room.up || x0 !== x1) railing(geo, [x0 + points[0], z0 + points[1]], [x1 + points[0], z1 + points[1]], 0)
      }
      geo.solid = true
      geo.hit(fullWidth / 2, .5, hole[3] + .03, 1.1, 1, .05)
      if (!room.up) geo.hit(fullWidth / 2, .5, hole[1] - .03, .74, 1, .05)
      geo.dice = was
    }
    const up = risers(room)
    if (up) {
      up.forEach(([tint, radius, band], i) => {
        const x = fullWidth - .72 - i * .17
        if (sides.z0.some(hole => Math.abs(hole.along - x) < hole.width / 2 + .2)) return
        pipe(site, [[x, 0, .62], [x, fullHeight, .62]], radius, tint, PANEL)
        geo.set(PANEL, band, { rust: .3, grow: .1 }).cyl([x, 1.5, .62], [x, 1.62, .62], radius + .002, radius + .002,
          12, false)
      })
    } else {
      for (let i = 0; i < 3; i++) {
        const many = slots.length && roomDice.chance(.6) ? 1 : 0
        if (many) {
          const shift = roomDice.between(-1, 1)
          const x = shift < 0 ? .7 - shift * .28 : fullWidth - .7 - shift * .28
          if (!sides.z0.some(hole => Math.abs(hole.along - x) < hole.width / 2 + .25)) {
            pipe(site, [[x, 0, .62 + roomDice.random() * .1], [x, fullHeight, .62 + roomDice.random() * .1]],
              roomDice.between(.03, .09))
          }
        }
      }
    }
    // one sign opposite each way in; a rescue line on a wall that has none
    const FACE = { z0: 'z1', z1: 'z0', x0: 'x1', x1: 'x0' }
    const bareW = ['z0', 'z1', 'x0', 'x1'].filter(side => !sides[side].length)
    const told = bareW.filter(side => sides[FACE[side]].length)
    if (!told.length && bareW.length) told.push(bareW[0])
    {
      const side = bareW.find(side => !told.includes(side))
      if (side) {
        inWall(side, len => {
          geo.push().move(len / 2, 0, 0)
          rescue(geo, room.seed, thick)
          geo.pop()
        })
      }
    }
    for (const side of told) {
      inWall(side, len => { // big enough to read from the crossroads
        const u = len / 2
        const low = room.down && room.up ? 1.64 : 1.88
        geo.solid = false
        geo.set(STEEL, [.32, .33, .34], { rust: .4, grow: .2 }).slab(u - 1.05, low, thick + .085, u + 1.05, 2.56,
          thick + .114, .006)
        for (const width of [-.7, .7]) {
          for (const y of [low + .1, 2.44]) {
            geo.slab(u + width - .03, y - .03, thick, u + width + .03, y + .03, thick + .09, .003)
          }
        }
        geo.solid = true
        text(geo, 'DECK ' + room.cy, u, 2.35, thick + .12, .34, [.03, .035, .03], { width: 2 })
        if (room.up) {
          text(geo, `↑ ${room.cy + 1} ${districtOf(sx, room.cy + 1, sz).toUpperCase()}`, u, 2.02, thick + .12, .2,
            DISTRICTS[districtOf(sx, room.cy + 1, sz)].color, { width: 2 })
        }
        if (room.down) {
          text(geo, `↓ ${room.cy - 1} ${districtOf(sx, room.cy - 1, sz).toUpperCase()}`, u, room.up ? 1.78 : 2.02,
            thick + .12, .2, DISTRICTS[districtOf(sx, room.cy - 1, sz)].color, { width: 2 })
        }
      })
    }
    ceilingLamp(fullWidth / 2 + 1, fullDepth / 2 + 1, .85)
    grow(.6)
  }
  // on the wall above the landing: which deck this is, and what is above and below
  function deckSigns(door) {
    inWall(door === 'z1' ? 'x0' : 'x1', len => {
      const u = door === 'z1' ? len - 1.5 : 1.5
      const deckAt = y => {
        const there = roomAt(room.cx, y, room.cz)
        return there && there !== room ? there : room
      }
      geo.solid = false
      geo.set(STEEL, [.32, .33, .34], { rust: .4, grow: .2 }).slab(u - 1.05, 1.5, thick + .01, u + 1.05, 2.5,
        thick + .03, .006)
      geo.solid = true
      text(geo, 'DECK ' + room.cy, u, 2.25, thick + .036, .34, [.03, .035, .03], { width: 2 })
      const row = (y, words, room) =>
        text(geo, `${words} ${room.cy} ${sectionName(sx, room.cy, sz)}`, u, y, thick + .036, .2, lookOf(room).color, {
          width: 2
        })
      if (room.up) row(1.92, '↑', deckAt(room.cy + 1))
      if (room.down) row(1.66, '↓', deckAt(room.cy - 1))
    })
    const [x, z] = door === 'z1' ? [fullWidth / 2, fullDepth - 1.5] : [fullWidth / 2, 1.5]
    ceilingLamp(x, z, .85)
    grow(.5)
  }
  // a freight cab: rails, a ribbed gate, a column of deck buttons by the door
  function buildLift() {
    const yel = [1.25, .85, .2]
    geo.solid = false
    geo.set(PANEL, yel, { rust: .6 })
    for (const [x0, z0, x1, z1] of [[thick, thick, fullWidth - thick, thick + .16], [thick, fullDepth - thick - .16,
      fullWidth - thick, fullDepth - thick], [thick, thick, thick + .16, fullDepth - thick], [
      fullWidth - thick - .16,
      thick,
      fullWidth - thick,
      fullDepth - thick
    ]]) {
      geo.slab(x0, 0, z0, x1, .012, z1, .003)
    }
    geo.solid = true
    geo.set(STEEL, [1.1, 1.05, 1], { rust: .5 })
    for (const y of [.55, 1.05]) {
      geo.cyl([thick + .12, y, 1], [thick + .12, y, fullDepth - .6], .03, .03, 10).cyl([fullWidth - thick - .12, y, .6],
        [fullWidth - thick - .12, y, fullDepth - .6], .03, .03, 10).cyl([.6, y, fullDepth - thick - .12], [
          fullWidth - .6,
          y,
          fullDepth - thick - .12
        ], .03, .03, 10)
    }
    geo.hit(thick + .1, .6, fullDepth / 2, .16, 1.2, fullDepth - 1.5)
    geo.hit(fullWidth - thick - .1, .6, fullDepth / 2, .16, 1.2, fullDepth - 1)
    geo.hit(fullWidth / 2, .6, fullDepth - thick - .1, fullWidth - 1, 1.2, .16)
    for (let i = 0; i < 4; i++) {
      const x = fullWidth * (i + .5) / 4
      geo.set(LAMP, [1, .82, .55], { variant: 1 }).slab(x - .55, fullHeight - .07, fullDepth / 2 - .12, x + .55,
        fullHeight - .04, fullDepth / 2 + .12, .005)
      geo.set(STEEL, [.7, .7, .7]).slab(x - .6, fullHeight - .05, fullDepth / 2 - .17, x + .6, fullHeight,
        fullDepth / 2 + .17, .01)
    }
    site.lamp([fullWidth * .3, fullHeight - .3, fullDepth / 2], LAMPCOL.warm, 1, 9)
    site.lamp([fullWidth * .75, fullHeight - .3, fullDepth / 2], LAMPCOL.warm, 1, 9)
    cab({ site, geo, width: fullWidth, depth: fullDepth, height: fullHeight, thick, inWall, seed: room.seed, accent })
    text(geo, 'LOAD 9 TONNES', 4.6, 2.3, thick + .02, .14, [.03, .03, .03], { width: 1.5 })
    geo.push().move(0, .013, 0)
    debris()
    geo.pop()
  }
  // the car stands behind the sliding door in the long wall, in its tunnel
  function buildStation() {
    // now the car is at z = D
    geo.push()
    if (sides.z0.some(hole => hole.kind === 'gate' && Math.abs(hole.along - fullWidth / 2) < .1)) {
      geo.move(fullWidth, 0, fullDepth).rotY(Math.PI)
    }
    const works = live || !cut && condName === 'kept' || roomDice.chance(.75)
    const tint = district.color.map(v => .1 + v * 2)
    const body = [.95, .9, .78]
    geo.solid = false
    geo.set(CERAMIC, [.85, .83, .74], { rust: .2, grow: .1, variant: 4 }).slab(thick, 0, fullDepth - thick - .87,
      fullWidth - thick, .008, fullDepth - thick - .72, .002)
    geo.set(STEEL, [1.1, 1.05, .95], { rust: .4 })
    for (let i = 0; i < 9; i++) {
      geo.slab(fullWidth / 2 - .9, .002, fullDepth - thick - .62 + i * .065, fullWidth / 2 + .9, .012,
        fullDepth - thick - .59 + i * .065, .002)
    }
    geo.push().move(fullWidth / 2, 0, fullDepth - thick).rotY(Math.PI)
    geo.set(CERAMIC, [.92, .91, .86], { rust: .15, grow: .2, variant: 4 })
    for (const side of [-1, 1]) {
      geo.slab(Math.min(side * 1.12, side * 1.6), 0, .0, Math.max(side * 1.12, side * 1.6), 2.75, .16, .04)
    }
    geo.slab(-1.6, 2.52, 0, 1.6, 2.98, .2, .04)
    geo.set(GLOW, works ? [.15, .95, .42] : [.03, .05, .04], { variant: 1, rust: 0, grow: 0 }).cyl([1.36, 1.5, .16], [
      1.36,
      1.5,
      .175
    ], .05, .046, 16)
    text(geo, 'TRAMS', 0, 2.75, .204, .24, tint, { lamp: 1, ink: works ? 2 : 0, width: 1.6 })
    for (const side of [-1, 1]) {
      text(geo, sectionName(sx, room.cy, sz), side * 4.4, 2.3, .03, .34, district.color, { lamp: 1, ink: works ? 2 : 0,
        width: 3 })
      geo.hit(side * 4.4, 2.3, .03, 3, .36, .05)
      geo.hit(side * 7.4, 1.45, .03, 1.5, 1, .06)
    }
    const names = line().map(item => sectionName(secX(item.station.cx), item.station.cy, secZ(item.station.cz)))
    const here = line().findIndex(item => item.station.id === room.id)
    {
      const rows = names.map((name, i) => [name, i === here]).reverse()
      for (const x of [-7.4, 7.4]) {
        lineboard(geo, x, { line: rows, tint, deck: room.cy, at: [(room.cx + 2) / PLAN.cellsLong, room.cy / DECKS] })
      }
    }
    geo.pop()
    if (works) site.lamp([fullWidth / 2, 2.35, fullDepth - thick - .7], LAMPCOL.warm, 1, 7)
    geo.set(LAMP, works ? LAMPCOL.warm : [.09, .085, .08], { variant: works ? 1 : 0 }).slab(fullWidth / 2 - .7, 2.49,
      fullDepth - thick - .19, fullWidth / 2 + .7, 2.52, fullDepth - thick - .03, .006)
    geo.solid = true
    for (const x of [4, fullWidth - 4]) ceilingLamp(x, 2.4, .9)
    {
      const dice = diceFor('departures', room.seed)
      const was = [geo.dice, site.dice]
      const lines = []
      for (let i = 1; i < names.length; i++) {
        for (const side of [1, -1]) {
          if (lines.length < 4 && names[here + i * side]) {
            lines.push([names[here + i * side],
              dice.pick(['HELD', 'DELAYED', 'BOARDING', 'BOARDING', 'NO CREW', 'BOARDING'])])
          }
        }
      }
      geo.dice = site.dice = dice
      platform({ site, geo, dice, height: fullHeight, on: works, lines, col: district.color }, fullWidth, 6.9)
      ;[geo.dice, site.dice] = was
    }
    stop({ site, seed: room.seed, height: lining ? fullHeight - .1 : fullHeight, on: works, tint,
      tile: lining?.tile || [.95, .97, .95] }, fullWidth, fullDepth, thick, 6.9 * .55)
    geo.pop()
    {
      const back = sides.z0.some(hole => hole.kind === 'gate' && Math.abs(hole.along - fullWidth / 2) < .1)
        ? 'z1'
        : 'z0'
      const flip = back === 'z1'
      const shown = flip ? [...names].reverse() : names
      if (names.length > 1) {
        inWall(back, () =>
          backwall({ site, seed: room.seed, on: works, tint, names: shown, here: flip ? names.length - 1 - here : here,
            free: (u, wide, y) =>
              !sides[back].some(hole =>
                Math.abs(hole.along - u) < hole.width / 2 + wide
              ) }, fullWidth, thick))
      }
    }
    debris()
    grow(.7)
  }
  // a lamp beside the column, not through it: moved along its row until nothing that reaches the ceiling is in it
  function clear(x, z, alongX) {
    const colliders = geo.colliders
    const hit = (x, z) => {
      const halfX = alongX ? .72 : .22
      const halfZ = alongX ? .22 : .72
      for (let before = built; before < colliders.length; before += 6) {
        if (colliders[before + 4] > fullHeight - .3 && colliders[before] < x + halfX &&
          colliders[before + 3] > x - halfX && colliders[before + 2] < z + halfZ && colliders[before + 5] > z - halfZ)
        {
          return true
        }
      }
      return false
    }
    if (!hit(x, z)) return [x, z]
    for (let index = 2; index < 50; index++) {
      const shift = (index >> 1) * .1 * (index & 1 ? 1 : -1)
      const u = alongX ? x + shift : x
      const v = alongX ? z : z + shift
      if (u > thick + .8 && u < fullWidth - thick - .8 && v > thick + .8 && v < fullDepth - thick - .8 && !hit(u, v)) {
        return [u, v]
      }
    }
    return [x, z]
  }
  function ceilingLamp(x, z, lit, y = fullHeight - (big ? .4 : .15), strength = 1) {
    let col = LAMPCOL[roomDice.pick(style[2])]
    let variant = site.lampState(lit)
    const chance = chanceOf('lamp', room.seed, lampN++)
    // alarm: a few on the battery of the district, red and weak if (room.den) s = 0
    if (mood === 'amber' && chance < .9) col = LAMPCOL.sodium
    if (mood === 'bright') {
      col = LAMPCOL.cold
      if (chance < .85) variant = 1
    }
    if (!live) {
      if (mood === 'alarm') {
        col = LAMPCOL.red
        variant = lampN === 1 || chance < .3 ? 1 : 0
        strength *= .55
      } else if (mood === 'dying') {
        variant = variant && chance < .8 ? 2 + Math.floor(chance * 300) : variant
      } else if (mood === 'dark') variant = 0
    }
    const dead = [.95, .92, .82] /* glass without light is milky, not black */
    const reach = big ? 4.5 : 1
    geo.push().move(x, y, z)
    if (room.along === 'z' || (!room.along && fullDepth > fullWidth)) geo.rotY(1.5708)
    if (roomDice.chance(.15) && !big) geo.rotZ(roomDice.between(.1, .5)).move(0, -.1, 0)
    const type = roomDice.whole(0, 2)
    geo.solid = false
    if (lining && !corr && !big && !isLift) {
      fitting(geo, lining, variant, variant ? col : dead)
    } else if (type < 2) {
      geo.set(PANEL, [.9, .9, .85], { rust: .6 }).slab(-.65, -.05, -.12, .65, .03, .12, .012)
      for (const index of [-.055, .055]) {
        geo.set(LAMP, variant ? col : dead, { variant }).cyl([-.6, -.075, index], [.6, -.075, index], .019, .019, 10)
      }
      geo.set(STEEL, [1, 1, 1])
      for (const width of [-.62, .62]) geo.slab(width - .02, -.1, -.09, width + .02, -.04, .09, .004)
    } else {
      geo.set(STEEL, [.9, .85, .8], { rust: .8 }).lathe(0, -.06, 0, [[.05, 0], [.16, 0], [.15, .05], [.06, .1], [0,
        .1]], 18)
      geo.set(LAMP, variant ? col : dead, { variant }).blob(0, -.1, 0, .085, .09, .085, 14, 0)
      geo.set(STEEL, [.8, .8, .8], { rust: .7 })
      for (let i = 0; i < 6; i++) {
        const from = i * 1.047
        geo.tube(
          curve([[Math.cos(from) * .13, -.06, Math.sin(from) * .13], [Math.cos(from) * .12, -.17, Math.sin(from) * .12],
            [0, -.21, 0]], 6),
          .005,
          5
        )
      }
    }
    site.lamp([0, -.22, 0], col.map(v => v * reach * strength), variant, big ? 16 : 9 * (.6 + .4 * strength))
    geo.solid = true
    geo.pop()
  }

  // a thing that needs a pipe: where it stands on its wall and how far it reaches, for branches() in pipes.js
  function tap(side, u, name, innerVertexCount) {
    const need = needsOf(name)
    if (!need || !room.has || corr) return
    const wall = ['x0', 'x1', 'z0', 'z1'].indexOf(side)
    const pos = [0, 0, 0]
    inWall(side, () => {
      pos.splice(0, 3, ...geo.point([u, 0, thick]))
    })
    const axis = wall < 2 ? 2 : 0
    const at = pos[axis]
    let lower = at - .3
    let upper = at + .3
    for (let vertexCount = innerVertexCount; vertexCount < geo.vertexCount; vertexCount++) {
      if (geo.pos[vertexCount * 3 + 1] < 1.3 && Math.abs(geo.pos[vertexCount * 3 + 2 - axis] - pos[2 - axis]) < .7) {
        lower = Math.min(lower, geo.pos[vertexCount * 3 + axis])
        upper = Math.max(upper, geo.pos[vertexCount * 3 + axis])
      }
    }
    taps.push({ need, wall, at, min: Math.max(lower, at - 1.55), max: Math.min(upper, at + 1.55),
      deep: !need.includes('any') })
  }
  // The room was told where the pipes come in (room.inputs), and arranges itself round that: what needs water mostly
  // stands on that side, what needs none leaves the place to it
  function near(list, side, u) {
    const input = room.inputs?.find(input => input[0] === 'water')
    if (!input) return list
    const [wallX, wallZ, turn] = frames[side]
    const distance = Math.hypot(wallX + Math.cos(turn) * u - input[1], wallZ - Math.sin(turn) * u - input[2])
    const share = distance < 4.5 ? 2.6 : distance < 7 ? 1 : .3
    return Object.fromEntries(
      Object.entries(list).map(([name, v]) => [name, needsOf(name)?.includes('water') ? v * share : v])
    )
  }
  // What the regulations want in here, on the free wall nearest to a door, before the furniture comes. In a run-down
  // room some of it was taken long ago
  function kit() {
    const was = [site.dice, geo.dice]
    const at = doors.filter(door => door.kind !== 'vent' && door.kind !== 'pane').map(door => {
      const i = door.from[0] >= room.cx && door.from[0] < room.cx + room.width && door.from[2] >= room.cz &&
          door.from[2] < room.cz + room.depth &&
          door.from[1] === room.cy
        ? 0
        : 1
      const middle = [door.from, door.to][i]
      const other = [door.from, door.to][1 - i]
      return [(middle[0] - room.cx + .5) * CELL + (other[0] - middle[0]) * 2,
        (middle[2] - room.cz + .5) * CELL + (other[2] - middle[2]) * 2]
    })
    for (const [index, kind] of (room.must || []).entries()) {
      if (!HANGS(kind)) continue
      const dice = site.dice = geo.dice = diceFor('safety', room.seed, index)
      const half = kind === 'extinguisher' ? .36 : .24
      const left = dice.random() < { kept: 0, worn: .15, green: .3, foul: .5 }[condName] ? 'gone' : 'there'
      const spots = []
      for (const side of ['x0', 'x1', 'z0', 'z1']) {
        const [wallX, wallZ, frontAngle, len] = frames[side]
        for (let u = thick + half + .06; u < len - thick - half - .06; u += .1) {
          if (sides[side].some(hole => Math.abs(hole.along - u) < hole.width / 2 + half + .34) ||
            tears.some(tear =>
              Math.hypot(tear.pos[0] - wallX - Math.cos(frontAngle) * u,
                tear.pos[2] - wallZ + Math.sin(frontAngle) * u) < tear.width / 2 + half + .06
            ))
          {
            continue
          }
          const x = wallX + Math.cos(frontAngle) * u
          const z = wallZ - Math.sin(frontAngle) * u
          spots.push([Math.min(...at.map(point => Math.hypot(point[0] - x, point[1] - z)), 99), side, u])
        }
      }
      spots.sort((a, b) => a[0] - b[0])
      for (const [, side, u] of spots) {
        let hit = false
        inWall(side, () => {
          hit = meets(geo.aabb(u, 1, thick + .14, half * 2, 1.9, .24), .02)
        })
        if (hit) continue
        inWall(side, () => {
          geo.push().move(u, 0, thick)
          hangKit(kind, site, geo, dice, left)
          const wall = ['x0', 'x1', 'z0', 'z1'].indexOf(side)
          const at = geo.point([0, 0, 0])[wall < 2 ? 2 : 0]
          kept.push({ wall, min: at - half, max: at + half })
          geo.pop()
        })
        break
      }
    }
    ;[site.dice, geo.dice] = was
  }
  function grate() { // the drain, somewhere near the middle where nothing stands
    const dice = diceFor('floor drain', room.seed)
    for (let i = 0; i < 40; i++) {
      const from = dice.random() * 6.28
      const distance = i * .06
      const x = fullWidth / 2 + Math.cos(from) * distance
      const z = fullDepth / 2 + Math.sin(from) * distance
      if (x < thick + .5 || z < thick + .5 || x > fullWidth - thick - .5 || z > fullDepth - thick - .5 ||
        taken([x, .3, z]) ||
        meets([x - .2, .02, z - .2, x + .2, .6, z + .2], .01))
      {
        continue
      }
      return floorDrain(geo, dice, x, z)
    }
  }
  // a junction box or district board, at the free piece of wall nearest to where the plan has it
  function gridBox(part) {
    const fire = ['extinguisher', 'hose', 'lines'].includes(part.kind)
    const half = (fire ? { hose: .84, lines: 1.46 }[part.kind] || .4 : wide(part)) / 2
    const alongX = room.along !== 'z'
    const pointX = (part.cx - room.cx + .5) * CELL
    const pointZ = (part.cz - room.cz + .5) * CELL
    let best = null
    for (const wall of ['z0', 'z1', 'x0', 'x1']) {
      const [wallX, wallZ, frontAngle, len] = frames[wall]
      for (let along = thick + half + .1; along < len - thick - half - .1; along += .15) {
        const x = wallX + Math.cos(frontAngle) * along
        const z = wallZ - Math.sin(frontAngle) * along
        const depth = Math.hypot(x - pointX, z - pointZ) + ((wall[0] === 'z') === alongX ? 0 : 4) +
          (fire && wall !== ['x0', 'x1', 'z0', 'z1'][part.side] ? 3 : 0) +
          (numberOf('safety side', part.id, wall.charCodeAt(1)) % 100) * .003
        if (best && depth >= best.depth ||
          room.main && Math.abs((alongX ? x : z) - Math.round((alongX ? x : z) / 8) * 8) < half + .4 ||
          sides[wall].some(hole => Math.abs(hole.along - along) < hole.width / 2 + half + .1) ||
          nearFrame([x, 0, z], half + .25) ||
          tears.some(tear => Math.hypot(tear.pos[0] - x, tear.pos[2] - z) < tear.width / 2 + half + .1) ||
          mapsAt.some(other => Math.hypot(other[0] - x, other[2] - z) < half + .6) || plates.some(([other, length]) =>
            (part.kind === 'board' || part.kind === 'lines') && Math.hypot(other[0] - x, other[2] - z) < length + half
          ))
        {
          continue
        }
        best = { depth, side: wall, along, x, z }
      }
    }
    if (!best) return
    const { side, along: onward } = best
    for (const list of [slots, nooks]) {
      for (let count = list.length; count--;) {
        if (list[count][0] === side && Math.abs(list[count][1] - onward) < half + 1.05) list.splice(count, 1)
      }
    }
    inWall(side, () => {
      const pos = geo.point([onward, 0, thick])
      mapsAt.push(pos)
      along.push(pos)
      geo.push().move(onward, 0, thick)
      if (fire) {
        const was = [site.dice, geo.dice]
        const dice = site.dice = geo.dice = diceFor('services', room.seed, part.id)
        ;(part.kind === 'hose' ? hose : part.kind === 'lines' ? lineBoard : extinguisher)(site, geo, dice, part)
        ;[site.dice, geo.dice] = was
      } else {
        junction(site, part)
      }
      if (part.kind === 'hose') {
        const normal = geo.point([0, 0, 1])
        const other = geo.point([0, 0, 0])
        part.at = [other, normal.map((v, i) => v - other[i])]
      }
      geo.pop()
    })
    if (part.at) hosePipe({ site, geo, room, height: fullHeight }, part, ...part.at, HOSE)
  }
  // Which sort of room lies behind this piece of a corridor's wall
  function beyond(side, pos) {
    const [u, v] = { x0: [-1, 0], x1: [1, 0], z0: [0, -1], z1: [0, 1] }[side]
    const x = room.cx + Math.min(room.width - 1, Math.floor(pos[0] / CELL)) + u
    const z = room.cz + Math.min(room.depth - 1, Math.floor(pos[2] / CELL)) + v
    return groupOf(PLAN.rooms[PLAN.own(x, z, room.cy)])
  }
  function furnish() {
    // the model page (src/models.js): nothing but what is to be looked at. Three lamps: from four on they would wait
    // for somebody to move
    if (room.show) {
      site.who = [numberOf('first owner', room.seed), numberOf('second owner', room.seed)]
      site.lampState = () => 1
      room.show(site, { width: fullWidth, depth: fullDepth, height: fullHeight, thick })
      const alongX = fullWidth >= fullDepth
      for (const [halfWide, halfDeep] of [[.5, .72], [.2, .4], [.8, .4]]) {
        ceilingLamp(fullWidth * (alongX ? halfWide : halfDeep), fullDepth * (alongX ? halfDeep : halfWide), 1)
      }
      return
    }
    // a cabin keeps its furniture when he moves in
    const wallP = style[3]
    const count = Object.keys(wallP).length
    if (room.type === 'quarters') roomDice.seed = numberOf('number', room.seed)
    roomDice.shuffle(slots)
    if (room.lock) {
      const i = slots.findIndex(slot => slot[0] === room.lock)
      if (i > 0) slots.unshift(...slots.splice(i, 1))
      site.lock = i >= 0
    }
    const mine = room.type === 'quarters' && !room.start && !room.den && !room.nest && !vary?.wall
      ? cabinOf(room.seed, diceFor('cabin', room.seed), room.comfort)
      : null
    site.who = [numberOf('first owner', room.seed), numberOf('second owner', room.seed)]
    if (!corr && !room.den) kit()
    let placed = 0
    // what stood there is still drawn, into nothing, so the dice fall the same for the rest
    let settled = false
    const settle = (side, u) => {
      settled = true
      inWall(side, () => {
        geo.push().move(u, 0, thick)
        const was = [site.dice, geo.dice]
        site.dice = geo.dice = diceFor('home wall', room.seed)
        homeWall(site, home)
        ;[site.dice, geo.dice] = was
        geo.pop()
      })
    }
    const blank = home && new Geo(roomDice)
    const leak = () => {
      const dice = diceFor('leaking wall', room.seed)
      const free = slots.filter(slot =>
        !slot[2] && !tears.some(tear => {
          const [wallX, wallZ, turn] = frames[slot[0]]
          return Math.hypot(tear.pos[0] - wallX - Math.cos(turn) * slot[1],
            tear.pos[2] - wallZ + Math.sin(turn) * slot[1]) < tear.width / 2 + .5
        })
      )
      if (free.length < (corr ? 1 : 3)) return
      const slot = free[dice.whole(corr ? 0 : 1, free.length - 1)]
      const was = [site.dice, geo.dice]
      site.dice = geo.dice = dice
      if (stand(slot, u =>
        inWall(slot[0], () => {
          geo.push().move(u, 0, thick)
          burst(site, dice)
          geo.pop()
        })))
      {
        corr ? slot[2] = 'burst' : slots.splice(slots.indexOf(slot), 1)
      }
      ;[site.dice, geo.dice] = was
    }
    if (!corr && burstIn(room, condName, wet)) leak()
    // Something from next door has found its way in here: gumboots beside the grow bays, gas bottles beside the
    // machines (room.beside, src/plan/streets.js). In the place the dice leave empty
    const lent = room.beside && !corr && !room.den && !room.nest && !room.start && !home && !wet &&
      condName !== 'foul' && !['quarters', 'washroom', 'brig', 'armory', 'closet'].includes(room.type) &&
      chanceOf('closed', room.seed) < .55
    if (count) {
      for (const slot of slots) {
        if (roomDice.chance(placed < 1 || room.den ? 1 : .82) || slots.some(thisSlot =>
          thisSlot[4] && thisSlot[0] === slot[0] && Math.abs(thisSlot[1] - slot[1]) < 5
        ) || !(slot[4] = 1)) {
          const [side, u] = slot /* a place left empty, but never two beside each other */
          const TANK = ['aquawall', 'fishbowl']
          const has = name =>
            slots.some(slot =>
              slot[2] === name || name === 'single' && slot[2] === 'sleeper' ||
              TANK.includes(name) && TANK.includes(slot[2])
            ) /* one tank to a room, of either sort */
          let name = roomDice.weighted(near(wallP, side, u))
          for (let index = 0; index < 6 && ONCE.has(name) && has(name); index++)
            name = roomDice.weighted(wallP)
          if (ONCE.has(name) && has(name)) {
            const choices = Object.keys(wallP)
            name = choices.find(name =>
              !has(name)
            ) || choices.find(key => !ONCE.has(key)) || name
          }
          if (room.type === 'quarters' && placed === 0) name = vary?.wall?.single ? 'single' : 'bunk'
          if (room.type === 'quarters' && placed === 1 && (name === 'bunk' || name === 'sofa')) {
            name = 'lockers'
          }
          if (room.type === 'lab' && placed === 1 && !vary && chanceOf('recycler', room.seed) < .4 &&
            gets('recycler'))
          {
            name = 'recycler'
          }
          if (mine) name = placed < 5 ? mine[placed] : roomDice.pick(['bookshelf', 'sofa'])
          if (room.type === 'quarters' && (name === 'bunk' || name === 'single') &&
            chanceOf('sleeper', room.seed) < .28)
          {
            name = 'sleeper'
          }
          if (home && placed && !settled && name !== 'bunk' && name !== 'sofa' && name !== 'single' &&
            name !== 'sleeper' &&
            (name !== 'hobby' || slots.length < 3))
          {
            settle(side, u)
            fit(PROPS, name)({ ...site, geo: blank, lamp() {}, use() {}, surf() {} })
            placed++
            continue
          }
          if (placed === 0) {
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
              washroom: Math.min(fullWidth, fullDepth) <= 4 && slots.length < 4 ? 'loo' : 'toilet'
            })[room.type] || name
          }
          if (room.type === 'washroom' && placed === 1 && !slots.some(slot => slot[2] === 'loo')) {
            name = roomDice.chance(.5) ? 'sink' : 'vanity'
          }
          if (room.type === 'washroom' && placed && slots.some(slot => slot[2] === 'loo') &&
            (name === 'sink' || name === 'vanity' || name === 'toilet'))
          {
            name = slots.some(slot => slot[2] === 'hamper') ? 'tub' : 'hamper'
          }
          if (room.type === 'workshop' && placed === 1 && !vary && chanceOf('winder', room.seed) < .6) {
            name = 'winder'
          }
          if (room.start && placed === 0) name = 'mypod'
          if (DEEP[name] && Math.min(fullWidth, fullDepth) <= 4 && placed &&
            slots.some(([otherSide, u2, otherName]) =>
              DEEP[otherName] && otherSide !== side &&
              (otherSide[0] !== side[0] || Math.abs((side[0] === 'x' ? fullDepth : fullWidth) - u2 - u) < 2.2)
            ))
          {
            name = DEEP[name]
          }
          if (HUNG.has(name) && tears.some(tear => {
            const [wallX, wallZ, turn] = frames[side]
            const pointX = wallX + Math.cos(turn) * u
            const pointZ = wallZ - Math.sin(turn) * u
            return Math.hypot(tear.pos[0] - pointX, tear.pos[2] - pointZ) < tear.width / 2 + 1.35
          })) {
            name = Object.keys(wallP).find(key => !HUNG.has(key) && !slots.some(slot => slot[2] === key)) || 'crates'
          }
          if (room.den) name = ['bedroll', 'camp', 'drawings', name][placed]
          slot[2] = name
          const vertexCount = geo.vertexCount
          if (!stand(slot, u =>
            inWall(side, () => {
              geo.push().move(u, 0, thick)
              fit(PROPS, name)(big && geo.low && name === 'bookshelf'
                ? { ...site, far: 1 }
                : name === 'sofa' && room.type === 'observation'
                ? { ...site, use: (kind, pos) => site.use('seat', pos, { what: 'view', facing: [0, 0, 1] }) }
                : site)
              if (big && name === 'bookshelf') {
                for (const y of [2.32, 4.64]) {
                  geo.push().move(0, y, 0)
                  PROPS.bookshelf({ ...site, surf() {}, far: 1 })
                  geo.pop()
                }
              }
              geo.pop()
            }), !placed))
          {
            slot[2] = undefined
          } else {
            tap(side, slot[1], name, vertexCount)
          }
          placed++
        }
      }
    }
    if (lent) {
      const dice = diceFor('lent wall', room.seed)
      const slot = slots.find(slot => !slot[2])
      if (slot) {
        slot[2] = 'lent'
        if (!stand(slot, u =>
          inWall(slot[0], () => {
            geo.push().move(u, 0, thick)
            site.street = site.busy = 1
            street(site, dice, room.beside)
            site.street = site.busy = 0
            geo.pop()
          }), 0))
        {
          slot[2] = undefined
        }
      }
    }
    // every wall has a door in it: something for the corners, one thing to a corner
    if (count && !slots.length && !corr && !big && !room.den && !room.nest) {
      const dice = diceFor('corners', room.seed)
      const was = [site.dice, geo.dice]
      site.dice = geo.dice = dice
      const order = dice.shuffle(bits) || bits
      for (const draw of corners(room.type)) {
        for (let i = 0; i < order.length; i++) {
          const slot = order[i]
          if (stand(slot, u =>
            inWall(slot[0], () => {
              geo.push().move(u, 0, thick)
              draw(site)
              geo.pop()
            })))
          {
            order.splice(i, 1)
            break
          }
        }
      }
      ;[site.dice, geo.dice] = was
    }
    if (home && !settled) {
      const slot = slots.find(slot => !slot[2])
      if (slot) settle(...slot)
    }
    // a carpet from the family cabins upwards
    if (room.type === 'quarters' && room.comfort >= 2 && !home && !wet && Math.min(fullWidth, fullDepth) < 8) {
      const alongX = fullWidth >= fullDepth
      const long = Math.min(2.6, Math.max(fullWidth, fullDepth) - 2.6)
      const broad = Math.min(1.7, Math.min(fullWidth, fullDepth) - 2.4)
      const tint = [[.55, .14, .12], [.16, .24, .4], [.2, .34, .24]][room.seed % 3]
      rug({ geo, dice: diceFor('carpet', room.seed) }, fullWidth / 2, fullDepth / 2, alongX ? long : broad,
        alongX ? broad : long, room.comfort > 2 ? tint : undefined)
    }
    if (room.must?.includes('floordrain') && !room.den && !room.nest) grate()
    if (!corr) {
      branches({ site, geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, sides, lamps,
        fitted: !!lining && !big, kept }, taps)
    }
    if (corr) {
      for (const part of room.parts || []) gridBox(partAt(part))
    }
    if (corr) {
      for (const mount of room.mounts || []) gridBox({ ...mount, cx: mount.x, cz: mount.z, id: mount.cell })
    }
    // structure you can count: a pressure frame every eight metres, numbered from the stern
    if (room.main) {
      const alongX = room.along === 'x'
      const long = alongX ? fullWidth : fullDepth
      const base = (alongX ? room.cx : room.cz) * CELL
      for (let index = 8; index < long - 3; index += 8) {
        if (!doors.some(door => {
          const along = alongX ? (door.from[0] - room.cx + .5) * CELL : (door.from[2] - room.cz + .5) * CELL
          return Math.abs(along - index) < 1.1 && (alongX ? door.from[0] === door.to[0] : door.from[2] === door.to[2])
        }) && !signs.some(sign => index + .2 > sign[alongX ? 0 : 2] && index - .2 < sign[alongX ? 3 : 5])) {
          geo.push()
          alongX ? geo.move(index, 0, fullDepth / 2) : geo.move(fullWidth / 2, 0, index).rotY(Math.PI / 2)
          const deep = 2 - thick
          geo.set(PANEL, codeTint(district.color), { rust: .95 })
          const hid = service
            ? service[1] === '0' ? -1 : 1
            : 0 /* the leg on the side of the passage stands before that wall */
          for (const side of [-1, 1]) {
            const depth = side === hid ? -side * HALF_WIDE : 0
            geo.slab(-.16, 0, (side > 0 ? deep - .14 : -deep) + depth, .16, fullHeight,
              (side > 0 ? deep : -deep + .14) + depth, .03)
            geo.push().move(0, fullHeight - .2, side * (deep - .2) + depth).rotX(side * .785)
            geo.box(0, 0, 0, .32, .12, .62, .03)
            geo.pop()
          }
          geo.slab(-.16, fullHeight - .16, -deep, .16, fullHeight, deep, .03)
          for (const side of [-1, 1]) {
            geo.push().move(0, 1.62, side * (deep - .142) + (side === hid ? -side * HALF_WIDE : 0))
            if (side > 0) geo.rotY(Math.PI)
            text(geo, 'FR' + (base + index), 0, 0, 0, .1, [.5, .34, .04], { ink: 1, pad: .1 })
            geo.pop()
          }
          geo.pop()
        }
      }
      const at = ([side, u]) => {
        const [wallX, wallZ, frontAngle] = frames[side]
        return alongX ? wallX + Math.cos(frontAngle) * u : wallZ - Math.sin(frontAngle) * u
      }
      let first = null
      const free = slots.findIndex(([side, u]) => {
        const [wallX, wallZ, frontAngle] = frames[side]
        return (alongX ? side[0] === 'z' : side[0] === 'x') &&
          !nearFrame([wallX + Math.cos(frontAngle) * u, 0, wallZ - Math.sin(frontAngle) * u], 1.45)
      })
      if (free >= 0 && condName !== 'foul') {
        const [side, u] = first = slots.splice(free, 1)[0]
        inWall(side, () => {
          geo.push().move(u, 0, thick + .035)
          const me = geo.point([0, 0, 0])
          site.plan = nearby(geo, room)
          PROPS.directory(site, text)
          text(geo, sectionName(sx, room.cy, sz), 0, 2.225, .056, .13, district.color, { width: 2.3, lamp: 1,
            ink: live || !cut && condName === 'kept' ? 2 : 0 })
          geo.pop()
        })
        // on the other wall, as nearly opposite as there is space
        const near = doors.some(door =>
          [door.from, door.to].some(item => ['lift', 'stairs', 'station'].includes(roomAt(...item)?.type))
        )
        const ok = !near && chanceOf('second wall', room.seed) > .3 ? [] : slots.filter(([side, u]) => {
          const [wallX, wallZ, frontAngle] = frames[side]
          return (alongX ? side[0] === 'z' : side[0] === 'x') && side !== first?.[0] &&
            !nearFrame([wallX + Math.cos(frontAngle) * u, 0, wallZ - Math.sin(frontAngle) * u], 1.45)
        }).sort((a, b) => first ? Math.abs(at(a) - at(first)) - Math.abs(at(b) - at(first)) : 0)
        if (ok.length) {
          const [side, u] = slots.splice(slots.indexOf(ok[0]), 1)[0]
          inWall(side, () => {
            geo.push().move(u, 0, thick + .035)
            mapsAt.push(geo.point([0, 0, 0]))
            shipMap(site, room)
            geo.pop()
          })
        }
      }
    }
    if (corr && burstIn(room, condName, wet)) leak()
    const st5 = diceFor('street', room.seed)
    if (corr) {
      for (const item of [...slots, ...nooks]) {
        if (item[2] === 'burst') continue
        const [side, u] = item
        if (condName !== 'foul' && !room.nest && !wet && st5.chance(room.main ? .62 : .5)) {
          inWall(side, () => {
            const pos = geo.point([u, 0, thick])
            const onward = room.along === 'x' ? pos[0] : pos[2]
            if (room.main && Math.abs(onward - Math.round(onward / 8) * 8) < 1 || uses.some(use =>
              Math.hypot(use.pos[0] - pos[0], use.pos[2] - pos[2]) < (use.type === 'plan' ? 1.75 : 1.5)
            ) || mapsAt.some(other =>
              Math.hypot(other[0] - pos[0], other[2] - pos[2]) < 1.75
            )) {
              return
            }
            item[2] = 1
            site.rods = room.cy === 0 && numberOf('fishing rods', room.seed) % 3 === 0
            site.addr = address(sx, room.cy, sz)
            site.busy = plates.some(([other, length]) => Math.hypot(other[0] - pos[0], other[2] - pos[2]) < length)
            geo.push().move(u, 0, thick)
            along.push(pos)
            street(site, diceFor('street window', room.seed, onward * 10 | 0, side.charCodeAt(1)),
              room.street ? beyond(side, pos) || room.street.group : districtOf(sx, room.cy, sz))
            geo.pop()
          })
        }
      }
    }
    if (corr) {
      for (const [side, u, taken] of slots) {
        if (!taken && roomDice.chance(.16) && flow.has('water')) {
          inWall(side, () => {
            along.push(geo.point([u, 0, thick]))
            geo.push().move(u, 0, thick)
            site.street = 1
            roomDice.pick([() => pipe(site, [[-.6, 0, .1], [-.6, fullHeight, .1]], .06), () =>
              valve(site, 0, 1.3, .12)])()
            site.street = 0
            geo.pop()
          })
        }
      }
    }
    if (corr) pinUp()
    // centre pieces, kept off the straight line between doors where possible
    // a string of small lamps
    if (home) {
      const alongX = fullWidth >= fullDepth
      const half = (alongX ? fullWidth : fullDepth) / 2 - .5
      const y = fullHeight - .16
      const place = item =>
        alongX
          ? [fullWidth / 2 + item * half, y, fullDepth / 2 + Math.sin(item * 3) * .5]
          : [fullWidth / 2 + Math.sin(item * 3) * .5, y, fullDepth / 2 + item * half]
      if (Math.min(fullWidth, fullDepth) < 8) {
        rug({ geo, dice: diceFor('rug', room.seed) }, fullWidth / 2, fullDepth / 2, alongX ? 2.4 : 1.3,
          alongX ? 1.3 : 2.4, [.6, .28, .16])
      }
      for (let i = 0; i < 4; i++) {
        const start = place(-1 + i / 2)
        const end = place(-.5 + i / 2)
        const middle = place(-.75 + i / 2)
        cable(site, start, end, .16, .005, [1, 1, 1], 9)
        geo.solid = false
        for (const [pos, height] of [[start, .03], [middle, .19]]) {
          geo.set(LAMP, [[1, .6, .25], [1, .8, .5]][i & 1], { variant: 1 }).blob(pos[0], y - height, pos[2], .024, .034,
            .024, 9, 0)
        }
        geo.solid = true
      }
      site.lamp([fullWidth / 2, fullHeight - .5, fullDepth / 2], [1.1, .62, .28], 1, 7.5)
    }
    if (middle && fullWidth >= 8 && fullDepth >= 8 && !room.den && !room.nest && !room.sealed) {
      // everybody in the pews faces the lights
      const alongX = fullWidth >= fullDepth
      const savedDice = geo.dice
      const pewDice = diceFor('pews', room.seed)
      const long = alongX ? fullWidth : fullDepth
      const across = alongX ? fullDepth : fullWidth
      const dice = site.dice
      const altar = slots.find(slot => slot[2] === 'candles')
      const slot = slots.find(slot => slot[2] === 'board')
      geo.dice = site.dice = pewDice
      geo.push().move(fullWidth / 2, 0, fullDepth / 2)
      if (!alongX) geo.rotY(Math.PI / 2)
      ;(middle === MIDDLE[vary?.middle ?? room.type] ? middle.bind(MIDDLE) : middle)({ site, geo, dice: pewDice,
        height: fullHeight, farm: vary?.farm, sort: room.sort, stateful: condName !== 'foul', space: room.space,
        out: room.open === 'z0' ? -1 : 1, front: slot
          ? { x0: alongX ? 1 : 0, x1: alongX ? -1 : 2, z0: alongX ? 0 : -1, z1: alongX ? 2 : 1 }[slot[0]] * Math.PI / 2
          : 0, face: altar && altar[0] === (alongX ? 'x1' : 'z0') ? -Math.PI / 2 : Math.PI / 2 }, long / 2 - 2.3,
        across / 2 - 2.4)
      geo.pop()
      geo.dice = savedDice
      site.dice = dice
    }
    // the table everybody ate at, where there is room to walk round it
    if (room.type === 'galley' && Math.min(fullWidth, fullDepth) < 8 && !room.den && !room.nest && !room.sealed) {
      const alongX = fullWidth >= fullDepth
      const colliders = geo.colliders
      const seekSpot = (from, to) =>
        spot(alongX ? fullWidth : fullDepth, alongX ? fullDepth : fullWidth, alongX, colliders, fronts, from, to)
      const wide = seekSpot(1.25, .74)
      const thisSpot = wide || seekSpot(.84, .74)
      if (thisSpot) {
        geo.push().move(alongX ? thisSpot[0] : thisSpot[1], 0, alongX ? thisSpot[1] : thisSpot[0])
        if (!alongX) geo.rotY(Math.PI / 2)
        supper(site, room.seed, !!wide)
        geo.pop()
      }
    }
    const middles = middle ? {} : style[4]
    if (Object.keys(middles).length && fullWidth >= 8 && fullDepth >= 8) {
      const cells = []
      for (let z = 0; z < Math.floor((fullDepth - 3.2) / 4); z++) {
        for (let x = 0; x < Math.floor((fullWidth - 3.2) / 4); x++) {
          cells.push([fullWidth / 2 + (x - (Math.floor((fullWidth - 3.2) / 4) - 1) / 2) * 4,
            fullDepth / 2 + (z - (Math.floor((fullDepth - 3.2) / 4) - 1) / 2) * 4])
        }
      }
      // one container stands open
      const name = roomDice.weighted(middles)
      const home = name === 'containers' ? cells[numberOf('open container', room.seed) % cells.length] : null
      if (name === 'reactor') {
        geo.push().move(fullWidth / 2, 0, fullDepth / 2)
        PROPS.reactor(site, Math.min(fullWidth, fullDepth) / 9)
        geo.pop()
      } else if (name === 'tree') {
        const x = fullWidth / 2 + roomDice.between(-1, 1)
        const z = fullDepth / 2 + roomDice.between(-1, 1)
        tree(x, z, fullHeight)
        if (room.type === 'garden' && condName !== 'foul') yard(site, geo, room, x, z, fullWidth, fullDepth)
      } else if (name === 'engine') {
        const alongX = fullWidth >= fullDepth
        for (let index = -1; index <= 1; index += 2) {
          if (Math.min(fullWidth, fullDepth) >= 14 || index < 0) {
            geo.push().move(fullWidth / 2, 0, fullDepth / 2)
            if (!alongX) geo.rotY(1.5708)
            geo.move(0, 0, Math.min(fullWidth, fullDepth) >= 14 ? index * 2.6 : 0)
            const length = Math.max(3, Math.max(fullWidth, fullDepth) - 6.5)
            const radius = big ? 1.5 : Math.min(1, (Math.min(fullWidth, fullDepth) - 5) / 3)
            PROPS.engine(site, length, radius)
            const savedDice = geo.dice
            const dice = site.dice
            geo.dice = site.dice = diceFor('engine room', room.seed)
            engineroom({ site, geo, dice: site.dice, height: fullHeight }, length, radius, index < 0)
            geo.dice = savedDice
            site.dice = dice
            geo.pop()
          }
        }
      } else {
        for (const at of name === 'holo' ? [[fullWidth / 2, fullDepth / 2]] : cells) {
          const [x, z] = at
          if (name === 'holo' || at === home || roomDice.chance(big ? .85 : .6) || room.pump || name === 'replicator') {
            geo.push().move(x, 0, z).rotY(roomDice.whole(0, 3) * 1.5708 + roomDice.between(-.06, .06))
            if (name === 'hydro2') {
              PROPS.hydro({ ...site })
            } else if (name === 'sofa') {
              PROPS.sofa(site)
            } else if (name === 'crates' || name === 'rack' || PIECES[name]) {
              geo.move(0, 0, -(PIECES[name]?.size[2] / 2 || .4)), fit(PROPS, name)(site)
            } else {
              fit(PROPS, name)(site, at === home)
            }
            geo.pop()
          }
        }
      }
    }
    // low pendants under a high ceiling, and the name in letters a metre tall
    if (big && (room.type === 'mess' || room.type === 'library')) {
      const col = LAMPCOL[style[2][0]]
      for (let z = 4; z < fullDepth - 2; z += 4) {
        for (let x = 4; x < fullWidth - 2; x += 4) {
          const y = 3 + roomDice.between(-.05, .05)
          const variant = site.lampState(.7)
          const lean = roomDice.chance(.12) ? roomDice.between(-.3, .3) : 0
          geo.solid = false
          geo.set(STEEL, [.6, .6, .6], { rust: .6 }).cyl([x, y + .3, z], [x + lean, fullHeight, z], .012, .012, 6,
            false)
          geo.set(PANEL, accent, { rust: .6 }).lathe(x, y, z, [[.42, 0], [.4, .05], [.14, .24], [.05, .32], [0, .32]],
            26)
          geo.set(PANEL, [1.1, 1.05, .95], { rust: .2 }).lathe(x, y - .004, z, [[0, .24], [.12, .23], [.39, .04], [.42,
            0]], 26)
          geo.set(LAMP, variant ? col : [.09, .085, .08], { variant }).blob(x, y + .1, z, .07, .08, .07, 12, 0)
          geo.solid = true
          if ((x + z) % 8 === 0) site.lamp([x, y - .12, z], col.map(v => v * 1.6), variant, 9)
        }
      }
      const long = fullWidth >= fullDepth ? ['z0', 'z1'] : ['x0', 'x1']
      for (const side of long) {
        inWall(side, len => {
          text(geo, ROOMNAME[room.type], len / 2, 6.9, thick + .1, 1, wallTint.map(v => v * .45), { width: 7 })
          geo.solid = false
          for (let u = 3; u < len - 2; u += 4) {
            if (!roomDice.chance(.25) && Math.abs(u - len / 2) > 4.2) {
              const height = roomDice.between(2.2, 3)
              const tint = roomDice.chance(.5) ? district.color.map(v => .15 + v * 2) : [.8, .74, .6]
              geo.set(FABRIC, tint, { rust: 0 })
              for (let i = 0; i < 6; i++) {
                geo.slab(u - .6 + i * .2, 7.4 - height + roomDice.between(0, .25), thick + .12 + (i % 2) * .03,
                  u - .4 + i * .2, 7.4, thick + .135 + (i % 2) * .03, .004)
              }
              geo.set(STEEL, [1, 1, 1]).cyl([u - .7, 7.42, thick + .14], [u + .7, 7.42, thick + .14], .02, .02, 8)
            }
          }
          geo.solid = true
        })
      }
    }
    const often = room.type === 'garden' || room.type === 'machinehall' ? .85 : lit < .12 ? .1 : .62
    if (big || corr) {
      const step = big ? 6 : 5
      for (let z = Math.min(fullDepth / 2, step / 2); z < fullDepth; z += step) {
        for (let x = Math.min(fullWidth / 2, step / 2); x < fullWidth; x += step) {
          ceilingLamp(Math.min(x, fullWidth - 1), Math.min(z, fullDepth - 1), often)
        }
      }
    } // the floor says how many there can be at the most. Each room has its own number up to that, and fewer are not made stronger: dark corners belong to it
    else {
      const alongX = fullWidth >= fullDepth
      const [long, across] = alongX ? [fullWidth, fullDepth] : [fullDepth, fullWidth]
      const [along0, across0] = lampGrid(long, across, fullHeight)
      const [count, rows] = lampGrid(long, across, fullHeight, lampShare(room))
      const strength = Math.min(1.7, Math.max(1, (long * across / along0 / across0 / 16) ** .7))
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < count; i++) {
          const u = long * (i + .5) / count
          const v = across * (j + .5) / rows
          const [x, z] = clear(alongX ? u : v, alongX ? v : u, alongX)
          ceilingLamp(x, z, often, undefined, strength)
        }
      }
    }
    debris()
    grow(1)
  }
  function debris() {
    const count = Math.round(fullWidth * fullDepth * .45 * cond.debris)
    geo.solid = false
    for (let i = 0; i < count; i++) { // rubble collects along the walls
      const roll = roomDice.random()
      const x = roll < .35
        ? thick + roomDice.between(.05, .4)
        : roll < .7
        ? fullWidth - thick - roomDice.between(.05, .4)
        : roomDice.between(thick, fullWidth - thick)
      const z = roll < .7
        ? roomDice.between(thick, fullDepth - thick)
        : roomDice.chance(.5)
        ? thick + roomDice.between(.05, .4)
        : fullDepth - thick - roomDice.between(.05, .4)
      geo.push().move(x, 0, z).rotY(roomDice.between(0, 6.3))
      const kind = roomDice.whole(0, 7)
      const width = roomDice.between(.03, .13)
      if (kind < 2) {
        geo.set(PANEL, wallTint, { rust: 1 }).rotX(roomDice.between(-.12, .12)).box(0, .01, 0, width * 2.4, .012,
          width * 1.6, .003)
      } else if (kind === 2) {
        geo.set(STEEL, [1, .9, .8], { rust: 1 }).cyl([-width * 2, .015, 0], [width * 2, .015, 0], .014, .014, 8)
      } else if (kind < 5) {
        geo.set(DIRT, [1, 1, 1], { grow: .8 }).blob(0, 0, 0, width, width * .5, width * .8, 7, .3, true)
      } else if (kind === 5) {
        geo.set(PAPER, [1, .95, .8], { variant: roomDice.whole(0, 2) }).box(0, .004, 0, .21, .003, .29, .001)
      } else if (kind === 6) {
        geo.set(RUBBER, [1, 1, 1]).tube(
          curve([[0, .012, 0], [.2, .012, roomDice.between(-.2, .2)], [.45, .012, roomDice.between(-.3, .3)], [.8, .012,
            roomDice.between(-.4, .4)]], 9),
          .012,
          5
        )
      } else {
        geo.set(STEEL, [1.3, 1.2, 1.1], { rust: .7 }).cyl([0, 0, 0], [0, .012, 0], .015, .013, 6)
      }
      geo.pop()
    }
    geo.solid = true
  }

  if (room.height === 1 && room.type !== 'ladder' && !duct && !isTram) {
    cobwebs({ geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, condName })
  }

  // before anything is hung on the walls
  const { eggs, spots, brood } = nest({ geo, room, width: fullWidth, depth: fullDepth, thick, crossing, sides, inWall,
    plant, surfs, none: room.type === 'ladder' || duct || isTram })

  // a welder does not climb about on the signs
  const gone = tears.slice()
  {
    const whole = tears.filter(tear =>
      !plates.some(([other, length]) => Math.hypot(other[0] - tear.pos[0], other[2] - tear.pos[2]) < length + .1) &&
      !uses.some(use => Math.hypot(use.pos[0] - tear.pos[0], use.pos[2] - tear.pos[2]) < 1.3)
    )
    tears.length = 0
    tears.push(...whole)
  }
  if (!isTram) guides({ site, geo, room, thick, sides, inWall, wet, cond: condName, live })
  if (!duct && !isTram) {
    airways({ site, geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, sides, wet })
  }
  if (!duct && !isTram && room.type !== 'quiet') {
    wallscreens({ nearFrame, site, geo, room, width: fullWidth, depth: fullDepth, thick, inWall, wet, sides,
      cond: condName, tears: gone, uses, hung, maps: mapsAt, plates, slots })
  }
  // now the ribs, but never through a sign, a board, a shelf or anything else that came to hang or stand there
  {
    const kept = []
    const skip = new Set([MATERIAL.LEAF, MATERIAL.FUR, MATERIAL.WATER, MATERIAL.BARK])
    const pos = geo.pos
    const idx = geo.idx
    geo.dice = diceFor('ribs', room.seed)
    geo.solid = true
    const boxes = ribs.map(([matrix, x]) => {
      geo.push()
      geo.matrix = matrix
      const box = geo.aabb(x, 1.3, thick + .035, .1, 2.1, .07)
      geo.pop()
      return box
    })
    if (boxes.length) {
      for (let corner = shell; corner < geo.indexCount; corner += 3) {
        const pipe = pipes.find(pipe => corner >= pipe[0] && corner < pipe[1])
        if (pipe) {
          corner = pipe[1] - 3
          continue
        }
        const cornerA = idx[corner] * 3
        const cornerB = idx[corner + 1] * 3
        const cornerC = idx[corner + 2] * 3
        if (skip.has(geo.mat[idx[corner] * 4])) continue
        for (let index = 0; index < boxes.length; index++) {
          const box = boxes[index]
          if (kept[index]) continue
          let hit = 1
          for (let j = 0; j < 3 && hit; j++) {
            if (Math.max(pos[cornerA + j], pos[cornerB + j], pos[cornerC + j]) < box[j] ||
              Math.min(pos[cornerA + j], pos[cornerB + j], pos[cornerC + j]) > box[j + 3])
            {
              hit = 0
            }
          }
          if (hit) kept[index] = 1
        }
      }
    }
    ribs.forEach(([matrix, x], index) => {
      const box = boxes[index]
      if (kept[index] || signs.some(sign => [0, 1, 2].every(j => sign[j] < box[j + 3] && sign[j + 3] > box[j]))) {
        return
      }
      if (site.keep) {
        geo.push()
        geo.matrix = matrix
        const draw = geo.aabb(x, fullHeight / 2, thick, .1, fullHeight, .3)
        geo.pop()
        if (site.keep.some(to => [0, 1, 2].every(j => to[j] < draw[j + 3] && to[j + 3] > draw[j]))) return
      }
      geo.push()
      geo.matrix = matrix
      geo.set(STEEL, [.75, .73, .7], { rust: .85, grow: .5 }).slab(x - .05, 0, thick - .05, x + .05, fullHeight,
        thick + .09, .018)
      geo.pop()
    })
    geo.ribs = [ribs.length, kept.filter(Boolean).length]
  }
  if (KINDS[room.type].rail && room.height === 1 && Math.max(fullWidth, fullDepth) >= 8 &&
    Math.min(fullWidth, fullDepth) >= 4 && !wet && !room.nest &&
    !room.pump && (condName !== 'foul' || site.mend))
  {
    const dice = diceFor('ceiling rail', room.seed)
    if (site.mend || dice.chance(condName === 'kept' ? .5 : .28)) {
      track = rail({ over: site.mend, job: site.job, tray: site.tray, geo, height: fullHeight, thick, width: fullWidth,
        depth: fullDepth, dice, runs, alongX: room.along ? room.along === 'x' : fullWidth >= fullDepth })
    }
  }
  // a wind-up toy left on the floor
  {
    const toy = KINDS[room.type].toy
    const dice = diceFor('lost toy', room.seed)
    if (toy && !wet && !room.nest && dice.chance(toy)) {
      const kind = dice.chance(.55) ? 'tin' : 'duck'
      site.balls.push({ kind,
        spots: Array.from({ length: 14 },
          () => [thick + .4 + dice.random() * (fullWidth - 2 * thick - .8),
            thick + .4 + dice.random() * (fullDepth - 2 * thick - .8)]), size: dice.random() * 30 })
    }
  }
  if (corr && !duct && Math.max(fullWidth, fullDepth) >= 16 && !wet && !room.nest) {
    const dice = diceFor('red ball', room.seed)
    if (dice.chance(.16)) {
      site.balls.push({ kind: 'red',
        pos: [thick + .5 + dice.random() * (fullWidth - 2 * thick - 1), 0,
          thick + .5 + dice.random() * (fullDepth - 2 * thick - 1)], seed: dice.random() * 30 })
    }
  }
  const hatches = duct || isTram || room.type === 'quiet'
    ? []
    : homes({ nearFrame, service: service ? [service, ways[0]] : back || ['z0', []], site, geo, room, width: fullWidth,
      depth: fullDepth, thick, sides, crossing, inWall, wet, cond: condName, live, tears: gone, uses, floors, uvo,
      grow: patchy && (() => 1) })
  if (!duct && !isTram) {
    leaks({ site, geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, corr, wet, cond: condName,
      meets, crossing, floors, uvo, grow: patchy && (() => 1) })
  }

  // ---- loot & hints --------------------------------------------------------------------------
  const dice = diceFor('loot', room.seed) // own stream: loot must not depend on graphics quality
  const items = []
  const table = { ...KINDS[room.type].loot || { fuse: 1, filter: 1, coil: 1, gasket: 1, battery: 1, can: 1, note: 1 } }
  if (!corr) {
    for (const [key, v] of Object.entries(NEARBY[room.beside] || {})) {
      table[key] = (table[key] || 0) + v
    }
  }
  dice.shuffle(surfs)
  for (const surf of surfs.slice(0, 5)) {
    if (dice.chance(.42)) {
      items.push({ kind: dice.weighted(table), pos: surf, number: items.length, seed: dice.whole(0, 1e6) })
    }
  }
  const put = (kind, scale) => {
    const surf = surfs[surfs.length - 1 - scale % surfs.length]
    if (surf) {
      items.push({ kind, pos: [surf[0] + scale * .16, surf[1], surf[2]], number: 90 + scale,
        seed: numberOf('stash', room.seed, scale) % 1e6 })
    }
  }
  if (room.type === 'armory' && surfs.length) {
    put(dice.weighted({ colt: 3, beretta: 4, mac: 2, mp7: 2 }), 0)
    put('rounds', 1)
    if (dice.chance(.5)) put('rounds', 2)
    if (chanceOf('drum', room.seed) < .2) put('drum', 3)
  }
  if (room.nest && surfs.length) {
    put(dice.chance(.3) ? dice.pick(['mac', 'mp7']) : 'rounds', 0)
    put('rounds', 1)
    put(dice.pick(['fuse', 'fuse', 'coil', 'filter']), 2)
    put(dice.pick(['meds', 'fuse', 'battery']), 3)
  }
  if (room.sealed) {
    if (!surfs.length) surfs.push(geo.point([crossing[0][0], .02, crossing[0][1]]))
    put(dice.pick(['fuse', 'fuse', 'coil', 'filter', 'gasket']), 0)
    put(dice.pick(['meds', 'rounds', 'can', 'battery']), 1)
    put(dice.pick(['fuse', 'can', 'meds', 'note']), 2)
  }
  // lost in the silt, out of sight until the water is gone
  if (wet && !corr) {
    for (let i = 0; i < (tide > .5 ? 3 : 2); i++) {
      if (dice.chance(tide > .5 ? .7 : .5)) {
        for (let index = 0; index < 12; index++) {
          const x = dice.between(thick + .6, fullWidth - thick - .6)
          const z = dice.between(thick + .6, fullDepth - thick - .6)
          const place = geo.point([x, 0, z])
          const colliders = geo.colliders
          let hit = false
          for (let index = 0; index < colliders.length && !hit; index += 6) {
            hit = place[0] > colliders[index] - .2 && place[0] < colliders[index + 3] + .2 &&
              place[2] > colliders[index + 2] - .2 && place[2] < colliders[index + 5] + .2 &&
              colliders[index + 4] > .05 && colliders[index + 1] < 1
          }
          if (!hit) {
            items.push({ kind: dice.weighted({ fuse: 3, coil: 2, filter: 2, can: 3, rounds: 1, meds: 1, battery: 2 }),
              pos: [x, .015, z], number: 70 + i, seed: dice.whole(0, 1e6) })
            break
          }
        }
      }
    }
  }
  // a page of somebody's diary
  if (room.page >= 0) {
    items.push({ kind: 'note',
      pos: surfs[0] ? [surfs[0][0], surfs[0][1], surfs[0][2] + .08] : geo.point([crossing[0][0], .02, crossing[0][1]]),
      number: 95, seed: 5e6 + room.page })
  }
  if (surfs.length &&
    (room.page === 0 ||
      TAPED.has(room.type) && chanceOf('taped', room.seed) < .07))
  {
    const surf = surfs[surfs.length >> 1]
    items.push({ kind: 'tape', pos: [surf[0] + .1, surf[1], surf[2] - .06], number: 94,
      seed: numberOf('tape', room.seed) % 1e6 })
  }
  if (surfs.length && (room.type === 'hydro' || SEEDED.has(room.type) && chanceOf('seeds', room.seed) < .1)) {
    const surf = surfs[0]
    items.push({ kind: 'seeds', pos: [surf[0] - .11, surf[1], surf[2] + .05], number: 100,
      seed: numberOf('which seeds', room.seed) % 1e6 })
  }
  stash.forEach(([pos, shut, sure], i) => {
    const dice = diceFor('food', room.seed, i)
    if (shut >= 0 && dice.chance(sure ? 1 : .38)) {
      items.push({
        kind: dice.weighted(sure
          ? { rounds: 3, meds: 2, battery: 3, fuse: 2, can: 1, choc: 1 }
          : dice.chance(.45)
          ? { choc: 3, crisp: 2, battery: 2, rounds: 2, note: 1, pills: .6, booze: .5 }
          : table),
        pos,
        number: 200 + i,
        seed: dice.whole(0, 1e6),
        shut
      })
    }
  })
  const first = room.first && room.type !== 'armory'
  if (first || KINDS[room.type].crowbar && !wet && chanceOf('crowbar', room.seed) < .09) {
    items.push({ kind: 'crowbar', pos: surfs[1] || geo.point([crossing[0][0], .02, crossing[0][1]]), number: 97,
      seed: numberOf('which crowbar', room.seed) % 1e6 })
  }
  if (surfs.length &&
    (room.type === 'armory' && (room.first || chanceOf('cupboard front', room.seed) < .5) ||
      KINDS[room.type].tracker && chanceOf('cupboard front', room.seed) < .05))
  {
    const surf = surfs[surfs.length - 1]
    items.push({ kind: 'tracker', pos: [surf[0] - .3, surf[1], surf[2]], number: 98, seed: 1 })
  }
  // a figure with a nodding head (game/record.js)
  if (surfs.length && chanceOf('bobble', room.seed) < (NODDERS.has(room.type) ? .075 : .02)) {
    const pick = stash.findIndex(item => item[1] >= 0)
    const hidden = pick >= 0 && chanceOf('hidden bobble', room.seed) < .4 ? stash[pick][0] : null
    const surf = surfs[Math.min(5, surfs.length - 1)]
    items.push({ kind: 'bobble', pos: hidden || [surf[0] - .13, surf[1], surf[2] - .04], number: 101,
      seed: numberOf('which bobble', room.seed) % 1e6, ...(hidden ? { shut: stash[pick][1] } : {}) })
  }
  // its last visitor carried a bag
  if (room.lair) {
    for (const [index, kind] of ['rounds', 'meds', 'battery'].entries()) {
      items.push({ kind, pos: geo.point([6.2 + index * .75, .02, fullDepth / 2 + (index & 1 ? .12 : -.1)]),
        number: 90 + index, seed: numberOf('last bag', room.seed, index) % 1e6 })
    }
  }
  // still warm
  if (surfs.length > 1 && chanceOf('mug', room.seed) < .035) {
    items.push({ kind: 'mug', pos: surfs[surfs.length - 1], number: 99, seed: 1 })
  }

  if (patchy || rusty) {
    dampen()
    even(floor0, thing0, true)
    even(thing0, geo.vertexCount, false)
  }
  if (coldRoom(room)) frost(geo, fullHeight, fullWidth, fullDepth, thick)
  return finish()

  function finish() {
    // voxelise: solid block, carve the interior and openings, then stamp every solid primitive
    const cellsX = fullWidth / VOX
    const cellsY = room.height * DECK / VOX
    const count = fullDepth / VOX
    const vox = new Uint8Array(cellsX * cellsY * count * 4)
    const rgb = LAYER_RGB[style[1]].map((v, i) => v * (duo ? duo[0][i] * .35 + duo[1][i] * .65 : wallTint[i]))
    const floorColor = laid
      ? LAYER_RGB[laid[0]].map((v, i) => v * laid[1][i])
      : lining?.floor && !wet && (style[0] === PANEL || style[0] === TREAD) && !big
      ? LAYER_RGB[lining.floor[0]].map((v, i) => v * lining.floor[1][i])
      : LAYER_RGB[style[0]]
    const fill = (box, rgb, alpha) => {
      const low = [0, 1, 2].map(i => Math.max(0, Math.round(box[i] / VOX - .15)))
      const edge = [cellsX, cellsY, count].map((normal, i) =>
        Math.min(normal, Math.max(low[i] + (alpha ? 1 : 0), Math.round(box[i + 3] / VOX + .15)))
      )
      for (let z = low[2]; z < edge[2]; z++) {
        for (let y = low[1]; y < edge[1]; y++) {
          for (let x = low[0]; x < edge[0]; x++) {
            const other = ((z * cellsY + y) * cellsX + x) * 4
            vox[other] = Math.min(255, rgb[0] * 255)
            vox[other + 1] = Math.min(255, rgb[1] * 255)
            vox[other + 2] = Math.min(255, rgb[2] * 255)
            vox[other + 3] = alpha
          }
        }
      }
    }
    if (isTram) {
      fill([0, 0, 0, fullWidth, 9, fullDepth], [0, 0, 0], 0)
      fill([2.5, 0, 0, 17.5, .2, fullDepth], [.2, .2, .2], 255)
    } else {
      // bottom voxel layer is the floor
      fill([0, 0, 0, fullWidth, room.height * DECK, fullDepth], rgb, 255)
      fill([thick, VOX, thick, fullWidth - thick, fullHeight, fullDepth - thick], [0, 0, 0], 0)
      for (let z = 0; z < count; z++) {
        for (let x = 0; x < cellsX; x++) {
          const other = z * cellsY * cellsX * 4 + x * 4
          vox[other] = floorColor[0] * 255
          vox[other + 1] = floorColor[1] * 255
          vox[other + 2] = floorColor[2] * 255
        }
      }
      if (isLadder) {
        if (room.up) fill([hole[0], 2, hole[1], hole[2], 9, hole[3]], [0, 0, 0], 0)
        if (room.down) fill([hole[0], 0, hole[1], hole[2], .3, hole[3]], [0, 0, 0], 0)
      }
      const saved = geo.solids
      geo.solids = []
      const wasS = geo.solid
      geo.solid = true
      for (const side in sides) {
        inWall(side, () => {
          for (const hole of sides[side]) {
            const others = geo.aabb(hole.along, ((hole.y0 || VOX) + hole.height) / 2 + .1, thick / 2, hole.width,
              hole.height - (hole.y0 || VOX) + .1, thick + .3)
            fill(others, [0, 0, 0], 0)
          }
        })
      }
      geo.solids = saved
      geo.solid = wasS
    }
    const solids = geo.solids
    for (let i = 0; i < solids.length; i += 10) {
      const lines = LAYER_RGB[solids[i + 9]]
      const tint = [solids[i + 6], solids[i + 7], solids[i + 8]]
      const ext = Math.min(solids[i + 3] - solids[i], solids[i + 4] - solids[i + 1], solids[i + 5] - solids[i + 2])
      if (ext < .1) continue
      fill(solids.slice(i, i + 6), lines.map((v, index) => Math.min(1, v * tint[index])), 255)
    }
    const skin = wet
      ? waterGeo({ seed: room.seed, cond: condName, size: [fullWidth, fullHeight, fullDepth], thick }, geo.low)
      : null
    const frag = geo.shards()
    return {
      stood,
      gratings: grates,
      mapsAt,
      prints,
      ribs: geo.ribs,
      frag,
      made: geo.made,
      parts,
      crates,
      panes,
      turns: turns.map(turn => ({ geo: geo.cut(...turn), pos: turn[4], axis: turn[5], look: turn[6] })),
      skin,
      id: room.id,
      cond: condName,
      live: raw,
      hatches,
      tears,
      pots,
      airs: site.airs,
      tubes: site.tubes,
      holds: site.holds,
      drips: site.drips,
      hush: laid ? laid[0] : 0,
      geo: geo.finish(),
      origin: org,
      size: [fullWidth, fullHeight, fullDepth],
      dims: [cellsX, cellsY, count],
      vox,
      colliders: new Float32Array(geo.colliders),
      rounds: geo.rounds(),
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
      pool: site.pool,
      dome: site.dome,
      perch: site.perch,
      balls: site.balls,
      holes,
      thick,
      doors,
      facade: room.open && !room.space && !isTram
    }
  }
}
