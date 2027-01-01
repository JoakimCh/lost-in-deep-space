// The gratings in the corridor ceilings that lead up into the small air ducts, and the ladder folded up under each. It
// comes down when he takes hold,
// the grating swings up, and both close again behind him. The ducts themselves are built in src/ship/loft.js.
import { Mesh, Group } from '../lib/things.js'
import { Geo, MATERIAL } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { LOFT } from '../ship/core.js'
import { grab } from './climb.js'
import { Dice } from '../lib/chance.js'

const TILES = 5
const PART = .66
const TOP = LOFT.floor - .1
const SMOOTH = { rust: .06, grow: 0, variant: 2 }
const SHELL = [.9, .9, .87]

const mesh = draw => {
  const geo = new Geo(new Dice(77))
  geo.solid = false
  geo.dirt = 20
  draw(geo)
  return toGeometry(geo.finish())
}

// hinged at x = 0
const leaf = geo => {
  const depth = LOFT.hole - .008
  geo.set(MATERIAL.STEEL, [.9, .92, .94], { rust: .25, grow: 0 })
  for (const side of [-1, 1]) {
    geo.slab(side > 0 ? 2 * depth - .03 : 0, -.02, -depth, side > 0 ? 2 * depth : .03, 0, depth, .003).slab(0, -.02,
      side > 0 ? depth - .03 : -depth, 2 * depth, 0, side > 0 ? depth : -depth + .03, .003)
  }
  for (let i = 1; i < 14; i++) {
    geo.slab(i * 2 * depth / 14 - .004, -.018, -depth, i * 2 * depth / 14 + .004, -.002, depth, 0)
  }
  for (const z of [-.12, .12]) geo.slab(0, -.02, z - .004, 2 * depth, -.012, z + .004, 0)
}

const rung = i => geo => {
  const width = .15 + i * .014
  geo.set(MATERIAL.CERAMIC, SHELL, SMOOTH)
  for (const side of [-1, 1]) geo.slab(side * width - .009, -PART, -.012, side * width + .009, 0, .012, .004)
  geo.set(MATERIAL.STEEL, [1.2, 1.2, 1.2], SMOOTH)
  for (const y of [-.2, -.5]) geo.cyl([-width, y, 0], [width, y, 0], .011, .011, 10)
  geo.set(MATERIAL.CERAMIC, [.9, .5, .08], SMOOTH)
  if (i === TILES - 1) {
    for (const side of [-1, 1]) {
      geo.slab(side * width - .012, -PART, -.016, side * width + .012, -PART + .07, .016, .004)
    }
  }
}

export class Lofts {
  constructor(game) {
    this.game = game
    this.list = []
    const world = game.world
    world.listeners.push((event, loaded) => {
      if (event === 'load') {
        this.add(loaded)
      } else if (event === 'unload') {
        this.list = this.list.filter(lift =>
          lift.loaded !== loaded || (lift.mesh.removeFromParent(), lift === this.at && this.stow(), false)
        )
      }
    })
  }

  add(loaded) {
    if (loaded.room.type !== 'corridor') return
    const y = loaded.origin[1] + LOFT.floor - .05
    for (const lamp of loaded.lampsW) { lamp.max = [lamp.max[0], Math.min(lamp.max[1], y), lamp.max[2]] }
    if (!loaded.gratings?.length || this.list.some(lift => lift.loaded === loaded)) return
    this.shut ||= mesh(geo => {
      geo.push().move(-LOFT.hole + .008, LOFT.floor, 0)
      leaf(geo)
      geo.pop()
      for (let width = 0; width < TILES; width++) {
        geo.push().move(.12 - width * .001, TOP, 0).rotY(Math.PI / 2)
        rung(width)(geo)
        geo.pop()
      }
    })
    // No lamp of the corridor shines through the floor of the duct. What comes up through a grating is a small lamp of
    // its own there, in the colour of the nearest one
    const real = [...loaded.lampsW]
    for (const grating of loaded.gratings) {
      const pos = [grating.x + loaded.origin[0], y + .12, grating.z + loaded.origin[2]]
      const lamp = real.filter(lamp =>
        lamp.burns && lamp.color[0] + lamp.color[1] + lamp.color[2] > .1
      ).map(lamp => [Math.hypot(lamp.pos[0] - pos[0], lamp.pos[2] - pos[2]), lamp]).sort((one, other) =>
        one[0] - other[0]
      )[0]
      if (!lamp || lamp[0] > 6) continue
      const light = .2 / (1 + lamp[0] * lamp[0] * .12)
      const [u, v] = grating.dir.map(Math.abs)
      loaded.lampsW.push({ pos, color: lamp[1].color.map(value => value * light), burns: lamp[1].burns, reach: 3,
        min: [pos[0] - .42 - u * 3, y, pos[2] - .42 - v * 3],
        max: [pos[0] + .42 + u * 3, y + 1.2, pos[2] + .42 + v * 3], brightness: 0 })
    }
    for (const grating of loaded.gratings) {
      const mesh = new Mesh(this.shut, this.game.renderer.surface)
      mesh.rotation.y = Math.atan2(-grating.dir[1], grating.dir[0])
      mesh.visible = false
      this.game.renderer.scene.add(mesh)
      this.list.push({ loaded, part: grating, mesh,
        pos: [grating.x + loaded.origin[0], loaded.origin[1], grating.z + loaded.origin[2]] })
    }
  }

  // it hangs nearer the middle of the cell, he climbs on the other side
  line(lift) {
    const [x, y, z] = lift.pos
    const [u, v] = lift.part.dir
    const at = (out, height) => [x + u * out, y + height, z + v * out]
    return [at(.62, 0), at(.3, .3), at(.24, LOFT.floor - .3), at(.62, LOFT.floor)]
  }

  see(see) {
    const player = this.game.player
    const pos = player.pos
    if (player.rung) return
    for (const lift of this.list) {
      if (Math.abs(pos[0] - lift.pos[0]) > 3 || Math.abs(pos[2] - lift.pos[2]) > 3) continue
      const up = pos[1] - lift.pos[1] > LOFT.floor - .4
      const y = up ? LOFT.floor : LOFT.floor - .95
      see([lift.pos[0], lift.pos[1] + y, lift.pos[2]], up ? 1.9 : 2.3, .5,
        () => ({ label: up ? 'Climb down' : 'Pull down the ladder',
          sub: up ? 'Back into the corridor' : 'Up into the air duct', act: () => {
            this.open(lift)
            this.game.audio.clunk([lift.pos[0], lift.pos[1] + LOFT.floor, lift.pos[2]])
            grab(player, this.line(lift), up ? -1 : 1)
            player.rung.low = lift.pos[1] + 1.9
            player.rung.hold = .55
          } }))
    }
  }

  // One grating and ladder that move, for the one he is using. All others are a single piece, drawn shut
  open(lift) {
    if (!this.group) {
      const surface = this.game.renderer.surface
      const group = this.group = new Group()
      this.leaf = new Mesh(mesh(leaf), surface)
      this.rungs = Array.from({ length: TILES }, (_, i) => new Mesh(mesh(rung(i)), surface))
      this.leaf.position.set(-LOFT.hole + .008, LOFT.floor, 0)
      this.rungs.forEach(mesh => {
        mesh.rotation.y = Math.PI / 2
      })
      group.add(this.leaf, ...this.rungs)
    }
    this.at = lift
    this.time = 0
    this.group.rotation.y = lift.mesh.rotation.y
    this.game.renderer.scene.add(this.group)
  }

  stow() {
    this.at = null
    this.group.removeFromParent()
  }

  update(dt) {
    const game = this.game
    const origin = game.renderer.origin
    const climbed = this.at
    for (const lift of this.list) {
      lift.mesh.visible = lift !== climbed && game.world.visible.has(lift.loaded.id)
      const x = lift.pos[0] - origin[0]
      const z = lift.pos[2] - origin[2]
      if (lift.x !== x || lift.z !== z) {
        lift.x = x
        lift.z = z
        lift.mesh.position.set(x, lift.pos[1], z)
      }
    }
    if (!climbed) return
    const to = game.player.rung?.low ? 1 : 0
    if (!to && this.to) game.audio.clunk([climbed.pos[0], climbed.pos[1] + LOFT.floor, climbed.pos[2]])
    this.to = to
    this.time += Math.sign(to - this.time) * Math.min(Math.abs(to - this.time), dt * 1.7)
    if (!to && !this.time) {
      climbed.mesh.visible = true
      return this.stow()
    }
    const eased = this.time * this.time * (3 - 2 * this.time)
    this.group.position.set(climbed.pos[0] - origin[0], climbed.pos[1], climbed.pos[2] - origin[2])
    this.leaf.rotation.z = eased * 1.75
    this.rungs.forEach((mesh, i) => mesh.position.set(.12 - i * .001, TOP - i * (PART - .05) * eased, 0))
  }
}
