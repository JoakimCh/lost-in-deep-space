// Electricity as a chain: reactor, main switchboards, a board for each district, junction boxes along the corridors, a
// fuse for each room.
// Every part has a place, a name and a parent, so whatever breaks darkens exactly what hangs below it.
export const PARTS = { reactor: 'reactor', main: 'main switchboard', board: 'district board', box: 'junction box',
  fuse: 'fuse' }

// spread(cells): the cheapest way from any of these cells to every other, see planner.js. Returns the parts and the
// cables between them.
export function wire({ rooms, cellsWide, at, get, districts, spread }) {
  const nodes = []
  const edges = []
  const middle = room => at(room.x + (room.width >> 1), room.z + (room.height >> 1), room.deck)
  const hall = (x, z, deck) => rooms[get(x, z, deck)]?.type === 'corridor'
  const wall = (x, z, deck) =>
    [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => {
      const neighbour = get(x + u, z + v, deck)
      return neighbour >= 0 && rooms[neighbour].type !== 'corridor'
    })
  const node = (kind, cell, name, room) => {
    const node = { id: nodes.length, kind, cell, name, room, parent: -1, kids: 0 }
    nodes.push(node)
    return node
  }
  const hang = (parents, kids, level) => { // each part hangs under the nearest one a level up
    const { dist, back } = spread(parents.map(parent => parent.cell))
    const load = new Map()
    const feeder = new Map()
    const from = new Map(parents.map(parent => [parent.cell, parent]))
    for (const kid of kids) {
      let cell = kid.cell
      if (dist[cell] > 1e8) continue
      while (back[cell] >= 0) {
        load.set(cell, (load.get(cell) || 0) + 1)
        cell = back[cell]
      }
      const parent = from.get(cell)
      for (let cell = kid.cell; back[cell] >= 0; cell = back[cell]) feeder.set(cell, parent.id)
      kid.parent = parent.id
      kid.no = ++parent.kids
    }
    for (const [cell, count] of load) edges.push({ cell, parent: back[cell], count, level, from: feeder.get(cell) })
  }
  const source = [node('reactor', middle(rooms.find(room => room.type === 'reactor')), 'Reactor')]
  const mains = rooms.filter(room => room.type === 'switchgear').map((room, index) =>
    node('main', middle(room), 'MS' + (index + 1), room.id)
  )
  if (mains.length) hang(source, mains, 0)

  const boards = []
  const boxes = []
  for (const district of districts) {
    const mine = []
    const mid = (district.x0 + district.x1) / 2
    let best = null
    let near = 1e9
    for (let x = district.x0; x <= district.x1; x++) {
      for (let z = 0; z < cellsWide; z++) {
        if (hall(x, z, district.deck) && wall(x, z, district.deck)) {
          mine.push([x, z])
          const cost = Math.abs(x - mid) + (z < cellsWide / 2 ? 0 : .5)
          if (cost < near) {
            near = cost
            best = [x, z]
          }
        }
      }
    }
    if (!best) continue
    boards.push(node('board', at(...best, district.deck), 'DB' + (boards.length + 1)))
    const spots = mine.filter(([x]) => x % 6 === 1)
    for (const [x, z] of spots.length ? spots : [best]) {
      boxes.push(node('box', at(x, z, district.deck), ''))
    }
  }
  const feeds = mains.length ? mains : source
  hang(feeds, boards, 1)
  // a second feed from another switchboard, so one that burns out does not end the ship
  if (mains.length > 1) {
    const ways = mains.map(main => ({ main, ...spread([main.cell]) }))
    const load = new Map()
    for (const board of boards) {
      const way = ways.filter(way =>
        way.main.id !== board.parent
      ).sort((a, b) => a.dist[board.cell] - b.dist[board.cell])[0]
      if (!way || way.dist[board.cell] > 1e8)
        continue
      board.spare = way.main.id
      for (let cell = board.cell; way.back[cell] >= 0; cell = way.back[cell]) {
        const key = way.main.id + ',' + cell
        load.has(key)
          ? load.get(key).count++
          : load.set(key, { cell, parent: way.back[cell], count: 1, level: 1, from: way.main.id, spare: true })
      }
    }
    edges.push(...load.values())
  }
  hang(boards, boxes, 2)
  for (const box of boxes) box.name = `JB${nodes[box.parent]?.name.slice(2)}-${box.no}`

  const { dist, back } = spread(boxes.map(box => box.cell))
  const boxAt = new Map(boxes.map(box => [box.cell, box]))
  const fuses = []
  for (const room of rooms) {
    let cell = -1
    for (let x = room.x; x < room.x + room.width; x++) {
      for (let z = room.z; z < room.z + room.height; z++) {
        const neighbour = at(x, z, room.deck)
        if (cell < 0 || dist[neighbour] < dist[cell]) cell = neighbour
      }
    }
    const fuse = node('fuse', cell, '', room.id)
    fuse.light = room.type === 'corridor'
    fuses.push(fuse)
    room.fuse = fuse.id
  }
  hang(boxes, fuses.filter(fuse => !fuse.light), 3)
  for (const fuse of fuses) {
    if (fuse.light) {
      let cell = fuse.cell
      while (back[cell] >= 0) cell = back[cell]
      const parent = boxAt.get(cell)
      if (parent) {
        fuse.parent = parent.id
        fuse.no = ++parent.kids
      }
    }
    fuse.name = 'F' + fuse.no
  }
  const rank = Object.keys(PARTS)
  // order: what feeds comes before what is fed
  return { nodes, edges,
    batteries: boards.map((board, index) => ({ id: index, cell: board.cell, name: 'EB' + (index + 1),
      board: board.id })
    ), order: [...nodes].sort((a, b) => rank.indexOf(a.kind) - rank.indexOf(b.kind)) }
}

// What the years did to it.
export function wearOut(plan, dice, faults) {
  const { nodes, batteries } = plan.power
  const chance = { box: .05, board: .03, fuse: .06 }
  for (const node of nodes) {
    const old = dice()
    const room = plan.rooms[node.room]
    node.fault = !faults || node.kind === 'reactor'
      ? null
      : room?.state === 'burnt'
      ? 'burnt'
      : plan.damp[node.cell] > .72
      ? 'flooded'
      : old < (node.light ? .02 : chance[node.kind] || 0)
      ? node.kind === 'fuse' ? 'blown' : 'worn out'
      : null
  }
  for (const battery of batteries) {
    const old = dice()
    battery.fault = !faults ? null : plan.damp[battery.cell] > .72 ? 'flooded' : old < .3 ? 'flat' : null
  }
  const mains = nodes.filter(node => node.kind === 'main')
  if (mains.length && mains.every(main => main.fault)) mains[0].fault = null
  settle(plan)
}

// Which rooms have power. Call it again after anything was broken or mended.
export function settle(plan) {
  const { nodes, order, batteries } = plan.power
  const spare = new Map(batteries.map(battery => [battery.board, battery]))
  for (const thisNode of order) {
    const parent = nodes[thisNode.parent]
    const spareFeed = nodes[thisNode.spare]
    thisNode.onSpare = !!(parent && !parent.live && spareFeed?.live)
    thisNode.live = !thisNode.fault && (!parent || parent.live || thisNode.onSpare)
    thisNode.cause = thisNode.fault ? thisNode.id : thisNode.live ? -1 : parent.cause
  }
  // lamps: on, emergency (dim red, from the battery of the district, where people had to find their way out) or off
  for (const room of plan.rooms) {
    let node = nodes[room.fuse]
    room.live = node.live
    while (node && node.kind !== 'board') node = nodes[node.parent]
    const battery = spare.get(node?.id)
    const way = ['corridor', 'station', 'tram', 'lift', 'stairs', 'ladder', 'pods'].includes(room.type) ||
      room.width * room.height * room.tall >= 9
    room.lamps = room.live
      ? 'on'
      : battery && !battery.fault && way && room.state !== 'burnt' && room.state !== 'flooded'
      ? 'emergency'
      : 'off'
  }
}
