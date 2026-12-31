// Ladders. He takes hold of one with the action key, so he can walk past it. Forward carries him along, back turns him
// round, and he can look about
// meanwhile. Either end lets him off by itself. The action key or a jump lets go. The feet follow a line that the room
// gives (`ups`, `downs` of a
// ladder's use: points from the lower deck to the upper), the same line the ladder is built from.
const SPEED = 1.35
const dist = (place, b) => Math.hypot(place[0] - b[0], place[1] - b[1], place[2] - b[2])

// what the action key does at this ladder: where he looks decides, if there are two ways
export function target(game, use) {
  // he is up there already
  const player = game.player
  const up = use.ups && (!use.downs || player.pitch > -.3)
  const line = up ? use.ups : use.downs
  if (!line || up && player.pos[1] > line.at(-1)[1] + use.room.origin[1] - .5) return null
  const deck = use.room.room.cy + (use.to ?? (up ? 1 : -1)) /* to: decks above the floor of a hall */
  return { label: `Climb ${up ? 'up' : 'down'}`,
    sub: use.ups && use.downs ? `To deck ${deck}. Look ${up ? 'down' : 'up'} for the other way` : `To deck ${deck}`,
    act: () => grab(player, line.map(row => row.map((v, i) => v + use.room.origin[i])), up ? 1 : -1) }
}

export function grab(player, pts, way) {
  const lengths = [0]
  for (let i = 1; i < pts.length; i++) lengths.push(lengths[i - 1] + dist(pts[i], pts[i - 1]))
  player.rung = { pts, len: lengths, end: lengths.at(-1), gone: way > 0 ? 0 : lengths.at(-1), way, ease: 0 }
  const y = player.pos[1]
  if (way > 0 && y > pts[0][1] + .5) {
    player.rung.gone = Math.min(lengths.at(-1) - .3,
      lengths[1] + y - pts[1][1]) /* out of deep water he takes hold where he floats */
  }
  player.crouch = false
  player.swim = 0
  player.velocity = [0, 0, 0]
}

const along = (rung, gone) => {
  let piece = 1
  while (piece < rung.len.length - 1 && gone > rung.len[piece]) piece++
  const time = (gone - rung.len[piece - 1]) / (rung.len[piece] - rung.len[piece - 1] || 1)
  return rung.pts[piece].map((v, i) => rung.pts[piece - 1][i] + (v - rung.pts[piece - 1][i]) * time)
}

export function drop(player) { // to a place beside the opening, on the deck below
  const rung = player.rung
  const place = rung.pts[0]
  player.rung = null
  player.onLadder = false
  player.pos[0] = place[0]
  player.pos[2] = place[2]
  player.velocity = [0, 0, 0]
  player.onGround = false
  player.base = player.pos[1]
}

export function climb(player, dt, inp, speedMul) { // instead of walking, as long as he holds on
  const rung = player.rung
  const pos = player.pos
  const forward = inp.y
  const world = player.world
  player.onLadder = true
  player.onGround = false
  player.velocity = [0, 0, 0]
  player.height += ((rung.low && pos[1] > rung.low ? .9 : 1.68) - player.height) * Math.min(1, dt * (rung.low ? 5 : 9))
  if ((rung.hold = (rung.hold || 0) - dt) > 0) return
  player.stepped = null
  player.moving = 0
  player.hurdle = false
  rung.ease = Math.min(1, rung.ease + dt * 3)
  // the deck he is climbing to is still being built
  const was = rung.gone
  if (Math.abs(forward) > .1) {
    rung.gone = Math.max(0,
      Math.min(rung.end, rung.gone + rung.way * forward * SPEED * (inp.run ? 1.35 : 1) * speedMul * dt))
    const y = along(rung, rung.gone)[1] + .6
    const room = world.roomAtPos(pos[0], y, pos[2])
    if (room && !world.rooms.has(room.id)) rung.gone = was
  }
  const place = along(rung, rung.gone)
  const eased = Math.min(1, dt * (4 + 10 * rung.ease))
  for (let i = 0; i < 3; i++) pos[i] += (place[i] - pos[i]) * eased
  const distance = Math.abs(rung.gone - was)
  if (distance) {
    player.moving = .5
    player.bob += dt * 5
    if ((player.step += distance * 1.55) > 1) {
      player.step = 0
      player.stepped = 'ladder'
    }
  }
  if (was !== rung.gone && (rung.gone <= 0 || rung.gone >= rung.end)) {
    pos[0] = place[0]
    pos[1] = place[1]
    pos[2] = place[2]
    player.rung = null
    player.onLadder = false
    player.onGround = true
    player.base = pos[1]
    if (rung.low && pos[1] > rung.low) player.height = Math.min(player.height, .95)
  }
}
