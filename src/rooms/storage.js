export default {
  sign: 'STORES', group: 'store', letter: 's', notes: 'store',
  plan: { zone: 'cargo', size: [3, 3], fill: 3, wood: 1 },
  windows: 'few', burns: 1,
  floor: 'TREAD', walls: 'STEEL', lamps: ['sodium', 'cold'], light: 'rest',
  wall: { crates: 3, shelf: 3, lockers: 1, sacks: 2, rolls: 1.5, tins: 2, tarp: 1.6, drums: 1.7, panes: 1.4, tubes: 1.5, coils: 1.6 },
  centre: { crates: 3 },
  behind: 'store', moss: 'store', steam: .7,
  posters: [.03, [24, 17]],
  seeds: 1, crowbar: 1,
  rail: 1,
  common: 1, pages: [1, 4],
  kinds: {
    'dry goods': { wall: { sacks: 5, crates: 2, shelf: 2, tins: 1.4 } },
    'furniture store': { wall: { sofa: 2, dresser: 2, wardrobe: 2, eggs: 1.4, tarp: 3, crates: 1 }, centre: { table: 1 } },
    'crate store': {},
    'cloth store': { wall: { rolls: 5, linen: 2, shelf: 2, crates: 1 } },
    'timber store': { wall: { tubes: 1, crates: 3, panes: 1, tarp: 2, shelf: 1 } },
    'sheet store': { wall: { panes: 5, tubes: 2, crates: 1 } }
  },
  sorts: {
    mail: { plan: { name: 'mail room', zone: 'command', size: [2, 2], fill: 1, most: 900, wood: 1 }, wall: { cubbies: 3, sacks: 3, letters: 2.4, shelf: 2, crates: 1 } },
    archive: { plan: { zone: 'command', size: [2, 2], fill: 1, wood: 1, dry: 1, quiet: 1 }, wall: { filing: 6, bookshelf: 2, shelf: 1.4 } },
    pantry: { plan: { zone: 'living', size: [2, 1], inside: 1, wood: 1 }, wall: { tins: 4, sacks: 2.4, shelf: 2.4, fridge: 1 } },
    shop: { plan: { zone: 'living', size: [2, 2], per: 1, likes: 'atrium', wood: 1, glass: .9 }, kinds: {
      'general store': { wall: { wares: 3, tins: 2, shelf: 2, counter: 1 }, wares: ['SWEETS', 'RECORDS', 'REPAIRS', 'CLOCKS'] },
      'clothes shop': { wall: { wares: 4, wardrobe: 1.4, vanity: 1.4, linen: 1 }, wares: ['TAILOR', 'HATS', 'SHOES'] },
      bakery: { wall: { galley: 3, counter: 2, sacks: 2, mugs: 1 } },
      bar: { wall: { bar: 4, eggs: 2, mugs: 1.4, telly: 1 }, centre: { table: 1 } },
      barber: { wall: { wares: 1, vanity: 4, sink: 1.4, eggs: 1.4 }, wares: ['BARBER'] },
      tailor: { wall: { wares: 3, ironing: 1.4, rolls: 3, wardrobe: 1 }, wares: ['TAILOR', 'HATS'] },
      bookshop: { wall: { wares: 2, bookshelf: 5, letters: 1, eggs: 1 }, wares: ['BOOKS', 'RECORDS'] },
      'toy shop': { wall: { wares: 4, cubbies: 1.4, gallery: 1.4, hobby: 1 }, wares: ['TOYS'] },
      'tool hire': { wall: { toolchest: 3, workbench: 1.4, shelf: 2, coils: 1.4 } },
      'plant shop': { wall: { wares: 3, crop: 4, sacks: 1 }, crop: 'flowers', wares: ['FLOWERS', 'SEEDS'] }
    } },
    pharmacy: { plan: { zone: 'medical', size: [2, 1], inside: 1 }, wall: { cabinet: 6, shelf: 3, bottles: 1, fridge: 1 } },
    samples: { plan: { name: 'sample store', zone: 'medical', size: [2, 1], inside: 1, uses: ['coolant'] }, wall: { fridge: 2, cabinet: 4, shelf: 3, bottles: 1 } },
    supplies: { plan: { name: 'medical supplies', zone: 'medical', size: [2, 2], fill: 1, most: 120 }, kinds: {
      'medical supplies': { wall: { cabinet: 4, shelf: 4, crates: 1, dressings: 2 } },
      'linen store': { wall: { linen: 3, shelf: 2, rolls: 2.4, hamper: 1.6, cubbies: 1 } },
      'glassware store': { wall: { panes: 2, cabinet: 4, shelf: 3, tubes: 1.4 } },
      'equipment store': { wall: { medbed: 1.2, scanner: 1.6, crates: 2, trolley: 2, shelf: 2, xray: 1 } }
    } },
    compost: { plan: { name: 'compost room', zone: 'life', size: [2, 2], fill: 1, most: 350, damp: .55, wood: 1 }, wall: { drums: 4, sacks: 3, tank: 1, tarp: 1, crates: .6 } },
    packing: { plan: { name: 'packing room', zone: 'life', size: [3, 2], fill: 1, most: 350, wood: 1 }, wall: { crates: 4, sacks: 3, rolls: 1, tins: 1, scanner: .5 } },
    drying: { plan: { name: 'drying room', zone: 'life', size: [2, 2], fill: 1, most: 300, wood: 1 }, wall: { rolls: 1, sacks: 3, shelf: 1.5, crop: 1.4, linen: 1 }, crop: 'herbs' },
    seeds: { plan: { name: 'seed store', zone: 'life', size: [2, 1], fill: 1, most: 150, wood: 1 }, wall: { filing: 4, shelf: 2, sacks: 1.6, crop: 1.2 }, crop: 'seedlings' },
    tools: { plan: { name: 'tool store', zone: 'engineering', size: [2, 1], inside: 1 }, wall: { toolchest: 4, shelf: 2.4, tubes: 1.4, coils: 1 } },
    fire: { plan: { name: 'damage control', zone: 'engineering', size: [2, 2], per: 700 }, wall: { bottles: 3, suits: 2, coils: 2.4, lockers: 1.4, vests: 1 } },
    parts: { plan: { name: 'parts store', zone: 'engineering', size: [2, 2], fill: 1 }, kinds: {
      'parts store': { wall: { shelf: 5, crates: 1.4, cabinet: 1 } },
      'pipe store': { wall: { tubes: 6, pipes: 1, shelf: 1 } },
      'cable store': { wall: { coils: 6, shelf: 1.4, crates: 1 } },
      'paint store': { wall: { drums: 3, tins: 3, shelf: 2 } },
      'valve store': { wall: { shelf: 3, pipes: 2, crates: 2, toolchest: 1 } },
      'glass store': { wall: { panes: 4, crates: 2, tubes: 2, shelf: 1 } },
      'oil store': { wall: { drums: 6, pipes: 1, sacks: 1 } },
      'bearing store': { wall: { cabinet: 3, shelf: 3, crates: 2 } }
    } },
    shelter: { plan: { name: 'storm shelter', zone: 'cargo', size: [3, 3], per: 700, likes: 'inner' }, wall: { bedroll: 3, tins: 2, water: 1.4, bottles: 1.4, crates: 1, suits: 1 }, centre: { table: 1 } },
    cold: { plan: { name: 'cold store', zone: 'cargo', size: [3, 2], per: 400, likes: 'inner', damp: .35, uses: ['coolant'], dry: 1 }, wall: { fridge: 4, crates: 2, shelf: 2 }, lamps: ['cold'] },
    sorting: { plan: { name: 'sorting room', zone: 'cargo', size: [3, 2], fill: 1, most: 400 }, wall: { cubbies: 2.4, crates: 3, scanner: 2, sacks: 1.4, shelf: 1 } },
    crates: { plan: { name: 'crate store', zone: 'cargo', size: [3, 2], fill: 2, wood: 1 }, kinds: {
      'crate store': {},
      'tinned food': { wall: { tins: 6, shelf: 2, crates: 1 }, centre: { crates: 1 } },
      'grain store': { wall: { sacks: 6, drums: 2 } },
      'drum store': { wall: { drums: 6, tarp: 1 } },
      'rope store': { wall: { coils: 6, rolls: 1.4, shelf: 1 } },
      'spare parts': { wall: { shelf: 5, crates: 2, coils: 1.4, tubes: 1.4 } },
      'glass store': {},
      'household goods': { wall: { shelf: 2, winder: 1, sofa: 1, tarp: 2, dresser: 1, crates: 2 } }
    } },
    stores: { plan: { name: 'small store', zone: 'cargo', size: [2, 1], fill: 1 }, kinds: {
      'tool cage': { wall: { toolchest: 4, shelf: 2, pegs: 1.4, workbench: 1 } },
      'linen store': {},
      'paper store': { wall: { filing: 3, rolls: 3, shelf: 2, crates: 1 } },
      'lamp store': { wall: { tubes: 3, shelf: 3, coils: 1.4 } },
      'soap store': { wall: { drums: 2, sacks: 2, shelf: 2, tins: 1 } },
      'tinned food': {},
      'rope locker': { wall: { coils: 5, lockers: 2 } },
      'cable store': {}
    } }
  }
}
