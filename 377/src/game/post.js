// The pneumatic post. Every deck once sent its letters through pipes in the walls, and there is still air in them. He
// keys in an address (deck, section),
// puts a slip of paper in a capsule and lets it go. If he later stands at that very station himself, his own slip is
// waiting. Otherwise: Hours later, while he stands near any station, something comes back: mostly his own words
// returned, or a letter that lost its way
// a long time ago, and sometimes neither. save.post = { out: [[what, hour, address]], count: come back, last: hour,
// dead: letters read, sent: { what: times } }
import { Mesh } from '../lib/things.js'
import { capsule } from '../ship/post.js'
import { Geo } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { sectionName, address, where, floodAt } from '../ship/plan.js'
import { cap } from './dev.js'
import { Dice, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('post')
const WAIT = 5
const DEAD = 14 // ship hours before an answer, and between lost letters

const SLIPS = {
  any: ['Is anybody there?', 'Three words, and you read them over twice.'],
  here: [null, 'It feels strange to have an address.'],
  thanks: ['Thank you.', 'You do not know who for. It seemed due.'],
  where: ['Where did everybody go?', 'You fold it before you can think better of it.'],
  good: ['Good morning.', 'It may well be, somewhere along the pipe.']
}

// what comes of each. A line in quotes is written on something. In order, then only lost letters
const BACK = {
  any: [
    'Your own slip. It has been stamped at four stations: NOT KNOWN HERE. NOT KNOWN HERE. NOT KNOWN HERE. TRY FORWARD.',
    'Your own slip, unfolded and folded again along another line. Nothing is written on it.',
    'A clean slip of paper. In the middle, in pencil, one small full stop. As if somebody had begun.'
  ],
  here: ['Your slip, with a stamp across it: ADDRESS NOTED.',
    'A printed card. “Your station has been inactive for a long time. Service has been resumed.” The date has been left blank.',
    'Your slip. Somebody has corrected the spelling of the section.'],
  thanks: ['An empty capsule. It is warm on one side, the way a thing is that has been held.',
    'Three sweets in yellow paper. They have not gone hard.',
    'Your slip. Under your words the same words, in another hand.'],
  where: ['Your slip, stamped: QUESTIONS ARE ANSWERED ON THURSDAYS.',
    'Your slip. Somebody has underlined the word “everybody”.',
    'A pressed flower. Nothing else. You turn the capsule upside down to be sure.'],
  good: ['Your slip, stamped: RECEIVED WITH PLEASURE. You remind yourself that a stamp does not mean anything.',
    '“Good night,” it says, on the back of a laundry list. That is the right answer to the wrong half of the day.',
    'A tea bag, dry and wrapped in a page of an old timetable.']
}

// from this answer on it counts as a sign of somebody
const GIFT = { thanks: { 1: 'can' }, good: { 2: 'bottle' } }
const ODD = { any: 2, here: 2, thanks: 2, where: 1, good: 1 }

const LOST = [ // letters that went round and round
  [
    'Dear Ode, by the time this reaches you I will have walked over and told you myself. Laugh when I come in as if you had not read it.',
    'Halvard, tram shed',
    61
  ],
  ['To the laundry. The blue one was not mine. I have grown fond of it. Please consider the matter closed.', 'Cabin 9',
    112],
  ['To whom it may concern: it does not seem to concern anybody. I shall go on writing every week all the same.',
    'Station 31', 148],
  ['Papa. I am sending you the tooth. Put it under your own pillow and tell me what happens.', 'Ines, six years old',
    87],
  ['Knight to f3. I know you have been waiting. The pipe took this one through the kitchens, by the smell of it.',
    'Teodor', 93],
  ['Knight to f3 noted. I moved my bishop in the spring. Did you not get it? Teodor? I will leave the board standing.',
    'Wen', 95],
  ['Send no more oranges. We are thankful, but there is no more floor.', 'The mess hall', 120],
  ['I heard you singing through the pipe. You must have left the hatch open. Please leave the hatch open.', 'no name',
    131],
  ['This is a test of the line. This is a test of the line. Lunch was good. This is a test of the line.',
    'Post office, forward', 12],
  ['I have put your name down for the window on the ninth. You need not talk to me. We could just both be there.',
    'M., Records', 104],
  [
    'Whoever finds this: the third pipe from the left sings in F when the pumps start. I have never been able to tell anybody without sounding mad.',
    'Post office, night watch',
    139
  ],
  [
    'Enclosed: one button. You lost it on the stairs, and you were in such a good mood that I did not like to run after you.',
    'Somebody on the deck below yours',
    76
  ],
  [
    'We were eleven in the post office when I started. Now I sort the letters, carry them to the other end of the room, and open them there.',
    'Post office, the last of us',
    163
  ]
]

const secOf = room => room.id.split(',').slice(0, 3).map(Number)
const addrOf = use => address(...secOf(use.room.room))
const LETTERS = 'ABCDEVWXYZ'

export class Post {
  constructor(game) {
    this.game = game
    game.save.post ||= { out: [], count: 0, last: game.save.hours, dead: 0, sent: {} }
    const geo = new Geo(new Dice(3))
    geo.solid = false
    geo.dirt = 0
    capsule(geo, 0, 0, 0)
    this.mesh = new Mesh(toGeometry(geo.finish()), game.renderer.surface)
    this.mesh.visible = false
    game.renderer.scene.add(this.mesh)
    this.near = 0
    this.in = null
    this.here = null
  }

  due(at) {
    const post = this.game.save.post
    const hours = this.game.save.hours
    const own = post.out.findIndex(origin => origin[2] && origin[2] === at && hours - origin[1] > .02)
    if (own >= 0) return own
    const i = post.out.findIndex(origin => hours - origin[1] > WAIT)
    return i >= 0 ? i : post.dead < LOST.length && hours - post.last > DEAD ? -2 : -1
  }

  update(dt) { // something arrives only while he is close enough to hear it
    const game = this.game
    const pos = game.player.pos
    const audio = game.audio
    if (this.here) {
      const worldPos = this.here.worldPos
      const origin = game.renderer.origin
      this.mesh.position.set(worldPos[0] - origin[0], worldPos[1] - origin[1], worldPos[2] - origin[2])
      if (!game.world.rooms.has(this.here.id)) {
        this.here = null
        this.mesh.visible = false
      }
    }
    if (this.in) {
      const here = this.in
      here.time += dt
      if (here.time > here.knocks * .22 && here.time < 2.5) {
        here.knocks++
        const fade = 1 - here.time / 2.6
        audio.noise([here.worldPos[0] + fade * 7, here.worldPos[1] + 1.6, here.worldPos[2] + fade * 5],
          .1 + .2 * (1 - fade), .09, 1500 + luck.random() * 900, 2.2, 'bandpass', .6, .004)
        audio.tone([here.worldPos[0] + fade * 7, here.worldPos[1] + 1.6, here.worldPos[2]], .06, .2,
          300 + 160 * (1 - fade), 340 + 160 * (1 - fade), 'triangle', .6, .05)
      }
      if (here.time > 2.7) {
        this.in = null
        this.here = here
        this.mesh.rotation.set(0, here.facing, 1.35)
        this.mesh.visible = true
        audio.clunk(here.worldPos)
        audio.noise(here.worldPos, .3, .5, 3300, .8, 'bandpass', .5, .02, 900)
        game.ui.say('Something drops into the tray.', 4)
      }
      return
    }
    if (this.here || (this.near -= dt) > 0) return
    this.near = 1
    let station = null
    for (const room of game.world.collidersNear(pos)) {
      for (const use of room.uses) {
        if (use.type === 'post' &&
          Math.hypot(use.worldPos[0] - pos[0], use.worldPos[1] - pos[1] - 1, use.worldPos[2] - pos[2]) < 7)
        {
          station = use
        }
      }
    }
    if (!station || this.due(addrOf(station)) === -1) {
      this.stood = 0
      return
    }
    if ((this.stood = (this.stood || 0) + 1) < 4) return
    this.stood = 0
    this.in = { id: station.room.id, worldPos: [station.worldPos[0], station.worldPos[1] - .47, station.worldPos[2]],
      facing: station.face ?? 0, time: 0, knocks: 0, use: station }
  }

  target(u) {
    const game = this.game
    if (this.in?.use === u) {
      return { label: 'The pipe', sub: 'Something is coming', act: () => {} }
    }
    if (this.here?.use === u) return { label: 'Open the capsule', act: () => this.open() }
    return { label: 'Pneumatic post', sub: game.save.post.out.length ? 'Nothing in the tray' : 'Station ' + addrOf(u),
      act: () => this.write(u) }
  }

  open() {
    const game = this.game
    const save = game.save
    const post = save.post
    const addr = addrOf(this.here.use)
    const i = this.due(addr)
    let mark = ''
    const say = (text, seconds) => game.ui.say(mark + text, seconds)
    this.here = null
    this.mesh.visible = false
    game.audio.pick()
    post.count++
    if (i >= 0) {
      const [key, , to] = post.out.splice(i, 1)[0]
      const sec = where(to)
      game.store()
      if (to && to === addr) {
        return say(
          post.self++
            ? 'Your own slip. It knew the way.'
            : (post.self = 1,
              'Your own slip, just as you folded it. Sent to this address, and here it is. The pipes still know every station by heart.'),
          8
        )
      }
      if (to) mark = `Returned from ${to}.\n`
      if (sec && floodAt(...sec)) {
        return say('Your slip, wet through. The ink has run down to the edge and stopped there.', 8)
      }
      const count = post.back?.[key] || 0
      ;(post.back ||= {})[key] = count + 1
      if (count < BACK[key].length) {
        if (count >= ODD[key]) save.hints++
        const it = GIFT[key]?.[count]
        if (it) game.give(it)
        game.store()
        return say(BACK[key][count], 11)
      }
      if (post.dead >= LOST.length) return say('Your own slip, soft with travelling.', 5)
    }
    const place = LOST[post.dead++]
    post.last = save.hours
    if (!place) return say('An empty capsule. The felt is worn through.', 5)
    save.notes.push({ text: place[0], who: place[1], year: place[2] })
    say(`A letter that has been under way since year ${place[2]}.\n“${place[0]}”\n${place[1]}`, 14)
    game.store()
  }

  write(u) {
    const game = this.game
    const save = game.save
    const post = save.post
    if (post.out.length > 1) {
      return game.ui.say('The rack is empty. Your capsules are still out there somewhere, going round.', 6)
    }
    const room = u.room.room
    const from = addrOf(u)
    const at = `I am in ${cap(sectionName(...secOf(room)))}, deck ${room.cy}.`
    const element = (tag, className, textContent) => {
      const element = document.createElement(tag)
      if (className) element.className = className
      if (textContent !== undefined) element.textContent = textContent
      return element
    }
    const box = element('div', 'post')
    const scr = element('div', 'scr')
    const keys = element('div', 'keys')
    const slips = element('div', 'row')
    let pick
    let to = ''
    const press = key => {
      if (key === '<') {
        to = to.slice(0, -1)
      } else if (to.length < 5) {
        const place = to.length === 4
        if (place
          ? !LETTERS.includes(key)
          : !/\d/.test(key) || to.length === 0 && key > '5' || to.length === 2 && key > '8')
        {
          return
        }
        to += key
      }
      game.audio.tone(u.worldPos, .04, .05, 900, 900, 'square', .1, .004)
      show()
    }
    const full = () => to.length === 5 ? `${to.slice(0, 2)}:${to.slice(2)}` : null
    const show = () => {
      const address = full()
      const section = address && where(address)
      const padded = to.padEnd(5, '_')
      scr.replaceChildren(element('small', '', `THIS STATION  ${from}`),
        element('b', '', `TO  ${padded.slice(0, 2)}:${padded.slice(2)}`), element('small', '', !address
          ? to.length < 2 ? 'DECK, TWO FIGURES' : to.length < 4 ? 'SECTION, TWO FIGURES' : 'SECTION, LETTER'
          : !section
          ? 'NO SUCH STATION'
          : address === from
          ? 'THAT IS HERE'
          : `${sectionName(...section)}  DECK ${section[1]}`))
      for (const child of keys.children) {
        const kind = child.dataset.k
        child.disabled = kind === '<'
          ? !to
          : to.length > 4 || (to.length === 4 ? !LETTERS.includes(kind) : !/\d/.test(kind))
      }
      for (const child of slips.children) child.disabled = !section
    }
    for (const key of [...'1234567890', ...LETTERS, '<']) {
      const button = element('button', 'btn', key === '<' ? 'Clear' : key)
      button.dataset.k = key
      button.onclick = () => press(key)
      keys.append(button)
    }
    game.freeze()
    for (const [code, [key]] of Object.entries(SLIPS)) {
      const button = element('button', 'btn', key || at)
      button.onclick = () => {
        pick = code
        game.ui.close()
      }
      slips.append(button)
    }
    const typed = event => {
      if (!box.isConnected) return removeEventListener('keydown', typed, true)
      const key = event.key === 'Backspace' ? '<' : event.key.toUpperCase()
      if (key === '<' || /^[0-9A-Z]$/.test(key)) {
        event.preventDefault()
        event.stopPropagation()
        press(key)
      }
    }
    addEventListener('keydown', typed, true)
    box.append(scr, keys, element('h3', '', 'What the slip says'), slips)
    show()
    game.ui.panel('Pneumatic post', box, () => {
      game.resume()
      if (!pick) return
      const audio = game.audio
      const worldPos = u.worldPos
      const up = [worldPos[0], worldPos[1] + 1.5, worldPos[2]]
      post.out.push([pick, save.hours, full()])
      post.sent[pick] = (post.sent[pick] || 0) + 1
      audio.clunk(worldPos)
      after(() => {
        audio.noise(worldPos, .4, .7, 900, .8, 'bandpass', .6, .02, 4200)
        for (let i = 0; i < 14; i++) {
          after(
            () =>
              audio.noise([up[0] + i * .9, up[1] + i * .3, up[2]], .26 * (1 - i / 15), .08, 1500 + luck.random() * 900,
                2.2, 'bandpass', .7, .004),
            250 + i * (120 + i * 5)
          )
        }
      }, 380)
      game.ui.say(
        post.count || post.out.length > 1
          ? SLIPS[pick][1]
          : 'It takes the capsule out of your fingers. You listen to it rattle away through the walls, for longer than you would have thought.',
        8
      )
      game.store()
    })
  }
}
