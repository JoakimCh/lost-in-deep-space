// Furniture along the walls: which piece goes where, and what is put in the places that are left.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor, chanceOf } from '../../lib/chance.js'
import { neverIn } from '../../rooms/index.js'
import { cabinOf } from '../cabin.js'
import { corners } from '../corner.js'
import { Geo } from '../geo.js'
import { fit } from '../made.js'
import { homeWall } from '../middle.js'
import { PIECES } from '../pieces.js'
import { PROPS } from '../props.js'
import { burst, burstIn } from '../steam.js'
import { street } from '../street.js'
import { HUNG, ownDice } from './common.js'
import { near, tap } from './kit.js'
import { stand, against } from './stand.js'

const NOTHING_LENT = neverIn('lent')

// these reach far into the room: in a narrow one never two face to face
const DEEP = { medbed: 'cabinet', scanner: 'cabinet', terminal: 'shelf', console: 'rack', typist: 'bookshelf' }

// one of a kind: where one hangs already, something else is chosen
const ONCE = new Set(['single', 'recycler', 'winder', 'treadmill', 'bicycle', 'kit', 'weights', 'organ', 'wishes',
  'dressings', 'cooler', 'hamper', 'loo', 'mugs', 'nookbooks', 'letters', 'warden', 'planner', 'pegs', 'bottles',
  'ironing', 'nook', 'fumehood', 'incubator', 'cubbies', 'nature', 'gallery', 'frames', 'plates', 'trolley', 'tub',
  'vanity', 'airbox', 'printer', 'scanner', 'fridge', 'aquawall', 'bones', 'xray', 'piano', 'bar', 'telly', 'fishbowl',
  ...Object.keys(PIECES).filter(normal => PIECES[normal].once)])

// What stands in this room already. One tank to a room, of either sort
const TANK = ['aquawall', 'fishbowl']
const has = (slots, name) =>
  slots.some(slot =>
    slot[2] === name || name === 'single' && slot[2] === 'sleeper' || TANK.includes(name) && TANK.includes(slot[2])
  )

export function alongWalls(build) {
  const { room, home, roomDice, geo, vary, style, corr, big, condName, wet, site, slots } = build
  const wishes = style[3]
  const any = Object.keys(wishes).length > 0
  const mine = room.type === 'quarters' && !room.start && !room.den && !room.nest && !vary?.wall
    ? cabinOf(room.seed, diceFor('cabin', room.seed), room.comfort)
    : null
  if (!corr && burstIn(room, condName, wet)) leakingWall(build)
  // Something from next door has found its way in here: gumboots beside the grow bays, gas bottles beside the
  // machines (room.beside, src/plan/streets.js). In the place the dice leave empty
  const lent = room.beside && !corr && !room.den && !room.nest && !room.start && !home && !wet &&
    condName !== 'foul' && !NOTHING_LENT.has(room.type) &&
    chanceOf('closed', room.seed) < .55
  const blank = home && new Geo(roomDice)
  // the wall he has made his own
  let settled = false
  const settle = (side, u) => {
    settled = true
    against(build, side, u, () => ownDice(build, diceFor('home wall', room.seed), () => homeWall(site, home)))
  }
  let placed = 0
  for (const slot of any ? slots : []) {
    // a place left empty, but never two beside each other
    if (!roomDice.chance(placed < 1 || room.den ? 1 : .82) &&
      !slots.some(other => other[4] && other[0] === slot[0] && Math.abs(other[1] - slot[1]) < 5))
    {
      slot[4] = 1
      continue
    }
    const [side, u] = slot
    let name = wish(build, wishes, slot, placed, mine)
    if (home && placed && !settled && !['bunk', 'sofa', 'single', 'sleeper'].includes(name) &&
      (name !== 'hobby' || slots.length < 3))
    {
      settle(side, u)
      // what stood there is still drawn, into nothing, so the dice fall the same for the rest
      fit(PROPS, name)({ ...site, geo: blank, lamp() {}, use() {}, surf() {} })
      placed++
      continue
    }
    name = slot[2] = whatFits(build, wishes, slot, placed, name)
    const vertexCount = geo.vertexCount
    if (stand(build, slot, u => against(build, side, u, () => drawPiece(build, name)), !placed)) {
      tap(build, side, slot[1], name, vertexCount)
    } else {
      slot[2] = undefined
    }
    placed++
  }
  if (lent) lentPiece(build)
  // every wall has a door in it: something for the corners, one thing to a corner
  if (any && !slots.length && !corr && !big && !room.den && !room.nest) inCorners(build)
  if (home && !settled) {
    const slot = slots.find(slot => !slot[2])
    if (slot) settle(...slot)
  }
}

// What the dice would like here
function wish(build, wishes, slot, placed, mine) {
  const { room, roomDice, vary, gets, slots } = build
  const [side, u] = slot
  let name = roomDice.weighted(near(build, wishes, side, u))
  for (let index = 0; index < 6 && ONCE.has(name) && has(slots, name); index++) name = roomDice.weighted(wishes)
  if (ONCE.has(name) && has(slots, name)) {
    const choices = Object.keys(wishes)
    name = choices.find(name => !has(slots, name)) || choices.find(key => !ONCE.has(key)) || name
  }
  const cabin = room.type === 'quarters'
  if (cabin && placed === 0) name = vary?.wall?.single ? 'single' : 'bunk'
  if (cabin && placed === 1 && (name === 'bunk' || name === 'sofa')) name = 'lockers'
  if (room.type === 'lab' && placed === 1 && !vary && chanceOf('recycler', room.seed) < .4 && gets('recycler')) {
    name = 'recycler'
  }
  if (mine) name = placed < 5 ? mine[placed] : roomDice.pick(['bookshelf', 'sofa'])
  if (cabin && (name === 'bunk' || name === 'single') && chanceOf('sleeper', room.seed) < .28) name = 'sleeper'
  return name
}

// What a room of this kind cannot do without, and what there is no space for
function whatFits(build, wishes, slot, placed, name) {
  const { room, roomDice, fullWidth, fullDepth, vary, tears, slots } = build
  const [side, u] = slot
  const narrow = Math.min(fullWidth, fullDepth) <= 4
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
      washroom: narrow && slots.length < 4 ? 'loo' : 'toilet'
    })[room.type] || name
  }
  if (room.type === 'washroom' && placed) {
    const loo = slots.some(slot => slot[2] === 'loo')
    if (placed === 1 && !loo) name = roomDice.chance(.5) ? 'sink' : 'vanity'
    if (loo && ['sink', 'vanity', 'toilet'].includes(name)) {
      name = slots.some(slot => slot[2] === 'hamper') ? 'tub' : 'hamper'
    }
  }
  if (room.type === 'workshop' && placed === 1 && !vary && chanceOf('winder', room.seed) < .6) name = 'winder'
  if (room.start && placed === 0) name = 'mypod'
  if (DEEP[name] && narrow && placed &&
    slots.some(([otherSide, otherU, otherName]) =>
      DEEP[otherName] && otherSide !== side &&
      (otherSide[0] !== side[0] || Math.abs((side[0] === 'x' ? fullDepth : fullWidth) - otherU - u) < 2.2)
    ))
  {
    name = DEEP[name]
  }
  if (HUNG.has(name) && tears.some(tear => fromTear(build, tear, side, u) < tear.width / 2 + 1.35)) {
    name = Object.keys(wishes).find(key => !HUNG.has(key) && !slots.some(slot => slot[2] === key)) || 'crates'
  }
  return room.den ? ['bedroll', 'camp', 'drawings', name][placed] : name
}

// how far a place along a wall is from a hole in it
function fromTear(build, tear, side, u) {
  const [wallX, wallZ, turn] = build.frames[side]
  return Math.hypot(tear.pos[0] - wallX - Math.cos(turn) * u, tear.pos[2] - wallZ + Math.sin(turn) * u)
}

function drawPiece(build, name) {
  const { room, geo, big, site } = build
  const shelves = big && name === 'bookshelf'
  fit(PROPS, name)(
    shelves && geo.low
      ? { ...site, far: 1 }
      : name === 'sofa' && room.type === 'observation'
      ? { ...site, use: (kind, pos) => site.use('seat', pos, { what: 'view', facing: [0, 0, 1] }) }
      : site
  )
  for (const y of shelves ? [2.32, 4.64] : []) {
    geo.push().move(0, y, 0)
    PROPS.bookshelf({ ...site, surf() {}, far: 1 })
    geo.pop()
  }
}

// a pipe behind a panel has burst, and what stood there is gone
export function leakingWall(build) {
  const { room, corr, tears, site, slots } = build
  const dice = diceFor('leaking wall', room.seed)
  const free = slots.filter(slot =>
    !slot[2] && !tears.some(tear => fromTear(build, tear, slot[0], slot[1]) < tear.width / 2 + .5)
  )
  if (free.length < (corr ? 1 : 3)) return
  const slot = free[dice.whole(corr ? 0 : 1, free.length - 1)]
  if (ownDice(build, dice, () => stand(build, slot, u => against(build, slot[0], u, () => burst(site, dice))))) {
    corr ? slot[2] = 'burst' : slots.splice(slots.indexOf(slot), 1)
  }
}

function lentPiece(build) {
  const { room, site, slots } = build
  const dice = diceFor('lent wall', room.seed)
  const slot = slots.find(slot => !slot[2])
  if (!slot) return
  slot[2] = 'lent'
  const stands = stand(build, slot, u =>
    against(build, slot[0], u, () => {
      site.street = site.busy = 1
      street(site, dice, room.beside)
      site.street = site.busy = 0
    }), 0)
  if (!stands) slot[2] = undefined
}

function inCorners(build) {
  const { room, site, bits } = build
  const dice = diceFor('corners', room.seed)
  ownDice(build, dice, () => {
    const order = dice.shuffle(bits) || bits
    for (const draw of corners(room.type)) {
      const i = order.findIndex(slot => stand(build, slot, u => against(build, slot[0], u, () => draw(site))))
      if (i >= 0) order.splice(i, 1)
    }
  })
}
