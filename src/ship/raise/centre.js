// What stands in the middle of a room, and what hangs over it.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { numberOf, diceFor } from '../../lib/chance.js'
import { cable } from '../fittings.js'
import { MATERIAL } from '../geo.js'
import { engineroom } from '../industry.js'
import { fit } from '../made.js'
import { rug, MIDDLE } from '../middle.js'
import { PIECES } from '../pieces.js'
import { ROOMNAME } from '../plan.js'
import { PROPS } from '../props.js'
import { text } from '../signs.js'
import { spot, supper } from '../supper.js'
import { yard } from '../yard.js'
import { LAMPCOL, ownDice } from './common.js'

const { PANEL, STEEL, FABRIC, LAMP } = MATERIAL

// a string of small lamps and a rug, in the cabin he lives in
export function homely(build) {
  const { room, geo, fullWidth, fullDepth, fullHeight, site } = build
  const alongX = fullWidth >= fullDepth
  const half = (alongX ? fullWidth : fullDepth) / 2 - .5
  const y = fullHeight - .16
  const place = item =>
    alongX
      ? [fullWidth / 2 + item * half, y, fullDepth / 2 + Math.sin(item * 3) * .5]
      : [fullWidth / 2 + Math.sin(item * 3) * .5, y, fullDepth / 2 + item * half]
  if (Math.min(fullWidth, fullDepth) < 8) {
    rug({ geo, dice: diceFor('rug', room.seed) }, fullWidth / 2, fullDepth / 2, alongX ? 2.4 : 1.3, alongX ? 1.3 : 2.4,
      [.6, .28, .16])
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

// centre pieces, kept off the straight line between doors where possible
export function centrePiece(build) {
  const { room, geo, fullWidth, fullDepth, vary, middle, condName, fullHeight, site, slots } = build
  // everybody in the pews faces the lights
  const alongX = fullWidth >= fullDepth
  const pewDice = diceFor('pews', room.seed)
  const long = alongX ? fullWidth : fullDepth
  const across = alongX ? fullDepth : fullWidth
  const altar = slots.find(slot => slot[2] === 'candles')
  const slot = slots.find(slot => slot[2] === 'board')
  ownDice(build, pewDice, () => {
    geo.push().move(fullWidth / 2, 0, fullDepth / 2)
    if (!alongX) geo.rotY(Math.PI / 2)
    ;(middle === MIDDLE[vary?.middle ?? room.type] ? middle.bind(MIDDLE) : middle)({ site, geo, dice: pewDice,
      height: fullHeight, farm: vary?.farm, sort: room.sort, stateful: condName !== 'foul', space: room.space,
      out: room.open === 'z0' ? -1 : 1, front: slot
        ? { x0: alongX ? 1 : 0, x1: alongX ? -1 : 2, z0: alongX ? 0 : -1, z1: alongX ? 2 : 1 }[slot[0]] * Math.PI / 2
        : 0, face: altar && altar[0] === (alongX ? 'x1' : 'z0') ? -Math.PI / 2 : Math.PI / 2 }, long / 2 - 2.3,
      across / 2 - 2.4)
    geo.pop()
  })
}

// the table everybody ate at, where there is room to walk round it
export function supperTable(build) {
  const { room, geo, fullWidth, fullDepth, site, fronts } = build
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

// what a kind of room without a centre of its own has standing about: crates, tanks, an engine, a tree
export function standingAbout(build) {
  const { room, roomDice, geo, fullWidth, fullDepth, style, middle, big, condName, fullHeight, site, tree } = build
  const middles = middle ? {} : style[4]
  if (!Object.keys(middles).length || fullWidth < 8 || fullDepth < 8) return
  const cells = []
  for (let z = 0; z < Math.floor((fullDepth - 3.2) / 4); z++) {
    for (let x = 0; x < Math.floor((fullWidth - 3.2) / 4); x++) {
      cells.push([fullWidth / 2 + (x - (Math.floor((fullWidth - 3.2) / 4) - 1) / 2) * 4,
        fullDepth / 2 + (z - (Math.floor((fullDepth - 3.2) / 4) - 1) / 2) * 4])
    }
  }
  // one container stands open
  const name = roomDice.weighted(middles)
  const opened = name === 'containers' ? cells[numberOf('open container', room.seed) % cells.length] : null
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
        const dice = diceFor('engine room', room.seed)
        ownDice(build, dice, () => engineroom({ site, geo, dice, height: fullHeight }, length, radius, index < 0))
        geo.pop()
      }
    }
  } else {
    for (const at of name === 'holo' ? [[fullWidth / 2, fullDepth / 2]] : cells) {
      const [x, z] = at
      if (name === 'holo' || at === opened || roomDice.chance(big ? .85 : .6) || room.pump || name === 'replicator') {
        geo.push().move(x, 0, z).rotY(roomDice.whole(0, 3) * 1.5708 + roomDice.between(-.06, .06))
        if (name === 'hydro2') {
          PROPS.hydro({ ...site })
        } else if (name === 'sofa') {
          PROPS.sofa(site)
        } else if (name === 'crates' || name === 'rack' || PIECES[name]) {
          geo.move(0, 0, -(PIECES[name]?.size[2] / 2 || .4)), fit(PROPS, name)(site)
        } else {
          fit(PROPS, name)(site, at === opened)
        }
        geo.pop()
      }
    }
  }
}

// low pendants under a high ceiling, and the name in letters a metre tall
export function tallHall(build) {
  const { room, roomDice, geo, fullWidth, fullDepth, style, district, thick, fullHeight, accent, wallTint, site,
    inWall } = build
  const col = LAMPCOL[style[2][0]]
  for (let z = 4; z < fullDepth - 2; z += 4) {
    for (let x = 4; x < fullWidth - 2; x += 4) {
      const y = 3 + roomDice.between(-.05, .05)
      const variant = site.lampState(.7)
      const lean = roomDice.chance(.12) ? roomDice.between(-.3, .3) : 0
      geo.solid = false
      geo.set(STEEL, [.6, .6, .6], { rust: .6 }).cyl([x, y + .3, z], [x + lean, fullHeight, z], .012, .012, 6, false)
      geo.set(PANEL, accent, { rust: .6 }).lathe(x, y, z, [[.42, 0], [.4, .05], [.14, .24], [.05, .32], [0, .32]], 26)
      geo.set(PANEL, [1.1, 1.05, .95], { rust: .2 }).lathe(x, y - .004, z, [[0, .24], [.12, .23], [.39, .04], [.42, 0]],
        26)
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
