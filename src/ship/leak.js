// Where the ceiling drips. In the rooms people looked after something was put under it: a pail, a pot, a washing-up
// bowl. Elsewhere there is a puddle. The drops themselves: src/game/drips.js
import { MATERIAL } from './geo.js'
import { spin } from './shared.js'
import { diceFor } from '../lib/chance.js'

const { CERAMIC, STEEL, TIMBER, GRATE, CARPET } = MATERIAL
const TAU = Math.PI * 2
const PAINTED = { rust: .3, grow: .1, variant: 4 }
const WORN = { rust: .4, grow: .04 }
const ODDS = { kept: .06, worn: .16, green: .26, foul: .3 }
const NOT = new Set(['duct', 'tram', 'quiet', 'lift', 'ladder', 'drift', 'freezer', 'station', 'planetarium', 'pool',
  'arbor', 'garden', 'upside', 'cinema'])

// A puddle is a patch of the floor it lies on, with the same tiles and the same joints. How deep it stands is kept
// where the shading is: 0 in the middle, 1 (dry) along the rim, see soak in render/lib.js
const pool = (geo, x, z, radius, dice, floor, uvo, grow) => {
  const phaseA = dice.between(0, 6)
  const phaseB = dice.between(0, 6)
  const rough = dice.between(.12, .26)
  const vertexStart = geo.vertexCount
  geo.set(floor.kind[0], floor.tint).sheet(28, 5, (u, v) => {
    const angle = -u * TAU
    const reach = v * radius * (1 + rough * Math.sin(2 * angle + phaseA) + rough * .5 * Math.sin(3 * angle + phaseB))
    return [Math.sin(angle) * reach, .005, Math.cos(angle) * reach]
  })
  for (let vertex = vertexStart; vertex < geo.vertexCount; vertex++) {
    const v = geo.uv[vertex * 2 + 1]
    const farX = geo.pos[vertex * 3]
    const farZ = geo.pos[vertex * 3 + 2]
    geo.col[vertex * 4 + 3] = 255 * Math.max(0, (v - .76) / .24)
    geo.uv[vertex * 2] = farX + uvo[0]
    geo.uv[vertex * 2 + 1] = farZ + uvo[1]
    geo.nor[vertex * 4] = geo.nor[vertex * 4 + 2] = 0
    geo.nor[vertex * 4 + 1] = 127
    for (let index = 1; index < 4; index++) geo.mat[vertex * 4 + index] = floor.kind[index]
    if (grow) geo.mat[vertex * 4 + 2] = 255 * grow(farX, farZ)
  }
}

const VESSEL = { // each returns how high the water stands in it
  pail(geo, dice) {
    const y = dice.between(.12, .23)
    const radiusAt = height => .105 + (height - .002) / .268 * .035
    geo.set(CERAMIC, dice.pick([[.16, .3, .5], [.55, .14, .1], [.7, .68, .6], [.5, .53, .54]]), PAINTED)
    for (const profile of [[[.105, .002], [.14, .27]], [[.14, .27], [.148, .272]], [[.148, .272], [.148, .286]], [[.148,
      .286], [.134, .286]], [[.134, .286], [radiusAt(y) - .006, y - .01]]])
    {
      spin(geo, 28, profile)
    }
    geo.set(STEEL, [1, 1, 1], WORN).tube(Array.from({ length: 13 }, (_, i) => {
      const along = i / 12 * Math.PI
      return [Math.cos(along) * .15, .265 - Math.sin(along) * .035, Math.sin(along) * .15]
    }), .004, 5)
    return [y, radiusAt(y) - .005]
  },
  pot(geo, dice) {
    const radius = dice.between(.11, .14)
    const height = radius * 1.05
    const y = height * dice.between(.45, .85)
    geo.set(CERAMIC, dice.pick([[.5, .52, .53], [.62, .2, .14], [.2, .33, .3]]), PAINTED)
    for (const profile of [[[radius - .01, .002], [radius, .014]], [[radius, .014], [radius, height]], [[radius,
      height], [radius + .006, height + .003]], [[radius + .006, height + .003], [radius - .005, height + .003]], [[
      radius - .005,
      height + .003
    ], [radius - .005, y - .01]]]) {
      spin(geo, 28, profile)
    }
    geo.set(CERAMIC, [.08, .08, .08], PAINTED)
    for (const side of [-1, 1]) {
      geo.tube([[side * radius, height - .035, -.035], [side * (radius + .035), height - .03, -.028], [
        side * (radius + .035),
        height - .03,
        .028
      ], [side * radius, height - .035, .035]], .007, 6)
    }
    return [y, radius - .005]
  },
  bowl(geo, dice) {
    const y = dice.between(.05, .1)
    const radiusAt = height => .13 + height * .4
    geo.set(CERAMIC, dice.pick([[.7, .62, .36], [.4, .58, .56], [.75, .42, .34]]), PAINTED)
    for (const profile of [[[.13, .002], [radiusAt(.12), .12]], [[radiusAt(.12), .12], [radiusAt(.12) + .016, .122]], [[
      radiusAt(.12) + .016,
      .122
    ], [
      radiusAt(.12) - .006,
      .126
    ]], [[radiusAt(.12) - .006, .126], [radiusAt(y) - .008, y - .008]]]) {
      spin(geo, 30, profile)
    }
    return [y, radiusAt(y) - .006]
  }
}

export function leaks(
  { site, geo, room, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, corr, wet, cond, meets,
    crossing, floors, uvo, grow }
) {
  if (wet || NOT.has(room.type) || room.height > 1 || room.nest || room.start || room.den) return
  const dice = diceFor('leak', room.seed)
  const was = geo.dice
  const solid = geo.solid
  if (!dice.chance(ODDS[cond] || 0)) return
  geo.dice = dice
  geo.solid = false
  for (let index = corr ? dice.whole(1, 3) : 1; index--;) {
    for (let index = 0; index < 16; index++) {
      const alongX = roomWidth >= roomDepth
      const inset = wallThick + dice.between(.32, .7)
      const farSide = dice.chance(.5)
      const along = wallThick + .45 + dice.random() * ((alongX ? roomWidth : roomDepth) - 2 * wallThick - .9)
      const across = corr
        ? farSide ? inset : (alongX ? roomDepth : roomWidth) - inset
        : wallThick + .5 + dice.random() * ((alongX ? roomDepth : roomWidth) - 2 * wallThick - 1)
      const [x, z] = alongX ? [along, across] : [across, along]
      if (site.drips.some(drip => Math.hypot(drip.pos[0] - x, drip.pos[2] - z) < 4) || crossing.some(crossing =>
        Math.hypot(crossing[0] - x, crossing[1] - z) < 1.35
      ) || meets(geo.aabb(x, .9, z, .5, 1.7, .5), 0)) {
        continue
      }
      let y = .006
      let radius = dice.between(.38, .75)
      const floor = floors.find(floor =>
        ![GRATE, CARPET, TIMBER].includes(floor.kind[0]) && x - radius > floor.box[0] && x + radius < floor.box[2] &&
        z - radius > floor.box[1] &&
        z + radius < floor.box[3]
      )
      const under = dice.chance({ kept: .95, worn: .55, green: .15, foul: .2 }[cond]) || !floor
      const kind = under ? dice.weighted({ pail: 5, pot: 2, bowl: 2 }) : 'floor'
      geo.push()
      if (under) {
        geo.move(x, 0, z).rotY(dice.between(0, 6))
        const pick = dice.pick
        let tone
        dice.pick = list =>
          tone = pick.call(dice, list)
        ;[y, radius] = VESSEL[kind](geo, dice)
        delete dice.pick
        geo.set(CERAMIC, tone.map(v => .05 + v * .3), { rust: 0, grow: 0, variant: 2 }).sheet(24, 1,
          (u, v) => [Math.sin(-u * TAU) * radius * (.02 + .98 * v), y, Math.cos(-u * TAU) * radius * (.02 + .98 * v)])
        geo.hit(0, .13, 0, .26, .26, .26)
      } else {
        geo.move(x, 0, z)
        pool(geo, x, z, radius, dice, floor, uvo, grow)
      }
      geo.pop()
      site.drips.push({ pos: [x, y, z], kind, radius, every: dice.between(1.4, 6.5), time: dice.random() })
      if (under) {
        site.use('look', [x, .3, z], { what: 'leak',
          label: { pail: 'Bucket', pot: 'Pot', bowl: 'Washing-up bowl' }[kind] })
      }
      break
    }
  }
  geo.dice = was
  geo.solid = solid
}
