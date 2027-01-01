// One computer in use: the window with its case and glass, the keys, and the programs that run on it, one on top of the
// other. A program is a plain object:
//   draw(screen, time, dt)   writes the whole page. time: seconds since it was opened
//   key(name)                'a' to 'z', '0' to '9', 'left', 'right', 'up', 'down', 'enter', 'space', 'delete', and
//     others that were typed ('?', '+'). Gives true if it did something with 'back' itself
//   keys                     what stands on the keys under the screen on a phone: [[words, name], ...]. Or a function
//   types                    he can type words: the phone offers its keyboard
//   release(name)            a key that was held is let go again
//   quiet                    no click for each key
// Whatever stands on the glass as screen.button can be tapped as well.
import { Screen, WIDE, HIGH } from './screen.js'
import { Tube } from './tube.js'
import { decals, LIP } from './cases.js'
import { caseOf } from '../ship/screens.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('computers')
const NAMES = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'enter', ' ': 'space',
  Backspace: 'delete', Escape: 'back' }

const make = (kind, more, ...inside) => {
  const element = Object.assign(document.createElement(kind), more)
  element.append(...inside)
  return element
}

export class Computer {
  // use: what he sits at: { sid, system, hue, ... }. look: how the letters are, for Screen
  constructor(game, use, look, done) {
    Object.assign(this, { game, use, done, sid: use.sid | 0, save: game.save, audio: game.audio, programs: [],
      room: game.world.current, body: caseOf(use.system, use.sid | 0, use.place) })
    this.screen = new Screen({ ...look, colour: use.hue === 'colour' })
    const canvas = this.canvas = make('canvas')
    this.typing = make('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false })
    this.typing.tabIndex = -1
    this.row = make('div', { className: 'keys' })
    this.element = make('div', { id: 'crt', className: 'full' }, canvas, this.typing, this.row)
    document.body.append(this.element)
    this.measure()
    this.tube = new Tube(game.renderer.device, canvas, { hue: use.hue, body: this.body, size: this.size,
      stickers: decals(this.body, use.system, this.sid, this.size.halfWide * 2, this.size.halfHigh * 2,
        this.size.glass) })
    this.layOut()
    this.listen()
    this.last = 0
    this.time = 0
    this.frame = requestAnimationFrame(this.tick)
  }

  // the case against the glass, in halves of the height of the glass
  measure() {
    const [beside, over, below] = this.body.sides
    const glass = this.body.round ? 1.02 : WIDE / HIGH
    const halfWide = glass + LIP + beside
    this.size = { glass, halfWide, halfHigh: 1 + LIP + (over + below) / 2, shift: (below - over) / 2,
      lamp: [glass - .03, 1 + LIP + below * .5] }
  }

  layOut = () => {
    const { innerWidth, innerHeight, devicePixelRatio } = window
    const { size, canvas, game } = this
    const sharp = Math.min(devicePixelRatio || 1, 2)
    const small = Math.min(innerWidth, innerHeight) < 520
    const below = this.row.offsetHeight + (small ? 6 : 16)
    const space = innerHeight - below - 8
    // on a phone the case may leave the window at the sides, so that the letters stay large
    const wide = small ? size.glass + .1 : size.halfWide + .06
    const unit = Math.min(innerWidth / 2 / wide, space / 2 / (size.halfHigh + (small ? -.04 : .03)))
    canvas.width = Math.round(innerWidth * sharp)
    canvas.height = Math.round(innerHeight * sharp)
    const middle = small && innerHeight > innerWidth ? (size.halfHigh - size.shift) * unit + 6 : 4 + space / 2 -
      size.shift * unit
    this.sharp = sharp
    this.tube.place(innerWidth / 2 * sharp, middle * sharp, unit * sharp)
    this.every = game.ui.touch ? 2 : 1 // a phone draws every second picture
  }

  listen() {
    const { canvas, typing } = this
    this.pressed = event => {
      if (event.ctrlKey || event.metaKey || event.altKey || /^F\d+$/.test(event.key)) return
      event.stopPropagation()
      if (event.target === typing && !NAMES[event.key]) return
      const name = NAMES[event.key] || (event.key.length === 1 ? event.key.toLowerCase() : null)
      if (event.key === 'Tab' || name) event.preventDefault()
      if (name) this.press(name)
    }
    this.letGo = event => {
      const name = NAMES[event.key] || event.key.toLowerCase()
      this.program?.release?.(name)
    }
    addEventListener('keydown', this.pressed, true)
    addEventListener('keyup', this.letGo)
    addEventListener('resize', this.layOut)
    typing.oninput = () => {
      for (const letter of typing.value) this.press(letter === ' ' ? 'space' : letter.toLowerCase())
      typing.value = ''
    }
    const at = event => {
      const box = canvas.getBoundingClientRect()
      return this.tube.under((event.clientX - box.x) * this.sharp, (event.clientY - box.y) * this.sharp)
    }
    let start = null
    let slid = null
    const lift = () => {
      if (slid) this.program?.release?.(slid)
      slid = null
    }
    canvas.style.touchAction = 'none'
    canvas.onpointermove = event => {
      if (event.pointerType === 'mouse') {
        this.screen.under = at(event)
        canvas.style.cursor = this.screen.under && this.screen.keyAt(...this.screen.under) ? 'pointer' : 'default'
      }
      if (!start) return
      // a finger that slides is an arrow key
      const dx = event.clientX - start[0]
      const dy = event.clientY - start[1]
      if (Math.hypot(dx, dy) > 26) {
        const name = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up'
        if (name !== slid) lift()
        slid = name
        this.press(name)
        start = [event.clientX, event.clientY, 1]
      }
    }
    canvas.onpointerdown = event => {
      if (event.pointerType !== 'mouse') start = [event.clientX, event.clientY, 0]
      else this.touch(at(event))
    }
    canvas.onpointerup = event => {
      if (start && !start[2]) this.touch(at(event))
      start = null
      lift()
    }
    canvas.onpointercancel = () => {
      start = null
      lift()
    }
  }

  touch(place) {
    const key = place && this.screen.keyAt(...place)
    if (key) this.press(key)
    else if (place && this.program?.tap) this.program.tap(...place)
  }

  press(name) {
    const program = this.program
    if (!program) return
    if (!program.quiet) this.click()
    if (name === 'back') return program.key?.(name) === true || this.back()
    program.key?.(name)
    this.offer()
  }

  click(loud = 1) {
    this.audio.noise(null, .035 * loud, .02, 1500 + luck.random() * 900, 2.4, 'bandpass', .12)
    this.audio.noise(null, .02 * loud, .03, 420 + luck.random() * 90, 1.4, 'lowpass', .1)
  }

  get program() {
    return this.programs.at(-1)
  }

  open(program) {
    program.since = this.time
    this.programs.push(program)
    this.offer()
  }

  swap(program) { // in place of the one that runs now
    this.programs.pop()
    this.open(program)
  }

  back() {
    if (this.programs.length < 2) return this.leave()
    this.programs.pop()
    this.program.since = this.time
    this.offer()
  }

  // the keys under the glass: a phone needs those of the program, everybody needs a way out
  offer() {
    const program = this.program
    if (!program) return
    const list = (typeof program.keys === 'function' ? program.keys() : program.keys) || []
    const sign = JSON.stringify([list, program.types, this.programs.length])
    if (sign === this.sign) return
    this.sign = sign
    const key = (words, act, name = '', release = null) => {
      const button = make('button', { type: 'button', className: name }, words)
      button.onpointerdown = event => {
        if (name !== 'type') event.preventDefault()
        if (name !== 'leave' && name !== 'type') act()
      }
      if (release) button.onpointerup = button.onpointercancel = button.onpointerleave = release
      if (name === 'leave' || name === 'type') button.onclick = act
      return button
    }
    const touch = this.game.ui.touch
    this.row.replaceChildren(
      ...(touch
        ? list.map(([words, name]) => key(words, () => this.press(name), '', () => this.program?.release?.(name)))
        : []),
      ...(touch && program.types ? [key('⌨', () => this.typing.focus(), 'type')] : []),
      ...(this.programs.length > 1 ? [key('BACK', () => this.press('back'))] : []),
      key('LEAVE', () => this.leave(), 'leave')
    )
    this.layOut()
  }

  tick = now => {
    if (this.closed) return
    this.frame = requestAnimationFrame(this.tick)
    this.count = (this.count || 0) + 1
    if (this.count % this.every) return
    const dt = Math.min(.1, this.last ? (now - this.last) / 1000 : .016)
    this.last = now
    this.step(dt)
  }

  step(dt) {
    this.time += dt
    const { screen, program } = this
    if (program) {
      screen.begin()
      screen.flushed = false
      program.draw(screen, this.time - program.since, dt)
      if (this.closed) return
      if (!screen.flushed) screen.flush()
    }
    this.tube.draw(screen, this.time, dt)
  }

  leave() {
    if (this.closed) return
    this.closed = true
    cancelAnimationFrame(this.frame)
    removeEventListener('keydown', this.pressed, true)
    removeEventListener('keyup', this.letGo)
    removeEventListener('resize', this.layOut)
    for (const program of this.programs) program.close?.()
    this.tube.close()
    this.element.remove()
    this.audio.tone(null, .03, .18, 900, 60, 'sine', .2)
    this.done()
  }
}
