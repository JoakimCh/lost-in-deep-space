// The loading screen's bar: the ship itself from the side, dark, and its windows come on from the stern to the bow as
// the game gets ready. Where the plan has a dead stretch it stays dark.
// It shows no names and no rooms, so it gives nothing away (his map does that).
//
// How far along it is: every step gets the share of the time that it took on this device the last time, and the times
// are kept. The first time FIRST is used, measured on an ordinary computer.
// A step that knows how far it has come says so. One that does not (the graphics chip making shaders) moves on at the
// pace it had last time, and slower and slower if it takes longer than that:
// the bar never stands still, never goes back, and is never full too early.
// The windows are moved by the browser's own animation, which goes on while the game's thread is busy.
import { P } from '../ship/sections.js'

const STEPS = { surfaces: 'Growing surfaces', plan: 'Drawing up the ship', ship: 'Going through the systems',
  rooms: 'Opening the first rooms', shaders: 'Letting the light in', picture: 'Waking the ship' }
// ms
const FIRST = { surfaces: 600, plan: 800, ship: 180, rooms: 550, shaders: 700, picture: 100 }
const PHONE = { surfaces: 3000, plan: 1500, ship: 900, rooms: 2500, shaders: 7000, picture: 800 }
const KEY = 'erebos.waking'
const SHIP = 'erebos.outline'
const W = 340
const H = 42

export class Waking {
  constructor(ui, store, phone) {
    const first = phone ? PHONE : FIRST
    this.ui = ui
    this.store = store
    this.took = {}
    this.at = 0
    let old = null
    try {
      old = JSON.parse(store.get(KEY))
    } catch {}
    this.guess = Object.fromEntries(Object.keys(FIRST).map(k => [k, old?.[k] > 0 ? old[k] : first[k]]))
    this.all = Object.values(this.guess).reduce((a, b) => a + b, 0)
  }

  // The next step begins, and the one before it is over
  step(name) {
    this.end()
    this.now = name
    this.from = performance.now()
    this.base = 0
    for (const k in STEPS) {
      if (k === name) break
      this.base += this.guess[k]
    }
    this.ui.say1(
      STEPS[name] +
        (name === 'ship' && P ? `: ${P.rooms.length.toLocaleString('en').replace(',', ' ')} rooms on ${P.D} decks` : '')
    )
    // on its way by itself at the pace of last time, and slowly on if it takes longer
    const g = this.guess[name]
    this.move((this.base + g * .9) / this.all, g)
    clearTimeout(this.late)
    this.late = setTimeout(() => this.move((this.base + g * .99) / this.all, g * 4), g)
  }

  // How much of this step is done, 0 to 1
  part(p) {
    clearTimeout(this.late)
    const t = performance.now() - this.from
    const left = p > .05 ? Math.min(t / p - t, this.guess[this.now] * 4) : this.guess[this.now]
    this.move((this.base + this.guess[this.now] * Math.max(p, .9)) / this.all, Math.max(120, left))
  }

  move(to, ms) {
    this.at = Math.max(this.at, Math.min(to, .985))
    this.ui.fill(this.at, ms)
  }

  end() {
    clearTimeout(this.late)
    if (this.now) this.took[this.now] = Math.round(performance.now() - this.from)
    this.now = null
  }

  done() {
    this.end()
    this.ui.fill(1, 160)
    if (Object.keys(FIRST).every(k => this.took[k] >= 0)) {
      this.store.set(KEY, JSON.stringify(this.took))
    }
  }

  // The ship from the side as one would see it from outside, a letter for every cell: 0 nothing, 1 hull, 2 a window
  // with light behind it, 3 a dark one, 4 emergency light. They are the ship's own windows.
  // Kept for the next time, or it could only be shown once the ship is planned, and that is halfway
  outline() {
    const { L, D } = P
    const A = Array.from({ length: D }, () => new Uint8Array(L))
    for (const r of P.rooms) {
      for (let y = r.deck; y < Math.min(D, r.deck + (r.tall || 1)); y++) {
        for (let x = Math.max(0, r.x); x < Math.min(L, r.x + r.w); x++) A[y][x] = 1
      }
    }
    for (const w of P.windows) {
      if (w.side === 3) {
        const r = P.rooms[P.own(w.x, w.z, w.deck)]
        const v = r?.lamps === 'on' ? 2 : r?.lamps === 'emergency' ? 4 : 3
        for (let k = 0; k < (w.cells || 1); k++) {
          if (A[w.deck]?.[w.x + k]) A[w.deck][w.x + k] = v
        }
      }
    }
    return A.map(a => a.join('')).join()
  }

  // which: what tells one ship from another (its seed and size, and the build that planned it)
  async draw(which, planned) {
    let old = null
    try {
      old = JSON.parse(this.store.get(SHIP))
    } catch {}
    if (old?.which === which) return this.show(old.cells)
    await planned
    if (!P || !this.ui.bar.isConnected) return
    const cells = this.outline()
    this.store.set(SHIP, JSON.stringify({ which, cells }))
    this.show(cells)
  }

  // Two pictures of it: asleep, and with its lamps on
  show(cells) {
    const A = cells.split(',')
    const D = A.length
    const L = A[0].length
    const k = Math.min(2, devicePixelRatio || 1) * 2
    const cw = W / L
    const ch = H / (D + 1)
    const paint = on => {
      const c = document.createElement('canvas')
      c.width = W * k
      c.height = H * k
      const g = c.getContext('2d')
      g.scale(k, k)
      for (let y = 0; y < D; y++) {
        for (let x = 0; x < L; x++) {
          if (A[y][x] !== '0') {
            const X = x * cw
            const Y = H - (y + 1.5) * ch
            const v = A[y][x]
            const h = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1
            g.fillStyle = on ? '#2b2c26' : '#20221e'
            g.fillRect(X, Y, cw + .3, ch + .3)
            if (v < '2') continue
            g.fillStyle = !on || v === '3'
              ? '#121311'
              : v === '4'
              ? '#7a2f22'
              : h < .15
              ? '#a9c0b4'
              : `rgba(236,208,150,${(.5 + h * .5).toFixed(2)})`
            g.fillRect(X + cw * .12, Y + ch * .28, cw * .76, ch * .4)
          }
        }
      }
      return c
    }
    this.ui.vessel(paint(false), paint(true))
  }
}
