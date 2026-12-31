// Furniture: along the walls, in the corners, in the middle, and the lamps over it.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { numberOf, diceFor, chanceOf } from '../../lib/chance.js'
import { groupOf } from '../../plan/streets.js'
import { neverIn } from '../../rooms/index.js'
import { cabinOf } from '../cabin.js'
import { CELL } from '../core.js'
import { corners } from '../corner.js'
import { HALF_WIDE } from '../crawlway.js'
import { pipe, valve, cable } from '../fittings.js'
import { Geo, MATERIAL } from '../geo.js'
import { engineroom } from '../industry.js'
import { wide } from '../junction.js'
import { roomAt } from '../layout.js'
import { fit } from '../made.js'
import { homeWall, rug, MIDDLE } from '../middle.js'
import { PIECES } from '../pieces.js'
import { branches } from '../pipes.js'
import { sectionName, address, districtOf, ROOMNAME } from '../plan.js'
import { PROPS } from '../props.js'
import { PLAN, partAt } from '../sections.js'
import { nearby, shipMap } from '../shipmap.js'
import { text } from '../signs.js'
import { burst, burstIn } from '../steam.js'
import { street } from '../street.js'
import { spot, supper } from '../supper.js'
import { yard } from '../yard.js'
import { HUNG, codeTint, LAMPCOL, lampGrid, lampShare } from './common.js'
import { debris } from './debris.js'
import { kit, near, tap, grate, gridBox } from './kit.js'
import { ceilingLamp, clear } from './lamps.js'
import { stand, place } from './stand.js'

const { PANEL, STEEL, FABRIC, LAMP } = MATERIAL

// nothing of the floor beside it comes in
const NOTHING_LENT = neverIn('lent')

// these reach far into the room: in a narrow one never two face to face
const DEEP = { medbed: 'cabinet', scanner: 'cabinet', terminal: 'shelf', console: 'rack', typist: 'bookshelf' }

// one of a kind: where one hangs already, something else is chosen
const ONCE = new Set(['single', 'recycler', 'winder', 'treadmill', 'bicycle', 'kit', 'weights', 'organ', 'wishes',
  'dressings', 'cooler', 'hamper', 'loo', 'mugs', 'nookbooks', 'letters', 'warden', 'planner', 'pegs', 'bottles',
  'ironing', 'nook', 'fumehood', 'incubator', 'cubbies', 'nature', 'gallery', 'frames', 'plates', 'trolley', 'tub',
  'vanity', 'airbox', 'printer', 'scanner', 'fridge', 'aquawall', 'bones', 'xray', 'piano', 'bar', 'telly', 'fishbowl',
  ...Object.keys(PIECES).filter(normal => PIECES[normal].once)])

// Which sort of room lies behind this piece of a corridor's wall
export function beyond(build, side, pos) {
  const { room } = build
  const [u, v] = { x0: [-1, 0], x1: [1, 0], z0: [0, -1], z1: [0, 1] }[side]
  const x = room.cx + Math.min(room.width - 1, Math.floor(pos[0] / CELL)) + u
  const z = room.cz + Math.min(room.depth - 1, Math.floor(pos[2] / CELL)) + v
  return groupOf(PLAN.rooms[PLAN.own(x, z, room.cy)])
}

export function furnish(build) {
  const {
    room,
    live,
    home,
    roomDice,
    geo,
    fullWidth,
    fullDepth,
    vary,
    style,
    middle,
    cut,
    corr,
    big,
    sx,
    sz,
    condName,
    district,
    thick,
    fullHeight,
    kept,
    flow,
    gets,
    taps,
    wet,
    lamps,
    uses,
    tears,
    mapsAt,
    lining,
    accent,
    wallTint,
    lit,
    site,
    pinUp,
    along,
    fronts,
    doors,
    sides,
    frames,
    service,
    inWall,
    signs,
    nearFrame,
    plates,
    nooks,
    bits,
    slots,
    tree,
    grow
  } = build
  // the model page (src/models.js): nothing but what is to be looked at. Three lamps: from four on they would wait
  // for somebody to move
  if (room.show) {
    site.who = [numberOf('first owner', room.seed), numberOf('second owner', room.seed)]
    site.lampState = () => 1
    room.show(site, { width: fullWidth, depth: fullDepth, height: fullHeight, thick })
    const alongX = fullWidth >= fullDepth
    for (const [halfWide, halfDeep] of [[.5, .72], [.2, .4], [.8, .4]]) {
      ceilingLamp(build, fullWidth * (alongX ? halfWide : halfDeep), fullDepth * (alongX ? halfDeep : halfWide), 1)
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
  if (!corr && !room.den) kit(build)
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
    if (stand(build, slot, u =>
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
    condName !== 'foul' && !NOTHING_LENT.has(room.type) &&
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
        let name = roomDice.weighted(near(build, wallP, side, u))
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
        if (!stand(build, slot, u =>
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
          tap(build, side, slot[1], name, vertexCount)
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
      if (!stand(build, slot, u =>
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
        if (stand(build, slot, u =>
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
  if (room.must?.includes('floordrain') && !room.den && !room.nest) grate(build)
  if (!corr) {
    branches({ site, geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, sides, lamps,
      fitted: !!lining && !big, kept }, taps)
  }
  if (corr) {
    for (const part of room.parts || []) gridBox(build, partAt(part))
  }
  if (corr) {
    for (const mount of room.mounts || []) gridBox(build, { ...mount, cx: mount.x, cz: mount.z, id: mount.cell })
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
            room.street ? beyond(build, side, pos) || room.street.group : districtOf(sx, room.cy, sz))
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
        geo.set(STEEL, [.6, .6, .6], { rust: .6 }).cyl([x, y + .3, z], [x + lean, fullHeight, z], .012, .012, 6, false)
        geo.set(PANEL, accent, { rust: .6 }).lathe(x, y, z, [[.42, 0], [.4, .05], [.14, .24], [.05, .32], [0, .32]], 26)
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
        ceilingLamp(build, Math.min(x, fullWidth - 1), Math.min(z, fullDepth - 1), often)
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
        const [x, z] = clear(build, alongX ? u : v, alongX ? v : u, alongX)
        ceilingLamp(build, x, z, often, undefined, strength)
      }
    }
  }
  debris(build)
  grow(1)
}
