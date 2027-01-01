export default {
  sign: 'PLANT ROOM',
  group: 'tech',
  notes: 'work',
  enter: 'No plan shows this many pipes. Behind them there is a draught.',
  windows: 'few',
  floor: 'GRATE',
  walls: 'STEEL',
  lamps: ['sodium'],
  light: 'rest',
  behind: [0, .1, .4, .4, 0, .1],
  moss: 'store',
  sorts: {
    plant: {
      plan: { crew: 1, name: 'plant room', zone: 'engineering', size: [2, 2], every: 260, uses: ['water'], loud: 1 },
      kinds: {
        'valve room': { as: 'valves' },
        'filter room': { wall: { airbox: 6, bottles: 1.4, pipes: 2 }, as: 'utility', centre: { handler: 1 } },
        'heating plant': { wall: { tank: 4, pipes: 5, machine: 2 }, as: 'utility', centre: { sump: 1 },
          lamps: ['sodium', 'warm'] },
        'power distribution': { wall: { breaker: 6, coils: 2, console: 1.4, rack: 1.4 }, as: 'utility',
          centre: { rack: 1 }, lamps: ['cold'] },
        'telephone room': { wall: { rack: 5, breaker: 2, coils: 2.4, terminal: 1 }, as: 'server' }
      }
    }
  }
}
