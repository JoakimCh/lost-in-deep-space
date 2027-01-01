// Wet footprints. Now and then somebody has just come through a corridor that the player has not looked into yet. They
// dry while he follows them.
// Laid only where nobody can see it happen; nothing is said until he looks at them.
import { Mesh } from '../lib/things.js'
import { Geo, MATERIAL } from '../ship/geo.js'
import { doorsOf } from '../ship/layout.js'
import { toGeometry } from '../render/shape.js'
import { Dice, luckOf } from '../lib/chance.js'

const luck = luckOf('footprints')
// ship hours between two trails; seconds from the first look until the last one is gone
const EVERY = 5
const DRY = 110

const TEXT = [
  'Bare feet, smaller than yours. The water has not had time to dry.',
  'The same feet. Whoever it is does not run.',
  'You put your own foot beside one. It is still wet at the edges.',
  'They pass every door without slowing down.',
  'One pair of feet. Beside them, a cat’s.'
]

const STOP = 'They come this far, side by side, and stop. There is no door here.'
// the floor, darker
const WET = { [MATERIAL.TILE]: [.3, .32, .32], [MATERIAL.CARPET]: [.06, .045, .032],
  [MATERIAL.TIMBER]: [.13, .085, .06] }

function foot(side, floor) {
  const geo = new Geo(new Dice(4))
  geo.solid = false
  geo.dirt = 0
  geo.set(MATERIAL.CERAMIC, floor, { rust: 0, grow: 0, variant: 2 })
  const hand = side
  const y = .002
  geo.blob(.004 * hand, 0, .062, .03, y, .034, 10, .04).blob(.012 * hand, 0, .005, .016, y, .05, 8, .04).blob(0, 0,
    -.06, .023, y, .029, 10, .04)
  for (let i = 0; i < 5; i++) {
    geo.blob((-.024 + i * .0125) * hand, 0, .112 - i * i * .0018, .0095 - i * .0011, y, .012 - i * .001, 6, 0)
  }
  return toGeometry(geo.finish())
}

function paw(floor) {
  const geo = new Geo(new Dice(4))
  geo.solid = false
  geo.dirt = 0
  geo.set(MATERIAL.CERAMIC, floor, { rust: 0, grow: 0, variant: 2 }).blob(0, 0, 0, .012, .002, .01, 8, .05)
  for (let i = 0; i < 4; i++) {
    geo.blob(-.013 + i * .0087, 0, .014 + (i % 3 ? .004 : 0), .0042, .002, .006, 6, 0)
  }
  return toGeometry(geo.finish())
}

export class Prints {
  constructor(renderer, worldPos, save) {
    Object.assign(this, { renderer, worldPos, save, list: [], id: null, checkWait: 3, seen: 0, age: 0 })
  }

  clear() {
    for (const print of this.list) this.renderer.scene.remove(print.mesh)
    this.list = []
    this.id = null
  }

  path(loaded) { // from one door to another, or to the middle of nowhere
    const room = loaded.room
    const points = doorsOf(room).filter(door => door.kind !== 'vent').map(door => {
      const from = [door.from, door.to].find(here =>
        here[0] >= room.cx && here[0] < room.cx + room.width && here[2] >= room.cz && here[2] < room.cz + room.depth
      )
      const point = from === door.from ? door.to : door.from
      return from &&
        [(from[0] - room.cx + .5) * 4 + (point[0] - from[0]) * 1.15,
          (from[2] - room.cz + .5) * 4 + (point[2] - from[2]) * 1.15]
    }).filter(Boolean)
    let best = null
    for (let index = 0; index < 8; index++) {
      const from = luck.pick(points)
      const to = luck.pick(points)
      if (!from || from === to) continue
      const distance = Math.hypot(from[0] - to[0], from[1] - to[1])
      if (distance > 7 && distance < 26) {
        best = [from, to]
        break
      }
    }
    if (!best) return null
    const [from, to] = best
    const alongX = room.along === 'x'
    const mid = alongX ? room.depth * 2 : room.width * 2
    const offset = (luck.random() - .5) * .7
    const axis = alongX ? 0 : 1
    const side = Math.sign(to[axis] - from[axis]) || 1
    const laneAt = here => alongX ? [here, mid + offset] : [mid + offset, here]
    return [from, laneAt(from[axis] + side * .9), laneAt(to[axis] - side * .9), to]
  }

  lay(loaded) {
    const path = this.path(loaded)
    if (!path) return false
    const stop = luck.chance(.3)
    const cat = luck.chance(.25)
    this.id = loaded.id
    this.stop = stop
    this.cat = cat
    this.age = this.seen = 0
    const floor = loaded.hush === MATERIAL.TIMBER ? MATERIAL.CARPET : loaded.hush
    const shape = (this.geos ||= {})[floor] ||= [foot(1, WET[floor]), foot(-1, WET[floor]), paw(WET[floor])]
    const lengths = path.slice(1).map((here, i) => Math.hypot(here[0] - path[i][0], here[1] - path[i][1]))
    const all = lengths.reduce((sum, to) => sum + to)
    const end = all * (stop ? .6 : 1)
    const wayAt = along => {
      let i = 0
      while (i < lengths.length - 1 && along > lengths[i]) along -= lengths[i++]
      const from = path[i]
      const to = path[i + 1]
      const share = lengths[i] ? along / lengths[i] : 0
      return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]
    }
    const add = (geo, x, z, angle, along) => {
      const mesh = new Mesh(shape[geo], this.renderer.surface)
      mesh.rotation.y = angle
      this.renderer.scene.add(mesh)
      this.list.push({ mesh, object: along,
        worldPos: [loaded.origin[0] + x, loaded.origin[1] + .013, loaded.origin[2] + z] })
    }
    let count = 0
    const put = (along, side, turn = 0) => {
      const points = wayAt(Math.min(along, all))
      const here = wayAt(Math.min(all, along + .25))
      const behind = wayAt(Math.max(0, along - .25))
      const angle = Math.atan2(here[0] - behind[0], here[1] - behind[1])
      const width = .075
      add(side > 0 ? 0 : 1, points[0] - Math.cos(angle) * width * side, points[1] + Math.sin(angle) * width * side,
        angle - side * .1 + turn, along / end)
    }
    for (let along = .1; along < end; along += .56) put(along, count++ % 2 ? 1 : -1)
    if (stop) put(end - .02, count % 2 ? 1 : -1), put(end - .02, count % 2 ? -1 : 1)
    if (cat) {
      for (let walked = .2, i = 0; walked < end - .5; walked += .16, i++) {
        const points = wayAt(walked)
        const here = wayAt(Math.min(all, walked + .25))
        const angle = Math.atan2(here[0] - points[0], here[1] - points[1])
        const width = .34 + (i % 2) * .05
        add(2, points[0] + Math.cos(angle) * width, points[1] - Math.sin(angle) * width, angle, walked / end)
      }
    }
    this.save.wetT = this.save.hours
    return true
  }

  update(dt, cur) {
    const world = this.worldPos
    const save = this.save
    if (this.id && !world.rooms.has(this.id)) this.clear()
    if (this.id) {
      this.age += dt
      const vis = world.visible.has(this.id)
      const here = cur?.id === this.id
      if (here) this.seen += dt
      if (this.seen > DRY || this.age > 900 && !vis) return this.clear()
      const origin = this.renderer.origin
      for (const print of this.list) {
        const left = 1 - Math.max(0, this.seen / DRY * 1.5 - print.object * .5)
        print.mesh.visible = vis && left > .05
        const fade = Math.sqrt(Math.max(.01, Math.min(1, left * 1.6)))
        print.mesh.scale.set(fade, 1, fade)
        print.mesh.position.set(print.worldPos[0] - origin[0], print.worldPos[1], print.worldPos[2] - origin[2])
      }
      return
    }
    if ((this.checkWait -= dt) > 0) return
    this.checkWait = 4
    if (save.asleep || save.seen < 14 || save.hours - (save.wetT ?? 0) < EVERY || luck.random() > .3) return
    const near = [...world.rooms.values()].filter(loaded =>
      loaded.room.type === 'corridor' && loaded.hush && !loaded.wet && loaded.id !== cur?.id &&
      !world.visible.has(loaded.id) &&
      ['kept', 'worn'].includes(loaded.cond) && !loaded.nest
    )
    if (near.length) this.lay(luck.pick(near))
  }

  look() { // what he says when he looks closely
    const save = this.save
    const prints = save.felt.prints = (save.felt.prints || 0) + 1
    save.hints++
    return this.cat ? TEXT[4] : this.stop && prints > 1 ? STOP : TEXT[(prints - 1) % 4]
  }
}
