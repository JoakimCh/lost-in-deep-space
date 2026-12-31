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

// Every kind of room, with what the planner has to know of it: `plan` in its file (src/rooms). What the words mean: docs/notes/new-room.md
export { PLANNED as ROOMS } from '../rooms/index.js'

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
