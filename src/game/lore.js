import { secX, secZ } from '../ship/core.js'
import { layout, roomAt } from '../ship/layout.js'
import { sectionName } from '../ship/plan.js'
import { NOTES } from './notes.js'
import { FIRST, LAST } from '../ship/names.js'
import { diceFor } from '../lib/chance.js'
import { KINDS, each } from '../rooms/index.js'

const OLD = [
  'Deck seals at the aft end are holding, but I can hear them. Metal should not breathe. I have stopped mentioning it at the briefings, because there are no more briefings.',
  'The gardens were meant to stay in the trays. Dr. {n} says they still are, in a sense. The trays are just bigger now.',
  'If you find this: the tap on the utility side runs clean for the first ten seconds after a gasket change. After that, boil it.',
  "Counted the rats by the galley again. Two hundred and six. They have a kind of queue. I am fairly sure they know the cook's shift.",
  'We voted. Forty stayed awake, the rest went under. I drew awake. I keep telling people that I volunteered.',
  'The lights in the atrium came on by themselves today, all of them. All of us stood on the walkway and looked up like children. Then it went out and {n} started crying and could not say why.',
  'Moss is good insulation. Do not let maintenance strip it from the heat runs. It is doing their job.',
  "My daughter's drawing was still on the wall of 12-C. The mould has grown around it, not over it. I have no explanation. I moved my bunk in there.",
  "The cats came from the officers' deck. Nobody ever admitted to bringing them aboard. Eleven generations now, and they still sit outside the captain's door at six.",
  'Fuse, filter, gasket, coil. Four things. Keep four things working and the ship keeps you. I have scratched it into every door I pass.',
  'Someone has been watering the plants on this deck. It is not me.',
  'I went all the way down. There are still lights there. I did not go to them. I want to write that I was being careful.',
  'You can eat the pale caps. You cannot eat the ones that glow. {n} learned this for all of us.',
  'Long-range is dead, short-range is dead, but the carrier tone is still up. Something is keeping it up. A tone means: I am here. That is all it means.',
  'Year 61, or so. I shaved today. I wanted to see who it was.',
  'There is a lookout at the hull on most decks. Stand in the middle of one with your lamp off and wait. It takes about four minutes before you can see how big it is.',
  'Do not cut the red vines by the reactor hall. They are warm. The wall behind them is not there any more.',
  'I have started leaving a cup out. It is stupid. But this morning it was washed.',
  'The ring stopped turning on a Tuesday. We heard it for a week, slowing down.',
  'The caretakers still do their rounds on some decks. They mop around you. {n} says they only keep the places they can still get to, and the list is getting shorter.',
  'Do not take the wet corridor. The signs there are right, but the floor is not. I lost a boot and I did not go back for it.',
  'Fused the district board on our level and every lamp in it came on at once. We had forgotten the walls were yellow.',
  'The streets run straight and the ladders are at the crossings. If you are lost, walk until you find a street. That is the whole trick.',
  'Trams still run. Nobody has worked the depot since year 40. I ride them end to end when I cannot sleep.',
  'If the shells are whole, walk softly. If they are open, count them, and then count the ways out.',
  'They cannot do doors. Whoever designed these doors saved more of us than the armoury ever did.',
  'We thought it came in with the grain. {n} thought it was the grain.',
  'The big one lays by the wall furthest from the lamp. Kill her first. The small ones only know what she knows.',
  'Twelve rounds, eleven of them. I closed the door and said it was a tie.',
  'I still get up for first watch and make the bed. Nobody calls it any more. It helps to be late for something.',
  'Pod 6 opened from the inside. The log says it was never occupied.',
  'To whoever takes my bunk: the third panel from the door is loose, and it is a good place for the things you do not want to look at.'
]

const ALL = Object.entries(NOTES).flatMap(([key, section]) => section.map(value => [key, value])).concat(
  OLD.map(value => ['any', value])
)

const HINT = ['Last login: 00:47 ago   user: ----', 'Last login: 6 days ago   user: maint',
  'Last login: 3 hours ago   user: ----', 'Last login: 112 years ago   user: {n}',
  'Last login: 91 years ago   user: {n}', 'Last login: 104 years ago   user: {n}',
  'Last login: 88 years ago   user: {n}']

export const person = dice => dice.pick(FIRST) + ' ' + dice.pick(LAST)

// The next note he has not read: used holds the numbers already read. What fits the room comes first, and nothing
// repeats before everything has been read.
export function note(seed, used = [], type = '') {
  const dice = diceFor('diary', seed)
  const who = person(dice)
  const year = dice.whole(38, 97)
  const had = new Set(used)
  const left = ALL.map((_, i) => i).filter(i => !had.has(i))
  const near = left.filter(i => ALL[i][0] === KINDS[type]?.notes)
  const any = left.filter(i => ALL[i][0] === 'any')
  const number = near.length && dice.chance(.75)
    ? dice.pick(near)
    : any.length
    ? dice.pick(any)
    : left.length
    ? dice.pick(left)
    : dice.whole(0, ALL.length - 1)
  return { who, year, number, text: ALL[number][1].replace(/\{n\}/g, person(dice)) }
}

export const lastLogin = seed => {
  const dice = diceFor('last login', seed)
  return dice.pick(HINT).replace('{n}', person(dice).toLowerCase().replace(' ', '.'))
}

const letterDice = each('letter')

export function map(room, pos) { // the section he is in
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const section = layout(sx, room.cy, sz)
  const out = []
  const rooms = section.rooms
  const x0 = Math.min(...rooms.map(room => room.cx))
  const x1 = Math.max(...rooms.map(room => room.cx + room.width))
  const z0 = Math.min(...rooms.map(room => room.cz))
  const z1 = Math.max(...rooms.map(room => room.cz + room.depth))
  const cellX = Math.floor(pos[0] / 4)
  const cellZ = Math.floor(pos[2] / 4)
  for (let z = z0; z < z1; z++) {
    let text = '  '
    for (let x = x0; x < x1; x++) {
      const nearRoom = roomAt(x, room.cy, z)
      text += (x === cellX && z === cellZ
        ? '@'
        : !nearRoom || !rooms.includes(nearRoom)
        ? nearRoom && nearRoom.cy < room.cy ? 'H' : ' '
        : letterDice[nearRoom.type] || '?') +
        ' '
    }
    out.push(text)
  }
  return [`FRAME ${x0}  DECK ${room.cy}  ROW ${sz}   ${sectionName(sx, room.cy, sz)}`, '', ...out, '',
    '. corridor  # ladder  U/E machines  G/K food', 'M medical   q bunks   O window      H hall   T tram   ! armoury',
    'Your position: @']
}

// Shown in this order over the whole game, whichever hideout they hang in.
export const DRAWINGS = [
  'The ship from outside, drawn by someone who has never seen it from outside. One window is coloured in.',
  'Rats, mostly. Each of them has a name under it.',
  'A corridor with a small figure in it, holding a light. The figure is drawn from behind.',
  'A cat, asleep. The same cat, older. The same cat, older.',
  'A plan of this deck, better than yours. Your pod is marked with a circle.',
  'Someone asleep behind glass, drawn over and over. The hair is like yours. The oldest page is yellow.',
  'Two figures and two lights, at either end of a very long line.',
  'An empty page, pinned up carefully. The tape is new.'
]

// Things to look at in the rooms that do not belong. Read in order, then around again.
export const LOOKS = {
  // furniture written in a room's own file
  ...Object.fromEntries(
    Object.values(KINDS).flatMap(key => Object.entries(key.pieces || {})).filter(([, pages]) => pages.look).map((
      [name, pages]
    ) => [name, pages.look.slice(1)])
  ),
  gunboard: [
    'An outline is painted for every gun, so that anyone could see at a glance which were out. Nearly all of them are out.',
    'The ones that still hang here have no firing pin. The red tags say WAITING FOR PARTS.',
    'Somebody has dusted the board, but not the guns.'
  ],
  tramdrive: [
    'No lever, no wheel. A pane of dark glass that wakes when you lean over it, and shows you a line with a dot on it.',
    'It has never needed anybody. There is a shallow dent in the edge of the desk all the same, where people have leaned to look out.',
    'Somebody has written “good girl” on the glass with a finger. It only shows from the side.'
  ],
  tramseat: [
    'The shell is one piece, wall and seat together. The cloth is worn pale in the shape of a very great many people looking the same way.',
    'You sit down. From here you see what the seat was put here for.'
  ],
  globe: [
    'The paint has been rubbed off one small patch of coast by many fingers. Everybody pointed at the same place.',
    'You give it a push. It still turns, and it takes its time stopping.',
    'On the foot, in a child’s hand: WE ARE NOT ON THIS ONE.'
  ],
  boat: ['A boat, with a name painted on it: SOMEDAY. The oars have never been wet.',
    'You knock on the hull. It gives back a wide, patient sound.',
    'Somebody comes and oils the rowlocks. The oil is not old.'],
  skis: ['Forty pairs, waxed every winter, by a calendar that has never had a winter in it.',
    'There is a manual. Page one: SNOW IS WATER THAT HAS DECIDED TO WAIT.',
    'One pair is worn along the edges. There is nowhere on board to have done that.'],
  swing: [
    'You sit. The chains take your weight and say so. You push off once, with one foot, and that is enough for a good while.',
    'Someone put this one together early. The other eleven are still in their crates.',
    'You swing until it stops by itself.'
  ],
  bikes: ['Bicycles, in every size a person comes in. All the tyres are flat but one.',
    'You turn a pedal by hand and watch the wheel go round, and round.',
    'The smallest has a card tied to it: FOR WHOEVER IS SIX WHEN WE GET THERE.'],
  kites: ['Paper and cloth and a mile of string. No wind has ever touched them.',
    'You blow on one. It lifts a little. It knows what it is for.',
    'On one of them a child has written: LET GO OF ME.'],
  barrow: ['Good, plain wheelbarrows, for moving a world from one place to another.',
    'In the bottom of one, dry earth, and the print of a small hand.',
    'You lift the handles. It is lighter than you expected. It wants to go somewhere.'],
  drum: [
    'A garden rolled into a drum. It stopped with half of it upside down. The plants up there grew toward the floor for a while, then thought better of it.',
    'You lean on it. It gives a finger’s width and rolls back. It would still turn, if it had power.',
    'Lettuce, once. Some of it still is.'
  ],
  drumon: [
    'It goes round once a minute. Every plant in it spends half its life upside down and none of them has noticed.',
    'You follow one leaf with your eyes, all the way over the top and down again. That was a minute well spent.',
    'The motor ticks. Water drips from the top row onto the bottom one, and later the other way about.'
  ],
  beans: ['Beans, still climbing. They ran out of wire long ago and are holding on to each other.',
    'You tuck a loose shoot back behind its wire. It takes hold of your finger first.',
    'There is a card on the end of the bed. The name of the bean, a date, and then in another hand: Good year.'],
  tomato: ['Tomatoes, on strings that somebody tied with great patience. The knots are all the same.',
    'You rub a leaf and smell your fingers. That is a smell you had forgotten.',
    'The lowest ones have fallen and come up again as new plants.'],
  wheat: ['Wheat, under lamps. It has sown itself so many times that it no longer stands in rows.',
    'You run your hand over the tops. It makes the sound you hoped it would.',
    'Enough for perhaps six loaves. Somebody has worked it out in pencil on the edge of the box.'],
  citrus: ['A lemon tree in a barrel. The barrel has given up. The tree has not.',
    'You scratch the skin of one with your nail and stand there a while, breathing in.',
    'Every tree has a name on a tin tag. This one is called Aunt.'],
  herbs: ['Thyme, mint, and something you cannot place. The mint is winning.',
    'You break off a leaf and chew it. Your whole head wakes up.',
    'The labels have faded. Whoever worked here did not need them.'],
  flowers: ['Flowers. Nobody can eat them. Somebody gave them a whole room all the same.',
    'You count the colours, lose your place, and are glad to begin again.',
    'A pair of scissors on a hook, and a list of names with dates. Birthdays.'],
  seedlings: ['Rows of small green things, all leaning toward the lamp.',
    'You turn one of the trays round. By tomorrow they will all be leaning back.',
    'One tray has nothing in it but a card: GIVE IT ANOTHER WEEK.'],
  mushroombed: ['They like it here. Dark, damp, and nobody to disturb them.',
    'You touch a cap. It is cold, and softer than you thought.',
    'A sign on the shelf says which ones are for eating. The mushrooms have moved since.'],
  berries: ['Strawberries, hanging over the edge as if they wanted to see who came in.',
    'You find a red one under a leaf. It is small and tastes of a good deal more than its size.',
    'Runners everywhere. They have started on the next gutter.'],
  lettuce: ['Lettuce in pipes. The water still finds its way down through every one of them.',
    'You put your ear to the pipe. A small stream, going home.',
    'Somebody numbered the holes in pencil, up to two hundred and twelve.'],
  washing: ['Dry. It has been dry for longer than it was ever worn.',
    'One sock. You look for the other one for longer than you would admit.',
    'A shirt your size. You hold it up, and put the pegs back exactly where they were.'],
  wishes: ['‘A window seat.’ The one behind it is five years older, in the same hand: ‘A window seat, please.’',
    '‘That she says yes.’ And tied to the same twig, on the back of a ration card: ‘He never asked. I did.’',
    '‘To see a horse.’ Somebody has drawn one underneath, to be helpful.',
    '‘Let my bread rise.’ ‘Let my brother snore less.’ ‘Nothing this year, thank you. I have what I need.’',
    'One is quite blank. It has been hung with as much care as the others.'],
  leak: ['Nearly full. It has a ring round the inside for every time somebody let it get that far.',
    'You move it a hand’s breadth to the left. Better.', 'One drop, and you catch yourself waiting for the next.',
    'The water is clear. Somebody has rinsed it out, and put it back exactly here.',
    'Tape on the side, in pencil: MONDAYS: ANNA. OTHER DAYS: WHOEVER HEARS IT.'],
  eyechart: ['You can read all of it. You read the bottom line twice, to be certain.', 'E. That one everybody gets.',
    'On the bottom line somebody has made a small cross in pencil under the letter they always missed.'],
  plates: [
    'Names, in brass, each with two dates. You do the sums. Eighty-one. Ninety. Eighty-eight. Good long lives, most of them.',
    'The last two rows are empty plates. Somebody polished those too.',
    'You look for one you know. You are not sure which name you would be looking for.'
  ],
  holoship: ['The whole ship, as long as your arm. An orange speck near the middle. It moves when you move.',
    'You put your hand through it. For a moment every deck of it runs over your knuckles.',
    'From out there it looks like something that knows where it is going.'],
  aquarium: [
    'They come to the glass and look you over, and then they go back to what they were doing, which is going round.',
    'A tube in the lid clicks. A pinch of something falls. So that is who feeds them.',
    'The two big ones never hurry. They were on the first list of passengers, under F.',
    'You put a finger on the glass. One of them puts its mouth there, on the other side.',
    'No current, no weather, no other side. They do not seem to have been told either.'
  ],
  filters: ['Every frame has a date pencilled on it, and a name. The last eleven are the same name.',
    'You wipe a finger down the paper. White underneath. Somebody kept this up for a very long time.'],
  tarp: ['You lift a corner. A child’s bed, taken apart and tied together, with the screws in a bag.',
    'You lift a corner. Chairs, stacked, all of them the same. Enough for a wedding.',
    'You lift a corner, and put it back. It is only somebody’s furniture.',
    'You lift a corner. Boxes, and on every box the same word: LATER.'],
  liftcard: [
    'INSPECTED, it says, and a date, and a name, forty-one times. The handwriting changes nine times on the way down.',
    'The same careful signature for twenty-six years, and then a younger one, trying to look like it.',
    'The last line has a date and no name.'
  ],
  aquadead: ['A small lighthouse stands in the sand among the stones. It is the only one for a very long way.',
    'Dry. The sand still lies the way the last of the water left it.',
    'You put your lamp against the glass and see through to the other side of the room. Nothing moves in between.',
    'The label still says how many there were. Somebody has corrected the number twice, upwards.'],
  aquaseat: ['You sit. After a while you are breathing at the speed they swim.',
    'The bench is worn in one place only: right in the middle.'],
  tread: ['The belt gives under your feet and begins to move by itself. Forward to run, back to step off.'],
  poolhome: ['The best bedroom on the ship: high ceiling, good echo, and nobody can come up behind you.',
    'On the lamp it says DEEP END in pen.',
    'The bed is made. The books are in the order they were read, the last one at the top with a ticket halfway through.'],
  poollit: ['It has been cleaned. Every day, by something that never learned that nobody was coming.',
    'The light makes slow nets over the tiles. You could watch that for a year. Perhaps somebody did.',
    'A sign on the edge: NO RUNNING. You feel seen.'],
  pooldark: ['Still, black, and exactly as deep as it says. You keep telling yourself that.',
    'You put a hand in. Not warm, not cold. The ring goes out to the far side, and you wait for it to come back.'],
  holoway: ['A line that starts at one light and ends at another. The orange point is most of the way along.',
    'You try to find where you were born on it. It was not anywhere. It was between.'],
  holosky: ['Stars, the near ones. Somebody has given them names in a child’s spelling.',
    'You blow at it. The stars do not mind.', 'Three rings, for three hundred years. You count them twice.'],
  holooff: ['A table for looking at something that is not there. You look at it anyway.',
    'Cold, and very smooth. Somebody has used it for coffee: four pale rings.'],
  deadfan: ['Still. You push one blade, and it goes round once, out of habit.',
    'Without it you can hear how large the room is.', 'Dust on every blade, the same thickness on each.'],
  handler: ['Every breath you have had today has been through this box.',
    'A card behind the glass: FILTERS CHANGED. The date is last week. The handwriting is not handwriting.',
    'It hums a note, and after a while you notice that you are humming it too.'],
  hatch: ['Knee high, and warm to the touch. Something inside is charging.',
    'Two worn tracks lead up to it. They are deeper than they should be after a few years.',
    'You knock. After a moment something knocks back, twice, politely.',
    'The shutter is clean. Everything the robots use for themselves is clean.'],
  dock: ['Numbered from the left. Number two has a cushion of dust, and no robot.',
    'A row of small lamps, each breathing at its own pace.',
    'The contacts are polished bright by thousands of evenings.'],
  botparts: ['Every part has its outline on the wall behind it, so that a missing one is missed.',
    'Wheels, brushes, lids. Everything worn has been worn down evenly.',
    'The labels are in three different hands. The parts are all from the same mould.'],
  mending: ['It lies on its side with its lid off. Nothing in there looks broken to you.',
    'Two screws lie in a row, in the order they came out.',
    'The table is just the right height for something without knees.'],
  deadbot: ['It was on its way home. Four more metres.', 'Somebody has folded a cloth and put it under its head.',
    'The battery is flat. The brushes are worn down to the wood.',
    'You set one of its feet straight. It does not matter. You do it anyway.'],
  menu: ['You read it twice. Your stomach answers.',
    'Under the last line, in chalk: seconds after seven, if you are nice.',
    'You push a tray along the rail to the end. It is just as satisfying as you remember.'],
  teams: ['The upper deck choir. The upper deck choir, a year older. Two of them are holding hands in every one.',
    'A football team, eleven people and a dog. The dog has the ball.',
    'In the back row somebody has moved. A head with no face on it. It is only that they moved.'],
  cake: ['Three pieces are gone. The rest has gone as hard as a brick, and kept its cherries.',
    'No name on it. Just the shape where a name was, and a finger that could not wait.',
    'You sing it, quietly, for whoever it was. You leave a gap for the name.'],
  cubbies: ['The hooks are at the height of your hip.',
    'One of the boots has a smaller boot inside it. Somebody was going to grow into them.',
    'You read the names out loud, like a register. Nobody says yes.'],
  nature: ['Beans in jars, each with a name. One of them has gone up the wall and along the pipe and out of the room.',
    'A label in crooked letters: a stone from outside. It is a piece of slag. You would have written the same.',
    'You water the beans.'],
  gallery: ['Houses. All of them have a sun. None of the ones who drew them had ever seen a house.',
    'The ship, from the outside, with a face in every window.',
    'A family of three, and to the left, not quite finished, a fourth.'],
  madeboat: [
    'A rowing boat, planked by eye. The nearest water it could float on is a long way from here. Somebody was going to carry it.',
    'You run a hand along the ribs. Not one of them is quite like the next, and all of them are right.',
    'Under the seat, in pencil: room for three, if she sits still.'
  ],
  horse: [
    'It was going to go round and up and down. One half is painted. The other half is waiting for a second coat, and for somebody.',
    'The saddle is worn already. The work had to be tested.',
    'You turn its head a little towards the door.'
  ],
  lathe: ['A table leg. Three others lie finished underneath, and one more in case.',
    'The shavings still smell of a tree that somebody knew by name.',
    'You take your sleeve out of the way without thinking about it. So you have done this before.'],
  darkroom: ['A corridor, a cat, somebody laughing at whoever held the camera. All of them dry, long since.',
    'The picture in the tray never got any further. You wait a little, in case.',
    'You look for your own face among them. You are not sure you would know it.'],
  lost: ['Single gloves, single shoes. The other halves are out there somewhere, being the found ones.',
    'The tag on the rabbit says: still waiting. It has been written over many times, each time darker.',
    'You go through the spectacles. The third pair makes the room very sharp, for a moment.'],
  arrival: [
    'Packed for the day they got there. The tape has been opened and closed, opened and closed, to see that it was all still in order.',
    'The letters have been painted over by one hand after another. The last coat is not very old, for a last coat.',
    'You blow one of the whistles, only a little. Then you put it back and close the lid.'
  ],
  cooler: ['Whoever stood here talked about nothing, every day, for years. It must have been wonderful.',
    'You press the blue one. It thinks about it, and gives you a drop.', 'One bubble goes up. It takes its time.'],
  mosaic: ['A whale and her calf, one small tile after another. None of the people who laid it had seen a whale.',
    'Some of the sea has fallen down. What is left is still going the same way.',
    'Up close it is only squares. You take six steps back, and she turns her eye on you again.'],
  mops: ['Six mops, one war. You can tell who won.', 'One handle has been sanded smooth and signed.',
    'You put the bucket back under the drip. There was a ring on the floor to say where it went.'],
  linen: ['Sheets, folded by somebody who cared about corners.',
    'You press your face into the top one. Soap. Still, a little.',
    'The bottom shelf is all blankets for very small beds.'],
  tins: ['Every colour has a name. Harbour. Tuesday. Not Quite Orange.',
    'The lid of one says: for the nursery, if we ever agree.', 'You shake a tin. Solid. You could build with it.'],
  fort: ['The lantern is lit. The pages are drawings of a map, and the map is of this corridor, with a dragon in it.',
    'Too small for you. You get in as far as the shoulders. It is a good place.',
    'Rules of the tent: no grown-ups, no shouting, everybody gets a turn with the lantern.'],
  still: ['Potatoes in, courage out. The recipe on the wall ends with the words: do not let Halvard stir.',
    'You smell the coil. Your eyes water. It would still run a small engine.',
    'A tally in chalk behind the pot. Somebody was very popular.'],
  cranes: ['Paper birds, a few hundred. Each has a name on the inside of its wing.',
    'You open the door slowly now. They all turn a little when the air moves.',
    'There is a stack of paper left, cut square. You fold one. It takes you four tries. You hang it with the others.'],
  mushrooms: ['The wood is wet. You touch it again to be sure. It is wet all the way along.',
    'Cut clean, with a knife, not long ago. Or is that how they grow.',
    'A little warmer in here than outside. It smells of rain.'],
  tub: ['Dry. A ring of grey, and one hair, very long.',
    'You could fit in it. You think about hot water for longer than is good for you.',
    'Somebody scratched a line under the rim, and the words: this full and no fuller.'],
  tubwet: ['The water is cold and perfectly still. You do not remember hearing a drip.',
    'You put a finger in. The ring goes out to the edge and comes back.',
    'Something at the bottom. A spoon. You leave it where it is.'],
  tubgreen: ['Someone filled the bath with earth. It may be the best garden on this deck.',
    'The tap has been left open just enough.', 'There is a wooden label in one corner. It only says: try.'],
  glass: ['There you are.', 'A note stuck to the glass: you look fine, now go.',
    'You wipe a round patch with your sleeve. Older than you thought. Or it is the light.'],
  painter: ['The sea. Not a bad sea. The horizon has been painted over and over, a little higher each time.',
    'All of them are the same bay. You wonder if it is a real one.',
    'On the back of a canvas: from memory. And under that: from her memory.'],
  moths: ['Each has a deck number where the country should be. They came along in the flour, and stayed.',
    'The last one is dated eleven years after all the others.',
    'One pin has nothing on it. The label says: let this one go.'],
  strings: ['You run a thumb across the strings. Two of them still agree with each other.',
    'Under the strings, in pencil: do not lend to Halvard.', 'You hold it for a while. It still remembers being held.'],
  boats: ['Little sailing boats. Whoever built them had never seen one move.',
    'You blow at a sail. The whole boat leans, just as it should.',
    'A name on each stern, very small. They are all the same name.'],
  radio: ['Built out of spoons, lamp wire and patience. It still warms up when there is power.',
    'The notes on the wall are times and numbers. Beside most of them: nothing. Beside one: maybe.',
    'You put on the headphones. The ship, breathing. That is all it ever caught.'],
  wool: ['It goes off the chair, over the floor and round behind the basket. Somebody just never wanted to finish.',
    'You measure it out in steps. Nine of them.',
    'You wind the end of it round your neck for a moment. Then you put it back, the way it lay.'],
  nursery: ['The thing above it is still turning. There is always a little draught.',
    'A bear, sat up so that it can see the door.',
    'Someone has carved a small mark in the rail for every month. There are eleven, and then the cot was too small.'],
  windowsill: ['Nobody has watered these for a very long time. Some of them did not take any notice.',
    'You turn a pot a little, so that the other side gets its share of the light.',
    'There is a list tucked between two pots: who drinks much, who drinks little, and who only wants to be talked to.'],
  stars: ['No window in here, so somebody painted the sky at the right distance for the telescope.',
    'You look through it. A brush hair, stuck in the paint, as big as a tree.',
    'You have looked at the real one. This has fewer stars in it, but all of them have names.'],
  pictures: ['A man, a woman, a field. The field is a carpet.',
    'Three people squinting into a lamp, pretending it is the sun.',
    'You straighten one of them. They all look a bit more surprised now.'],
  bar: ['Every bottle has a pencil line at the level it was left at. Somebody was keeping an eye on somebody.',
    'You sniff at one. It has turned into something you could clean a gun with.',
    'You take down a glass, wipe it, and put it back the right way up.'],
  telly: ['You see yourself in the glass, very small, with a lamp.',
    'You turn the knob all the way round. Every channel has a click of its own.',
    'The seat opposite has been worn to the shape of one person.'],
  tellyon: ['The same programme on every channel: how the ship is feeling.',
    'You watch for a while. The middle line dips, and somewhere behind the wall something starts up.',
    'It has been on all this time, for nobody. You leave it on.'],
  bowl: ['Goldfish. Their great great grandparents were bought for a birthday.',
    'They come to the glass where your face is. Something feeds them. Perhaps it is only the algae.',
    'Up and down between the weeds. They seem to be all right.'],
  bowldead: ['Green water, white gravel. Nobody home.', 'There is a small castle down there, under the weed.',
    'You tap the glass, out of manners.'],
  xray: ['Somebody’s hand. Somebody’s ribs. A date, and the word “fine”.',
    'You hold your own hand up next to the film. Yours looks much the same.',
    'There is a name on each of them, along the edge, in white ink. You read them aloud. It seems right.'],
  bones: ['It has a hat hook screwed into the top of its head. Of course somebody put a hat on it, once.',
    'You shake its hand. The whole arm comes along, politely.',
    'It has been turned to face the door since you were here. Or it turned in the draught.'],
  scales: ['You step on. Four kilos fewer than on your papers.',
    'You step on again, with your boots off. It makes no difference to anybody but you.',
    'The weight slides, trembles, and settles. You are still here, and it can be measured.'],
  surgery: ['The tray is laid out from left to right in the order they would be needed. The first place is empty.',
    'The straps are undone. Whoever lay here got up.',
    'You look into the lamp from below, as one would. You get up again quickly.'],
  cards: ['Four hands, dealt. One of them has been turned over: three red, two black, nothing at all.',
    'You look at all four. The one by the door would have won.',
    'There is a slip under the biggest pile. It says: I owe you one garden.'],
  patience: ['A game of patience, laid out and left. It would have come out in four moves.',
    'You make one move: the red seven onto the black eight. Somebody has to.',
    'Another card has been turned since you were here. Or you turned it.'],
  boiler: ['Somebody has chalked a face on the door, long ago. It is smiling.',
    'You hold your hand near the iron. You cannot decide.', 'It ticks, once, the way iron does when it cools.'],
  signout: ['Names, times out, times back. On the last page nobody has filled in the right-hand column.',
    'The same signature eleven nights running. Then a different hand, and a different gun.',
    'Out: one pistol. Reason for issue: “noise”.'],
  telegraph: ['The pointer stands at FULL AHEAD. Nobody has rung down a change since.',
    'You lay a hand on the lever. It would move. You leave it where it is.',
    'FULL AHEAD. Below the word, the enamel is worn through to brass.'],
  hum: ['You feel it in your teeth before you hear it.',
    'Three white horns and a hum in B flat. You catch yourself humming along.'],
  blower: ['You put your ear to it. Far up in the pipe, somebody else’s air is moving.',
    'A paper streamer is tied to the grille, to show whether it runs.'],
  bench: ['', 'Somebody has carved a heart into the wood, and somebody else has carefully sanded it out.',
    'From here you can hear the whole corridor.'],
  shoes: ['Neatly in pairs, toes to the wall. They went in, and that is all the shoes can tell you.',
    'You put one of the small ones straight.',
    'Your own feet are bare. You try a pair. They are too big, so you put them back.'],
  trike: [
    'It still rolls. One pedal squeaks. The sound goes a long way down the corridor and does not quite come back.',
    'There is a number painted on it: 7. So there were at least six others.',
    'You would swear it was facing the other way.'
  ],
  umbrellas: ['Umbrellas. On a ship. Somebody packed for arriving.', 'You open one. It rains dust. You close it again.',
    'The yellow one is damp.'],
  letters: [
    'Each hole has a name. The letters are still waiting, and all of them were written by somebody a few doors away.',
    'You read the one on top: “I will say it when I see you.”',
    'One hole has no name. It has been dusted.'
  ],
  wheelchair: ['The seat has kept the shape of someone small.',
    'You take off the brake, roll it a hand’s breadth, and put the brake back on.'],
  bust: ['The plate under it is worn smooth. The nose is, too: they must have touched it for luck, going past.',
    'You touch the nose.', 'Good morning, you say. It seems rude not to.'],
  sheet: ['You lift a corner. A chair. Of course it is a chair. You put the corner back.',
    'You could swear it stood closer to the wall before.',
    'A piano, by the feel of it. You press through the cloth, and one low note comes back.'],
  platform: ['You sit and wait for a tram. It is standing right there. You wait anyway, because the bench asks for it.',
    'The seats are the kind nobody ever fell asleep on. Someone has carved a very small tram into the edge of this one.',
    'You sit until the board clicks over. It says the same thing.'],
  stopclock: ['It has two faces, so nobody on this platform ever had an excuse. Both have stopped at the same minute.',
    'It is wrong. You look at it twice anyway, the way you do.'],
  linemap: [
    'One red line, and all the thin ones that cross it. Somebody has worn a pale patch over this stop with a finger.',
    'You follow the line with your eyes until the names stop meaning anything.',
    'A line to somewhere, drawn by somebody with a very steady hand.'
  ],
  tickets: [
    'SELECT DESTINATION. The buttons for the far stops are hardly worn. Most people went one stop, to work, and one stop back.',
    'You press the largest button. Deep inside, something counts out change for somebody else.',
    'NO RETURNS, somebody has scratched into the housing, and under it, in another hand: not true.'
  ],
  bottles: ['You rap a knuckle on one. It rings long and high. Empty.',
    'Each bottle has a tag on a wire. Green for full, red for the others. Nobody has changed a tag in a long time.'],
  household: [
    'Four people, and this is what they could not do without. The curtains are for a window they had never seen.',
    'Somebody packed it, somebody dusted it, somebody who never met them wrote the list again when the ink went pale.',
    'You hold on to the chair for a moment. It is a good chair. It has hardly been sat in.',
    "Everything is tied down for a journey, and nothing has moved a finger's breadth."
  ],
  picturebooks: ['A bear loses its hat. A girl builds a boat. Every corner has been chewed by somebody.',
    'One is about a day at the beach. A child has added, in pencil, where the airlock should be.'],
  rabbit: ['One eye is glass, the other is a button. It has been loved nearly through.',
    'You set it upright again. It had not fallen, you just wanted to.'],
  alphabet: ['The cards have been mended so often that the tape is the thicker part.',
    'You say them under your breath, all the way to the end, to hear a voice.'],
  heights: [
    'Names over names. The same board for grandmother and grandchild, and some of them came out exactly as tall.',
    'You stand with your back against it and feel for the line with your hand. There is nobody to tell you the number.',
    'The lowest mark is no higher than your hip.'
  ],
  laid: ['Four places, one spoon each. The bread has turned to something you could build with.',
    'Whoever laid this put the good bowl where they always sat.',
    'You straighten one of the spoons. It seemed the thing to do.'],
  peeling: ['Half of them done. The knife is where a hand put it down for a moment.',
    'Long peels, very thin. Somebody had been taught not to waste any.'],
  mopping: ["Chairs up, bucket out. It must have been somebody's turn.",
    'The mop has dried standing. The floor under the table is the cleanest on the deck.'],
  mugs: ['You take one down, look into it, and hang it back on the same hook. It would have been missed.',
    'Every hook has a name, and every name has been written over an older one.',
    'The one without a mug is the one you keep looking at.'],
  rota: [
    'Seven columns and four jobs. Somebody has moved their own peg off the washing up and thought nobody would see.',
    'It was argued about, you can tell. It is the cleanest board on the deck.'
  ],
  fishchart: ['Whoever painted this had sat here for a long time. Every scale is where it should be.',
    'The carp looks at you out of the side of its head, slightly offended.'],
  fishcount: ['Every number has been crossed out and put right by hand, and it was never put right downwards.',
    'You read the names under your breath. It is the only list on board where everybody is still counted.'],
  fishfood: ['Dry flakes that smell of a harbour. You have never been in a harbour, as far as you know.',
    'The lid has been opened and closed so often that the paint is gone in the shape of a thumb.'],
  nextmodel: ['Every rib is there, each one a deck you could walk. The planking stops a third of the way along.',
    'At this scale a person is smaller than a grain of salt. There are a few grains of something on the mat, and a very fine brush.',
    'It is the same ship as the finished one, only this time the hull is being left open so that you can see in.'],
  hullplan: [
    'The ship from the side, from above and cut across. The lines are drawn by hand, over older lines that were rubbed out.',
    'You look for the place where you are. On paper it is a gap between two strokes.'
  ],
  sketched: ['A good drawing. Whoever made it counted the arms twice, and wrote down two different numbers.',
    'The last line of the notes breaks off in the middle of a word. The pencil is still sharp.'],
  drums: ['You knock on one. Full. You knock on the next. Also full. They were careful people.',
    'The seal has never been broken. Somebody checked it every year and wrote their letters on the lid, until they did not.'],
  panes: ['Windows for houses. Two panes, a frame, a place for a latch. There is nothing on board they would fit.',
    'You see your lamp in the glass, and behind the lamp somebody holding it.'],
  tubes: ['Light, in lengths. Most of the holes are empty.',
    'You could mend a corridor with these, if you had a hundred years. They did.'],
  coils: [
    'Every one is made up the same way, with the end tucked through. A child could find the end in the dark, and that was probably the point.',
    'You run your thumb along it. Good rope, never used, a little stiff.'
  ],
  bathscale: [
    'You step on it. The needle swings, thinks, and settles on a number. You have nothing to compare it with.',
    'You step on. It says less than you expected, and you step off again quickly, as if somebody had seen.',
    'The rubber is worn through in the shape of two feet, smaller than yours.'
  ],
  robe: ['A bathrobe, stiff with age, still tied. There is a comb in the pocket.',
    'You put your hand in the sleeve for a moment, only to feel something soft.'],
  evening: [
    'The urn is cold. Somebody rinsed the cups and set them upside down to dry, the way you do when you mean to come back.',
    'The blankets are here because of the glass. You can feel it from a metre away.',
    'One cup stands the right way up. It has dried to a brown ring.'
  ],
  smallstep: ['Just high enough for a child to get its chin over the sill.',
    'The paint is worn off in two places, side by side. They always stood in the same spot.',
    'You try it. From up here there is no floor in the picture at all, only out.'],
  talk: ['Chalk. It would come off on a sleeve, and nobody has let it.', 'You wonder how many came.',
    'There is always somebody who knows more about it than the one giving the talk.'],
  island: ['From here you see the faces instead of the stars. Somebody must have liked that side better.',
    'The springs answer one after the other. The plant behind you leans over to see who it is.'],
  warden: [
    'Noise after hours, one night. Took a trolley without asking, one night. Asked to be let in, no reason given, eleven nights.',
    'Most lines say the same thing: slept it off, went home.',
    'The last name in the book has a time in, and no time out. The door of that cell is open.'
  ],
  pockets: ["A comb, a tram token, a child's drawing folded very small. All of it waiting to be handed back.",
    'Shoes, laces tucked in. Somebody took care.', 'One bag has never been opened. You leave it so.'],
  filing: ['Requests for paint. Requests for more paint. A letter thanking somebody for the paint.',
    'Every folder has a name on it. You read a few of them, quietly.',
    'It is all in order. Somebody was proud of that.'],
  planner: ['One card for every person, a colour for every trade. The last week is filled in as neatly as the others.',
    'Someone has swapped two cards so that they share a watch.',
    'You look for your own name. You do not know which colour you would be.'],
  typist: ['The sentence stops at the end of a line. The bell has rung, and nobody has pushed the carriage back.',
    'You press a key. It still jumps.', 'The ribbon is dry, but the letters show as dents in the paper.'],
  pegs: ['One of the coats still has a button in its pocket, and a length of thread.',
    'Six hooks. The board is worn pale under two of them.', 'You move a sleeve aside and let it fall back.'],
  records: ['The four hundred has been painted over three times. Always by the same hand, always a little faster.',
    'The bottom row is in a different paint, and lower than a grown-up would hang it.'],
  jigsaw: ['A house on a hill, with weather. Nobody aboard had seen either. Seven pieces short of finished.',
    'They did the edges first. Everybody does the edges first.'],
  den: ['Two chairs and the good blanket. There is room inside for one and a half people.',
    'No grown-ups, by the look of the entrance.'],
  changing: ['Folded, with the shoes set side by side beneath. Somebody meant to be five minutes.',
    'The clothes are dry and quite stiff. There is a comb in the pocket.'],
  ward: [
    'Temperature, twice a day, in a steady hand. The line climbs, falls, and then runs flat and ordinary to the edge of the sheet. Sent home.',
    'Under REMARKS: snores. Under that, in another hand: does not.'
  ],
  folding: ['A row of odd socks, laid out in case the others turn up.',
    'The shirt has one sleeve folded in. You fold the other. It seems rude not to.',
    'The stacks are sorted by family. There is a small one, and a very small one.'],
  ironing: ['One sleeve done. The iron is quite cold.', 'You straighten the cloth without thinking about it.',
    'The shirts on the rail are pressed and ready. They have been ready for a very long time.'],
  towels: ['Folded in four, edges to the front, every one the same. Somebody took pride in this.',
    'You press your face into a towel. Dust, and behind the dust, soap.'],
  nook: ['You sit down. Two cups, and whatever was in them has long since gone up into the air of the ship.',
    'The cushions are worn on both sides of the table.',
    'It is a good corner. You can see the door, and nobody has to pass behind you.'],
  wallbars: ['The lowest bars are worn thin in the middle. Small feet, mostly.',
    'You hang for a moment. Your back lets go of something it has held for a long time.'],
  bicycle: ['The dial goes to forty. Somebody has drawn a small hill beside the thirty.',
    'Side by side, close enough to talk.'],
  kit: ['Somebody has counted the ropes and written the number under the shelf. It is still right.',
    'The heavy balls are stitched by hand, and mended by another one.'],
  reading: ['Page 212. Whoever it was meant to come back to it.', 'The lamps have worn two pale rings into the wood.',
    'A list of titles in pencil. All but one are crossed out.'],
  labbench: ['The notes stop in the middle of a table. The next column is headed, and empty.',
    'You bend to the eyepiece out of habit. Somebody has left it in focus, on nothing.',
    'Every bottle is labelled in the same small hand. It got smaller as the shelf filled up.'],
  fumehood: ['You put a hand under the glass. The air in there still goes somewhere, very slowly.',
    'The stains on the bench have been cleaned around for years, like islands.'],
  incubator: ['A line of small glass dishes, each with its own weather.',
    'Somebody has written on the inside of the door, in pencil: do not turn down, they are nearly there.'],
  lines: ['A colour for every ailment. The lines on the floor are worn thinnest where people turned.',
    'Somebody has walked the yellow one with a finger on the board, over and over. The paint is gone there.',
    'It still works. One only has to be able to see the floor.'],
  kiosk: ['The newest paper is from the last year anyone printed one. The front page is about beans, and a wedding.',
    'Tea, two cups for one token. The kettle is where the kettle would be. It is clean.',
    'Under the counter somebody kept a list of who owed them. Every line has been crossed out.'],
  luggage: ['The labels are still on. All of them say the same section, and it is only two stops from here.',
    'You lift one. It is packed for a week, not for ever.',
    'One of the cases has a child’s drawing pasted inside the lid. You close it again.'],
  switchboard: ['You put on the headset and hold your breath. A long way down the wire, something that could be a fan.',
    'Each socket is somebody’s kitchen, or bunk, or desk. You pull one cord and put it back exactly where it was.',
    'The small lamp is lit. Somebody has a receiver off, or the wire has a fault. You say hello to both.'],
  flyers: ['Everybody who got this far has written their name. The youngest was six. There is room for one more.',
    'You find the pencil on its string. You write yours. It drifts back to the end of the string and waits.',
    'Your name is still there. So are all of theirs.'],
  arcade: ['You sit with your back to the green and look at the shop windows. Everything in them is still for sale.',
    'A good bench for waiting on somebody who is only going in for a moment.',
    'The tiles are worn pale in front of the bench, two and two, the width of a pair of feet.'],
  skyboard: [
    'A chart of the stars as they stood when it was printed. Four are numbered. Fingers have worn the names away.',
    'You hold the chart against the window. Most of it still fits. One star is not where it says.',
    'Number three has been touched more than the others.'
  ],
  scope: ['The slot wants a token. The shutter has rusted open.',
    'More stars behind the stars. It does not get emptier, only finer.',
    'Somebody has scratched an arrow on the rim. It points at nothing you can find.',
    'The focus ring turns by itself, very slowly, and stops.',
    'You look for one that moves. It takes a long time to be sure that none of them does.'],
  stargaze: [
    'The chair takes your weight and tips you back until there is nothing ahead of you but dark, with lights in it.',
    'You pick one star and keep it. It does not move. You are the one moving.',
    'There is a hollow in the cushion from years of people doing just this.',
    'Nothing out there is near. That is almost a comfort.'
  ],
  view: ['You sit down. It takes a moment before you stop listening for the next thing.',
    'The seat remembers someone heavier than you.',
    'You sit, and let the ship carry you for a while. It has been doing that all along.'],
  yard: ['You sit under the tree. For a while there is no ship, only leaves and somewhere for them to be.',
    'Somebody planted these flowers in rows. The rows have had other ideas.',
    'The seat is worn smooth in two places, side by side.'],
  gardenseat: ['You sit. Leaves behind you, and nothing at all in front of you, for ever.',
    'Two names are cut into the seat, and a year. Someone has gone over the letters again since.',
    'You stay until you notice that you have been listening for birds.'],
  elder: ['It was planted in year 2, says the plate. It has been taller than the room for a long time.',
    'The bark is worn smooth at the height of a hand. You put yours there too.',
    'High up, tied to a branch, a ribbon. It is not faded.'],
  ship: ['The hatch does not know you. Through the glass: two seats, two cups, one coat.',
    'Fuelled, by the gauge. It has been ready to leave for a very long time.',
    'There is dust on the ladder, and none on the third rung.'],
  wreck: ['Stripped to the frames. Every part has a paper tag, in the same neat hand.',
    'The last tag reads: BACK AFTER LUNCH.'],
  berth: ['The clamps are open and the cables have been laid aside, not torn. Whatever stood here was let go properly.',
    'The scorch marks point outward. Someone was in a hurry only at the very end.'],
  container: ['Lines on the wall in fives. You stop counting at four hundred.',
    'Under them, lower down, a second set. They are at the height a child could reach.'],
  press: ['It stopped halfway. Whatever is under it was going to be a door.'],
  borer: [
    'The teeth are worn on one side only. There is still rock between them, and it did not come from any world you know.'
  ],
  mirror: ['A face you know, and are still a little surprised by.', 'You try a smile. It takes a moment to arrive.',
    'Thinner than you remember. The eyes are the same.', 'You both wait for the other to say something.'],
  coffee: ['The jug is warm. No. It is your hand that is cold.',
    "Someone has polished it so often that the maker's name is gone."],
  domeseat: ['The seat tips back further than you are ready for. That is the idea.',
    'You lie there with your hands folded, like everybody who ever sat here.',
    'Under the armrest somebody has stuck a paper star.'],
  skychart: [
    'The seven of the Plough, the hunter with his belt, the swan. Somebody has touched them so often that the paint shines.',
    'North is up. You turn round once, looking for it.',
    'They drew the figures in, for those who would never see them.'
  ],
  waychart: [
    'A yellow star, a long bend, and a ring drawn round another one. A mark for every fifty years. You count them twice.',
    'Next to the third mark, very small, in pencil: Grandmother.',
    'The ring has been drawn by hand. Whoever did it went round it more than once.'
  ],
  cineseat: ['The seat gives under you, and holds. Good springs.',
    'From here the rows go down into the dark like steps into water.',
    'Sweet paper under your hand, folded very small.'],
  fountain: ['Dry. The bottom is covered with buttons, one for each wish.'],
  coat: ['A thick blue coat, buttoned to the top and hung up straight. In the pocket: one glove.',
    'It has been brushed. There is no frost on the shoulders.'],
  fire: [
    'Logs made of clay, a red lamp under them, and it is warm all the same. You hold out your hands before you know it.',
    'There is a poker beside it, polished with use. Nothing here has ever needed poking.',
    'It ticks a little as it heats. Somebody must have found that comforting.'
  ],
  seapiece: [
    'The sea, by somebody who had only heard about it. The waves are all the same height, like something that was explained once.',
    'A small boat, going home or going out. It depends on the day.'
  ],
  fireout: ['Clay logs in an iron basket. Without the lamp under them they fool nobody.'],
  knitting: ['A scarf, two hands long. On this ship nobody has ever been outside in the wind.',
    'The last row is loose, as if whoever it was had started talking.'],
  meadow: ['A meadow, painted on glass and lit from behind. Whoever made it had to guess at the colour of grass.',
    'There is a thumbprint in the sky, low down on the left, where the paint was still wet.',
    'If you stand far enough back it is almost evening.'],
  clock: ['Five hours and some minutes ahead of the others. It has been wound more recently than they have.',
    'It is still wrong. You find that you were hoping it would be right.'],
  winder: [
    'A loading machine, bolted to the floor. Rounds of any kind go in at the side. It presses them over to another size, or winds them into a drum. FIFTY, it says, and under that somebody has written: count them.',
    'It takes whatever you feed it, and gives back what you ask for. The drum sits in its cradle like an egg, and keeps what is in it.'
  ],
  firstaid: ['Bandages, scissors, and a list of what should be in it. Somebody has crossed out most of the list.',
    'The cross has been painted over by hand, carefully, inside the old lines.',
    'It smells of cardboard and something clean.'],
  eyewash: ['Push the lever and keep your eyes open, says the drawing. The man in the drawing looks calm about it.',
    'You push the lever. A cough of air, then two small arcs of water, brown at first.',
    'A tag for weekly testing. The weeks go on for a long time.'],
  bracket: ['Something hung here. The wall behind it kept its colour.',
    'Taken, and by somebody who needed it, you hope.', 'Four screws, still tight.'],
  firehose: ['Thirty metres of canvas, wound up wet and dried that way. It has taken the shape of the reel for good.',
    'A tag with four signatures on it, a year between each. The brass has been polished more often than that.',
    'You turn the wheel a little. Far off in the wall something answers, and then it is quiet again.'],
  extinguisher: ['Checked every year, and signed. Then a year without a name, and another.',
    'The pin is still in. It is heavier than it looks.',
    'Whatever it puts out, nobody can see through it for a while.'],
  clocktable: [
    'Two brass plates, six wheels, and a dish for every size of screw. Whoever it was put the lids on, and meant to come back.',
    'It is all there. It is only a question of the order.',
    'In the book, one line for each clock: which deck, what was wrong, and Going again.'
  ],
  clocks: ['A hundred clocks, and they agree to the second. Somebody comes here to set them.',
    'Under each one, a deck number in pencil.', 'They tick a little out of step with your heart, and then not.'],
  mic: ['It is switched on. You say your name, quietly, and the needle moves.',
    'You stand very still. The needle moves again.', 'You can hear your blood. You can hear your eyes move.'],
  jar: ['It has far too many hands for something that lives in water.',
    'The label gives a date, a deck, and the words FOUND ASLEEP.',
    'One of the jars is empty. The lid has been put back on neatly.', 'It turns, slowly, to keep facing the door.'],
  upside: ['The table is laid for two, on the ceiling. Nothing has fallen.',
    'Everything up there is clean. There are footprints beside the chairs.',
    'You catch yourself holding on to the wall.'],
  updown: ['A ceiling lamp, screwed to the floor. It is the only thing in here that is where you can reach it.'],
  tank: ['It opens and closes, very slowly, and goes round once more. It has had this lap to itself for a long time.',
    'Something has grown round and round the light until it could not get any closer.',
    'The pale ones lean your way. When you step aside they are late in following.',
    'A brass plate: DO NOT TAP. The glass has a small star in it, at the height of a hand.'],
  valve: ['It turns easily. Somewhere far below, a pipe answers.',
    'Three turns, and it stops. The paint on the handle is worn through to the metal, and the metal is bright.',
    'Nothing. Then, after a long while, the same number of turns from the other end.']
}

export const CALLS = ['A dial tone. After a century, a dial tone.',
  'Breathing. Then, politely, whoever it is waits for you to speak first.',
  'A recorded voice reads out section numbers. It leaves out the one you are in.',
  'Somebody is humming. They stop when you do not say anything.',
  'The line is open to a large room. Far off in it, a telephone is ringing.']

// First words on entering, once per kind of room.
export const ENTER = each('enter')

export const BOTSAY = {
  water: ['It holds the can very still until you have passed.',
    'THIS ONE LIKES THE MORNING, it says, and there is no morning.',
    'It turns the pot a quarter, so that both sides get some light.',
    'TWO HUNDRED MILLILITRES. NOT MORE. It sounds like something it was told by a person.',
    'It looks at you, then at the can, then at you. It decides that you are not a plant.'],
  weld: ['DO NOT LOOK AT THE LIGHT.', 'It joins two wires, looks at them, and takes them apart again.',
    'WORK ORDER 1 OF 88,412.', 'It lifts one leg to let you see. You nod. It goes on.',
    'PART NOT IN STOCK. CONTINUING.']
}
