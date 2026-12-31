// Ladders. He takes hold of one with the action key, so he can walk past it. Forward carries him along, back turns him
// round, and he can look about
// meanwhile. Either end lets him off by itself. The action key or a jump lets go. The feet follow a line that the room
// gives (`ups`, `downs` of a
// ladder's use: points from the lower deck to the upper), the same line the ladder is built from.
const SPEED = 1.35
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

// what the action key does at this ladder: where he looks decides, if there are two ways
export function target(game, u) {
  // he is up there already
  const pl = game.pl
  const up = u.ups && (!u.downs || pl.pitch > -.3)
  const line = up ? u.ups : u.downs
  if (!line || up && pl.p[1] > line.at(-1)[1] + u.room.org[1] - .5) return null
  const deck = u.room.room.cy + (u.to ?? (up ? 1 : -1)) /* to: decks above the floor of a hall */
  return { label: `Climb ${up ? 'up' : 'down'}`,
    sub: u.ups && u.downs ? `To deck ${deck}. Look ${up ? 'down' : 'up'} for the other way` : `To deck ${deck}`,
    f: () => grab(pl, line.map(p => p.map((v, i) => v + u.room.org[i])), up ? 1 : -1) }
}

export function grab(pl, pts, way) {
  const len = [0]
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + dist(pts[i], pts[i - 1]))
  pl.rung = { pts, len, end: len.at(-1), s: way > 0 ? 0 : len.at(-1), way, ease: 0 }
  const y = pl.p[1]
  if (way > 0 && y > pts[0][1] + .5) {
    pl.rung.s = Math.min(len.at(-1) - .3, len[1] + y - pts[1][1]) /* out of deep water he takes hold where he floats */
  }
  pl.crouch = false
  pl.swim = 0
  pl.v = [0, 0, 0]
}

const along = (q, s) => {
  let k = 1
  while (k < q.len.length - 1 && s > q.len[k]) k++
  const t = (s - q.len[k - 1]) / (q.len[k] - q.len[k - 1] || 1)
  return q.pts[k].map((v, i) => q.pts[k - 1][i] + (v - q.pts[k - 1][i]) * t)
}

export function drop(pl) { // to a place beside the opening, on the deck below
  const q = pl.rung
  const a = q.pts[0]
  pl.rung = null
  pl.onLadder = false
  pl.p[0] = a[0]
  pl.p[2] = a[2]
  pl.v = [0, 0, 0]
  pl.gnd = false
  pl.base = pl.p[1]
}

export function climb(pl, dt, inp, k) { // instead of walking, as long as he holds on
  const q = pl.rung
  const p = pl.p
  const f = inp.y
  const w = pl.w
  pl.onLadder = true
  pl.gnd = false
  pl.v = [0, 0, 0]
  pl.h += ((q.low && p[1] > q.low ? .9 : 1.68) - pl.h) * Math.min(1, dt * (q.low ? 5 : 9))
  if ((q.hold = (q.hold || 0) - dt) > 0) return
  pl.stepped = null
  pl.moving = 0
  pl.hurdle = false
  q.ease = Math.min(1, q.ease + dt * 3)
  // the deck he is climbing to is still being built
  const was = q.s
  if (Math.abs(f) > .1) {
    q.s = Math.max(0, Math.min(q.end, q.s + q.way * f * SPEED * (inp.run ? 1.35 : 1) * k * dt))
    const y = along(q, q.s)[1] + .6
    const r = w.roomAtPos(p[0], y, p[2])
    if (r && !w.rooms.has(r.id)) q.s = was
  }
  const a = along(q, q.s)
  const e = Math.min(1, dt * (4 + 10 * q.ease))
  for (let i = 0; i < 3; i++) p[i] += (a[i] - p[i]) * e
  const d = Math.abs(q.s - was)
  if (d) {
    pl.moving = .5
    pl.bob += dt * 5
    if ((pl.step += d * 1.55) > 1) {
      pl.step = 0
      pl.stepped = 'ladder'
    }
  }
  if (was !== q.s && (q.s <= 0 || q.s >= q.end)) {
    p[0] = a[0]
    p[1] = a[1]
    p[2] = a[2]
    pl.rung = null
    pl.onLadder = false
    pl.gnd = true
    pl.base = p[1]
    if (q.low && p[1] > q.low) pl.h = Math.min(pl.h, .95)
  }
}
