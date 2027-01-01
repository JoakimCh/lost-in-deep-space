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
    this.game = game
    this.time = 0
    this.busy = 0
  }

  // One thump through the whole house: near speaker first, then the far ones
  thump(v = 1, at = 0) {
    const audio = this.game.audio
    ECHO.forEach((delay, i) =>
      after(() => {
        const volume = v / (1 + i * 1.1)
        audio.tone(null, .22 * volume, .12, 190, 96, 'sine', .5 + i * .35, .002)
        audio.noise(null, .12 * volume, .05, 850, 1.4, 'bandpass', .5 + i * .35, .001)
      }, (at + delay) * 1000)
    )
  }

  // hum, and a short whistle before it settles
  open() {
    const audio = this.game.audio
    audio.noise(null, .07, .04, 2300, 2, 'bandpass', .4, .001)
    audio.tone(null, .018, 3.4, 100, 100, 'sawtooth', .7, .2)
    audio.noise(null, .022, 3.2, 1500, .5, 'bandpass', .8, .3)
    audio.tone(null, .02, .5, 1240, 1310, 'sine', 1.2, .3, .25)
  }

  voice(number) {
    const audio = this.game.audio
    const words = [[0, .22, 128], [.26, .4, 112], [.8, .2, 120], [1.02, .3, 104], [1.4, .34, 98]].slice(0, number)
    for (const [echo, lag] of ECHO.entries()) {
      for (const [amount, seconds, pitch] of words) {
        const volume = 1 / (1 + echo * 1.3)
        audio.tone(null, .05 * volume, seconds, pitch, pitch * .86, 'sawtooth', .6 + echo * .4, .04, amount + lag)
        audio.tone(null, .035 * volume, seconds, pitch * 4.2, pitch * 3.1, 'triangle', .6 + echo * .4, .05,
          amount + lag)
      }
    }
  }

  target(u) {
    const game = this.game
    const save = game.save
    return { label: 'The microphone', sub: save.ship.power < 5 ? 'No power' : 'All decks', act: () => {
      if (save.ship.power < 5) return game.ui.say('You press the button. It is only a button.')
      if (this.busy > 0) return
      this.busy = 6
      const calls = save.felt.calls = (save.felt.calls || 0) + 1
      game.audio.clunk(u.worldPos)
      this.open()
      game.uproar = 2.5
      if (calls === 1) {
        this.thump(1, .9)
        this.thump(.9, 1.35)
        this.time = 0
        return game.ui.say(
          'You tap on it twice, the way people do.\nYou hear it in the ceiling, then down the corridor, then far below.',
          8
        )
      }
      if ((calls - 2) % SAY.length !== 3) this.voice([2, 4, 5, 0, 5][(calls - 2) % SAY.length])
      game.ui.say(SAY[(calls - 2) % SAY.length], 8)
    } }
  }

  update(dt) {
    this.busy -= dt
    const save = this.game.save
    if (!save.felt.calls || save.felt.paback || save.ship.power < 5 || this.game.sit ||
      this.game.world.current?.type === 'control')
    {
      return
    }
    if ((this.time += dt) < 150) return
    // and that is all
    save.felt.paback = 1
    save.hints++
    this.open()
    this.thump(.75, 1.6)
    this.thump(.7, 2.1)
  }
}
