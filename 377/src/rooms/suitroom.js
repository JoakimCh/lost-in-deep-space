export default {
  sign: 'AIRLOCK',
  group: 'guard',
  letter: 'A',
  never: ['tour'],
  floor: 'TREAD',
  walls: 'PANEL',
  lamps: ['cold', 'red'],
  wall: { suits: 5, bottles: 2.4, lockers: 1, breaker: .5, crates: .5 },
  behind: 'plant',
  loot: { clothes: 1, battery: 3, filter: 2, gasket: 1, rounds: 1 },
  rail: 1,
  sorts: {
    pods: { plan: { never: ['hatches'], name: 'escape pods', zone: 'transit', size: [3, 2] } },
    airlock: { plan: { never: ['panes', 'hatches'], zone: 'transit', size: [2, 2] } }
  }
}
