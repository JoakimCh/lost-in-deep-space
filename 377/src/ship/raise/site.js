// `site`: what every builder of furniture is handed. The drawing kit, the dice, the size of the room, and calls for lamps,
// things to use and parts that move. What is on it and how it is used: docs/notes/building.md
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { OPT } from '../core.js'
import { plants } from '../growth.js'
import { hisBay } from '../plan.js'

export function siteOf(build) {
  const { room, live, spilt, cut, geo, roomDice, fullWidth, fullDepth, fullHeight, vary, lining, accent, cond, condName,
    lamps, uses, turns, surfs, parts, stash, crates, pots, growth, glowBudget } = build
  const site = {
    crop: vary?.crop,
    wares: vary?.wares,
    cut,
    geo,
    dice: roomDice,
    height: fullHeight,
    timber: lining?.timber,
    tint2: accent,
    width: fullWidth,
    depth: fullDepth,
    start: room.start && (hisBay(room) ? 2 : 1),
    live,
    spilt,
    airs: [],
    tubes: [],
    holds: [],
    drips: [],
    balls: [],
    type: room.type,
    seed: room.seed,
    lampState: (chance = .6) => {
      const roll = roomDice.random()
      const flicker = roomDice.random()
      const seed = roomDice.whole(2, 250)
      return live
        ? (flicker < .06 ? seed : 1)
        : cut
        ? 0
        : roll > chance * cond.lit * OPT.light / .62
        ? 0
        : flicker < (condName === 'kept' ? .05 : .35)
        ? seed
        : 1
    },
    lamp(pos, color, seed, range) {
      const item = geo.point(pos)
      if (seed && (range > 6 || build.small++ < 8)) lamps.push([...item, ...color, seed, range])
    },
    // facing: which way somebody sitting here looks
    use(kind, pos, data = {}) {
      const use = { type: kind, pos: geo.point(pos), number: uses.length, ...data }
      if (data.facing) {
        const from = geo.point([0, 0, 0])
        const to = geo.point(data.facing)
        use.face = Math.atan2(from[0] - to[0], from[2] - to[2])
      }
      uses.push(use)
    },
    // draw: something that goes round its x axis at pos while the power is on, or round y always
    turning(pos, draw, axis = 'x', v = 1) {
      const firstIndex = geo.indexCount
      const firstVertex = geo.vertexCount
      draw()
      if (geo.vertexCount > firstVertex && (live || axis === 'y' || v === 'swing')) {
        const from = geo.point(pos)
        const to = geo.point(axis === 'z' ? [pos[0], pos[1], pos[2] + 1] : [pos[0] + 1, pos[1], pos[2]])
        turns.push([firstIndex, firstVertex, geo.indexCount, geo.vertexCount, from,
          axis === 'y' ? 'y' : Math.abs(to[0] - from[0]) > .5 ? 'x' : 'z', v])
      }
    },
    surf(pos) {
      surfs.push(geo.point(pos))
    },
    // what is kept in here, for when it is shot (game/react.js)
    hold(kind, x, y, z, sx, sy, sz, more) {
      const box = geo.aabb(x, y, z, sx, sy, sz)
      this.holds.push({ kind, from: box.slice(0, 3), to: box.slice(3), ...more })
    },
    // keep this much floor free in front of it
    front(x, z, width, depth) {
      build.front = { box: geo.aabb(x, 1, z + depth / 2, width, 1.6, depth) }
    },
    // A piece he can move. draw: draws it, spot: what it turns about. to: how far (axis: the axis, up if left out),
    // slide: where it goes. open: it stands open as drawn. Stays part of the room until it is touched (game/parts.js)
    part(spot, kind, draw, { axis = [0, 1, 0], slide, at = spot, ...more } = {}) {
      const firstIndex = geo.indexCount
      const firstVertex = geo.vertexCount
      draw?.()
      if (draw && geo.vertexCount === firstVertex) return -1
      const pos = geo.point(spot)
      const turned = axis => geo.point(spot.map((item, i) => item + axis[i])).map((item, i) => item - pos[i])
      return parts.push({ ranges: draw ? [firstIndex, firstVertex, geo.indexCount, geo.vertexCount] : null, pos, kind,
        axis: turned(axis), slide: slide ? turned(slide) : null, at: geo.point(at), ...more,
        ...more.glow && { glow: [geo.point(more.glow[0]), more.glow[1], more.glow[2]] } }) - 1
    },
    stash(pos, part, sure) {
      stash.push([geo.point(pos), part, sure])
    }, // room for a find behind a part
    crates,
    // somebody waters these
    plant(pos, size, kind) {
      const item = geo.point(pos)
      if (pots.length < 40 && !pots.some(pot => Math.hypot(pot[0] - item[0], pot[2] - item[2]) < .5)) {
        pots.push(item)
      }
      plant(pos, size, kind)
    },
    vine(pos, length) {
      vine(pos, length)
    }
  }

  const { plant, vine, bulb, thinned } = plants({ geo, dice: roomDice, site, growth, glowBudget })
  return { site, plant, vine, bulb, thinned }
}
