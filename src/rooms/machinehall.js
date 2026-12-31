export default {
  sign: 'MACHINE HALL',
  group: 'tech',
  letter: 'E',
  notes: 'work',
  ring: 1,
  rank: 17,
  plan: { name: 'machine hall', zone: 'engineering', size: [5, 4], tall: 2, per: 1200, optional: 6000, fire: 1,
    loud: 1 },
  hurts: 1,
  burns: 1,
  floor: 'GRATE',
  walls: 'STEEL',
  lamps: ['sodium', 'warm'],
  wall: { machine: 4, pipes: 3, tank: 3, breaker: 1 },
  centre: { engine: 1 },
  behind: 'plant',
  moss: 'hall',
  sight: 6,
  camera: 1,
  sorts: {
    engines: {
      plan: { name: 'engine room', zone: 'engineering', vital: 1, size: [4, 3], tall: 2, likes: 'stern', with: ['fuel'],
        uses: ['coolant'], fire: 1, loud: 1 }
    }
  }
}
