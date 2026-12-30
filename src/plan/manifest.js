// The manifest of every kind of room: what stands in it, and what it therefore asks of the ship. The planner asks (manifest) and lays the lines, windows and sprinklers
// accordingly; the builder (src/ship/rooms.js) then only puts in what the plan supplies (supplied). So a thing in a room and the pipe that feeds it cannot disagree.
// Size, number and place of the rooms stand in aboard.js. Plain lists without any drawing: the planner runs in a worker of its own.
import { ROOMS } from './aboard.js'
// Along the walls and how often, then the same for the middle of the floor. Rooms with two empty lists have a builder of their own
export const FURNITURE = {
  atrium: [{}, {}],
  stairs: [{}, {}],
  corridor: [{}, {}],
  quarters: [{ bunk: 4, lockers: 2.4, pegs: 2.4, terminal: 2, shelf: 1, sofa: 1 }, { table: 1 }],
  washroom: [{ sink: 1.2, vanity: 1.4, toilet: 1.6, tub: 1.8, hamper: 2.4, water: .3, pipes: .4 }, {}],
  galley: [{ galley: 3, nook: 3.2, mugs: 3, cabinet: 1.6, fridge: 2.4, water: 1.6, shelf: .8, printer: 1.4 }, { table: 3 }],
  lounge: [{ sofa: 2.2, eggs: 1.8, piano: .8, bar: 1, telly: .9, fishbowl: .9, aquawall: .7, bookshelf: .8, terminal: .4, shelf: .5 }, { table: 2 }],
  closet: [{ shelf: 3, breaker: 2, lockers: 1, pipes: 1 }, {}],
  shaftroom: [{ pipes: 5, breaker: 2, tank: 1 }, {}],
  storage: [{ crates: 3, shelf: 3, lockers: 1, sacks: 2, rolls: 1.5, tins: 2, tarp: 1.6, drums: 1.7, panes: 1.4, tubes: 1.5, coils: 1.6 }, { crates: 3 }],
  duct: [{}, {}],
  fanroom: [{ airbox: 3, breaker: 2, pipes: 2, terminal: 1.2, shelf: 1, lockers: .6 }, {}],
  utility: [{ machine: 5, pipes: 4, tank: 3, breaker: 2, water: 1, airbox: 3 }, { engine: 1, handler: 1.6 }],
  medbay: [{ medbed: 3, scanner: 2, cabinet: 2.4, sink: 1, terminal: .8, xray: 1.1, bones: 1, dressings: 1.6 }, {}],
  lab: [{ labbench: 5, fumehood: 1.6, incubator: 1.6, terminal: 1.6, cabinet: .5, rack: .7, tank: .5, hydro: .6, scanner: .7 }, { table: 2 }],
  office: [{ cooler: 1.8, filing: 4, typist: 3.4, terminal: 2.6, planner: 2.6, shelf: .5, bookshelf: .8, pegs: .8, sofa: .6, eggs: .8 }, { table: 1, holo: 1 }],
  engine: [{ airbox: 1, machine: 4, pipes: 4, tank: 3, console: 1, breaker: 1 }, { engine: 5 }],
  workshop: [{ workbench: 5, shelf: 2, lockers: 1, crates: 2, breaker: 1 }, { table: 1, crates: 1 }],
  control: [{ console: 6, rack: 3, terminal: 1 }, { holo: 1 }],
  server: [{ airbox: 1.2, rack: 7, console: 1, breaker: 1 }, { rack: 3 }],
  hydro: [{ hydro: 7, tank: 1, water: 1, pipes: 1 }, { hydro2: 3 }],
  ladder: [{}, {}],
  overlook: [{ sofa: 2, eggs: 2, crates: .5, console: .3 }, {}],
  observation: [{ sofa: 2, eggs: 2, console: 1, bookshelf: .5 }, {}],
  bridge: [{}, {}],
  reactor: [{ machine: 3, pipes: 4, console: 2, tank: 2 }, { reactor: 1 }],
  machinehall: [{ machine: 4, pipes: 3, tank: 3, breaker: 1 }, { engine: 1 }],
  hold: [{ crates: 4, shelf: 2, lockers: 1, terminal: .5 }, { containers: 1 }],
  garden: [{ hydro: 2, pipes: 1, tank: 1 }, { tree: 1 }],
  tram: [{}, {}],
  station: [{}, {}],
  datahall: [{}, {}],
  valves: [{}, {}],
  hearth: [{}, {}],
  modelroom: [{}, {}],
  clockroom: [{}, {}],
  quiet: [{}, {}],
  core: [{}, {}],
  specimens: [{}, {}],
  upside: [{}, {}],
  phones: [{}, {}],
  tank: [{}, {}],
  kitchen: [{}, {}],
  freezer: [{}, {}],
  dock: [{}, {}],
  arbor: [{}, {}],
  cargobay: [{}, {}],
  works: [{}, {}],
  diner: [{}, {}],
  cinema: [{}, {}],
  mall: [{}, {}],
  pool: [{}, {}],
  planetarium: [{}, {}],
  aquarium: [{}, {}],
  drift: [{}, {}],
  lift: [{}, {}],
  pad: [{ rack: 3, console: 2, breaker: .6, pipes: 1 }, { pad: 1 }],
  chapel: [{ plates: 1, bookshelf: .4, sofa: .15, organ: .9, wishes: .9 }, { pew: 1 }],
  mess: [{ water: .7, printer: 1, fridge: 1, frames: 1, trolley: .8, cabinet: .5 }, {}],
  den: [{ shelf: 2, crates: 1 }, {}],
  school: [{ cubbies: 1.2, nature: 1.2, gallery: 1.3, nookbooks: 1.8, letters: 1.8, bookshelf: .6, shelf: .3 }, { schooldesk: 1 }],
  library: [{ bookshelf: 8, sofa: .6, eggs: .8, terminal: 1 }, { table: 2, sofa: 1 }],
  gym: [{ wallbars: 1.5, weights: 3, treadmill: 2.4, bicycle: 2.4, kit: 3, lockers: .8 }, {}],
  shower: [{ stall: 6, sink: 1, lockers: 1 }, {}],
  laundry: [{ washers: 6, ironing: 3, linen: 2.4, shelf: .6, sink: 1 }, {}],
  armory: [{ gunrack: 5, vests: 2.5, ammoshelf: 2.5, lockers: 1 }, { crates: 1 }],
  brig: [{ cell: 5, warden: 3, terminal: .7 }, {}],
  morgue: [{ drawers: 5, medbed: 1, sink: 1 }, {}],
  suitroom: [{ suits: 5, bottles: 2.4, lockers: 1, breaker: .5, crates: .5 }, {}],
  cryo: [{ pod: 8, console: 1, terminal: 1 }, {}],
}
// How the rooms of one kind differ. The key is what the plan calls the room: its `kind` (a sort of store, say) or else its type. What is not said here comes from FURNITURE.
//   wall, centre: as above      mid: whose middle it has (MIDDLE in src/ship/middle.js), null for none      as: furnished as another kind of room altogether
//   crop: what grows there (src/ship/crops.js)      lamps: colours to pick from
const wall = (w, o) => ({ wall: w, ...o }), crop = (name, o) => ({ crop: name, wall: { crop: 6, tank: .6, water: .8, pipes: .8 }, ...o })
export const VARIANTS = {
  // growing
  'lettuce bay': { farm: 2 }, 'growing drums': { farm: 0 }, 'bean bay': { farm: 1 },
  'tomato house': crop('tomato', { lamps: ['warm'] }), 'wheat bay': crop('wheat', { lamps: ['warm'], wall: { crop: 2, sacks: 2, pipes: 1, tank: 1, shelf: 1 } }), 'citrus house': crop('citrus', { lamps: ['warm'] }), 'herb bay': crop('herbs', { lamps: ['warm', 'cold'] }),
  'flower house': crop('flowers', { lamps: ['warm'] }), 'seedling bay': crop('seedlings', { lamps: ['cold'] }), 'berry bay': crop('berries', { lamps: ['cold', 'warm'] }),
  mushrooms: crop('mushrooms', { lamps: ['red', 'sodium'], wall: { crop: 5, sacks: 1.4, water: .6 } }), fish: crop('fish', { lamps: ['cold'], wall: { crop: 2.4, tank: 2, pipes: 2, airbox: 1, sink: .6 } }),
  algae: wall({ tank: 6, pipes: 3, labbench: 1, terminal: .8 }, { mid: null, lamps: ['green', 'cold'], crop: 'fish' }),
  potting: wall({ workbench: 3, crop: 3, sacks: 2, shelf: 1.5, water: .8, toolchest: .8 }, { crop: 'herbs', mid: 'hydro', farm: 1 }), compost: wall({ drums: 4, sacks: 3, tank: 1, tarp: 1, crates: .6 }),
  packing: wall({ crates: 4, sacks: 3, rolls: 1, tins: 1, scanner: .5 }), hands: wall({ pegs: 2.4, lockers: 2, mugs: 1.6, sofa: 1.4, crop: 1, eggs: .5 }, { crop: 'herbs' }),
  drying: wall({ rolls: 1, sacks: 3, shelf: 1.5, crop: 1.4, linen: 1 }, { crop: 'herbs' }), seeds: wall({ filing: 4, shelf: 2, sacks: 1.6, crop: 1.2 }, { crop: 'seedlings' }),
  // laboratories and sickrooms
  'water laboratory': wall({ labbench: 4, tank: 3, sink: 2, terminal: 1, pipes: 1 }), 'soil laboratory': wall({ labbench: 4, sacks: 2, crop: 2, incubator: 1.5, sink: 1 }, { crop: 'seedlings' }), 'blood laboratory': wall({ labbench: 5, cabinet: 2, fridge: 1.6, scanner: 1, terminal: 1 }),
  'food laboratory': wall({ labbench: 4, fridge: 2, incubator: 1.6, cooler: 1, cabinet: 1 }), 'air laboratory': wall({ airbox: 3, labbench: 3, bottles: 2, terminal: 1.4, fumehood: 1.5 }), 'plant laboratory': wall({ crop: 4, labbench: 3, incubator: 1, terminal: 1 }, { crop: 'flowers' }),
  'metal laboratory': wall({ workbench: 3, labbench: 3, tubes: 1.5, machine: 1, fumehood: 1.4 }), 'optics laboratory': wall({ scanner: 3, labbench: 4, rack: 1.5, panes: 1.5, terminal: 1 }), 'insect laboratory': wall({ fishbowl: 1.5, incubator: 2.4, labbench: 4, shelf: 1.4, nature: 1.2 }),
  samples: wall({ fridge: 2, cabinet: 4, shelf: 3, bottles: 1 }), dentist: wall({ medbed: 1.2, cabinet: 3, sink: 2, xray: 1.4 }, { mid: null }), physio: wall({ wallbars: 3, treadmill: 2, bicycle: 2, medbed: 1.4, kit: 1.4 }), waiting: wall({ sofa: 3, eggs: 3, bookshelf: 1, water: 1, letters: 1, fishbowl: .6 }, { mid: null, centre: { table: 1 } }),
  prints: wall({ bookshelf: 6, eggs: 1.6, terminal: 1, letters: 1.4 }), surgery: wall({ cabinet: 4, sink: 2.4, scanner: 2, bottles: 2, xray: 1 }), quarantine: wall({ medbed: 4, airbox: 1.4, cabinet: 1.4, sink: 1 }), exam: wall({ medbed: 2, scanner: 2, cabinet: 2, xray: 2, bones: 1.4, sink: 1.4 }, { mid: null }),
  revival: wall({ medbed: 4, stall: 1.4, lockers: 2, hamper: 1.4, linen: 1.4 }), doctor: wall({ filing: 2, bones: 2, bookshelf: 1.6, typist: 1.6, medbed: 1, sink: .8 }), pharmacy: wall({ cabinet: 6, shelf: 3, bottles: 1, fridge: 1 }), decon: wall({ stall: 4, suits: 3, hamper: 1.6, lockers: 1 }),
  'medical supplies': wall({ cabinet: 4, shelf: 4, crates: 1, dressings: 2 }), 'linen store': wall({ linen: 3, shelf: 2, rolls: 2.4, hamper: 1.6, cubbies: 1 }), 'glassware store': wall({ panes: 2, cabinet: 4, shelf: 3, tubes: 1.4 }), 'equipment store': wall({ medbed: 1.2, scanner: 1.6, crates: 2, trolley: 2, shelf: 2, xray: 1 }),
  // machinery. Middle: an engine, a row of machines or a clear floor with everything along the walls
  'generator room': wall({ breaker: 3, console: 2, airbox: 2, pipes: 1 }, { centre: { engine: 1 } }), 'compressor room': wall({ tank: 5, machine: 3, pipes: 3 }, { centre: { handler: 1 } }), 'heat exchangers': wall({ pipes: 6, tank: 2, airbox: 2 }, { centre: { sump: 1, handler: 1 } }), 'gear room': wall({ machine: 5, winder: 1.4, toolchest: 1.4, drums: 2 }, { centre: { engine: 1 } }),
  'flywheel room': wall({ winder: 3, breaker: 3, coils: 2, console: 1.4 }, { centre: { engine: 1 } }), 'condenser room': wall({ tank: 4, pipes: 4, sink: .6, machine: 1.4 }, { centre: { sump: 1 } }), 'ballast pumps': wall({ machine: 4, pipes: 4, console: 1.4, drums: 1 }, { centre: { sump: 2, handler: 1 } }), hydraulics: wall({ tank: 3, drums: 3, machine: 3, tubes: 1.6, workbench: 1 }, { centre: { handler: 1 } }),
  coolant: wall({ pipes: 5, tank: 5, console: 1.4 }, { centre: { sump: 1 }, lamps: ['cold'] }), treatment: wall({ tank: 6, pipes: 4, labbench: 1, console: 1.4 }, { centre: { sump: 1 }, lamps: ['cold', 'green'] }), recycling: wall({ recycler: 3, drums: 3, machine: 2, crates: 1.4, tins: 1.4 }), pumps: wall({ machine: 5, pipes: 5, breaker: 1 }, { centre: { sump: 1, handler: 1 } }),
  switchgear: wall({ breaker: 6, rack: 2, console: 1.4, coils: 1.4 }, { centre: { rack: 1 }, lamps: ['cold', 'sodium'] }), batteries: wall({ breaker: 4, rack: 5, bottles: 1 }, { centre: { rack: 1 }, lamps: ['green', 'cold'] }), gauges: wall({ console: 3, pipes: 5, terminal: 1.4, planner: 1 }, { mid: null }), waste: wall({ recycler: 2.4, drums: 3, sacks: 3, hamper: 1 }), replicator: wall({ recycler: 1.4, machine: 2, printer: 2, console: 1.6, tank: 1, crates: 1 }, { centre: { replicator: 1 }, lamps: ['cold'] }),
  bilge: wall({ pipes: 4, tank: 2, breaker: 1.4, console: .5, toolchest: 1 }, { centre: { sump: 1 }, lamps: ['cold', 'green'] }),
  bots: wall({ dock: 5, botparts: 4, breaker: .8, workbench: .8 }, { mid: 'bots', lamps: ['cold'] }), 'valve room': { as: 'valves' }, 'filter room': wall({ airbox: 6, bottles: 1.4, pipes: 2 }, { as: 'utility', centre: { handler: 1 } }), 'heating plant': wall({ tank: 4, pipes: 5, machine: 2 }, { as: 'utility', centre: { sump: 1 }, lamps: ['sodium', 'warm'] }), 'power distribution': wall({ breaker: 6, coils: 2, console: 1.4, rack: 1.4 }, { as: 'utility', centre: { rack: 1 }, lamps: ['cold'] }), 'telephone room': wall({ rack: 5, breaker: 2, coils: 2.4, terminal: 1 }, { as: 'server' }),
  smithy: wall({ workbench: 4, machine: 2.4, tubes: 3, drums: 1.4, toolchest: 1.6 }), joinery: wall({ workbench: 5, crates: 1.4, rolls: 1, shelf: 2, toolchest: 1.4 }), electrics: wall({ workbench: 4, coils: 3, rack: 1.4, breaker: 1.4, scanner: .8 }), repairs: wall({ workbench: 3, toolchest: 3, crates: 2, machine: 1.4, tubes: 1 }), hobby: wall({ hobby: 5, workbench: 1.4, shelf: 1, gallery: 1 }), vehicles: wall({ toolchest: 3, drums: 3, workbench: 2, tubes: 1, bottles: 1 }), 
  crewroom: wall({ pegs: 2, lockers: 2.4, mugs: 1.6, sofa: 2, telly: 1, cooler: 1 }), changing: wall({ lockers: 4, stall: 3, pegs: 1.4, hamper: 1.4, suits: 1.4 }), loaders: wall({ sofa: 2, lockers: 2, mugs: 1.4, crates: 1, telly: 1.4, kit: 1 }),
  // offices, and where the watch sits
  purser: wall({ filing: 5, typist: 3, planner: 1, cabinet: 1 }), 'navigation office': wall({ drawings: 4, terminal: 3, planner: 1.4, console: 1.4 }, { centre: { holo: 1 } }), 'crew office': wall({ typist: 3, pegs: 1.6, lockers: 1.6, letters: 1.4, filing: 2 }), 'supply office': wall({ filing: 3, shelf: 2.4, crates: 1.4, terminal: 2 }), 'council office': wall({ bookshelf: 3, sofa: 2, eggs: 2, typist: 1, frames: 1.4 }), 'duty office': wall({ console: 2, terminal: 3, cooler: 1.4, board: 1 }),
  'survey office': wall({ drawings: 4, rack: 1.4, terminal: 2, shelf: 1 }, { centre: { holo: 1 } }), 'school office': wall({ cubbies: 1.4, bookshelf: 2.4, letters: 1.4, typist: 1.6, gallery: 1 }), 'works office': wall({ drawings: 4, workbench: 1.4, toolchest: 1, filing: 2, planner: 1.4 }), briefing: wall({ board: 1.6, planner: 2, terminal: 2, eggs: 1.4, cooler: 1 }, { centre: { holo: 1 } }), plotting: wall({ drawings: 5, console: 2, terminal: 1.4, filing: 1 }), mail: wall({ cubbies: 3, sacks: 3, letters: 2.4, shelf: 2, crates: 1 }), watch: wall({ terminal: 2, sofa: 2, mugs: 1.4, pegs: 1.4, board: 1 }),
  tally: wall({ filing: 3, typist: 2.4, crates: 1.4, planner: 1.4, scanner: .8 }), bayoffice: wall({ filing: 2.4, typist: 2.4, pegs: 1, crates: 1 }), security: wall({ warden: 1.4, terminal: 4, lockers: 1.4, filing: 1.4, vests: 1 }), comms: wall({ rack: 4, console: 5, terminal: 1 }, { mid: null, centre: { rack: 1 } }),
  // where people sit
  music: wall({ piano: 3, organ: 1, sofa: 2, eggs: 1.4, bookshelf: 1 }, { mid: null, centre: { table: 1 } }), games: wall({ telly: 1.4, eggs: 2, bar: 1.4, sofa: 1, kit: 1 }), nook: wall({ bookshelf: 4, eggs: 2.4, nookbooks: 1.4 }), playroom: wall({ cubbies: 2, nature: 1.4, gallery: 2, nookbooks: 1.6, hobby: 1.4, shelf: 1 }, { mid: null, centre: { table: 1 } }), bunks: wall({ bunk: 6, lockers: 2.4, pegs: 1 }), senior: wall({ single: 1.4, writing: 2, wardrobe: 2, bookshelf: 1.4, dresser: 1.4, sofa: 1 }), officer: wall({ single: 1.4, writing: 2, wardrobe: 2, dresser: 1 }),
  // stores: what is kept decides what one sees
  'dry goods': wall({ sacks: 5, crates: 2, shelf: 2, tins: 1.4 }), 'furniture store': wall({ sofa: 2, dresser: 2, wardrobe: 2, eggs: 1.4, tarp: 3, crates: 1 }, { centre: { table: 1 } }), 'cloth store': wall({ rolls: 5, linen: 2, shelf: 2, crates: 1 }), 'timber store': wall({ tubes: 1, crates: 3, panes: 1, tarp: 2, shelf: 1 }), 'sheet store': wall({ panes: 5, tubes: 2, crates: 1 }), 'tinned food': wall({ tins: 6, shelf: 2, crates: 1 }, { centre: { crates: 1 } }), 'grain store': wall({ sacks: 6, drums: 2 }), 'drum store': wall({ drums: 6, tarp: 1 }), 'rope store': wall({ coils: 6, rolls: 1.4, shelf: 1 }), 'spare parts': wall({ shelf: 5, crates: 2, coils: 1.4, tubes: 1.4 }), 'glass store': wall({ panes: 4, crates: 2, tubes: 2, shelf: 1 }), 'household goods': wall({ shelf: 2, winder: 1, sofa: 1, tarp: 2, dresser: 1, crates: 2 }),
  'parts store': wall({ shelf: 5, crates: 1.4, cabinet: 1 }), 'pipe store': wall({ tubes: 6, pipes: 1, shelf: 1 }), 'cable store': wall({ coils: 6, shelf: 1.4, crates: 1 }), 'paint store': wall({ drums: 3, tins: 3, shelf: 2 }), 'valve store': wall({ shelf: 3, pipes: 2, crates: 2, toolchest: 1 }), 'oil store': wall({ drums: 6, pipes: 1, sacks: 1 }), 'bearing store': wall({ cabinet: 3, shelf: 3, crates: 2 }),
  'tool cage': wall({ toolchest: 4, shelf: 2, pegs: 1.4, workbench: 1 }), 'paper store': wall({ filing: 3, rolls: 3, shelf: 2, crates: 1 }), 'lamp store': wall({ tubes: 3, shelf: 3, coils: 1.4 }), 'soap store': wall({ drums: 2, sacks: 2, shelf: 2, tins: 1 }), 'rope locker': wall({ coils: 5, lockers: 2 }),
  sorting: wall({ cubbies: 2.4, crates: 3, scanner: 2, sacks: 1.4, shelf: 1 }), shelter: wall({ bedroll: 3, tins: 2, water: 1.4, bottles: 1.4, crates: 1, suits: 1 }, { centre: { table: 1 } }), cold: wall({ fridge: 4, crates: 2, shelf: 2 }, { lamps: ['cold'] }), archive: wall({ filing: 6, bookshelf: 2, shelf: 1.4 }), pantry: wall({ tins: 4, sacks: 2.4, shelf: 2.4, fridge: 1 }), tools: wall({ toolchest: 4, shelf: 2.4, tubes: 1.4, coils: 1 }), fire: wall({ bottles: 3, suits: 2, coils: 2.4, lockers: 1.4, vests: 1 }),
  // cupboards
  'broom cupboard': wall({ shelf: 2, sink: 1, lockers: 1.4, tins: 1 }), 'linen cupboard': wall({ linen: 2, shelf: 2, hamper: 1 }), 'fuse cupboard': wall({ breaker: 5, coils: 1.4 }), 'tool cupboard': wall({ toolchest: 2, pegs: 1, shelf: 2 }), 'pipe cupboard': wall({ pipes: 5, tank: 1 }), 'gas cupboard': wall({ bottles: 4, tank: 1.4 }), 'junk cupboard': wall({ tarp: 2, crates: 1.4, winder: .6, rolls: 1.4, eggs: .5 }), 'filter cupboard': wall({ airbox: 4, bottles: 1 }),
  // shops: what the counter sells
  'general store': wall({ wares: 3, tins: 2, shelf: 2, counter: 1 }, { wares: ['SWEETS', 'RECORDS', 'REPAIRS', 'CLOCKS'] }), 'clothes shop': wall({ wares: 4, wardrobe: 1.4, vanity: 1.4, linen: 1 }, { wares: ['TAILOR', 'HATS', 'SHOES'] }), bakery: wall({ galley: 3, counter: 2, sacks: 2, mugs: 1 }), bar: wall({ bar: 4, eggs: 2, mugs: 1.4, telly: 1 }, { centre: { table: 1 } }), barber: wall({ wares: 1, vanity: 4, sink: 1.4, eggs: 1.4 }, { wares: ['BARBER'] }), tailor: wall({ wares: 3, ironing: 1.4, rolls: 3, wardrobe: 1 }, { wares: ['TAILOR', 'HATS'] }), bookshop: wall({ wares: 2, bookshelf: 5, letters: 1, eggs: 1 }, { wares: ['BOOKS', 'RECORDS'] }), 'toy shop': wall({ wares: 4, cubbies: 1.4, gallery: 1.4, hobby: 1 }, { wares: ['TOYS'] }), 'tool hire': wall({ toolchest: 3, workbench: 1.4, shelf: 2, coils: 1.4 }), 'plant shop': wall({ wares: 3, crop: 4, sacks: 1 }, { crop: 'flowers', wares: ['FLOWERS', 'SEEDS'] })
}

// What a thing must be connected to. any: something that flows, water or coolant, whichever fits the room. Power and network reach every room, so they never decide what may stand there: they are listed for things with a cable of their own (branches in src/ship/pipes.js)
const WET = ['water', 'drain'], WIRED = ['power', 'network'], NEED = {
  sink: WET, vanity: WET, toilet: WET, loo: WET, tub: WET, stall: WET, washers: WET, galley: WET, recycler: WET, hydro: WET, hydro2: WET, crop: WET, water: WET, aquawall: ['water'], printer: ['water'],
  terminal: WIRED, console: WIRED, rack: WIRED, scanner: WIRED, telly: WIRED, breaker: ['power'], machine: ['power'], fridge: ['power'], medbed: ['power'], xray: ['power'],
  airbox: ['air'], handler: ['air'], pipes: ['any'], tank: ['any'], sump: ['drain']
}
const OWN = { closet: 1, corridor: 1, tram: 1, duct: 1, airwell: 1 } // no air of their own: too small, or it is the way the air comes
const flows = r => ['engineering', 'cargo'].includes(r.zone) ? 'coolant' : 'water'
const lists = r => { const v = VARIANTS[r.kind || r.type], as = v?.as || ROOMS[r.type].as, base = FURNITURE[as] || [{}, {}]; return [v?.wall || base[0], v?.centre || base[1]] }
// The lines a room of the plan asks for. Something that seldom stands there (an aquarium wall in a lounge) is decided here, once, by the planner's dice
function linesFor(r, dice) {
  const t = ROOMS[r.type], out = new Set(t.uses), ask = new Map(); out.add('network'); if (!OWN[r.type]) out.add('air'); if (t.uses?.includes('water')) out.add('drain')
  for (const list of lists(r)) { const sum = Object.values(list).reduce((a, b) => a + b, 0); for (const n in list) for (const k of NEED[n] || []) if (!WIRED.includes(k)) ask.set(k, (ask.get(k) || 0) + list[n] / sum) }
  const any = ask.get('any'); ask.delete('any'); if (any && !out.has('water') && !out.has('coolant')) ask.set(flows(r), Math.max(any, ask.get(flows(r)) || 0))
  for (const [k, share] of ask) if (!out.has(k) && (share > .12 || dice() < share * 4)) out.add(k); if (out.has('water') && ask.has('drain')) out.add('drain')
  out.delete(t.feeds); if (t.feeds === 'water') out.delete('drain'); return [...out]
}
// Can this stand in a room that has these lines? has: a set, or nothing where there is no plan
export const supplied = (name, has) => !has || !NEED[name] || NEED[name].every(k => k === 'any' ? has.has('water') || has.has('coolant') : has.has(k))
// What a room really has: what was laid, and what it makes itself
export const linesOf = r => new Set(['power', ...r.asks.lines, ...ROOMS[r.type].feeds === 'water' ? ['water', 'drain', 'fire'] : ROOMS[r.type].feeds ? [ROOMS[r.type].feeds] : []])
export const needs = name => NEED[name]

// Windows between a room and the corridor, and how often: where one shows what goes on inside, or keeps an eye on it. Never where people sleep, wash or store things
const GLASS = { mess: .95, diner: 1, shop: .9, aquarium: .9, library: .7, school: .8, playroom: .7, gym: .7, kitchen: .5, lounge: .3, games: .5, music: .4, sickbay: .7, ward: .5, waiting: .6, lab: .7, study: .5, security: .8, watch: .6, control: .8, comms: .5, flight: .8, cryocontrol: .8, server: .6, hydro: .6, fish: .6, workshop: .5, bots: .6, briefing: .5, tally: .5, bayoffice: .7 }
// Water overhead. Not over electrics, records or cold stores, where it does more harm than the fire
const DRY = new Set(['server', 'datahall', 'switchgear', 'batteries', 'control', 'comms', 'cryocontrol', 'archive', 'phones', 'armory', 'freezer', 'cold', 'reactor', 'fuel'])
// must: the regulations want sprinklers here (rules.js). A room that is not asked decides by what it is made of
export function manifest(r, dice, must) {
  const t = ROOMS[r.type], sprinkler = !DRY.has(r.type) && r.shaft === undefined && (r.tall || 1) === 1 && (dice() < (t.wood ? .7 : .12) || must)
  return { lines: [...linesFor(r, dice), ...sprinkler ? ['fire'] : []], sprinkler, glass: (GLASS[r.type] || 0) > dice(), comfort: t.comfort }
}
