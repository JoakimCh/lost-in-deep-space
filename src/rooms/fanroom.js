export default {
  sign: 'FAN ROOM',
  group: 'tech',
  enter: 'The big fan, and behind it a dark round tunnel that goes on. The blades turn slowly enough to count.',
  never: ['nest', 'walkers', 'tour'],
  rattles: 1,
  plan: { busy: .15, never: ['hatches'], name: 'fan room', zone: 'transit', size: [3, 2], loud: 1 },
  floor: 'GRATE',
  walls: 'PANEL',
  lamps: ['cold', 'sodium'],
  wall: { airbox: 3, breaker: 2, pipes: 2, terminal: 1.2, shelf: 1, lockers: .6 },
  behind: 'plant',
  sorts: {
    airplant: { plan: { name: 'air plant', zone: 'life', vital: 1, size: [3, 3], per: 500, feeds: 'air', loud: 1 } }
  }
}
