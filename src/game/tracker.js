// The motion tracker: found, not given. It hears nothing and sees nothing, it only knows that something large is
// moving, how far off and which way, also behind
// walls. What stands still is not on it. It eats the same battery cells as the lamp. Nobody but him can hear it.
const RANGE = 46
const LIFE = 600 // metres, and seconds of a full cell

export class Tracker {
  constructor(game) {
    this.g = game
    this.t = 0
    this.next = 0
    this.ping = -9
    this.dots = []
  }

  get s() {
    return this.g.save.tracker
  }
  get on() {
    return !!this.s?.on && this.s.c > 0
  }

  found() {
    const g = this.g
    if (this.s) {
      g.give('battery')
      return g.ui.say('Another tracker. The screen is cracked. You keep the cell.', 5)
    }
    g.save.tracker = { c: 100, on: 1 }
    g.ui.say(
      `A motion tracker, the size of a torch. It wakes when you lift it, and finds nothing.\nWhat moves nearby shows as a dot on your map. ${
        g.ui.touch ? 'Switch it off in the bag' : 'T switches it off'
      }, it eats battery cells.`,
      11
    )
    g.store()
  }

  toggle() {
    const g = this.g
    const s = this.s
    if (g.paused && !g.still) return
    if (!s) return
    if (!s.on && s.c <= 0 && !this.load()) {
      return g.ui.say('The tracker is dead. It needs a battery cell.', 4)
    }
    s.on = s.on ? 0 : 1
    g.audio.noise(null, .06, .03, 2600, 2, 'bandpass', .1, .001)
    g.ui.say(s.on ? `Tracker on. ${Math.round(s.c)}% left.` : 'Tracker off.', 2)
  }

  load() {
    const g = this.g
    const i = g.save.inv
    if (!(i.battery > 0)) return false
    i.battery--
    this.s.c = 100
    g.audio.clunk(g.pl.p)
    return true
  }

  update(dt) {
    const g = this.g
    const s = this.s
    const P = g.pl.p
    this.t += dt
    if (!s || !this.on) return
    s.c = Math.max(0, s.c - dt / LIFE * 100)
    if (s.c <= 0) {
      s.on = 0
      g.audio.tone(null, .04, .5, 700, 240, 'sine', .2, .01)
      return g.ui.say(
        g.save.inv.battery > 0 ? 'The tracker goes dark. There is a cell in your bag.' : 'The tracker goes dark.',
        5
      )
    }
    if (this.t < this.next) return
    const L = g.walkers.list.filter(a => a.level && a.v > .12 && a.d < RANGE && a.st !== 'dead')
    if (!L.length) {
      this.next = this.t + .25
      return
    }
    const d = Math.min(...L.map(a => a.d))
    const k = 1 - d / RANGE
    this.dots = L.map(a => [a.p[0], a.p[2]])
    this.ping = this.t
    this.next = this.t + .42 + (1 - k) * 1.9
    const f = 760 + k * 520
    g.audio.tone(null, .028 + k * .03, .09, f, f, 'sine', .12, .006)
    if (!g.save.felt.tracked) {
      g.save.felt.tracked = 1
      g.ui.say('Something is moving. Something large.', 5)
    }
  }

  // over the small map: soft red dots that fade until the next beep, at the rim when further off than the map shows
  draw(x, W, k, rot, cx, cz) {
    if (!this.on) return
    const age = this.t - this.ping
    const u = W / 148
    x.save()
    x.translate(W / 2, W / 2)
    x.strokeStyle = 'rgba(141,255,176,.22)'
    x.lineWidth = u
    x.beginPath()
    x.arc(0, 0, W * .485, 0, 7)
    x.stroke()
    if (age < 2.4) {
      const a = Math.max(0, 1 - age / 1.9)
      const c = Math.cos(rot)
      const s = Math.sin(rot)
      for (const [wx, wz] of this.dots) {
        let px = (wx - cx) * k
        let pz = (wz - cz) * k
        ;[px, pz] = [c * px - s * pz, s * px + c * pz]
        const l = Math.hypot(px, pz)
        const m = W * .455
        if (l > m) {
          px *= m / l
          pz *= m / l
        }
        const g = x.createRadialGradient(px, pz, 0, px, pz, 13 * u)
        g.addColorStop(0, `rgba(255,70,40,${.95 * a})`)
        g.addColorStop(.3, `rgba(255,60,30,${.55 * a})`)
        g.addColorStop(1, 'rgba(255,50,20,0)')
        x.fillStyle = g
        x.fillRect(px - 14 * u, pz - 14 * u, 28 * u, 28 * u)
        x.strokeStyle = `rgba(255,90,60,${.5 * a})`
        x.beginPath()
        x.arc(px, pz, (4 + Math.min(age, 1) * 20) * u, 0, 7)
        x.stroke()
      }
    }
    x.restore()
  }
}
