// Holes in walls: rat holes, and pieces that have come off so that one sees the pipes behind.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { chanceOf, diceFor } from '../../lib/chance.js'
import { cable, pipe, dangling } from '../fittings.js'
import { MATERIAL } from '../geo.js'
import { innards } from '../innards.js'

const { PANEL, STEEL, DIRT, CERAMIC } = MATERIAL

// rusted through at the foot of the wall: where the rats really come out, if nothing stands in front of it. Throws no
// dice. One or two to a room, a few in a corridor
export function rathole(build, x) {
  const { room, geo, fullWidth, fullDepth, corr, thick, holes, lining, free } = build
  if (build.ratholes >= (corr || fullWidth * fullDepth > 60 ? 3 : 1) ||
    chanceOf('which rat hole', room.seed, build.ratholes, x * 50 | 0) > .6)
  {
    return
  }
  build.ratholes++
  const at = geo.point([x, 0, thick + .1])
  free([x - .12, 0, thick, x + .12, .17, thick + .3], () => {
    holes.push(at)
    const count = chanceOf('rat hole', room.seed, x * 37 | 0) * 40
    const z = thick + (lining ? .034 : .017)
    const edge = (u, v) => {
      const from = Math.PI * u
      const wobble = 1 + Math.sin(u * 13 + count) * .09 + Math.sin(u * 29 + count * 3) * .06
      return [x - Math.cos(from) * (.068 + v * .022) * wobble, Math.sin(from) ** .8 * (.105 + v * .02) * wobble]
    }
    const solid = geo.solid
    geo.solid = false
    geo.set(lining ? DIRT : STEEL, lining ? [.5, .4, .3] : [.55, .3, .16], { rust: lining ? 0 : 1, grow: .1 }).sheet(
      15,
      2,
      (u, v) => {
        const [across, up] = edge(1 - u, 1 - v)
        return [across, up, z + (1 - v) * .002]
      }
    )
    const vertexStart = geo.vertexCount
    geo.set(CERAMIC, [1, 1, 1], { rust: 0, grow: 0,
      variant: chanceOf('rat hole wall', room.seed, x * 37 | 0) < .5 ? 10 : 11 }).sheet(15, 2, (u, v) => {
        const [across, up] = edge(1 - u, 0)
        return [x + (across - x) * (1 - v), up * (1 - v), z + .0015]
      })
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
      const v = 1 - geo.uv[firstVertex * 2 + 1]
      const [across, up] = edge(1 - geo.uv[firstVertex * 2], 0)
      geo.uv[firstVertex * 2] = (across - x) * v
      geo.uv[firstVertex * 2 + 1] = up * v
    }
    geo.solid = solid
  })
}

export function torn(build, x0, x1, y0, height, width) {
  const { room, live, roomDice, geo, condName, thick, holes, tears, lining, wallTint, site, free } = build // a piece of wall is gone: guts of the ship
  {
    const pos = geo.point([(x0 + x1) / 2, (y0 + height) / 2, thick])
    const edge = geo.point([(x0 + x1) / 2, (y0 + height) / 2, thick + 1])
    if (width > .55) {
      tears.push({ pos, normal: [Math.round(edge[0] - pos[0]), Math.round(edge[2] - pos[2])], width, y0, y1: height })
    }
  }
  for (let index = 0; index < 5; index++) {
    const y = roomDice.between(y0 + .05, height - .05)
    if (index < 3) {
      cable(site, [x0 + .02, y, thick - .07], [x1 - .02, roomDice.between(y0, height), thick - .07],
        roomDice.between(-.05, .15), roomDice.between(.008, .022),
        roomDice.pick([[1, 1, 1], [1, 1, 1], [5, 1, .7], [4, 3.2, .7]]))
    } else {
      pipe(site, [[x0, y, thick - .08], [x1, y, thick - .08]], roomDice.between(.015, .035), [1, .8, .6])
    }
  }
  if (roomDice.chance(.6)) {
    free([x0, y0 + .1, thick, x1, height, thick + .25], dice =>
      dangling(site, [x0 + width * dice.between(.2, .8), y0 + (height - y0) * .8, thick - .02], (height - y0) * .9,
        dice.whole(2, 5)))
  }
  if (roomDice.chance(.4) && width > .7) {
    free([x0, 0, thick, x1, .4, thick + .85], dice =>
      geo.push().move(x0 + width / 2, .02, thick + .4).rotY(dice.between(0, 3)).rotX(-1.5 + dice.between(0, .1)).set(
        PANEL,
        wallTint,
        {
          rust: .9
        }
      ).slab(-width * .45, -.4, 0, width * .45, .4, .02, .008).pop())
  }
  build.torns++
  if (y0 > .1) {
    rathole(build, x0 + width / 2)
  } else {
    const x = x0 + width / 2
    const at = geo.point([x, 0, thick + .1])
    free([x - .12, 0, thick, x + .12, .17, thick + .3], () => holes.push(at))
  }
  if (width > .5 && height - y0 > .6) {
    innards(site, diceFor('innards', room.seed, build.torns), x0, x1, Math.max(y0, lining ? .5 : y0),
      Math.min(height, 2.4), thick, live, condName, free, Math.min(height, 4.2), y0)
  }
}
