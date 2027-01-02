// The shortest way through things that are joined, rooms by doors: nearest first, so whatever is found is near.
//   const reached = spread(room, room => [[neighbour, door], ...], { far: 6, done: room => room.id === goal.id })
//   trail(reached, goal.id)      [{ by: door, from: room, to: room }, ...] from the start to there
// A thing needs an id. next: what lies beside it, and what joins the two. far: so many steps and no further. done: stop
// at the first that will do, asked with the thing and its steps; it is then reached.found.
export function spread(start, next, { far = Infinity, done } = {}) {
  const reached = new Map([[start.id, { thing: start, steps: 0 }]])
  // a Map hands out what is added while it is being walked through
  for (const entry of reached.values()) {
    if (done?.(entry.thing, entry.steps)) {
      reached.found = entry
      break
    }
    if (entry.steps >= far) continue
    for (const [thing, by] of next(entry.thing)) {
      if (!reached.has(thing.id)) reached.set(thing.id, { thing, steps: entry.steps + 1, before: entry, by })
    }
  }
  return reached
}

export function trail(reached, id) {
  const way = []
  for (let entry = reached.get(id); entry?.before; entry = entry.before) {
    way.unshift({ by: entry.by, from: entry.before.thing, to: entry.thing })
  }
  return way
}
