// Hull proposals. Metres. x: stern to bow, y: up, z: starboard. Every drawing on the page comes from these numbers.
// body: { at: [[x, yLow, yHigh, halfWidth, zCentre?]...], cut: corner cut 0..1 } or { ring: [x0, x1, rIn, rOut] }, { prism: [[z, y]...], x0, x1 } or axis 'y' for a hull that stands up.
export const KINDS = {
  hollow: ['The great hall', '#e8f1f5', 'The canyon in the middle. Balconies, footbridges and trams, weather and forest inside.'],
  homes: ['Homes', '#f0b46a', 'Cabins, schools, chapels, small gardens. Streets rather than corridors.'],
  town: ['Town centre', '#ff8f7a', 'Shopping arcade, cinema, diners, market, baths. Built around open floors several decks high.'],
  farms: ['Farms and gardens', '#9bd267', 'Food and air for everyone. Two-deck greenhouses, orchards, water.'],
  hangar: ['Hangars', '#6fd3e8', 'Halls where smaller ships dock and are repaired. Great doors, cranes, half-dismantled shuttles.'],
  cargo: ['Cargo and machine halls', '#b9a88c', 'Containers, heavy machinery, spare parts for four hundred years.'],
  engines: ['Reactors and engines', '#ff6b4a', 'Hot, loud, and the reason anything still works.'],
  bridge: ['Bridge and observatory', '#b9a2ff', 'Where they steered, and the largest windows on board.'],
  lift: ['The great lift', '#ffe27a', 'One shaft through every deck, with a platform the size of a room. The way to explore height and depth.'],
  windows: ['Window galleries', '#a9c9ff', 'Long promenades along the hull, looking out into space.'],
  wake: ['You wake here', '#ff3d3d', 'The suspension bay.']
}
const disc = (c, R, lo, hi, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n, x = c - Math.cos(a) * R, w = Math.sin(a) * R, e = Math.min(1, w / R * 1.5), m = (lo + hi) / 2; return [x, m + (lo - m) * (.25 + .75 * e), m + (hi - m) * (.25 + .75 * e), Math.max(2, w)] })
const tube = (x0, x1, r, y, z) => ({ at: [[x0, y - r * .7, y + r * .7, r * .7, z], [x0 + (x1 - x0) * .12, y - r, y + r, r, z], [x1 - (x1 - x0) * .15, y - r, y + r, r, z], [x1, y - r * .5, y + r * .5, r * .5, z]], cut: .55 })
export const SHIPS = [
  { id: 'longhall', name: 'The Long Hall', like: 'Today’s ship, slimmed down and given a real shape', work: 'Small',
    text: 'One long hull with the great hall running through it. Narrow at the bow, heavy at the stern, hangars in the flanks.',
    good: ['Keeps the hall you liked, and most of what is already built', 'Easy to picture, so easy to find your way in', 'Long outer walls: window galleries on both sides'],
    bad: ['The least surprising outline'],
    play: 'You always know which way is bow. The hall is the main road, the lift takes you up and down, and the two ends are the big expeditions.',
    bodies: [{ at: [[0, -78, 84, 120], [70, -112, 112, 185], [520, -122, 128, 226], [1400, -118, 124, 216], [1950, -84, 100, 158], [2260, -40, 62, 84], [2400, -10, 26, 24]], cut: .32 }, ...[[-45, -62], [-45, 62], [50, -62], [50, 62]].map(([y, z]) => tube(-150, 30, 42, y, z)), { at: [[1880, 88, 128, 40], [1980, 88, 134, 44], [2090, 74, 100, 30]], cut: .3 }],
    zones: { hollow: [[430, 1880, -78, 92, -48, 48]], engines: [[30, 400, -92, 96, -160, 160]], hangar: [[450, 800, -106, -14, 58, 212], [450, 640, -106, -40, -210, -58]], cargo: [[660, 860, -106, 20, -206, -58], [430, 860, 10, 90, 58, 200]], farms: [[880, 1240, -108, -8, -200, -58], [880, 1240, -108, -8, 58, 200]], town: [[1000, 1240, 2, 104, -190, -58], [1000, 1240, 2, 104, 58, 190]], homes: [[1260, 1840, -70, 78, -152, -58], [1260, 1840, -70, 78, 58, 152]], bridge: [[1900, 2080, 92, 126, -30, 30], [2110, 2330, -24, 44, -44, 44]], lift: [[1130, 1160, -118, 124, -15, 15]], windows: [[880, 1880, 4, 16, -218, -200], [880, 1880, 4, 16, 200, 218]], wake: [[1290, 1330, 20, 36, 60, 90]] } },
  { id: 'wedge', name: 'The Wedge', like: 'Star Wars: a dagger with a tower on its back', work: 'Medium',
    text: 'Broad at the stern, a blade at the bow. The huge width leaves room for the largest hangars of all, opening downwards.',
    good: ['The strongest silhouette', 'Enormous belly hangars', 'The tower gives a view along the whole hull'],
    bad: ['Looks like a warship more than a home', 'Much of the inside is far from any window'],
    play: 'Danger and scale live in the wide stern. The way to the bow gets narrower and quieter until one corridor is left.',
    bodies: [{ at: [[0, -84, 92, 470], [120, -96, 112, 480], [900, -66, 78, 250], [1500, -28, 34, 86], [1800, -5, 6, 8]], cut: .5 }, { at: [[130, 100, 176, 110], [250, 100, 210, 96], [380, 98, 150, 56]], cut: .3 }, ...[-280, -95, 95, 280].map(z => tube(-120, 20, 50, 4, z))],
    zones: { hollow: [[420, 1180, -52, 64, -48, 48]], engines: [[20, 260, -70, 80, -400, 400]], hangar: [[300, 720, -84, -10, 80, 270], [300, 720, -84, -10, -270, -80]], cargo: [[280, 520, 0, 84, 80, 330], [280, 520, 0, 84, -330, -80]], farms: [[740, 1000, -58, 0, 62, 180], [740, 1000, -58, 0, -180, -62]], town: [[540, 740, 2, 80, 62, 230], [540, 740, 2, 80, -230, -62]], homes: [[760, 1180, 4, 52, 58, 150], [760, 1180, 4, 52, -150, -58]], bridge: [[170, 330, 130, 190, -60, 60], [1400, 1700, -10, 14, -24, 24]], lift: [[270, 300, -84, 190, -15, 15]], windows: [[700, 1500, -4, 8, 84, 100], [700, 1500, -4, 8, -100, -84]], wake: [[800, 840, 12, 28, 60, 90]] } },
  { id: 'twohulls', name: 'Two Hulls', like: 'Star Trek: a dish for the people, a hull for the machines', work: 'Medium',
    text: 'A wide round dish holds the town, homes and gardens. A neck joins it to the working hull with hangars, cargo and reactors.',
    good: ['Two clearly different worlds with one narrow crossing', 'The dish has windows all the way round', 'The neck is a natural turning point in the journey'],
    bad: ['The great hall becomes round and shorter', 'The outline is strongly tied to one famous series'],
    play: 'You learn the friendly dish first. Crossing the neck into the dark working hull is the moment the game changes.',
    bodies: [{ at: disc(1420, 400, 50, 170), cut: .35 }, { at: [[1270, 160, 200, 60], [1420, 160, 214, 90], [1570, 160, 196, 50]], cut: .5 }, { at: [[0, -150, -40, 60], [120, -190, 6, 104], [760, -186, 10, 110], [1080, -130, -30, 50]], cut: .5 }, { at: [[700, -20, 60, 30], [900, -20, 110, 34], [1160, 40, 110, 30]], cut: .2 }, tube(-160, 640, 44, 130, -300), tube(-160, 640, 44, 130, 300), ...[-1, 1].map(k => ({ prism: [[80, -40], [270, 118], [300, 118], [104, -60]].map(([z, y]) => [z * k, y]), x0: 230, x1: 340 }))],
    zones: { hollow: [[1280, 1560, 62, 158, -140, 140]], engines: [[60, 330, -160, -20, -76, 76], [-60, 560, 104, 156, -326, -274], [-60, 560, 104, 156, 274, 326]], hangar: [[350, 660, -170, -70, -90, 90]], cargo: [[350, 700, -60, 0, -80, 80], [680, 940, -140, -50, -60, 60]], farms: [[1180, 1660, 58, 100, -260, -150], [1180, 1660, 58, 100, 150, 260]], town: [[1300, 1540, 106, 164, 150, 290], [1300, 1540, 106, 164, -290, -150]], homes: [[1100, 1260, 66, 156, -180, 180], [1580, 1740, 66, 156, -180, 180]], bridge: [[1360, 1480, 172, 206, -40, 40]], lift: [[930, 960, -120, 108, -15, 15]], windows: [[1330, 1510, 104, 116, 372, 392], [1330, 1510, 104, 116, -392, -372], [1795, 1815, 104, 116, -60, 60]], wake: [[1200, 1240, 90, 106, 60, 90]] } },
  { id: 'tower', name: 'The Tower', like: 'A skyscraper that flies: “up” is the direction of travel', work: 'Large',
    text: 'The decks are stacked like floors, with the engines in the basement. Their push is what keeps your feet on the ground.',
    good: ['The most believable gravity of them all', 'The lift is the heart of the ship', 'A great hall you look down into, a kilometre deep'],
    bad: ['Each deck is small, so less sideways exploring', 'Street layout and hall view have to be rebuilt'],
    play: 'The whole journey is up or down. Below it is hot and dark, above it is quiet, and at the top there is only glass and stars.',
    bodies: [{ axis: 'y', at: [[-720, 60, 60], [-660, 120, 120], [-300, 140, 140], [300, 128, 128], [560, 96, 96], [690, 50, 50], [740, 10, 10]], cut: .38 }, ...[[-60, -60], [-60, 60], [60, -60], [60, 60]].map(([a, b]) => ({ axis: 'y', at: [[-840, 46, 46, a, b], [-690, 30, 30, a, b]], cut: .5 }))],
    zones: { hollow: [[-44, 44, -380, 470, -44, 44]], engines: [[-90, 90, -650, -470, -90, 90]], hangar: [[-125, -50, -380, -250, -90, 90], [50, 125, -380, -300, -90, 90]], cargo: [[-110, 110, -460, -390, -110, 110]], farms: [[-120, 120, -240, -60, -120, -50], [-120, 120, -240, -60, 50, 120]], town: [[-120, -50, -40, 90, -110, 110], [50, 120, -40, 90, -110, 110]], homes: [[-108, 108, 110, 460, -108, -50], [-108, 108, 110, 460, 50, 108]], bridge: [[-40, 40, 590, 700, -40, 40]], lift: [[-15, 15, -660, 690, 46, 72]], windows: [[-126, -116, 0, 460, -60, 60], [116, 126, 0, 460, -60, 60]], wake: [[-20, 20, 130, 146, 60, 90]] } },
  { id: 'rings', name: 'The Rings', like: '2001 and Interstellar: turning wheels on a spine', work: 'Very large',
    text: 'Wheels turn around a long spine to make gravity. Floors curve upwards ahead of you, and the spine is weightless.',
    good: ['The most beautiful idea physically', 'Weightless spine between places with weight', 'Stars turn slowly past every window'],
    bad: ['Floors curve; everything built so far assumes flat ones', 'The great hall has to become the inside of a wheel'],
    play: 'Each wheel is a world of its own. Going between them means floating along the spine.',
    bodies: [{ at: [[0, -60, 60, 60], [80, -80, 80, 80], [300, -70, 70, 70], [360, -34, 34, 34], [1640, -34, 34, 34], [1720, -60, 60, 60], [1880, -40, 40, 40], [1960, -8, 8, 8]], cut: .5 }, ...[[560, 700, 300, 370], [900, 1080, 330, 420], [1300, 1440, 300, 370]].map(q => ({ ring: q })), ...[-34, 34].map(z => tube(-130, 20, 32, 0, z))],
    zones: { hollow: [{ arc: [910, 1070, 336, 414, -40, 220] }], engines: [[20, 290, -60, 60, -60, 60]], hangar: [[1500, 1630, -32, 32, -32, 32]], cargo: [[380, 540, -30, 30, -30, 30], { arc: [570, 690, 306, 364, 180, 350] }], farms: [{ arc: [570, 690, 306, 364, 0, 170] }], town: [{ arc: [910, 1070, 336, 414, 225, 315] }], homes: [{ arc: [1310, 1430, 306, 364, 0, 350] }], bridge: [[1730, 1900, -34, 34, -34, 34]], lift: [[985, 1015, 34, 336, -12, 12], [985, 1015, -336, -34, -12, 12]], windows: [{ arc: [1366, 1376, 364, 370, 0, 359] }], wake: [{ arc: [1320, 1350, 310, 326, 84, 92] }] } }
]
export const TODAY = { bodies: [{ at: [[0, -135, 135, 336], [8016, -135, 135, 336]], cut: 0 }], L: 8016 }
export const PLACES = [
  ['Halls', ['Large hangar with a shuttle under repair', 'Small private docks', 'Container hold with cranes', 'Heavy machinery hall', 'Shipyard for building new craft', 'Water reservoir you can row across']],
  ['Town', ['Shopping arcade', 'Cinema', 'Diners and cafés', 'Market square', 'Swimming baths', 'Theatre', 'Arcade with old game machines', 'Hotel']],
  ['Living', ['Neighbourhoods with front doors and porches', 'School', 'Hospital', 'Town hall', 'Memorial with all the names', 'Zoo or animal deck']],
  ['Views', ['Window promenade along the hull', 'Glass dome observatory', 'Panorama lift on the outside of the hull', 'Walk outside in a suit']]
]
