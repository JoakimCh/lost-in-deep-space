export default {
  sign: 'LOCKER',
  group: 'store',
  letter: ',',
  notes: 'store',
  never: ['lent'],
  plan: { busy: .15, never: ['robots'], crew: 1, zone: 'engineering', size: [1, 1] },
  windows: 'none',
  drain: 1,
  floor: 'TREAD',
  walls: 'STEEL',
  lamps: ['sodium', 'red'],
  wall: { shelf: 3, breaker: 2, lockers: 1, pipes: 1 },
  behind: 'store',
  moss: 'store',
  steam: .7,
  crowbar: 1,
  pages: [4],
  kinds: {
    'broom cupboard': { wall: { shelf: 2, sink: 1, lockers: 1.4, tins: 1 } },
    'linen cupboard': { wall: { linen: 2, shelf: 2, hamper: 1 } },
    'fuse cupboard': { wall: { breaker: 5, coils: 1.4 } },
    'tool cupboard': { wall: { toolchest: 2, pegs: 1, shelf: 2 } },
    'pipe cupboard': { wall: { pipes: 5, tank: 1 } },
    'gas cupboard': { wall: { bottles: 4, tank: 1.4 } },
    'junk cupboard': { wall: { tarp: 2, crates: 1.4, winder: .6, rolls: 1.4, eggs: .5 } },
    'filter cupboard': { wall: { airbox: 4, bottles: 1 } }
  },
  sorts: {
    janitor: {
      plan: { crew: 1, name: "janitor's closet", zone: 'engineering', size: [1, 1], every: 500, damp: .35,
        uses: ['water'] }
    }
  }
}
