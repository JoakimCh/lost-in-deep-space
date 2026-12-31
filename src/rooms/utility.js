export default {
  sign: 'UTILITY',
  group: 'tech',
  letter: 'U',
  notes: 'work',
  windows: 'few',
  drain: 1,
  rattles: 1,
  rank: 24,
  floor: 'GRATE',
  walls: 'STEEL',
  lamps: ['sodium', 'warm', 'green'],
  light: 'rest',
  wall: { machine: 5, pipes: 4, tank: 3, breaker: 2, water: 1, airbox: 3 },
  centre: { engine: 1, handler: 1.6 },
  behind: 'plant',
  moss: 'store',
  steam: 2,
  steamLeft: .6,
  screens: { trend: 5, ship: 3, ring: 2 },
  loot: { fuse: 2, filter: 2, coil: 2, gasket: 2 },
  crowbar: 1,
  robots: .4,
  common: 1,
  pages: [1],
  sorts: {
    replicator: {
      plan: { name: 'replicator room', zone: 'living', size: [2, 2], per: 250, likes: 'inner',
        uses: ['water', 'coolant'] },
      wall: { recycler: 1.4, machine: 2, printer: 2, console: 1.6, tank: 1, crates: 1 },
      centre: { replicator: 1 },
      lamps: ['cold']
    },
    treatment: {
      plan: { name: 'water treatment', zone: 'life', vital: 1, size: [3, 3], per: 600, damp: .7, feeds: 'water',
        splash: 1, loud: 1 },
      wall: { tank: 6, pipes: 4, labbench: 1, console: 1.4 },
      centre: { sump: 1 },
      lamps: ['cold', 'green']
    },
    recycling: { plan: { zone: 'life', size: [3, 2], per: 600, damp: .35, uses: ['water'], loud: 1 },
      wall: { recycler: 3, drums: 3, machine: 2, crates: 1.4, tins: 1.4 } },
    pumps: {
      plan: { name: 'pump room', zone: 'engineering', size: [3, 2], per: 400, damp: .5, uses: ['water'], loud: 1 },
      wall: { machine: 5, pipes: 5, breaker: 1 },
      centre: { sump: 1, handler: 1 }
    },
    switchgear: {
      plan: { never: ['water'], zone: 'engineering', vital: 1, size: [3, 2], per: 400, likes: 'inner', fire: 1,
        uses: ['coolant'], dry: 1 },
      wall: { breaker: 6, rack: 2, console: 1.4, coils: 1.4 },
      centre: { rack: 1 },
      lamps: ['cold', 'sodium']
    },
    bilge: { plan: { name: 'bilge pumps', zone: 'cargo', size: [2, 2], damp: .3, uses: ['drain'] },
      wall: { pipes: 4, tank: 2, breaker: 1.4, console: .5, toolchest: 1 }, centre: { sump: 1 },
      lamps: ['cold', 'green'] },
    waste: { plan: { name: 'waste room', zone: 'engineering', size: [2, 1], every: 900, likes: 'stack', damp: .25 },
      wall: { recycler: 2.4, drums: 3, sacks: 3, hamper: 1 } }
  }
}
