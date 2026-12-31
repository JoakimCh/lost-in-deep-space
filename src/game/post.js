// The pneumatic post. Every deck once sent its letters through pipes in the walls, and there is still air in them. He
// keys in an address (deck, section),
// puts a slip of paper in a capsule and lets it go. If he later stands at that very station himself, his own slip is
// waiting. Otherwise: Hours later, while he stands near any station, something comes back: mostly his own words
// returned, or a letter that lost its way
// a long time ago, and sometimes neither. save.post = { out: [[what, hour, address]], n: come back, last: hour, dead:
// letters read, sent: { what: times } }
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
    'Halvard, deck 4',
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
  ['Send no more oranges. We are thankful, but there is no more floor.', 'Mess hall, deck 5', 120],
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
    'Somebody on deck 2',
    76
  ],
  [
    'We were eleven in the post office when I started. Now I sort the letters, carry them to the other end of the room, and open them there.',
    'Post office, the last of us',
    163
  ]
]

const secOf = r => r.id.split(',').slice(0, 3).map(Number)
const addrOf = u => address(...secOf(u.room.room))
const LETTERS = 'ABCDEVWXYZ'

export class Post {
  constructor(game) {
    this.g = game
    game.save.post ||= { out: [], n: 0, last: game.save.hours, dead: 0, sent: {} }
    const g = new Geo(new Dice(3))
    g.solid = false
    g.dirt = 0
    capsule(g, 0, 0, 0)
    this.m = new Mesh(toGeometry(g.finish()), game.R.mat)
    this.m.visible = false
    game.R.scene.add(this.m)
    this.near = 0
    this.in = null
    this.here = null
  }

  due(at) {
    const p = this.g.save.post
    const h = this.g.save.hours
    const own = p.out.findIndex(o => o[2] && o[2] === at && h - o[1] > .02)
    if (own >= 0) return own
    const i = p.out.findIndex(o => h - o[1] > WAIT)
    return i >= 0 ? i : p.dead < LOST.length && h - p.last > DEAD ? -2 : -1
  }

  update(dt) { // something arrives only while he is close enough to hear it
    const g = this.g
    const P = g.pl.p
    const A = g.audio
    if (this.here) {
      const w = this.here.w
      const O = g.R.O
      this.m.position.set(w[0] - O[0], w[1] - O[1], w[2] - O[2])
      if (!g.w.rooms.has(this.here.id)) {
        this.here = null
        this.m.visible = false
      }
    }
    if (this.in) {
      const q = this.in
      q.t += dt
      if (q.t > q.k * .22 && q.t < 2.5) {
        q.k++
        const a = 1 - q.t / 2.6
        A.noise([q.w[0] + a * 7, q.w[1] + 1.6, q.w[2] + a * 5], .1 + .2 * (1 - a), .09, 1500 + luck.f() * 900, 2.2,
          'bandpass', .6, .004)
        A.tone([q.w[0] + a * 7, q.w[1] + 1.6, q.w[2]], .06, .2, 300 + 160 * (1 - a), 340 + 160 * (1 - a), 'triangle',
          .6, .05)
      }
      if (q.t > 2.7) {
        this.in = null
        this.here = q
        this.m.rotation.set(0, q.f, 1.35)
        this.m.visible = true
        A.clunk(q.w)
        A.noise(q.w, .3, .5, 3300, .8, 'bandpass', .5, .02, 900)
        g.ui.say('Something drops into the tray.', 4)
      }
      return
    }
    if (this.here || (this.near -= dt) > 0) return
    this.near = 1
    let b = null
    for (const r of g.w.collidersNear(P)) {
      for (const u of r.uses) {
        if (u.t === 'post' && Math.hypot(u.w[0] - P[0], u.w[1] - P[1] - 1, u.w[2] - P[2]) < 7) {
          b = u
        }
      }
    }
    if (!b || this.due(addrOf(b)) === -1) {
      this.stood = 0
      return
    }
    if ((this.stood = (this.stood || 0) + 1) < 4) return
    this.stood = 0
    this.in = { id: b.room.id, w: [b.w[0], b.w[1] - .47, b.w[2]], f: b.face ?? 0, t: 0, k: 0, u: b }
  }

  target(u) {
    const g = this.g
    if (this.in?.u === u) {
      return { label: 'The pipe', sub: 'Something is coming', f: () => {} }
    }
    if (this.here?.u === u) return { label: 'Open the capsule', f: () => this.open() }
    return { label: 'Pneumatic post', sub: g.save.post.out.length ? 'Nothing in the tray' : 'Station ' + addrOf(u),
      f: () => this.write(u) }
  }

  open() {
    const g = this.g
    const s = g.save
    const p = s.post
    const at = addrOf(this.here.u)
    const i = this.due(at)
    let mark = ''
    const say = (t, q) => g.ui.say(mark + t, q)
    this.here = null
    this.m.visible = false
    g.audio.pick()
    p.n++
    if (i >= 0) {
      const [k, , to] = p.out.splice(i, 1)[0]
      const sec = where(to)
      g.store()
      if (to && to === at) {
        return say(
          p.self++
            ? 'Your own slip. It knew the way.'
            : (p.self = 1,
              'Your own slip, just as you folded it. Sent to this address, and here it is. The pipes still know every station by heart.'),
          8
        )
      }
      if (to) mark = `Returned from ${to}.\n`
      if (sec && floodAt(...sec)) {
        return say('Your slip, wet through. The ink has run down to the edge and stopped there.', 8)
      }
      const n = p.back?.[k] || 0
      ;(p.back ||= {})[k] = n + 1
      if (n < BACK[k].length) {
        if (n >= ODD[k]) s.hints++
        const it = GIFT[k]?.[n]
        if (it) g.give(it)
        g.store()
        return say(BACK[k][n], 11)
      }
      if (p.dead >= LOST.length) return say('Your own slip, soft with travelling.', 5)
    }
    const L = LOST[p.dead++]
    p.last = s.hours
    if (!L) return say('An empty capsule. The felt is worn through.', 5)
    s.notes.push({ text: L[0], who: L[1], year: L[2] })
    say(`A letter that has been under way since year ${L[2]}.\n“${L[0]}”\n${L[1]}`, 14)
    g.store()
  }

  write(u) {
    const g = this.g
    const s = g.save
    const p = s.post
    if (p.out.length > 1) {
      return g.ui.say('The rack is empty. Your capsules are still out there somewhere, going round.', 6)
    }
    const r = u.room.room
    const from = addrOf(u)
    const at = `I am in ${cap(sectionName(...secOf(r)))}, deck ${r.cy}.`
    const el = (t, c, x) => {
      const e = document.createElement(t)
      if (c) e.className = c
      if (x !== undefined) e.textContent = x
      return e
    }
    const box = el('div', 'post')
    const scr = el('div', 'scr')
    const keys = el('div', 'keys')
    const slips = el('div', 'row')
    let pick
    let to = ''
    const press = k => {
      if (k === '<') {
        to = to.slice(0, -1)
      } else if (to.length < 5) {
        const L = to.length === 4
        if (L ? !LETTERS.includes(k) : !/\d/.test(k) || to.length === 0 && k > '5' || to.length === 2 && k > '8') {
          return
        }
        to += k
      }
      g.audio.tone(u.w, .04, .05, 900, 900, 'square', .1, .004)
      show()
    }
    const full = () => to.length === 5 ? `${to.slice(0, 2)}:${to.slice(2)}` : null
    const show = () => {
      const a = full()
      const w = a && where(a)
      const t = to.padEnd(5, '_')
      scr.replaceChildren(el('small', '', `THIS STATION  ${from}`), el('b', '', `TO  ${t.slice(0, 2)}:${t.slice(2)}`),
        el('small', '', !a
          ? to.length < 2 ? 'DECK, TWO FIGURES' : to.length < 4 ? 'SECTION, TWO FIGURES' : 'SECTION, LETTER'
          : !w
          ? 'NO SUCH STATION'
          : a === from
          ? 'THAT IS HERE'
          : `${sectionName(...w)}  DECK ${w[1]}`))
      for (const b of keys.children) {
        const k = b.dataset.k
        b.disabled = k === '<' ? !to : to.length > 4 || (to.length === 4 ? !LETTERS.includes(k) : !/\d/.test(k))
      }
      for (const b of slips.children) b.disabled = !w
    }
    for (const k of [...'1234567890', ...LETTERS, '<']) {
      const b = el('button', 'btn', k === '<' ? 'Clear' : k)
      b.dataset.k = k
      b.onclick = () => press(k)
      keys.append(b)
    }
    g.freeze()
    for (const [k, [t]] of Object.entries(SLIPS)) {
      const b = el('button', 'btn', t || at)
      b.onclick = () => {
        pick = k
        g.ui.close()
      }
      slips.append(b)
    }
    const typed = e => {
      if (!box.isConnected) return removeEventListener('keydown', typed, true)
      const k = e.key === 'Backspace' ? '<' : e.key.toUpperCase()
      if (k === '<' || /^[0-9A-Z]$/.test(k)) {
        e.preventDefault()
        e.stopPropagation()
        press(k)
      }
    }
    addEventListener('keydown', typed, true)
    box.append(scr, keys, el('h3', '', 'What the slip says'), slips)
    show()
    g.ui.panel('Pneumatic post', box, () => {
      g.resume()
      if (!pick) return
      const A = g.audio
      const w = u.w
      const up = [w[0], w[1] + 1.5, w[2]]
      p.out.push([pick, s.hours, full()])
      p.sent[pick] = (p.sent[pick] || 0) + 1
      A.clunk(w)
      after(() => {
        A.noise(w, .4, .7, 900, .8, 'bandpass', .6, .02, 4200)
        for (let i = 0; i < 14; i++) {
          after(
            () =>
              A.noise([up[0] + i * .9, up[1] + i * .3, up[2]], .26 * (1 - i / 15), .08, 1500 + luck.f() * 900, 2.2,
                'bandpass', .7, .004),
            250 + i * (120 + i * 5)
          )
        }
      }, 380)
      g.ui.say(
        p.n || p.out.length > 1
          ? SLIPS[pick][1]
          : 'It takes the capsule out of your fingers. You listen to it rattle away through the walls, for longer than you would have thought.',
        8
      )
      g.store()
    })
  }
}
