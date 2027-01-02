export default {
  sign: 'SHOWERS',
  group: 'live',
  letter: 'w',
  notes: 'home',
  crumbs: 1,
  plan: { busy: .85, never: ['robots'], name: 'showers', zone: 'living', size: [2, 2], damp: .5, uses: ['water'] },
  windows: 'none',
  drain: 1,
  floor: 'TILE',
  walls: 'TILE',
  lamps: ['cold', 'green'],
  light: 'work',
  door: 'shell',
  wall: { stall: 6, sink: 1, lockers: 1 },
  behind: 'wet',
  moss: 'wet',
  steam: 2,
  steamLeft: .5,
  posters: [.08, [14, 18]],
  loot: { clothes: 3, bottle: 1, gasket: 1 },
  sorts: {
    decon: { plan: { name: 'decontamination', zone: 'engineering', size: [2, 1], damp: .3, uses: ['water'] },
      wall: { stall: 4, suits: 3, hamper: 1.6, lockers: 1 } },
    changing: {
      plan: { name: 'changing room', zone: 'engineering', size: [3, 2], fill: 1, most: 350, damp: .3, uses: ['water'] },
      wall: { lockers: 4, stall: 3, pegs: 1.4, hamper: 1.4, suits: 1.4 }
    }
  }
}
