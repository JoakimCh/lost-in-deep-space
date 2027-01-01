export default {
  sign: 'ENGINES',
  group: 'tech',
  letter: 'E',
  notes: 'work',
  rattles: 1,
  rank: 25,
  plan: { crew: 1, name: 'machinery', zone: 'engineering', size: [3, 2], fill: 3, loud: 1 },
  windows: 'few',
  hurts: 1,
  burns: 1,
  floor: 'GRATE',
  walls: 'STEEL',
  lamps: ['sodium', 'red', 'warm'],
  wall: { airbox: 1, machine: 4, pipes: 4, tank: 3, console: 1, breaker: 1 },
  centre: { engine: 5 },
  behind: [.2, .35, .35, 0, 0, .1],
  steam: 2,
  steamLeft: .6,
  screens: { ring: 4, trend: 5, ship: 2 },
  loot: { fuse: 2, coil: 2, gasket: 2 },
  robots: .3,
  camera: 1,
  kinds: {
    'generator room': { wall: { breaker: 3, console: 2, airbox: 2, pipes: 1 }, centre: { engine: 1 } },
    'compressor room': { wall: { tank: 5, machine: 3, pipes: 3 }, centre: { handler: 1 } },
    'heat exchangers': { wall: { pipes: 6, tank: 2, airbox: 2 }, centre: { sump: 1, handler: 1 } },
    'gear room': { wall: { machine: 5, winder: 1.4, toolchest: 1.4, drums: 2 }, centre: { engine: 1 } },
    'flywheel room': { wall: { winder: 3, breaker: 3, coils: 2, console: 1.4 }, centre: { engine: 1 } },
    'condenser room': { wall: { tank: 4, pipes: 4, sink: .6, machine: 1.4 }, centre: { sump: 1 } },
    'ballast pumps': { wall: { machine: 4, pipes: 4, console: 1.4, drums: 1 }, centre: { sump: 2, handler: 1 } },
    hydraulics: { wall: { tank: 3, drums: 3, machine: 3, tubes: 1.6, workbench: 1 }, centre: { handler: 1 } }
  },
  sorts: {
    coolant: {
      plan: { name: 'coolant plant', zone: 'engineering', vital: 1, size: [3, 3], per: 800, likes: 'reactor', damp: .3,
        feeds: 'coolant', splash: 1, loud: 1 },
      wall: { pipes: 5, tank: 5, console: 1.4 },
      centre: { sump: 1 },
      lamps: ['cold']
    }
  }
}
