// Every piece of furniture by its name. The files that build them add their own to it (Object.assign(PROPS, { ... })), and
// rooms ask for them here. It needs nothing of the ship, so everybody can import it.
import { diceFor } from '../lib/chance.js'

export const PROPS = {}

// For pieces with dice of their own: with the power on there is more to draw. alone({ name(site) {...} })
const own = draw => (site, ...corner) => {
  const solid = site.geo.solid
  site.geo.own(diceFor('modern piece', site.seed, site.nth = (site.nth || 0) + 1), site)
  site.geo.solid = solid
  draw(site, ...corner)
  site.geo.back()
}

export const alone = kinds => {
  for (const key in kinds) kinds[key] = own(kinds[key])
  return kinds
}
