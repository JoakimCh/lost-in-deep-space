// The mirrors. Mostly they are only mirrors (see mirr() in render/lib.js). Once in the whole game somebody stands by
// the door behind him, and is not there when he turns
// round. Nobody ever says a word about it.
import { CELL } from '../ship/core.js'

export class Glass {
  constructor(game) {
    this.game = game
    this.time = 0
    this.on = null
  }

  update(dt) {
    const game = this.game
    const save = game.save
    const env = game.renderer.env
    const origin = game.renderer.origin
    const pos = game.player.pos
    const faces = [-Math.sin(game.player.yaw), -Math.cos(game.player.yaw)]
    if (this.on) {
      const pane = this.on
      const away = -(faces[0] * pane.normal[0] + faces[1] * pane.normal[1])
      pane.time += dt
      if (away < .62 || Math.hypot(pos[0] - pane.pos[0], pos[2] - pane.pos[2]) < 1.6 || pane.time > 11) {
        this.on = null
        env.ghost = null
        return
      }
      env.ghost = [pane.pos[0] - origin[0], pane.pos[1], pane.pos[2] - origin[2],
        Math.min(1, pane.time / 1.8, (11 - pane.time) / 1.5)]
      return
    }
    if (save.felt.glass || save.hours < 11) return
    const room = game.world.rooms.get(game.world.current?.id)
    const uses = room?.uses.filter(use => use.what === 'mirror')
    if (!uses?.length) {
      this.time = 0
      return
    }
    for (const use of uses) {
      const normal = [-Math.sin(use.face), -Math.cos(use.face)]
      const x = pos[0] - use.worldPos[0]
      const z = pos[2] - use.worldPos[2]
      const far = x * normal[0] + z * normal[1]
      const side = x * normal[1] - z * normal[0]
      if (far < .5 || far > 2.6 || Math.abs(side) > use.halfWidth + .3 ||
        -(faces[0] * normal[0] + faces[1] * normal[1]) < .86)
      {
        continue
      }
      this.time += dt
      if (this.time < 4) return
      this.time = 2.5
      return this.come(room, use, normal, far, side)
    }
    this.time = 0
  }

  come(loaded, u, normal, far, side) { // a door he could be seen in from here, by way of the glass
    const game = this.game
    const world = game.world
    for (const door of world.doors.values()) {
      if (door.kind === 'pane' || door.kind === 'vent' || door.kind === 'dead' ||
        door.roomA?.id !== loaded.id && door.roomB?.id !== loaded.id ||
        door.leaf && door.opening < .5)
      {
        continue
      }
      const center = door.roomA?.id === loaded.id ? door.from : door.to
      const v = door.axis === 'x'
        ? [Math.sign((center[0] + .5) * CELL - door.pos[0]), 0]
        : [0, Math.sign((center[2] + .5) * CELL - door.pos[2])]
      const pos = [door.pos[0] + v[0] * .35, door.pos[1], door.pos[2] + v[1] * .35]
      const x = pos[0] - u.worldPos[0]
      const z = pos[2] - u.worldPos[2]
      const along = x * normal[0] + z * normal[1]
      const across = x * normal[1] - z * normal[0]
      if (along < far + 1.5 || Math.abs(side + (across - side) * far / (far + along)) > u.halfWidth - .12) continue
      const head = [pos[0], pos[1] + 1.55, pos[2]]
      const pane = [u.worldPos[0] + normal[0] * .3 - head[0], u.worldPos[1] - head[1],
        u.worldPos[2] + normal[1] * .3 - head[2]]
      const distance = Math.hypot(...pane)
      if (world.ray([head[0], head[1], head[2]], pane.map(value => value / distance), distance)[0] <
        distance - .15) continue
      this.on = { pos, normal, time: 0 }
      game.save.felt.glass = 1
      game.save.hints++
      return
    }
  }
}
