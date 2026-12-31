// The finished room: its walls once more as small cubes, for light and bullets, and everything together for the game.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor } from '../../lib/chance.js'
import { VOX, DECK } from '../core.js'
import { Geo, MATERIAL, LAYER_RGB } from '../geo.js'
import { wide } from '../junction.js'
import { COND } from '../plan.js'

const { PANEL, TREAD } = MATERIAL

// One quad of black water per room, with what floats on it. The quad comes first, so a drained room can draw only the
// litter.
function waterGeo(pool, low) {
  const dice = diceFor('door leaf', pool.seed)
  const geo = new Geo(dice)
  const [wide, , deep] = pool.size
  geo.low = low
  geo.solid = false
  geo.place(COND[pool.cond])
  geo.set(MATERIAL.WATER, [1, 1, 1], { rust: 0, grow: 0 }).quad([0, 0, deep], [wide, 0, deep], [wide, 0, 0], [0, 0, 0],
    [0, 1, 0], [0, deep, wide, deep, wide, 0, 0, 0])
  for (let i = Math.round(wide * deep * .22); i--;) {
    const edge = dice.chance(.65)
    const x = edge && dice.chance(.5)
      ? dice.pick([pool.thick + .25, wide - pool.thick - .25]) + dice.between(-.15, .15)
      : dice.between(.8, wide - .8)
    const z = edge
      ? dice.pick([pool.thick + .25, deep - pool.thick - .25]) + dice.between(-.15, .15)
      : dice.between(.8, deep - .8)
    const roll = dice.whole(0, 6)
    geo.push().move(x, 0, z).rotY(dice.between(0, 6.3))
    if (roll < 2) {
      geo.set(MATERIAL.PAPER, [.9, .85, .7], { variant: dice.whole(0, 2), rust: 0 }).box(0, .002, 0, .21, .003, .29,
        .001)
    } else if (roll === 2) {
      geo.set(MATERIAL.STEEL, [1.3, 1.1, .9], { rust: .8 }).cyl([-.055, .008, 0], [.055, .008, 0], .036, .036, 12)
    } else if (roll === 3) {
      geo.set(MATERIAL.BARK, [1.6, 1.4, 1.1], { rust: 0 }).box(0, .006, 0, dice.between(.3, .8), .035, .09, .006)
    } else if (roll === 4) {
      geo.set(MATERIAL.CERAMIC, [.5, .8, .6], { rust: 0 }).cyl([-.09, .01, 0], [.06, .01, 0], .034, .034, 12).cyl([.06,
        .01, 0], [.12, .012, 0], .014, .012, 8)
    } else {
      for (let index = dice.whole(3, 7); index--;) {
        const from = dice.between(0, 6.3)
        const width = dice.between(.03, .09)
        geo.set(MATERIAL.LEAF, [.4, .6, .2], { rust: dice.random() }).leaf([dice.between(-.2, .2), .004,
          dice.between(-.2, .2)], [Math.cos(from), .02, Math.sin(from)], width * 2, width, 0, 2, 0)
      }
    }
    geo.pop()
  }
  return geo.finish()
}

export function finish(build) {
  const {
    room,
    raw,
    isTram,
    geo,
    fullWidth,
    fullDepth,
    org,
    style,
    big,
    condName,
    keypads,
    thick,
    fullHeight,
    wet,
    lamps,
    uses,
    turns,
    parts,
    crates,
    panes,
    holes,
    tears,
    pots,
    mapsAt,
    lining,
    wallTint,
    site,
    prints,
    stood,
    doors,
    sides,
    grates,
    inWall,
    duo,
    laid,
    isLadder,
    hole,
    eggs,
    spots,
    brood,
    hatches,
    items
  } = build
  // voxelise: solid block, carve the interior and openings, then stamp every solid primitive
  const cellsX = fullWidth / VOX
  const cellsY = room.height * DECK / VOX
  const count = fullDepth / VOX
  const vox = new Uint8Array(cellsX * cellsY * count * 4)
  const rgb = LAYER_RGB[style[1]].map((v, i) => v * (duo ? duo[0][i] * .35 + duo[1][i] * .65 : wallTint[i]))
  const floorColor = laid
    ? LAYER_RGB[laid[0]].map((v, i) => v * laid[1][i])
    : lining?.floor && !wet && (style[0] === PANEL || style[0] === TREAD) && !big
    ? LAYER_RGB[lining.floor[0]].map((v, i) => v * lining.floor[1][i])
    : LAYER_RGB[style[0]]
  const fill = (box, rgb, alpha) => {
    const low = [0, 1, 2].map(i => Math.max(0, Math.round(box[i] / VOX - .15)))
    const edge = [cellsX, cellsY, count].map((normal, i) =>
      Math.min(normal, Math.max(low[i] + (alpha ? 1 : 0), Math.round(box[i + 3] / VOX + .15)))
    )
    for (let z = low[2]; z < edge[2]; z++) {
      for (let y = low[1]; y < edge[1]; y++) {
        for (let x = low[0]; x < edge[0]; x++) {
          const other = ((z * cellsY + y) * cellsX + x) * 4
          vox[other] = Math.min(255, rgb[0] * 255)
          vox[other + 1] = Math.min(255, rgb[1] * 255)
          vox[other + 2] = Math.min(255, rgb[2] * 255)
          vox[other + 3] = alpha
        }
      }
    }
  }
  if (isTram) {
    fill([0, 0, 0, fullWidth, 9, fullDepth], [0, 0, 0], 0)
    fill([2.5, 0, 0, 17.5, .2, fullDepth], [.2, .2, .2], 255)
  } else {
    // bottom voxel layer is the floor
    fill([0, 0, 0, fullWidth, room.height * DECK, fullDepth], rgb, 255)
    fill([thick, VOX, thick, fullWidth - thick, fullHeight, fullDepth - thick], [0, 0, 0], 0)
    for (let z = 0; z < count; z++) {
      for (let x = 0; x < cellsX; x++) {
        const other = z * cellsY * cellsX * 4 + x * 4
        vox[other] = floorColor[0] * 255
        vox[other + 1] = floorColor[1] * 255
        vox[other + 2] = floorColor[2] * 255
      }
    }
    if (isLadder) {
      if (room.up) fill([hole[0], 2, hole[1], hole[2], 9, hole[3]], [0, 0, 0], 0)
      if (room.down) fill([hole[0], 0, hole[1], hole[2], .3, hole[3]], [0, 0, 0], 0)
    }
    const saved = geo.solids
    geo.solids = []
    const wasS = geo.solid
    geo.solid = true
    for (const side in sides) {
      inWall(side, () => {
        for (const hole of sides[side]) {
          const others = geo.aabb(hole.along, ((hole.y0 || VOX) + hole.height) / 2 + .1, thick / 2, hole.width,
            hole.height - (hole.y0 || VOX) + .1, thick + .3)
          fill(others, [0, 0, 0], 0)
        }
      })
    }
    geo.solids = saved
    geo.solid = wasS
  }
  const solids = geo.solids
  for (let i = 0; i < solids.length; i += 10) {
    const lines = LAYER_RGB[solids[i + 9]]
    const tint = [solids[i + 6], solids[i + 7], solids[i + 8]]
    const ext = Math.min(solids[i + 3] - solids[i], solids[i + 4] - solids[i + 1], solids[i + 5] - solids[i + 2])
    if (ext < .1) continue
    fill(solids.slice(i, i + 6), lines.map((v, index) => Math.min(1, v * tint[index])), 255)
  }
  const skin = wet
    ? waterGeo({ seed: room.seed, cond: condName, size: [fullWidth, fullHeight, fullDepth], thick }, geo.low)
    : null
  const frag = geo.shards()
  return {
    stood,
    gratings: grates,
    mapsAt,
    prints,
    ribs: geo.ribs,
    frag,
    made: geo.made,
    parts,
    crates,
    panes,
    turns: turns.map(turn => ({ geo: geo.cut(...turn), pos: turn[4], axis: turn[5], look: turn[6] })),
    skin,
    id: room.id,
    cond: condName,
    live: raw,
    hatches,
    tears,
    pots,
    airs: site.airs,
    tubes: site.tubes,
    holds: site.holds,
    drips: site.drips,
    hush: laid ? laid[0] : 0,
    geo: geo.finish(),
    origin: org,
    size: [fullWidth, fullHeight, fullDepth],
    dims: [cellsX, cellsY, count],
    vox,
    colliders: new Float32Array(geo.colliders),
    rounds: geo.rounds(),
    lamps,
    uses,
    items,
    eggs,
    spots,
    wet,
    nest: !!room.nest,
    brood,
    sheets: build.sheets,
    keypads,
    rail: build.track,
    pool: site.pool,
    dome: site.dome,
    perch: site.perch,
    balls: site.balls,
    holes,
    thick,
    doors,
    facade: room.open && !room.space && !isTram
  }
}
