import { Rng, hash, SECT } from '../ship/core.js'
import { layout } from '../ship/layout.js'
import { sectionName } from '../ship/plan.js'
import { NOTES, PLACE } from './notes.js'
import { FIRST, LAST } from '../ship/names.js'
const OLD = [
  'Deck seals at the aft end are holding, but I can hear them. Metal should not breathe. I have stopped mentioning it at the briefings, because there are no more briefings.',
  'The gardens were meant to stay in the trays. Dr. {n} says they still are, in a sense. The trays are just bigger now.',
  'If you find this: the tap on the utility side runs clean for the first ten seconds after a gasket change. After that, boil it.',
  'Counted the rats by the galley again. Two hundred and six. They have a kind of queue. I am fairly sure they know the cook\'s shift.',
  'We voted. Forty stayed awake, the rest went under. I drew awake. I keep telling people that I volunteered.',
  'The light in the Hollow came on by itself today, the big strip over frame sixty. All of us stood on the walkway and looked up like children. Then it went out and {n} started crying and could not say why.',
  'Moss is good insulation. Do not let maintenance strip it from the heat runs. It is doing their job.',
  'My daughter\'s drawing was still on the wall of 12-C. The mould has grown around it, not over it. I have no explanation. I moved my bunk in there.',
  'The cats came from the officers\' deck. Nobody ever admitted to bringing them aboard. Eleven generations now, and they still sit outside the captain\'s door at six.',
  'Fuse, filter, gasket, coil. Four things. Keep four things working and the ship keeps you. I have scratched it into every door I pass.',
  'Someone has been watering the plants on this deck. It is not me.',
  'I went eighteen decks down. There are still lights there. I did not go to them. I want to write that I was being careful.',
  'You can eat the pale caps. You cannot eat the ones that glow. {n} learned this for all of us.',
  'Long-range is dead, short-range is dead, but the carrier tone is still up. Something is keeping it up. A tone means: I am here. That is all it means.',
  'Year 61, or so. I shaved today. I wanted to see who it was.',
  'There is a bridge across the Hollow on every tenth deck. Stand in the middle of one with your lamp off and wait. It takes about four minutes before you can see how big it is.',
  'Do not cut the red vines by the reactor hall. They are warm. The wall behind them is not there any more.',
  'I have started leaving a cup out. It is stupid. But this morning it was washed.',
  'The ring stopped turning on a Tuesday. We heard it for a week, slowing down.',
  'The caretakers still do their rounds on some decks. They mop around you. {n} says they only keep the places they can still get to, and the list is getting shorter.',
  'Do not take the wet corridor. The signs there are right, but the floor is not. I lost a boot and I did not go back for it.',
  'Fused the section board on our level and every lamp in it came on at once. We had forgotten the walls were yellow.',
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
export const ALL = Object.entries(NOTES).flatMap(([k, L]) => L.map(t => [k, t])).concat(OLD.map(t => ['any', t]))
const HINT = ['Last login: 00:47 ago   user: ----', 'Last login: 6 days ago   user: maint', 'Last login: 3 hours ago   user: ----', 'Last login: 112 years ago   user: {n}', 'Last login: 91 years ago   user: {n}', 'Last login: 104 years ago   user: {n}', 'Last login: 88 years ago   user: {n}']
export const person = r => r.pick(FIRST) + ' ' + r.pick(LAST)
// The next note he has not read: used holds the numbers already read. What fits the room comes first, and nothing repeats before everything has been read.
export function note(seed, used = [], type = '') {
  const r = new Rng(hash(seed, 7)), who = person(r), year = r.i(38, 97), had = new Set(used), left = ALL.map((_, i) => i).filter(i => !had.has(i)), near = left.filter(i => ALL[i][0] === PLACE[type]), any = left.filter(i => ALL[i][0] === 'any')
  const i = near.length && r.chance(.75) ? r.pick(near) : any.length ? r.pick(any) : left.length ? r.pick(left) : r.i(0, ALL.length - 1); return { who, year, i, text: ALL[i][1].replace(/\{n\}/g, person(r)) }
}
export const lastLogin = seed => { const r = new Rng(hash(seed, 8)); return r.pick(HINT).replace('{n}', person(r).toLowerCase().replace(' ', '.')) }
const CH = { corridor: '.', tram: 't', quarters: 'q', washroom: 'w', galley: 'G', kitchen: 'K', freezer: 'f', dock: 'D', arbor: 'Y', cargobay: 'B', works: 'W', diner: 'd', cinema: 'c', pool: 'p', planetarium: '*', aquarium: 'e', mall: 'A', drift: '~', lounge: 'l', closet: ',', shaftroom: ',', storage: 's', utility: 'U', medbay: 'M', lab: 'b', office: 'o', engine: 'E', workshop: 'W', control: 'C', server: 'v', hydro: 'h', ladder: '#', overlook: 'O', observation: 'O', bridge: '=', station: 'T', chapel: 'c', cryo: 'z', mess: 'F', gym: 'g', library: 'r', school: 'e', shower: 'w', laundry: 'n', armory: '!', brig: 'j', morgue: 'x', suitroom: 'A', reactor: 'R', machinehall: 'E', hold: 'S', garden: 'H' }
export function map(room, p) { // the player's sector, drawn from the same function that builds it
  const sx = Math.floor(room.cx / SECT), sz = Math.floor(room.cz / SECT), L = layout(sx, room.cy, sz), out = [], px = Math.floor(p[0] / 4) - sx * SECT, pz = Math.floor(p[2] / 4) - sz * SECT
  for (let z = 0; z < SECT; z++) { let s = '  '; for (let x = 0; x < SECT; x++) { const i = L.grid[z * SECT + x]; s += (x === px && z === pz ? '@' : i === -2 ? 'H' : i < 0 ? ' ' : CH[L.rooms[i].type] || '?') + ' ' } out.push(s) }
  return [`FRAME ${sx + 84}  DECK ${room.cy}  ROW ${sz}   ${L.district ? sectionName(sx, room.cy, sz) : 'THE HOLLOW'}`, '', ...out, '', '. corridor  # ladder  U/E machines  G/K food', 'M medical   q bunks   O window      H hall   T tram   ! armoury', 'Your position: @']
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
  gunboard: ['An outline is painted for every gun, so that anyone could see at a glance which were out. Nearly all of them are out.', 'The ones that still hang here have no firing pin. The red tags say WAITING FOR PARTS.', 'Somebody has dusted the board, but not the guns.'],
  tramdrive: ['A lever with a wooden knob, worn to the shape of one hand. It moves a little by itself when the car does.', 'Two dials. One is for speed. Nobody has labelled the other.', 'There is a hook here for a coat, and a paler patch on the wall where a coat has hung.'],
  tramseat: ['Slatted wood, polished by a very great many people looking the same way.', 'You sit down. From here you see what the bench was put here for.'],
  globe: ['The paint has been rubbed off one small patch of coast by many fingers. Everybody pointed at the same place.', 'You give it a push. It still turns, and it takes its time stopping.', 'On the foot, in a child’s hand: WE ARE NOT ON THIS ONE.'],
  boat: ['A boat, with a name painted on it: SOMEDAY. The oars have never been wet.', 'You knock on the hull. It gives back a wide, patient sound.', 'Somebody comes and oils the rowlocks. The oil is not old.'],
  skis: ['Forty pairs, waxed every winter, by a calendar that has never had a winter in it.', 'There is a manual. Page one: SNOW IS WATER THAT HAS DECIDED TO WAIT.', 'One pair is worn along the edges. There is nowhere on board to have done that.'],
  swing: ['You sit. The chains take your weight and say so. You push off once, with one foot, and that is enough for a good while.', 'Someone put this one together early. The other eleven are still in their crates.', 'You swing until it stops by itself.'],
  bikes: ['Bicycles, in every size a person comes in. All the tyres are flat but one.', 'You turn a pedal by hand and watch the wheel go round, and round.', 'The smallest has a card tied to it: FOR WHOEVER IS SIX WHEN WE GET THERE.'],
  kites: ['Paper and cloth and a mile of string. No wind has ever touched them.', 'You blow on one. It lifts a little. It knows what it is for.', 'On one of them a child has written: LET GO OF ME.'],
  barrow: ['Good, plain wheelbarrows, for moving a world from one place to another.', 'In the bottom of one, dry earth, and the print of a small hand.', 'You lift the handles. It is lighter than you expected. It wants to go somewhere.'],
  drum: ['A garden rolled into a drum. It stopped with half of it upside down. The plants up there grew toward the floor for a while, then thought better of it.', 'You lean on it. It gives a finger’s width and rolls back. It would still turn, if it had power.', 'Lettuce, once. Some of it still is.'],
  drumon: ['It goes round once a minute. Every plant in it spends half its life upside down and none of them has noticed.', 'You follow one leaf with your eyes, all the way over the top and down again. That was a minute well spent.', 'The motor ticks. Water drips from the top row onto the bottom one, and later the other way about.'],
  beans: ['Beans, still climbing. They ran out of wire long ago and are holding on to each other.', 'You tuck a loose shoot back behind its wire. It takes hold of your finger first.', 'There is a card on the end of the bed. The name of the bean, a date, and then in another hand: Good year.'],
  lettuce: ['Lettuce in pipes. The water still finds its way down through every one of them.', 'You put your ear to the pipe. A small stream, going home.', 'Somebody numbered the holes in pencil, up to two hundred and twelve.'],
  washing: ['Dry. It has been dry for longer than it was ever worn.', 'One sock. You look for the other one for longer than you would admit.', 'A shirt your size. You hold it up, and put the pegs back exactly where they were.'],
  plates: ['Names, in brass, each with two dates. You do the sums. Eighty-one. Ninety. Eighty-eight. Good long lives, most of them.', 'The last two rows are empty plates. Somebody polished those too.', 'You look for one you know. You are not sure which name you would be looking for.'],
  holoship: ['The whole ship, as long as your arm. An orange speck near the middle. It moves when you move.', 'You put your hand through it. For a moment nine hundred decks run over your knuckles.', 'From out there it looks like something that knows where it is going.'],
  aquarium: ['They come to the glass and look you over, and then they go back to what they were doing, which is going round.', 'A tube in the lid clicks. A pinch of something falls. So that is who feeds them.', 'The two big ones never hurry. They were on the first list of passengers, under F.', 'You put a finger on the glass. One of them puts its mouth there, on the other side.', 'No current, no weather, no other side. They do not seem to have been told either.'],
  filters: ['Every frame has a date pencilled on it, and a name. The last eleven are the same name.', 'You wipe a finger down the paper. White underneath. Somebody kept this up for a very long time.'],
  tarp: ['You lift a corner. A child’s bed, taken apart and tied together, with the screws in a bag.', 'You lift a corner. Chairs, stacked, all of them the same. Enough for a wedding.', 'You lift a corner, and put it back. It is only somebody’s furniture.', 'You lift a corner. Boxes, and on every box the same word: LATER.'],
  liftcard: ['INSPECTED, it says, and a date, and a name, forty-one times. The handwriting changes nine times on the way down.', 'The same careful signature for twenty-six years, and then a younger one, trying to look like it.', 'The last line has a date and no name.'],
  aquadead: ['Dry. The sand still lies the way the last of the water left it.', 'You put your lamp against the glass and see through to the other side of the room. Nothing moves in between.', 'The label still says how many there were. Somebody has corrected the number twice, upwards.'],
  aquaseat: ['You sit. After a while you are breathing at the speed they swim.', 'The bench is worn in one place only: right in the middle.'],
  tread: ['The belt gives under your feet and begins to move by itself. Forward to run, back to step off.'],
  poolhome: ['The best bedroom on the ship: high ceiling, good echo, and nobody can come up behind you.', 'On the lamp it says DEEP END in pen.', 'The bed is made. The books are in the order they were read, the last one at the top with a ticket halfway through.'],
  poollit: ['It has been cleaned. Every day, by something that never learned that nobody was coming.', 'The light makes slow nets over the tiles. You could watch that for a year. Perhaps somebody did.', 'A sign on the edge: NO RUNNING. You feel seen.'],
  pooldark: ['Still, black, and exactly as deep as it says. You keep telling yourself that.', 'You put a hand in. Not warm, not cold. The ring goes out to the far side, and you wait for it to come back.'],
  core: ['One of the lights is not like the others. It is green, and it does not climb. It stands about as far up the column as you are up the ship.', 'There is a second green one. It is not at your height. While you watch, it moves a little.', 'It turns without a sound. You notice that you have been holding your breath, so as not to disturb it.', 'Points of light, climbing. Every so often one goes out at the top, and a new one starts at the bottom.', 'There is no dust in here. Not on the floor, not on the column, and not on your sleeves, now that you look.', 'Something has worn a ring into the floor, going round and round it. Small wheels, by the width.'],
  coreseat: ['A stool, and a cushion somebody knitted for it. It is the only thing in here that is not white.', 'You sit for a while. It is a good place to sit. Somebody else thought so too: the cushion is worn on one side.'],
  holoway: ['A line that starts at one light and ends at another. The orange point is most of the way along.', 'You try to find where you were born on it. It was not anywhere. It was between.'],
  holosky: ['Stars, the near ones. Somebody has given them names in a child’s spelling.', 'You blow at it. The stars do not mind.', 'Three rings, for three hundred years. You count them twice.'],
  holooff: ['A table for looking at something that is not there. You look at it anyway.', 'Cold, and very smooth. Somebody has used it for coffee: four pale rings.'],
  deadfan: ['Still. You push one blade, and it goes round once, out of habit.', 'Without it you can hear how large the room is.', 'Dust on every blade, the same thickness on each.'],
  handler: ['Every breath you have had today has been through this box.', 'A card behind the glass: FILTERS CHANGED. The date is last week. The handwriting is not handwriting.', 'It hums a note, and after a while you notice that you are humming it too.'],
  hatch: ['Knee high, and warm to the touch. Something inside is charging.', 'Two worn tracks lead up to it. They are deeper than they should be after a few years.', 'You knock. After a moment something knocks back, twice, politely.', 'The shutter is clean. Everything the robots use for themselves is clean.'],
  deadbot: ['It was on its way home. Four more metres.', 'Somebody has folded a cloth and put it under its head.', 'The battery is flat. The brushes are worn down to the wood.', 'You set one of its feet straight. It does not matter. You do it anyway.'],
  menu: ['You read it twice. Your stomach answers.', 'Under the last line, in chalk: seconds after seven, if you are nice.', 'You push a tray along the rail to the end. It is just as satisfying as you remember.'],
  teams: ['The deck nine choir. The deck nine choir, a year older. Two of them are holding hands in every one.', 'A football team, eleven people and a dog. The dog has the ball.', 'In the back row somebody has moved. A head with no face on it. It is only that they moved.'],
  cake: ['Three pieces are gone. The rest has gone as hard as a brick, and kept its cherries.', 'No name on it. Just the shape where a name was, and a finger that could not wait.', 'You sing it, quietly, for whoever it was. You leave a gap for the name.'],
  cubbies: ['The hooks are at the height of your hip.', 'One of the boots has a smaller boot inside it. Somebody was going to grow into them.', 'You read the names out loud, like a register. Nobody says yes.'],
  nature: ['Beans in jars, each with a name. One of them has gone up the wall and along the pipe and out of the room.', 'A label in crooked letters: a stone from outside. It is a piece of slag. You would have written the same.', 'You water the beans.'],
  gallery: ['Houses. All of them have a sun. None of the ones who drew them had ever seen a house.', 'The ship, from the outside, with a face in every window.', 'A family of three, and to the left, not quite finished, a fourth.'],
  boat: ['A rowing boat, planked by eye. The nearest water is forty decks down. Somebody was going to carry it.', 'You run a hand along the ribs. Not one of them is quite like the next, and all of them are right.', 'Under the seat, in pencil: room for three, if she sits still.'],
  horse: ['It was going to go round and up and down. One half is painted. The other half is waiting for a second coat, and for somebody.', 'The saddle is worn already. The work had to be tested.', 'You turn its head a little towards the door.'],
  lathe: ['A table leg. Three others lie finished underneath, and one more in case.', 'The shavings still smell of a tree that somebody knew by name.', 'You take your sleeve out of the way without thinking about it. So you have done this before.'],
  mops: ['Six mops, one war. You can tell who won.', 'One handle has been sanded smooth and signed.', 'You put the bucket back under the drip. There was a ring on the floor to say where it went.'],
  linen: ['Sheets, folded by somebody who cared about corners.', 'You press your face into the top one. Soap. Still, a little.', 'The bottom shelf is all blankets for very small beds.'],
  tins: ['Every colour has a name. Harbour. Tuesday. Not Quite Orange.', 'The lid of one says: for the nursery, if we ever agree.', 'You shake a tin. Solid. You could build with it.'],
  fort: ['The lantern is lit. The pages are drawings of a map, and the map is of this corridor, with a dragon in it.', 'Too small for you. You get in as far as the shoulders. It is a good place.', 'Rules of the tent: no grown-ups, no shouting, everybody gets a turn with the lantern.'],
  still: ['Potatoes in, courage out. The recipe on the wall ends with the words: do not let Halvard stir.', 'You smell the coil. Your eyes water. It would still run a small engine.', 'A tally in chalk behind the pot. Somebody was very popular.'],
  cranes: ['Paper birds, a few hundred. Each has a name on the inside of its wing.', 'You open the door slowly now. They all turn a little when the air moves.', 'There is a stack of paper left, cut square. You fold one. It takes you four tries. You hang it with the others.'],
  mushrooms: ['The wood is wet. You touch it again to be sure. It is wet all the way along.', 'Cut clean, with a knife, not long ago. Or is that how they grow.', 'A little warmer in here than outside. It smells of rain.'],
  tub: ['Dry. A ring of grey, and one hair, very long.', 'You could fit in it. You think about hot water for longer than is good for you.', 'Somebody scratched a line under the rim, and the words: this full and no fuller.'],
  tubwet: ['The water is cold and perfectly still. You do not remember hearing a drip.', 'You put a finger in. The ring goes out to the edge and comes back.', 'Something at the bottom. A spoon. You leave it where it is.'],
  tubgreen: ['Someone filled the bath with earth. It may be the best garden on this deck.', 'The tap has been left open just enough.', 'There is a wooden label in one corner. It only says: try.'],
  glass: ['There you are.', 'A note stuck to the glass: you look fine, now go.', 'You wipe a round patch with your sleeve. Older than you thought. Or it is the light.'],
  painter: ['The sea. Not a bad sea. The horizon has been painted over and over, a little higher each time.', 'All of them are the same bay. You wonder if it is a real one.', 'On the back of a canvas: from memory. And under that: from her memory.'],
  moths: ['Each has a deck number where the country should be. They came along in the flour, and stayed.', 'The last one is dated eleven years after all the others.', 'One pin has nothing on it. The label says: let this one go.'],
  strings: ['You run a thumb across the strings. Two of them still agree with each other.', 'Under the strings, in pencil: do not lend to Halvard.', 'You hold it for a while. It still remembers being held.'],
  boats: ['Little sailing boats. Whoever built them had never seen one move.', 'You blow at a sail. The whole boat leans, just as it should.', 'A name on each stern, very small. They are all the same name.'],
  radio: ['Built out of spoons, lamp wire and patience. It still warms up when there is power.', 'The notes on the wall are times and numbers. Beside most of them: nothing. Beside one: maybe.', 'You put on the headphones. The ship, breathing. That is all it ever caught.'],
  wool: ['It goes off the chair, over the floor and round behind the basket. Somebody just never wanted to finish.', 'You measure it out in steps. Nine of them.', 'You wind the end of it round your neck for a moment. Then you put it back, the way it lay.'],
  nursery: ['The thing above it is still turning. There is always a little draught.', 'A bear, sat up so that it can see the door.', 'Someone has carved a small mark in the rail for every month. There are eleven, and then the cot was too small.'],
  windowsill: ['Nobody has watered these for a very long time. Some of them did not take any notice.', 'You turn a pot a little, so that the other side gets its share of the light.', 'There is a list tucked between two pots: who drinks much, who drinks little, and who only wants to be talked to.'],
  stars: ['No window in here, so somebody painted the sky at the right distance for the telescope.', 'You look through it. A brush hair, stuck in the paint, as big as a tree.', 'You have looked at the real one. This has fewer stars in it, but all of them have names.'],
  pictures: ['A man, a woman, a field. The field is a carpet.', 'Three people squinting into a lamp, pretending it is the sun.', 'You straighten one of them. They all look a bit more surprised now.'],
  bar: ['Every bottle has a pencil line at the level it was left at. Somebody was keeping an eye on somebody.', 'You sniff at one. It has turned into something you could clean a gun with.', 'You take down a glass, wipe it, and put it back the right way up.'],
  telly: ['You see yourself in the glass, very small, with a lamp.', 'You turn the knob all the way round. Every channel has a click of its own.', 'The seat opposite has been worn to the shape of one person.'],
  tellyon: ['The same programme on every channel: how the ship is feeling.', 'You watch for a while. The middle line dips, and somewhere behind the wall something starts up.', 'It has been on all this time, for nobody. You leave it on.'],
  bowl: ['Goldfish. Their great great grandparents were bought for a birthday.', 'They come to the glass where your face is. Something feeds them. Perhaps it is only the algae.', 'Round and round. They seem to be all right.'],
  bowldead: ['Green water, white gravel. Nobody home.', 'There is a small castle down there, under the weed.', 'You tap the glass, out of manners.'],
  xray: ['Somebody’s hand. Somebody’s ribs. A date, and the word “fine”.', 'You hold your own hand up next to the film. Yours looks much the same.', 'There is a name on each of them, along the edge, in white ink. You read them aloud. It seems right.'],
  bones: ['It has a hat hook screwed into the top of its head. Of course somebody put a hat on it, once.', 'You shake its hand. The whole arm comes along, politely.', 'It has been turned to face the door since you were here. Or it turned in the draught.'],
  scales: ['You step on. Four kilos fewer than on your papers.', 'You step on again, with your boots off. It makes no difference to anybody but you.', 'The weight slides, trembles, and settles. You are still here, and it can be measured.'],
  surgery: ['The tray is laid out from left to right in the order they would be needed. The first place is empty.', 'The straps are undone. Whoever lay here got up.', 'You look into the lamp from below, as one would. You get up again quickly.'],
  cards: ['Four hands, dealt. One of them has been turned over: three red, two black, nothing at all.', 'You look at all four. The one by the door would have won.', 'There is a slip under the biggest pile. It says: I owe you one garden.'],
  patience: ['A game of patience, laid out and left. It would have come out in four moves.', 'You make one move: the red seven onto the black eight. Somebody has to.', 'Another card has been turned since you were here. Or you turned it.'],
  boiler: ['Somebody has chalked a face on the door, long ago. It is smiling.', 'You hold your hand near the iron. You cannot decide.', 'It ticks, once, the way iron does when it cools.'],
  signout: ['Names, times out, times back. On the last page nobody has filled in the right-hand column.', 'The same signature eleven nights running. Then a different hand, and a different gun.', 'Out: one pistol. Reason for issue: “noise”.'],
  telegraph: ['The pointer stands at FULL AHEAD. Nobody has rung down a change since.', 'You lay a hand on the lever. It would move. You leave it where it is.', 'FULL AHEAD. Below the word, the enamel is worn through to brass.'],
  hum: ['You feel it in your teeth before you hear it.', 'Three white horns and a hum in B flat. You catch yourself humming along.'],
  blower: ['You put your ear to it. Far up in the pipe, somebody else’s air is moving.', 'A paper streamer is tied to the grille, to show whether it runs.'],
  bench: ['', 'Somebody has carved a heart into the wood, and somebody else has carefully sanded it out.', 'From here you can hear the whole corridor.'],
  shoes: ['Neatly in pairs, toes to the wall. They went in, and that is all the shoes can tell you.', 'You put one of the small ones straight.', 'Your own feet are bare. You try a pair. They are too big, so you put them back.'],
  trike: ['It still rolls. One pedal squeaks. The sound goes a long way down the corridor and does not quite come back.', 'There is a number painted on it: 7. So there were at least six others.', 'You would swear it was facing the other way.'],
  umbrellas: ['Umbrellas. On a ship. Somebody packed for arriving.', 'You open one. It rains dust. You close it again.', 'The yellow one is damp.'],
  letters: ['Each hole has a name. The letters are still waiting, and all of them were written by somebody a few doors away.', 'You read the one on top: “I will say it when I see you.”', 'One hole has no name. It has been dusted.'],
  wheelchair: ['The seat has kept the shape of someone small.', 'You take off the brake, roll it a hand’s breadth, and put the brake back on.'],
  bust: ['The plate under it is worn smooth. The nose is, too: they must have touched it for luck, going past.', 'You touch the nose.', 'Good morning, you say. It seems rude not to.'],
  sheet: ['You lift a corner. A chair. Of course it is a chair. You put the corner back.', 'You could swear it stood closer to the wall before.', 'A piano, by the feel of it. You press through the cloth, and one low note comes back.'],
  platform: ['You sit and wait for a tram. It is standing right there. You wait anyway, because the bench asks for it.', 'The seats are the kind nobody ever fell asleep on. Someone has carved a very small tram into the edge of this one.', 'You sit until the board clicks over. It says the same thing.'],
  kiosk: ['The newest paper is from the last year anyone printed one. The front page is about beans, and a wedding.', 'Tea, two cups for one token. The kettle is where the kettle would be. It is clean.', 'Under the counter somebody kept a list of who owed them. Every line has been crossed out.'],
  luggage: ['The labels are still on. All of them say the same section, and it is only two stops from here.', 'You lift one. It is packed for a week, not for ever.', 'One of the cases has a child’s drawing pasted inside the lid. You close it again.'],
  switchboard: ['You put on the headset and hold your breath. A long way down the wire, something that could be a fan.', 'Each socket is somebody’s kitchen, or bunk, or desk. You pull one cord and put it back exactly where it was.', 'The small lamp is lit. Somebody has a receiver off, or the wire has a fault. You say hello to both.'],
  flyers: ['Everybody who got this far has written their name. The youngest was six. There is room for one more.', 'You find the pencil on its string. You write yours. It drifts back to the end of the string and waits.', 'Your name is still there. So are all of theirs.'],
  arcade: ['You sit with your back to the green and look at the shop windows. Everything in them is still for sale.', 'A good bench for waiting on somebody who is only going in for a moment.', 'The tiles are worn pale in front of the bench, two and two, the width of a pair of feet.'],
  viewboard: ['Four numbers over a drawing of the far side, four names under it. Fingers have worn the names away.', 'You line the drawing up with the view. The long curve fits. The windows no longer do.', 'Number three has been touched more than the others.'],
  scope: ['The slot wants a token. The shutter has rusted open.', 'Windows, hundreds of them. Every one was somebody\'s.', 'Somebody has scratched an arrow on the rim. It points at nothing you can find.', 'The focus ring turns by itself, very slowly, and stops.', 'From here it looks like a town at night.'],
  stars: ['The chair takes your weight and tips you back until there is nothing ahead of you but dark, with lights in it.', 'You pick one star and keep it. It does not move. You are the one moving.', 'There is a hollow in the cushion from years of people doing just this.', 'Nothing out there is near. That is almost a comfort.'],
  view: ['You sit down. It takes a moment before you stop listening for the next thing.', 'The seat remembers someone heavier than you.', 'You sit, and let the ship carry you for a while. It has been doing that all along.'],
  yard: ['You sit under the tree. For a while there is no ship, only leaves and somewhere for them to be.', 'Somebody planted these flowers in rows. The rows have had other ideas.', 'The seat is worn smooth in two places, side by side.'],
  bench: ['You sit. Leaves behind you, and nothing at all in front of you, for ever.', 'Two names are cut into the seat, and a year. Someone has gone over the letters again since.', 'You stay until you notice that you have been listening for birds.'],
  elder: ['It was planted in year 2, says the plate. It has been taller than the room for a long time.', 'The bark is worn smooth at the height of a hand. You put yours there too.', 'High up, tied to a branch, a ribbon. It is not faded.'],
  ship: ['The hatch does not know you. Through the glass: two seats, two cups, one coat.', 'Fuelled, by the gauge. It has been ready to leave for a very long time.', 'There is dust on the ladder, and none on the third rung.'],
  wreck: ['Stripped to the frames. Every part has a paper tag, in the same neat hand.', 'The last tag reads: BACK AFTER LUNCH.'],
  berth: ['The clamps are open and the cables have been laid aside, not torn. Whatever stood here was let go properly.', 'The scorch marks point outward. Someone was in a hurry only at the very end.'],
  container: ['Lines on the wall in fives. You stop counting at four hundred.', 'Under them, lower down, a second set. They are at the height a child could reach.'],
  press: ['It stopped halfway. Whatever is under it was going to be a door.'],
  borer: ['The teeth are worn on one side only. There is still rock between them, and it did not come from any world you know.'],
  mirror: ['A face you know, and are still a little surprised by.', 'You try a smile. It takes a moment to arrive.', 'Thinner than you remember. The eyes are the same.', 'You both wait for the other to say something.'],
  coffee: ['The jug is warm. No. It is your hand that is cold.', 'Someone has polished it so often that the maker\'s name is gone.'],
  domeseat: ['The seat tips back further than you are ready for. That is the idea.', 'You lie there with your hands folded, like everybody who ever sat here.', 'Under the armrest somebody has stuck a paper star.'],
  cineseat: ['The seat gives under you, and holds. Good springs.', 'From here the rows go down into the dark like steps into water.', 'Sweet paper under your hand, folded very small.'],
  fountain: ['Dry. The bottom is covered with buttons, one for each wish.'],
  coat: ['A thick blue coat, buttoned to the top and hung up straight. In the pocket: one glove.', 'It has been brushed. There is no frost on the shoulders.'],
  meadow: ['A meadow, painted on glass and lit from behind. Whoever made it had to guess at the colour of grass.', 'There is a thumbprint in the sky, low down on the left, where the paint was still wet.', 'If you stand far enough back it is almost evening.'],
  clock: ['Five hours and some minutes ahead of the others. It has been wound more recently than they have.', 'It is still wrong. You find that you were hoping it would be right.'],
  clocks: ['A hundred clocks, and they agree to the second. Somebody comes here to set them.', 'Under each one, a deck number in pencil.', 'They tick a little out of step with your heart, and then not.'],
  mic: ['It is switched on. You say your name, quietly, and the needle moves.', 'You stand very still. The needle moves again.', 'You can hear your blood. You can hear your eyes move.'],
  jar: ['It has far too many hands for something that lives in water.', 'The label gives a date, a deck, and the words FOUND ASLEEP.', 'One of the jars is empty. The lid has been put back on neatly.', 'It turns, slowly, to keep facing the door.'],
  upside: ['The table is laid for two, on the ceiling. Nothing has fallen.', 'Everything up there is clean. There are footprints beside the chairs.', 'You catch yourself holding on to the wall.'],
  updown: ['A ceiling lamp, screwed to the floor. It is the only thing in here that is where you can reach it.'],
  tank: ['Something has grown round and round the light until it could not get any closer.', 'The pale ones lean your way. When you step aside they are late in following.', 'A brass plate: DO NOT TAP. The glass has a small star in it, at the height of a hand.'],
  valve: ['It turns easily. Somewhere far below, a pipe answers.', 'Three turns, and it stops. The paint on the handle is worn through to the metal, and the metal is bright.', 'Nothing. Then, after a long while, the same number of turns from the other end.']
}
export const CALLS = ['A dial tone. After a century, a dial tone.', 'Breathing. Then, politely, whoever it is waits for you to speak first.', 'A recorded voice reads out section numbers. It leaves out the one you are in.', 'Somebody is humming. They stop when you do not say anything.', 'The line is open to a large room. Far off in it, a telephone is ringing.']
// First words on entering, once per kind of room.
export const ENTER = { planetarium: 'A round white ceiling, and rings of seats all leaning back to look at it.', aquarium: 'The light in here moves. Something small and orange turns, and everything behind it turns too.', pool: 'Tiles, and the smell of a summer indoors. Your steps come back to you a moment late.', core: 'White, warm, and completely silent. There is no door in here. You came in through the wall, like the air.', duct: 'It is round, and it breathes. Everything anybody ever cooked, coughed or sang on these decks went past here.', fanroom: 'The big fan, and behind it a dark round tunnel that goes on. The blades turn slowly enough to count.', drift: 'Your feet leave the floor and do not come back. Somebody padded every wall in here, so that you could stop being careful. Look where you want to go, and push off.', kitchen: 'A kitchen for hundreds. One pot is still on the range, and it has been scrubbed.', freezer: '', dock: 'The deck drops away in front of you, and the far wall is stars.', arbor: 'Air. Real air, with earth in it. They built a forest, and it has gone on without them.', cargobay: 'Stacks of containers, and the night behind them. A light is on in one.', works: 'Machines too big to have been carried in. The ship must have been built around them.', diner: 'Booths, stools, a counter. Any moment somebody will ask what you are having.', cinema: 'Red seats in rows. You sit down in your head before you do anything else.', mall: 'A street of shops, under a roof, inside a ship. Everything is still in the windows.', valves: 'No plan shows this many pipes. Behind them there is a draught.', hearth: 'Somebody has lived well in here. The lamp is on.', modelroom: 'The ship, whole, and no longer than you are. One red light in it.', clockroom: 'Ticking, from every wall.', quiet: 'The hatch shuts and the ship is gone. No hum. No air. Only you.', specimens: 'Lit glass, and what they kept in it.', upside: 'Your stomach turns over before your eyes do.', phones: 'An exchange. Every wire on the ship once came through here.', tank: 'Blue light, and something slow moving in it.', datahall: 'Two decks of machines, still remembering.' }

export const BOTSAY = {
  water: ['It holds the can very still until you have passed.', 'THIS ONE LIKES THE MORNING, it says, and there is no morning.', 'It turns the pot a quarter, so that both sides get some light.', 'TWO HUNDRED MILLILITRES. NOT MORE. It sounds like something it was told by a person.', 'It looks at you, then at the can, then at you. It decides that you are not a plant.'],
  weld: ['DO NOT LOOK AT THE LIGHT.', 'It joins two wires, looks at them, and takes them apart again.', 'WORK ORDER 1 OF 88,412.', 'It lifts one leg to let you see. You nod. It goes on.', 'PART NOT IN STOCK. CONTINUING.']
}
