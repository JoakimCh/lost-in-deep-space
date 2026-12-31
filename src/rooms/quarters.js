export default {
  sign: 'BUNKS', group: 'live', letter: 'q', notes: 'home',
  floor: 'PANEL', walls: 'PANEL', lamps: ['warm', 'warm', 'sodium'], door: 'wood',
  lining: { papered: 3, boards: 3, moulded: 1.4, metal: 2 },
  wall: { bunk: 4, lockers: 2.4, pegs: 2.4, terminal: 2, shelf: 1, sofa: 1 },
  centre: { table: 1 },
  posters: [.12, [10, 11, 13, 15, 15, 17, 20, 23]],
  screens: { own: 8, ship: 2 },
  loot: { can: 2, battery: 1, note: 2, bottle: 1, choc: 1, crisp: 1, clothes: 1.2, booze: .7, pills: .4, seds: .2 },
  toy: .07, tapes: 1, seeds: 1, bobble: 1,
  robots: .32,
  sight: 2, camera: 1, cosy: 1, common: 1, pages: [0],
  sorts: {
    cabins: { plan: { name: 'family cabin', zone: 'living', size: [2, 2], fill: 4, wood: 1, beds: 4, comfort: 2 } },
    cabin: { plan: { name: 'crew cabin', zone: 'living', size: [2, 1], fill: 2, beds: 2, comfort: 1 } },
    bunks: { plan: { name: 'bunkroom', zone: 'living', size: [2, 2], beds: 8, comfort: 0 }, wall: { bunk: 6, lockers: 2.4, pegs: 1 } },
    officer: { plan: { name: "officer's cabin", zone: 'living', size: [2, 1], wood: 1, beds: 1, comfort: 3 }, wall: { single: 1.4, writing: 2, wardrobe: 2, dresser: 1 } },
    senior: { plan: { name: "senior officer's cabin", zone: 'living', size: [2, 2], wood: 1, beds: 1, comfort: 3 }, wall: { single: 1.4, writing: 2, wardrobe: 2, bookshelf: 1.4, dresser: 1.4, sofa: 1 } }
  }
}
