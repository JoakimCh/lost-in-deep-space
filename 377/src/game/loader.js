// The loading machine in a workshop (ship/winder.js). Any rounds go in: it presses them over into rounds for a gun he
// carries, or winds them into a drum, a magazine at a time.
// save.loader[room] = how many are in the drum already
import { $ } from './ui.js'
import { GUNS } from '../ship/guns.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('loader')
const NAMES = Object.keys(GUNS).filter(value => !GUNS[value].melee)

export class Loader {
  constructor(game) {
    this.game = game
  }
  get in() {
    return (this.game.save.loader ||= {})[this.room] || 0
  }
  set in(count) {
    ;(this.game.save.loader ||= {})[this.room] = count
  }

  open(use) {
    const game = this.game
    this.use = use
    this.room = use.room.id
    const own = NAMES.filter(name => game.save.rounds[name] !== undefined)
    if (this.to !== 'drum' && !own.includes(this.to)) {
      this.to = own.includes('mp7') || !own.length ? 'drum' : own[0]
    }
    this.last = ''
    this.fed = 0
    this.box = $('div', { className: 'loader' })
    game.freeze()
    this.draw()
    game.ui.panel('Loading machine', this.box, () => {
      game.resume()
      if (this.fed) game.parts.nudge(use.worldPos, 1.3, .8, ['spin'])
      game.arms.hud()
      game.store()
    })
  }

  draw() {
    const save = this.game.save
    const own = NAMES.filter(name => save.rounds[name] !== undefined)
    const drum = this.to === 'drum'
    const pick = (key, text) =>
      $('button', { className: 'btn', ariaPressed: this.to === key ? 'true' : null, onclick: () => {
        this.to = key
        this.last = ''
        this.draw()
      } }, text)
    const row = (name, small, act, onclick) =>
      $('div', { className: 'it' }, $('span', {}, name), $('small', {}, small),
        ...(act ? [$('button', { className: 'btn', onclick }, act)] : []))
    const have = NAMES.filter(name => (save.inventory['r_' + name] || 0) > 0 && (drum || name !== this.to))
    this.box.replaceChildren($('h3', {}, 'What should come out'),
      $('div', { className: 'row' }, pick('drum', 'A drum'),
        ...own.map(key => pick(key, 'Rounds for the ' + GUNS[key].name.toLowerCase()))), ...(drum
        ? [
          $('div', { className: 'sys' }, 'Drum', $('i', {}, $('u', { style: `width:${this.in * 2}%` })),
            `${this.in}/50`),
          $('p', {},
            'For the submachine gun, good for one time. It takes rounds of any kind, and keeps what is in it if you walk away.')
        ]
        : [
          $('p', {},
            `One for one. You have ${save.inventory['r_' + this.to] || 0} for the ${
              GUNS[this.to].name.toLowerCase()
            }, and ${save.rounds[this.to]} in it.`)
        ]), $('h3', {}, 'Feed it'), ...(have.length
        ? [
          $('div', { className: 'kit' },
            ...have.map(kind =>
              row('Rounds, ' + GUNS[kind].name.toLowerCase(), `You have ${save.inventory['r_' + kind]}`,
                'Feed ' + this.much(kind), () => this.feed(kind))
            ))
        ]
        : [$('p', {}, 'You have nothing it could use.')]), $('p', { ariaLive: 'polite' }, this.last))
  }

  much(kind) {
    return Math.min(this.game.save.inventory['r_' + kind] || 0, GUNS[kind].magSize,
      this.to === 'drum' ? 50 - this.in : 99)
  }

  feed(kind) {
    const game = this.game
    const save = game.save
    const audio = game.audio
    const worldPos = this.use.worldPos
    const count = this.much(kind)
    if (!count) return
    save.inventory['r_' + kind] -= count
    this.fed = 1
    for (let i = 0; i < count; i++) {
      after(() => audio.noise(worldPos, .08 + .05 * luck.random(), .035, 2300 + i * 30, 2.4, 'bandpass', .3, .001),
        i * 38)
    }
    if (this.to !== 'drum') {
      save.inventory['r_' + this.to] = (save.inventory['r_' + this.to] || 0) + count
      this.last = `${count} go in one side and come out the other, a little shorter or a little longer.`
      game.tally('pressed', count)
    } else if ((this.in += count) >= 50) {
      this.in = 0
      game.give('drum')
      game.tally('drums')
      audio.gun('in', 'mp7')
      this.last = 'The last one clicks home and the lid turns shut. Fifty rounds, for one time.'
    } else {
      this.last = `${count} more. ${50 - this.in} to go.`
    }
    this.draw()
  }
}
