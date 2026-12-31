// The motion tracker: found, not given. It hears nothing and sees nothing, it only knows that something large is
// moving, how far off and which way, also behind
// walls. What stands still is not on it. It eats the same battery cells as the lamp. Nobody but him can hear it.
const RANGE = 46
const LIFE = 600 // metres, and seconds of a full cell

export class Tracker {
  constructor(game) {
    this.game = game
    this.time = 0
    this.next = 0
    this.ping = -9
    this.dots = []
  }

  get saved() {
    return this.game.save.tracker
  }
  get on() {
    return !!this.saved?.on && this.saved.charge > 0
  }

  found() {
    const game = this.game
    if (this.saved) {
      game.give('battery')
      return game.ui.say('Another tracker. The screen is cracked. You keep the cell.', 5)
    }
    game.save.tracker = { charge: 100, on: 1 }
    game.ui.say(
      `A motion tracker, the size of a torch. It wakes when you lift it, and finds nothing.\nWhat moves nearby shows as a dot on your map. ${
        game.ui.touch ? 'Switch it off in the bag' : 'T switches it off'
      }, it eats battery cells.`,
      11
    )
    game.store()
  }

  toggle() {
    const game = this.game
    const saved = this.saved
    if (game.paused && !game.still) return
    if (!saved) return
    if (!saved.on && saved.charge <= 0 && !this.load()) {
      return game.ui.say('The tracker is dead. It needs a battery cell.', 4)
    }
    saved.on = saved.on ? 0 : 1
    game.audio.noise(null, .06, .03, 2600, 2, 'bandpass', .1, .001)
    game.ui.say(saved.on ? `Tracker on. ${Math.round(saved.charge)}% left.` : 'Tracker off.', 2)
  }

  load() {
    const game = this.game
    const inventory = game.save.inventory
    if (!(inventory.battery > 0)) return false
    inventory.battery--
    this.saved.charge = 100
    game.audio.clunk(game.player.pos)
    return true
  }

  update(dt) {
    const game = this.game
    const saved = this.saved
    const pos = game.player.pos
    this.time += dt
    if (!saved || !this.on) return
    saved.charge = Math.max(0, saved.charge - dt / LIFE * 100)
    if (saved.charge <= 0) {
      saved.on = 0
      game.audio.tone(null, .04, .5, 700, 240, 'sine', .2, .01)
      return game.ui.say(
        game.save.inventory.battery > 0
          ? 'The tracker goes dark. There is a cell in your bag.'
          : 'The tracker goes dark.',
        5
      )
    }
    if (this.time < this.next) return
    const list = game.walkers.list.filter(walker =>
      walker.level && walker.speed > .12 && walker.distance < RANGE && walker.state !== 'dead'
    )
    if (!list.length) {
      this.next = this.time + .25
      return
    }
    const distance = Math.min(...list.map(walker => walker.distance))
    const nearness = 1 - distance / RANGE
    this.dots = list.map(walker => [walker.pos[0], walker.pos[2]])
    this.ping = this.time
    this.next = this.time + .42 + (1 - nearness) * 1.9
    const pitch = 760 + nearness * 520
    game.audio.tone(null, .028 + nearness * .03, .09, pitch, pitch, 'sine', .12, .006)
    if (!game.save.felt.tracked) {
      game.save.felt.tracked = 1
      game.ui.say('Something is moving. Something large.', 5)
    }
  }

  // over the small map: soft red dots that fade until the next beep, at the rim when further off than the map shows
  draw(pen, width, scale, angle, cx, cz) {
    if (!this.on) return
    const age = this.time - this.ping
    const lineWidth = width / 148
    pen.save()
    pen.translate(width / 2, width / 2)
    pen.strokeStyle = 'rgba(141,255,176,.22)'
    pen.lineWidth = lineWidth
    pen.beginPath()
    pen.arc(0, 0, width * .485, 0, 7)
    pen.stroke()
    if (age < 2.4) {
      const fade = Math.max(0, 1 - age / 1.9)
      const cosine = Math.cos(angle)
      const sine = Math.sin(angle)
      for (const [first, amount] of this.dots) {
        let away = (first - cx) * scale
        let screenZ = (amount - cz) * scale
        ;[away, screenZ] = [cosine * away - sine * screenZ, sine * away + cosine * screenZ]
        const distance = Math.hypot(away, screenZ)
        const rim = width * .455
        if (distance > rim) {
          away *= rim / distance
          screenZ *= rim / distance
        }
        const radialGradient = pen.createRadialGradient(away, screenZ, 0, away, screenZ, 13 * lineWidth)
        radialGradient.addColorStop(0, `rgba(255,70,40,${.95 * fade})`)
        radialGradient.addColorStop(.3, `rgba(255,60,30,${.55 * fade})`)
        radialGradient.addColorStop(1, 'rgba(255,50,20,0)')
        pen.fillStyle = radialGradient
        pen.fillRect(away - 14 * lineWidth, screenZ - 14 * lineWidth, 28 * lineWidth, 28 * lineWidth)
        pen.strokeStyle = `rgba(255,90,60,${.5 * fade})`
        pen.beginPath()
        pen.arc(away, screenZ, (4 + Math.min(age, 1) * 20) * lineWidth, 0, 7)
        pen.stroke()
      }
    }
    pen.restore()
  }
}
