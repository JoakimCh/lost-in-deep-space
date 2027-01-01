// Which system a computer runs, what that looks like on its glass from across the room, and the flat screens built into
// the walls.
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { diceFor, numberOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'

const { STEEL, RUBBER, LAMP, GLOW, CERAMIC, SCREEN } = MATERIAL
const WORN = { rust: .4, grow: .3 }
const SHELL = [.93, .93, .9]
const STATE = { ...WORN, variant: 4 }
const chancesOf = each('screens')

// { system, hue }: one of those in src/computer/index.js, and the colour of its phosphor
export function sysOf(type, seed, number) {
  const dice = diceFor('screen', seed, number)
  const sys = dice.weighted(chancesOf[type] || { ship: 6, dump: 2, trend: 2 })
  const roll = dice.random()
  return { system: sys, hue: sys === 'med' && roll < .6 || sys === 'chart' && roll < .5
    ? 'white'
    : sys === 'dump' && roll < .3 || sys === 'own' && roll < .35
    ? 'amber'
    : sys === 'desk' && roll < .5 || sys === 'books' && roll < .6
    ? 'amber'
    : (sys === 'own' && roll > .55 || sys === 'chart' && roll > .75)
    ? 'colour'
    : 'green', speed: dice.whole(0, 99) }
}

// the picture for the CRT material: 1-15 stills from the atlas, 16-23 alive (render/lib.js), +32 amber, +64 white,
// +96 in colours
export const picture = ({ system: sys, hue, speed }) =>
  ({ ship: 1 + speed % 15, own: [18, 22, 18, 22, 1 + speed % 15][speed % 5], med: 23, grow: 20, dump: 16, trend: 17,
    chart: speed & 1 ? 21 : 19, ring: 17, desk: 1 + speed % 15, books: 1 + speed % 15 })[sys] +
  { green: 0, amber: 32, white: 64, colour: 96 }[hue]

export const alive = (seed, nth) => {
  const dice = diceFor('screen picture', seed, nth)
  return dice.random() < .5
    ? dice.pick([16, 16, 17, 17, 18, 19, 20, 21, 22, 23]) + (dice.random() < .12 ? dice.pick([32, 64]) : 0)
    : 0
}

// The cases they stand in, in the room and close up (src/computer/tube.js). tint: the plastic. grain: how rough. dirt: how
// much has gathered. round: a round tube. sides: how wide the case is beside, over and under the glass, seen against
// half the height of the glass
const CASES = {
  ship: { tint: [.86, .89, .88], grain: .15, dirt: .35, sides: [.13, .11, .22], make: 'EREBOS' },
  ivory: { tint: [.66, .58, .42], grain: .5, dirt: .7, sides: [.24, .2, .4], make: 'HALLDEN 40' },
  steel: { tint: [.23, .27, .26], grain: .9, dirt: .8, sides: [.2, .2, .34], make: 'NODE WORKS', screws: 1 },
  red: { tint: [.6, .17, .1], grain: .3, dirt: .5, sides: [.26, .2, .42], make: 'PIPPIN' },
  wood: { tint: [.3, .16, .08], grain: 1.4, dirt: .5, sides: [.2, .18, .4], make: 'FAMILY SET', wood: 1 },
  scope: { tint: [.4, .44, .42], grain: .6, dirt: .7, sides: [.32, .22, .5], make: 'OSCILLA 5', round: 1, screws: 1 }
}

const FOR = { ship: ['ivory', 'steel'], ring: ['steel'], own: ['red', 'wood', 'ivory'], med: ['ivory'],
  grow: ['ivory', 'steel'], dump: ['steel'], trend: ['scope'], chart: ['wood', 'ivory'], desk: ['ivory'],
  books: ['ivory', 'wood'] }

// place: 'wall' are the ship's own flat white ones, 'bank' those in a control desk. On a desk stands what people brought
export const caseOf = (system, sid, place) => {
  const dice = diceFor('computer case', sid)
  const name = place === 'wall' ? 'ship' : place === 'bank' ? 'ivory' : dice.pick(FOR[system] || FOR.ship)
  return { ...CASES[name], number: dice.whole(100, 999), seed: dice.random() * 99 }
}

const TINT = { green: [.12, .55, .2], amber: [.55, .3, .08], white: [.3, .38, .48], colour: [.3, .34, .4] }

// kit: as for homes() in bots.js, plus hung (posters) and slots. Flat, white and still working, at the height of a hand
export function wallscreens(kit) {
  const { site, geo, room, width: roomWidth, depth: roomDepth, thick: wallThick, inWall, cond } = kit
  if (kit.wet || room.nest || room.den || room.sealed || room.space || wallThick < .15 || cond === 'foul') {
    return
  }
  const corr = room.type === 'corridor'
  const dice = diceFor('wall screens', room.seed)
  const was = [geo.dice, geo.solid, site.dice]
  geo.dice = site.dice = dice
  const want = corr
    ? dice.random() < .7 ? Math.ceil(Math.max(roomWidth, roomDepth) / 26) : 0
    : dice.random() < (chancesOf[room.type] ? .3 : .15)
    ? 1
    : 0
  const clear = (place, point) => {
    const lower = [Math.min(place[0], point[0]), Math.min(place[2], point[2])]
    const upper = [Math.max(place[0], point[0]), Math.max(place[2], point[2])]
    const colliders = geo.colliders
    for (let i = 0; i < colliders.length; i += 6) {
      if (colliders[i] < upper[0] && colliders[i + 3] > lower[0] && colliders[i + 2] < upper[1] &&
        colliders[i + 5] > lower[1] && colliders[i + 4] > .04 &&
        colliders[i + 1] < 2.1)
      {
        return false
      }
    }
    return true
  }
  const busy = []
  const done = []
  for (const [side, u, name] of kit.slots) {
    if (name) inWall(side, () => busy.push(geo.point([u, 0, wallThick])))
  }
  const near = (list, spot, distance) =>
    list.some(other => {
      const pos = other.pos || other
      return Math.hypot(pos[0] - spot[0], pos[2] - spot[2]) < distance
    })
  for (let step = 0, index = 0; step < want && index < 30; index++) {
    const side = dice.pick(corr ? (roomWidth > roomDepth ? ['z0', 'z1'] : ['x0', 'x1']) : ['x0', 'x1', 'z0', 'z1'])
    inWall(side, len => {
      const u = dice.between(wallThick + .6, len - wallThick - .6)
      const pos = geo.point([u, 0, wallThick])
      const wall = shift => {
        const [x, , z] = geo.point([u + shift, 0, wallThick * .5])
        const colliders = geo.colliders
        for (let i = 0; i < colliders.length; i += 6) {
          if (colliders[i] <= x && colliders[i + 3] >= x && colliders[i + 2] <= z && colliders[i + 5] >= z &&
            colliders[i + 1] < .4 && colliders[i + 4] > 1.8)
          {
            return true
          }
        }
        return false
      }
      if (![-.4, -.2, 0, .2, .4].every(wall) || kit.sides[side].some(item =>
        Math.abs(item.along - u) < item.width / 2 + .5
      ) ||
        !clear(geo.point([u - .45, 0, wallThick + .02]), geo.point([u + .45, 0, wallThick + .9])) ||
        clear(geo.point([u - .5, 0, .02]), geo.point([u - .35, 0, wallThick - .02])) ||
        clear(geo.point([u + .35, 0, .02]), geo.point([u + .5, 0, wallThick - .02])))
      {
        return
      }
      if (kit.nearFrame(pos, .75) || near(done, pos, 11) || near(busy, pos, 1.75) || near(kit.uses, pos, .95) ||
        near(kit.maps.concat(kit.uses.filter(use => use.type === 'plan')), pos, 1.7) || near(kit.hung, pos, .75) ||
        near(kit.plates.map(plate => plate[0]), pos, 1.9) || kit.tears.some(tear =>
          Math.hypot(tear.pos[0] - pos[0], tear.pos[2] - pos[2]) < tear.width / 2 + .5
        ))
      {
        return
      }
      const on = site.lampState(.75) > 0
      const count = 40 + step
      const sys = sysOf(room.type === 'quarters' && dice.random() < .6 ? 'corridor' : room.type, room.seed, count)
      const y = 1.46
      step++
      kit.hung.push(pos)
      done.push(pos)
      geo.solid = false
      geo.push().move(u, 0, wallThick)
      geo.set(CERAMIC, SHELL, STATE).slab(-.37, y - .5, 0, .37, y + .36, .075, .03)
      geo.set(RUBBER, [.25, .25, .27], WORN).slab(-.315, y - .21, .07, .315, y + .285, .079, .01)
      geo.set(SCREEN, [1, 1, 1], { variant: on ? picture(sys) : 0, grow: .02 })
      const vertexCount = geo.vertexCount
      const corners = [[-.295, y - .19], [.295, y - .19], [.295, y + .265], [-.295, y + .265]]
      corners.forEach(([x, v], i) => geo.vertex([x, v, .0805], [0, 0, 1], i === 1 || i === 2 ? 1 : 0, i < 2 ? 1 : 0))
      geo.tri(vertexCount, vertexCount + 1, vertexCount + 2)
      geo.tri(vertexCount, vertexCount + 2, vertexCount + 3)
      geo.pane(1)
      geo.set(RUBBER, [.45, .45, .47], WORN)
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 6; i++) {
          geo.slab(-.25 + i * .06, y - .33 - j * .055, .07, -.205 + i * .06, y - .29 - j * .055, .084, .003)
        }
      }
      geo.set(STEEL, [1.4, 1.4, 1.4], WORN).cyl([.2, y - .335, .07], [.2, y - .335, .1], .035, .032, 18)
      geo.set(on ? LAMP : GLOW, on ? [.5, 1, .55] : [.05, .08, .05], { variant: on ? 1 : 0 }).slab(-.3, y + .315, .072,
        .3, y + .322, .0775, 0)
      text(geo, 'W' + (100 + numberOf('screen number', room.seed, step) % 899), -.24, y - .45, .0755, .036, SHELL, {
        ink: 1,
        pad: 0
      })
      geo.pop()
      geo.solid = true
      if (on) site.lamp([u, y, wallThick + .4], TINT[sys.hue], 1, 2.6)
      site.use('terminal', [u, y, wallThick + .1], { sid: dice.whole(0, 1e6), system: sys.system, hue: sys.hue,
        dark: on ? 0 : 1, pic: picture(sys), place: 'wall' })
    })
  }
  ;[geo.dice, geo.solid, site.dice] = was
}
