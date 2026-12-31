export default {
  sign: 'WORKSHOP', group: 'tech', letter: 'W', notes: 'work',
  plan: { zone: 'engineering', vital: 1, size: [3, 2], per: 250, with: ['tools'], fire: 1, glass: .5, loud: 1 },
  hurts: 1, burns: 1,
  floor: 'TREAD', walls: 'PANEL', lamps: ['warm', 'cold'], light: 'work',
  lining: { boards: 1, metal: 4 },
  wall: { workbench: 5, shelf: 2, lockers: 1, crates: 2, breaker: 1 },
  centre: { table: 1, crates: 1 },
  behind: 'plant', steam: 1, steamLeft: .3,
  posters: [.1, [10, 24, 24, 15]],
  tapes: 1, crowbar: 1, tracker: 1,
  rail: 1, robots: .4,
  common: 1, pages: [1],
  sorts: {
    hobby: { plan: { name: 'hobby room', zone: 'living', size: [2, 2], fill: 1, most: 450, wood: 1, loud: 1 }, wall: { hobby: 5, workbench: 1.4, shelf: 1, gallery: 1 } },
    potting: { plan: { name: 'potting shed', zone: 'life', size: [2, 2], fill: 1, most: 300, wood: 1, damp: .4, uses: ['water'] }, wall: { workbench: 3, crop: 3, sacks: 2, shelf: 1.5, water: .8, toolchest: .8 }, crop: 'herbs', mid: 'hydro', farm: 1 },
    bots: { plan: { name: 'robot bay', zone: 'engineering', vital: 1, size: [3, 2], per: 400, level: 1, front: 3, glass: .6 }, wall: { dock: 5, botparts: 4, breaker: .8, workbench: .8 }, mid: 'bots', lamps: ['cold'] },
    smithy: { plan: { name: 'metal shop', zone: 'engineering', size: [3, 2], fill: 1, most: 300, fire: 1, loud: 1 }, wall: { workbench: 4, machine: 2.4, tubes: 3, drums: 1.4, toolchest: 1.6 } },
    joinery: { plan: { zone: 'engineering', size: [3, 2], fill: 1, most: 500, wood: 1, fire: 1, loud: 1 }, wall: { workbench: 5, crates: 1.4, rolls: 1, shelf: 2, toolchest: 1.4 } },
    electrics: { plan: { name: 'electrical shop', zone: 'engineering', size: [2, 2], fill: 1, most: 300 }, wall: { workbench: 4, coils: 3, rack: 1.4, breaker: 1.4, scanner: .8 } },
    vehicles: { plan: { name: 'vehicle bay', zone: 'cargo', size: [4, 3], per: 900, fire: 1, loud: 1 }, wall: { toolchest: 3, drums: 3, workbench: 2, tubes: 1, bottles: 1 } },
    repairs: { plan: { name: 'repair shop', zone: 'cargo', size: [3, 2], fill: 1, most: 400, fire: 1, loud: 1 }, wall: { workbench: 3, toolchest: 3, crates: 2, machine: 1.4, tubes: 1 } }
  }
}
