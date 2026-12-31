// Everything he can carry, each on one line: what it is called, a word about it, what the button in the bag says (none:
// it is not used from there), what it weighs in kilos (LIGHT where nothing stands), and what it gives him: [food, water,
// health]. What else a thing does (warmth, sleep, a cure) is in consume() in game.js, in body.js and in drink.js.
const LIGHT = .3

export const ITEMS = {
  tracker: { name: 'Motion tracker', about: '' },
  tape: { name: 'Tape', about: 'Somebody recorded this' },
  seeds: { name: 'Packet of seeds', about: '' },
  soup: { name: 'Soup', about: 'Hot, and made by you', act: 'Eat', weight: .5, gives: [46, 22, 8] },
  tomato: { name: 'Tomato', about: 'Red all the way round', act: 'Eat', weight: .12, gives: [12, 12, 3] },
  strawberry: { name: 'Strawberry', about: 'Smell it first', act: 'Eat', weight: .05, gives: [9, 8, 4] },
  bean: { name: 'Beans', about: 'Good raw', act: 'Eat', weight: .1, gives: [14, 4, 2] },
  radish: { name: 'Radish', about: 'It bites back', act: 'Eat', weight: .08, gives: [8, 6, 1] },
  fuse: { name: 'Fuse', about: 'Restores a power machine', weight: .3 },
  filter: { name: 'Air filter', about: 'Restores an air scrubber', weight: 1.2 },
  gasket: { name: 'Gasket', about: 'Restores a water pump', weight: .4 },
  coil: { name: 'Heater coil', about: 'Restores a heat exchanger', weight: 1.1 },
  crisp: { name: 'Crispbread', about: 'Packed dry, stayed dry', act: 'Eat', weight: .25, gives: [18, -3, 0] },
  choc: { name: 'Chocolate', about: 'White with age. Still chocolate', act: 'Eat', weight: .1, gives: [15, 0, 2] },
  seds: { name: 'Sedatives', about: 'Stop the shaking for twelve hours. Never with alcohol', act: 'Take', weight: .05 },
  vits: { name: 'Vitamin B1', about: 'For somebody who has been drinking instead of eating', act: 'Take', weight: .1 },
  clothes: { name: 'Clean clothes', about: 'Folded by somebody who cared', act: 'Put on', weight: .8 },
  pills: { name: 'Antibiotics', about: 'For whatever is growing in you', act: 'Take', weight: .1, gives: [0, 0, 0] },
  booze: { name: 'Bottle of spirits', about: 'Made on board. Warms, and more', act: 'Drink', weight: .9,
    gives: [2, 6, 0] },
  can: { name: 'Ration can', about: 'Decades old. Still sealed', act: 'Eat', weight: .4, gives: [32, 4, 0] },
  bottle: { name: 'Water bottle', about: 'Clean enough', act: 'Drink', weight: .8, gives: [0, 40, 0] },
  meds: { name: 'Med kit', about: 'Closes wounds, stops venom', act: 'Use', weight: .9, gives: [0, 0, 60] },
  battery: { name: 'Battery cell', about: 'Fills the lamp, or a tracker', act: 'Load the lamp', weight: .3 },
  drum: { name: 'Drum magazine', about: 'Fifty rounds for the submachine gun. Good for one time', weight: 1.1 },
  rounds: { name: 'Magazine', about: 'For one of the guns' },
  r_colt: { name: 'Rounds, old pistol', about: 'Fat and slow. For that one only', weight: .021 },
  r_beretta: { name: 'Rounds, service pistol', about: 'The guards wore out their pockets with these', weight: .012 },
  r_mac: { name: 'Rounds, machine pistol', about: 'Long magazines, soon gone', weight: .012 },
  r_mp7: { name: 'Rounds, submachine gun', about: 'Thin and sharp. They go through things', weight: .007 },
  pistol: { name: 'Pistol', about: 'Slow and accurate' },
  smg: { name: 'Submachine gun', about: 'Fast, loud and hungry' },
  crowbar: { name: 'Crowbar', about: 'Opens what is stuck. Also breaks things' },
  fish: { name: 'Blind carp', about: 'Raw. A hot plate would help', act: 'Eat raw', weight: .9, gives: [20, 8, -3] },
  grilled: { name: 'Grilled carp', about: 'Better than you remember food', act: 'Eat', weight: .8, gives: [44, 6, 3] },
  rat: { name: 'Rat', about: 'Raw. A hot plate would help', act: 'Eat raw', weight: .3, gives: [16, 3, -9] },
  cooked: { name: 'Roast rat', about: 'Better than it should be', act: 'Eat', weight: .25, gives: [36, 0, 0] },
  algae: { name: 'Algae', about: 'Green, wet and filling', act: 'Eat', weight: .3, gives: [14, 8, 0] }
}

export const nameOf = kind => ITEMS[kind]?.name
export const weightOf = kind => ITEMS[kind]?.weight ?? LIGHT
