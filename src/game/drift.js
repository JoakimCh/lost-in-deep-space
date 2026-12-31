// Things that never came down. A handful of separate meshes, only while he is in or near a flying hall: they turn
// slowly, nudge off the walls, and off him.
import { Mesh } from '../lib/things.js'
import { Geo, MATERIAL } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { Dice, diceFor, luckOf } from '../lib/chance.js'
import { clock } from '../lib/clock.js'

const luck = luckOf('drift')
const CLEAN = { rust: 0, grow: 0 }

const MAKE = {
  ball: geo =>
    geo.set(MATERIAL.FABRIC, [.85, .3, .15], CLEAN).blob(0, 0, 0, .13, .13, .13, 16, 0).set(MATERIAL.FABRIC, [1.1, 1,
      .8], CLEAN).cyl([0, -.012, 0], [0, .012, 0], .132, .132, 20, false),
  shoe: geo =>
    geo.set(MATERIAL.RUBBER, [2.2, 2, 1.8], CLEAN).box(0, .012, 0, .075, .024, .21, .01).set(MATERIAL.FABRIC, [.2, .3,
      .42], CLEAN).blob(0, .045, .045, .036, .034, .06, 10, 0, true).tube([[0, .03, -.06], [0, .07, -.062], [0, .1,
        -.066]], .038, 9),
  plane: geo => {
    for (const side of [-1, 1]) {
      geo.set(MATERIAL.PAPER, [1.15, 1.12, 1.05], { ...CLEAN, variant: 1 })
      geo.quad([0, .015, .16], [side * .09, .022, -.12], [side * .05, .02, -.12], [0, .012, -.12])
      geo.quad([0, .012, -.12], [side * .05, .02, -.12], [side * .09, .022, -.12], [0, .015, .16])
      geo.quad([0, .015, .16], [0, .015, -.12], [side * .006, -.04, -.12], [0, -.02, .1])
      geo.quad([0, -.02, .1], [side * .006, -.04, -.12], [0, .015, -.12], [0, .015, .16])
    }
  },
  book: geo =>
    geo.set(MATERIAL.PAPER, [1, .95, .8], { ...CLEAN, variant: 1 }).box(0, 0, 0, .13, .025, .19, .002).set(
      MATERIAL.FABRIC,
      [.45, .14, .12],
      CLEAN
    )
      .box(0, .015, 0, .14, .005, .2, .002).box(0, -.015, 0, .14, .005, .2, .002).box(-.069, 0, 0, .005, .034, .2,
        .002),
  cup: geo =>
    geo.set(MATERIAL.CERAMIC, [1.3, 1.25, 1.1], CLEAN).lathe(0, -.045, 0, [[0, 0], [.036, 0], [.04, .09], [.036, .09], [
      .032,
      .008
    ], [0, .008]], 14),
  water: geo =>
    geo.set(MATERIAL.GLOW, [.045, .085, .1], CLEAN).blob(0, 0, 0, .075, .075, .075, 14, .05).blob(.03, .035, .04, .012,
      .012, .012, 6, 0),
  star: geo => {
    geo.set(MATERIAL.PANEL, [1.4, 1, .25], CLEAN)
    for (let i = 0; i < 5; i++) {
      geo.push().rotZ(i * 1.2566)
      geo.box(0, .055, 0, .045, .1, .02, .004)
      geo.pop()
    }
  }
}

const KINDS = ['ball', 'shoe', 'plane', 'book', 'cup', 'water', 'water', 'star', 'plane', 'shoe', 'water', 'ball',
  'book', 'star']

export class Drift {
  constructor(renderer, world) {
    Object.assign(this, { renderer, world, id: null, list: [], geos: {} })
  }

  geo(type) {
    if (this.geos[type]) return this.geos[type]
    const geo = new Geo(new Dice(9))
    geo.solid = false
    geo.dirt = 12
    MAKE[type](geo)
    return this.geos[type] = toGeometry(geo.finish())
  }

  update(dt, room, pos, height) {
    const id = room?.type === 'drift' && this.world.rooms.has(room.id) ? room.id : null
    const origin = this.renderer.origin
    if (id !== this.id && (id || !this.world.rooms.has(this.id) || !this.world.visible.has(this.id))) {
      for (const thing of this.list) this.renderer.scene.remove(thing.mesh)
      this.list = []
      this.id = id
      if (id) {
        const nearRoom = this.world.rooms.get(id)
        const dice = diceFor('drifting', room.seed)
        for (const [index, kind] of KINDS.entries()) {
          const mesh = new Mesh(this.geo(kind), this.renderer.surface)
          mesh.rotation.set(dice.between(0, 6), dice.between(0, 6), dice.between(0, 6))
          this.renderer.scene.add(mesh)
          this.list.push({ kind, mesh, radius: kind === 'water' ? .09 : .15,
            pos: [nearRoom.origin[0] + dice.between(1, nearRoom.size[0] - 1),
              nearRoom.origin[1] + dice.between(.6, nearRoom.size[1] - .8),
              nearRoom.origin[2] + dice.between(1, nearRoom.size[2] - 1)],
            velocity: [dice.between(-.09, .09), dice.between(-.05, .05), dice.between(-.09, .09)],
            spin: [dice.between(-.35, .35), dice.between(-.35, .35), dice.between(-.3, .3)],
            seed: kind === 'water' ? dice.between(.45, 1.4) : 1 })
        }
      }
    }
    const nearRoom = this.id && this.world.rooms.get(this.id)
    if (!nearRoom) return
    for (const thing of this.list) {
      const towards = [thing.pos[0] - pos[0], thing.pos[1] - Math.min(pos[1] + height, Math.max(pos[1], thing.pos[1])),
        thing.pos[2] - pos[2]]
      const away = Math.hypot(...towards)
      if (away < .42 && away > .001) {
        for (let i = 0; i < 3; i++) {
          thing.velocity[i] += towards[i] / away * dt * 5
          thing.spin[i] += (luck.random() - .5) * dt * 6
        }
      }
      const distance = Math.hypot(...thing.velocity)
      const drag = Math.exp(-dt * (distance > .14 ? .5 : 0))
      for (let i = 0; i < 3; i++) {
        thing.velocity[i] *= drag
        thing.pos[i] += thing.velocity[i] * dt
        const lower = nearRoom.origin[i] + .28 + thing.radius
        const upper = nearRoom.origin[i] + nearRoom.size[i] - .28 - thing.radius
        if (thing.pos[i] < lower && thing.velocity[i] < 0 || thing.pos[i] > upper && thing.velocity[i] > 0) {
          thing.velocity[i] *= -.8
          thing.pos[i] = Math.min(upper, Math.max(lower, thing.pos[i]))
        }
      }
      thing.mesh.position.set(thing.pos[0] - origin[0], thing.pos[1] - origin[1], thing.pos[2] - origin[2])
      thing.mesh.rotation.x += thing.spin[0] * dt
      thing.mesh.rotation.y += thing.spin[1] * dt
      thing.mesh.rotation.z += thing.spin[2] * dt
      const wob = thing.kind === 'water' ? Math.sin(clock.now * 2 + thing.seed * 9) * .07 : 0
      thing.mesh.scale.set(thing.seed * (1 + wob), thing.seed * (1 - wob), thing.seed * (1 + wob * .5))
    }
  }
}
