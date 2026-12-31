// Putting a piece of furniture in its place, and taking it back when it stands in something else.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { HUNG } from './common.js'

// Draws with the back against a wall: x along it, z out into the room. away: how far from the middle of the wall
export function against({ inWall, geo, thick }, side, u, draw, away = thick) {
  inWall(side, () => {
    geo.push().move(u, 0, away)
    draw()
    geo.pop()
  })
}

export function stand(build, slot, draw, must) {
  const { fronts, frames } = build
  build.front = null
  const ok = place(build, slot, draw, must)
  if (ok && build.front) {
    const go = slot[1] - build.front.along
    const turn = frames[slot[0]][2]
    const x = go * Math.cos(turn)
    const z = -go * Math.sin(turn)
    const box = build.front.box
    fronts.push([box[0] + x, box[1], box[2] + z, box[3] + x, box[4], box[5] + z])
  }
  return ok
}

export function place(build, slot, draw, must) {
  const { leave, geo, lamps, uses, turns, surfs, parts, stash, crates, tears, pots, glowBudget, site, meets, cross,
    stood, thrown, move3, fronts, frames } = build
  const [side, along, , [lower, upper]] = slot
  const colliders = geo.colliders
  const solids = geo.solids
  const disc = geo.disc
  const squares = geo.squares
  const lists = [uses, surfs, lamps, parts, crates, turns, pots, stash, site.airs, site.balls, colliders, solids, disc,
    squares, geo.frag || [], site.tubes, site.holds, geo.made, geo.bounds || []]
  const counts = lists.map(from => from.length)
  const hand = [geo.vertexCount, geo.indexCount, build.small, glowBudget.count]
  const [wallX, wallZ, turn] = frames[side]
  const cosine = Math.cos(turn)
  const sine = -Math.sin(turn)
  const count = counts[10]
  draw(along)
  if (build.front) build.front.along = along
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
      if (meets(others, margin, build.built, count) || fronts.some(front => cross(others, front))) return true
    }
    if (!build.front) return false
    const box = build.front.box
    return meets([box[0] + cosine * shift, box[1], box[2] + sine * shift, box[3] + cosine * shift, box[4],
      box[5] + sine * shift], margin, build.built, count)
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
    thrown.push([typeof slot[2] === 'string' ? slot[2] : '', geo.vertexCount - hand[0]])
    lists.forEach((list, i) => {
      list.length = counts[i]
    })
    ;[geo.vertexCount, geo.indexCount, build.small, glowBudget.count] = hand
    return false
  }
  const x = go * cosine
  const z = go * sine
  slot[1] += go
  for (let i = hand[0]; i < geo.vertexCount; i++) {
    geo.pos[i * 3] += x
    geo.pos[i * 3 + 2] += z
  }
  for (const [list, index] of [[colliders, 10], [lists[18], 18]]) {
    for (let i = counts[index]; i < list.length; i += 6) {
      list[i] += x
      list[i + 3] += x
      list[i + 2] += z
      list[i + 5] += z
    }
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
