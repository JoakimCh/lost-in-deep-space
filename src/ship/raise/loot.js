// What may be found here.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor, numberOf, chanceOf } from '../../lib/chance.js'
import { those, KINDS } from '../../rooms/index.js'
import { noise3 } from '../core.js'
import { MATERIAL } from '../geo.js'
import { coldRoom } from '../plan.js'

const SEEDED = those('seeds') // where a packet of seeds may lie

const TAPED = those('tapes') // where somebody would have had music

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

// where else on the same surface a thing may lie
const BESIDE = [[.1, 0], [-.1, 0], [0, .1], [0, -.1], [.2, 0], [-.2, 0], [.2, .1], [-.2, .1], [.3, 0], [-.3, 0]]

const NODDERS = those('bobble')

// what else lies about, by what is next door
const NEARBY = { homes: { can: .5, clothes: .5 }, social: { bottle: .8, choc: .5 }, care: { meds: 1, pills: .7 },
  science: { battery: .8, note: .5 }, grow: { bottle: .8, filter: .5 }, plant: { fuse: .7, coil: .7, gasket: .7 },
  store: { can: .8, battery: .5 }, command: { note: .7, battery: .5 } }

// loot & hints
export function loot(build) {
  const { room, geo, fullWidth, fullDepth, corr, tide, thick, fullHeight, wet, surfs, stash, crossing, patchy, floor0,
    rusty, even, dampen } = build
  const dice = diceFor('loot', room.seed) // own stream: loot must not depend on graphics quality
  const items = []
  const table = { ...KINDS[room.type].loot || { fuse: 1, filter: 1, coil: 1, gasket: 1, battery: 1, can: 1, note: 1 } }
  if (!corr) {
    for (const [key, v] of Object.entries(NEARBY[room.beside] || {})) {
      table[key] = (table[key] || 0) + v
    }
  }
  // Where something comes to lie on a surface, dx and dz beside the middle of it: as near to that as there is something
  // under it and nothing it would stick in, another find least of all
  const lay = (surf, dx = 0, dz = 0) => {
    const bounds = geo.bounds || []
    const goodAt = (x, y, z) => {
      if (items.some(({ pos }) => Math.hypot(pos[0] - x, pos[1] - y, pos[2] - z) < .09)) return false
      let under = false
      for (let i = 0; i < bounds.length; i += 6) {
        if (x < bounds[i] || x > bounds[i + 3] || z < bounds[i + 2] || z > bounds[i + 5]) continue
        const top = bounds[i + 4]
        if (top > y + .03 && top < y + .4 && bounds[i + 1] < y + .12) return false
        if (Math.abs(top - y) < .05) under = true
      }
      return under
    }
    for (const [atX, atZ] of [...[1, .6, .3, 0].map(share => [dx * share, dz * share]), ...BESIDE]) {
      const place = [surf[0] + atX, surf[1], surf[2] + atZ]
      if (goodAt(...place)) return place
    }
    return surf
  }
  dice.shuffle(surfs)
  for (const surf of surfs.slice(0, 5)) {
    if (dice.chance(.42)) {
      items.push({ kind: dice.weighted(table), pos: lay(surf), number: items.length, seed: dice.whole(0, 1e6) })
    }
  }
  const put = (kind, scale) => {
    const surf = surfs[surfs.length - 1 - scale % surfs.length]
    if (surf) {
      items.push({ kind, pos: lay(surf, scale * .16), number: 90 + scale,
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
    items.push({ kind: 'note', pos: surfs[0] ? lay(surfs[0], 0, .08) : geo.point([crossing[0][0], .02, crossing[0][1]]),
      number: 95, seed: 5e6 + room.page })
  }
  if (surfs.length &&
    (room.page === 0 ||
      TAPED.has(room.type) && chanceOf('taped', room.seed) < .07))
  {
    const surf = surfs[surfs.length >> 1]
    items.push({ kind: 'tape', pos: lay(surf, .1, -.06), number: 94, seed: numberOf('tape', room.seed) % 1e6 })
  }
  if (surfs.length && (room.type === 'hydro' || SEEDED.has(room.type) && chanceOf('seeds', room.seed) < .1)) {
    const surf = surfs[0]
    items.push({ kind: 'seeds', pos: lay(surf, -.11, .05), number: 100,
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
    items.push({ kind: 'crowbar', pos: surfs[1] ? lay(surfs[1]) : geo.point([crossing[0][0], .02, crossing[0][1]]),
      number: 97, seed: numberOf('which crowbar', room.seed) % 1e6 })
  }
  if (surfs.length &&
    (room.type === 'armory' && (room.first || chanceOf('cupboard front', room.seed) < .5) ||
      KINDS[room.type].tracker && chanceOf('cupboard front', room.seed) < .05))
  {
    const surf = surfs[surfs.length - 1]
    items.push({ kind: 'tracker', pos: lay(surf, -.3), number: 98, seed: 1 })
  }
  // a figure with a nodding head (game/record.js)
  if (surfs.length && chanceOf('bobble', room.seed) < (NODDERS.has(room.type) ? .075 : .02)) {
    const pick = stash.findIndex(item => item[1] >= 0)
    const hidden = pick >= 0 && chanceOf('hidden bobble', room.seed) < .4 ? stash[pick][0] : null
    const surf = surfs[Math.min(5, surfs.length - 1)]
    items.push({ kind: 'bobble', pos: hidden || lay(surf, -.13, -.04), number: 101,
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
    items.push({ kind: 'mug', pos: lay(surfs[surfs.length - 1]), number: 99, seed: 1 })
  }

  if (patchy || rusty) {
    dampen()
    even(floor0, build.thing0, true)
    even(build.thing0, geo.vertexCount, false)
  }
  if (coldRoom(room)) frost(geo, fullHeight, fullWidth, fullDepth, thick)
  return { items }
}
