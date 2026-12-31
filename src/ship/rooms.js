// Turns a room description from layout.js into geometry, colliders, lamps, voxels, loot and things to use.
import './furniture.js'
import './machinery.js'
import './camp.js'
import './pods.js'
import './closet.js'
import './craft.js'
import './mess.js'
import './goods.js'
import './washer.js'
import './shower.js'
import './lock.js'
import './berth.js'
import './office.js'
import './family.js'
import './warden.js'
import './bathroom.js'
import './fuse.js'
import './winder.js'
import './replicator.js'
import './coldwall.js'
import './lockers.js'
import './spares.js'
import './shared.js'
import './playroom.js'
import './household.js'
import './solace.js'
import './sport.js'
import { PROPS } from './props.js'
import { aquawall, fishbowl } from './aqua.js'
import { recycler } from './still.js'
import { wares, cropWall } from './variants.js'
import { LAB } from './lab.js'
import { reachable } from './access.js'
import { begin } from './raise/begin.js'
import { openings } from './raise/openings.js'
import { ground } from './raise/floor.js'
import { shellAndThings } from './raise/shell.js'
import { extras } from './raise/extras.js'
import { loot } from './raise/loot.js'
import { finish } from './raise/voxels.js'

Object.assign(PROPS, { aquawall, fishbowl, recycler, wares, crop: site => cropWall(site, site.crop), ...LAB })

export function buildRoom(room, density = 1, live = false, low = density < .6) {
  return reachable(room, raise(room, density, live, low), i => raise(room, density, live, low, i))
}

// A room, step by step. Every step takes what it needs from `build` and gives back what it adds; the files are in raise/
function raise(room, density, live, low, leave = -1) {
  const build = begin(room, density, live, low, leave)
  const add = more => Object.assign(build, more)
  add(openings(build))
  add(ground(build))
  shellAndThings(build)
  add(extras(build))
  add(loot(build))
  return finish(build)
}

export { holeSize } from './raise/common.js'
