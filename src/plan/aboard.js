// What the ship is made of: its zones, every kind of room, and what a ship may be built without. planner.js puts them in place.
// Sizes are in cells of 4 x 4 m. The rules come from the owner's project procedural-webgpu-voxel-engine, which has cells of 6 m.

// at: where a zone likes to be (0 = stern .. 1 = bow, 0 = lowest .. 1 = top deck). share: its part of the ship. colour: on maps and signs.
export const ZONES = {
  command: { at: [1, .85], share: .08, colour: '#e0b84c' },
  living: { at: [.62, .85], share: .26, colour: '#cf8f63' },
  medical: { at: [.5, .5], share: .1, colour: '#3fb0ab' },
  life: { at: [.32, .5], share: .14, colour: '#77ab62', name: 'life support' },
  engineering: { at: [0, .35], share: .2, colour: '#c8553c' },
  cargo: { at: [.55, 0], share: .22, colour: '#6f93b8' },
  transit: { at: [0, 0], share: 0, colour: '#4a5f5a' }
}

// size: [along, deep], either way round. tall: how many decks high, where there is space above.
// as: the kind of room in the game (src/ship/rooms.js) that furnishes it, where that has another name.
// How many: `once` is one on the whole ship, `per` one for this many people, `every` one for this many cells in each district (not in `but`),
//   `fill` takes what is left over, a higher number more often, but no more than one for `most` people. level: at least one on every deck.
// vital: no ship is without it, however small. Another room gives way if need be.
// optional: a ship with fewer cells of floor than this does without it. The usual ship has about 14,000, one of 60 m by 15 with two decks 1,300.
//   kinds: what sort of it, never the same as one nearby. The furniture follows: src/ship/variants.js
// Where: likes is atrium, window, inner, stern, bow, stack (above its like on the deck below) or a room to be next to. hull: needs an outer wall.
//   view: its whole long side lies along the outer wall, and nowhere else will do. It is as deep as it takes to reach a corridor (2 to 4). front: so many cells must lie along a corridor. with: rooms that belong to it. inside: opens only onto the room it belongs to. open: no door between.
// bare: a tall room without a walkway round it, so no door may lead into its upper half.
// What: beds, comfort (0 bunkroom to 4 captain), sleepers (frozen, per cell and deck), wood (rots), damp (how wet it is by its own doing),
//   light (grows things), uses (lines it needs besides air and power), feeds (the line it is the source of), fire (may have burnt)
export const ROOMS = {
  // command
  bridge: { zone: 'command', vital: 1, size: [5, 3], once: 1, likes: 'bow', as: 'control' },
  comms: { zone: 'command', name: 'radio room', size: [2, 2], once: 1, as: 'control' },
  captain: { zone: 'command', name: "captain's suite", size: [3, 3], once: 1, likes: 'window', with: ['bath'], wood: 1, beds: 1, comfort: 4, as: 'hearth' },
  bath: { zone: 'command', name: 'private bathroom', size: [2, 1], inside: 1, damp: .35, uses: ['water'], comfort: 4, as: 'washroom' },
  server: { zone: 'command', name: 'server room', size: [3, 3], per: 700, likes: 'inner', uses: ['coolant'], feeds: 'network' },
  datahall: { zone: 'command', name: 'data hall', size: [5, 3], tall: 2, once: 1, optional: 9000, likes: 'inner', uses: ['coolant'] },
  phones: { zone: 'command', name: 'exchange', size: [3, 2], once: 1, optional: 7000 },
  security: { zone: 'command', size: [3, 2], per: 700, with: ['brig', 'armory'], as: 'office' },
  armory: { zone: 'command', vital: 1, name: 'armoury', size: [2, 2], inside: 1 },
  brig: { zone: 'command', size: [3, 2], inside: 1 },
  briefing: { zone: 'command', name: 'briefing room', size: [3, 2], fill: 1, most: 300, wood: 1, as: 'office' },
  plotting: { zone: 'command', name: 'chart room', size: [3, 2], fill: 1, most: 400, as: 'control' },
  mail: { zone: 'command', name: 'mail room', size: [2, 2], fill: 1, most: 900, wood: 1, as: 'storage' },
  watch: { zone: 'command', name: 'watch room', size: [2, 2], fill: 1, most: 350, wood: 1, as: 'lounge' },
  office: { zone: 'command', size: [2, 2], fill: 2, wood: 1, kinds: ['purser', 'navigation office', 'crew office', 'supply office', 'council office', 'duty office', 'survey office', 'school office', 'works office'] },
  archive: { zone: 'command', size: [2, 2], fill: 1, wood: 1, as: 'storage' },

  // living
  mess: { zone: 'living', vital: 1, name: 'mess hall', size: [4, 3], per: 300, likes: 'window', wood: 1, with: ['kitchen'] },
  kitchen: { zone: 'living', vital: 1, size: [3, 2], with: ['freezer', 'pantry'], damp: .4, uses: ['water'], fire: 1 },
  freezer: { zone: 'living', size: [2, 1], inside: 1, damp: .3, uses: ['coolant'] },
  pantry: { zone: 'living', size: [2, 1], inside: 1, wood: 1, as: 'storage' },
  diner: { zone: 'living', size: [3, 3], per: 1200, optional: 5000, likes: 'atrium', uses: ['water'] },
  galley: { zone: 'living', name: 'tea kitchen', size: [2, 1], per: 150, damp: .3, uses: ['water'] },
  replicator: { zone: 'living', name: 'replicator room', size: [2, 2], per: 250, likes: 'inner', uses: ['water', 'coolant'], as: 'utility' },
  library: { zone: 'living', size: [3, 3], per: 900, optional: 1500, wood: 1 },
  cinema: { zone: 'living', size: [5, 4], tall: 2, bare: 1, once: 1, optional: 5000, likes: 'inner' },
  mall: { zone: 'living', name: 'arcade', size: [5, 4], tall: 2, once: 1, optional: 9000, likes: 'atrium' },
  chapel: { zone: 'living', size: [3, 2], per: 1200, optional: 1500, likes: 'window', wood: 1 },
  lounge: { zone: 'living', size: [3, 3], per: 220, likes: 'window', wood: 1 },
  hearth: { zone: 'living', name: 'living room', size: [3, 3], per: 900, optional: 6000, wood: 1 },
  observation: { zone: 'living', name: 'observation lounge', size: [4, 2], hull: 1, view: 1, per: 700, optional: 1500, likes: 'window', wood: 1 },
  lookout: { zone: 'living', size: [5, 2], hull: 1, view: 1, per: 700, optional: 3000, likes: 'window', as: 'observation' }, // benches, planters and coin viewers, all facing space
  planetarium: { zone: 'living', size: [4, 4], tall: 2, bare: 1, once: 1, optional: 9000 },
  aquarium: { zone: 'living', size: [3, 3], once: 1, optional: 6000, damp: .4, uses: ['water'] },
  pool: { zone: 'living', name: 'baths', size: [5, 3], tall: 2, bare: 1, once: 1, optional: 6000, with: ['shower'], damp: .7, uses: ['water'] },
  drift: { zone: 'living', name: 'flying hall', size: [4, 4], tall: 2, bare: 1, once: 1, optional: 11000 },
  gym: { zone: 'living', size: [3, 2], per: 600, optional: 1500, with: ['shower'] },
  shower: { zone: 'living', name: 'showers', size: [2, 2], damp: .5, uses: ['water'] },
  school: { zone: 'living', size: [3, 2], per: 700, optional: 1500, with: ['playroom'], likes: 'window', wood: 1 },
  playroom: { zone: 'living', size: [2, 2], wood: 1, as: 'lounge' },
  modelroom: { zone: 'living', name: 'model room', size: [3, 2], once: 1, optional: 11000, wood: 1 },
  clockroom: { zone: 'living', name: 'clock room', size: [2, 2], once: 1, optional: 11000, wood: 1 },
  shop: { zone: 'living', size: [2, 2], per: 1 /* how many: kiosks.js */, likes: 'atrium', wood: 1, kinds: ['general store', 'clothes shop', 'bakery', 'bar', 'barber', 'tailor', 'bookshop', 'toy shop', 'tool hire', 'plant shop'], as: 'storage' },
  washroom: { zone: 'living', size: [2, 1], per: 60, damp: .5, uses: ['water'] },
  laundry: { zone: 'living', size: [2, 2], per: 250, damp: .45, uses: ['water'] },
  cabins: { zone: 'living', name: 'family cabin', size: [2, 2], fill: 4, wood: 1, beds: 4, comfort: 2, as: 'quarters' },
  music: { zone: 'living', name: 'music room', size: [2, 2], fill: 1, most: 700, wood: 1, as: 'lounge' },
  hobby: { zone: 'living', name: 'hobby room', size: [2, 2], fill: 1, most: 450, wood: 1, as: 'workshop' },
  games: { zone: 'living', name: 'games room', size: [3, 2], fill: 1, most: 500, wood: 1, as: 'lounge' },
  nook: { zone: 'living', name: 'book corner', size: [2, 1], fill: 1, most: 500, wood: 1, as: 'library' },
  cabin: { zone: 'living', name: 'crew cabin', size: [2, 1], fill: 2, beds: 2, comfort: 1, as: 'quarters' },
  bunks: { zone: 'living', name: 'bunkroom', size: [2, 2], beds: 8, comfort: 0, as: 'quarters' },             // these three are made out of cabins, by rank
  officer: { zone: 'living', name: "officer's cabin", size: [2, 1], wood: 1, beds: 1, comfort: 3, as: 'quarters' },
  senior: { zone: 'living', name: "senior officer's cabin", size: [2, 2], wood: 1, beds: 1, comfort: 3, as: 'quarters' },
  wc: { zone: 'living', name: 'toilets', size: [2, 1], every: 230, but: 'living', damp: .35, uses: ['water'], as: 'washroom' },

  // medical and science
  sickbay: { zone: 'medical', vital: 1, size: [3, 3], per: 600, with: ['surgery', 'pharmacy', 'quarantine'], uses: ['water'], as: 'medbay' },
  surgery: { zone: 'medical', size: [2, 2], uses: ['water'], as: 'medbay' },
  pharmacy: { zone: 'medical', size: [2, 1], inside: 1, as: 'storage' },
  quarantine: { zone: 'medical', size: [2, 1], inside: 1, as: 'medbay' },
  morgue: { zone: 'medical', size: [2, 2], once: 1, likes: 'inner', uses: ['coolant'] },
  lab: { zone: 'medical', name: 'laboratory', size: [3, 2], per: 250, with: ['samples'], uses: ['water'], fire: 1 },
  samples: { zone: 'medical', name: 'sample store', size: [2, 1], inside: 1, uses: ['coolant'], as: 'storage' },
  specimens: { zone: 'medical', name: 'specimen tanks', size: [3, 2], once: 1, optional: 4000, damp: .5, uses: ['water'] },
  suspension: { zone: 'medical', vital: 1, name: 'suspension bay', size: [4, 2], per: 400, level: 1, uses: ['coolant'], sleepers: 1, as: 'cryo' }, // he wakes in one of these
  ward: { zone: 'medical', size: [3, 2], fill: 2, most: 150, as: 'medbay' },
  study: { zone: 'medical', name: 'small laboratory', size: [2, 2], fill: 2, uses: ['water'], kinds: ['water laboratory', 'soil laboratory', 'blood laboratory', 'food laboratory', 'air laboratory', 'plant laboratory', 'metal laboratory', 'optics laboratory', 'insect laboratory'], as: 'lab' },
  dentist: { zone: 'medical', size: [2, 2], fill: 1, most: 500, uses: ['water'], as: 'medbay' },
  physio: { zone: 'medical', name: 'exercise clinic', size: [3, 2], fill: 1, most: 500, as: 'gym' },
  waiting: { zone: 'medical', name: 'waiting room', size: [2, 2], fill: 1, most: 250, wood: 1, as: 'lounge' },
  prints: { zone: 'medical', name: 'reading room', size: [2, 2], fill: 1, most: 500, wood: 1, as: 'library' },
  exam: { zone: 'medical', name: 'examination room', size: [2, 2], fill: 1, most: 120, as: 'medbay' },
  doctor: { zone: 'medical', name: "doctor's office", size: [2, 1], fill: 1, most: 150, as: 'office' },
  supplies: { zone: 'medical', name: 'medical supplies', size: [2, 2], fill: 1, most: 120, kinds: ['medical supplies', 'linen store', 'glassware store', 'equipment store'], as: 'storage' },

  // life support
  arbor: { zone: 'life', name: 'great garden', size: [8, 5], tall: 3, once: 1, optional: 9000, hull: 1, likes: 'window', damp: .75, light: 1, uses: ['water'] },
  garden: { zone: 'life', vital: 1, size: [5, 4], tall: 2, per: 400, with: ['algae'], likes: 'window', damp: .72, light: 1, uses: ['water'] },
  algae: { zone: 'life', name: 'algae tanks', size: [3, 2], damp: .62, light: 1, uses: ['water'], as: 'hydro' },
  treatment: { zone: 'life', vital: 1, name: 'water treatment', size: [3, 3], per: 600, damp: .7, feeds: 'water', as: 'utility' },
  tank: { zone: 'life', name: 'water tank', size: [3, 2], per: 500, likes: 'treatment', damp: .5, uses: ['water'] },
  airplant: { zone: 'life', vital: 1, name: 'air plant', size: [3, 3], per: 500, feeds: 'air', as: 'fanroom' },
  recycling: { zone: 'life', size: [3, 2], per: 600, damp: .35, uses: ['water'], as: 'utility' },
  hydro: { zone: 'life', name: 'grow bay', size: [3, 2], fill: 3, damp: .55, light: .8, uses: ['water'], kinds: ['lettuce bay', 'growing drums', 'bean bay', 'tomato house', 'wheat bay', 'citrus house', 'herb bay', 'flower house', 'seedling bay', 'berry bay'] },
  mushrooms: { zone: 'life', name: 'mushroom house', size: [3, 2], fill: 1, most: 180, damp: .62, light: .1, wood: 1, uses: ['water'], as: 'hydro' },
  fish: { zone: 'life', name: 'fish farm', size: [4, 3], fill: 1, most: 300, damp: .6, light: .3, uses: ['water'], as: 'hydro' },
  potting: { zone: 'life', name: 'potting shed', size: [2, 2], fill: 1, most: 300, wood: 1, damp: .4, uses: ['water'], as: 'workshop' },
  compost: { zone: 'life', name: 'compost room', size: [2, 2], fill: 1, most: 350, damp: .55, wood: 1, as: 'storage' },
  packing: { zone: 'life', name: 'packing room', size: [3, 2], fill: 1, most: 350, wood: 1, as: 'storage' },
  hands: { zone: 'life', name: "gardeners' room", size: [2, 2], fill: 1, most: 350, wood: 1, as: 'lounge' },
  drying: { zone: 'life', name: 'drying room', size: [2, 2], fill: 1, most: 300, wood: 1, as: 'storage' },
  seeds: { zone: 'life', name: 'seed store', size: [2, 1], fill: 1, most: 150, wood: 1, as: 'storage' },

  // engineering
  engines: { zone: 'engineering', vital: 1, name: 'engine room', size: [4, 3], tall: 2, likes: 'stern', with: ['fuel'], uses: ['coolant'], fire: 1, as: 'machinehall' },
  fuel: { zone: 'engineering', name: 'fuel tank', size: [3, 3], as: 'tank' },
  reactor: { zone: 'engineering', vital: 1, size: [5, 4], tall: 3, once: 1, likes: 'inner', with: ['control', 'decon'], feeds: 'power', uses: ['coolant'] },
  control: { zone: 'engineering', name: 'reactor control', size: [3, 2] },
  decon: { zone: 'engineering', name: 'decontamination', size: [2, 1], damp: .3, uses: ['water'], as: 'shower' },
  coolant: { zone: 'engineering', vital: 1, name: 'coolant plant', size: [3, 3], per: 800, likes: 'reactor', damp: .3, feeds: 'coolant', as: 'engine' },
  pumps: { zone: 'engineering', name: 'pump room', size: [3, 2], per: 400, damp: .5, uses: ['water'], as: 'utility' },
  switchgear: { zone: 'engineering', vital: 1, size: [3, 2], per: 400, likes: 'inner', fire: 1, uses: ['coolant'], as: 'utility' },
  machinehall: { zone: 'engineering', name: 'machine hall', size: [5, 4], tall: 2, per: 1200, optional: 6000, fire: 1 },
  works: { zone: 'engineering', name: 'machine works', size: [8, 5], tall: 2, once: 1, optional: 11000, fire: 1, uses: ['coolant'] },
  workshop: { zone: 'engineering', vital: 1, size: [3, 2], per: 250, with: ['tools'], fire: 1 },
  tools: { zone: 'engineering', name: 'tool store', size: [2, 1], inside: 1, as: 'storage' },
  bots: { zone: 'engineering', vital: 1, name: 'robot bay', size: [3, 2], per: 400, level: 1, front: 3, as: 'workshop' },
  fire: { zone: 'engineering', name: 'damage control', size: [2, 2], per: 700, as: 'storage' },
  bilge: { zone: 'cargo', name: 'bilge pumps', size: [2, 2], damp: .3, uses: ['drain'], as: 'utility' }, // never placed by itself: basin.js makes one of a store above the water
  engine: { zone: 'engineering', name: 'machinery', size: [3, 2], fill: 3, kinds: ['generator room', 'compressor room', 'heat exchangers', 'gear room', 'flywheel room', 'condenser room', 'ballast pumps', 'hydraulics'] },
  batteries: { zone: 'engineering', name: 'battery room', size: [3, 2], fill: 1, most: 180, as: 'server' },
  gauges: { zone: 'engineering', name: 'gauge room', size: [2, 2], fill: 1, most: 250, as: 'control' },
  smithy: { zone: 'engineering', name: 'metal shop', size: [3, 2], fill: 1, most: 300, fire: 1, as: 'workshop' },
  joinery: { zone: 'engineering', size: [3, 2], fill: 1, most: 500, wood: 1, fire: 1, as: 'workshop' },
  electrics: { zone: 'engineering', name: 'electrical shop', size: [2, 2], fill: 1, most: 300, as: 'workshop' },
  crewroom: { zone: 'engineering', name: 'crew room', size: [2, 2], fill: 1, most: 250, wood: 1, as: 'lounge' },
  changing: { zone: 'engineering', name: 'changing room', size: [3, 2], fill: 1, most: 350, damp: .3, uses: ['water'], as: 'shower' },
  parts: { zone: 'engineering', name: 'parts store', size: [2, 2], fill: 1, kinds: ['parts store', 'pipe store', 'cable store', 'paint store', 'valve store', 'glass store', 'oil store', 'bearing store'], as: 'storage' },
  plant: { zone: 'engineering', name: 'plant room', size: [2, 2], every: 260, uses: ['water'], kinds: ['valve room', 'filter room', 'heating plant', 'power distribution', 'telephone room'], as: 'valves' },   // air, heat and water of the district, behind one door
  janitor: { zone: 'engineering', name: "janitor's closet", size: [1, 1], every: 500, damp: .35, uses: ['water'], as: 'closet' },
  waste: { zone: 'engineering', name: 'waste room', size: [2, 1], every: 900, likes: 'stack', damp: .25, as: 'utility' },
  closet: { zone: 'engineering', size: [1, 1], kinds: ['broom cupboard', 'linen cupboard', 'fuse cupboard', 'tool cupboard', 'pipe cupboard', 'gas cupboard', 'junk cupboard', 'filter cupboard'] },                                               // the odd corners nothing else fits into

  // cargo
  cryo: { zone: 'cargo', vital: 1, name: 'cryo hall', size: [5, 4], tall: 2, per: 1000, likes: 'inner', with: ['revival', 'cryocontrol'], uses: ['coolant'], sleepers: 9 },
  revival: { zone: 'cargo', name: 'revival room', size: [3, 2], damp: .3, uses: ['water'], as: 'medbay' },
  cryocontrol: { zone: 'cargo', name: 'cryo control', size: [2, 1], inside: 1, as: 'control' },
  dock: { zone: 'cargo', name: 'hangar', size: [8, 5], tall: 2, hull: 1, once: 1, likes: 'window', with: ['flight'], fire: 1, uses: ['coolant'] },
  flight: { zone: 'cargo', name: 'flight control', size: [2, 1], as: 'control' },
  cargobay: { zone: 'cargo', name: 'cargo bay', size: [8, 5], tall: 2, hull: 1, once: 1, optional: 9000, likes: 'window', uses: ['coolant'] },
  hold: { zone: 'cargo', name: 'cargo hold', size: [5, 4], tall: 2, per: 500, with: ['bayoffice'] },
  bayoffice: { zone: 'cargo', name: 'cargo office', size: [2, 1], inside: 1, wood: 1, as: 'office' },
  vehicles: { zone: 'cargo', name: 'vehicle bay', size: [4, 3], per: 900, fire: 1, as: 'workshop' },
  shelter: { zone: 'cargo', name: 'storm shelter', size: [3, 3], per: 700, likes: 'inner', as: 'storage' },
  cold: { zone: 'cargo', name: 'cold store', size: [3, 2], per: 400, likes: 'inner', damp: .35, uses: ['coolant'], as: 'storage' },
  storage: { zone: 'cargo', size: [3, 3], fill: 3, wood: 1, kinds: ['dry goods', 'furniture store', 'crate store', 'cloth store', 'timber store', 'sheet store'] },
  bonded: { zone: 'cargo', name: 'bonded store', size: [3, 2], fill: 1, most: 500, as: 'brig' },
  sorting: { zone: 'cargo', name: 'sorting room', size: [3, 2], fill: 1, most: 400, as: 'storage' },
  repairs: { zone: 'cargo', name: 'repair shop', size: [3, 2], fill: 1, most: 400, fire: 1, as: 'workshop' },
  loaders: { zone: 'cargo', name: "loaders' room", size: [2, 2], fill: 1, most: 400, wood: 1, as: 'lounge' },
  tally: { zone: 'cargo', name: 'tally office', size: [2, 2], fill: 1, most: 300, wood: 1, as: 'office' },
  crates: { zone: 'cargo', name: 'crate store', size: [3, 2], fill: 2, wood: 1, kinds: ['crate store', 'tinned food', 'grain store', 'drum store', 'rope store', 'spare parts', 'glass store', 'household goods'], as: 'storage' },
  stores: { zone: 'cargo', name: 'small store', size: [2, 1], fill: 1, kinds: ['tool cage', 'linen store', 'paper store', 'lamp store', 'soap store', 'tinned food', 'rope locker', 'cable store'], as: 'storage' },

  // ways, and what belongs to no zone
  corridor: { zone: 'transit', size: [1, 1] },
  atrium: { zone: 'transit', name: 'great hall', size: [1, 3], light: .7 },
  lift: { zone: 'transit', size: [2, 2] },
  stairs: { zone: 'transit', size: [1, 2] },
  ladder: { zone: 'transit', size: [1, 1] },
  station: { zone: 'transit', name: 'tram stop', size: [5, 2] },
  tram: { zone: 'transit', name: 'tram tunnel', size: [1, 1] },
  duct: { zone: 'transit', name: 'air tunnel', size: [4, 1] },
  airwell: { zone: 'transit', name: 'ladder in the air tunnel', size: [1, 1], as: 'ladder' },
  fanroom: { zone: 'transit', name: 'fan room', size: [3, 2] },
  pods: { zone: 'transit', name: 'escape pods', size: [3, 2], as: 'suitroom' },
  airlock: { zone: 'transit', size: [2, 2], as: 'suitroom' },
  service: { zone: 'transit', name: 'service space', size: [1, 1], as: 'shaftroom' }
}
for (const [id, t] of Object.entries(ROOMS)) { t.id = id; t.name ??= id; t.as ??= id }

// What can be chosen: `without` takes something away, `extra` is only there when asked for.
export const FEATURES = {
  school: { name: 'School and nursery', rooms: ['school'] },
  shops: { name: 'Shops and kiosks', rooms: ['shop', 'mall', 'diner'] },
  leisure: { name: 'Cinema, baths, gym, library', rooms: ['cinema', 'pool', 'gym', 'library', 'chapel', 'observation', 'lookout', 'planetarium', 'aquarium', 'drift'] },
  hangar: { name: 'Hangar', rooms: ['dock'] },
  tram: { name: 'Tram (ships of 360 m or more)' },
  tunnels: { name: 'Large air tunnels' },
  replicators: { name: 'Replicators', rooms: ['replicator'] },
  stairs: { name: 'Stairs (without them, ladder wells)' },
  broken: { name: 'Stuck lifts and blocked stairs' },
  leaks: { name: 'Burst water pipes' },
  bilge: { name: 'Water on the lowest deck' },
  faults: { name: 'Power faults' },
  fires: { name: 'Burnt-out rooms', extra: true }                                              // off unless asked for: a fire looks like an accident, and why he was left is not decided
}
export const SOURCES = { air: 'airplant', water: 'treatment', power: 'reactor', coolant: 'coolant', drain: 'treatment', fire: 'treatment', network: 'server' } // drain: used water, sucked back to be cleaned. fire: to the sprinklers and hoses
