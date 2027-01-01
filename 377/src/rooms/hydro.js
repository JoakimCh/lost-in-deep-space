const GROWING = { crop: 6, tank: .6, water: .8, pipes: .8 }

export default {
  sign: 'GROW BAY',
  group: 'food',
  letter: 'h',
  notes: 'grow',
  rattles: 1,
  rank: 26,
  plan: { food: 1, street: 'grow', name: 'grow bay', zone: 'life', size: [3, 2], fill: 3, damp: .55, light: .8,
    uses: ['water'], glass: .6 },
  drain: 1,
  floor: 'TILE',
  walls: 'PANEL',
  lamps: ['cold', 'green', 'warm'],
  light: 'work',
  wall: { hydro: 7, tank: 1, water: 1, pipes: 1 },
  centre: { hydro2: 3 },
  behind: 'wet',
  moss: 'wet',
  steam: 1.6,
  steamLeft: .4,
  lush: 1.5,
  posters: [.08, [20, 21]],
  screens: { grow: 8, ship: 2 },
  loot: { filter: 1, bottle: 1, gasket: 1 },
  robots: .8,
  sight: 5,
  camera: 1,
  pages: [1],
  kinds: {
    'lettuce bay': { farm: 2 },
    'growing drums': { farm: 0 },
    'bean bay': { farm: 1 },
    'tomato house': { crop: 'tomato', wall: GROWING, lamps: ['warm'] },
    'wheat bay': { crop: 'wheat', wall: { crop: 2, sacks: 2, pipes: 1, tank: 1, shelf: 1 }, lamps: ['warm'] },
    'citrus house': { crop: 'citrus', wall: GROWING, lamps: ['warm'] },
    'herb bay': { crop: 'herbs', wall: GROWING, lamps: ['warm', 'cold'] },
    'flower house': { crop: 'flowers', wall: GROWING, lamps: ['warm'] },
    'seedling bay': { crop: 'seedlings', wall: GROWING, lamps: ['cold'] },
    'berry bay': { crop: 'berries', wall: GROWING, lamps: ['cold', 'warm'] }
  },
  sorts: {
    algae: { plan: { food: 1, name: 'algae tanks', zone: 'life', size: [3, 2], damp: .62, light: 1, uses: ['water'] },
      wall: { tank: 6, pipes: 3, labbench: 1, terminal: .8 }, middle: null, lamps: ['green', 'cold'], crop: 'fish' },
    mushrooms: {
      plan: { food: 1, name: 'mushroom house', zone: 'life', size: [3, 2], fill: 1, most: 180, damp: .62, light: .1,
        wood: 1, uses: ['water'] },
      crop: 'mushrooms',
      wall: { crop: 5, sacks: 1.4, water: .6 },
      lamps: ['red', 'sodium']
    },
    fish: {
      plan: { food: 1, name: 'fish farm', zone: 'life', size: [4, 3], fill: 1, most: 300, damp: .6, light: .3,
        uses: ['water'], glass: .6 },
      crop: 'fish',
      wall: { crop: 2.4, tank: 2, pipes: 2, airbox: 1, sink: .6 },
      lamps: ['cold']
    }
  }
}
