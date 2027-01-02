export default {
  sign: 'SERVERS',
  group: 'tech',
  letter: 'v',
  notes: 'think',
  rattles: 1,
  rank: 32,
  plan: { busy: .25, never: ['robots'], name: 'server room', zone: 'command', size: [3, 3], per: 700, likes: 'inner',
    uses: ['coolant'], feeds: 'network', glass: .6, dry: 1 },
  windows: 'none',
  burns: 1,
  floor: 'GRATE',
  walls: 'STEEL',
  lamps: ['cold', 'green', 'red'],
  light: 'rest',
  wall: { airbox: 1.2, rack: 7, console: 1, breaker: 1 },
  centre: { rack: 3 },
  behind: [.7, .2, .1, 0, 0, 0],
  steam: .6,
  lush: .85,
  screens: { dump: 8, ship: 2 },
  bobble: 1,
  tracker: 1,
  rail: 1,
  robots: .4,
  worth: 1,
  common: 1,
  pages: [1],
  sorts: {
    batteries: {
      plan: { name: 'battery room', zone: 'engineering', size: [3, 2], fill: 1, most: 180, dry: 1, splash: 1 },
      wall: { breaker: 4, rack: 5, bottles: 1 },
      centre: { rack: 1 },
      lamps: ['green', 'cold']
    }
  }
}
