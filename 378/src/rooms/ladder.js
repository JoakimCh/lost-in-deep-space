export default {
  sign: 'LADDER',
  group: 'way',
  letter: '#',
  never: ['nest', 'walkers', 'cats', 'rats up', 'pipes', 'outlets', 'leaks', 'tour', 'spills', 'checked'],
  rank: 11,
  plan: { never: ['panes', 'hatches'], zone: 'transit', size: [1, 1] },
  floor: 'GRATE',
  walls: 'STEEL',
  lamps: ['red', 'sodium', 'green'],
  behind: 'plant',
  sorts: {
    airwell: {
      plan: { never: ['panes', 'hatches'], name: 'ladder in the air tunnel', zone: 'transit', size: [1, 1] }
    }
  }
}
