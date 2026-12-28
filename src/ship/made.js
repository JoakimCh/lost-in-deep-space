// What a thing is really made of, where the material it is drawn in does not say. CERAMIC is the look of anything smooth: moulded plastic (the usual case, so that needs no word here), painted
// iron, laminate over board, cardboard, china, vinyl. A blow and a bullet ask (Impacts.find); the picture never does.
// Kinds: card, china, iron, wood (laminate), soft (stuffed). The innermost one counts.
export function made(kind, f, args) { const a = args[0], g = a?.g || a; return kind && g?.as ? g.as(kind, () => f(...args)) : f(...args) }
const OF = {} // wall pieces, by their name in PROPS
for (const [k, L] of Object.entries({
  iron: 'rack fridge washers lockers filing warden breaker drawers handler airbox tank machine engine reactor cooler gunrack ammoshelf treadmill weights labbench fumehood incubator toolchest workbench containers winder cell drums tins bottles suits ironing bunk',
  wood: 'cabinet galley toilet schooldesk table longtable counter vanity sink typist writing dresser wardrobe cubbies linen loo bar bookshelf',
  china: 'tub', card: 'tubes' })) for (const n of L.split(' ')) OF[n] = k
export const fit = (P, name) => (...a) => made(OF[name], P[name], a)
