export default {
  sign: 'BRIG',
  group: 'guard',
  letter: 'j',
  never: ['lent'],
  plan: { never: ['robots'], zone: 'command', size: [3, 2], inside: 1 },
  windows: 'none',
  floor: 'TREAD',
  walls: 'STEEL',
  lamps: ['cold', 'red'],
  light: 'rest',
  wall: { cell: 5, warden: 3, terminal: .7 },
  behind: 'store',
  loot: { rounds: 2, note: 2, can: 1 },
  sorts: {
    bonded: { plan: { name: 'bonded store', zone: 'cargo', size: [3, 2], fill: 1, most: 500 } }
  }
}
