// The air tunnels one can get into. Large ones to walk in run along the hull, two or three decks of them above each
// other, joined by ladders and with
// big fans across them. Small ones to crawl in lie between the decks, above the ceiling of the corridors, where many
// rooms share one duct.
// Everything smaller is only a line in the plan (see `lines` in planner.js) and a pipe under the ceiling.
const CRAWL = 10 // so many rooms must hang on a duct before it is large enough to crawl in

// Takes the outermost row of cells in a few districts. Returns [{ x0, x1, z, deck, decks, inward, parts, wells }];
// parts are the rooms, stern to bow, for each deck
export function tunnels({ districts, empty, get, add, floor, D, W, dice, FREE }) {
  const out = []
  const LIKES = { life: 4, engineering: 3, cargo: 3, medical: 1, command: 0, living: 0 }
  const spots = []
  for (const q of districts) {
    for (const inward of [1, -1]) {
      for (const decks of [3, 2]) {
        if (q.deck + decks > D) continue
        const x0 = q.x0 + 1
        const x1 = q.x1 - 2
        let z = inward > 0 ? 0 : W - 1
        while (z >= 0 && z < W && !empty(x0, z, x1 - x0 + 1, 1, q.deck)) z += inward
        if (x1 - x0 < 8 || inward > 0 && z > 3 || inward < 0 && z < W - 4) continue
        let ok = true
        for (let e = 0; e < decks; e++) {
          if (!empty(x0, z, x1 - x0 + 1, 3, q.deck + e) && !empty(x0, z - 2, x1 - x0 + 1, 3, q.deck + e)) {
            ok = false
          }
          for (let x = x0; x <= x1; x++) {
            if (get(x, z - inward, q.deck + e) === FREE) ok = false
          }
        }
        if (ok) {
          spots.push({ x0, x1, z, deck: q.deck, decks, inward, score: LIKES[q.zone] + decks + dice() * 2 })
        }
      }
    }
  }
  spots.sort((a, b) => b.score - a.score)
  for (let n = Math.floor(floor / 3500); n > 0 && spots.length;) {
    const t = spots.shift()
    if (out.some(o => Math.abs(o.x0 - t.x0) < 20 && o.deck < t.deck + t.decks && t.deck < o.deck + o.decks)) {
      continue
    }
    t.parts = []
    t.wells = []
    for (let e = 0; e < t.decks; e++) {
      // the way up and the way down are at different ends
      const well = k => k & 1 ? t.x0 + 1 : t.x1 - 1
      const at = new Set()
      if (e < t.decks - 1) {
        at.add(well(e))
        t.wells.push({ x: well(e), z: t.z, deck: t.deck + e })
      }
      if (e) at.add(well(e - 1))
      const row = []
      const cut = [...at].sort((a, b) => a - b)
      let x = t.x0
      const duct = to => {
        while (x <= to) {
          const n = to - x + 1
          const w = n > 5 ? n > 7 ? 4 : 3 : n
          row.push(add('duct', t.deck + e, x, t.z, w, 1))
          x += w
        }
      }
      for (const w of cut) {
        duct(w - 1)
        row.push(add('airwell', t.deck + e, w, t.z, 1, 1))
        x = w + 1
      }
      duct(t.x1)
      t.parts.push(row)
      const long = row.filter(r => r.w >= 3)
      const z = t.inward > 0 ? t.z + 1 : t.z - 2
      const r = long[Math.floor(dice() * long.length)]
      if (r && empty(r.x, z, 3, 2, t.deck + e)) {
        add('fanroom', t.deck + e, r.x, z, 3, 2, { trunk: out.length })
      }
    }
    out.push(t)
    n--
  }
  return out
}

// Doors of the large tunnels: a fan across every second joint, one into the fan room, and hatches from an ordinary room
// or two
export function tunnelDoors({ trunks, rooms, near, join, has, dice, PRIVATE }) {
  const pick = a => a[Math.floor(dice() * a.length)]
  for (const t of trunks) {
    for (const row of t.parts) {
      let fans = 0
      row.forEach((r, k) => {
        const q = row[k + 1]
        if (q) {
          join(r.id, q.id, r.deck, near[r.id].get(q.id)[0],
            r.type === 'duct' && q.type === 'duct' && fans++ % 2 === 0 ? 'fan' : 'duct')
        }
      })
      const beside = new Map()
      for (const r of row) {
        if (r.type === 'duct') {
          for (const [c, w] of near[r.id]) {
            if (!row.includes(rooms[c])) beside.set(c, [r.id, w])
          }
        }
      }
      for (const [c, [id, w]] of beside) {
        if (rooms[c].type === 'fanroom') join(id, c, row[0].deck, w[w.length >> 1], 'fan')
      }
      const can = [...beside].filter(([c]) => {
        const q = rooms[c]
        return q.tall === 1 && !PRIVATE.includes(q.type) && !['fanroom', 'corridor', 'freezer'].includes(q.type)
      })
      for (let n = 0; n < 2 && can.length; n++) {
        const [c, [id, w]] = can.splice(Math.floor(dice() * can.length), 1)[0]
        if (!has(id, c)) join(id, c, row[0].deck, pick(w), 'vent')
      }
    }
  }
}

// The small ones between the decks. used: for each cell of a corridor which sides the duct goes on to (bit 0 low x, 1
// high x, 2 low z, 3 high z).
// fans: where a plant room opens into it. grilles: where one can drop out into the corridor below
export function lofts(P, dice) {
  const { L, W, D, rooms, cell, lines, at, get } = P
  const used = new Uint8Array(L * W * D)
  const hall = a => rooms[cell[a]]?.type === 'corridor'
  const side = (a, b) => b - a === -1 ? 0 : b - a === 1 ? 1 : b < a ? 2 : 3
  const next = [-1, 1, -L, L]
  for (const e of lines.air) {
    if (e.n >= CRAWL && Math.abs(e.a - e.b) <= L && hall(e.a) && hall(e.b)) {
      used[e.a] |= 1 << side(e.a, e.b)
      used[e.b] |= 1 << side(e.b, e.a)
    }
  }
  const fans = []
  const grilles = []
  const seen = new Set()
  for (let s = 0; s < used.length; s++) {
    if (used[s] && !seen.has(s)) {
      const part = [s]
      const doors = []
      seen.add(s)
      for (const a of part) {
        for (let k = 0; k < 4; k++) {
          if (used[a] >> k & 1 && !seen.has(a + next[k])) {
            seen.add(a + next[k])
            part.push(a + next[k])
          }
        }
      }
      const homes = new Set()
      for (const a of part) {
        const x = a % L
        const z = Math.floor(a / L) % W
        const deck = Math.floor(a / L / W)
        ;[[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([u, v], k) => {
          const c = get(x + u, z + v, deck)
          const r = rooms[c]
          if (r && (r.type === 'plant' || r.type === 'airplant' || r.type === 'fanroom') && !homes.has(c)) {
            homes.add(c)
            doors.push({ a, x, z, deck, side: k, room: c, dead: dice() < .3 })
          }
        })
      }
      // nobody could get in
      if (!doors.length || part.length < 4) {
        for (const a of part) used[a] = 0
        continue
      }
      fans.push(...doors)
      const dist = new Map()
      const Q = doors.map(d => {
        dist.set(d.a, 0)
        return d.a
      })
      for (const a of Q) {
        const ends = [0, 1, 2, 3].filter(k => used[a] >> k & 1).length
        const d = dist.get(a)
        if (d >= 6 || ends === 1 && d > 1) {
          grilles.push({ a, x: a % L, z: Math.floor(a / L) % W, deck: Math.floor(a / L / W),
            state: dice() < .15 ? 'fallen' : dice() < .2 ? 'screwed' : 'loose' })
          dist.set(a, 0)
        }
        for (let k = 0; k < 4; k++) {
          const b = a + next[k]
          if (used[a] >> k & 1 && !dist.has(b)) {
            dist.set(b, dist.get(a) + 1)
            Q.push(b)
          }
        }
      }
    }
  }
  fans.forEach((f, k) => {
    f.name = 'V' + (k + 1)
  })
  grilles.forEach((g, k) => {
    g.name = 'G' + (k + 1)
  })
  return { used, fans, grilles }
}
