// What a thing is really made of, where the material it is drawn in does not say. CERAMIC is the look of anything
// smooth: moulded plastic (the usual case, so that needs no word here), painted
// iron, laminate over board, cardboard, china, vinyl. A blow and a bullet ask (Impacts.find); the picture never does.
// Kinds: card, china, iron, wood (laminate), soft (stuffed). The innermost one counts.
import { KINDS } from '../rooms/index.js'

export function made(kind, draw, args) {
  const arg = args[0]
  const geo = arg?.geo || arg
  return kind && geo?.as ? geo.as(kind, () => draw(...args)) : draw(...args)
}

const WALL_PIECES = {} // wall pieces, by their name in PROPS

for (const [key, names] of Object.entries({
  iron:
    'rack fridge washers lockers filing warden breaker drawers handler airbox tank machine engine reactor cooler gunrack ammoshelf treadmill weights labbench fumehood incubator toolchest workbench containers winder cell drums tins bottles suits ironing bunk',
  wood:
    'cabinet galley toilet schooldesk table longtable counter vanity sink typist writing dresser wardrobe cubbies linen loo bar bookshelf',
  china: 'tub',
  card: 'tubes'
})) {
  for (const name of names.split(' ')) WALL_PIECES[name] = key
}

for (const kind of Object.values(KINDS)) {
  for (const name in kind.pieces) {
    if (kind.pieces[name].made) WALL_PIECES[name] = kind.pieces[name].made
  }
}

export const fit = (props, name) => (...args) => made(WALL_PIECES[name], props[name], args)
