// How the rooms of one kind differ in the planned ship. The key is what the plan calls the room: its `kind` (a sort of
// store, say) or else its type in
// its file in src/rooms. What a sort does not say comes from the kind of room it is furnished as.
//   wall: what stands along the walls and how often      centre: the same for the middle of the floor      mid: whose
//     middle it has (MIDDLE), null for none
//   as: furnished as another kind of room altogether     crop: what grows there (crops.js)                 lamps:
//     colours to pick from
import { VARIANTS } from '../rooms/index.js'
import { cropWall, CROPS } from './crops.js'
import { shopWindow } from './shops.js'
import { MATERIAL } from './geo.js'

export { VARIANTS } from '../rooms/index.js'

// A shop's own display, .5 high and .6 deep: the windows of the arcade (shops.js) on a chest against the wall
export function wares(site) {
  const { geo, dice } = site
  const variant = site.lampState(.8)
  geo.set(MATERIAL.TIMBER, [.9, .6, .38], { rust: .1, grow: .25 }).slab(-1.25, 0, .02, 1.25, .5, .68, .012)
  geo.hit(0, .6, .35, 2.5, 1.2, .68)
  geo.set(MATERIAL.TIMBER, [1.1, .75, .48], { rust: .1, grow: .2 }).slab(-1.25, 1.98, .02, 1.25, 2.02, .4, .008)
  const wares = site.wares
  shopWindow(site, dice, wares[dice.whole(0, wares.length - 1)])
  geo.solid = false
  geo.set(MATERIAL.LAMP, variant ? [1, .8, .55] : [.09, .08, .07], { rust: 0, grow: 0, variant }).slab(-1.1, 1.965, .3,
    1.1, 1.98, .34, 0)
  geo.solid = true
  if (variant) site.lamp([0, 1.85, .5], [1, .78, .5], variant, 4.5)
  site.surf([dice.between(-.8, .8), .52, .62])
}

export const variantOf = room => VARIANTS[room.sort]
export { cropWall, CROPS }
