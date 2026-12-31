export default {
  sign: 'MEDBAY', group: 'med', letter: 'M', notes: 'care',
  drain: 1,
  floor: 'TILE', walls: 'TILE', lamps: ['cold', 'cold', 'green'], light: 'work', door: 'shell',
  wall: { medbed: 3, scanner: 2, cabinet: 2.4, sink: 1, terminal: .8, xray: 1.1, bones: 1, dressings: 1.6 },
  behind: [.05, .2, .2, .3, .25, 0], lush: .8,
  posters: [.08, [14, 15, 25]],
  screens: { med: 7, ship: 3 },
  loot: { meds: 5, pills: 4, bottle: 1, seds: 2.5, vits: 1.5 },
  tracker: 1,
  rail: 1, robots: .6,
  sight: 3, camera: 1, worth: 1, common: 1, pages: [1],
  sorts: {
    sickbay: { plan: { zone: 'medical', vital: 1, size: [3, 3], per: 600, with: ['surgery', 'pharmacy', 'quarantine'], uses: ['water'], glass: .7, quiet: 1 } },
    surgery: { plan: { zone: 'medical', size: [2, 2], uses: ['water'], quiet: 1 }, wall: { cabinet: 4, sink: 2.4, scanner: 2, bottles: 2, xray: 1 } },
    quarantine: { plan: { zone: 'medical', size: [2, 1], inside: 1, quiet: 1 }, wall: { medbed: 4, airbox: 1.4, cabinet: 1.4, sink: 1 } },
    ward: { plan: { zone: 'medical', size: [3, 2], fill: 2, most: 150, glass: .5, quiet: 1 } },
    dentist: { plan: { zone: 'medical', size: [2, 2], fill: 1, most: 500, uses: ['water'] }, wall: { medbed: 1.2, cabinet: 3, sink: 2, xray: 1.4 }, mid: null },
    exam: { plan: { name: 'examination room', zone: 'medical', size: [2, 2], fill: 1, most: 120, quiet: 1 }, wall: { medbed: 2, scanner: 2, cabinet: 2, xray: 2, bones: 1.4, sink: 1.4 }, mid: null },
    revival: { plan: { name: 'revival room', zone: 'cargo', size: [3, 2], damp: .3, uses: ['water'] }, wall: { medbed: 4, stall: 1.4, lockers: 2, hamper: 1.4, linen: 1.4 } }
  }
}
