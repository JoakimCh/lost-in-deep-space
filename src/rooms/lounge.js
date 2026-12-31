export default {
  sign: 'LOUNGE', group: 'live', letter: 'l', notes: 'home',
  plan: { zone: 'living', size: [3, 3], per: 220, likes: 'window', wood: 1, glass: .3 },
  bays: 1,
  floor: 'PANEL', walls: 'PANEL', lamps: ['warm', 'sodium'], light: 'rest', door: 'wood',
  lining: { papered: 4, slats: 2, panelled: 1, moulded: 1, metal: 1 },
  wall: { sofa: 2.2, eggs: 1.8, piano: .8, bar: 1, telly: .9, fishbowl: .9, aquawall: .7, bookshelf: .8, terminal: .4, shelf: .5 },
  centre: { table: 2 },
  moss: 'hall',
  posters: [.1, [8, 9, 10, 11, 13, 16, 19, 23, 25]],
  screens: { own: 1 },
  loot: { booze: 2.5, note: 2, choc: 1, crisp: 1, battery: 1 },
  toy: .06, tapes: 1, seeds: 1, bobble: 1,
  robots: .6,
  sight: 4, camera: 1, cosy: 1, pages: [3],
  sorts: {
    watch: { plan: { name: 'watch room', zone: 'command', size: [2, 2], fill: 1, most: 350, wood: 1, glass: .6 }, wall: { terminal: 2, sofa: 2, mugs: 1.4, pegs: 1.4, board: 1 } },
    playroom: { plan: { zone: 'living', size: [2, 2], wood: 1, glass: .7, hurts: 1, loud: 1 }, wall: { cubbies: 2, nature: 1.4, gallery: 2, nookbooks: 1.6, hobby: 1.4, shelf: 1 }, mid: null, centre: { table: 1 } },
    music: { plan: { name: 'music room', zone: 'living', size: [2, 2], fill: 1, most: 700, wood: 1, glass: .4, loud: 1 }, wall: { piano: 3, organ: 1, sofa: 2, eggs: 1.4, bookshelf: 1 }, mid: null, centre: { table: 1 } },
    games: { plan: { name: 'games room', zone: 'living', size: [3, 2], fill: 1, most: 500, wood: 1, glass: .5, loud: 1 }, wall: { telly: 1.4, eggs: 2, bar: 1.4, sofa: 1, kit: 1 } },
    waiting: { plan: { name: 'waiting room', zone: 'medical', size: [2, 2], fill: 1, most: 250, wood: 1, glass: .6 }, wall: { sofa: 3, eggs: 3, bookshelf: 1, water: 1, letters: 1, fishbowl: .6 }, mid: null, centre: { table: 1 } },
    hands: { plan: { name: "gardeners' room", zone: 'life', size: [2, 2], fill: 1, most: 350, wood: 1 }, wall: { pegs: 2.4, lockers: 2, mugs: 1.6, sofa: 1.4, crop: 1, eggs: .5 }, crop: 'herbs' },
    crewroom: { plan: { name: 'crew room', zone: 'engineering', size: [2, 2], fill: 1, most: 250, wood: 1 }, wall: { pegs: 2, lockers: 2.4, mugs: 1.6, sofa: 2, telly: 1, cooler: 1 } },
    loaders: { plan: { name: "loaders' room", zone: 'cargo', size: [2, 2], fill: 1, most: 400, wood: 1 }, wall: { sofa: 2, lockers: 2, mugs: 1.4, crates: 1, telly: 1.4, kit: 1 } }
  }
}
