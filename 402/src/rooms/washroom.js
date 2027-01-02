export default {
  sign: 'WASHROOM',
  group: 'live',
  letter: 'w',
  notes: 'home',
  never: ['lent'],
  crumbs: 1,
  rank: 27,
  plan: { busy: .85, never: ['robots'], zone: 'living', size: [2, 1], per: 60, damp: .5, uses: ['water'] },
  windows: 'none',
  drain: 1,
  floor: 'TILE',
  walls: 'TILE',
  lamps: ['cold', 'green'],
  light: 'work',
  door: 'shell',
  wall: { sink: 1.2, vanity: 1.4, toilet: 1.6, tub: 1.8, hamper: 2.4, water: .3, pipes: .4 },
  behind: 'wet',
  moss: 'wet',
  steam: 1.6,
  steamLeft: .4,
  lush: 1.25,
  posters: [.08, [14, 14, 18]],
  loot: { pills: 2, vits: 1, seds: .6, clothes: 1.5, bottle: 1 },
  toy: .02,
  pages: [2],
  sorts: {
    bath: {
      plan: { never: ['robots'], name: 'private bathroom', zone: 'command', size: [2, 1], inside: 1, damp: .35,
        uses: ['water'], comfort: 4 }
    },
    wc: {
      plan: { never: ['robots'], name: 'toilets', zone: 'living', size: [2, 1], every: 230, but: 'living', damp: .35,
        uses: ['water'] }
    }
  }
}
