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
function compose(i) {
  const T = TAPES[i]
  const r = diceFor('tape music', i)
  const S = MODE[T.mode]
  const at = (d, o = 0) => T.key + 12 * (Math.floor(d / 7) + o) + S[((d % 7) + 7) % 7]
  const out = []
  const motif = Array.from({ length: 2 }, () => {
    const m = []
    let b = 0
    while (b < T.bar) {
      const l = r.pick([.5, 1, 1, 1.5, 2])
      m.push([b, Math.min(l, T.bar - b), r.chance(T.rest), r.i(-2, 2)])
      b += l
    }
    return m
  })
  let d = r.pick([7, 9, 11])
  for (let q = 0; q < BARS; q++) {
    // one thinner stretch before the end
    const c = T.prog[q % 8]
    const B = q * T.bar
    const part = Math.floor(q / 8)
    const last = q === BARS - 1
    const soft = part === 3 ? .6 : 1
    out.push([B, 'bass', at(c, c > 3 ? -2 : -1), T.bar * .95, .5 * soft])
    const ch = [0, 2, 4, part % 2 ? 6 : 7].map(k => at(c + k))
    if (T.waltz) {
      for (let b = 1; b < 3; b++) {
        for (const n of ch.slice(1)) out.push([B + b, T.pad, n, .8, .15 * soft])
      }
    } else {
      for (const [k, n] of ch.entries()) {
        out.push([B + (T.pad === 'keys' ? k * .5 : 0), T.pad, n, T.pad === 'keys' ? T.bar - k * .5 : T.bar * 1.15,
          (T.pad === 'keys' ? .16 : .1) * soft])
      }
    }
    if (part && !last || last) {
      for (const [b, l, rest, st] of last ? [[0, T.bar, false, 0]] : motif[(q >> 1) % 2]) {
        if (rest !== r.chance(.12)) continue
        const near = c + 7 + (r.chance(.5) ? 0 : r.pick([2, 4]))
        d = b === 0 ? d + Math.sign(near - d) * Math.min(3, Math.abs(near - d)) : d + st
        d = Math.max(4, Math.min(16, d))
        if (last) d = 7
        out.push([B + b + r.r(-.02, .04), T.lead, at(d), l * 1.1, (b === 0 ? .34 : .26) * soft])
      }
    }
    if (T.drops) {
      for (let k = 0; k < 5; k++) {
        if (r.chance(.5)) {
          out.push([B + r.r(0, T.bar), 'box', at(c + r.pick([0, 2, 4]) + 14), .3, .07])
        }
      }
    }
    if (T.knock) {
      for (let b = 0; b < T.bar * 2; b++) {
        if (b % 4 === 3 || r.chance(.22)) {
          out.push([B + b / 2, 'spoon', r.pick([79, 82, 86]), .1, r.r(.05, .13)])
        }
      }
    }
  }
  return { notes: out.sort((a, b) => a[0] - b[0]), beat: 60 / T.bpm, beats: BARS * T.bar }
}

export class Tape {
  constructor(c, to, i) { // c: audio context, to: where it comes out
    const S = compose(i)
    const g = v => {
      const n = c.createGain()
      n.gain.value = v
      return n
    }
    const lp = c.createBiquadFilter()
    const hp = c.createBiquadFilter()
    lp.frequency.value = 3400
    lp.Q.value = .3
    hp.type = 'highpass'
    hp.frequency.value = 90
    // a motor that is not quite steady
    const wow = c.createDelay(.1)
    const lfo = c.createOscillator()
    const dep = g(.0011)
    const l2 = c.createOscillator()
    const d2 = g(.00016)
    wow.delayTime.value = .02
    lfo.frequency.value = .55
    l2.frequency.value = 6.3
    lfo.connect(dep)
    dep.connect(wow.delayTime)
    l2.connect(d2)
    d2.connect(wow.delayTime)
    lfo.start()
    l2.start()
    const echo = c.createDelay(1)
    const fb = g(.28)
    const ew = g(.22)
    echo.delayTime.value = S.beat * .75 % 1 || .5
    this.bus = g(1)
    this.out = g(0)
    this.bus.connect(wow)
    wow.connect(lp)
    lp.connect(hp)
    hp.connect(this.out)
    hp.connect(echo)
    echo.connect(fb)
    fb.connect(echo)
    echo.connect(ew)
    ew.connect(this.out)
    this.out.connect(to)
    const hiss = c.createBufferSource()
    const hb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const h = hb.getChannelData(0)
    for (let k = 0; k < h.length; k++) h[k] = (luck.f() * 2 - 1) * .006
    hiss.buffer = hb
    hiss.loop = true
    hiss.connect(this.out)
    hiss.start()
    Object.assign(this, { c, S, i, k: 0, t0: c.currentTime + .7, live: [lfo, l2, hiss] })
    this.out.gain.setTargetAtTime(.32, c.currentTime, .25)
    this.end = this.t0 + S.beats * S.beat + 4
  }

  run(ahead = 1.2) {
    const { c, S } = this
    while (this.k < S.notes.length && this.t0 + S.notes[this.k][0] * S.beat < c.currentTime + ahead) {
      const [b, v, m, l, a] = S.notes[this.k++]
      this.play(v, 440 * 2 ** ((m - 69) / 12), Math.max(c.currentTime, this.t0 + b * S.beat), l * S.beat, a)
    }
    if (c.currentTime > this.end) this.stop()
    return !this.dead
  }

  play(v, f, t, l, a) {
    const c = this.c
    const e = c.createGain()
    const G = e.gain
    const osc = (type, k, w, det = 0) => {
      const o = c.createOscillator()
      const q = c.createGain()
      o.type = type
      o.frequency.value = f * k
      o.detune.value = det
      q.gain.value = w
      o.connect(q)
      q.connect(e)
      o.start(t)
      o.stop(t + tail)
      return q
    }
    let tail = l + .6
    G.setValueAtTime(0, t)
    const hit = (atk, dec) => {
      G.linearRampToValueAtTime(a, t + atk)
      G.setTargetAtTime(0, t + atk, dec)
    }
    const hold = (atk, rel) => {
      G.linearRampToValueAtTime(a, t + Math.min(atk, l * .5))
      G.setTargetAtTime(a * .8, t + atk, .8)
      G.setTargetAtTime(0, t + l, rel)
    }
    if (v === 'keys') {
      tail = 3.2
      hit(.006, .75)
      osc('sine', 1, .8)
      osc('sine', 2, .16)
      const q = osc('sine', 7, .1)
      q.gain.setTargetAtTime(0, t, .06)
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
      tail = l + .9
      hold(.09, .16)
      osc('triangle', 1, .6, 4)
      osc('sine', 2, .22, -4)
      osc('sine', 3, .1)
    } else if (v === 'air') {
      tail = l + 2.4
      hold(.9, .6)
      osc('triangle', 1, .5, -7)
      osc('triangle', 1, .5, 7)
      osc('sine', 2, .14)
    } else if (v === 'bass') {
      tail = l + .8
      hold(.03, .2)
      osc('sine', 1, .9)
      osc('triangle', 2, .12)
    } else {
      tail = .3
      hit(.001, .03)
      osc('sine', 1, .6)
      osc('sine', 2.76, .4)
    }
    e.connect(this.bus)
  }

  stop() {
    if (this.dead) return
    this.dead = 1
    const t = this.c.currentTime
    this.out.gain.setTargetAtTime(0, t, .12)
    for (const o of this.live) o.stop(t + 1)
    after(() => this.out.disconnect(), 1300)
  }
}
