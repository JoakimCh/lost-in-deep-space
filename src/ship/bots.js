// The ship's own hands: a floor scrubber, a gardener, a welder that lives on the wall, and the hatches they come out
// of.
// Shapes only, and where they belong. They move in game/robots.js. Unlike everything people brought along they are
// white, smooth and looked after.
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor, numberOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'

const { STEEL, RUBBER, FABRIC, LAMP, GLOW, CERAMIC } = MATERIAL
const WORN = { rust: .04, grow: .02 }
const SHELL = [.93, .93, .9]
const STATE = { ...WORN, variant: 2 }
const GREY = [.62, .64, .66]

// low and round: brushes under a dark skirt, a white shell, and a sensor that sees all the way round
export function scrubber(geo, variant = 1) {
  const BLACK = [.035, .038, .042]
  const LIT = { variant }
  const layer = variant ? LAMP : RUBBER
  const green = variant ? [.4, 1, .6] : [.12, .13, .13]
  // brush, and the skirt that keeps the water in
  geo.set(FABRIC, [.5, .52, .5], WORN).cyl([0, .004, 0], [0, .035, 0], .272, .25, 32, false)
  geo.set(CERAMIC, BLACK, STATE).lathe(0, .03, 0, [[.2, 0], [.268, .004], [.272, .055], [.25, .07]], 36)
  // a dark band all the way round
  geo.set(CERAMIC, SHELL, STATE).lathe(0, .1, 0, [[.236, -.004], [.262, .01], [.264, .08], [.25, .125], [.215, .152], [
    .1,
    .163
  ], [0, .165]], 36)
  geo.set(CERAMIC, BLACK, STATE).lathe(0, .1, 0, [[.2645, .03], [.2665, .032], [.2665, .06], [.2645, .062]], 36)
  geo.set(layer, green, LIT)
  for (let i = -3; i < 3; i++) {
    const inner = i * .11
    const middle = inner + .11
    geo.quad([Math.sin(inner) * .2675, .143, Math.cos(inner) * .2675], [Math.sin(middle) * .2675, .143,
      Math.cos(middle) * .2675], [
      Math.sin(middle) * .2675,
      .15,
      Math.cos(middle) * .2675
    ], [Math.sin(inner) * .2675, .15, Math.cos(inner) * .2675])
  }
  // the puck, and the seam of the lid
  geo.set(CERAMIC, BLACK, STATE).cyl([0, .262, -.06], [0, .275, -.06], .062, .062, 28).cyl([0, .275, -.06], [0, .318,
    -.06], .05, .05, 28)
  geo.lathe(0, .318, -.06, [[.056, 0], [.058, .004], [.054, .015], [0, .018]], 28).lathe(0, .1, 0, [[.196, .1555], [
    .194,
    .1575
  ], [.19, .158], [.188, .156]], 36)
  // lid of the dust box and the catch it opens with
  geo.set(CERAMIC, BLACK, STATE).slab(-.07, .256, .06, .07, .2625, .075, .002)
  geo.set(CERAMIC, [.9, .5, .08], STATE).slab(-.02, .258, .1, .02, .264, .12, .002)
}

// lift(from) marks the parts on the telescope, tip(from) those that nod with the nozzle. No face, no clothes (owner): a
// machine as clean as the ship's own
export function gardener(geo, lift = () => {}, tip = () => {}, variant = 1) {
  const BLACK = [.035, .038, .042]
  const LIT = { variant }
  const green = variant ? [.4, 1, .6] : [.12, .13, .13]
  const layer = variant ? LAMP : RUBBER
  // chassis: a dark tray with a white deck on it
  geo.set(RUBBER, [.5, .5, .5], WORN)
  for (const side of [-1, 1]) {
    for (const z of [-.16, .16]) geo.cyl([side * .15, .07, z], [side * .2, .07, z], .07, .07, 18)
  }
  geo.set(CERAMIC, BLACK, STATE).slab(-.165, .045, -.25, .165, .12, .25, .03)
  // which way is forward
  geo.set(CERAMIC, SHELL, STATE).slab(-.19, .115, -.27, .19, .2, .27, .04)
  geo.set(layer, green, LIT).slab(-.1, .15, .268, .1, .157, .2725, 0)
  // the tank, with a window on each side to show how much is left
  geo.set(CERAMIC, SHELL, STATE).slab(-.155, .2, -.235, .155, .57, .085, .055)
  geo.set(CERAMIC, BLACK, STATE).slab(-.157, .205, -.2, .157, .222, .05, .003)
  for (const side of [-1, 1]) {
    const inner = side * .1535
    const middle = side * .1575
    const outer = side * .159
    const ordered = (share, placed) => [Math.min(share, placed), Math.max(share, placed)]
    let [x, y] = ordered(inner, middle)
    geo.set(CERAMIC, BLACK, STATE).slab(x, .27, -.115, y, .51, -.035, .002)
    ;[x, y] = ordered(middle, outer)
    geo.set(CERAMIC, [.12, .42, .5], STATE).slab(x, .278, -.107, y, .425, -.043, 0)
  }
  // where it is filled
  geo.set(CERAMIC, BLACK, STATE).cyl([0, .57, -.075], [0, .578, -.075], .05, .05, 24)
  geo.set(STEEL, [1.5, 1.5, 1.5], WORN).cyl([0, .578, -.075], [0, .584, -.075], .036, .036, 20)
  geo.set(CERAMIC, SHELL, STATE).cyl([0, .2, .15], [0, .5, .15], .036, .032, 18)
  geo.set(CERAMIC, BLACK, STATE).cyl([0, .5, .15], [0, .515, .15], .034, .034, 18)
  // the sensor head: a white hood round a dark pane, one lens and a line of light
  let firstVertex = geo.vertexCount
  geo.set(STEEL, [1.6, 1.6, 1.6], WORN).cyl([0, .5, .15], [0, .94, .15], .019, .019, 14)
  geo.set(CERAMIC, SHELL, STATE).slab(-.11, .935, .09, .11, 1.05, .235, .032)
  geo.set(CERAMIC, BLACK, STATE).slab(-.096, .952, .225, .096, 1.033, .243, .012)
  geo.set(STEEL, [1.3, 1.3, 1.3], WORN).cyl([-.045, .994, .242], [-.045, .994, .252], .026, .024, 22)
  geo.set(CERAMIC, [.02, .03, .05], STATE).cyl([-.045, .994, .25], [-.045, .994, .2545], .019, .017, 20)
  geo.set(layer, green, LIT).slab(.005, .99, .242, .075, .997, .2455, 0)
  lift(firstVertex)
  // the arm: two straight pieces, two joints, a nozzle
  firstVertex = geo.vertexCount
  const start = [.125, .955, .16]
  const finish = [.125, 1.06, .37]
  const end = [0, 1.068, .585]
  const joint = (pos, radius0) =>
    geo.set(CERAMIC, BLACK, STATE).cyl([pos[0] - .022, pos[1], pos[2]], [pos[0] + .022, pos[1], pos[2]], radius0,
      radius0, 18)
  geo.set(CERAMIC, SHELL, STATE).cyl(start, finish, .02, .017, 14).cyl(finish, end, .017, .013, 14)
  joint(start, .032)
  joint(finish, .026)
  joint(end, .021)
  geo.set(STEEL, [1.6, 1.6, 1.6], WORN).cyl(end, [0, 1.02, .625], .013, .013, 12)
  geo.set(CERAMIC, BLACK, STATE).cyl([0, 1.028, .618], [0, 1.0, .642], .017, .022, 14)
  lift(firstVertex)
  tip(firstVertex)
}

// The one that fetches what has died: low and quick, with a wide scoop in front. scoop(from) marks what tips up. The
// rat lies across the scoop, so that is as wide as a rat is long
// where it hinges, and how far in front of that the middle of the tray is
export const SCOOP = { y: .075, z: .15, reach: .2 }

export function collector(geo, scoop = () => {}, variant = 1) {
  const BLACK = [.035, .038, .042]
  const layer = variant ? LAMP : RUBBER
  const green = variant ? [.4, 1, .6] : [.12, .13, .13]
  geo.set(RUBBER, [.5, .5, .5], WORN)
  for (const side of [-1, 1]) {
    for (const z of [-.17, .05]) geo.cyl([side * .135, .05, z], [side * .175, .05, z], .05, .05, 18)
  }
  geo.set(CERAMIC, BLACK, STATE).slab(-.14, .03, -.24, .14, .1, .13, .02)
  // the lid of the box it empties itself through
  geo.set(CERAMIC, SHELL, STATE).slab(-.165, .095, -.25, .165, .215, .12, .045)
  geo.set(CERAMIC, BLACK, STATE).slab(-.125, .2125, -.215, .125, .2175, -.02, .002)
  geo.set(CERAMIC, BLACK, STATE).slab(-.1, .135, .112, .1, .185, .126, .006)
  geo.set(STEEL, [1.3, 1.3, 1.3], WORN).cyl([-.055, .16, .124], [-.055, .16, .133], .017, .016, 18)
  geo.set(CERAMIC, [.02, .03, .05], STATE).cyl([-.055, .16, .131], [-.055, .16, .135], .012, .011, 16)
  geo.set(layer, green, { variant }).slab(-.01, .157, .125, .08, .163, .1275, 0)
  const firstVertex = geo.vertexCount
  geo.set(CERAMIC, BLACK, STATE).cyl([-.17, .075, .15], [.17, .075, .15], .014, .014, 14)
  for (const side of [-1, 1]) {
    geo.set(CERAMIC, SHELL, STATE).slab(Math.min(side * .15, side * .168), .012, .14, Math.max(side * .15, side * .168),
      .088, .3, .006)
  }
  // back, floor and sides of the scoop
  geo.set(CERAMIC, SHELL, STATE).slab(-.168, .006, .2, .168, .1, .216, .006)
  geo.set(STEEL, [1.4, 1.4, 1.4], WORN).slab(-.166, .004, .214, .166, .009, .47, .002)
  geo.set(CERAMIC, SHELL, STATE)
  for (const side of [-1, 1]) {
    geo.slab(Math.min(side * .16, side * .172), .004, .214, Math.max(side * .16, side * .172), .05, .43, .005)
  }
  geo.set(RUBBER, [.3, .3, .3], WORN).slab(-.166, .003, .465, .166, .007, .482, .001)
  scoop(firstVertex)
}

// flat on a wall: y points out into the room, z is where its torch is. leg null: without legs, game/welders.js moves
// its own
export function welder(geo, leg = () => {}, variant = 1) {
  geo.set(CERAMIC, SHELL, STATE).lathe(0, .05, -.02, [[0, 0], [.11, 0], [.135, .03], [.12, .075], [.07, .095], [0, .1]],
    20)
  geo.set(CERAMIC, [.95, .5, .06], STATE).cyl([0, .077, -.02], [0, .092, -.02], .1365, .1345, 20, false)
  geo.set(STEEL, GREY, WORN).cyl([-.05, .13, -.05], [.05, .13, -.05], .03, .03, 12)
  geo.set(RUBBER, [.5, .5, .5], WORN).tube(
    curve([[.05, .13, -.05], [.12, .16, .02], [.07, .13, .1], [.02, .09, .13]], 10),
    .011,
    7
  )
  geo.set(STEEL, [1.3, 1.3, 1.3], WORN).cyl([0, .1, .06], [0, .1, .14], .024, .018, 10).cyl([0, .1, .14], [0, .035, .2],
    .014, .006, 8)
  geo.set(RUBBER, [.2, .2, .2], WORN).cyl([0, .13, .05], [0, .145, .09], .03, .027, 14)
  geo.set(variant ? LAMP : RUBBER, variant ? [.3, .7, 1] : [.3, .3, .3], { variant }).cyl([0, .145, .089], [0, .147,
    .093], .018, .016, 12)
  if (leg) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const firstVertex = geo.vertexCount
        const z = .06 - i * .085
        const next = .15 - i * .15
        geo.set(STEEL, GREY, WORN).tube(
          curve([[side * .1, .075, z], [side * .19, .15, (z + next) / 2], [side * .265, .02, next]], 8),
          share => .013 * (1.1 - share * .5),
          7
        )
        geo.set(RUBBER, [.5, .5, .5], WORN).cyl([side * .265, 0, next], [side * .265, .02, next], .026, .02, 10)
        leg(firstVertex, side, i)
      }
    }
  }
}

export const HOLE = { width: .66, height: .74 } // of a hatch; the shutter itself is drawn by game/robots.js

const WANTS = each('robots')

// Where its wheels go in and out every day the floor is darker: a patch of that same floor, blackened along two lines
// and fading out on all sides
function tracks({ geo, floors, uvo, grow }, u, wallThick, dice) {
  const at = geo.point([0, 0, .7])
  const floor = floors.find(floor =>
    floor.kind[0] !== MATERIAL.GRATE && at[0] > floor.box[0] && at[0] < floor.box[2] && at[2] > floor.box[1] &&
    at[2] < floor.box[3]
  )
  if (!floor) return
  for (const place of [-.17, .17]) {
    const vertexStart = geo.vertexCount
    const list = dice.between(.75, 1.3)
    const dark = dice.between(.45, .62)
    const bend = dice.between(-.09, .09)
    geo.set(floor.kind[0], floor.tint).sheet(4, 8,
      (inner, middle) => [place + (inner - .5) * .13 + bend * middle * middle, .004, .3 + (1 - middle) * list])
    geo.paint(vertexStart, (u, v) => {
      const width = Math.sin(u * Math.PI) * Math.min(1, v * 1.6) ** 1.3 * Math.min(1, (1 - v) * 8 + .4)
      return floor.tint.map(v => v * (1 - dark * width))
    })
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
      const farX = geo.pos[firstVertex * 3]
      const farZ = geo.pos[firstVertex * 3 + 2]
      geo.uv[firstVertex * 2] = farX + uvo[0]
      geo.uv[firstVertex * 2 + 1] = farZ + uvo[1]
      geo.nor[firstVertex * 4] = geo.nor[firstVertex * 4 + 2] = 0
      geo.nor[firstVertex * 4 + 1] = 127
      for (let index = 1; index < 4; index++) geo.mat[firstVertex * 4 + index] = floor.kind[index]
      if (grow) geo.mat[firstVertex * 4 + 2] = 255 * grow(farX, farZ)
    }
  }
}

// Which way the passage behind a hatch goes: inside the wall, away from the nearest door in it, unless the corner is
// right there and the door is not. Without a door: to the longer side
const away = (key, side, u, len) => {
  let near = null
  for (const hatch of key.sides[side] || []) {
    if (hatch.kind !== 'window' && (!near || Math.abs(hatch.along - u) < Math.abs(near.along - u))) near = hatch
  }
  if (!near) return u < len / 2 ? 1 : -1
  const away = u > near.along ? 1 : -1
  const corner = away > 0 ? len - key.thick - u : u - key.thick
  return corner < 1.3 && Math.abs(near.along - u) - near.width / 2 > 1.5 ? -away : away
}

// kit: { site, geo, room, width, depth, thick, sides, crossing, inWall, wet, cond, live, tears }. Runs after the
// furniture, takes only what floor is left. Returns the hatches.
export function homes(kit) {
  const { site, geo, room, width: roomWidth, depth: roomDepth, thick: wallThick, sides, crossing, inWall, cond } = kit
  const out = []
  const dice = diceFor('robots', room.seed)
  const was = [geo.dice, geo.solid, site.dice]
  if (kit.wet || room.nest || room.den || room.sealed || room.space || wallThick < .15) return out
  const free = (place, point) => {
    const lower = [Math.min(place[0], point[0]), Math.min(place[2], point[2])]
    const upper = [Math.max(place[0], point[0]), Math.max(place[2], point[2])]
    const colliders = geo.colliders
    for (let i = 0; i < colliders.length; i += 6) {
      if (colliders[i] < upper[0] && colliders[i + 3] > lower[0] && colliders[i + 2] < upper[1] &&
        colliders[i + 5] > lower[1] && colliders[i + 4] > .04 && colliders[i + 1] < 1)
      {
        return false
      }
    }
    return true
  }
  geo.dice = site.dice = dice
  const plan = kit.service?.[1].flatMap(u => [0, .9, -.9, 1.5, -1.5].map(distance => u + distance)) ||
    [] /* the planned ship has its hatches where the plan says, or a step beside */
  const want = kit.service
    ? kit.service[1].length
    : dice.random() < (WANTS[room.type] || .12) * (cond === 'foul' ? .4 : 1)
    ? room.type === 'corridor' && Math.max(roomWidth, roomDepth) > 30 ? 2 : 1
    : 0
  for (let step = 0, index = 0; step < want && index < (kit.service ? plan.length : 26); index++) {
    const side = kit.service
      ? kit.service[0]
      : dice.pick(
        room.type === 'corridor' ? (roomWidth > roomDepth ? ['z0', 'z1'] : ['x0', 'x1']) : ['x0', 'x1', 'z0', 'z1']
      )
    inWall(side, len => {
      const u = kit.service ? plan[index] : dice.between(wallThick + .5, len - wallThick - .5)
      if (u < wallThick + .5 || u > len - wallThick - .5 ||
        !free(geo.point([u - .42, 0, wallThick + .02]), geo.point([u + .42, 0, wallThick + 1])) ||
        free(geo.point([u - .4, 0, .02]), geo.point([u - .3, 0, wallThick - .02])) ||
        free(geo.point([u + .3, 0, .02]), geo.point([u + .4, 0, wallThick - .02])))
      {
        return
      }
      const pos = geo.point([u, 0, wallThick])
      const next = geo.point([u, 0, wallThick + 1])
      if (kit.nearFrame(pos, .7) || kit.uses.some(use =>
        Math.hypot(use.pos[0] - pos[0], use.pos[2] - pos[2]) < .7 && use.pos[1] < 1
      ) ||
        out.some(lay => Math.hypot(lay.pos[0] - pos[0], lay.pos[2] - pos[2]) < (kit.service ? 2.5 : 8)))
      {
        return
      }
      if (kit.tears.some(tear => Math.hypot(tear.pos[0] - pos[0], tear.pos[2] - pos[2]) < tear.width / 2 + .4)) return
      const width = HOLE.width / 2
      const height = HOLE.height
      geo.push().move(u, 0, wallThick)
      geo.solid = false
      geo.set(CERAMIC, [.012, .012, .014], STATE).slab(-width, .01, .0, width, height, .07, 0)
      const hand = away(kit, side, u, len)
      {
        const vertexStart = geo.vertexCount
        geo.set(CERAMIC, [1, 1, 1], { rust: 0, grow: 0, variant: (hand > 0 ? 8 : 9) + (kit.live ? 0 : 4) }).quad([
          -width,
          .005,
          .076
        ], [
          width,
          .005,
          .076
        ], [width, height, .076], [-width, height, .076], [0, 0, 1])
        for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
          const next = [[-width, .005], [width, .005], [width, height], [-width, height]][firstVertex - vertexStart]
          geo.uv[firstVertex * 2] = next[0]
          geo.uv[firstVertex * 2 + 1] = next[1]
        }
      }
      geo.set(CERAMIC, SHELL, STATE).slab(-width - .075, 0, 0, -width, height + .13, .13, .018).slab(width, 0, 0,
        width + .075, height + .13, .13, .018).slab(-width, height, 0, width, height + .13, .15, .018)
      geo.set(RUBBER, [.4, .4, .4], WORN).slab(-width, height - .012, .07, width, height, .13, 0)
      geo.set(CERAMIC, [.9, .5, .08], STATE)
      for (const side of [-1, 1]) {
        geo.slab(side * (width + .038) - .012, .1, .125, side * (width + .038) + .012, .42, .132, .001)
      }
      geo.set(STEEL, GREY, WORN).slab(-width - .02, 0, .02, width + .02, .008, .34, .002)
      tracks(kit, u, wallThick, dice)
      const tag = 'M' + (10 + numberOf('robot number', room.seed, step) % 89)
      text(geo, tag, -width + .1, height + .068, .1505, .055, SHELL, { ink: 1, pad: 0 })
      geo.set(kit.live ? LAMP : GLOW, kit.live ? [.45, 1, .5] : [.05, .09, .06], { variant: kit.live ? 1 : 0 }).slab(
        width - .14,
        height + .055,
        .149,
        width - .04,
        height + .078,
        .153,
        .001
      )
      geo.pop()
      geo.solid = true
      geo.hit(u, height / 2, wallThick + .06, HOLE.width + .15, height, .12)
      site.use('look', [0, 0, 0], { what: 'hatch' })
      const use = kit.uses[kit.uses.length - 1]
      use.pos = [pos[0] + (next[0] - pos[0]) * .16, .45, pos[2] + (next[2] - pos[2]) * .16]
      use.label = 'A small hatch'
      out.push({ pos, tag, normal: [Math.round(next[0] - pos[0]), Math.round(next[2] - pos[2])], side: hand,
        deep: !kit.service ? .3 : room.type === 'corridor' ? .5 : .6 })
      step++
    })
  }
  // one that never got back to its hatch
  if (dice.random() < { kept: 0, worn: .025, green: .03, foul: .08 }[cond]) {
    for (let index = 0; index < 14; index++) {
      const x = dice.between(wallThick + .5, roomWidth - wallThick - .5)
      const z = dice.between(wallThick + .5, roomDepth - wallThick - .5)
      if (!free([x - .4, 0, z - .4], [x + .4, 0, z + .4]) ||
        crossing.some(placed => Math.hypot(placed[0] - x, placed[1] - z) < 1.4))
      {
        continue
      }
      const kind = dice.whole(0, 2)
      geo.solid = false
      geo.push().move(x, 0, z).rotY(dice.between(0, 6))
      if (kind === 0) {
        geo.move(0, .26, 0).rotX(1.75).move(0, -.1, 0), scrubber(geo, 0)
      } else if (kind === 1) {
        geo.move(0, .19, 0).rotZ(1.53), gardener(geo, undefined, undefined, 0)
      } else {
        geo.move(0, .16, 0).rotX(3.05), welder(geo, undefined, 0)
      }
      geo.pop()
      geo.solid = true
      geo.hit(x, .15, z, .5, .3, .5)
      site.use('look', [x, .25, z], { what: 'deadbot', label: 'A robot' })
      break
    }
  }
  ;[geo.dice, geo.solid, site.dice] = was
  return out
}
