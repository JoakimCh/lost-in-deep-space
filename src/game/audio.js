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
    const audioContext = window.AudioContext || window.webkitAudioContext
    if (!audioContext) return
    const context = this.context = new audioContext({
      latencyHint: this.simple ? .12 : this.phone ? .06 : 'interactive'
    })
    this.on = true
    this.lead = this.simple ? .02 : this.phone ? .012 : .005
    const gainOf = (v, master) => {
      const gain = context.createGain()
      gain.gain.value = v
      gain.connect(master)
      return gain
    }
    // three rooms to stand in; room() mixes them
    const comp = context.createDynamicsCompressor()
    comp.connect(context.destination)
    this.muff = context.createBiquadFilter()
    this.muff.type = 'lowpass'
    this.muff.frequency.value = 2e4
    this.muff.Q.value = .3
    this.muff.connect(comp)
    this.master = gainOf(.9 * (this.vol ?? 1), this.muff)
    this.rev = context.createGain()
    const rooms = this.simple ? [1.1] : LIFE
    if (this.simple) {
      this.rev.channelCount = 1
      this.rev.channelCountMode = 'explicit'
    }
    this.wets = rooms.map((seconds, which) => {
      const len = context.sampleRate * seconds * 1.12 | 0
      const buffer = context.createBuffer(this.simple ? 1 : 2, len, context.sampleRate)
      for (let index = 0; index < buffer.numberOfChannels; index++) {
        const channelData = buffer.getChannelData(index)
        let long = 0
        for (let i = 0; i < len; i++) {
          const time = i / len
          long += ((luck.random() * 2 - 1) - long) * (.55 + (2 - which) * .1 - .45 * time)
          channelData[i] = long * Math.pow(1 - time, 3.2)
        }
      }
      const convolver = context.createConvolver()
      const last = which === rooms.length - 1
      const out = gainOf(last ? .55 : 0, this.master)
      convolver.buffer = buffer
      convolver.connect(out)
      const send = gainOf(last ? 1 : 0, convolver)
      this.rev.connect(send)
      if (last) this.far = convolver
      return { out, send }
    })
    this.dry = gainOf(1, this.master)
    const noiseBuffer = this.noiseBuffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate)
    const samples = noiseBuffer.getChannelData(0)
    let last = 0
    this.pink = context.createBuffer(1, noiseBuffer.length, context.sampleRate)
    const channelData = this.pink.getChannelData(0)
    for (let i = 0; i < samples.length; i++) {
      samples[i] = luck.random() * 2 - 1
      last = last * .985 + samples[i] * .11
      channelData[i] = last
    }
    const loop = (buf, freq, sharp, type, v) => {
      const source = context.createBufferSource()
      source.buffer = buf
      source.loop = true
      const filter = context.createBiquadFilter()
      filter.type = type
      filter.frequency.value = freq
      filter.Q.value = sharp
      const gain = gainOf(v, this.master)
      source.connect(filter)
      filter.connect(gain)
      source.start(0, luck.random() * 2)
      return { gain, filter }
    }
    this.air = loop(this.pink, 260, .4, 'lowpass', .09)
    this.hum = gainOf(0, this.master)
    this.engine = gainOf(.05, this.master)
    for (const [freq, v] of [[100, .5], [200, .22], [300.4, .1], [601, .05]]) {
      const oscillator = context.createOscillator()
      oscillator.type = 'sawtooth'
      oscillator.frequency.value = freq
      oscillator.connect(gainOf(v * .12, this.hum))
      oscillator.start()
    }
    for (const freq of [31, 31.35, 46.6, 62.2]) {
      const oscillator = context.createOscillator()
      oscillator.type = 'triangle'
      oscillator.frequency.value = freq
      oscillator.connect(gainOf(.6, this.engine))
      oscillator.start()
    }
  }

  // a menu is open: silence, and everything half played goes on where it was
  hold(held) {
    this.held = held
    this.lost = 0
    if (this.context) held ? this.context.suspend() : this.context.resume()
  }

  // the page is out of sight
  away(v) {
    if (this.context && !this.held) v ? this.context.suspend() : this.context.resume()
  }

  // his ears full of water
  under(on) {
    if (this.on) {
      this.muff.frequency.setTargetAtTime(on ? 380 : 2e4, this.context.currentTime, on ? .04 : .12)
    }
  }

  volume(level) {
    this.vol = level
    if (this.on) this.master.gain.value = .9 * level
  }

  out(pos, innerVolume, wet = .5) {
    const context = this.context
    const gainOf = context.createGain()
    const pan = context.createStereoPanner()
    let volume = 1
    if (pos) {
      const dx = pos[0] - this.pos[0]
      const dz = pos[2] - this.pos[2]
      const distance = Math.hypot(dx, dz, pos[1] - this.pos[1])
      volume = 1 / (1 + distance * distance * .06)
      pan.pan.value = Math.max(-1, Math.min(1, (dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw)) / (distance + .5))) *
        .8
    }
    gainOf.gain.value = innerVolume * volume
    const cut = pos && !pos[3] && this.cut?.(pos)
    if (cut) {
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = cut
      filter.Q.value = .4
      gainOf.connect(filter)
      filter.connect(pan)
    } else {
      gainOf.connect(pan)
    }
    pan.connect(this.dry)
    const gain = context.createGain()
    gain.gain.value = wet * (pos ? Math.min(3, .5 / Math.max(volume, .1)) : 1)
    pan.connect(gain)
    gain.connect(pos && volume < .11 ? this.far : this.rev)
    return gainOf
  }

  // how long a clap lives here: small dry rooms answer at once and hardly, halls late and long
  room(size) {
    if (!this.on) return
    const currentTime = this.context.currentTime
    const x = Math.max(0, Math.min(2, size < LIFE[1]
      ? Math.log(size / LIFE[0]) / Math.log(LIFE[1] / LIFE[0])
      : 1 + Math.log(size / LIFE[1]) / Math.log(LIFE[2] / LIFE[1])))
    if (this.simple) {
      return void this.wets[0].out.gain.setTargetAtTime(.16 + .2 * x, currentTime,
        .15) /* one echo, only louder or softer */
    }
    this.wets.forEach((wet, index) =>
      wet.send.gain.setTargetAtTime(Math.sqrt(Math.max(0, 1 - Math.abs(x - index))), currentTime, .15)
    )
    this.wets[0].out.gain.setTargetAtTime(.34, currentTime, .15)
    this.wets[1].out.gain.setTargetAtTime(.42, currentTime, .15)
  }

  noise(pos, volume, seconds, pitch, sharp = 1, type = 'bandpass', wet = .5, atk = .003, freqTo = pitch) {
    if (!this.on || this.held || this.lost > .5 || this.full(pos, volume)) return
    const context = this.context
    const time = context.currentTime + this.lead
    const source = context.createBufferSource()
    source.buffer = this.noiseBuffer
    source.loop = seconds > .9
    this.count(source)
    const filter = context.createBiquadFilter()
    filter.type = type
    filter.frequency.setValueAtTime(pitch, time)
    filter.frequency.exponentialRampToValueAtTime(freqTo, time + seconds)
    filter.Q.value = sharp
    const gain = context.createGain()
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(1, time + atk)
    gain.gain.exponentialRampToValueAtTime(.001, time + seconds)
    source.connect(filter)
    filter.connect(gain)
    gain.connect(this.out(pos, volume, wet))
    source.start(time, luck.random() * 2, seconds + .05)
  }

  tone(pos, volume, seconds, pitch, freqTo = pitch, type = 'sine', wet = .5, atk = .005, delay = 0) {
    if (!this.on || this.held || this.lost > .5 || !delay && this.full(pos, volume)) return
    const context = this.context
    const time = context.currentTime + this.lead + delay
    const oscillator = context.createOscillator()
    if (!delay) this.count(oscillator)
    oscillator.type = type
    oscillator.frequency.setValueAtTime(pitch, time)
    oscillator.frequency.exponentialRampToValueAtTime(freqTo, time + seconds)
    const gain = context.createGain()
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(1, time + atk)
    gain.gain.exponentialRampToValueAtTime(.001, time + seconds)
    oscillator.connect(gain)
    gain.connect(this.out(pos, volume, wet))
    oscillator.start(time)
    oscillator.stop(time + seconds + .05)
  }

  // Many at once is what a phone cannot keep up with. With a lot going on, what is hardly heard anyway is left out
  count(source) {
    this.busy++
    source.onended = () => {
      this.busy--
    }
  }

  full(pos, volume) {
    if (this.busy < (this.simple ? 10 : 40)) return false
    const distance = pos ? Math.hypot(pos[0] - this.pos[0], pos[1] - this.pos[1], pos[2] - this.pos[2]) : 0
    return volume / (1 + distance * distance * .06) < (this.busy < (this.simple ? 24 : 80) ? .03 : .12)
  }

  slosh(v = 1) {
    const pitch = .85 + luck.random() * .3
    this.noise(null, .13 * v, .34, 620 * pitch, .8, 'lowpass', .35, .05, 260)
    this.noise(null, .05 * v, .22, 2100 * pitch, 1.2, 'bandpass', .4, .09, 900)
    if (luck.chance(.5)) this.tone(null, .03 * v, .12, 240 * pitch, 520 * pitch, 'sine', .5, .01, .12)
  }

  pump(pos) {
    this.clunk(pos)
    this.tone(pos, .16, 26, 34, 52, 'sawtooth', .5, 2.5)
    this.tone(pos, .1, 25, 98, 104, 'triangle', .6, 3)
    for (let i = 0; i < 22; i++) {
      after(() => {
        this.noise(pos, .1, .7, 300 + i * 14 + luck.random() * 200, 2, 'bandpass', .6, .1, 180)
        if (i > 15) this.tone(pos, .07, .3, 180, 90 + luck.random() * 200, 'sine', .7)
      }, 1200 + i * 1080)
    }
  }

  step(kind, soft) { // heel, weight, ball of the foot; left and right
    if (kind === 'water') return this.slosh(soft ? .4 : 1)
    if (!this.on || this.held) return
    const v = soft ? .05 : .16
    const pitch = .9 + luck.random() * .2
    const side = (this.foot = -(this.foot || 1)) * .16
    const pos = [this.pos[0] + Math.cos(this.yaw) * side, this.pos[1], this.pos[2] - Math.sin(this.yaw) * side, 1]
    if (kind === 'moss') {
      this.noise(pos, v * 1.2, .16, 420 * pitch, .7, 'lowpass', .2)
      this.noise(pos, v * .22, .1, 1700 * pitch, .8, 'bandpass', .1, .03)
    } else if (kind === 'ladder') {
      this.tone(pos, .07, .3, 520 * pitch, 500 * pitch, 'triangle', 1.6)
      this.noise(pos, .06, .08, 1800, 1)
    } else {
      const [innerHeel, weight, last, heel] = FEET[kind] || FEET.x
      this.noise(pos, v * innerHeel[3], innerHeel[4], innerHeel[0] * pitch, innerHeel[1], innerHeel[2], .7 * heel)
      this.tone(pos, v * weight[1], .13, weight[0] * pitch, weight[0] * .63, 'sine', heel)
      after(
        () =>
          this.noise(pos, v * last[2] * (.8 + luck.random() * .4), last[3], last[0] * pitch, last[1], 'bandpass',
            .5 * heel, .004),
        soft ? 120 : 62 + luck.random() * 14
      )
      if (kind === 'grate') {
        for (const [number, step, amount] of [[1, .2, .35], [2.31, .08, .2]]) {
          this.tone(pos, v * step, amount, 760 * pitch * number, 745 * pitch * number, 'triangle', 1.6)
        }
      }
      if (kind === 'wood' && luck.chance(.07)) {
        this.tone(pos, v * .2, .35, 210 + luck.random() * 160, 260 + luck.random() * 200, 'sawtooth', .5, .12, .05)
      }
      if (this.shards) {
        this.noise(pos, v * .8, .06, 5200 * pitch, 1, 'highpass', .4, .002)
        this.tone(pos, v * .14, .09, 2600 + luck.random() * 2400, 2500, 'sine', .4, .001, .03)
      }
      if (this.grit > luck.random() && kind !== 'carpet') {
        this.noise(pos, v * .35, .07, 3300 * pitch, 1.4, 'bandpass', .3, .01)
      }
    }
    if (this.wetf) this.noise(pos, v * this.wetf, .13, 1500 * pitch, .8, 'bandpass', .6, .02, 700)
  }

  squeak(pos) {
    for (let i = 0; i < 2 + luck.random() * 3; i++) {
      this.tone(pos, .05, .06, 3200 + luck.random() * 1500, 4800, 'sine', .4, .01, i * .09)
    }
  }

  // a reed organ: bellows, then four slow chords, each reed a little out with its neighbour
  organ(pos) {
    this.noise(pos, .05, 2.2, 240, .8, 'lowpass', .3, .6, 420)
    const CHORDS = [[174.6, 220, 261.6, 349.2], [146.8, 220, 293.7, 349.2], [116.5, 233.1, 293.7, 349.2], [130.8, 196,
      261.6, 329.6], [87.3, 174.6, 220, 261.6]]
    CHORDS.forEach((chord, i) => {
      const long = i === 4 ? 4.6 : 2.7
      chord.forEach((pitch, index) => {
        const wait = .9 + i * 2.6 + index * .02
        this.tone(pos, .05, long, pitch * 1.002, pitch * 1.002, 'sawtooth', .9, .35, wait)
        this.tone(pos, .05, long, pitch * .996, pitch * .994, 'triangle', .9, .3, wait)
      })
    })
    for (let i = 0; i < 9; i++) {
      after(() => this.noise(pos, .05, .28, 170 + (i & 1) * 40, 1, 'lowpass', .2, .08), 300 + i * 1500)
    }
  }

  purr(pos, seconds = 4) { // breath in, breath out: a low rumble chopped 25 times a second
    if (!this.on || this.held || this.lost > .5) return
    const context = this.context
    const currentTime = context.currentTime
    const source = context.createBufferSource()
    const filter = context.createBiquadFilter()
    const chop = context.createGain()
    const lfo = context.createOscillator()
    const depth = context.createGain()
    const gain = context.createGain()
    source.buffer = this.noiseBuffer
    source.loop = true
    filter.type = 'lowpass'
    filter.frequency.value = 230
    lfo.type = 'triangle'
    chop.gain.value = .5
    depth.gain.value = .5
    gain.gain.setValueAtTime(0, currentTime)
    for (let i = 0; i * .75 < seconds; i++) {
      const at = currentTime + i * .75
      const out = i % 2
      lfo.frequency.setValueAtTime(out ? 23 : 27, at)
      gain.gain.setValueAtTime(.001, at)
      gain.gain.linearRampToValueAtTime(out ? 1 : .7, at + .2)
      gain.gain.linearRampToValueAtTime(.001, at + .73)
    }
    lfo.connect(depth)
    depth.connect(chop.gain)
    source.connect(filter)
    filter.connect(chop)
    chop.connect(gain)
    gain.connect(this.out(pos, .32, .12))
    source.start(currentTime)
    lfo.start(currentTime)
    source.stop(currentTime + seconds + .3)
    lfo.stop(currentTime + seconds + .3)
  }

  meow(pos) {
    this.tone(pos, .09, .55, 520, 380, 'sawtooth', .7, .12)
    this.tone(pos, .05, .5, 1040, 780, 'sine', .7, .12)
  }

  door(pos) {
    this.noise(pos, .25, .8, 700, .6, 'bandpass', .8, .08, 300)
    this.tone(pos, .2, 1.1, 58, 44, 'sawtooth', .6, .05)
    after(() => {
      this.noise(pos, .3, .16, 240, .8, 'lowpass', 1)
      this.tone(pos, .3, .4, 82, 50, 'sine', 1)
    }, 900)
  }

  clunk(pos) {
    this.tone(pos, .2, .25, 180, 90, 'triangle', .7)
    this.noise(pos, .14, .06, 1600, 1)
  }

  pick() {
    this.noise(null, .07, .12, 2400, .8, 'bandpass', .2, .02)
  }
  beep(pitch = 880) {
    this.tone(null, .03, .07, pitch, pitch, 'square', .2)
  }

  knock(pos, count = 3) {
    for (let i = 0; i < count; i++) {
      after(() => {
        this.tone(pos, .8, .3, 130, 85, 'triangle', 1.6)
        this.noise(pos, .3, .05, 700, 1)
      }, i * 520 + (i === count - 1 ? 260 : 0))
    }
  }

  walk(spot, count) {
    for (let i = 0; i < count; i++) {
      after(() => {
        const pos = [spot[0] + i * .7, spot[1], spot[2]]
        this.tone(pos, .7, .14, 90, 55, 'sine', 1.4)
        this.noise(pos, .35, .08, 600, .8, 'bandpass', 1.4)
      }, i * 640 + luck.random() * 40)
    }
  }

  patter(pos) {
    for (let i = 0; i < 9; i++) {
      after(() => this.noise(pos, .05, .012, 3000 + luck.random() * 2500, 4, 'bandpass', .1), i * 35)
    }
  }

  cricket(pos, id) {
    const pitch = 3900 + id % 7 * 130
    for (let i = 0; i < 3 + id % 2; i++) {
      this.tone(pos, .035, .045, pitch, pitch * 1.03, 'sine', .3, .008, i * .062)
    }
  }

  chirp(pos) {
    ;[880, 1175, 990].forEach((pitch, i) => this.tone(pos, .06, .11, pitch, pitch * 1.01, 'square', .5, .004, i * .13))
  }

  rush(pos, seconds = 20) {
    this.noise(pos, .5, seconds, 900, .5, 'lowpass', .9, .6, 240)
    this.noise(pos, .22, seconds * .8, 2600, .8, 'bandpass', .7, .4, 1100)
    this.tone(pos, .3, 1.6, 64, 38, 'sine', 1.4, .02)
  }

  lift(seconds) {
    this.clunk(null)
    this.tone(null, .16, seconds, 38, 41, 'sawtooth', .5, 1.2)
    this.tone(null, .06, seconds, 152, 166, 'triangle', .6, 1.4)
    this.noise(null, .13, seconds, 240, .7, 'lowpass', .4, 1.2, 320)
    for (let index = .9; index < seconds - .6; index += .62) {
      after(() => this.noise(null, .06, .06, 900 + luck.random() * 500, 2, 'bandpass', .7), index * 1000)
    }
    after(() => {
      this.boom(null)
      this.clunk(null)
    }, seconds * 1000)
  }

  ring(pos, layers = 3) {
    for (let index = 0; index < layers; index++) {
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 14; i++) {
          for (const [pitch, v] of [[1420, .1], [1790, .07]]) {
            this.tone(pos, v, .07, pitch, pitch, 'triangle', .9, .002, index * 3 + j * .62 + i * .034)
          }
        }
      }
    }
  }

  tick(pos, v = .05) {
    this.noise(pos, v, .018, 3400 + luck.random() * 600, 6, 'bandpass', .25, .001)
  }

  heart() {
    this.tone(null, .3, .13, 52, 38, 'sine', 0, .02)
    this.tone(null, .2, .15, 46, 34, 'sine', 0, .02, .27)
  }

  radio(pos) {
    this.noise(pos, .05, 21, 2600, .6, 'bandpass', .1, .5)
    const MELODY = [0, 4, 7, 9, 7, 4, 2, 4, 0, -3, 0, 2, 4, 7, 4, 2, 0, 2, -3, -5, 0]
    MELODY.forEach((note, i) => {
      const pitch = 392 * 2 ** (note / 12)
      const time = .8 + i * .92 + (i & 1) * .07
      this.tone(pos, .13, 1.1, pitch, pitch * .996, 'triangle', .25, .02, time)
      this.tone(pos, .05, .9, pitch * 2.003, pitch * 1.996, 'sine', .25, .02, time)
      if (i % 3 === 0) {
        this.tone(pos, .1, 2.4, pitch / 2 * (i % 2 ? .75 : 1), pitch / 2 * (i % 2 ? .75 : 1), 'sine', .2, .04, time)
      }
    })
  }

  charge(pos) {
    this.tone(pos, .2, 3.4, 42, 168, 'sawtooth', .8, 1.2)
    this.tone(pos, .07, 3.4, 336, 1344, 'sine', 1.2, 1.6)
    this.noise(pos, .12, 3.4, 700, 2, 'bandpass', .8, 2, 4200)
  }

  leap() {
    this.boom(null)
    this.noise(null, .5, .5, 5200, .6, 'bandpass', 1.8, .004, 260)
    this.tone(null, .12, 2.6, 1568, 392, 'sine', 2, .01)
    this.tone(null, .08, 3.2, 98, 49, 'triangle', 1.6, .02)
  }

  relight(pos) {
    this.boom(pos)
    for (let i = 0; i < 9; i++) {
      after(() => {
        this.clunk([pos[0] + (i + 1) * 2.4, pos[1] + 2, pos[2]])
        this.tone(pos, .05, 1.4, 100, 100, 'sawtooth', 1, .3)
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
  arm(kind) {
    if (!this.on || this.shots?.[kind]) return
    const context = this.context
    const innerShot = (this.shots ||= {})[kind] = []
    for (let index = 0; index < 3; index++) {
      const shot = shotOf(kind, index, context.sampleRate)
      const buffer = context.createBuffer(1, shot.length, context.sampleRate)
      buffer.getChannelData(0).set(shot)
      innerShot.push(buffer)
    }
  }

  shot(kind, late = 0) {
    if (!this.on || this.held || this.lost > .5) return
    this.arm(kind)
    const context = this.context
    const source = context.createBufferSource()
    let take = luck.random() * 3 | 0
    if (take === this.take) take = (take + 1) % 3
    this.take = take
    source.buffer = this.shots[kind][take]
    source.playbackRate.value = .97 + luck.random() * .06
    this.count(source)
    source.connect(this.out(null, 1.15, kind === 'mac' || kind === 'mp7' ? .8 : 1.5))
    source.start(context.currentTime + this.lead + late)
  }

  // The parts of a gun: what each does while he loads. Small guns sound higher
  gun(what, kind) {
    const pitch = { colt: .82, beretta: 1, mac: .7, mp7: 1.2 }[kind] * (.96 + luck.random() * .08)
    const tick = (v, factor, seconds = .035, sharp = 2) =>
      this.noise(null, v, seconds, factor * pitch, sharp, 'bandpass', .3, .001)
    const ring = (v, factor, seconds = .06) =>
      this.tone(null, v, seconds, factor * pitch, factor * pitch * .97, 'triangle', .3, .001)
    if (what === 'release') {
      tick(.2, 2600)
      ring(.05, 1900)
    } else if (what === 'fall') {
      this.noise(null, .12, .12, 1500 * pitch, .9, 'bandpass', .2, .02, 700)
    } else if (what === 'scrape') {
      this.noise(null, .24, .1, 1900 * pitch, 1.6, 'bandpass', .3, .004, 2900 * pitch)
      ring(.05, 900)
    } else if (what === 'loose') {
      tick(.16, 1500, .05)
      ring(.05, 700)
    } else if (what === 'in') {
      tick(.32, 1300, .05, 1.2)
      ring(.12, 620, .08)
    } else if (what === 'slap') {
      this.noise(null, .42, .07, 480 * pitch, .8, 'lowpass', .4, .001)
      tick(.22, 1900, .03)
      ring(.1, 420, .07)
    } else if (what === 'slip') {
      this.noise(null, .16, .06, 900, .8, 'bandpass', .2, .003)
      tick(.14, 2100)
    } else if (what === 'load') {
      for (let i = 0; i < 6; i++) {
        after(() => {
          tick(.12 + luck.random() * .1, 2000 + luck.random() * 900, .03)
          ring(.03, 1500)
        }, i * 52)
      }
    } else if (what === 'back') {
      this.noise(null, .26, .09, 1500 * pitch, 1.5, 'bandpass', .35, .012, 2600 * pitch)
      tick(.3, 2300, .03)
      ring(.08, 1250)
    } else if (what === 'forward') {
      tick(.55, 1700, .045, 1)
      tick(.3, 3600, .025, 2.5)
      ring(.2, 880, .09)
      this.tone(null, .22, .06, 210 * pitch, 110 * pitch, 'sine', .3, .001)
    }
  }

  // Iron on iron: partials of a struck bar, none of them in tune with the next. pitch: how small the thing is, dull: 0
  // rings for ever, 1 is boxed in
  clang(pos, pitch = 1, dull = 0) {
    const freq = 415 * pitch * (.94 + luck.random() * .12)
    const seconds = 1.7 - dull * 1.25
    for (const [first, v, amount] of [[1, .34, 1], [1.51, .16, .7], [2.76, .26, .62], [4.07, .1, .4], [5.4, .15, .3], [
      8.93,
      .07,
      .16
    ]]) {
      this.tone(pos, v * (first > 3 ? 1 - dull * .6 : 1), seconds * amount, freq * first, freq * first * .997,
        first < 2 ? 'triangle' : 'sine', 1, .001)
    }
    this.tone(pos, .3, .12, 170, 70, 'sine', .4, .001)
    this.noise(pos, .4, .035, 4200, .8, 'bandpass', .5, .001)
  }

  whoosh(pitch = 1) {
    this.noise(null, .1, .2 / pitch, 500 * pitch, .9, 'bandpass', .1, .06 / pitch, 1500 * pitch)
  }

  smash(pos, big) {
    this.noise(pos, .5, .12, 5200, .6, 'highpass', .5, .001)
    for (let i = 0; i < (big ? 11 : 6); i++) {
      const pitch = 2300 + luck.random() * 4200
      this.tone(pos, .07, .1 + luck.random() * .22, pitch, pitch * .99, 'sine', .6, .001,
        luck.random() * luck.random() * (big ? .55 : .3))
    }
  }

  shatter(pos) {
    this.noise(pos, .75, .1, 3600, .5, 'highpass', .8, .001)
    this.tone(pos, .3, .12, 190, 90, 'triangle', .5, .001)
    for (let i = 0; i < 20; i++) {
      const pitch = 1900 + luck.random() * 4600
      this.tone(pos, .075, .08 + luck.random() * .3, pitch, pitch * .99, 'sine', .8, .001,
        .05 + luck.random() ** 1.6 * .95)
    }
    this.noise(pos, .45, .5, 5200, .6, 'highpass', .8, .02)
    after(() => this.noise(pos, .4, .35, 4200, .6, 'highpass', .7, .004), 330)
  }

  pop(pos) {
    this.noise(pos, .55, .05, 1500, .6, 'bandpass', .7, .001)
    this.smash(pos, true)
    this.tone(pos, .12, .3, 120, 60, 'sawtooth', .4, .001)
  }

  // a cardboard box: a hollow thump and a rustle
  card(pos, v = 1) {
    const pitch = .9 + luck.random() * .2
    this.noise(pos, .75 * v, .1, 300 * pitch, .9, 'lowpass', .3, .002, 130)
    this.tone(pos, .3 * v, .07, 135 * pitch, 80, 'sine', .3, .001)
    this.noise(pos, .16 * v, .09, 1500 * pitch, .7, 'bandpass', .3, .004, 700)
  }

  // a moulded panel: a short hollow knock, nothing rings
  plastic(pos, v = 1) {
    const pitch = .88 + luck.random() * .24
    this.tone(pos, .42 * v, .07, 330 * pitch, 215 * pitch, 'triangle', .35, .001)
    this.tone(pos, .12 * v, .045, 790 * pitch, 620 * pitch, 'sine', .3, .001)
    this.noise(pos, .4 * v, .045, 1250 * pitch, .9, 'bandpass', .4, .001, 600)
  }

  crack(pos) {
    this.noise(pos, .6, .07, 900, .8, 'bandpass', .5, .001, 400)
    this.tone(pos, .35, .1, 210, 90, 'triangle', .4, .001)
    for (let i = 0; i < 4; i++) {
      after(() => this.noise(pos, .22, .03, 1100 + luck.random() * 900, 2, 'bandpass', .4, .001),
        40 + i * 45 + luck.random() * 30)
    }
  }

  // the hammer falls on nothing
  hammer() {
    const pitch = .93 + luck.random() * .14
    this.noise(null, .5, .028, 3000 * pitch, 2.2, 'bandpass', .35, .001)
    this.noise(null, .3, .05, 1050 * pitch, 3, 'bandpass', .3, .001)
    this.tone(null, .13, .04, 1150 * pitch, 1000 * pitch, 'triangle', .3, .001)
  }

  ping(pos) {
    this.tone(pos, .3, .4, 1900 + luck.random() * 1600, 1300, 'triangle', 1, .001)
    this.noise(pos, .35, .07, 3200, 1)
  }

  thud(pos) {
    this.noise(pos, .6, .13, 320, .8, 'lowpass', .4)
  }

  screech(pos, big, die) {
    const pitch = big ? 210 : 640
    const seconds = die ? 1.1 : .55
    for (const [amount, v] of [[1, .4], [1.52, .25], [2.71, .16]]) {
      this.tone(pos, v, seconds, pitch * amount * (1 + luck.random() * .1), pitch * amount * (die ? .35 : 1.5),
        'sawtooth', 1.1, .03)
    }
    this.noise(pos, .3, seconds, pitch * 4, 1.4, 'bandpass', 1, .04, pitch * (die ? 1.2 : 6))
  }

  // the walkers: a heavy bare foot, breath, a rattle in the throat, and the sound it makes when it is sure
  tread(pos, kind, way) {
    const v = (.34 + kind * .5) * way
    this.noise(pos, v, .13, 170, .8, 'lowpass', .9, .002)
    this.tone(pos, v * .8, .2, 58, 34, 'sine', .8, .002)
    this.noise(pos, v * .16, .22, 1300 + luck.random() * 500, 1.2, 'bandpass', .6, .05, 700)
  }

  breath(pos, loudness) {
    this.noise(pos, .3 * loudness, 1.1, 380, 1.6, 'bandpass', .5, .45, 640)
    after(() => this.noise(pos, .36 * loudness, 1.4, 560, 1.3, 'bandpass', .5, .3, 240), 1250)
  }

  croak(pos, short) {
    const count = short ? 6 : 13
    for (let i = 0; i < count; i++) {
      this.tone(pos, .34 * (1 - i / count * .6), .06, 88 - i * 2 + luck.random() * 9, 60, 'sawtooth', .8, .002,
        i * (.05 + i * .004))
    }
    this.noise(pos, .16, count * .06, 700, 1.6, 'bandpass', .7, .05, 420)
  }

  roar(pos, hurt) {
    const freq = hurt ? 190 : 118
    const seconds = hurt ? 1 : 1.7
    for (const [amount, v] of [[1, .55], [1.06, .4], [1.98, .25], [3.1, .13]]) {
      this.tone(pos, v, seconds, freq * amount, freq * amount * (hurt ? 1.6 : .52), 'sawtooth', 1.6, .09)
    }
    this.noise(pos, .55, seconds, 900, .7, 'bandpass', 1.5, .1, hurt ? 1700 : 260)
  }

  swipe(pos) {
    this.noise(pos, .5, .2, 700, .7, 'bandpass', .4, .04, 2300)
  }

  fall(pos) {
    this.tone(pos, .5, 2.4, 120, 31, 'sawtooth', 1.6, .05)
    this.noise(pos, .4, 2.2, 620, .8, 'bandpass', 1.4, .1, 160)
  }

  hiss(pos) {
    this.noise(pos, .35, .4, 3600, .9, 'bandpass', .4, .08, 5200)
  }

  bite(pos, big) {
    this.noise(null, .5, .1, big ? 240 : 700, .8, 'lowpass', .4)
    this.tone(null, .4, .2, big ? 85 : 140, 50, 'sawtooth', .5)
  }

  click(pos, big) {
    for (let i = 0; i < 5; i++) {
      after(() => this.noise(pos, .4, .025, big ? 700 : 1900, 5, 'bandpass', 1.4), i * (big ? 130 : 65))
    }
  }

  scratch(pos) {
    for (let i = 0; i < 3; i++) {
      after(() => this.noise(pos, .7, .22, 2600, 2.5, 'bandpass', .8, .03, 1300), i * 210)
    }
  }

  squelch(pos, v = 1) {
    this.noise(pos, .6 * v, .35, 500, 1.2, 'lowpass', .5, .01, 150)
    this.tone(pos, .25 * v, .2, 190, 70, 'sine', .4)
  }

  creak(pos) {
    const freq = 60 + luck.random() * 120
    for (let i = 0; i < 3; i++) {
      this.tone(pos, .22, 1.2 + luck.random() * 2, freq * (1 + i * 1.51), freq * (.8 + i * 1.4),
        i ? 'sine' : 'sawtooth', 1.6, .4, i * .13)
    }
  }

  blast(pos) {
    this.noise(pos, 1.6, .5, 900, .4, 'lowpass', 2.2, .001, 90)
    this.noise(pos, .9, .09, 2600, .4, 'bandpass', 1.4, .001)
    this.tone(pos, 1.3, 1.3, 92, 24, 'sine', 2, .002)
    this.noise(pos, .5, 3.2, 240, .5, 'lowpass', 2, .06, 60)
    for (let i = 0; i < 6; i++) {
      after(() => this.noise(pos, .12, .1, 2400 + luck.random() * 3000, 2, 'bandpass', .8, .001, 900),
        450 + luck.random() * 1300)
    }
  }

  boom(pos) {
    this.tone(pos, 1, 3.5, 48, 26, 'sine', 2, .02)
    this.noise(pos, .4, 1.8, 180, .6, 'lowpass', 2, .01)
  }

  update(dt, scene) { // scene: {pos, yaw, hum, wet, power}
    if (!this.on) return
    this.pos = scene.pos
    this.yaw = scene.yaw
    // Cut off from outside, by a phone call for one: its clock stands still, and all that is asked for meanwhile would
    // go off at once afterwards. So nothing is, and once a second it is asked to go on
    if (this.context.state === 'running') {
      this.lost = 0
    } else {
      const lost = this.lost || 0
      this.lost = lost + dt
      if (Math.floor(this.lost) > Math.floor(lost)) this.context.resume().catch(() => {})
      if (this.lost > .5) return
    }
    const currentTime = this.context.currentTime
    const glide = (gain, v) => gain.setTargetAtTime(v, currentTime, .4)
    const on = scene.hush ? 0 : 1
    glide(this.air.gain.gain, .09 * on)
    glide(this.hum.gain, scene.hum * on)
    glide(this.engine.gain, (.02 + .05 * scene.power) * (.6 + 1.5 * (scene.aft || 0)) * on)
    if (scene.hush) return
    this.wetf = scene.wet > .5 ? .9 : 0
    const near =
      radius => [scene.pos[0] + (luck.random() - .5) * radius, scene.pos[1] + (luck.random() - .3) * 5,
        scene.pos[2] + (luck.random() - .5) * radius]
    if ((this.dripT -= dt) < 0) {
      this.dripT = .4 + luck.random() * (scene.wet > .4 ? 1.6 : 26)
      const pitch = 900 + luck.random() * 900
      this.tone(near(12), .09, .09, pitch, pitch * 1.9, 'sine', 1.3, .002)
    }
    if ((this.next -= dt) < 0) {
      this.next = 9 + luck.random() * 26
      const pick = luck.random()
      pick < .55
        ? this.creak(near(40))
        : pick < .8
        ? this.boom(near(80))
        : this.noise(near(20), .2, 2.6, 900, .8, 'bandpass', 1.4, .5, 500)
    }
  }
}
