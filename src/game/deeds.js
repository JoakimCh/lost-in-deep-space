import { chanceOf, numberOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'
import { percent } from '../lib/numbers.js'

const luck = luckOf('deeds')
// Look first, then do something about it. The first press on a thing reads it (LOOKS in lore.js); after that some
// things can be searched, once, and some can be used, as often as he likes.
// save.looked['room|what|n']: 1 looked at, 2 searched
const POCKET = { choc: 3, crisp: 2, battery: 2, rounds: 2, note: 3, pills: .7, booze: .6 }

// what: [what the button says, what may be in there, how likely, what it is like when there is nothing]
const SEARCH = {
  pockets: ['Look in the bags', POCKET, .6, ['Shoelaces, a comb, a pencil shorter than its own eraser.',
    'Somebody’s teeth. You close the bag very gently.']],
  coat: ['Go through the pockets', POCKET, .5, ['Lint, and a button that belongs to another coat.',
    'A tram ticket, folded into a boat.', 'A shopping list. It says: string, more string.']],
  robe: ['Feel in the other pocket', { pills: 2, seds: 1, choc: 1, note: 1 }, .45, [
    'A handkerchief. You wish you had not.',
    'Half a biscuit. It has become a stone.'
  ]],
  pegs: ['Go through the coats', POCKET, .6, ['Three pockets, three holes.',
    'A whistle with no pea in it. You blow it anyway. Nothing.', 'Sand. Where would anybody get sand?']],
  changing: ['Look through the clothes', { clothes: 5, choc: 1, battery: 1 }, .75, [
    'Nothing here would fit you. You try, for longer than was sensible.'
  ]],
  luggage: ['Open the suitcases', { clothes: 5, booze: 1.5, choc: 2, pills: 1, note: 2, tape: .6 }, .85, [
    'Seventeen socks. Not one pair.',
    'It is packed with other, smaller suitcases.'
  ]],
  cubbies: ['Look in the lunch boxes', { choc: 3, crisp: 3, seeds: 1 }, .6, [
    'A sandwich, in the sense that a fossil is a fish.',
    'An apple core and a tooth. Only one of them was planned.'
  ]],
  shoes: ['Shake out the shoes', { rounds: 1, battery: 1, choc: 1 }, .3, [
    'A pebble. It is the first one you have seen on this ship.',
    'Something with legs walks out, takes offence, and leaves.'
  ]],
  household: ['Look through the boxes', { can: 3, booze: 1, clothes: 3, seeds: 1, tape: 1, battery: 2 }, .85, [
    'Curtains. More curtains. A box marked NOT CURTAINS, with curtains in it.'
  ]],
  linen: ['Feel behind the sheets', { booze: 3, choc: 2, note: 1, clothes: 2 }, .5, [
    'Behind the sheets there are sheets.'
  ]],
  towels: ['Feel behind the towels', { booze: 2, choc: 2, note: 1, clothes: 2 }, .4, ['Only the wall, and more dust.']],
  washing: ['See if anything fits', { clothes: 1 }, .55, [
    'A vest for somebody with three times your chest, or two friends.'
  ]],
  wheelchair: ['Look in the side bag', { pills: 3, vits: 1.5, seds: 1, choc: 2, note: 1 }, .6, [
    'Knitting, a bell with no clapper, and a map to the nearest kitchen.'
  ]],
  barrow: ['Dig in the earth', { seeds: 5, bottle: 1 }, .6, [
    'Earth, all the way down. You have dirty hands and no regrets.'
  ]],
  bar: ['Take a bottle', { booze: 1 }, 1, []],
  letters: ['Look in the hole without a name', { note: 3, choc: 2, battery: 1 }, .7, [
    'Dust, in the shape of a letter.'
  ]],
  pigeonholes: ['Look in the hole without a name', { note: 3, choc: 2, battery: 1 }, .7, [
    'Dust, in the shape of a letter.'
  ]],
  kit: ['Look behind the balls', { bottle: 2, clothes: 2, choc: 1 }, .5, [
    'Another ball. It has been hiding from the others.'
  ]],
  gunboard: ['Feel along the top edge', { rounds: 1 }, .6, ['Dust, and a spare label: OUT.']],
  kiosk: ['Look under the counter', { choc: 3, crisp: 3, bottle: 1, note: 1 }, .9, ['A sign that says BACK SOON.']],
  tubwet: ['Reach for the spoon', { battery: 1, choc: 1 }, .3, ['It is a spoon. You both already knew that.',
    'Your sleeve is wet to the shoulder. The spoon has won.']],
  knitting: ['Look in the basket', { choc: 2, clothes: 2, pills: 1 }, .6, [
    'Eleven needles. You found them with your thumb.'
  ]],
  umbrellas: ['Shake them out', { battery: 1, note: 1, choc: 1 }, .35, [
    'Confetti. Somebody had a better day under here than you.'
  ]],
  picturebooks: ['Shake the books', { note: 3, choc: 1 }, .35, [
    'A pressed flower falls out. You put it back at the page with the bear.'
  ]],
  bottles: ['Look behind them', { booze: 1, filter: 1, gasket: 1 }, .4, ['A glove, thumb up. Encouraging.']],
  peeling: ['Look under the peels', { can: 1, choc: 1 }, .4, ['More peels. They knew how to work, these people.']],
  // things that are only there to be searched
  sofa: ['Feel between the cushions', { battery: 3, rounds: 2, choc: 2, crisp: 2, note: 1 }, .5, [
    'A spoon, a tooth, and something soft that you let go of.',
    'Your arm is in to the elbow. The sofa seems to like it.',
    'Crumbs from before anybody now alive was born.'
  ]],
  basket: ['Dig through the basket', { clothes: 4, choc: 1 }, .5, [
    'Towels. The one at the bottom has opinions about being disturbed.'
  ]],
  suit: ['Look in the suit’s pouch', { battery: 3, pills: 1, meds: 1, choc: 1 }, .5, [
    'A checklist. Everything is ticked except the last line.'
  ]],
  bunk: ['Feel under the mattress', { note: 4, booze: 2, rounds: 1, choc: 2, battery: 1 }, .5, [
    'A slat, a slat, a slat. Your fingers count them for you.',
    'A magazine about bridges. Very thoroughly read.'
  ]],
  tarp: ['Look under the cover', { coil: 1, fuse: 1, battery: 1, can: 1, gasket: 1 }, .5, ['Another cover.',
    'You lift a corner, look, and put it down again. Whoever covered it was right.']]
}

const count = (state, key) => state.felt['do_' + key] = (state.felt['do_' + key] || 0) + 1
const turn = (lines, times) => lines[(times - 1) % lines.length]
const click = (audio, pos, pitch = 1800) => audio.noise(pos, .16, .04, pitch, 2, 'bandpass', .3, .002)

const ACT = { // what: [label, (game, use, save) => text]. Small, and a little true
  winder: ['Use the machine', (game, u) => {
    game.loader.open(u)
    return ''
  }], // loader.js
  extinguisher: ['Empty it', (game, u) => {
    const i = u.room.holds.findIndex(hold =>
      hold.kind === 'foam' &&
      Math.hypot(...hold.from.map((v, index) => (v + hold.to[index]) / 2 + u.room.origin[index] - u.worldPos[index])) <
        .6
    )
    if (i < 0 || game.react.low(u.room, i) === 0) return 'Only the handle clicks.'
    const pos = game.player.pos
    const dir = game.player.dir()
    game.react.foam(u.room, i, [pos[0] + dir[0] * .5, pos[1] + game.player.height - .25, pos[2] + dir[2] * .5], dir, 1)
    return ''
  }],
  scales: ['Weigh yourself', (game, u, state) => {
    game.audio.creak(u.worldPos)
    const weight = 71 + state.food * .07 + state.water * .05 + ((state.poo || 0) + (state.pee || 0)) * .012 +
      game.pack.kg -
      (state.dist || 0) / 9000
    const was = state.felt.kg
    state.felt.kg = weight
    return `${weight.toFixed(1)} kilos${
      was === undefined
        ? ', with your pockets full.'
        : weight > was + .4
        ? `. ${(weight - was).toFixed(1)} up. It must be the boots.`
        : weight < was - .4
        ? `. ${(was - weight).toFixed(1)} less than last time. There is less of you to look after.`
        : '. The same. You step off, pleased with nobody in particular.'
    }`
  }],
  coffee: ['Brew a cup', (game, u, state) => {
    const audio = game.audio
    if (state.ship.power < 4 || !u.room.live && !u.room.lit && state.ship.power < 20) {
      click(audio, u.worldPos, 900)
      return 'It clicks, thinks, and does nothing. You know the feeling.'
    }
    if (game.elapsed < (u.busy || 0)) {
      return 'It is still dripping. You stand there like everybody always stood there.'
    }
    u.busy = game.elapsed + 45
    audio.noise(u.worldPos, .16, 3.5, 700, .7, 'bandpass', .5, .4, 1500)
    state.rest = percent(state.rest + 9)
    state.warmth = percent(state.warmth + 9)
    state.water = percent(state.water + 7)
    game.tally('coffee')
    return turn(['It is black, bitter, and a hundred years old. It is the best thing that has happened to you today.',
      'You drink it standing up. Your hands stop shaking, or start.',
      'You read the cup. It says WORLD’S BEST UNCLE. You feel seen.'], count(state, 'coffee'))
  }],
  cooler: ['Drink a cup', (game, u, state) => {
    if (game.elapsed < (u.busy || 0)) return 'You wait for it to fill. It will not be hurried.'
    const left = u.left = (u.left ?? 3) - 1
    if (left < 0) return 'A sigh, and no water.'
    u.busy = game.elapsed + 4
    game.audio.noise(u.worldPos, .12, .6, 500, 1.5, 'bandpass', .3, .05, 900)
    state.water = percent(state.water + 14)
    game.tally('drunk')
    return turn(['Cold. You look round for somebody to say something about the weather to.',
      'A bubble goes up, as if it approved.', 'You crush the paper cup. It is a very good feeling.'],
      count(state, 'cooler'))
  }],
  // a wheel at a time, over as many visits as he likes. After the sixth it goes, for good
  clocktable: ['Work on the clock', (game, u, state) => {
    if (game.elapsed < (u.busy || 0)) return 'Slowly. The small ones roll.'
    u.busy = game.elapsed + 3
    const wheels = state.felt.wheels = (state.felt.wheels || 0) + 1
    const audio = game.audio
    for (let i = 0; i < 3; i++) after(() => click(audio, u.worldPos, 3600 + i * 300), i * 420)
    if (wheels >= 6) {
      for (let i = 0; i < 24; i++) after(() => audio.tick(u.worldPos, .14), 1500 + i * 500)
    }
    return wheels < 7
      ? ['The big wheel goes in first. You know that much, and now you know it is true.',
        'The second one sits. It turns when you breathe on it.',
        'You drop a screw. You find it with your cheek against the floor.',
        'You take the third one out again, turn it over, and put it back. Better.',
        'The top plate goes on. Four pins, four holes, and for once all at the same time.',
        'You wind it, two turns, and let go. It ticks. You had forgotten that you could make something start.'][
          wheels - 1
        ]
      : turn(['Going. You put it to your ear all the same.',
        'It has gained a minute on all the others. You leave it. It has some catching up to do.'], wheels)
  }],
  clock: ['Wind it', (game, u, state) => {
    for (let i = 0; i < 7; i++) after(() => click(game.audio, u.worldPos, 1400 + i * 90), i * 190)
    return turn(['Seven turns. It ticks a little louder, out of gratitude or spite.',
      'You set it right. By the time you let go it is wrong again.'], count(state, 'clock'))
  }],
  eyechart: ['Read it with one eye', (game, u, state) => {
    const bad = Math.max(0, 40 - state.rest) / 10 + (state.drunk || 0) / 15 + (state.ill ? 1 : 0)
    return bad > 3
      ? 'E. Two Es. They are dancing.'
      : bad > 1
      ? 'You get to the fourth line, and then you begin to invent.'
      : 'Down to the bottom line, with the left. The right one waits its turn, and does as well.'
  }],
  bicycle: ['Ride for a while', (game, u, state) => {
    if (game.elapsed < (u.busy || 0)) return 'You are still getting your breath back.'
    if (state.food < 12) return 'You get one foot on the pedal, and your stomach says no.'
    u.busy = game.elapsed + 12
    for (let i = 0; i < 16; i++) {
      after(() => game.audio.noise(u.worldPos, .09, .16, 700 + (i % 2) * 160, 2, 'bandpass', .3, .04),
        i * 260 * (1 - i * .018))
    }
    state.warmth = percent(state.warmth + 14)
    state.food = percent(state.food - 3)
    state.water = percent(state.water - 3)
    state.rest = percent(state.rest - 2)
    state.felt.km = (state.felt.km || 0) + 2
    return `Two kilometres, and the wall is as near as it was. ${state.felt.km} in all. ${
      turn(['You are warm.', 'You ring a bell that is not there.', 'You lean into a corner nobody else can see.'],
        count(state, 'bike'))
    }`
  }],
  wallbars: ['Do pull-ups', (game, u, state) => {
    const done = Math.max(0, Math.round((state.food + state.rest) / 16 - 2 - (state.drunk || 0) / 12))
    const best = state.felt.pull || 0
    state.felt.pull = Math.max(best, done)
    state.rest = percent(state.rest - 2)
    state.warmth = percent(state.warmth + 5)
    game.audio.creak(u.worldPos)
    return done < 1
      ? 'You hang there like washing.'
      : `${done}. ${
        done > best && best
          ? 'One for the book.'
          : done > 8
          ? 'The last one with a sound you have not made before.'
          : 'You say the last number twice.'
      }`
  }],
  typist: ['Type something', (game, u, state) => {
    for (let i = 0; i < 14; i++) {
      after(() => click(game.audio, u.worldPos, 2100 + luck.random() * 700), i * 110 + luck.random() * 60)
    }
    return turn(['THE QUICK BROWN RAT JUMPS OVER THE LAZY MAN', 'DEAR ALL. I AM STILL HERE. PLEASE ADVISE.',
      'ALL WORK AND NO PLAY. No. You pull the paper out before it becomes a habit.',
      'TO WHOM IT MAY CONCERN: IT DOES NOT SEEM TO CONCERN ANYBODY.',
      'You type your name. You look at it. It is spelt right, you think.'], count(state, 'type'))
  }],
  knit: null,
  horse: ['Climb on', (game, u, state) => {
    game.audio.creak(u.worldPos)
    return turn(['Your feet reach the floor on both sides. You go nowhere, at a gallop.',
      'Yes, you say, quietly. Yes, we are nearly there.', 'It is the only one aboard who has never let you down.'],
      count(state, 'horse'))
  }],
  cake: ['Try the cake', (game, u, state) => {
    click(game.audio, u.worldPos, 3000)
    state.health = percent(state.health - 1)
    return turn(['Your tooth finds a cherry. The cherry wins.',
      'You lick it. Somewhere, very far in, there is still sugar.',
      'You put it back. It makes the sound of a brick being put back.'], count(state, 'cake'))
  }],
  jigsaw: ['Try a piece', (game, u, state) => {
    const jig = state.felt.jig = (state.felt.jig || 0) + (luck.chance(.55) ? 1 : 0)
    const was = u.k
    u.k = jig
    click(game.audio, u.worldPos, 1200)
    return jig === was
      ? pick(['It does not fit. You turn it round. It does not fit the other way either.',
        'It nearly fits. You press. You take it out again, ashamed.'])
      : jig < 7
      ? `It fits. ${7 - jig} to go.`
      : jig === 7
      ? 'The last piece. A house on a hill, with weather. There is a light in one window, and you had not seen that before.'
      : 'It is finished. You stroke it flat with your hand, once.'
  }],
  patience: ['Move a card', (game, u, state) => {
    game.audio.noise(u.worldPos, .1, .12, 2600, .8, 'bandpass', .3, .02)
    const done = count(state, 'pat')
    return done === 4
      ? 'It comes out. Four moves, exactly. You look up to tell somebody.'
      : pick(['The black six on the red seven.', 'You turn one over. It is the card you needed, one move ago.',
        'You cheat, a little. Nobody at this table minds.'])
  }],
  cards: ['Play the hand by the door', (game, u, state) => {
    game.audio.noise(u.worldPos, .1, .2, 2400, .8, 'bandpass', .3, .02)
    return luck.chance(.5)
      ? 'You win. You look round the table at their faces. They take it well.'
      : 'You lose, against three chairs. The empty one to the left was bluffing.'
  }],
  globe: null,
  stopclock: ['Give it a knock', (game, u, state) => {
    game.audio.clunk(u.worldPos)
    return turn(['The minute hand jumps one minute, and stops. That was all it had.',
      'Nothing. It has made up its mind.'], count(state, 'stop'))
  }],
  telly: ['Hit it on the side', (game, u, state) => {
    game.audio.clunk(u.worldPos)
    game.audio.noise(u.worldPos, .1, .5, 3000, .5, 'highpass', .3, .02)
    return turn(['A white dot, in the middle. It looks at you, and goes out.',
      'Everybody knows this is how it is done. It does not know.',
      'For a second there is a voice, saying “... and warmer towards the evening”.'], count(state, 'telly'))
  }],
  tellyon: ['Change the channel', (game, u, state) => {
    click(game.audio, u.worldPos, 900)
    return turn(['The same line, only more to the left.', 'A test picture. You watch it to the end.',
      'Snow. You find it surprisingly gripping.'], count(state, 'tellyon'))
  }],
  tickets: ['Press the button', (game, u, state) => {
    click(game.audio, u.worldPos, 1100)
    const done = count(state, 'ticket')
    after(() => game.audio.noise(u.worldPos, .1, .5, 1500, 1.2, 'bandpass', .3, .05), 400)
    return done % 4 === 0
      ? 'A ticket. You did not expect that, and neither did the machine. ADULT, SINGLE, it says. You feel that this is a private matter.'
      : pick(['It hums, and keeps your place in the queue. You are number one.',
        'EXACT CHANGE ONLY. You pat your pockets, out of habit.'])
  }],
  bust: ['Rub its nose for luck', (game, u, state) => {
    state.felt.luck = state.hours
    return turn(['It is smooth and cold. You feel luckier. That is probably how it works.',
      'For luck. You need it more than the nose does.', 'You give it your best side. It has only the one.'],
      count(state, 'bust'))
  }],
  rabbit: ['Hold it for a while', (game, u, state) => {
    state.rest = percent(state.rest + (game.elapsed > (u.busy || 0) ? 4 : 0))
    u.busy = game.elapsed + 90
    return turn(['It smells of dust and of somebody asleep. You stand there longer than you planned.',
      'You tell it a few things. It does not pass them on.', 'You put it back where it can see the door.'],
      count(state, 'rabbit'))
  }],
  bowl: ['Tap on the glass', (game, u, state) => {
    click(game.audio, u.worldPos, 2600)
    return turn(['They all turn at once. You feel you should have prepared something.',
      'One of them comes up, opens its mouth, and closes it. You nod.'], count(state, 'bowl'))
  }],
  fishfood: ['Taste it', (game, u, state) => {
    state.food = percent(state.food + 1)
    return turn(['Salty. Not bad. You check that the fish did not see it.',
      'You take another pinch. This is how it starts.'], count(state, 'flakes'))
  }],
  records: ['Run against the clock', (game, u, state) => {
    const otherLap = 52 + luck.random() * 30 + (state.rest < 40 ? 14 : 0)
    const lap = state.felt.lap
    state.rest = percent(state.rest - 4)
    state.warmth = percent(state.warmth + 10)
    if (!lap || otherLap < lap) state.felt.lap = otherLap
    return `You run on the spot and count out loud. ${otherLap.toFixed(1)} seconds. ${
      !lap
        ? 'It is a start.'
        : otherLap < lap
        ? 'Your best yet. You would like it written up there.'
        : `Your best is still ${lap.toFixed(1)}.`
    }`
  }],
  telegraph: ['Move the lever', (game, u, state) => {
    game.audio.clunk(u.worldPos)
    after(() => game.audio.boom(u.worldPos), 900)
    return turn(['HALF AHEAD. Nothing changes. You wait, and put it back.',
      'STOP. You look at the floor. The floor goes on humming. You put it back, quickly.'], count(state, 'tele'))
  }],
  switchboard: ['Plug in a cord', (game, u, state) => {
    game.audio.clunk(u.worldPos)
    return pick(['It rings, far away, eleven times. You had begun to hope.',
      'A kitchen. You can hear a tap drip. You say hello to it.',
      'A hum, and under the hum somebody else’s hum. You pull the cord.', 'Engaged.'])
  }],
  trike: ['Give it a push', (game, u, state) => {
    for (let i = 0; i < 5; i++) {
      after(() => game.audio.tone(u.worldPos, .04, .16, 1250 - i * 40, 1500 - i * 40, 'triangle', .5, .05), i * 380)
    }
    return turn(['Squeak, squeak, squeak. It stops of its own accord.',
      'You think about sitting on it. You are a grown man. You think about it again.'], count(state, 'trike'))
  }],
  kites: ['Run with one', (game, u, state) => {
    state.rest = percent(state.rest - 2)
    return turn(['Six steps, and it is up. Then the wall.',
      'It follows you like a dog. It would have been a good kite.'], count(state, 'kite'))
  }],
  mugs: ['Take one down and polish it', (game, u, state) => {
    click(game.audio, u.worldPos, 3200)
    return turn(['You can see yourself in it now. You hang it back facing the wall.',
      'The name on it is Bo. Good morning, Bo.'], count(state, 'mug'))
  }],
  linemap: ['Press “You are here”', (game, u) => {
    click(game.audio, u.worldPos, 1500)
    return 'A small lamp lights beside your stop, and one beside the last. The rest have gone.'
  }],
  plates: ['Straighten one', (game, u, state) => {
    click(game.audio, u.worldPos, 2800)
    return 'There. Now all the others are crooked.'
  }],
  gallery: ['Hang one straight', (game, u, state) => {
    click(game.audio, u.worldPos, 1600)
    return turn(['A blue animal with five legs, or four and a tail. You step back. Yes.',
      'You find the one you would have been proud of.'], count(state, 'gal'))
  }],
  fountain: ['Throw in a button', (game, u, state) => {
    click(game.audio, u.worldPos, 3400)
    return turn(['One from your cuff. It clicks among the others. You do not say what you wished.',
      'You have fewer buttons now, and the same wish.'], count(state, 'wish'))
  }],
  tub: ['Lie down in it', (game, u, state) => {
    const keep = game.elapsed > (u.busy || 0)
    u.busy = game.elapsed + 200
    if (keep) state.rest = percent(state.rest + 5)
    return turn(['It is cold for a minute, and then it is only you and a tap. You nearly fall asleep.',
      'You cross your boots on the rim. The ship hums in the iron, right through your back.'], count(state, 'tub'))
  }]
}

ACT.bathscale = ACT.scales
for (const key in ACT) {
  if (!ACT[key]) delete ACT[key]
}
function pick(choices) {
  return luck.pick(choices)
}

export class Deeds {
  constructor(game) {
    this.game = game
  }
  key(u) {
    return `${u.room.id}|${u.what}|${u.number}`
  }
  get done() {
    return this.game.save.looked ||= {}
  }
  seen(u) {
    if (SEARCH[u.what] || ACT[u.what]) this.done[this.key(u)] ||= 1
  } // he has read it

  offer(u) { // what he can do with it now, or nothing
    const done = this.done[this.key(u)] || (u.type === 'search' ? 1 : 0)
    if (!done) return null
    const search = SEARCH[u.what]
    const start = ACT[u.what]
    if (search && done < 2) return { label: search[0], act: () => this.search(u, search) }
    return start
      ? { label: start[0], act: () => {
        if (this.game.elapsed < (this.next || 0)) return
        this.next = this.game.elapsed + .7
        const result = start[1](this.game, u, this.game.save)
        if (result) this.game.ui.say(result, 5 + result.length / 40)
      } }
      : null
  }

  spent(u) {
    return u.type === 'search' && this.done[this.key(u)] > 1
  }

  search(u, [, table, often, none]) {
    const game = this.game
    const state = game.save
    const audio = game.audio
    const seed = numberOf('drawer', u.room.room.seed, u.number)
    if (game.elapsed < (this.next || 0)) return
    this.next = game.elapsed + 1.4
    this.done[this.key(u)] = 2
    game.tally('searched')
    for (let i = 0; i < 4; i++) {
      after(() => audio.noise(u.worldPos, .13, .2, 700 + luck.random() * 900, .7, 'bandpass', .4, .05), i * 240)
    }
    after(() => {
      if (game.dead) return
      if (chanceOf('found any', seed) < often) {
        const keys = Object.keys(table)
        let roll = chanceOf('found what', seed) * keys.reduce((sum, kind) => sum + table[kind], 0)
        let found = keys[0]
        for (const kind of keys) {
          if ((roll -= table[kind]) < 0) {
            found = kind
            break
          }
        }
        return game.take({ kind: found, seed: numberOf('found which', seed) % 1e6, room: u.room,
          key: 'in:' + this.key(u) })
      }
      if (chanceOf('comes down', seed) < .12) {
        game.shake = Math.max(game.shake, .4)
        audio.squeak(u.worldPos)
        return game.ui.say(
          pick(['Something runs over your hand and is gone. So are you, nearly.',
            'Something in there bites you, not hard, and not twice.']),
          5
        )
      }
      game.ui.say(none.length ? none[numberOf('nothing there', seed) % none.length] : 'Nothing.', 5)
    }, 950)
  }
}
