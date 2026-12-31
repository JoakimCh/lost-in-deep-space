// What he carries. Everything weighs something: over EASY kilos he walks slower, over MAX nothing more goes in. One
// crowbar, one pistol and one bigger gun. What he puts down stays
// where it is: save.lay = [{ number, kind, many, worldPos, y: which way it lies, room, hour,
// and for a gun: rounds, finish, cocked, drum }]
import { ITEMS } from './ui.js'
import { GUNS } from '../ship/guns.js'
import { MATERIAL } from '../ship/geo.js'
import { deadRat } from '../ship/lair.js'
import { luckOf } from '../lib/chance.js'
import { stop, after } from '../lib/clock.js'

const luck = luckOf('bag')
export const EASY = 14
export const MAX = 22

const WEIGHT = {
  fuse: .3,
  filter: 1.2,
  gasket: .4,
  coil: 1.1,
  crisp: .25,
  choc: .1,
  seds: .05,
  vits: .1,
  pills: .1,
  clothes: .8,
  booze: .9,
  can: .4,
  bottle: .8,
  meds: .9,
  battery: .3,
  drum: 1.1,
  r_colt: .021,
  r_beretta: .012,
  r_mac: .012,
  r_mp7: .007,
  fish: .9,
  grilled: .8,
  rat: .3,
  cooked: .25,
  algae: .3,
  tomato: .12,
  strawberry: .05,
  bean: .1,
  radish: .08,
  soup: .5
}

const GUN = { colt: 1.1, beretta: .95, mac: 2.8, mp7: 2, crowbar: 1.8 }
const CLEAN = { rust: 0, grow: 0 }
const STATE = { ...CLEAN, variant: 2 }
export const kilos = v => v < 1 ? `${Math.max(10, Math.round(v * 100) * 10)} g` : `${v.toFixed(1)} kg`

export class Pack {
  constructor(game) {
    this.game = game
    game.world.listeners.push((event, loaded) => {
      if (event === 'load') this.load(loaded)
    })
  }

  get lying() {
    return this.game.save.lay ||= []
  }
  // ---- how heavy
  one(kind) {
    return WEIGHT[kind] ?? .3
  }

  get kg() {
    const save = this.game.save
    let v = (save.tracker ? .5 : 0) + (save.rod ? .4 : 0) + (save.tapes?.length || 0) * .05
    for (const key in save.inventory) {
      if (save.inventory[key] > 0) v += this.one(key) * save.inventory[key]
    }
    for (const key in save.rounds) {
      if (GUN[key]) v += GUN[key] + (GUNS[key].melee ? 0 : save.rounds[key] * this.one('r_' + key))
    }
    return v
  }

  fits(v) {
    return this.kg + v <= MAX
  }
  // how fast he still walks
  get slow() {
    return 1 - .24 * Math.min(1, Math.max(0, (this.kg - EASY) / (MAX - EASY)))
  }

  // ---- guns: one of each size
  rival(wanted) {
    if (GUNS[wanted].melee) return null
    const rounds = this.game.save.rounds
    return Object.keys(GUNS).find(kind =>
      kind !== wanted && !GUNS[kind].melee && !!GUNS[kind].big === !!GUNS[wanted].big && rounds[kind] !== undefined
    ) || null
  }

  // What the button says about something lying there
  offer(it) {
    const save = this.game.save
    const gun = it.kind === 'rounds' ? 'r_' + this.game.arms.kind(it.seed) : it.kind
    const act = () => this.game.take(it)
    const lay = it.lay
    if (GUNS[gun]) {
      const own = save.rounds[gun] !== undefined
      const room = this.rival(gun)
      const name = GUNS[gun].name.toLowerCase()
      if (own && !GUNS[gun].melee) {
        return lay && !lay.rounds
          ? { label: GUNS[gun].name, sub: 'Empty, and you have one', act: () => {} }
          : { label: 'Take the magazine', sub: 'You already carry one of these', act }
      }
      return { label: 'Take the ' + name, sub: room
        ? `You leave the ${GUNS[room].name.toLowerCase()} here`
        : lay && !GUNS[gun].melee
        ? lay.rounds ? `${lay.rounds} rounds in it` : 'Empty'
        : '', act }
    }
    const many = lay?.many || 1
    const name = (ITEMS[gun]?.[0] ||
      (gun === 'tracker' ? 'motion tracker' : gun === 'tape' ? 'tape' : gun === 'seeds' ? 'paper packet' : 'it'))
      .toLowerCase()
    return { label: 'Take ' + (gun === 'rat' && lay ? 'the dead rat' : name),
      sub: this.heavy(it) ? 'Too heavy to carry as well' : many > 1 ? `${many} of them` : '', act }
  }

  heavy(it) { // would it be too much?
    const save = this.game.save
    if (['note', 'mug', 'bobble', 'tape', 'seeds'].includes(it.kind)) return false
    if (GUNS[it.kind]) {
      const room = this.rival(it.kind)
      return save.rounds[it.kind] === undefined && !this.fits(GUN[it.kind] - (room ? GUN[room] : 0))
    }
    if (it.kind === 'rounds') {
      const kind = this.game.arms.kind(it.seed)
      return !this.fits(this.one('r_' + kind) * this.game.arms.some(kind, it.seed))
    }
    return !this.fits((it.kind === 'tracker' ? .5 : this.one(it.kind)) * (it.lay?.many || 1))
  }

  // ---- putting down
  put(room, rec) {
    room.items.push({ kind: rec.kind, number: 'lay' + rec.number, key: 'lay' + rec.number,
      pos: rec.worldPos.map((v, i) => v - room.origin[i]), worldPos: rec.worldPos, seed: rec.finish || 0, room,
      lay: rec })
  }

  // what was left in this room. A dead rat does not wait for him: somebody has been round with a scoop
  load(room) {
    const save = this.game.save
    if (!save.lay?.length) return
    save.lay = save.lay.filter(thing => thing.room !== room.id || thing.kind !== 'rat' || save.hours - thing.hour < 3)
    for (const lying of save.lay) {
      if (lying.room === room.id && !room.items.some(item => item.lay === lying)) this.put(room, lying)
    }
    this.game.placeItems(room)
  }

  lay(kind, many, worldPos, room, more) { // something comes to lie at worldPos
    const save = this.game.save
    const lying = this.lying
    const rec = { number: save.laid = (save.laid || 0) + 1, kind, many, worldPos: worldPos.map(v => +v.toFixed(3)),
      y: luck.random() * 6.28, room: room.id, hour: save.hours, ...more }
    lying.push(rec)
    if (lying.length > 80) {
      const i = lying.findIndex(thing => !GUNS[thing.kind])
      const old = lying.splice(Math.max(0, i), 1)[0]
      for (const item of this.game.items.keys()) {
        if (item.lay === old) this.game.dropMesh(item)
      }
    }
    this.put(room, rec)
    this.game.placeItems(room, [room.items.at(-1)])
    return rec
  }

  gone(it) {
    const save = this.game.save
    if (it.lay) {
      save.lay = this.lying.filter(thing => thing !== it.lay)
      const items = it.room.items
      const i = items.indexOf(it)
      if (i >= 0) items.splice(i, 1)
    } else {
      save.taken[it.key] = 1
    }
    this.game.dropMesh(it)
  }

  spot() { // a free bit of floor, or table, in front of him. null: there is only water
    const game = this.game
    const pos = game.player.pos
    const world = game.world
    const room = world.rooms.get(world.current?.id)
    if (!room || game.player.onLadder || game.player.swim) return null
    let best = null
    for (let i = 0; i < 9 && !best; i++) {
      const a = game.player.yaw + (luck.random() - .5) * (.5 + i * .5)
      const v = [-Math.sin(a), 0, -Math.cos(a)]
      const [far] = world.ray([pos[0], pos[1] + .5, pos[2]], v, 1.1)
      const length = Math.min(.45 + luck.random() * .4, far - .2)
      if (length < .15) continue
      const from = [pos[0] + v[0] * length, pos[1] + 1.15, pos[2] + v[2] * length]
      const [distance] = world.ray(from, [0, -1, 0], 2)
      if (distance < 1.9 && distance > .1) best = [from[0], from[1] - distance + .004, from[2]]
    }
    best ||= [pos[0], pos[1] + .004, pos[2]]
    const y = world.surfAt(best)
    return y !== undefined && y > best[1] + .02 ? null : [best, room]
  }

  drop(key) { // from the bag. false: not here
    const game = this.game
    const save = game.save
    const at = this.spot()
    if (!at) {
      game.ui.say('Not here. The water would keep it.', 4)
      return false
    }
    const [pos, loaded] = at
    game.audio.noise(pos, .2, .08, 500, .8, 'bandpass', .4, .002)
    if (GUNS[key]) {
      this.leave(key, pos, loaded)
    } else if (key === 'tracker') {
      this.lay(key, 1, pos, loaded, { rounds: save.tracker.charge })
      save.tracker = null
    } else {
      const magSize = Math.min(save.inventory[key], key.startsWith('r_') ? GUNS[key.slice(2)].magSize : 1)
      save.inventory[key] -= magSize
      this.lay(key, magSize, pos, loaded)
    }
    game.arms.hud()
    return true
  }

  leave(kind, worldPos, loaded) {
    const save = this.game.save
    if (GUNS[kind].melee) {
      this.lay(kind, 1, worldPos, loaded)
    } else {
      this.lay(kind, 1, worldPos, loaded, { rounds: save.rounds[kind], finish: save.finish?.[kind] || 0,
        cocked: save.cocked?.[kind] ? 1 : 0, drum: kind === 'mp7' && save.drumin ? 1 : 0 })
    }
    this.game.arms.lose(kind)
  }

  // ---- picking up. true: it has been dealt with here
  take(it) {
    const game = this.game
    const save = game.save
    const lay = it.lay
    const say = (type, seconds = 5) => {
      game.ui.say(type, seconds)
      return true
    }
    if (this.heavy(it)) {
      game.audio.clunk(game.player.pos)
      return say(
        'It will not go in as well. Something would have to stay here.\nYou can put things down from your bag.',
        7
      )
    }
    if (GUNS[it.kind] && !GUNS[it.kind].melee) {
      const swapped = save.rounds[it.kind] === undefined && this.rival(it.kind)
      if (swapped) {
        this.leave(swapped, [...it.worldPos], it.room)
        this.swapped = swapped
      } else {
        this.swapped = null
      }
    }
    if (!lay) return false
    this.gone(it)
    game.audio.pick()
    if (GUNS[it.kind]) {
      if (GUNS[it.kind].melee) {
        game.arms.gain(it.kind)
        return say('The crowbar. Your hand knows it already.', 4)
      }
      if (save.rounds[it.kind] !== undefined) {
        game.give('r_' + it.kind, lay.rounds)
        return say(`You take the ${lay.rounds} rounds, and leave the rest of it.`)
      }
      game.arms.gain(it.kind, lay.finish)
      save.rounds[it.kind] = lay.rounds
      if (lay.cocked) save.cocked[it.kind] = 1
      if (lay.drum) save.drumin = 1
      game.arms.hud()
      return say(
        `${GUNS[it.kind].name}. ${lay.rounds ? lay.rounds + ' rounds in it.' : 'Empty.'}${
          this.swapped ? ` The ${GUNS[this.swapped].name.toLowerCase()} stays.` : ''
        }`
      )
    }
    if (it.kind === 'tracker') {
      if (save.tracker) {
        game.give('battery')
        return say('You already have one. You keep the cell.')
      }
      save.tracker = { charge: lay.rounds, on: 1 }
      return say('The motion tracker.', 3)
    }
    save.inventory[it.kind] = (save.inventory[it.kind] || 0) + lay.many
    this.told()
    game.arms.hud()
    return say(
      it.kind === 'rat'
        ? 'Still warm. It weighs next to nothing.'
        : `${ITEMS[it.kind]?.[0] || 'It'}${lay.many > 1 ? `, ${lay.many}` : ''}.`,
      3
    )
  }

  // it was handed to him, and there is no room for it: it goes on the floor. false: nowhere to put it
  spill(kind, count) {
    const at = this.spot()
    if (!at) return false
    this.lay(kind, count, at[0], at[1])
    stop(this.state)
    this.state = after(() => this.game.ui.say('Your bag is full. You put it down at your feet.', 5), 2600)
    return true
  }

  told() {
    stop(this.hintTimer)
    this.hintTimer = after(() => this.strap(), 3200)
  }

  strap() {
    const save = this.game.save
    const v = this.kg
    if (v > EASY && !save.felt.heavy) {
      save.felt.heavy = 1
      this.game.ui.say(
        `The strap cuts into your shoulder. ${
          Math.round(v)
        } kilos, and you walk slower for it.\nYou can put things down from your bag.`,
        8
      )
    }
  }

  // ---- what it looks like on the floor, for things nothing else had a shape for. true: drawn
  shape(type, geo) {
    if (type === 'rat') {
      deadRat(geo, geo.dice, 0)
    } else if (type === 'cooked') {
      geo.set(MATERIAL.FLESH, [.75, .42, .22], CLEAN).blob(0, .03, 0, .04, .028, .065, 14, .03).cyl([0, .03, .05], [0,
        .022, .11], .022, .006, 10)
      for (const [x, z] of [[-1, .03], [1, .03], [-1, -.04], [1, -.04]]) {
        geo.cyl([x * .03, .03, z], [x * .055, .008, z + .012], .01, .005, 7)
      }
    } else if (type === 'fish' || type === 'grilled') {
      const center = type === 'fish' ? [.72, .7, .66] : [.62, .38, .18]
      geo.set(MATERIAL.CERAMIC, center, STATE).sheet(18, 14, (u, v) => {
        const a = u * 6.2832
        const z = v
        const radius = Math.sin(Math.PI * Math.min(1, .04 + z * .9)) ** .7
        return [Math.cos(a) * .05 * radius, .024 + Math.sin(a) * .021 * radius, .15 - z * .3]
      }).blob(.012, .043, .118, .006, .004, .006, 8, 0)
      geo.slab(-.045, .018, -.2, .045, .024, -.145, .002).slab(.035, .02, -.02, .07, .025, .03, .002)
    } else if (type === 'algae') {
      geo.set(MATERIAL.CERAMIC, [.7, .72, .7], STATE).lathe(0, 0, 0, [[0, 0], [.05, 0], [.058, .05], [.055, .05], [.05,
        .012], [0, .012]], 20).set(MATERIAL.CERAMIC, [.12, .32, .1], STATE).lathe(0, .03, 0, [[0, .008], [.03, .006], [
          .053,
          0
        ]], 18)
    } else if (type === 'soup') {
      geo.set(MATERIAL.CERAMIC, [.8, .78, .7], STATE).lathe(0, 0, 0, [[0, 0], [.035, 0], [.07, .05], [.067, .05], [.034,
        .008], [0, .008]], 24).set(MATERIAL.CERAMIC, [.5, .22, .08], STATE).lathe(0, .036, 0, [[0, .001], [.056, 0]],
          24)
    } else if (type === 'tomato') {
      geo.set(MATERIAL.CERAMIC, [.7, .08, .04], STATE).blob(0, .03, 0, .034, .029, .034, 16, .01).set(MATERIAL.LEAF, [
        .4,
        .7,
        .25
      ], CLEAN)
        .cyl([0, .057, 0], [.004, .068, 0], .003, .002, 6)
    } else if (type === 'strawberry') {
      geo.set(MATERIAL.CERAMIC, [.72, .06, .05], STATE)
      for (const [x, z] of [[-.016, 0], [.015, .01], [.002, -.02]]) {
        geo.blob(x, .013, z, .012, .012, .015, 12, .01)
      }
    } else if (type === 'bean') {
      geo.set(MATERIAL.CERAMIC, [.2, .42, .12], STATE)
      for (let i = 0; i < 6; i++) {
        geo.push().move((i - 2.5) * .011, .006 + (i % 2) * .005, 0).rotY((i * 37 % 7 - 3) * .1).tube([[0, 0, -.06], [
          .004,
          .002,
          -.02
        ], [.004, .002, .02], [0, 0, .06]], .005, 6).pop()
      }
    } else if (type === 'radish') {
      for (const x of [-.02, .02]) {
        geo.set(MATERIAL.CERAMIC, [.68, .08, .2], STATE).blob(x, .018, 0, .018, .018, .021, 14, .01).cyl([x, .016,
          .018], [x * 1.2, .006, .05], .004, .001, 6)
        geo.set(MATERIAL.LEAF, [.45, .8, .3], CLEAN)
        for (const index of [-.3, .3]) geo.leaf([x, .02, -.018], [index, .15, -1], .06, .02, .05, 2, 0)
      }
    } else {
      return false
    }
    return true
  }
}
