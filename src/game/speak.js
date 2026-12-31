import { after } from '../lib/clock.js'

// The microphone in the control rooms: it reaches every speaker on the ship. What comes back is mostly his own voice.
// Once in the whole game, long after he has tapped on
// it, two taps come out of the speakers. Never explained.
const ECHO = [0, .42, .95, 1.7, 2.6]

const SAY = [
  'Hello?\nThe word goes out into every corridor, and comes back one deck at a time.',
  'You say your name. It sounds like somebody reading from a list.',
  'You say that it is you. That you are up. That there is no hurry.',
  'You hold the button down and say nothing. All over the ship, the speakers breathe with you.',
  'You wish everybody a good watch. It is what the card beside the button says to say.'
]

export class Speak {
  constructor(game) {
    this.g = game
    this.t = 0
    this.busy = 0
  }

  // One thump through the whole house: near speaker first, then the far ones
  thump(v = 1, at = 0) {
    const A = this.g.audio
    ECHO.forEach((e, i) =>
      after(() => {
        const k = v / (1 + i * 1.1)
        A.tone(null, .22 * k, .12, 190, 96, 'sine', .5 + i * .35, .002)
        A.noise(null, .12 * k, .05, 850, 1.4, 'bandpass', .5 + i * .35, .001)
      }, (at + e) * 1000)
    )
  }

  // hum, and a short whistle before it settles
  open() {
    const A = this.g.audio
    A.noise(null, .07, .04, 2300, 2, 'bandpass', .4, .001)
    A.tone(null, .018, 3.4, 100, 100, 'sawtooth', .7, .2)
    A.noise(null, .022, 3.2, 1500, .5, 'bandpass', .8, .3)
    A.tone(null, .02, .5, 1240, 1310, 'sine', 1.2, .3, .25)
  }

  voice(n) {
    const A = this.g.audio
    const W = [[0, .22, 128], [.26, .4, 112], [.8, .2, 120], [1.02, .3, 104], [1.4, .34, 98]].slice(0, n)
    for (const [i, e] of ECHO.entries()) {
      for (const [t, l, f] of W) {
        const k = 1 / (1 + i * 1.3)
        A.tone(null, .05 * k, l, f, f * .86, 'sawtooth', .6 + i * .4, .04, t + e)
        A.tone(null, .035 * k, l, f * 4.2, f * 3.1, 'triangle', .6 + i * .4, .05, t + e)
      }
    }
  }

  target(u) {
    const g = this.g
    const s = g.save
    return { label: 'The microphone', sub: s.ship.power < 5 ? 'No power' : 'All decks', f: () => {
      if (s.ship.power < 5) return g.ui.say('You press the button. It is only a button.')
      if (this.busy > 0) return
      this.busy = 6
      const n = s.felt.pa = (s.felt.pa || 0) + 1
      g.audio.clunk(u.w)
      this.open()
      g.uproar = 2.5
      if (n === 1) {
        this.thump(1, .9)
        this.thump(.9, 1.35)
        this.t = 0
        return g.ui.say(
          'You tap on it twice, the way people do.\nYou hear it in the ceiling, then down the corridor, then far below.',
          8
        )
      }
      if ((n - 2) % SAY.length !== 3) this.voice([2, 4, 5, 0, 5][(n - 2) % SAY.length])
      g.ui.say(SAY[(n - 2) % SAY.length], 8)
    } }
  }

  update(dt) {
    this.busy -= dt
    const s = this.g.save
    if (!s.felt.pa || s.felt.paback || s.ship.power < 5 || this.g.sit || this.g.w.cur?.type === 'control') {
      return
    }
    if ((this.t += dt) < 150) return
    // and that is all
    s.felt.paback = 1
    s.hints++
    this.open()
    this.thump(.75, 1.6)
    this.thump(.7, 2.1)
  }
}
