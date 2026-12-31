// How to play: what one needs to know to get going, and no more. What lives on the ship, and what happened, is for him
// to find out.
// keysOf is also the list under Settings, Controls. A part: [heading, [line, ...]]. A new system that nobody would find
// by himself gets a line here
export const keysOf = touch =>
  touch
    ? [['Walk', 'Low on the left, further out to run'], ['Look', 'Swipe anywhere else'], ['Use something',
      'Tap it, or the hand'], ['Lamp', 'The lamp button'], ['Jump', 'The arrow'], ['Crouch',
      'Hold the arrow. Tap it to stand up'], ['Draw or put away a weapon', 'The weapon button'], ['Aim',
      'Hold the weapon button'], ['Fire, swing', 'One finger turning, a second one above the stick'], ['Reload',
      'Tap the ammunition count'], ['This menu', 'Tap the round map']]
    : [['Walk', 'W A S D'], ['Run', 'Shift'], ['Jump', 'Space'], ['Crouch', 'C'], ['Use what you look at',
      'E or click'], ['Lamp', 'F'], ['Draw or change gun', 'Q or wheel'], ['Fire, swing', 'Click'], ['Raise the sights',
      'Right click'], ['Reload', 'R'], ['Tracker, once you have one', 'T'], ['Bag', 'Tab'], ['Map', 'M'], ['Fullscreen',
      'G']]

const PARTS = touch => [
  ['The idea', [
    'You wake long after everybody else, on a ship with thousands of rooms. There is no right way to go. Look around, keep yourself alive, and see how far you get.',
    'What is on your mind stands under Journal, Today. Those are suggestions, not orders.',
    'The game saves by itself.'
  ]],
  ['Staying alive', ['Bars for food, water, warmth, rest and health only show when one of them matters.',
    'Eat and drink from the Bag. Water also comes from taps and dispensers that still run.',
    'Black water and freezers make you cold. A fire, a hot plate, a warm room or dry clothes help.',
    'Sleep in any bed. It heals you, and it takes hours in which you get hungry.',
    'A med kit heals wounds, pills cure illness. Old food and dirty water can make you ill.',
    'Death is final. The next life begins somewhere else on the ship.']],
  ['Finding your way', ['The map fills in as you explore.',
    'Section plans hang on the walls. Copy one and the outlines of the section are on your map. The names of the rooms only stand on the wall.',
    'Every room is on a deck and in a section, and the signs say which.',
    'Lifts and ladders go up and down. A lift that is stuck stays stuck: look for the stairs.',
    'Chalk, picked in the Bag, leaves a mark on a wall.']],
  ['Light and power', ['Your flashlight runs on batteries. Turn it off where there is light.',
    'Where it is dark, look for the junction box on the corridor wall. It says what failed and where. A fuse there brings the lights back for good.',
    'Four machines keep the ship going: power, air, water and heat. How they are doing stands under Journal, Today. Each needs its own kind of spare part.']],
  ['Things', ['Almost everything can be used, opened, searched or read. Look at it, and what you can do shows up.',
    'Drawers, lockers and shelves are worth opening.',
    'What you carry has a weight. Over 14 kilos you walk slower, over 22 nothing more goes in. Put things down from the Bag, they stay where you left them.']],
  ['Danger', ['Not everything on board is harmless. Listen before you go in, and look at what is lying around.',
    'Light, running and shots draw attention. Crouch, switch off the lamp, or hide: in a locker, under a bunk, in a small hatch.',
    'You can carry a crowbar, a pistol and one bigger gun. Every gun takes its own rounds. When all of them are empty, the crowbar is not.',
    touch
      ? 'With a weapon out, turn with one finger. A second one above the stick fires or strikes.'
      : 'Aiming steadies the gun. So does crouching.']]
]

export const helpPage = ($, fold, touch) =>
  $('div', { className: 'help' },
    fold('Controls', true, '', $('div', { className: 'ctl' }, ...keysOf(touch).map(([name, key]) =>
      $('div', {}, $('span', {}, name), $('span', {}, key))
    ))), ...PARTS(touch).map(([name, lines], i) =>
      fold(name, !i, '', $('div', { style: 'max-width:66ch' }, ...lines.map(line =>
        $('p', {}, line)
      )))
    ))
