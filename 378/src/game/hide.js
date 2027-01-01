// Places to hide: empty robot hatches, lockers and under bunks. In there nothing finds him, unless it saw him go in or
// he puts the lamp on.
// He sits (game.sit) with hide set to the kind of place: walking or the use button takes him out again.
import { HOLE } from '../ship/bots.js'
import { after } from '../lib/clock.js'
import { wrap } from '../lib/numbers.js'

const HINT = { hatch: 'You draw your knees up. It smells of machine oil and warm dust.',
  locker: 'You pull the door to, and breathe through your mouth.',
  bed: 'You lie flat, with your cheek against the deck.' }

export class Hideouts {
  constructor(game) {
    this.game = game
    this.beat = 0
  }

  see(see) {
    const game = this.game
    const pos = game.player.pos
    const wary = game.player.crouch || game.walkers.near()
    for (const home of game.robots.homes) {
      if (!home.bot && home.deep < .4 && Math.abs(home.pos[1] - pos[1]) < 1) {
        see([home.pos[0], home.pos[1] + HOLE.height / 2, home.pos[2]], 2.3, .5,
          () => ({ label: 'Hide in the hatch', sub: 'The robot is long gone', act: () =>
            this.enter('hatch', [home.pos[0] - home.normal[0] * .02, home.pos[1] + .37,
              home.pos[2] - home.normal[1] * .02], home.yaw + Math.PI, home) }))
      }
    }
    if (!wary) return
    for (const loaded of game.world.collidersNear(pos)) {
      for (const [index, part] of loaded.parts.entries()) {
        if (part.name === 'locker' && (!part.jam || game.save.forced?.[loaded.id + ':' + index])) {
          const worldPos = part.worldPos ||= game.parts.world(loaded, part.at)
          if (Math.hypot(worldPos[0] - pos[0], worldPos[2] - pos[2]) < 2.2) {
            see(worldPos, 2.1, .6, () => {
              const x = part.at[0] - part.pos[0]
              const z = part.at[2] - part.pos[2]
              const angle = Math.abs(x) < Math.abs(z) ? Math.atan2(x, 0) : Math.atan2(0, z)
              return { label: 'Hide in the locker', act: () =>
                this.enter('locker', [worldPos[0] - Math.sin(angle) * .07, loaded.origin[1] + 1.48,
                  worldPos[2] - Math.cos(angle) * .07], angle + Math.PI, null, [loaded, index]) }
            })
          }
        }
      }
      for (const use of loaded.uses) {
        if (use.type === 'bed') {
          see([use.worldPos[0], loaded.origin[1] + .25, use.worldPos[2]], 2.4, .75,
            () => ({ label: 'Hide under the bunk', act: () => {
              const angle = Math.atan2(pos[0] - use.worldPos[0], pos[2] - use.worldPos[2])
              this.enter('bed', [use.worldPos[0], loaded.origin[1] + .2, use.worldPos[2]], angle + Math.PI)
            } }))
        }
      }
    }
  }

  // door: the locker's own. It is shut behind him, left out of the picture while he looks out through the slits, and
  // opened again when he leaves
  enter(kind, eye, yaw, home, door) {
    const game = this.game
    const player = game.player
    const save = game.save
    const known = game.walkers.list.some(walker => walker.state === 'hunt' && walker.level && walker.lost < 1.2)
    const count = save.felt['hid_' + kind] = (save.felt['hid_' + kind] || 0) + 1
    game.tally('hid')
    this.lamp = game.lampOn
    game.lampOn = false
    game.arms.aiming = false
    this.home = home
    if (home) home.peek = 1
    if (this.door = door) {
      const [loaded, i] = door
      loaded.parts[i].woke = 1
      loaded.parts.forEach((part, index) => {
        if (part.name === 'locker' && game.parts.open(loaded, index) &&
          Math.hypot(part.at[0] - loaded.parts[i].at[0], part.at[2] - loaded.parts[i].at[2]) < 1)
        {
          game.parts.use(loaded, index)
        }
      })
      const leaf = this.leaf = game.parts.lift(loaded, i)
      leaf.hid = 1
      game.parts.place(leaf)
    }
    game.sit = {
      use: { what: 'hide', worldPos: eye, face: yaw, count: 0, room: game.world.rooms.get(game.world.current?.id) },
      back: [...player.pos],
      time: 0,
      health: save.health,
      count: 0,
      hide: { kind, known },
      eye: .3,
      face: yaw
    }
    player.pos = [eye[0], eye[1] - .3, eye[2]]
    player.height = .3
    player.velocity = [0, 0, 0]
    player.moving = 0
    player.stepped = null
    player.yaw = yaw
    player.pitch = 0
    document.body.classList.add('hid', kind)
    game.audio.noise(null, .12, .4, kind === 'locker' ? 900 : 420, .8, 'bandpass', .3, .05)
    if (kind !== 'bed') after(() => game.audio.clunk(eye), 300)
    if (count === 1) game.ui.say(known ? 'It saw you.' : HINT[kind], 5)
  }

  out(dragged) {
    const game = this.game
    const sit = game.sit
    if (!sit?.hide) return
    game.player.pos = sit.back
    game.player.height = .9
    game.sit = null
    this.done()
    if (dragged) game.ui.say('It has you by the arm.', 3)
  }

  done() {
    const game = this.game
    document.body.classList.remove('hid', 'hatch', 'locker', 'bed')
    if (this.home) this.home.peek = 0
    this.home = null
    if (this.door) {
      const [loaded, i] = this.door
      this.leaf.hid = 0
      this.door = null
      if (game.world.rooms.get(loaded.id) === loaded && !game.parts.open(loaded, i)) game.parts.use(loaded, i)
      game.parts.place(this.leaf)
    }
    if (this.lamp && !game.lampOn) game.lampOn = true
    this.lamp = false
  }

  update(dt) { // his own heart, when it is close
    const game = this.game
    const sit = game.sit
    if (!sit?.hide) return
    const player = game.player
    const angle = wrap(player.yaw - sit.face)
    const swing = sit.hide.kind === 'locker' ? .5 : .95
    player.yaw = sit.face + Math.max(-swing, Math.min(swing, angle))
    player.pitch = Math.max(-.4, Math.min(.6, player.pitch))
    const distance = Math.min(99,
      ...game.walkers.list.filter(walker => walker.level && walker.state !== 'dead').map(walker => walker.distance))
    if (distance < 14 && (this.beat -= dt) < 0) {
      this.beat = .62 + distance * .035
      game.audio.heart()
    }
  }
}
