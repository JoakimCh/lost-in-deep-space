// Electricity as a chain: reactor, main switchboards, a board for each district, junction boxes along the corridors, a
// fuse for each room.
// Every part has a place, a name and a parent, so whatever breaks darkens exactly what hangs below it.
export const PARTS = { reactor: 'reactor', main: 'main switchboard', board: 'district board', box: 'junction box',
  fuse: 'fuse' }

// spread(cells): the cheapest way from any of these cells to every other, see planner.js. Returns the parts and the
// cables between them.
export function wire({ rooms, W, at, get, districts, spread }) {
  const nodes = []
  const edges = []
  const middle = r => at(r.x + (r.w >> 1), r.z + (r.h >> 1), r.deck)
  const hall = (x, z, deck) => rooms[get(x, z, deck)]?.type === 'corridor'
  const wall = (x, z, deck) =>
    [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => {
      const c = get(x + a, z + b, deck)
      return c >= 0 && rooms[c].type !== 'corridor'
    })
  const node = (kind, cell, name, room) => {
    const n = { id: nodes.length, kind, cell, name, room, parent: -1, kids: 0 }
    nodes.push(n)
    return n
  }
  const hang = (parents, kids, level) => { // each part hangs under the nearest one a level up
    const { dist, back } = spread(parents.map(p => p.cell))
    const load = new Map()
    const feeder = new Map()
    const from = new Map(parents.map(p => [p.cell, p]))
    for (const k of kids) {
      let c = k.cell
      if (dist[c] > 1e8) continue
      while (back[c] >= 0) {
        load.set(c, (load.get(c) || 0) + 1)
        c = back[c]
      }
      const p = from.get(c)
      for (let b = k.cell; back[b] >= 0; b = back[b]) feeder.set(b, p.id)
      k.parent = p.id
      k.no = ++p.kids
    }
    for (const [a, n] of load) edges.push({ a, b: back[a], n, level, from: feeder.get(a) })
  }
  const source = [node('reactor', middle(rooms.find(r => r.type === 'reactor')), 'Reactor')]
  const mains = rooms.filter(r => r.type === 'switchgear').map((r, k) => node('main', middle(r), 'MS' + (k + 1), r.id))
  if (mains.length) hang(source, mains, 0)

  const boards = []
  const boxes = []
  for (const q of districts) {
    const mine = []
    const mid = (q.x0 + q.x1) / 2
    let best = null
    let near = 1e9
    for (let x = q.x0; x <= q.x1; x++) {
      for (let z = 0; z < W; z++) {
        if (hall(x, z, q.deck) && wall(x, z, q.deck)) {
          mine.push([x, z])
          const s = Math.abs(x - mid) + (z < W / 2 ? 0 : .5)
          if (s < near) {
            near = s
            best = [x, z]
          }
        }
      }
    }
    if (!best) continue
    boards.push(node('board', at(...best, q.deck), 'DB' + (boards.length + 1)))
    const spots = mine.filter(([x]) => x % 6 === 1)
    for (const [x, z] of spots.length ? spots : [best]) {
      boxes.push(node('box', at(x, z, q.deck), ''))
    }
  }
  const feeds = mains.length ? mains : source
  hang(feeds, boards, 1)
  // a second feed from another switchboard, so one that burns out does not end the ship
  if (mains.length > 1) {
    const ways = mains.map(m => ({ m, ...spread([m.cell]) }))
    const load = new Map()
    for (const b of boards) {
      const w = ways.filter(w => w.m.id !== b.parent).sort((p, q) => p.dist[b.cell] - q.dist[b.cell])[0]
      if (!w || w.dist[b.cell] > 1e8) continue
      b.spare = w.m.id
      for (let c = b.cell; w.back[c] >= 0; c = w.back[c]) {
        const k = w.m.id + ',' + c
        load.has(k) ? load.get(k).n++ : load.set(k, { a: c, b: w.back[c], n: 1, level: 1, from: w.m.id, spare: true })
      }
    }
    edges.push(...load.values())
  }
  hang(boards, boxes, 2)
  for (const b of boxes) b.name = `JB${nodes[b.parent]?.name.slice(2)}-${b.no}`

  const { dist, back } = spread(boxes.map(b => b.cell))
  const boxAt = new Map(boxes.map(b => [b.cell, b]))
  const fuses = []
  for (const r of rooms) {
    let a = -1
    for (let x = r.x; x < r.x + r.w; x++) {
      for (let z = r.z; z < r.z + r.h; z++) {
        const c = at(x, z, r.deck)
        if (a < 0 || dist[c] < dist[a]) a = c
      }
    }
    const f = node('fuse', a, '', r.id)
    f.light = r.type === 'corridor'
    fuses.push(f)
    r.fuse = f.id
  }
  hang(boxes, fuses.filter(f => !f.light), 3)
  for (const f of fuses) {
    if (f.light) {
      let c = f.cell
      while (back[c] >= 0) c = back[c]
      const p = boxAt.get(c)
      if (p) {
        f.parent = p.id
        f.no = ++p.kids
      }
    }
    f.name = 'F' + f.no
  }
  const rank = Object.keys(PARTS)
  // order: what feeds comes before what is fed
  return { nodes, edges, batteries: boards.map((b, k) => ({ id: k, cell: b.cell, name: 'EB' + (k + 1), board: b.id })),
    order: [...nodes].sort((a, b) => rank.indexOf(a.kind) - rank.indexOf(b.kind)) }
}

// What the years did to it.
export function wearOut(P, dice, faults) {
  const { nodes, batteries } = P.power
  const chance = { box: .05, board: .03, fuse: .06 }
  for (const n of nodes) {
    const old = dice()
    const r = P.rooms[n.room]
    n.fault = !faults || n.kind === 'reactor'
      ? null
      : r?.state === 'burnt'
      ? 'burnt'
      : P.damp[n.cell] > .72
      ? 'flooded'
      : old < (n.light ? .02 : chance[n.kind] || 0)
      ? n.kind === 'fuse' ? 'blown' : 'worn out'
      : null
  }
  for (const b of batteries) {
    const old = dice()
    b.fault = !faults ? null : P.damp[b.cell] > .72 ? 'flooded' : old < .3 ? 'flat' : null
  }
  const mains = nodes.filter(n => n.kind === 'main')
  if (mains.length && mains.every(n => n.fault)) mains[0].fault = null
  settle(P)
}

// Which rooms have power. Call it again after anything was broken or mended.
export function settle(P) {
  const { nodes, order, batteries } = P.power
  const spare = new Map(batteries.map(b => [b.board, b]))
  for (const n of order) {
    const p = nodes[n.parent]
    const q = nodes[n.spare]
    n.onSpare = !!(p && !p.live && q?.live)
    n.live = !n.fault && (!p || p.live || n.onSpare)
    n.cause = n.fault ? n.id : n.live ? -1 : p.cause
  }
  // lamps: on, emergency (dim red, from the battery of the district, where people had to find their way out) or off
  for (const r of P.rooms) {
    let n = nodes[r.fuse]
    r.live = n.live
    while (n && n.kind !== 'board') n = nodes[n.parent]
    const b = spare.get(n?.id)
    const way = ['corridor', 'station', 'tram', 'lift', 'stairs', 'ladder', 'pods'].includes(r.type) ||
      r.w * r.h * r.tall >= 9
    r.lamps = r.live ? 'on' : b && !b.fault && way && r.state !== 'burnt' && r.state !== 'flooded' ? 'emergency' : 'off'
  }
}
