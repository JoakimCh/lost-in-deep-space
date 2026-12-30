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
// How many: `once` is one on the whole ship, `per` one for this many people, `every` one for this many cells in each district (not in `but`),
//   `fill` takes what is left over, a higher number more often, but no more than one for `most` people. level: at least one on every deck. from: only on ships with at least this many people.
// Where: likes is atrium, window, inner, stern, bow, stack (above its like on the deck below) or a room to be next to. hull: needs an outer wall.
//   front: so many cells must lie along a corridor. with: rooms that belong to it. inside: opens only onto the room it belongs to. open: no door between.
// What: beds, comfort (0 bunkroom to 4 captain), sleepers (frozen, per cell and deck), wood (rots), damp (how wet it is by its own doing),
//   light (grows things), uses (lines it needs besides air and power), feeds (the line it is the source of), kinds, fire (may have burnt)
export const ROOMS = {
  // command
  bridge: { zone: 'command', size: [4, 3], once: 1, likes: 'bow' },
  comms: { zone: 'command', name: 'radio room', size: [2, 2], once: 1 },
  captain: { zone: 'command', name: "captain's suite", size: [3, 3], once: 1, likes: 'window', with: ['bath'], wood: 1, beds: 1, comfort: 4 },
  bath: { zone: 'command', name: 'private bathroom', size: [2, 1], inside: 1, damp: .35, uses: ['water'], comfort: 4 },
  server: { zone: 'command', name: 'server room', size: [3, 3], per: 700, likes: 'inner', uses: ['coolant'] },
  security: { zone: 'command', size: [3, 2], per: 700, with: ['brig', 'armoury'] },
  armoury: { zone: 'command', size: [2, 2], inside: 1 },
  brig: { zone: 'command', size: [2, 2], inside: 1 },
  briefing: { zone: 'command', name: 'briefing room', size: [3, 2], fill: 1, wood: 1 },
  office: { zone: 'command', size: [2, 1], fill: 1, wood: 1 },

  // living
  mess: { zone: 'living', name: 'mess hall', size: [4, 3], per: 300, likes: 'window', wood: 1, with: ['kitchen'] },
  kitchen: { zone: 'living', size: [3, 2], open: 1, with: ['freezer', 'pantry'], damp: .4, uses: ['water'], fire: 1 },
  freezer: { zone: 'living', size: [2, 1], inside: 1, damp: .3, uses: ['coolant'] },
  pantry: { zone: 'living', size: [2, 1], inside: 1, wood: 1 },
  replicator: { zone: 'living', name: 'replicator room', size: [2, 2], per: 200, likes: 'inner', uses: ['water', 'coolant'] },
  library: { zone: 'living', size: [3, 2], per: 900, from: 200, wood: 1 },
  cinema: { zone: 'living', size: [3, 3], tall: 2, per: 900, from: 300, likes: 'inner' },
  chapel: { zone: 'living', size: [3, 2], per: 900, from: 200, likes: 'window', wood: 1 },
  lounge: { zone: 'living', size: [3, 3], per: 200, likes: 'window', wood: 1 },
  observation: { zone: 'living', name: 'observation lounge', size: [3, 3], tall: 2, hull: 1, once: 1, from: 200, likes: 'window', wood: 1 },
  gym: { zone: 'living', size: [3, 3], per: 500, from: 120, with: ['changing'] },
  changing: { zone: 'living', name: 'changing room', size: [2, 1], inside: 1, damp: .5, uses: ['water'] },
  school: { zone: 'living', size: [3, 3], per: 600, from: 120, with: ['nursery', 'playroom'], likes: 'window', wood: 1 },
  nursery: { zone: 'living', size: [2, 1], wood: 1 },
  playroom: { zone: 'living', size: [2, 2], wood: 1 },
  shop: { zone: 'living', size: [2, 1], per: 90, from: 500, likes: 'atrium', wood: 1, kinds: ['general store', 'clothes shop', 'bakery', 'bar', 'barber', 'tailor', 'bookshop', 'toy shop', 'tool hire', 'plant shop'] },
  washroom: { zone: 'living', size: [2, 1], per: 45, damp: .5, uses: ['water'] },
  laundry: { zone: 'living', size: [2, 1], per: 200, with: ['linen'], damp: .45, uses: ['water'] },
  linen: { zone: 'living', name: 'linen store', size: [1, 1], inside: 1, wood: 1 },
  cabins: { zone: 'living', name: 'family cabin', size: [2, 2], fill: 3, wood: 1, beds: 4, comfort: 2 },
  cabin: { zone: 'living', name: 'crew cabin', size: [2, 1], fill: 2, beds: 2, comfort: 1 },
  bunks: { zone: 'living', name: 'bunkroom', size: [2, 2], beds: 8, comfort: 0 },             // these three are made out of cabins, by rank
  officer: { zone: 'living', name: "officer's cabin", size: [2, 1], wood: 1, beds: 1, comfort: 3 },
  senior: { zone: 'living', name: "senior officer's cabin", size: [2, 2], wood: 1, beds: 1, comfort: 3 },
  wc: { zone: 'living', name: 'toilets', size: [2, 1], every: 135, but: 'living', damp: .35, uses: ['water'] },

  // medical
  sickbay: { zone: 'medical', size: [3, 3], per: 500, with: ['surgery', 'pharmacy', 'quarantine'], uses: ['water'] },
  surgery: { zone: 'medical', size: [2, 1], uses: ['water'] },
  pharmacy: { zone: 'medical', size: [2, 1], inside: 1 },
  quarantine: { zone: 'medical', size: [2, 1], inside: 1 },
  morgue: { zone: 'medical', size: [2, 1], once: 1, likes: 'inner', uses: ['coolant'] },
  lab: { zone: 'medical', name: 'laboratory', size: [3, 2], per: 250, with: ['samples'], uses: ['water'], fire: 1 },
  samples: { zone: 'medical', name: 'sample store', size: [2, 1], inside: 1, uses: ['coolant'] },
  specimens: { zone: 'medical', name: 'specimen tanks', size: [3, 3], per: 700, damp: .5, uses: ['water'] },
  ward: { zone: 'medical', size: [3, 2], fill: 2, most: 60 },
  exam: { zone: 'medical', name: 'examination room', size: [2, 2], fill: 2 },
  doctor: { zone: 'medical', name: "doctor's office", size: [2, 1], fill: 1, most: 90 },
  supplies: { zone: 'medical', name: 'medical supplies', size: [2, 1], fill: 1 },

  // life support
  garden: { zone: 'life', size: [5, 4], tall: 2, per: 180, with: ['algae', 'potting'], likes: 'window', damp: .72, light: 1, uses: ['water'] },
  algae: { zone: 'life', name: 'algae tanks', size: [3, 2], damp: .62, light: 1, uses: ['water'] },
  potting: { zone: 'life', name: 'potting shed', size: [2, 1], inside: 1, damp: .4, wood: 1 },
  treatment: { zone: 'life', name: 'water treatment', size: [3, 3], per: 450, damp: .7, feeds: 'water' },
  tank: { zone: 'life', name: 'water tank', size: [3, 2], per: 350, likes: 'treatment', damp: .5, uses: ['water'] },
  airplant: { zone: 'life', name: 'air plant', size: [3, 3], per: 350, feeds: 'air' },
  recycling: { zone: 'life', size: [3, 2], per: 500, damp: .35, uses: ['water'] },
  filters: { zone: 'life', name: 'filter room', size: [3, 2], fill: 1, most: 120, damp: .3 },
  beds: { zone: 'life', name: 'growing room', size: [3, 2], fill: 2, damp: .55, light: .8, uses: ['water'] },
  drying: { zone: 'life', name: 'drying room', size: [2, 2], fill: 1, wood: 1 },
  seeds: { zone: 'life', name: 'seed store', size: [2, 1], fill: 1, most: 100, wood: 1 },
  valves: { zone: 'life', name: 'valve room', size: [2, 1], fill: 1, damp: .35, uses: ['water'] },

  // engineering
  engines: { zone: 'engineering', name: 'engine room', size: [4, 3], tall: 2, likes: 'stern', with: ['fuel'], uses: ['coolant'], fire: 1 },
  fuel: { zone: 'engineering', name: 'fuel tank', size: [3, 3] },
  reactor: { zone: 'engineering', size: [5, 4], tall: 3, once: 1, likes: 'inner', with: ['control', 'decon'], feeds: 'power', uses: ['coolant'] },
  control: { zone: 'engineering', name: 'reactor control', size: [3, 2] },
  decon: { zone: 'engineering', name: 'decontamination', size: [2, 1], damp: .3, uses: ['water'] },
  coolant: { zone: 'engineering', name: 'coolant plant', size: [3, 3], per: 600, likes: 'reactor', damp: .3, feeds: 'coolant' },
  pumps: { zone: 'engineering', name: 'pump room', size: [3, 2], per: 250, damp: .5, uses: ['water'] },
  switchgear: { zone: 'engineering', size: [3, 2], per: 250, likes: 'inner', fire: 1, uses: ['coolant'] },
  workshop: { zone: 'engineering', size: [3, 3], per: 300, with: ['tools'], fire: 1 },
  tools: { zone: 'engineering', name: 'tool store', size: [2, 1], inside: 1 },
  bots: { zone: 'engineering', name: 'robot bay', size: [3, 2], per: 250, level: 1, front: 3 },
  fire: { zone: 'engineering', name: 'damage control', size: [2, 1], per: 400 },
  machinery: { zone: 'engineering', size: [3, 2], fill: 2 },
  parts: { zone: 'engineering', name: 'parts store', size: [2, 1], fill: 1 },
  janitor: { zone: 'engineering', name: "janitor's closet", size: [1, 1], every: 160, damp: .35, uses: ['water'] },
  waste: { zone: 'engineering', name: 'waste room', size: [2, 1], every: 200, likes: 'stack', damp: .25 },
  vent: { zone: 'engineering', name: 'ventilation room', size: [2, 1], every: 160 },
  heating: { zone: 'engineering', name: 'heating room', size: [2, 1], every: 200, uses: ['water'] },
  closet: { zone: 'engineering', size: [1, 1] },                                               // the odd corners nothing else fits into

  // cargo. He wakes in one of the cryo halls, so no ship is without them
  cryo: { zone: 'cargo', name: 'cryo hall', size: [5, 4], tall: 2, per: 450, likes: 'inner', with: ['revival', 'cryocontrol'], uses: ['coolant'], sleepers: 9 },
  revival: { zone: 'cargo', name: 'revival room', size: [3, 2], damp: .3, uses: ['water'] },
  cryocontrol: { zone: 'cargo', name: 'cryo control', size: [2, 1], inside: 1 },
  hangar: { zone: 'cargo', size: [7, 5], tall: 2, hull: 1, once: 1, likes: 'window', with: ['flight'], fire: 1 },
  flight: { zone: 'cargo', name: 'flight control', size: [2, 1] },
  loading: { zone: 'cargo', name: 'loading bay', size: [5, 4], tall: 2, hull: 1, per: 250, likes: 'window', with: ['bayoffice'] },
  bayoffice: { zone: 'cargo', name: 'cargo office', size: [2, 1], inside: 1, wood: 1 },
  vehicles: { zone: 'cargo', name: 'vehicle bay', size: [4, 3], per: 400, fire: 1 },
  shelter: { zone: 'cargo', name: 'storm shelter', size: [3, 3], per: 450, likes: 'inner' },
  cold: { zone: 'cargo', name: 'cold store', size: [3, 2], per: 200, likes: 'inner', damp: .35, uses: ['coolant'] },
  storage: { zone: 'cargo', size: [3, 3], fill: 2, wood: 1 },
  crates: { zone: 'cargo', name: 'crate store', size: [3, 2], fill: 2, wood: 1 },
  lockers: { zone: 'cargo', size: [2, 1], fill: 1, most: 40 },
  stores: { zone: 'cargo', name: 'small store', size: [2, 1], fill: 1 },

  // ways, and what belongs to no zone
  corridor: { zone: 'transit', size: [1, 1] },
  atrium: { zone: 'transit', name: 'great hall', size: [1, 3], light: .7 },
  lift: { zone: 'transit', size: [2, 2] },
  stairs: { zone: 'transit', size: [1, 2] },
  ladder: { zone: 'transit', size: [1, 1] },
  station: { zone: 'transit', name: 'tram stop', size: [1, 1] },
  tram: { zone: 'transit', name: 'tram tunnel', size: [1, 1] },
  pods: { zone: 'transit', name: 'escape pods', size: [3, 2] },
  airlock: { zone: 'transit', size: [2, 1], inside: 1 },
  suits: { zone: 'transit', name: 'suit room', size: [2, 1] },
  service: { zone: 'transit', name: 'service space', size: [1, 1] }
}
for (const [id, t] of Object.entries(ROOMS)) { t.id = id; t.name ??= id }

// What can be chosen: `without` takes something away, `extra` is only there when asked for.
export const FEATURES = {
  school: { name: 'School and nursery', rooms: ['school'] },
  shops: { name: 'Shops and kiosks', rooms: ['shop'] },
  leisure: { name: 'Cinema, gym, library, chapel', rooms: ['cinema', 'gym', 'library', 'chapel', 'observation'] },
  hangar: { name: 'Hangar', rooms: ['hangar'] },
  tram: { name: 'Tram (ships of 360 m or more)' },
  replicators: { name: 'Replicators', rooms: ['replicator'] },
  stairs: { name: 'Stairs (without them, ladder wells)' },
  broken: { name: 'Stuck lifts and blocked stairs' },
  leaks: { name: 'Burst water pipes' },
  faults: { name: 'Power faults' },
  fires: { name: 'Burnt-out rooms', extra: true }                                              // off unless asked for: a fire looks like an accident, and why he was left is not decided
}
export const SOURCES = { air: 'airplant', water: 'treatment', power: 'reactor', coolant: 'coolant' }
