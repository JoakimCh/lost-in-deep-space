export default {
  sign: 'LAB',
  group: 'med',
  letter: 'b',
  notes: 'think',
  rank: 30,
  plan: { street: 'science', name: 'laboratory', zone: 'medical', size: [3, 2], per: 250, with: ['samples'],
    uses: ['water'], fire: 1, glass: .7, splash: 1, quiet: 1 },
  hurts: 1,
  floor: 'TILE',
  walls: 'PANEL',
  lamps: ['cold', 'green'],
  light: 'work',
  door: 'shell',
  lining: { moulded: 4, metal: 1 },
  wall: { labbench: 5, fumehood: 1.6, incubator: 1.6, terminal: 1.6, cabinet: .5, rack: .7, tank: .5, hydro: .6,
    scanner: .7 },
  centre: { table: 2 },
  behind: [.3, .25, .25, .2, 0, 0],
  posters: [.05, [21, 24, 25]],
  screens: { grow: 3, trend: 3, dump: 2, ship: 2 },
  seeds: 1,
  bobble: 1,
  rail: 1,
  sight: 3,
  common: 1,
  pages: [1],
  sorts: {
    study: {
      plan: { name: 'small laboratory', zone: 'medical', size: [2, 2], fill: 2, uses: ['water'], glass: .5, quiet: 1 },
      kinds: {
        'water laboratory': { wall: { labbench: 4, tank: 3, sink: 2, terminal: 1, pipes: 1 } },
        'soil laboratory': { wall: { labbench: 4, sacks: 2, crop: 2, incubator: 1.5, sink: 1 }, crop: 'seedlings' },
        'blood laboratory': { wall: { labbench: 5, cabinet: 2, fridge: 1.6, scanner: 1, terminal: 1 } },
        'food laboratory': { wall: { labbench: 4, fridge: 2, incubator: 1.6, cooler: 1, cabinet: 1 } },
        'air laboratory': { wall: { airbox: 3, labbench: 3, bottles: 2, terminal: 1.4, fumehood: 1.5 } },
        'plant laboratory': { wall: { crop: 4, labbench: 3, incubator: 1, terminal: 1 }, crop: 'flowers' },
        'metal laboratory': { wall: { workbench: 3, labbench: 3, tubes: 1.5, machine: 1, fumehood: 1.4 } },
        'optics laboratory': { wall: { scanner: 3, labbench: 4, rack: 1.5, panes: 1.5, terminal: 1 } },
        'insect laboratory': { wall: { fishbowl: 1.5, incubator: 2.4, labbench: 4, shelf: 1.4, nature: 1.2 } }
      }
    }
  }
}
