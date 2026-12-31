export default {
  sign: 'OFFICE', group: 'store', letter: 'o', notes: 'think',
  plan: { zone: 'command', size: [2, 2], fill: 2, wood: 1 },
  floor: 'PANEL', walls: 'PANEL', lamps: ['warm', 'cold'], door: 'wood',
  lining: { papered: 2, slats: 2, moulded: 2.5, metal: 1.5 },
  wall: { cooler: 1.8, filing: 4, typist: 3.4, terminal: 2.6, planner: 2.6, shelf: .5, bookshelf: .8, pegs: .8, sofa: .6, eggs: .8 },
  centre: { table: 1, holo: 1 },
  posters: [.1, [8, 12, 13, 15, 23, 25]],
  screens: { own: 3, ship: 3, dump: 2, trend: 2 },
  loot: { note: 3, battery: 1, choc: 1.4, crisp: 1, booze: .8 },
  tapes: 1, seeds: 1, bobble: 1,
  common: 1, pages: [1, 4],
  kinds: {
    purser: { wall: { filing: 5, typist: 3, planner: 1, cabinet: 1 } },
    'navigation office': { wall: { drawings: 4, terminal: 3, planner: 1.4, console: 1.4 }, centre: { holo: 1 } },
    'crew office': { wall: { typist: 3, pegs: 1.6, lockers: 1.6, letters: 1.4, filing: 2 } },
    'supply office': { wall: { filing: 3, shelf: 2.4, crates: 1.4, terminal: 2 } },
    'council office': { wall: { bookshelf: 3, sofa: 2, eggs: 2, typist: 1, frames: 1.4 } },
    'duty office': { wall: { console: 2, terminal: 3, cooler: 1.4, board: 1 } },
    'survey office': { wall: { drawings: 4, rack: 1.4, terminal: 2, shelf: 1 }, centre: { holo: 1 } },
    'school office': { wall: { cubbies: 1.4, bookshelf: 2.4, letters: 1.4, typist: 1.6, gallery: 1 } },
    'works office': { wall: { drawings: 4, workbench: 1.4, toolchest: 1, filing: 2, planner: 1.4 } }
  },
  sorts: {
    security: { plan: { zone: 'command', size: [3, 2], per: 700, with: ['brig', 'armory'], glass: .8 }, wall: { warden: 1.4, terminal: 4, lockers: 1.4, filing: 1.4, vests: 1 } },
    briefing: { plan: { name: 'briefing room', zone: 'command', size: [3, 2], fill: 1, most: 300, wood: 1, glass: .5 }, wall: { board: 1.6, planner: 2, terminal: 2, eggs: 1.4, cooler: 1 }, centre: { holo: 1 } },
    doctor: { plan: { name: "doctor's office", zone: 'medical', size: [2, 1], fill: 1, most: 150, quiet: 1 }, wall: { filing: 2, bones: 2, bookshelf: 1.6, typist: 1.6, medbed: 1, sink: .8 } },
    bayoffice: { plan: { name: 'cargo office', zone: 'cargo', size: [2, 1], inside: 1, wood: 1, glass: .7 }, wall: { filing: 2.4, typist: 2.4, pegs: 1, crates: 1 } },
    tally: { plan: { name: 'tally office', zone: 'cargo', size: [2, 2], fill: 1, most: 300, wood: 1, glass: .5 }, wall: { filing: 3, typist: 2.4, crates: 1.4, planner: 1.4, scanner: .8 } }
  }
}
