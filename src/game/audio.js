// Everything heard is synthesised. The ship is the main character here.
const LIFE = [.4, 1.35, 4] // seconds the echo lives in the three rooms

// a foot on each kind of floor: heel [hertz, q, filter, loudness, seconds], the weight behind it [hertz, loudness],
// ball of the foot [hertz, q, loudness, seconds], echo
const FEET = {
  x: [[900, .8, 'bandpass', 1, .09], [95, .7], [1500, .9, .32, .05], 1],
  grate: [[1050, .8, 'bandpass', 1, .08], [105, .6], [1900, 1.2, .34, .05], 1.1],
  tile: [[2300, 1.1, 'bandpass', .9, .035], [120, .45], [3000, 1.2, .4, .03], 1.2],
  wood: [[560, 1.3, 'bandpass', 1.1, .07], [148, 1], [820, 1.1, .5, .05], .8],
  carpet: [[230, .7, 'lowpass', 1.2, .1], [72, .6], [700, .7, .2, .1], .3],
  soft: [[420, .7, 'lowpass', 1.1, .08], [85, .5], [900, .8, .22, .07], .5],
  paper: [[1400, .7, 'bandpass', .8, .08], [90, .5], [4200, .8, .6, .09], .6]
}

import { shot as shotOf } from './bang.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('sound')

export class Audio {
  constructor() {
    this.on = false
    this.pos = [0, 0, 0]
    this.yaw = 0
    this.next = 3
    this.dripT = 1
    this.simple = false
    this.phone = false
    this.busy = 0
  }

  start() {
    // How much is worked out ahead. The least there is crackles on a phone that also has a picture to draw: whatever is
    // late is a hole in the sound
    if (this.on) return
    const C = window.AudioContext || window.webkitAudioContext
    if (!C) return
    const c = this.c = new C({ latencyHint: this.simple ? .12 : this.phone ? .06 : 'interactive' })
    this.on = true
    this.lead = this.simple ? .02 : this.phone ? .012 : .005
    const g = (v, to) => {
      const n = c.createGain()
      n.gain.value = v
      n.connect(to)
      return n
    }
    // three rooms to stand in; room() mixes them
    const comp = c.createDynamicsCompressor()
    comp.connect(c.destination)
    this.muff = c.createBiquadFilter()
    this.muff.type = 'lowpass'
    this.muff.frequency.value = 2e4
    this.muff.Q.value = .3
    this.muff.connect(comp)
    this.master = g(.9 * (this.vol ?? 1), this.muff)
    this.rev = c.createGain()
    const rooms = this.simple ? [1.1] : LIFE
    if (this.simple) {
      this.rev.channelCount = 1
      this.rev.channelCountMode = 'explicit'
    }
    this.wets = rooms.map((L, j) => {
      const len = c.sampleRate * L * 1.12 | 0
      const ir = c.createBuffer(this.simple ? 1 : 2, len, c.sampleRate)
      for (let k = 0; k < ir.numberOfChannels; k++) {
        const d = ir.getChannelData(k)
        let l = 0
        for (let i = 0; i < len; i++) {
          const t = i / len
          l += ((luck.f() * 2 - 1) - l) * (.55 + (2 - j) * .1 - .45 * t)
          d[i] = l * Math.pow(1 - t, 3.2)
        }
      }
      const cv = c.createConvolver()
      const last = j === rooms.length - 1
      const out = g(last ? .55 : 0, this.master)
      cv.buffer = ir
      cv.connect(out)
      const send = g(last ? 1 : 0, cv)
      this.rev.connect(send)
      if (last) this.far = cv
      return { out, send }
    })
    this.dry = g(1, this.master)
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
    const nd = nb.getChannelData(0)
    let b = 0
    this.pink = c.createBuffer(1, nb.length, c.sampleRate)
    const pd = this.pink.getChannelData(0)
    for (let i = 0; i < nd.length; i++) {
      nd[i] = luck.f() * 2 - 1
      b = b * .985 + nd[i] * .11
      pd[i] = b
    }
    const loop = (buf, f, q, type, v) => {
      const s = c.createBufferSource()
      s.buffer = buf
      s.loop = true
      const fl = c.createBiquadFilter()
      fl.type = type
      fl.frequency.value = f
      fl.Q.value = q
      const a = g(v, this.master)
      s.connect(fl)
      fl.connect(a)
      s.start(0, luck.f() * 2)
      return { a, fl }
    }
    this.air = loop(this.pink, 260, .4, 'lowpass', .09)
    this.hum = g(0, this.master)
    this.eng = g(.05, this.master)
    for (const [f, v] of [[100, .5], [200, .22], [300.4, .1], [601, .05]]) {
      const o = c.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = f
      o.connect(g(v * .12, this.hum))
      o.start()
    }
    for (const f of [31, 31.35, 46.6, 62.2]) {
      const o = c.createOscillator()
      o.type = 'triangle'
      o.frequency.value = f
      o.connect(g(.6, this.eng))
      o.start()
    }
  }

  // a menu is open: silence, and everything half played goes on where it was
  hold(on) {
    this.held = on
    this.lost = 0
    if (this.c) on ? this.c.suspend() : this.c.resume()
  }

  // the page is out of sight
  away(v) {
    if (this.c && !this.held) v ? this.c.suspend() : this.c.resume()
  }

  // his ears full of water
  under(on) {
    if (this.on) {
      this.muff.frequency.setTargetAtTime(on ? 380 : 2e4, this.c.currentTime, on ? .04 : .12)
    }
  }

  volume(v) {
    this.vol = v
    if (this.on) this.master.gain.value = .9 * v
  }

  out(p, v, wet = .5) {
    const c = this.c
    const g = c.createGain()
    const pan = c.createStereoPanner()
    let a = 1
    if (p) {
      const dx = p[0] - this.pos[0]
      const dz = p[2] - this.pos[2]
      const d = Math.hypot(dx, dz, p[1] - this.pos[1])
      a = 1 / (1 + d * d * .06)
      pan.pan.value = Math.max(-1, Math.min(1, (dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw)) / (d + .5))) * .8
    }
    g.gain.value = v * a
    const cut = p && !p[3] && this.cut?.(p)
    if (cut) {
      const f = c.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.value = cut
      f.Q.value = .4
      g.connect(f)
      f.connect(pan)
    } else {
      g.connect(pan)
    }
    pan.connect(this.dry)
    const w = c.createGain()
    w.gain.value = wet * (p ? Math.min(3, .5 / Math.max(a, .1)) : 1)
    pan.connect(w)
    w.connect(p && a < .11 ? this.far : this.rev)
    return g
  }

  // how long a clap lives here: small dry rooms answer at once and hardly, halls late and long
  room(s) {
    if (!this.on) return
    const t = this.c.currentTime
    const x = Math.max(0, Math.min(2, s < LIFE[1]
      ? Math.log(s / LIFE[0]) / Math.log(LIFE[1] / LIFE[0])
      : 1 + Math.log(s / LIFE[1]) / Math.log(LIFE[2] / LIFE[1])))
    if (this.simple) {
      return void this.wets[0].out.gain.setTargetAtTime(.16 + .2 * x, t, .15) /* one echo, only louder or softer */
    }
    this.wets.forEach((w, j) => w.send.gain.setTargetAtTime(Math.sqrt(Math.max(0, 1 - Math.abs(x - j))), t, .15))
    this.wets[0].out.gain.setTargetAtTime(.34, t, .15)
    this.wets[1].out.gain.setTargetAtTime(.42, t, .15)
  }

  noise(p, v, dur, f, q = 1, type = 'bandpass', wet = .5, atk = .003, f2 = f) {
    if (!this.on || this.held || this.lost > .5 || this.full(p, v)) return
    const c = this.c
    const t = c.currentTime + this.lead
    const s = c.createBufferSource()
    s.buffer = this.nb
    s.loop = dur > .9
    this.count(s)
    const fl = c.createBiquadFilter()
    fl.type = type
    fl.frequency.setValueAtTime(f, t)
    fl.frequency.exponentialRampToValueAtTime(f2, t + dur)
    fl.Q.value = q
    const e = c.createGain()
    e.gain.setValueAtTime(0, t)
    e.gain.linearRampToValueAtTime(1, t + atk)
    e.gain.exponentialRampToValueAtTime(.001, t + dur)
    s.connect(fl)
    fl.connect(e)
    e.connect(this.out(p, v, wet))
    s.start(t, luck.f() * 2, dur + .05)
  }

  tone(p, v, dur, f, f2 = f, type = 'sine', wet = .5, atk = .005, delay = 0) {
    if (!this.on || this.held || this.lost > .5 || !delay && this.full(p, v)) return
    const c = this.c
    const t = c.currentTime + this.lead + delay
    const o = c.createOscillator()
    if (!delay) this.count(o)
    o.type = type
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(f2, t + dur)
    const e = c.createGain()
    e.gain.setValueAtTime(0, t)
    e.gain.linearRampToValueAtTime(1, t + atk)
    e.gain.exponentialRampToValueAtTime(.001, t + dur)
    o.connect(e)
    e.connect(this.out(p, v, wet))
    o.start(t)
    o.stop(t + dur + .05)
  }

  // Many at once is what a phone cannot keep up with. With a lot going on, what is hardly heard anyway is left out
  count(s) {
    this.busy++
    s.onended = () => {
      this.busy--
    }
  }

  full(p, v) {
    if (this.busy < (this.simple ? 10 : 40)) return false
    const d = p ? Math.hypot(p[0] - this.pos[0], p[1] - this.pos[1], p[2] - this.pos[2]) : 0
    return v / (1 + d * d * .06) < (this.busy < (this.simple ? 24 : 80) ? .03 : .12)
  }

  slosh(v = 1) {
    const r = .85 + luck.f() * .3
    this.noise(null, .13 * v, .34, 620 * r, .8, 'lowpass', .35, .05, 260)
    this.noise(null, .05 * v, .22, 2100 * r, 1.2, 'bandpass', .4, .09, 900)
    if (luck.chance(.5)) this.tone(null, .03 * v, .12, 240 * r, 520 * r, 'sine', .5, .01, .12)
  }

  pump(p) {
    this.clunk(p)
    this.tone(p, .16, 26, 34, 52, 'sawtooth', .5, 2.5)
    this.tone(p, .1, 25, 98, 104, 'triangle', .6, 3)
    for (let i = 0; i < 22; i++) {
      after(() => {
        this.noise(p, .1, .7, 300 + i * 14 + luck.f() * 200, 2, 'bandpass', .6, .1, 180)
        if (i > 15) this.tone(p, .07, .3, 180, 90 + luck.f() * 200, 'sine', .7)
      }, 1200 + i * 1080)
    }
  }

  step(kind, soft) { // heel, weight, ball of the foot; left and right
    if (kind === 'water') return this.slosh(soft ? .4 : 1)
    if (!this.on || this.held) return
    const v = soft ? .05 : .16
    const r = .9 + luck.f() * .2
    const sd = (this.foot = -(this.foot || 1)) * .16
    const p = [this.pos[0] + Math.cos(this.yaw) * sd, this.pos[1], this.pos[2] - Math.sin(this.yaw) * sd, 1]
    if (kind === 'moss') {
      this.noise(p, v * 1.2, .16, 420 * r, .7, 'lowpass', .2)
      this.noise(p, v * .22, .1, 1700 * r, .8, 'bandpass', .1, .03)
    } else if (kind === 'ladder') {
      this.tone(p, .07, .3, 520 * r, 500 * r, 'triangle', 1.6)
      this.noise(p, .06, .08, 1800, 1)
    } else {
      const [h, w, b, e] = FEET[kind] || FEET.x
      this.noise(p, v * h[3], h[4], h[0] * r, h[1], h[2], .7 * e)
      this.tone(p, v * w[1], .13, w[0] * r, w[0] * .63, 'sine', e)
      after(() => this.noise(p, v * b[2] * (.8 + luck.f() * .4), b[3], b[0] * r, b[1], 'bandpass', .5 * e, .004),
        soft ? 120 : 62 + luck.f() * 14)
      if (kind === 'grate') {
        for (const [m, a, l] of [[1, .2, .35], [2.31, .08, .2]]) {
          this.tone(p, v * a, l, 760 * r * m, 745 * r * m, 'triangle', 1.6)
        }
      }
      if (kind === 'wood' && luck.chance(.07)) {
        this.tone(p, v * .2, .35, 210 + luck.f() * 160, 260 + luck.f() * 200, 'sawtooth', .5, .12, .05)
      }
      if (this.shards) {
        this.noise(p, v * .8, .06, 5200 * r, 1, 'highpass', .4, .002)
        this.tone(p, v * .14, .09, 2600 + luck.f() * 2400, 2500, 'sine', .4, .001, .03)
      }
      if (this.grit > luck.f() && kind !== 'carpet') {
        this.noise(p, v * .35, .07, 3300 * r, 1.4, 'bandpass', .3, .01)
      }
    }
    if (this.wetf) this.noise(p, v * this.wetf, .13, 1500 * r, .8, 'bandpass', .6, .02, 700)
  }

  squeak(p) {
    for (let i = 0; i < 2 + luck.f() * 3; i++) {
      this.tone(p, .05, .06, 3200 + luck.f() * 1500, 4800, 'sine', .4, .01, i * .09)
    }
  }

  // a reed organ: bellows, then four slow chords, each reed a little out with its neighbour
  organ(p) {
    this.noise(p, .05, 2.2, 240, .8, 'lowpass', .3, .6, 420)
    const C = [[174.6, 220, 261.6, 349.2], [146.8, 220, 293.7, 349.2], [116.5, 233.1, 293.7, 349.2], [130.8, 196, 261.6,
      329.6], [87.3, 174.6, 220, 261.6]]
    C.forEach((c, i) => {
      const l = i === 4 ? 4.6 : 2.7
      c.forEach((f, k) => {
        const d = .9 + i * 2.6 + k * .02
        this.tone(p, .05, l, f * 1.002, f * 1.002, 'sawtooth', .9, .35, d)
        this.tone(p, .05, l, f * .996, f * .994, 'triangle', .9, .3, d)
      })
    })
    for (let i = 0; i < 9; i++) {
      after(() => this.noise(p, .05, .28, 170 + (i & 1) * 40, 1, 'lowpass', .2, .08), 300 + i * 1500)
    }
  }

  purr(p, s = 4) { // breath in, breath out: a low rumble chopped 25 times a second
    if (!this.on || this.held || this.lost > .5) return
    const c = this.c
    const t = c.currentTime
    const n = c.createBufferSource()
    const f = c.createBiquadFilter()
    const chop = c.createGain()
    const lfo = c.createOscillator()
    const depth = c.createGain()
    const e = c.createGain()
    n.buffer = this.nb
    n.loop = true
    f.type = 'lowpass'
    f.frequency.value = 230
    lfo.type = 'triangle'
    chop.gain.value = .5
    depth.gain.value = .5
    e.gain.setValueAtTime(0, t)
    for (let i = 0; i * .75 < s; i++) {
      const a = t + i * .75
      const out = i % 2
      lfo.frequency.setValueAtTime(out ? 23 : 27, a)
      e.gain.setValueAtTime(.001, a)
      e.gain.linearRampToValueAtTime(out ? 1 : .7, a + .2)
      e.gain.linearRampToValueAtTime(.001, a + .73)
    }
    lfo.connect(depth)
    depth.connect(chop.gain)
    n.connect(f)
    f.connect(chop)
    chop.connect(e)
    e.connect(this.out(p, .32, .12))
    n.start(t)
    lfo.start(t)
    n.stop(t + s + .3)
    lfo.stop(t + s + .3)
  }

  meow(p) {
    this.tone(p, .09, .55, 520, 380, 'sawtooth', .7, .12)
    this.tone(p, .05, .5, 1040, 780, 'sine', .7, .12)
  }

  door(p) {
    this.noise(p, .25, .8, 700, .6, 'bandpass', .8, .08, 300)
    this.tone(p, .2, 1.1, 58, 44, 'sawtooth', .6, .05)
    after(() => {
      this.noise(p, .3, .16, 240, .8, 'lowpass', 1)
      this.tone(p, .3, .4, 82, 50, 'sine', 1)
    }, 900)
  }

  clunk(p) {
    this.tone(p, .2, .25, 180, 90, 'triangle', .7)
    this.noise(p, .14, .06, 1600, 1)
  }

  pick() {
    this.noise(null, .07, .12, 2400, .8, 'bandpass', .2, .02)
  }
  beep(f = 880) {
    this.tone(null, .03, .07, f, f, 'square', .2)
  }

  knock(p, n = 3) {
    for (let i = 0; i < n; i++) {
      after(() => {
        this.tone(p, .8, .3, 130, 85, 'triangle', 1.6)
        this.noise(p, .3, .05, 700, 1)
      }, i * 520 + (i === n - 1 ? 260 : 0))
    }
  }

  walk(p, n) {
    for (let i = 0; i < n; i++) {
      after(() => {
        const q = [p[0] + i * .7, p[1], p[2]]
        this.tone(q, .7, .14, 90, 55, 'sine', 1.4)
        this.noise(q, .35, .08, 600, .8, 'bandpass', 1.4)
      }, i * 640 + luck.f() * 40)
    }
  }

  patter(p) {
    for (let i = 0; i < 9; i++) {
      after(() => this.noise(p, .05, .012, 3000 + luck.f() * 2500, 4, 'bandpass', .1), i * 35)
    }
  }

  cricket(p, id) {
    const f = 3900 + id % 7 * 130
    for (let i = 0; i < 3 + id % 2; i++) {
      this.tone(p, .035, .045, f, f * 1.03, 'sine', .3, .008, i * .062)
    }
  }

  chirp(p) {
    ;[880, 1175, 990].forEach((f, i) => this.tone(p, .06, .11, f, f * 1.01, 'square', .5, .004, i * .13))
  }

  rush(p, s = 20) {
    this.noise(p, .5, s, 900, .5, 'lowpass', .9, .6, 240)
    this.noise(p, .22, s * .8, 2600, .8, 'bandpass', .7, .4, 1100)
    this.tone(p, .3, 1.6, 64, 38, 'sine', 1.4, .02)
  }

  lift(s) {
    this.clunk(null)
    this.tone(null, .16, s, 38, 41, 'sawtooth', .5, 1.2)
    this.tone(null, .06, s, 152, 166, 'triangle', .6, 1.4)
    this.noise(null, .13, s, 240, .7, 'lowpass', .4, 1.2, 320)
    for (let t = .9; t < s - .6; t += .62) {
      after(() => this.noise(null, .06, .06, 900 + luck.f() * 500, 2, 'bandpass', .7), t * 1000)
    }
    after(() => {
      this.boom(null)
      this.clunk(null)
    }, s * 1000)
  }

  ring(p, n = 3) {
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 14; i++) {
          for (const [f, v] of [[1420, .1], [1790, .07]]) {
            this.tone(p, v, .07, f, f, 'triangle', .9, .002, k * 3 + j * .62 + i * .034)
          }
        }
      }
    }
  }

  tick(p, v = .05) {
    this.noise(p, v, .018, 3400 + luck.f() * 600, 6, 'bandpass', .25, .001)
  }

  heart() {
    this.tone(null, .3, .13, 52, 38, 'sine', 0, .02)
    this.tone(null, .2, .15, 46, 34, 'sine', 0, .02, .27)
  }

  radio(p) {
    this.noise(p, .05, 21, 2600, .6, 'bandpass', .1, .5)
    const T = [0, 4, 7, 9, 7, 4, 2, 4, 0, -3, 0, 2, 4, 7, 4, 2, 0, 2, -3, -5, 0]
    T.forEach((n, i) => {
      const f = 392 * 2 ** (n / 12)
      const t = .8 + i * .92 + (i & 1) * .07
      this.tone(p, .13, 1.1, f, f * .996, 'triangle', .25, .02, t)
      this.tone(p, .05, .9, f * 2.003, f * 1.996, 'sine', .25, .02, t)
      if (i % 3 === 0) {
        this.tone(p, .1, 2.4, f / 2 * (i % 2 ? .75 : 1), f / 2 * (i % 2 ? .75 : 1), 'sine', .2, .04, t)
      }
    })
  }

  charge(p) {
    this.tone(p, .2, 3.4, 42, 168, 'sawtooth', .8, 1.2)
    this.tone(p, .07, 3.4, 336, 1344, 'sine', 1.2, 1.6)
    this.noise(p, .12, 3.4, 700, 2, 'bandpass', .8, 2, 4200)
  }

  leap() {
    this.boom(null)
    this.noise(null, .5, .5, 5200, .6, 'bandpass', 1.8, .004, 260)
    this.tone(null, .12, 2.6, 1568, 392, 'sine', 2, .01)
    this.tone(null, .08, 3.2, 98, 49, 'triangle', 1.6, .02)
  }

  relight(p) {
    this.boom(p)
    for (let i = 0; i < 9; i++) {
      after(() => {
        this.clunk([p[0] + (i + 1) * 2.4, p[1] + 2, p[2]])
        this.tone(p, .05, 1.4, 100, 100, 'sawtooth', 1, .3)
      }, 300 + i * 260)
    }
  }

  tram() {
    this.door(null)
    if (!this.on) return
    this.noise(null, .22, 5, 160, .7, 'lowpass', .5, 1.6, 420)
    this.tone(null, .07, 4.6, 70, 210, 'sawtooth', .4, 1.4)
    this.tone(null, .03, 4.6, 420, 1260, 'sine', .8, 1.6)
    for (let i = 0; i < 9; i++) {
      after(() => {
        this.noise(null, .16, .06, 500, 1)
        this.noise(null, .12, .06, 420, 1)
      }, 900 + i * 430 - i * i * 12)
    }
  }

  // three takes of its shot, made when he gets it out
  arm(k) {
    if (!this.on || this.shots?.[k]) return
    const c = this.c
    const S = (this.shots ||= {})[k] = []
    for (let n = 0; n < 3; n++) {
      const d = shotOf(k, n, c.sampleRate)
      const b = c.createBuffer(1, d.length, c.sampleRate)
      b.getChannelData(0).set(d)
      S.push(b)
    }
  }

  shot(k, late = 0) {
    if (!this.on || this.held || this.lost > .5) return
    this.arm(k)
    const c = this.c
    const s = c.createBufferSource()
    let n = luck.f() * 3 | 0
    if (n === this.take) n = (n + 1) % 3
    this.take = n
    s.buffer = this.shots[k][n]
    s.playbackRate.value = .97 + luck.f() * .06
    this.count(s)
    s.connect(this.out(null, 1.15, k === 'mac' || k === 'mp7' ? .8 : 1.5))
    s.start(c.currentTime + this.lead + late)
  }

  // The parts of a gun: what each does while he loads. Small guns sound higher
  gun(e, k) {
    const f = { colt: .82, beretta: 1, mac: .7, mp7: 1.2 }[k] * (.96 + luck.f() * .08)
    const tick = (v, F, d = .035, q = 2) => this.noise(null, v, d, F * f, q, 'bandpass', .3, .001)
    const ring = (v, F, d = .06) => this.tone(null, v, d, F * f, F * f * .97, 'triangle', .3, .001)
    if (e === 'release') {
      tick(.2, 2600)
      ring(.05, 1900)
    } else if (e === 'fall') {
      this.noise(null, .12, .12, 1500 * f, .9, 'bandpass', .2, .02, 700)
    } else if (e === 'scrape') {
      this.noise(null, .24, .1, 1900 * f, 1.6, 'bandpass', .3, .004, 2900 * f)
      ring(.05, 900)
    } else if (e === 'loose') {
      tick(.16, 1500, .05)
      ring(.05, 700)
    } else if (e === 'in') {
      tick(.32, 1300, .05, 1.2)
      ring(.12, 620, .08)
    } else if (e === 'slap') {
      this.noise(null, .42, .07, 480 * f, .8, 'lowpass', .4, .001)
      tick(.22, 1900, .03)
      ring(.1, 420, .07)
    } else if (e === 'slip') {
      this.noise(null, .16, .06, 900, .8, 'bandpass', .2, .003)
      tick(.14, 2100)
    } else if (e === 'load') {
      for (let i = 0; i < 6; i++) {
        after(() => {
          tick(.12 + luck.f() * .1, 2000 + luck.f() * 900, .03)
          ring(.03, 1500)
        }, i * 52)
      }
    } else if (e === 'back') {
      this.noise(null, .26, .09, 1500 * f, 1.5, 'bandpass', .35, .012, 2600 * f)
      tick(.3, 2300, .03)
      ring(.08, 1250)
    } else if (e === 'forward') {
      tick(.55, 1700, .045, 1)
      tick(.3, 3600, .025, 2.5)
      ring(.2, 880, .09)
      this.tone(null, .22, .06, 210 * f, 110 * f, 'sine', .3, .001)
    }
  }

  // Iron on iron: partials of a struck bar, none of them in tune with the next. f: how small the thing is, dull: 0
  // rings for ever, 1 is boxed in
  clang(p, f = 1, dull = 0) {
    const b = 415 * f * (.94 + luck.f() * .12)
    const L = 1.7 - dull * 1.25
    for (const [m, v, l] of [[1, .34, 1], [1.51, .16, .7], [2.76, .26, .62], [4.07, .1, .4], [5.4, .15, .3], [8.93, .07,
      .16]])
    {
      this.tone(p, v * (m > 3 ? 1 - dull * .6 : 1), L * l, b * m, b * m * .997, m < 2 ? 'triangle' : 'sine', 1, .001)
    }
    this.tone(p, .3, .12, 170, 70, 'sine', .4, .001)
    this.noise(p, .4, .035, 4200, .8, 'bandpass', .5, .001)
  }

  whoosh(f = 1) {
    this.noise(null, .1, .2 / f, 500 * f, .9, 'bandpass', .1, .06 / f, 1500 * f)
  }

  smash(p, big) {
    this.noise(p, .5, .12, 5200, .6, 'highpass', .5, .001)
    for (let i = 0; i < (big ? 11 : 6); i++) {
      const f = 2300 + luck.f() * 4200
      this.tone(p, .07, .1 + luck.f() * .22, f, f * .99, 'sine', .6, .001, luck.f() * luck.f() * (big ? .55 : .3))
    }
  }

  shatter(p) {
    this.noise(p, .75, .1, 3600, .5, 'highpass', .8, .001)
    this.tone(p, .3, .12, 190, 90, 'triangle', .5, .001)
    for (let i = 0; i < 20; i++) {
      const f = 1900 + luck.f() * 4600
      this.tone(p, .075, .08 + luck.f() * .3, f, f * .99, 'sine', .8, .001, .05 + luck.f() ** 1.6 * .95)
    }
    this.noise(p, .45, .5, 5200, .6, 'highpass', .8, .02)
    after(() => this.noise(p, .4, .35, 4200, .6, 'highpass', .7, .004), 330)
  }

  pop(p) {
    this.noise(p, .55, .05, 1500, .6, 'bandpass', .7, .001)
    this.smash(p, true)
    this.tone(p, .12, .3, 120, 60, 'sawtooth', .4, .001)
  }

  // a cardboard box: a hollow thump and a rustle
  card(p, v = 1) {
    const r = .9 + luck.f() * .2
    this.noise(p, .75 * v, .1, 300 * r, .9, 'lowpass', .3, .002, 130)
    this.tone(p, .3 * v, .07, 135 * r, 80, 'sine', .3, .001)
    this.noise(p, .16 * v, .09, 1500 * r, .7, 'bandpass', .3, .004, 700)
  }

  // a moulded panel: a short hollow knock, nothing rings
  plastic(p, v = 1) {
    const r = .88 + luck.f() * .24
    this.tone(p, .42 * v, .07, 330 * r, 215 * r, 'triangle', .35, .001)
    this.tone(p, .12 * v, .045, 790 * r, 620 * r, 'sine', .3, .001)
    this.noise(p, .4 * v, .045, 1250 * r, .9, 'bandpass', .4, .001, 600)
  }

  crack(p) {
    this.noise(p, .6, .07, 900, .8, 'bandpass', .5, .001, 400)
    this.tone(p, .35, .1, 210, 90, 'triangle', .4, .001)
    for (let i = 0; i < 4; i++) {
      after(() => this.noise(p, .22, .03, 1100 + luck.f() * 900, 2, 'bandpass', .4, .001), 40 + i * 45 + luck.f() * 30)
    }
  }

  // the hammer falls on nothing
  hammer() {
    const r = .93 + luck.f() * .14
    this.noise(null, .5, .028, 3000 * r, 2.2, 'bandpass', .35, .001)
    this.noise(null, .3, .05, 1050 * r, 3, 'bandpass', .3, .001)
    this.tone(null, .13, .04, 1150 * r, 1000 * r, 'triangle', .3, .001)
  }

  ping(p) {
    this.tone(p, .3, .4, 1900 + luck.f() * 1600, 1300, 'triangle', 1, .001)
    this.noise(p, .35, .07, 3200, 1)
  }

  thud(p) {
    this.noise(p, .6, .13, 320, .8, 'lowpass', .4)
  }

  screech(p, big, die) {
    const f = big ? 210 : 640
    const L = die ? 1.1 : .55
    for (const [m, v] of [[1, .4], [1.52, .25], [2.71, .16]]) {
      this.tone(p, v, L, f * m * (1 + luck.f() * .1), f * m * (die ? .35 : 1.5), 'sawtooth', 1.1, .03)
    }
    this.noise(p, .3, L, f * 4, 1.4, 'bandpass', 1, .04, f * (die ? 1.2 : 6))
  }

  // the walkers: a heavy bare foot, breath, a rattle in the throat, and the sound it makes when it is sure
  tread(p, k, way) {
    const v = (.34 + k * .5) * way
    this.noise(p, v, .13, 170, .8, 'lowpass', .9, .002)
    this.tone(p, v * .8, .2, 58, 34, 'sine', .8, .002)
    this.noise(p, v * .16, .22, 1300 + luck.f() * 500, 1.2, 'bandpass', .6, .05, 700)
  }

  breath(p, k) {
    this.noise(p, .3 * k, 1.1, 380, 1.6, 'bandpass', .5, .45, 640)
    after(() => this.noise(p, .36 * k, 1.4, 560, 1.3, 'bandpass', .5, .3, 240), 1250)
  }

  croak(p, short) {
    const n = short ? 6 : 13
    for (let i = 0; i < n; i++) {
      this.tone(p, .34 * (1 - i / n * .6), .06, 88 - i * 2 + luck.f() * 9, 60, 'sawtooth', .8, .002,
        i * (.05 + i * .004))
    }
    this.noise(p, .16, n * .06, 700, 1.6, 'bandpass', .7, .05, 420)
  }

  roar(p, hurt) {
    const f = hurt ? 190 : 118
    const L = hurt ? 1 : 1.7
    for (const [m, v] of [[1, .55], [1.06, .4], [1.98, .25], [3.1, .13]]) {
      this.tone(p, v, L, f * m, f * m * (hurt ? 1.6 : .52), 'sawtooth', 1.6, .09)
    }
    this.noise(p, .55, L, 900, .7, 'bandpass', 1.5, .1, hurt ? 1700 : 260)
  }

  swipe(p) {
    this.noise(p, .5, .2, 700, .7, 'bandpass', .4, .04, 2300)
  }

  fall(p) {
    this.tone(p, .5, 2.4, 120, 31, 'sawtooth', 1.6, .05)
    this.noise(p, .4, 2.2, 620, .8, 'bandpass', 1.4, .1, 160)
  }

  hiss(p) {
    this.noise(p, .35, .4, 3600, .9, 'bandpass', .4, .08, 5200)
  }

  bite(p, big) {
    this.noise(null, .5, .1, big ? 240 : 700, .8, 'lowpass', .4)
    this.tone(null, .4, .2, big ? 85 : 140, 50, 'sawtooth', .5)
  }

  click(p, big) {
    for (let i = 0; i < 5; i++) {
      after(() => this.noise(p, .4, .025, big ? 700 : 1900, 5, 'bandpass', 1.4), i * (big ? 130 : 65))
    }
  }

  scratch(p) {
    for (let i = 0; i < 3; i++) {
      after(() => this.noise(p, .7, .22, 2600, 2.5, 'bandpass', .8, .03, 1300), i * 210)
    }
  }

  squelch(p, v = 1) {
    this.noise(p, .6 * v, .35, 500, 1.2, 'lowpass', .5, .01, 150)
    this.tone(p, .25 * v, .2, 190, 70, 'sine', .4)
  }

  creak(p) {
    const f = 60 + luck.f() * 120
    for (let i = 0; i < 3; i++) {
      this.tone(p, .22, 1.2 + luck.f() * 2, f * (1 + i * 1.51), f * (.8 + i * 1.4), i ? 'sine' : 'sawtooth', 1.6, .4,
        i * .13)
    }
  }

  blast(p) {
    this.noise(p, 1.6, .5, 900, .4, 'lowpass', 2.2, .001, 90)
    this.noise(p, .9, .09, 2600, .4, 'bandpass', 1.4, .001)
    this.tone(p, 1.3, 1.3, 92, 24, 'sine', 2, .002)
    this.noise(p, .5, 3.2, 240, .5, 'lowpass', 2, .06, 60)
    for (let i = 0; i < 6; i++) {
      after(() => this.noise(p, .12, .1, 2400 + luck.f() * 3000, 2, 'bandpass', .8, .001, 900), 450 + luck.f() * 1300)
    }
  }

  boom(p) {
    this.tone(p, 1, 3.5, 48, 26, 'sine', 2, .02)
    this.noise(p, .4, 1.8, 180, .6, 'lowpass', 2, .01)
  }

  update(dt, s) { // s: {p, yaw, hum, wet, power}
    if (!this.on) return
    this.pos = s.p
    this.yaw = s.yaw
    // Cut off from outside, by a phone call for one: its clock stands still, and all that is asked for meanwhile would
    // go off at once afterwards. So nothing is, and once a second it is asked to go on
    if (this.c.state === 'running') {
      this.lost = 0
    } else {
      const l = this.lost || 0
      this.lost = l + dt
      if (Math.floor(this.lost) > Math.floor(l)) this.c.resume().catch(() => {})
      if (this.lost > .5) return
    }
    const t = this.c.currentTime
    const k = (n, v) => n.setTargetAtTime(v, t, .4)
    const on = s.hush ? 0 : 1
    k(this.air.a.gain, .09 * on)
    k(this.hum.gain, s.hum * on)
    k(this.eng.gain, (.02 + .05 * s.power) * (.6 + 1.5 * (s.aft || 0)) * on)
    if (s.hush) return
    this.wetf = s.wet > .5 ? .9 : 0
    const near = r => [s.p[0] + (luck.f() - .5) * r, s.p[1] + (luck.f() - .3) * 5, s.p[2] + (luck.f() - .5) * r]
    if ((this.dripT -= dt) < 0) {
      this.dripT = .4 + luck.f() * (s.wet > .4 ? 1.6 : 26)
      const f = 900 + luck.f() * 900
      this.tone(near(12), .09, .09, f, f * 1.9, 'sine', 1.3, .002)
    }
    if ((this.next -= dt) < 0) {
      this.next = 9 + luck.f() * 26
      const q = luck.f()
      q < .55
        ? this.creak(near(40))
        : q < .8
        ? this.boom(near(80))
        : this.noise(near(20), .2, 2.6, 900, .8, 'bandpass', 1.4, .5, 500)
    }
  }
}
