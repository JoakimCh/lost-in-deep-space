import { diceFor, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('tapes')
// Tapes people recorded for each other, and the small player they are heard on. Every piece is composed here from a few
// numbers and a seed, so a tape
// always plays the same music. Scheduled a little ahead on the audio clock; ends by itself after three or four minutes.
const MODE = { major: [0, 2, 4, 5, 7, 9, 11], lydian: [0, 2, 4, 6, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10],
  minor: [0, 2, 3, 5, 7, 8, 10], mixo: [0, 2, 4, 5, 7, 9, 10] }

// key: midi note, bpm: beats a minute, bar: beats in a bar, prog: chord roots as scale steps, voices: who plays, rest:
// how often the melody is silent
export const TAPES = [
  { name: 'For the night shift', by: 'Sunniva', key: 50, mode: 'dorian', bpm: 58, bar: 4,
    prog: [0, 3, 6, 4, 0, 5, 3, 4], lead: 'keys', pad: 'air', rest: .42 },
  { name: 'Slow dance, deck 5', by: 'Halvard and Wren', key: 53, mode: 'major', bpm: 78, bar: 3,
    prog: [0, 5, 3, 4, 0, 2, 3, 4], lead: 'reed', pad: 'keys', rest: .3, waltz: 1 },
  { name: 'Rain, as I remember it', by: 'nobody wrote a name', key: 57, mode: 'lydian', bpm: 92, bar: 4,
    prog: [0, 1, 0, 5, 3, 1, 4, 1], lead: 'box', pad: 'air', rest: .22, drops: 1 },
  { name: "Leila's class, year 34", by: 'twenty children and one teacher', key: 60, mode: 'major', bpm: 96, bar: 4,
    prog: [0, 4, 5, 3, 0, 3, 4, 0], lead: 'box', pad: 'keys', rest: .35 },
  { name: 'Two spoons and a valve', by: "the pipe fitter's boy", key: 45, mode: 'minor', bpm: 84, bar: 4,
    prog: [0, 0, 3, 0, 5, 3, 4, 0], lead: 'pluck', pad: 'air', rest: .38, knock: 1 },
  { name: 'Home, a little less salt', by: 'Eskil', key: 52, mode: 'mixo', bpm: 66, bar: 4,
    prog: [0, 6, 3, 0, 4, 3, 0, 6], lead: 'pluck', pad: 'keys', rest: .32 },
  { name: 'Engines at idle', by: 'watch crew, stern', key: 38, mode: 'minor', bpm: 46, bar: 4,
    prog: [0, 5, 2, 6, 0, 3, 5, 4], lead: 'reed', pad: 'air', rest: .55 },
  { name: 'Side B', by: 'to whoever finds the player', key: 55, mode: 'lydian', bpm: 62, bar: 5,
    prog: [0, 4, 1, 5, 3, 0, 1, 0], lead: 'keys', pad: 'air', rest: .36 }
]

const BARS = 48

// The whole piece as a list of [beat, voice, midi, beats long, loudness].
function compose(number) {
  const tape = TAPES[number]
  const dice = diceFor('tape music', number)
  const song = MODE[tape.mode]
  const noteAt = (degree, octave = 0) =>
    tape.key + 12 * (Math.floor(degree / 7) + octave) + song[((degree % 7) + 7) % 7]
  const out = []
  const motif = Array.from({ length: 2 }, () => {
    const voice = []
    let beat = 0
    while (beat < tape.bar) {
      const long = dice.pick([.5, 1, 1, 1.5, 2])
      voice.push([beat, Math.min(long, tape.bar - beat), dice.chance(tape.rest), dice.whole(-2, 2)])
      beat += long
    }
    return voice
  })
  let otherDegree = dice.pick([7, 9, 11])
  for (let step = 0; step < BARS; step++) {
    // one thinner stretch before the end
    const degree = tape.prog[step % 8]
    const barStart = step * tape.bar
    const part = Math.floor(step / 8)
    const last = step === BARS - 1
    const soft = part === 3 ? .6 : 1
    out.push([barStart, 'bass', noteAt(degree, degree > 3 ? -2 : -1), tape.bar * .95, .5 * soft])
    const channel = [0, 2, 4, part % 2 ? 6 : 7].map(gain => noteAt(degree + gain))
    if (tape.waltz) {
      for (let index = 1; index < 3; index++) {
        for (const note of channel.slice(1)) out.push([barStart + index, tape.pad, note, .8, .15 * soft])
      }
    } else {
      for (const [index, note] of channel.entries()) {
        out.push([barStart + (tape.pad === 'keys' ? index * .5 : 0), tape.pad, note,
          tape.pad === 'keys' ? tape.bar - index * .5 : tape.bar * 1.15, (tape.pad === 'keys' ? .16 : .1) * soft])
      }
    }
    if (part && !last || last) {
      for (const [index, first, rest, amount] of last ? [[0, tape.bar, false, 0]] : motif[(step >> 1) % 2]) {
        if (rest !== dice.chance(.12)) continue
        const near = degree + 7 + (dice.chance(.5) ? 0 : dice.pick([2, 4]))
        otherDegree = index === 0
          ? otherDegree + Math.sign(near - otherDegree) * Math.min(3, Math.abs(near - otherDegree))
          : otherDegree + amount
        otherDegree = Math.max(4, Math.min(16, otherDegree))
        if (last) otherDegree = 7
        out.push([barStart + index + dice.between(-.02, .04), tape.lead, noteAt(otherDegree), first * 1.1,
          (index === 0 ? .34 : .26) * soft])
      }
    }
    if (tape.drops) {
      for (let index = 0; index < 5; index++) {
        if (dice.chance(.5)) {
          out.push([barStart + dice.between(0, tape.bar), 'box', noteAt(degree + dice.pick([0, 2, 4]) + 14), .3, .07])
        }
      }
    }
    if (tape.knock) {
      for (let index = 0; index < tape.bar * 2; index++) {
        if (index % 4 === 3 || dice.chance(.22)) {
          out.push([barStart + index / 2, 'spoon', dice.pick([79, 82, 86]), .1, dice.between(.05, .13)])
        }
      }
    }
  }
  return { notes: out.sort((a, b) => a[0] - b[0]), beat: 60 / tape.bpm, beats: BARS * tape.bar }
}

export class Tape {
  constructor(context, to, number) { // context: audio context, to: where it comes out
    const song = compose(number)
    const gainOf = v => {
      const gain = context.createGain()
      gain.gain.value = v
      return gain
    }
    const lowpass = context.createBiquadFilter()
    const filter = context.createBiquadFilter()
    lowpass.frequency.value = 3400
    lowpass.Q.value = .3
    filter.type = 'highpass'
    filter.frequency.value = 90
    // a motor that is not quite steady
    const wow = context.createDelay(.1)
    const lfo = context.createOscillator()
    const dep = gainOf(.0011)
    const oscillator = context.createOscillator()
    const delay = gainOf(.00016)
    wow.delayTime.value = .02
    lfo.frequency.value = .55
    oscillator.frequency.value = 6.3
    lfo.connect(dep)
    dep.connect(wow.delayTime)
    oscillator.connect(delay)
    delay.connect(wow.delayTime)
    lfo.start()
    oscillator.start()
    const echo = context.createDelay(1)
    const feedback = gainOf(.28)
    const wetness = gainOf(.22)
    echo.delayTime.value = song.beat * .75 % 1 || .5
    this.bus = gainOf(1)
    this.out = gainOf(0)
    this.bus.connect(wow)
    wow.connect(lowpass)
    lowpass.connect(filter)
    filter.connect(this.out)
    filter.connect(echo)
    echo.connect(feedback)
    feedback.connect(echo)
    echo.connect(wetness)
    wetness.connect(this.out)
    this.out.connect(to)
    const hiss = context.createBufferSource()
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
    const channelData = buffer.getChannelData(0)
    for (let index = 0; index < channelData.length; index++) channelData[index] = (luck.random() * 2 - 1) * .006
    hiss.buffer = buffer
    hiss.loop = true
    hiss.connect(this.out)
    hiss.start()
    Object.assign(this, { context: context, S: song, number, played: 0, startTime: context.currentTime + .7,
      live: [lfo, oscillator, hiss] })
    this.out.gain.setTargetAtTime(.32, context.currentTime, .25)
    this.end = this.startTime + song.beats * song.beat + 4
  }

  run(ahead = 1.2) {
    const { context, S: song } = this
    while (this.played < song.notes.length &&
      this.startTime + song.notes[this.played][0] * song.beat < context.currentTime + ahead)
    {
      const [beat, voice, note, long, accent] = song.notes[this.played++]
      this.play(voice, 440 * 2 ** ((note - 69) / 12), Math.max(context.currentTime, this.startTime + beat * song.beat),
        long * song.beat, accent)
    }
    if (context.currentTime > this.end) this.stop()
    return !this.dead
  }

  play(v, freq, time, long, accent) {
    const context = this.context
    const innerGain = context.createGain()
    const gain = innerGain.gain
    const osc = (type, ratio, loudness, det = 0) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = type
      oscillator.frequency.value = freq * ratio
      oscillator.detune.value = det
      gain.gain.value = loudness
      oscillator.connect(gain)
      gain.connect(innerGain)
      oscillator.start(time)
      oscillator.stop(time + tail)
      return gain
    }
    let tail = long + .6
    gain.setValueAtTime(0, time)
    const hit = (atk, dec) => {
      gain.linearRampToValueAtTime(accent, time + atk)
      gain.setTargetAtTime(0, time + atk, dec)
    }
    const hold = (atk, rel) => {
      gain.linearRampToValueAtTime(accent, time + Math.min(atk, long * .5))
      gain.setTargetAtTime(accent * .8, time + atk, .8)
      gain.setTargetAtTime(0, time + long, rel)
    }
    if (v === 'keys') {
      tail = 3.2
      hit(.006, .75)
      osc('sine', 1, .8)
      osc('sine', 2, .16)
      const wobble = osc('sine', 7, .1)
      wobble.gain.setTargetAtTime(0, time, .06)
    } else if (v === 'box') {
      tail = 2.2
      hit(.003, .42)
      osc('sine', 2, .7)
      osc('sine', 5.4, .1)
      osc('triangle', 4, .1)
    } else if (v === 'pluck') {
      tail = 2.4
      hit(.004, .4)
      osc('triangle', 1, .8)
      osc('triangle', 1.003, .3)
      osc('sine', 3, .12)
    } else if (v === 'reed') {
      tail = long + .9
      hold(.09, .16)
      osc('triangle', 1, .6, 4)
      osc('sine', 2, .22, -4)
      osc('sine', 3, .1)
    } else if (v === 'air') {
      tail = long + 2.4
      hold(.9, .6)
      osc('triangle', 1, .5, -7)
      osc('triangle', 1, .5, 7)
      osc('sine', 2, .14)
    } else if (v === 'bass') {
      tail = long + .8
      hold(.03, .2)
      osc('sine', 1, .9)
      osc('triangle', 2, .12)
    } else {
      tail = .3
      hit(.001, .03)
      osc('sine', 1, .6)
      osc('sine', 2.76, .4)
    }
    innerGain.connect(this.bus)
  }

  stop() {
    if (this.dead) return
    this.dead = 1
    const currentTime = this.context.currentTime
    this.out.gain.setTargetAtTime(0, currentTime, .12)
    for (const source of this.live) source.stop(currentTime + 1)
    after(() => this.out.disconnect(), 1300)
  }
}
