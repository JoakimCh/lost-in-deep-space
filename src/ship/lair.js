// Where a weaver lives (webs.js says where): silk, and what it leaves behind. The nearer the lair, the more of it,
// so that somebody who looks at the floor knows in time.
// room.web: 0-1, how near. room.lair: its own length of tunnel. The animal itself is game/weaver.js.
import { MATERIAL, curve } from './geo.js'
import { LOFT } from './loft.js'
import { TAU } from '../lib/numbers.js'

const { RUBBER, FUR, FLESH, CERAMIC, FABRIC, PAPER } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const SILK = [1.25, 1.25, 1.2]
const BONE = [.98, .92, .76]
// the funnel: metres along the lair, and the angle on the tube (0 is level with the axis, on the hull side)
export const HOME = 7
export const HOLE = .62
const thread = (geo, points, radius = .0028) => geo.tube(points, radius, 3)

// Lying on its side, legs out, for some time. dry: flat, and grey
export function deadRat(geo, dice, dry) {
  // haunches, chest
  const fur = dry ? [1.35, 1.2, 1] : [1.7, 1.35, 1.05]
  const height = dry ? .6 : 1
  const y = .03 * height
  const skin = [1.5, 1.05, .95]
  geo.set(FUR, fur, CLEAN).blob(0, y, -.052, .046, .034 * height, .062, 14, .03).blob(.004, y, .018, .037,
    .029 * height, .062, 14, .03)
  geo.cyl([0, y * .95, .055], [-.012, y * .72, .1], .029 * height, .022 * height, 12).blob(-.012, y * .72, .1, .021,
    .021 * height, .026, 12, 0).cyl([-.013, y * .72, .108], [-.022, y * .42, .152], .018 * height, .0045, 10)
  geo.set(FLESH, skin, CLEAN).blob(-.0225, y * .4, .153, .005, .004, .005, 7, 0).blob(-.006, y * .72 + .02 * height,
    .088, .012, .012, .004, 9, 0)
  geo.set(RUBBER, [.05, .05, .05], CLEAN).blob(-.012, y * .72 + .018 * height, .115, .004, .003, .004, 6, 0)
  for (const [z, depth, amount] of [[.048, .5, 0], [.03, .1, .012], [-.06, -.2, 0], [-.078, -.55, .012]]) {
    const end = [.058, .012 + amount * .6, z + depth * .03]
    geo.set(FUR, fur, CLEAN).cyl([.024, y * .8 + amount, z], end, .0125 * height, .006, 8)
    geo.set(FLESH, skin, CLEAN).cyl(end, [.074, .006, z + depth * .055], .0038, .003, 6).blob(.079, .005,
      z + depth * .065, .0065, .0028, .005, 6, 0)
  }
  geo.set(FLESH, skin, CLEAN)
  const tail = curve([[-.004, y * .7, -.108], [.012, .009, -.15], [-.012, .006, -.2], [.014, .005, -.262]], 7)
  for (let i = 0; i < tail.length - 1; i++) {
    geo.cyl(tail[i], tail[i + 1], .0062 - i * .00065, .0055 - i * .00065, 6, false)
  }
}

// z = 1 a cat, about .55 a rat. On its side, a little pulled apart
export function bones(geo, dice, cat) {
  dice.apart(() => skeleton(geo, dice, cat))
}

function skeleton(geo, dice, cat) {
  const z = cat ? 1 : .5
  const count = cat ? 13 : 11
  const thick = .006 * z
  const pointAt = i => {
    const u = i / (count - 1)
    return [Math.sin(u * 2.6) * .05 * z, .016 * z, (.17 - u * .36) * z]
  }
  geo.set(CERAMIC, BONE, { ...CLEAN, variant: 2 })
  for (let i = 0; i < count; i++) {
    const here = pointAt(i)
    geo.push().move(here[0] + dice.between(-.004, .004) * z, here[1], here[2]).rotY(dice.between(-.3, .3))
    geo.box(0, 0, 0, .017 * z, .013 * z, .016 * z, .003 * z).box(-.011 * z, .004 * z, 0, .014 * z, .004 * z, .006 * z,
      .001)
    geo.pop()
  }
  // ribs, both sides fallen together
  for (let i = 0; i < (geo.low ? 6 : 8); i++) {
    const [x, y, turn] = pointAt(1.6 + i * (count * .055))
    const list = (.075 - Math.abs(i - 3) * .008) * z
    const off = dice.random() < .15 ? .03 * z : 0
    for (const end of [0, 1]) {
      thread(geo,
        curve([[x + .005 * z, y, turn], [x + list * .5, y + (end ? .034 : .002) * z, turn - .008 * z], [x + list + off,
          y * .6 + (end ? .014 : 0) * z, turn - .02 * z]], 4), thick * .42)
    }
  }
  {
    const [x, , depth] = pointAt(0)
    const height = cat ? 1 : .8
    geo.push().move(x - .012 * z, 0, depth + .055 * z).rotY(dice.between(-.6, .3)).rotZ(.35)
    geo.blob(0, .03 * z * height, 0, .029 * z * height, .026 * z * height, .036 * z * height, 12, .02).blob(0,
      .021 * z * height, (cat ? .034 : .044) * z, .016 * z * height, .013 * z * height, (cat ? .022 : .034) * z, 9, .02)
    geo.tube(
      curve([[-.02 * z, .012 * z, 0], [-.012 * z, .004 * z, .035 * z], [0, .005 * z, .058 * z], [.012 * z, .004 * z,
        .035 * z], [.02 * z, .012 * z, 0]], 8),
      thick * .6,
      4
    )
    geo.set(RUBBER, [.08, .07, .06], CLEAN)
    for (const side of [-1, 1]) {
      geo.blob(side * .0175 * z * height, .034 * z * height, .022 * z * height, .0095 * z, .0095 * z, .008 * z, 8, 0)
    }
    geo.set(CERAMIC, BONE, { ...CLEAN, variant: 2 })
    for (const side of [-1, 1]) {
      geo.cyl([side * .006 * z, .014 * z, (cat ? .05 : .073) * z], [side * .006 * z, .001, (cat ? .052 : .076) * z],
        .0026 * z, .0005, 4, false)
    }
    geo.pop()
  }
  for (const [i, side, amount] of [[2, 1, .3], [2.6, 1, -.25], [count - 2.4, 1, .25], [count - 2, 1, -.35]]) {
    const [x, , along] = pointAt(i)
    const finish = [x + side * .07 * z, .009 * z, along + amount * .06 * z + dice.between(-.01, .01) * z]
    const end = [finish[0] + .055 * z, .006 * z, finish[2] - amount * .16 * z + dice.between(-.01, .01) * z]
    geo.cyl([x + .012 * z, .012 * z, along], finish, .0052 * z, .0042 * z, 6).cyl([finish[0] + .004 * z, finish[1],
      finish[2] - amount * .01 * z], end, .004 * z, .003 * z, 6)
    geo.blob(...finish, .0065 * z, .0055 * z, .0065 * z, 6, 0)
    for (let index = -1; index < 2; index++) {
      geo.cyl(end, [end[0] + .024 * z, .003 * z, end[2] + index * .009 * z], .0018 * z, .001 * z, 4, false)
    }
  }
  for (let i = 0; i < (geo.low ? 7 : 11); i++) {
    const u = i / 10
    const [x, , depth] = pointAt(count - 1)
    geo.box(x + Math.sin(u * 2.2) * .06 * z, .006 * z, depth - .02 * z - u * (cat ? .22 : .19) * z,
      .007 * z * (1.2 - u * .7), .006 * z, .011 * z, .001)
  }
}

function bundle(geo, dice, list) { // something wrapped, hanging head down
  geo.set(FABRIC, [1.15, 1.13, 1.05], CLEAN).tube(
    curve([[0, 0, 0], [.004, -list * .2, .002], [0, -list * .55, 0], [.006, -list * .85, 0], [0, -list, 0]], 10),
    u => list * .2 * Math.pow(Math.sin(Math.PI * Math.min(1, .04 + u * .93)), .75) + .002,
    10
  )
  geo.set(PAPER, SILK, CLEAN)
  for (let i = 0; i < 6; i++) {
    const y = -list * (.18 + i * .12)
    const round = list * .2 * Math.pow(Math.sin(Math.PI * (.04 - y / list * .93)), .75) + .003
    const angle = dice.between(0, 6)
    thread(geo,
      Array.from({ length: 10 },
        (_, i) => [Math.cos(angle + i * .7) * round, y + (i - 5) * list * .012, Math.sin(angle + i * .7) * round]),
      .0016)
  }
  geo.set(PAPER, SILK, CLEAN)
}

export const litter = (geo, dice) => {
  const roll = dice.random()
  if (roll < .3) {
    deadRat(geo, dice, 0)
  } else if (roll < .48) {
    deadRat(geo, dice, 1)
  } else {
    bones(geo, dice, 0)
  }
}

// A dark throat in the wall, and the silk that runs into it. round: the radius of the tunnel. pointAt(x, angle, lift): a
// place on its wall
function funnel(geo, dice, home, round, pointAt) {
  const u = (round / 1.62) ** .7
  const film = (turn, next, lift) => {
    const x = home + Math.cos(turn) * next
    const angle = HOLE + Math.sin(turn) * next / round
    return pointAt(x, angle, lift)
  }
  const count = 26
  const radius = .23 * u
  const reaches = Array.from({ length: count }, () => dice.between(.62, 1.05) * u)
  geo.set(RUBBER, [.03, .03, .03], CLEAN)
  for (let i = 0; i < 20; i++) {
    geo.quad(film(0, 0, .012), film(i / 20 * TAU, radius * 1.12, .012), film((i + .5) / 20 * TAU, radius * 1.12, .012),
      film((i + 1) / 20 * TAU, radius * 1.12, .012), [0, -Math.sin(HOLE), -Math.cos(HOLE)])
  }
  geo.set(PAPER, SILK, CLEAN)
  const curveAt = share => .02 + .13 * u * Math.pow(Math.max(0, 1 - share), 1.5)
  const ringAt = (i, share) => {
    const angle = i / count * TAU
    return film(angle, radius + (reaches[i % count] - radius) * share, share > .97 ? .004 : curveAt(share))
  }
  for (let i = 0; i < count; i++) {
    thread(geo, [0, .12, .35, .65, 1].map(share => ringAt(i, share)), .0032)
  }
  for (let index = 0; index < (geo.low ? 9 : 14); index++) {
    const share = (index / (geo.low ? 9 : 14)) ** 1.35 * .92
    for (let i = 0; i < count; i++) {
      if (dice.random() > share * .3) thread(geo, [ringAt(i, share), ringAt(i + 1, share)], index ? .0022 : .006)
    }
  }
  geo.set(FABRIC, [.7, .69, .64], CLEAN)
  for (let i = 0; i < count; i++) {
    const turn = i / count * TAU
    const angle = (i + 1) / count * TAU
    geo.quad(film(angle, radius, curveAt(0)), film(turn, radius, curveAt(0)), film(turn, radius * .8, .02),
      film(angle, radius * .8, .02))
    if (dice.random() < .7) {
      const cornerA = ringAt(i, .03)
      const cornerB = ringAt(i + 1, .03)
      const cornerC = ringAt(i + 1, .3)
      const cornerD = ringAt(i, .3)
      geo.quad(cornerA, cornerD, cornerC, cornerB)
      geo.quad(cornerB, cornerC, cornerD, cornerA)
    }
  }
}

// Single threads from wall to wall. z: how large the tunnel is, 1 for one to walk in
function looseEnds(geo, dice, count, from, to, z, pointAt) {
  geo.set(PAPER, SILK, CLEAN)
  for (let i = Math.round(count); i--;) {
    const x = dice.between(from, to)
    const angle = dice.between(-.2, Math.PI + .2)
    const along = angle + dice.between(.4, 1.1) * dice.pick([-1, 1])
    const here = pointAt(x, angle)
    const end = pointAt(x + dice.between(-.7, .7), Math.max(-.3, Math.min(Math.PI + .3, along)))
    const low = dice.between(.02, .12) * z
    thread(geo, curve([here, [(here[0] + end[0]) / 2, (here[1] + end[1]) / 2 - low, (here[2] + end[2]) / 2], end], 5),
      .0022)
  }
}

// In a tunnel, after everything else. tube: what tunnel() worked out about it. Returns the sheets that are strung
// across: [x, side, where the edge is]
export function lair(kit, dice, tube) {
  const { site, geo, room, width: roomWidth } = kit
  const { radius: round, centerY: farY, middle, top, at } = tube
  const z = round / 1.62
  const near = room.web
  const out = []
  geo.solid = false
  geo.dice = site.dice = dice
  // drawn first: a phone draws fewer of the rest
  const pointAt = (x, angle, lift = 0) => {
    const [, y, width] = at(0, angle)
    return [x, y - Math.sin(angle) * lift, width - Math.cos(angle) * lift]
  }
  const spots = room.lair
    ? [HOME - 3.4, HOME + 3.4].concat(roomWidth > 13 ? [roomWidth - 2.6] : [])
    : near > .5 && dice.random() < .7
    ? [dice.between(3, roomWidth - 3)]
    : []
  // under the funnel most of all
  const count = Math.round(roomWidth * (room.lair ? 1.5 : near * .5))
  for (let i = 0; i < count; i++) {
    geo.push().move(
      room.lair && i % 5 < 3 ? HOME + (dice.random() + dice.random() - 1) * 2.6 : dice.between(.8, roomWidth - .8),
      .012,
      middle + (dice.random() < .6 ? dice.pick([-1, 1]) * dice.between(.25, .52) : dice.between(-.4, .4)) * round
    ).rotY(dice.between(0, TAU))
    litter(geo, dice)
    geo.pop()
  }
  if (room.lair || near > .5 && dice.random() < .4) {
    geo.push().move(room.lair ? HOME + dice.between(-1.6, 1.6) : dice.between(1, roomWidth - 1), .012,
      middle + dice.pick([-1, 1]) * round * .42).rotY(
        dice.between(0, TAU)
      )
    bones(geo, dice, 1)
    geo.pop()
  }
  for (let i = Math.round(roomWidth * near * .55); i--;) {
    const x = dice.between(.6, roomWidth - .6)
    const angle = Math.PI / 2 + dice.between(-.75, .75)
    const here = pointAt(x, angle)
    const list = dice.between(.13, .2) * (.6 + z * .5)
    const height = dice.between(.05, .5) * z
    if (here[1] - height - list < top * .62) continue
    geo.set(PAPER, SILK, CLEAN)
    thread(geo, [here, [here[0], here[1] - height, here[2]]], .002)
    geo.push().move(here[0], here[1] - height, here[2]).rotY(dice.between(0, 6))
    bundle(geo, dice, list)
    geo.pop()
  }
  looseEnds(geo, dice, roomWidth * near * 2.2, .4, roomWidth - .4, z, pointAt)
  // sheets: a wheel over one side of the tunnel, with room to get past it on the other
  spots.forEach((x, i) => {
    x = Math.round((x - 1) / 2) * 2 + 1 + .35
    const side = (i & 1 ? 1 : -1) * (hashSide(room.seed) ? 1 : -1)
    const margin = .14 * round
    const hub = [farY + .12 * round, middle + side * (round * .5)]
    const rows = 15
    const rim = i => {
      const angle = i / rows * TAU
      const sine = Math.sin(angle)
      const dz = Math.cos(angle) * side
      let next = 9
      {
        const offY = hub[0] - farY
        const offZ = hub[1] - middle
        const along = offY * sine + offZ * dz
        const height = offY * offY + offZ * offZ - round * round * .985
        next = -along + Math.sqrt(along * along - height)
      }
      if (dz * side < -1e-3) next = Math.min(next, (side * (hub[1] - middle) - margin) / -(dz * side))
      if (sine < 0) next = Math.min(next, (hub[0] - .05) / -sine)
      return [next * dice.between(.93, 1), sine, dz]
    }
    const ribs = Array.from({ length: rows }, (_, i) => rim(i))
    const at2 = (i, share, low = 0) => {
      const [next, dy, dz] = ribs[(i + rows) % rows]
      return [x + Math.sin(share * 3.14) * .05 * z, hub[0] + dy * next * share - low, hub[1] + dz * next * share]
    }
    for (let j = 0; j < rows; j++) thread(geo, [at2(j, 0), at2(j, .5), at2(j, 1)], .002)
    for (let j = 0; j < rows; j++) thread(geo, [at2(j, 1), at2(j + 1, 1)], .003)
    const rings = geo.low ? 7 : 11
    for (let index = 1; index <= rings; index++) {
      for (let j = 0; j < rows; j++) {
        if (dice.random() > .1) {
          const share = .1 + index / (rings + 1) * .88
          const start = at2(j, share)
          const along = at2(j + 1, share)
          thread(geo, [start, [(start[0] + along[0]) / 2, (start[1] + along[1]) / 2 - .012 * z,
            (start[2] + along[2]) / 2], along], .0015)
        }
      }
    }
    out.push([x, side, margin])
  })
  if (room.lair) funnel(geo, dice, HOME, round, pointAt)
  return out
}

// The same in a small duct above a corridor (webs.js): lair.from and to are its ends, z its middle, home the hole.
// Something of it hangs out of the gratings, for whoever looks up before he climbs
export function loftLair(geo, dice, room, gratings) {
  const lair = room.loftLair
  const pointAt = (x, angle, lift = 0) => {
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    const reach = Math.min(LOFT.wide / Math.max(1e-4, Math.abs(cosine)), LOFT.high / Math.max(1e-4, Math.abs(sine))) -
      lift
    return [x, LOFT.middle + sine * reach, lair.z + cosine * reach]
  }
  geo.solid = false
  geo.dice = dice
  funnel(geo, dice, lair.home, .47, pointAt)
  looseEnds(geo, dice, (lair.to - lair.from) * 1.3, lair.from + .3, lair.to - .3, .4, pointAt)
  for (let i = Math.round((lair.to - lair.from) * .5); i--;) {
    const x = i % 5 < 3
      ? lair.home + (dice.random() + dice.random() - 1) * 1.8
      : dice.between(lair.from + .4, lair.to - .4)
    if (gratings.some(hole => Math.abs(hole.x - x) < .6)) continue
    geo.push().move(x, LOFT.floor + .012, lair.z + dice.between(-.2, .2)).rotY(dice.between(0, TAU))
    litter(geo, dice)
    geo.pop()
  }
  for (const hole of gratings) {
    if (Math.abs(hole.z - lair.z) > .5 || hole.x < lair.from || hole.x > lair.to) continue
    geo.set(PAPER, SILK, CLEAN)
    for (let i = 0; i < 7; i++) {
      const x = hole.x + dice.between(-.3, .3)
      const z = hole.z + dice.between(-.3, .3)
      const long = dice.between(.15, .75)
      const sway = dice.between(-.05, .05)
      thread(geo,
        curve([[x, LOFT.floor, z], [x + sway, LOFT.floor - long * .6, z], [x + sway * .4, LOFT.floor - long, z + sway]],
          5), .0016)
    }
  }
}

const hashSide = seed => (seed >>> 7) & 1
