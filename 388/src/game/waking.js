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
import { PLAN } from '../ship/sections.js'

const STEPS = { surfaces: 'Growing surfaces', plan: 'Drawing up the ship', ship: 'Going through the systems',
  rooms: 'Opening the first rooms', shaders: 'Letting the light in', picture: 'Waking the ship' }
// ms
const FIRST = { surfaces: 600, plan: 800, ship: 180, rooms: 550, shaders: 700, picture: 100 }
const PHONE = { surfaces: 3000, plan: 1500, ship: 900, rooms: 2500, shaders: 7000, picture: 800 }
const KEY = 'erebos.waking'
const SHIP = 'erebos.outline'
const WIDE = 340
const HIGH = 42

export class Waking {
  constructor(screen, store, phone) {
    const first = phone ? PHONE : FIRST
    this.ui = screen
    this.store = store
    this.took = {}
    this.at = 0
    let old = null
    try {
      old = JSON.parse(store.get(KEY))
    } catch {}
    this.guess = Object.fromEntries(
      Object.keys(FIRST).map(step => [step, old?.[step] > 0 ? old[step] : first[step]])
    )
    this.all = Object.values(this.guess).reduce((sum, b) => sum + b, 0)
  }

  // The next step begins, and the one before it is over
  step(name) {
    this.end()
    this.now = name
    this.from = performance.now()
    this.base = 0
    for (const key in STEPS) {
      if (key === name) break
      this.base += this.guess[key]
    }
    this.ui.say1(
      STEPS[name] +
        (name === 'ship' && PLAN
          ? `: ${PLAN.rooms.length.toLocaleString('en').replace(',', ' ')} rooms on ${PLAN.deckCount} decks`
          : '')
    )
    // on its way by itself at the pace of last time, and slowly on if it takes longer
    const guessed = this.guess[name]
    this.move((this.base + guessed * .9) / this.all, guessed)
    clearTimeout(this.late)
    this.late = setTimeout(() => this.move((this.base + guessed * .99) / this.all, guessed * 4), guessed)
  }

  // How much of this step is done, 0 to 1
  part(share) {
    clearTimeout(this.late)
    const time = performance.now() - this.from
    const left = share > .05 ? Math.min(time / share - time, this.guess[this.now] * 4) : this.guess[this.now]
    this.move((this.base + this.guess[this.now] * Math.max(share, .9)) / this.all, Math.max(120, left))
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
    if (Object.keys(FIRST).every(step => this.took[step] >= 0)) {
      this.store.set(KEY, JSON.stringify(this.took))
    }
  }

  // The ship from the side as one would see it from outside, a letter for every cell: 0 nothing, 1 hull, 2 a window
  // with light behind it, 3 a dark one, 4 emergency light. They are the ship's own windows.
  // Kept for the next time, or it could only be shown once the ship is planned, and that is halfway
  outline() {
    const { cellsLong, deckCount } = PLAN
    const rows = Array.from({ length: deckCount }, () => new Uint8Array(cellsLong))
    for (const room of PLAN.rooms) {
      for (let deck = room.deck; deck < Math.min(deckCount, room.deck + (room.tall || 1)); deck++) {
        for (let x = Math.max(0, room.x); x < Math.min(cellsLong, room.x + room.width); x++) rows[deck][x] = 1
      }
    }
    for (const window of PLAN.windows) {
      if (window.side === 3) {
        const room = PLAN.rooms[PLAN.own(window.x, window.z, window.deck)]
        const v = room?.lamps === 'on' ? 2 : room?.lamps === 'emergency' ? 4 : 3
        for (let index = 0; index < (window.cells || 1); index++) {
          if (rows[window.deck]?.[window.x + index]) rows[window.deck][window.x + index] = v
        }
      }
    }
    return rows.map(row => row.join('')).join()
  }

  // which: what tells one ship from another (its seed and size, and the build that planned it)
  async draw(which, planned) {
    let old = null
    try {
      old = JSON.parse(this.store.get(SHIP))
    } catch {}
    if (old?.which === which) return this.show(old.cells)
    await planned
    if (!PLAN || !this.ui.bar.isConnected) return
    const cells = this.outline()
    this.store.set(SHIP, JSON.stringify({ which, cells }))
    this.show(cells)
  }

  // Two pictures of it: asleep, and with its lamps on
  show(cells) {
    const rows = cells.split(',')
    const fullCount = rows.length
    const count = rows[0].length
    const perPoint = Math.min(2, devicePixelRatio || 1) * 2
    const cellWide = WIDE / count
    const deckHigh = HIGH / (fullCount + 1)
    const paint = on => {
      const canvas = document.createElement('canvas')
      canvas.width = WIDE * perPoint
      canvas.height = HIGH * perPoint
      const pen = canvas.getContext('2d')
      pen.scale(perPoint, perPoint)
      for (let y = 0; y < fullCount; y++) {
        for (let x = 0; x < count; x++) {
          if (rows[y][x] !== '0') {
            const farX = x * cellWide
            const farY = HIGH - (y + 1.5) * deckHigh
            const v = rows[y][x]
            const height = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1
            pen.fillStyle = on ? '#2b2c26' : '#20221e'
            pen.fillRect(farX, farY, cellWide + .3, deckHigh + .3)
            if (v < '2') continue
            pen.fillStyle = !on || v === '3'
              ? '#121311'
              : v === '4'
              ? '#7a2f22'
              : height < .15
              ? '#a9c0b4'
              : `rgba(236,208,150,${(.5 + height * .5).toFixed(2)})`
            pen.fillRect(farX + cellWide * .12, farY + deckHigh * .28, cellWide * .76, deckHigh * .4)
          }
        }
      }
      return canvas
    }
    this.ui.vessel(paint(false), paint(true))
  }
}
