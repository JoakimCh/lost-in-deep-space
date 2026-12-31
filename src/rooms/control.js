export default {
  sign: 'CONTROL', group: 'tech', letter: 'C', notes: 'think',
  plan: { name: 'reactor control', zone: 'engineering', size: [3, 2], glass: .8, dry: 1 },
  floor: 'PANEL', walls: 'PANEL', lamps: ['green', 'cold', 'red'],
  lining: { moulded: 3, slats: 2, metal: 2 },
  wall: { console: 6, rack: 3, terminal: 1 },
  centre: { holo: 1 },
  behind: 'tech',
  screens: { ship: 5, trend: 3, dump: 2 },
  loot: { fuse: 1, note: 2, battery: 1, choc: 1, crisp: .7 },
  tapes: 1, bobble: 1, tracker: 1,
  sight: 4, worth: 1, common: 1, pages: [1],
  sorts: {
    bridge: { plan: { zone: 'command', vital: 1, size: [5, 3], once: 1, likes: 'bow' } },
    comms: { plan: { name: 'radio room', zone: 'command', size: [2, 2], once: 1, glass: .5, dry: 1, quiet: 1 }, wall: { rack: 4, console: 5, terminal: 1 }, mid: null, centre: { rack: 1 } },
    plotting: { plan: { name: 'chart room', zone: 'command', size: [3, 2], fill: 1, most: 400 }, wall: { drawings: 5, console: 2, terminal: 1.4, filing: 1 } },
    gauges: { plan: { name: 'gauge room', zone: 'engineering', size: [2, 2], fill: 1, most: 250 }, wall: { console: 3, pipes: 5, terminal: 1.4, planner: 1 }, mid: null },
    cryocontrol: { plan: { name: 'cryo control', zone: 'cargo', size: [2, 1], inside: 1, glass: .8, dry: 1 } },
    flight: { plan: { name: 'flight control', zone: 'cargo', size: [2, 1], glass: .8 } }
  }
}
