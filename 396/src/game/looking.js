// What the picture needs from the game: the flashlight, the view of space, fog, and eyes that get used to the dark.
import { CELL } from '../ship/core.js'
import { coldRoom } from '../ship/plan.js'
import { clamp } from '../lib/numbers.js'

export function tremble(game, dt) { // the camera, when the floor leans or something heavy falls
  const renderer = game.renderer
  if (game.lean) {
    renderer.camera.rotation.z += game.lean
    renderer.camera.updateMatrixWorld()
  }
  if (game.shake > .01) {
    game.shake *= Math.exp(-dt * 1.7)
    const shake = game.shake
    const camera = renderer.camera
    camera.position.y += Math.sin(game.elapsed * 31) * .012 * shake
    camera.rotation.z += Math.sin(game.elapsed * 7.3) * .012 * shake
    camera.rotation.x += Math.sin(game.elapsed * 23) * .005 * shake
    camera.updateMatrixWorld()
  }
}

// The flashlight, held low in the right hand; its bounce is one virtual light where the beam lands
export function shine(game, dt) {
  const save = game.save
  const world = game.world
  const renderer = game.renderer
  const dir = game.player.dir()
  const flash = renderer.flash
  const position = renderer.camera.position
  const cosine = Math.cos(game.player.yaw)
  const sine = Math.sin(game.player.yaw)
  game.lampDir ||= [...dir]
  for (let i = 0; i < 3; i++) game.lampDir[i] += (dir[i] - game.lampDir[i]) * Math.min(1, dt * 14)
  flash.pos.set(position.x + cosine * .2, position.y - .24, position.z - sine * .2)
  flash.dir.set(...game.lampDir).normalize()
  const tgt = game.lampOn ? (save.lamp > 0 ? 23 * Math.min(1, .25 + save.lamp / 20) * (game.near ?? 1) : 2.5) : 0
  flash.power += (tgt - flash.power) * Math.min(1, dt * 18)
  if (flash.power < .05) flash.power = 0
  if (game.beamed && !game.lampOn) game.parts.unlit()
  renderer.light.nobeam =
    !(game.beamed =
      game.lampOn) /* it dims over a few pictures, and must not get into the bounced light again meanwhile */
  if (game.dead) game.dead.light(flash)
  if (flash.power && !game.dead) {
    const from = [flash.pos.x + renderer.origin[0], flash.pos.y, flash.pos.z + renderer.origin[2]]
    const [distance, normal] = world.ray(from, dir, 12)
    game.wallT = normal ? distance : 9
    game.near = .3 + .7 * Math.min(1, Math.max(0, (distance - .5) / 4)) /* the iris closes down on near things */
    renderer.bounce.brightness = normal ? 5 * flash.power / 27 / (1 + distance * .35) : 0
    renderer.bounce.pos.set(from[0] - renderer.origin[0] + dir[0] * (distance - .15),
      from[1] + dir[1] * (distance - .15), from[2] - renderer.origin[2] + dir[2] * (distance - .15))
    if (normal) renderer.bounce.normal.set(...normal)
  }
}

export function vista(game, cur) { // which view of space, if any, needs remembering, and whether anything looks out at all
  const world = game.world
  const renderer = game.renderer
  const pos = game.player.pos
  let v = null
  let near = 1e9
  let round = false
  for (const nearRoom of world.rooms.values()) {
    const room = nearRoom.room
    if (!room.open && !room.out || room.type === 'tram') continue
    const x = Math.max(nearRoom.min[0] - pos[0], 0, pos[0] - nearRoom.max[0])
    const z = Math.max(nearRoom.min[2] - pos[2], 0, pos[2] - nearRoom.max[2])
    const distance = Math.hypot(x, z) + Math.abs(nearRoom.origin[1] - pos[1])
    if (room.out === 'all' && distance < 14) round = true
    if (distance < near && distance < 30) {
      near = distance
      v = room
    }
  }
  const thisKind = game.dead?.out?.kind ||
    (cur?.lock && (game.lock.use || game.lock.blow) ? cur.lock === 'z0' ? -1 : 1 : 0)
  {
    const flash = thisKind && !v ? { cz: cur?.cz ?? 0, depth: cur?.depth ?? 1, open: thisKind < 0 ? 'z0' : 'z1' } : v
    if (flash && !thisKind && round) {
      renderer.far.set(true, 0, 4000) /* bow and stern: the whole sky, and so far off that no hull is in it */
    } else if (flash) {
      const kind = thisKind || ((flash.open || flash.out) === 'z0' ? -1 : 1)
      renderer.far.set(true, thisKind ? 0 : kind, kind * 336 - (kind < 0 ? flash.cz : flash.cz + flash.depth) * CELL)
    } else {
      renderer.far.set(false, renderer.far.hemi, renderer.far.off)
    }
  }
  // Nothing with a view in sight, and none close by: then the picture may be a few metres old, and nothing is painted
  // while it is
  {
    let out = near < 8 || !!thisKind
    if (!out) {
      for (const id of world.visible) {
        const room = world.rooms.get(id)?.room
        if (room && room.type !== 'tram' && (room.open || room.out)) {
          out = true
          break
        }
      }
    }
    renderer.far.rest = !out && !renderer.ride
  }
}

export function view(game, dt, cur, condition, wet) { // power, fog and faintness in the picture, and how his eyes get used to the dark
  const save = game.save
  const renderer = game.renderer
  renderer.env.sky = [.0015, .002, .003]
  const power = save.ship.power
  renderer.env.power = (.12 + .88 * Math.min(1, power / 28)) * (game.liftRide?.dark ?? 1) *
    (game.dip > 0 && Math.sin(game.elapsed * 17) > -.2 ? .4 : 1) *
    (power < 22 && Math.sin(game.elapsed * 3.1) * Math.sin(game.elapsed * 7.7) > .72 ? .35 : 1)
  renderer.env.fog = game.dead?.out
    ? 0
    : cur?.type === 'arbor'
    ? .0022
    : .009 + (cur && coldRoom(cur) ? .03 : 0) + .016 * condition.grime * .4 + .011 * wet
  renderer.env.desat = game.dead?.mesh
    ? .25
    : clamp(1 - Math.min(save.health, save.warmth * 2, save.food * 4, save.water * 4) / 50, 0, 1) +
      (save.ship.air < 15 ? .3 : 0)
  renderer.env.fade = game.fade
  // slow eyes: they open in the dark over many seconds and lose it quickly in the light. renderer.brightness is
  // measured from the picture itself
  const lum = renderer.brightness ?? .03
  const dark = clamp(1 - Math.log2(lum / .0012) / 4.6, 0, 1)
  const ease = (value, dark, up, down) =>
    value === undefined ? dark : value + (dark - value) * Math.min(1, dt * (dark > value ? up : down))
  game.eye = ease(game.eye, dark, .22, 1.8)
  const glare = clamp(Math.log2(lum / .07) / 2.6, 0, 1)
  game.glare = ease(game.glare, glare, 1.4, .8)
  const dusk = game.ui.opts?.dusk ??
    .4 /* his own setting: 0 = eyes that never get used to the dark, and no light but what lamps give */
  renderer.env.exposure = (1.1 + game.eye * 2.6 * dusk) * (1 - .5 * game.glare)
  renderer.env.amb = (.0015 + game.eye * game.eye * .03) * dusk
}
