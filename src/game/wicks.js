// The stand of candles in a chapel. He lights one at a time, each for somebody; they burn for some hours of ship time.
// save.wicks[room] = [how many, the hour the last one was lit]
import { Mesh } from '../lib/things.js'
import { Geo, MATERIAL } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { Dice, luckOf } from '../lib/chance.js'

const luck = luckOf('wicks')
const LASTS = 9

const FOR = ['For whoever folded the blankets.', 'For the one who painted fish on a wall with no water behind it.',
  'For everybody who wrote “back soon”.', 'For the cat on the poster. And for whoever put the poster up.',
  'For the cook. It smells of onions still.', 'For the ones who were born in here and never minded.',
  'For the hands that mended the screen, the chair, the shoe.',
  'For the one who counted the days on the wall, and stopped.', 'For whoever comes by after you.',
  'For somebody whose name you had a moment ago.', 'For the ship. Nobody ever does.',
  'The last one you light for yourself. It takes three tries.']

export class Wicks {
  constructor(game) {
    this.game = game
    this.on = new Map()
  }

  load(loaded) {
    const luck = luckOf('candles', loaded.room.seed)
    const use = loaded.uses.find(use => use.type === 'wick')
    const save = this.game.save
    if (!use) return
    this.geo ||= (() => {
      const geo = new Geo(new Dice(3))
      geo.solid = false
      geo.dirt = 0
      geo.set(MATERIAL.LAMP, [1, .52, .17], { rust: 0, grow: 0, variant: 1 }).blob(0, .02, 0, .0105, .03, .0105, 7, 0)
      return toGeometry(geo.finish())
    })()
    const wick = save.wicks?.[loaded.id]
    const stand = { loaded, use, burning: 0, other: 0 }
    if (wick) {
      stand.burning = save.hours - wick[1] < LASTS ? wick[0] : 0
      if (!stand.burning && wick[0]) {
        if (!wick[2] && luck.chance(.35)) {
          stand.other = wick[0]
          stand.burning = 1
          wick[2] = 1
        } else { wick[0] = 0 }
      }
    }
    stand.at = use.cups.map(cup => cup.map((v, i) => v + loaded.origin[i]))
    stand.meshes = stand.at.map(() => {
      const mesh = new Mesh(this.geo, this.game.renderer.surface)
      mesh.visible = false
      this.game.renderer.scene.add(mesh)
      return mesh
    })
    const lamp = loaded.lampsW[0]
    stand.lamp = { pos: [use.worldPos[0], use.worldPos[1] + .3, use.worldPos[2]], color: [0, 0, 0], burns: 1, reach: 5,
      min: lamp?.min || loaded.min, max: lamp?.max || loaded.max, brightness: 0 }
    loaded.lampsW.push(stand.lamp)
    this.on.set(loaded.id, stand)
  }

  unload(loaded) {
    const stand = this.on.get(loaded.id)
    if (!stand) return
    for (const mesh of stand.meshes) this.game.renderer.scene.remove(mesh)
    this.on.delete(loaded.id)
  }

  target(u) {
    const stand = this.on.get(u.room.id)
    const game = this.game
    const save = game.save
    if (!stand) return null
    if (stand.other) {
      return { label: 'One is burning', act: () => {
        game.ui.say(
          `You lit ${
            stand.other === 1 ? 'one, and it was on the other side of the stand' : stand.other
          }, long enough ago that they are all burned out. This one is new.`,
          10
        )
        stand.other = 0
        save.hints++
        this.keep(stand)
      } }
    }
    if (stand.burning >= stand.at.length) {
      return { label: 'All of them are lit', act: () =>
        game.ui.say('Twelve small lights. You stay until your feet are cold.', 7) }
    }
    return { label: 'Light a candle', act: () => {
      const lit = save.lit = (save.lit || 0) + 1
      stand.burning++
      this.keep(stand)
      save.rest = Math.min(100, save.rest + 1.5)
      game.audio.noise(u.worldPos, .14, .35, 3400, .8, 'bandpass', .2, .01, 1200)
      game.ui.say(FOR[(lit - 1) % FOR.length], 7)
    } }
  }

  // the wind of a bullet takes one, a blast all of them
  snuff(at, radius, count = 1) {
    for (const stand of this.on.values()) {
      if (stand.burning && stand.at.some(a => Math.hypot(...a.map((v, i) => v - at[i])) < radius)) {
        stand.burning = Math.max(0, stand.burning - count)
        this.keep(stand)
        this.game.audio.noise(stand.at[0], .06, .3, 2600, .8, 'bandpass', .2, .02, 900)
      }
    }
  }

  keep(stand) {
    ;(this.game.save.wicks ||= {})[stand.loaded.id] = [stand.burning, this.game.save.hours]
  }

  update() {
    const origin = this.game.renderer.origin
    const time = this.game.renderer.time
    for (const stand of this.on.values()) {
      const visible = stand.loaded.mesh.visible
      stand.meshes.forEach((mesh, i) => {
        const j = (i * 5 + 2) % 12
        const a = stand.at[j]
        if (!(mesh.visible = visible && i < stand.burning)) return
        const flicker = Math.sin(time * 9 + i * 2.3) * Math.sin(time * 5.3 + i)
        mesh.position.set(a[0] - origin[0], a[1] - origin[1], a[2] - origin[2])
        mesh.scale.set(1, 1 + flicker * .22, 1)
        mesh.rotation.z = flicker * .12
      })
      const glow = Math.sqrt(stand.burning) * .55 * (1 + .07 * Math.sin(time * 7.1) * Math.sin(time * 3.7))
      stand.lamp.color = [glow, glow * .5, glow * .17]
    }
  }
}
