import { Rng, hash, SECT } from '../ship/core.js'
import { layout } from '../ship/layout.js'
import { sectionName } from '../ship/plan.js'
const FIRST = ['Ines', 'Tomas', 'Oyelaran', 'Mirek', 'Sunniva', 'Dao', 'Halvard', 'Priya', 'Anselm', 'Yuki', 'Corvin', 'Leila', 'Bram', 'Noor', 'Eskil', 'Wren'], LAST = ['Vahl', 'Okonjo', 'Lindqvist', 'Marsh', 'Tanaka', 'Reyes', 'Aurdal', 'Sethi', 'Kowal', 'Brandt', 'Achterberg', 'Ilves']
const NOTES = [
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
  'The bells still ring the watches. I get up for the first one and make the bed. It helps to be late for something.',
  'Pod 6 opened from the inside. The log says it was never occupied.',
  'To whoever takes my bunk: the third panel from the door is loose, and it is a good place for the things you do not want to look at.'
]
const HINT = ['Last login: 00:47 ago   user: ----', 'Last login: 6 days ago   user: maint', 'Last login: 3 hours ago   user: ----', 'Last login: 112 years ago   user: {n}', 'Last login: 91 years ago   user: {n}', 'Last login: 104 years ago   user: {n}', 'Last login: 88 years ago   user: {n}']
export const person = r => r.pick(FIRST) + ' ' + r.pick(LAST)
export function note(seed) { const r = new Rng(hash(seed, 7)); return { who: person(r), year: r.i(38, 97), text: r.pick(NOTES).replace(/\{n\}/g, person(r)) } }
export const lastLogin = seed => { const r = new Rng(hash(seed, 8)); return r.pick(HINT).replace('{n}', person(r).toLowerCase().replace(' ', '.')) }
const CH = { corridor: '.', quarters: 'q', washroom: 'w', galley: 'G', lounge: 'l', closet: ',', shaftroom: ',', storage: 's', utility: 'U', medbay: 'M', lab: 'b', office: 'o', engine: 'E', workshop: 'W', control: 'C', server: 'v', hydro: 'h', ladder: '#', overlook: 'O', observation: 'O', bridge: '=', station: 'T', chapel: 'c', cryo: 'z', mess: 'F', gym: 'g', library: 'r', school: 'e', shower: 'w', laundry: 'n', armory: '!', brig: 'j', morgue: 'x', suitroom: 'A', reactor: 'R', machinehall: 'E', hold: 'S', garden: 'H' }
export function map(room, p) { // the player's sector, drawn from the same function that builds it
  const sx = Math.floor(room.cx / SECT), sz = Math.floor(room.cz / SECT), L = layout(sx, room.cy, sz), out = [], px = Math.floor(p[0] / 4) - sx * SECT, pz = Math.floor(p[2] / 4) - sz * SECT
  for (let z = 0; z < SECT; z++) { let s = '  '; for (let x = 0; x < SECT; x++) { const i = L.grid[z * SECT + x]; s += (x === px && z === pz ? '@' : i === -2 ? 'H' : i < 0 ? ' ' : CH[L.rooms[i].type] || '?') + ' ' } out.push(s) }
  return [`FRAME ${sx + 84}  DECK ${room.cy}  ROW ${sz}   ${L.district ? sectionName(sx, room.cy, sz) : 'THE HOLLOW'}`, '', ...out, '', '. corridor  # ladder  U/E machines  G galley', 'M medical   q bunks   O window      H hall   T tram   ! armoury', 'Your position: @']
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
