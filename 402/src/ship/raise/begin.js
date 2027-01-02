// The beginning of a room: its dice, its look, and what it collects while it is built.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { Dice, diceFor } from '../../lib/chance.js'
import { supplied } from '../../plan/manifest.js'
import { KINDS } from '../../rooms/index.js'
import { CELL, DECK, secX, secZ, field } from '../core.js'
import { MATERIAL, Geo } from '../geo.js'
import { MIDDLE } from '../middle.js'
import { carries } from '../pipes.js'
import { moodOf, conditionOf, COND, DISTRICTS, lookOf, levelAt, wetRoom, districtOf } from '../plan.js'
import { siteOf } from './site.js'
import { spaceOf } from './space.js'
import { variantOf, CROPS } from '../variants.js'
import { liningOf } from '../walls.js'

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
  const raw = live
  const [spilt, home, power] = whatIsKnown(live)
  live = power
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
  // worn by hands and feet: a busy room twice as much as one nobody had much to do in
  const usedTo = used => .55 + .9 * used
  const canvas = COND[condName]
  const cond = !told || home || room.nest
    ? { ...canvas, grime: canvas.grime * usedTo(corr ? .8 : .5), damp: canvas.wet * .5 }
    : { ...canvas, grime: canvas.grime * usedTo(told.used), damp: told.damp, rust: canvas.rust * (.75 + .5 * told.rust),
      grow: canvas.grow * (.7 + .8 * told.growth), plants: canvas.plants * (.7 + .8 * told.growth),
      wet: canvas.wet * (.7 + .7 * told.damp) }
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
  const thick = thicknessOf(room)
  const fullHeight = heightOf(room, roomDice)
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
  const wallTint = tintOf(room, lining, district, roomDice)
  const lit = roomDice.random()

  Object.assign(build, {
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
    spilt
  })
  Object.assign(build, siteOf(build))
  return Object.assign(build, spaceOf(build))
}

// how much of the room its walls take, on each side
function thicknessOf(room) {
  return room.type === 'duct'
    ? .5
    : room.air
    ? room.big ? .5 : .8
    : room.main
    ? .42
    : room.type === 'corridor'
    ? .6
    : room.type === 'ladder'
    ? .5
    : .2
}

function heightOf(room, dice) {
  return room.type === 'duct'
    ? room.big ? 3.05 : 1.5
    : room.type === 'fanroom'
    ? 3.7
    : room.height > 1
    ? room.height * DECK - .7
    : room.main
    ? 3.35
    : room.type === 'corridor'
    ? 3.15
    : room.type === 'ladder' || room.type === 'stairs'
    ? DECK
    : dice.pick([3.1, 3.4, 3.7])
}

function tintOf(room, lining, district, dice) {
  return lining
    ? (dice.random(), dice.random(), lining.tint)
    : room.type === 'hearth'
    ? [.78, .46, .28]
    : room.type === 'freezer'
    ? [1.05, 1.15, 1.22]
    : room.type === 'medbay' || room.type === 'washroom'
    ? [1, 1, 1]
    : dice.chance(room.type === 'corridor' ? 1 : .8)
    ? district.walls[room.type === 'corridor' ? 0 : dice.whole(0, 1)]
    : dice.pick(TINTS)
}

// `live` says whether there is power. It is a text when there is more to say: 'x:' he broke the fish tank, then either
// true or false, or the cabin he lives in with what he has collected
function whatIsKnown(live) {
  const spilt = typeof live === 'string' && live.startsWith('x:')
  if (spilt) live = { true: true, false: false }[live.slice(2)] ?? live.slice(2)
  const home = typeof live === 'string' ? live.split(':').slice(1).map(Number) : null
  return [spilt, home, !!live]
}
