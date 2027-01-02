export default {
  sign: 'SUSPENSION',
  group: 'med',
  letter: 'z',
  notes: 'care',
  never: ['nest', 'two colours', 'rules'],
  ring: 1,
  rank: 22,
  plan: { busy: .15, name: 'cryo hall', zone: 'cargo', vital: 1, size: [5, 4], tall: 2, per: 1000, likes: 'inner',
    with: ['revival', 'cryocontrol'], uses: ['coolant'], sleepers: 9 },
  windows: 'none',
  floor: 'TILE',
  walls: 'PANEL',
  lamps: ['cold', 'cold'],
  light: 'rest',
  door: 'shell',
  wall: { pod: 8, console: 1, terminal: 1 },
  behind: [.15, .3, .5, .05, 0, 0],
  screens: { med: 6, ship: 4 },
  robots: .4,
  sight: 6,
  camera: 1,
  sorts: {
    suspension: {
      plan: { never: ['panes', 'robots', 'water'], name: 'suspension bay', zone: 'medical', vital: 1, size: [4, 2],
        per: 400, level: 1, uses: ['coolant'], sleepers: 1, quiet: 1 }
    }
  }
}
