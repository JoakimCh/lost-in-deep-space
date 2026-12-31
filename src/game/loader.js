// The loading machine in a workshop (ship/winder.js). Any rounds go in: it presses them over into rounds for a gun he
// carries, or winds them into a drum, a magazine at a time.
// save.loader[room] = how many are in the drum already
import { $ } from './ui.js'
import { GUNS } from '../ship/guns.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('loader')
const NAMES = Object.keys(GUNS).filter(k => !GUNS[k].melee)

export class Loader {
  constructor(game) {
    this.g = game
  }
  get in() {
    return (this.g.save.loader ||= {})[this.room] || 0
  }
  set in(n) {
    ;(this.g.save.loader ||= {})[this.room] = n
  }

  open(u) {
    const g = this.g
    this.u = u
    this.room = u.room.id
    const own = NAMES.filter(k => g.save.mag[k] !== undefined)
    if (this.to !== 'drum' && !own.includes(this.to)) {
      this.to = own.includes('mp7') || !own.length ? 'drum' : own[0]
    }
    this.last = ''
    this.fed = 0
    this.box = $('div', { className: 'loader' })
    g.freeze()
    this.draw()
    g.ui.panel('Loading machine', this.box, () => {
      g.resume()
      if (this.fed) g.parts.nudge(u.w, 1.3, .8, ['spin'])
      g.arms.hud()
      g.store()
    })
  }

  draw() {
    const s = this.g.save
    const own = NAMES.filter(k => s.mag[k] !== undefined)
    const drum = this.to === 'drum'
    const pick = (k, t) =>
      $('button', { className: 'btn', ariaPressed: this.to === k ? 'true' : null, onclick: () => {
        this.to = k
        this.last = ''
        this.draw()
      } }, t)
    const row = (name, small, act, f) =>
      $('div', { className: 'it' }, $('span', {}, name), $('small', {}, small),
        ...(act ? [$('button', { className: 'btn', onclick: f }, act)] : []))
    const have = NAMES.filter(k => (s.inv['r_' + k] || 0) > 0 && (drum || k !== this.to))
    this.box.replaceChildren($('h3', {}, 'What should come out'),
      $('div', { className: 'row' }, pick('drum', 'A drum'),
        ...own.map(k => pick(k, 'Rounds for the ' + GUNS[k].name.toLowerCase()))), ...(drum
        ? [
          $('div', { className: 'sys' }, 'Drum', $('i', {}, $('u', { style: `width:${this.in * 2}%` })),
            `${this.in}/50`),
          $('p', {},
            'For the submachine gun, good for one time. It takes rounds of any kind, and keeps what is in it if you walk away.')
        ]
        : [
          $('p', {},
            `One for one. You have ${s.inv['r_' + this.to] || 0} for the ${GUNS[this.to].name.toLowerCase()}, and ${
              s.mag[this.to]
            } in it.`)
        ]), $('h3', {}, 'Feed it'), ...(have.length
        ? [
          $('div', { className: 'kit' },
            ...have.map(k =>
              row('Rounds, ' + GUNS[k].name.toLowerCase(), `You have ${s.inv['r_' + k]}`, 'Feed ' + this.much(k), () =>
                this.feed(k))
            ))
        ]
        : [$('p', {}, 'You have nothing it could use.')]), $('p', { ariaLive: 'polite' }, this.last))
  }

  much(k) {
    return Math.min(this.g.save.inv['r_' + k] || 0, GUNS[k].mag, this.to === 'drum' ? 50 - this.in : 99)
  }

  feed(k) {
    const g = this.g
    const s = g.save
    const A = g.audio
    const w = this.u.w
    const n = this.much(k)
    if (!n) return
    s.inv['r_' + k] -= n
    this.fed = 1
    for (let i = 0; i < n; i++) {
      after(() => A.noise(w, .08 + .05 * luck.f(), .035, 2300 + i * 30, 2.4, 'bandpass', .3, .001), i * 38)
    }
    if (this.to !== 'drum') {
      s.inv['r_' + this.to] = (s.inv['r_' + this.to] || 0) + n
      this.last = `${n} go in one side and come out the other, a little shorter or a little longer.`
      g.tally('pressed', n)
    } else if ((this.in += n) >= 50) {
      this.in = 0
      g.give('drum')
      g.tally('drums')
      A.gun('in', 'mp7')
      this.last = 'The last one clicks home and the lid turns shut. Fifty rounds, for one time.'
    } else {
      this.last = `${n} more. ${50 - this.in} to go.`
    }
    this.draw()
  }
}
