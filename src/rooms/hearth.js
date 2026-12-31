export default {
  sign: 'LIVING ROOM',
  group: 'odd',
  notes: 'home',
  enter: 'Somebody has lived well in here. The lamp is on.',
  never: ['two colours'],
  plan: { never: ['robots'], name: 'living room', zone: 'living', size: [3, 3], per: 900, optional: 6000, wood: 1 },
  bays: 1,
  floor: 'PANEL',
  walls: 'PANEL',
  lamps: ['warm'],
  light: 'rest',
  door: 'wood',
  lining: { papered: 1 },
  tapes: 1,
  sight: 5,
  camera: 1,
  cosy: 1,
  sorts: {
    captain: {
      plan: { name: "captain's suite", zone: 'command', size: [3, 3], once: 1, likes: 'window', with: ['bath'], wood: 1,
        beds: 1, comfort: 4, quiet: 1 }
    }
  }
}
